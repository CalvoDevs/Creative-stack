import { createHash, randomUUID } from "node:crypto";
import type { FileHandle } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Page, Request } from "playwright-core";
import { z } from "zod";
import { checkedDirectory, outputError, saveOriginal, Stop } from "./files.js";
import { GenerationRejected, NotSubmitted, prepareStart, projectId, receiveOriginal, redactDownloadUrls, validateOriginalSource, watchProject, type OriginalReceiver } from "./flow.js";
import { stateStore, type Ledger } from "./state.js";

type Config = {
  origin: string;
  contentOrigin?: string; // Only takes effect for the loopback fixture.
  project: string;
  outputDir: string;
  getPage: () => Promise<Page>;
  armDownload: (page: Page) => Promise<OriginalReceiver>;
  stateDir?: string;
  resultTimeout?: number;
};

const text = (value: string) => [{ type: "text" as const, text: value }];
const ok = (value: object) => ({ content: text(JSON.stringify(value)) });
const fail = (message: string) => ({ isError: true, content: text(message) });
const explain = (error: unknown, fallback: string) => error instanceof Stop ? error.message : fallback;
const blocked = "A Flow submission is uncertain. Inspect the project, then resolve the job via flow_wait before generating again.";
const duplicate = "This prompt has already been submitted. Set new_image: true only if the user requests another image.";
const ambiguous = "Flow did not confirm the submission. Check the project; do not resubmit.";
const stateError = "Could not update Flow submission state. Inspect the project; do not resubmit.";
const active = "A Flow image request is already active. Wait for its result.";

function result(job: Ledger["job"]) {
  const base = { job_id: job.id, state: job.state };
  if (job.state === "saved") return ok({ ...base, file: job.detail });
  if (job.state === "failed") return fail(job.detail);
  return ok(job.state === "uncertain" ? { ...base, message: job.detail } : base);
}

