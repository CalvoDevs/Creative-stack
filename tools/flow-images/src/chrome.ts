import { execFile, spawn } from "node:child_process";
import { constants } from "node:fs";
import { access, mkdtemp, open, readFile, readlink, realpath, rm, stat, type FileHandle } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { promisify } from "node:util";
import { chromium, errors, type Browser, type CDPSession, type Page } from "playwright-core";
import { checkedDirectory, lockDirectory, originalSizeError, originalSizeLimit, outputError, Stop, type OriginalDownload } from "./files.js";
import { FLOW_ORIGIN, type OriginalReceiver } from "./flow.js";

const run = promisify(execFile);
const profile = join(homedir(), ".flow-images", "chrome-profile");
const port = 9333;
const cdpOrigin = `http://127.0.0.1:${port}`;
const chromePath = process.env.FLOW_IMAGES_CHROME ?? "/opt/google/chrome/chrome";
const ownershipFlags = (path: string, port: number) => [
  `--user-data-dir=${path}`, `--remote-debugging-port=${port}`, "--remote-debugging-address=127.0.0.1", "--password-store=basic",
];
const launchTail = ["--no-first-run", "--no-default-browser-check", `${FLOW_ORIGIN}/?hl=en`];
const profileError = "The dedicated ~/.flow-images/chrome-profile directory is unavailable or not private to this user.";
const ownershipError = "Port 9333 is not owned by the dedicated Flow Chrome on loopback. Do not attach to it.";
const loginError = "Run the flow-images login command on the VM desktop, then open the configured project.";
const unresponsiveError = "The dedicated Chrome window is not responding. Close it and run npm run login again on the VM desktop.";
const chromePathError = "Set FLOW_IMAGES_CHROME to the absolute path of a Google Chrome or Chromium binary (not a custom launcher script).";
const packagedLaunchers = new Map([
  ["/opt/google/chrome/google-chrome", "/opt/google/chrome/chrome"],
  ["/usr/bin/chromium", "/usr/lib/chromium/chromium"],
]);

async function configuredChrome(): Promise<string> {
  try {
    if (!isAbsolute(chromePath)) throw new Error();
    const resolved = await realpath(chromePath);
    const launcherTarget = packagedLaunchers.get(resolved);
    const binary = launcherTarget ? await realpath(launcherTarget) : resolved;
    await access(binary, constants.X_OK);
    const file = await open(binary, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const elf = Buffer.from([0x7f, 0x45, 0x4c, 0x46]);
      const header = Buffer.alloc(elf.length);
      if (!(await file.stat()).isFile() || (await file.read(header, 0, header.length, 0)).bytesRead !== header.length ||
          !header.equals(elf)) throw new Error();

      // Shared desktop Chromium strings identify the browser without executing it or relying on its filename.
      // This is a configuration check, not proof that the binary came from a trusted vendor.
      let missing = ["DevToolsActivePort\0", "remote-debugging-port\0", "chrome://settings/\0"].map(value => Buffer.from(value));
      const overlap = Math.max(...missing.map(value => value.length)) - 1;
      let tail = Buffer.alloc(0);
      for await (const chunk of file.createReadStream({ start: elf.length, autoClose: false })) {
        const bytes = Buffer.concat([tail, chunk]);
        missing = missing.filter(value => !bytes.includes(value));
        if (!missing.length) return binary;
        tail = bytes.subarray(-overlap);
      }
    } finally { await file.close(); }
  } catch { throw new Stop(chromePathError); }
  throw new Stop(chromePathError);
}

export function matchesChromeFlags(args: string, expectedProfile: string, expectedPort: number, chromeExecutable: string): boolean {
  const required = ownershipFlags(expectedProfile, expectedPort);
  const argv = args.replace(/\0+$/, "").split("\0");
  if (argv.length === 1) {
    // Chrome 159 can flatten argv in /proc. Only accept the known launch shape, not a shell-style parse.
    if ([expectedProfile, chromeExecutable].some(value => /\s/.test(value))) return false;
    const tokens = argv[0].split(" ");
    const expected = [chromeExecutable, ...required, ...launchTail];
    return tokens.length === expected.length && expected.every((token, index) => token === tokens[index]);
  }
  return required.every(flag => argv.includes(flag)) && !argv.includes("--no-sandbox") &&
    argv.filter(flag => flag === "--password-store" || flag.startsWith("--password-store=")).length === 1;
}

async function checkProfile(mode: "create" | "existing"): Promise<void> {
  await checkedDirectory(profile, mode, profileError);
  if ((await stat(profile)).mode & 0o077) throw new Stop(profileError);
}

async function listener(chromeExecutable: string): Promise<number | undefined> {
  const { stdout } = await run("/usr/bin/ss", ["-Hltnp", "sport", "=", `:${port}`], { timeout: 2500 });
  const lines = stdout.trim().split("\n").filter(Boolean);
  if (!lines.length) return undefined;
  // Do not trust /json/version alone. Verify the kernel listener, executable, UID and launcher flags.
  const pids = new Set<number>();
  for (const line of lines) {
    const address = line.trim().split(/\s+/)[3];
    const pid = line.match(/\bpid=(\d+),/g);
    if (address !== `127.0.0.1:${port}` || pid?.length !== 1) throw new Stop(ownershipError);
    pids.add(Number(pid[0].match(/\d+/)![0]));
  }
  if (pids.size !== 1) throw new Stop(ownershipError);
  const [pid] = pids;
  const proc = `/proc/${pid}`;
  try {
    const [meta, binary, args] = await Promise.all([stat(proc), readlink(`${proc}/exe`), readFile(`${proc}/cmdline`, "utf8")]);
    if (meta.uid !== process.getuid!() || binary !== chromeExecutable || !matchesChromeFlags(args, profile, port, chromeExecutable)) throw new Error();
  } catch { throw new Stop(ownershipError); }
  return pid;
}

async function endpoint(pid: number, chromeExecutable: string): Promise<string> {
  const signal = AbortSignal.timeout(2500);
  let raw: string | undefined;
  try {
    const response = await fetch(`${cdpOrigin}/json/version`, { redirect: "error", signal });
    if (!response.ok) throw new Stop(ownershipError);
    raw = (await response.json() as { webSocketDebuggerUrl?: string }).webSocketDebuggerUrl;
  } catch (error) {
    if (signal.aborted) throw new Stop(unresponsiveError);
    throw error;
  }
  if (!raw || !/^ws:\/\/127\.0\.0\.1:9333\/devtools\/browser\/[\da-f-]+$/i.test(raw) || await listener(chromeExecutable) !== pid) {
    throw new Stop(ownershipError);
  }
  return raw;
}

export async function login(): Promise<void> {
  if (!process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) throw new Stop("Run this command from the graphical VM desktop.");
  const mem = /^MemAvailable:\s+(\d+)/m.exec(await readFile("/proc/meminfo", "utf8"));
  if (!mem || Number(mem[1]) < 2500 * 1024) throw new Stop("At least 2500 MiB of available memory is required before opening Chrome.");
  const chromeExecutable = await configuredChrome();
  if (await listener(chromeExecutable)) throw new Stop("Dedicated Flow Chrome is already running. Use that window or close it before launching again.");
  await checkProfile("create");
  const child = spawn(chromeExecutable, [...ownershipFlags(profile, port), ...launchTail], {
    detached: true, stdio: "ignore",
  });
  let exited = false;
  child.once("exit", () => { exited = true; });
  await new Promise<void>((ok, fail) => { child.once("spawn", ok); child.once("error", fail); });
  child.unref();
  for (let i = 0; i < 40 && !exited; i++) {
    const peer = await listener(chromeExecutable);
    if (peer === child.pid && peer !== undefined) {
      await endpoint(peer, chromeExecutable);
      return;
    }
    if (peer) throw new Stop(ownershipError);
    await pause(250);
  }
  throw new Stop("Chrome did not open its dedicated loopback listener. Close the dedicated window if open and inspect Chrome.");
}