export function createServer({ origin, contentOrigin, project, outputDir, getPage, armDownload, stateDir = join(homedir(), ".flow-images"), resultTimeout }: Config): McpServer {
  const server = new McpServer({ name: "flow-images", version: "0.1.0" });
  const store = stateStore(stateDir);
  let busy = false;
  let pending: string | undefined;
  const verifyConfig = () => {
    if (!projectId.test(project)) throw new Stop("Set FLOW_IMAGES_PROJECT to the exact UUID from the Flow project URL.");
  };

  server.registerTool("flow_status", { description: "Check the project and output path, waiting up to 10 seconds for ordinary notices to clear, or report an uncertain submission without generating." }, async () => {
    try {
      if (pending) return ok({ job_id: pending, state: "pending" });
      const ledger = await store.read();
      if (ledger?.job.state === "uncertain") return result(ledger.job);
      verifyConfig();
      await checkedDirectory(outputDir, "probe", outputError);
      const watch = watchProject(await getPage(), origin, project);
      try { await watch.guard(); } finally { watch.close(); }
      return ok({ state: "ready", project });
    } catch (error) {
      return fail(explain(error, "Could not inspect Flow. Check the dedicated Chrome window."));
    }
  });

  server.registerTool("flow_generate", {
    description: "Submit one direct image at exactly 0 credits. Refuses immediately on a page notice. Follow with flow_wait. Set new_image only with user approval for a repeat prompt.",
    inputSchema: z.strictObject({ prompt: z.string().trim().min(1).max(4000), new_image: z.boolean().optional() }),
  }, async ({ prompt, new_image }) => {
    if (busy) return fail(active);
    busy = true;
    let watch: ReturnType<typeof watchProject> | undefined;
    let lock: FileHandle | undefined;
    try {
      verifyConfig();
      await checkedDirectory(outputDir, "probe", outputError);
      const normalized = prompt.replace(/\s*[\r\n]+\s*/g, " ");
      const promptHash = createHash("sha256").update(normalized).digest("hex");
      const eligibility = (old: Ledger | undefined) => {
        if (old?.job.state === "uncertain") throw new Stop(blocked);
        if (old?.hashes.includes(promptHash) && !new_image) throw new Stop(duplicate);
        if (old?.hashes.length === 4096 && !old.hashes.includes(promptHash)) throw new Stop("Flow submission history is full. Stop and inspect the state file with the operator.");
      };
      eligibility(await store.read());
      const page = await getPage();
      watch = watchProject(page, origin, project);
      const submission = await watch.beforeClick(prepareStart(page, watch, origin, project, normalized,
        () => checkedDirectory(outputDir, "create", outputError)));
      lock = await store.lock();
      const previous = await store.read();
      eligibility(previous);
      const id = randomUUID();
      const hashes = [...new Set([...(previous?.hashes ?? []), promptHash])];
      const ledger: Ledger = { hashes, job: { id, promptHash, state: "uncertain", detail: ambiguous } };
      await store.write(ledger);
      try { await submission.submit(); }
      catch (error) {
        if (error instanceof NotSubmitted) {
          await store.clearOrRestore(previous);
          throw error;
        }
        ledger.job.detail = explain(error, ambiguous).slice(0, 4096);
        await store.write(ledger);
        return result(ledger.job);
      }
      pending = id;
      void finish(ledger, page, watch, submission.before, lock);
      lock = undefined;
      watch = undefined;
      return ok({ job_id: id, state: "pending" });
    } catch (error) {
      return fail(explain(error, "Flow's image controls were unavailable. Inspect the project; do not resubmit automatically."));
    } finally {
      watch?.close();
      await lock?.close();
      if (!pending) busy = false;
    }
  });

  async function finish(ledger: Ledger, page: Page, watch: ReturnType<typeof watchProject>, before: Set<string>, lock: FileHandle) {
    let receiver: OriginalReceiver | undefined;
    let sawOriginal = false;
    let requests: Request[] = [];
    const guard = (waitUntil?: number) => watch.guard(waitUntil);
    try {
      const original = await receiveOriginal(page, guard, before, async () => {
        receiver = await armDownload(page);
        requests = watch.download();
        return receiver;
      }, () => { sawOriginal = true; }, resultTimeout);
      const validateSource = (bytes?: Buffer) => validateOriginalSource(original.download, requests, original.mediaId, origin, contentOrigin, bytes);
      validateSource();
      const file = await saveOriginal(original.download, outputDir, ledger.job.id, validateSource, async () => {
        await guard();
        validateSource();
      });
      Object.assign(ledger.job, { state: "saved", detail: file });
    } catch (error) {
      let reason = error;
      try { await guard(0); } catch (stop) {
        // Preserve the identified download step; before a result, prefer the latest guard message.
        if (stop instanceof Stop && (!sawOriginal || !(reason instanceof Stop))) reason = stop;
      }
      // No result or lost context before an original is seen is not evidence that the submit failed.
      ledger.job.state = error instanceof GenerationRejected || sawOriginal ? "failed" : "uncertain";
      const detail = explain(reason, sawOriginal ? "Could not finish saving the Flow original download. Inspect the project and download it manually; do not resubmit." : ambiguous);
      ledger.job.detail = (sawOriginal ? redactDownloadUrls(detail) : detail).slice(0, 4096);
    } finally {
      try { await receiver?.close(); }
      catch { Object.assign(ledger.job, { state: "uncertain", detail: "Could not restore download handling or remove the temporary download. Inspect the output and close the dedicated Chrome before using Flow again." }); }
      try { await store.write(ledger); }
      catch { /* The pre-click uncertain write still blocks a replay. */ }
      finally {
        watch.close();
        await lock.close().catch(() => {});
        pending = undefined;
        busy = false;
      }
    }
  }

  server.registerTool("flow_wait", {
    description: "Read the latest job. Set resolve only after the user inspected an uncertain submission in Flow; it does not submit an image.",
    inputSchema: z.strictObject({ job_id: z.uuid(), resolve: z.boolean().optional() }),
  }, async ({ job_id, resolve }) => {
    const unknown = () => fail("Unknown Flow image job. Check the project before submitting anything again.");
    if (resolve && busy) return fail(active);
    if (resolve) busy = true;
    let lock: FileHandle | undefined;
    try {
      if (pending === job_id) return ok({ job_id, state: "pending" });
      let ledger = await store.read();
      if (ledger?.job.id !== job_id) return unknown();
      if (!resolve) return result(ledger.job);
      lock = await store.lock();
      ledger = await store.read();
      if (ledger?.job.id !== job_id) return unknown();
      if (ledger.job.state !== "uncertain") return fail("Only an uncertain Flow job can be resolved.");
      Object.assign(ledger.job, { state: "resolved", detail: "" });
      await store.write(ledger);
      return result(ledger.job);
    } catch (error) { return fail(explain(error, stateError)); }
    finally { await lock?.close(); if (resolve) busy = false; }
  });
  return server;
}