// This closure is process-local; an advisory lock on the dedicated directory also excludes a second MCP process.
async function ownDebugger(locked: boolean) {
  const chromeExecutable = await configuredChrome();
  const pid = await listener(chromeExecutable);
  if (!pid) throw new Stop(loginError);
  await checkProfile("existing");
  const lock = locked ? undefined : await lockDirectory(profile, "Another flow-images server owns this Chrome profile.");
  return { pid, lock, endpoint: () => endpoint(pid, chromeExecutable) };
}

async function armBrowserDownload(browser: Browser, page: Page, outputDir: string, timeout: number): Promise<OriginalReceiver> {
  await checkedDirectory(outputDir, "existing", outputError);
  const parent = dirname(outputDir);
  await checkedDirectory(parent, "existing", "The output parent must be writable and trusted to stage Flow downloads.");
  const tmp = await realpath("/tmp");
  if (parent === tmp || parent.startsWith(`${tmp}/`) || (await stat(parent)).dev !== (await stat(outputDir)).dev) {
    throw new Stop("The temporary download directory must be on the output filesystem and outside /tmp.");
  }
  const target = await page.context().newCDPSession(page);
  const frameId = await target.send("Page.getFrameTree").then(tree => tree.frameTree.frame.id).finally(() => target.detach());
  const directory = await mkdtemp(join(parent, ".flow-download-"));
  let session: CDPSession;
  try { session = await browser.newBrowserCDPSession(); }
  catch (error) { await rm(directory, { recursive: true, force: true }); throw error; }

  const active = new Set<string>();
  const guidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  let original: { guid: string; url: string; suggestedFilename: string } | undefined;
  let failure: Stop | undefined;
  let finish!: () => void, abort!: (error: Stop) => void;
  const completed = new Promise<void>(resolve => { finish = resolve; });
  const failed = new Promise<never>((_resolve, reject) => { abort = reject; });
  void failed.catch(() => {});
  const fail = (message: string) => {
    failure ??= new Stop(message);
    abort(failure);
  };
  const disconnected = () => fail("Chrome disconnected before download handling finished.");
  const began = ({ frameId: source, guid, url, suggestedFilename }: { frameId: string; guid: string; url: string; suggestedFilename: string }) => {
    if (!guidPattern.test(guid)) { fail("Chrome reported an invalid download identifier."); return; }
    active.add(guid);
    if (source !== frameId) fail("The download did not begin in the main Flow frame.");
    else if (original) fail("Chrome started more than one download.");
    else original = { guid, url, suggestedFilename };
  };
  const progress = ({ guid, receivedBytes, totalBytes, state }: { guid: string; receivedBytes: number; totalBytes: number; state: string }) => {
    if (!active.has(guid)) return;
    if (state !== "inProgress") active.delete(guid);
    if (Math.max(totalBytes, receivedBytes) > originalSizeLimit) fail(originalSizeError);
    else if (state === "canceled") fail("Chrome canceled the download.");
    else if (state === "completed" && guid === original?.guid) finish();
  };
  session.on("Browser.downloadWillBegin", began);
  session.on("Browser.downloadProgress", progress);
  browser.on("disconnected", disconnected);
  let closing: Promise<void> | undefined;
  const close = () => closing ??= (async () => {
    fail("The Flow download receiver closed.");
    try {
      try { await Promise.all([...active].map(guid => session.send("Browser.cancelDownload", { guid }).catch(() => {}))); }
      finally { await session.send("Browser.setDownloadBehavior", { behavior: "default", eventsEnabled: false }); }
    } finally {
      session.off("Browser.downloadWillBegin", began);
      session.off("Browser.downloadProgress", progress);
      browser.off("disconnected", disconnected);
      try { await session.detach(); }
      finally { await rm(directory, { recursive: true, force: true }); }
    }
  })();
  try { await session.send("Browser.setDownloadBehavior", { behavior: "allowAndName", downloadPath: directory, eventsEnabled: true }); }
  catch (error) { await close().catch(() => {}); throw error; }

  return { close, async receive(click) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      if (failure) throw failure;
      const action = click();
      // A click can dispatch before Playwright reports an error. Wait for CDP, not the click's return value alone.
      timer = setTimeout(() => fail("Chrome did not complete the download in time."), timeout);
      await Promise.race([Promise.allSettled([action, completed]), failed]);
      if (failure) throw failure;
      if (!original) throw new Stop("Chrome did not confirm a completed download.");
      const { guid, url, suggestedFilename } = original;
      const download: OriginalDownload = {
        url: () => url,
        suggestedFilename: () => suggestedFilename,
        assertAvailable() { if (failure) throw new Stop(`Flow original download failed. ${failure.message}`); },
        async createReadStream() {
          if (failure) throw failure;
          const fileError = "Chrome's temporary download is not a regular file owned by this user.";
          try {
            const dir = await open(directory, constants.O_DIRECTORY | constants.O_NOFOLLOW);
            try {
              const input = await open(`/proc/self/fd/${dir.fd}/${guid}`, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
              try {
                const info = await input.stat();
                if (!info.isFile() || info.uid !== process.getuid!()) throw new Stop(fileError);
                if (info.size > originalSizeLimit) throw new Stop(originalSizeError);
                return input.createReadStream();
              } catch (error) { await input.close(); throw error; }
            } finally { await dir.close(); }
          } catch (error) { throw error instanceof Stop ? error : new Stop(fileError); }
        },
      };
      return download;
    } finally { clearTimeout(timer); }
  } };
}

export function chromeAccess(outputDir: string, debuggerPeer = ownDebugger) {
  let browser: Browser | undefined;
  let lock: FileHandle | undefined;
  let connecting: Promise<Browser> | undefined;
  let activeDownload: Promise<OriginalReceiver> | undefined;
  let readyPid: number | undefined;

  async function attach(): Promise<Browser> {
    const peer = await debuggerPeer(Boolean(lock));
    lock ??= peer.lock;
    if (browser?.isConnected() && readyPid === peer.pid) return browser;
    if (activeDownload) throw new Stop("Close the active Flow download before reconnecting to Chrome.");
    if (browser?.isConnected()) await browser.close();
    const address = await peer.endpoint();
    try {
      browser = await chromium.connectOverCDP(address, { noDefaults: true, artifactsDir: outputDir, isLocal: true, timeout: 5000 });
    } catch (error) {
      if (error instanceof errors.TimeoutError) throw new Stop(unresponsiveError);
      throw error;
    }
    readyPid = peer.pid;
    return browser;
  }

  return {
    async getPage(): Promise<Page> {
      connecting ??= attach().finally(() => { connecting = undefined; });
      const attached = await connecting;
      const contexts = attached.contexts();
      if (contexts.length !== 1) throw new Stop("Use only the dedicated Flow Chrome profile, with no incognito contexts.");
      const pages = contexts[0].pages();
      if (pages.length !== 1) throw new Stop("Leave exactly one tab open in the dedicated Flow Chrome window.");
      return pages[0];
    },
    async armDownload(page: Page, timeout = 15_000): Promise<OriginalReceiver> {
      if (!browser?.isConnected() || !readyPid || (await debuggerPeer(true)).pid !== readyPid ||
          page.context() !== browser.contexts()[0] || !browser.contexts()[0].pages().includes(page)) throw new Stop(ownershipError);
      if (activeDownload) throw new Stop("A Flow download is already armed.");
      const arming = activeDownload = armBrowserDownload(browser, page, outputDir, timeout);
      try {
        const download = await arming;
        return { receive: download.receive, async close() {
          try { await download.close(); }
          finally { if (activeDownload === arming) activeDownload = undefined; }
        } };
      } catch (error) { activeDownload = undefined; throw error; }
    },
    async close(): Promise<void> {
      try { await (await activeDownload)?.close(); }
      finally { try { await browser?.close(); } finally { await lock?.close(); } }
    },
  };
}
