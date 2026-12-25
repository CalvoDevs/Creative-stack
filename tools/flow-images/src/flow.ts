import { setTimeout as pause } from "node:timers/promises";
import type { Dialog, Frame, Locator, Page, Request } from "playwright-core";
import { originalSizeLimit, Stop, type OriginalDownload } from "./files.js";

export const FLOW_ORIGIN = "https://flow.google.com";
const FLOW_CONTENT_ORIGIN = "https://flow-content.google";
export const projectId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const projectError = "Open the configured Flow project grid in the dedicated Chrome window.";
const originError = "Not on the Flow origin. Open the configured project in the dedicated Chrome window.";
const authError = "Sign in manually in the dedicated Chrome window, then open the configured project.";
const captchaError = "Flow displayed a CAPTCHA. Stop and inspect the dedicated Chrome window.";
const quotaError = "Flow displayed a quota or rate limit notice. Stop and inspect the dedicated Chrome window.";
const warningError = "Flow displayed a warning. Stop and inspect the dedicated Chrome window.";
const costError = "Flow must display exactly one quote of 0 credits. Nothing was generated.";
const composerError = "Use the classic direct Image composer in Flow, with Agent off and x1 selected. Nothing was generated.";
const signIn = /^sign in(?: to (?:google|flow)| with google)?$/i;
const quota = /\b(?:quota|(?:daily|generation|image|rate|usage) (?:\w+ ){0,3}limit|limit reached|too many requests|out of (?:ai )?credits)\b/i;
const challenge = /(?:captcha|verify (?:that )?you(?:'re| are) human|verify your identity)/i;
const uiTimeout = 4000;

function checkOrigin(raw: string, origin: string): URL {
  const url = new URL(raw);
  if (url.origin === "https://accounts.google.com" || (url.origin === origin && /^\/(?:about|sign-?in|login)(?:\/|$)/i.test(url.pathname))) {
    throw new Stop(authError);
  }
  if (url.origin !== origin || url.protocol !== new URL(origin).protocol || url.username || url.password) throw new Stop(originError);
  return url;
}

const blockingNotice = '[role="alert"], [role="alertdialog"], [role="dialog"], dialog[open]';
const noticeSelector = `${blockingNotice}, [role="status"], [aria-live]:not([aria-live="off"]), flow-change-log-modal, .error-message-text, [data-notice], .notice, .warning, .toast, mat-snack-bar-container, .mat-mdc-snack-bar-container`;
const noticeRules = { noticeSelector, cdkAnnouncer: ".cdk-live-announcer-element.cdk-visually-hidden", dialogs: `${blockingNotice}, dialog` };
const zeroQuote = /^(?:Generating will use )?0 credits$/;
const noticeMessage = (text: string) => {
  const message = challenge.test(text) ? captchaError : quota.test(text) ? quotaError : warningError;
  return `${message} ${redactDownloadUrls(text) || "Flow displayed a notice without text."}`;
};
export const redactDownloadUrls = (message: string) => message.replace(/\b(?:https?|blob):[^\s<>"']+/gi, "[URL hidden]");
const captchaSelector = 'iframe[title*="challenge" i], iframe[src*="recaptcha/api2/bframe"], iframe[src*="/recaptcha/enterprise/bframe"]';

function addressError(raw: string, origin: string, project: string): string | undefined {
  try { if (checkOrigin(raw, origin).pathname !== `/project/${project}`) return projectError; }
  catch (error) { return error instanceof Stop ? error.message : originError; }
}

// A page handle lets each evaluation run the same presence check synchronously with its action.
function noticeProbe(page: Page) {
  return page.evaluateHandle(({ noticeSelector, cdkAnnouncer, dialogs }) => () => {
    const roots: (Document | ShadowRoot)[] = [document];
    const nodes: Element[] = [];
    for (const root of roots) {
      for (const node of root.querySelectorAll("*")) {
        if (node.matches(noticeSelector)) nodes.push(node);
        if (node.shadowRoot) roots.push(node.shadowRoot);
      }
    }
    const announcers = nodes.filter(node => node.matches(cdkAnnouncer));
    const node = announcers[0];
    if (announcers.length !== 1 || node.getRootNode() !== document || node.childElementCount || node.textContent !== "" ||
        node.closest(dialogs) || ["::before", "::after"].some(part => !["none", "normal"].includes(getComputedStyle(node, part).content))) return nodes;
    for (let ancestor: Element | null = node; ancestor;) {
      if (ancestor.matches(dialogs)) return nodes;
      const parent: ParentNode | null = ancestor.parentNode;
      ancestor = ancestor.assignedSlot ?? (parent instanceof ShadowRoot ? parent.host : ancestor.parentElement);
    }
    return nodes.filter(match => match !== node);
  }, noticeRules);
}

export async function checkPage(page: Page, origin: string, project: string, waitUntil = Infinity, assertStayed = () => {}) {
  const signin = page.getByRole("link", { name: signIn }).or(page.getByRole("button", { name: signIn }));
  checkOrigin(page.url(), origin);
  const probe = await noticeProbe(page);
  try {
    for (;;) {
      assertStayed();
      checkOrigin(page.url(), origin);
      if (await page.locator(captchaSelector).and(page.locator(":visible")).count()) throw new Stop(captchaError);
      if (await signin.count()) throw new Stop(authError);
      const error = addressError(page.url(), origin, project);
      if (error) throw new Stop(error);
      const texts = await probe.evaluate(sample => sample().map(node => node.textContent?.trim() ?? ""));
      const urgent = texts.find(text => challenge.test(text) || quota.test(text));
      if (urgent) throw new Stop(noticeMessage(urgent));
      if (!texts.length) return;
      waitUntil = Math.min(waitUntil, performance.now() + 10_000);
      const left = waitUntil - performance.now();
      if (left <= 0) throw new Stop(noticeMessage(texts.find(Boolean) ?? ""));
      await pause(Math.min(left, 25));
    }
  } finally { void probe.dispose().catch(() => {}); }
}

// Watch main-frame requests as well as commits; a redirect or history excursion may return to the original URL.
export function watchProject(page: Page, origin: string, project: string) {
  let departed: string | undefined;
  const check = (url: string) => { departed ??= addressError(url, origin, project); };
  let downloading = false;
  const requests: Request[] = [];
  const request = (item: Request) => {
    if (item.serviceWorker()) return;
    try { if (item.frame() !== page.mainFrame()) return; } catch { return; }
    if (downloading) requests.push(item);
    else if (item.isNavigationRequest()) check(item.url());
  };
  const navigated = (frame: Frame) => { if (frame === page.mainFrame()) check(frame.url()); };
  let dialog: string | undefined;
  let reportDialog!: (message: string) => void;
  const interrupted = new Promise<string>(resolve => { reportDialog = resolve; });
  const opened = (event: Dialog) => { dialog = noticeMessage(event.message().trim()); reportDialog(dialog); };
  page.on("request", request);
  page.on("framenavigated", navigated);
  page.on("dialog", opened);
  return {
    assertStayed() { if (dialog || departed) throw new Stop((dialog || departed)!); },
    async guard(waitUntil?: number) {
      this.assertStayed();
      await Promise.race([checkPage(page, origin, project, waitUntil, this.assertStayed), interrupted.then(message => { throw new Stop(message); })]);
      this.assertStayed();
    },
    async beforeClick<T>(action: Promise<T>): Promise<T> {
      return Promise.race([action, interrupted.then(message => { throw new NotSubmitted(message); })]);
    },
    interrupted,
    download() { requests.length = 0; downloading = true; return requests; },
    close() { page.off("request", request); page.off("framenavigated", navigated); page.off("dialog", opened); },
  };
}

const composerSelector = "flow-project-page flow-prompt-box";
const composer = (page: Page) => page.locator(composerSelector);
const settings = (page: Page) => page.getByRole("button", { name: "Settings trigger", exact: true });
const imageMode = (page: Page) => page.getByRole("radio", { name: "Image", exact: true });
const single = (page: Page) => page.getByRole("radio", { name: "x1", exact: true });
const image = "flow-image-tile img[data-media-id]";
const tile = "flow-grid-tile-container";

async function click(control: Locator, guard: () => Promise<void>): Promise<void> {
  await guard();
  await control.click({ timeout: uiTimeout });
}

type StartProblem = "origin" | "project" | "captcha" | "cost" | "composer" | "model" | "prompt" | { notice: string };

export async function prepareStart(page: Page, watch: ReturnType<typeof watchProject>, origin: string, project: string, prompt: string, prepareOutput: () => Promise<void>) {
  const guard = () => watch.guard(0).catch(error => {
    if (error instanceof Stop) throw new NotSubmitted(error.message);
    throw error;
  });
  const agent = page.getByRole("button", { name: /^(Flow )?Agent$/ });
  const box = composer(page).locator(".ProseMirror[contenteditable=true]");
  const start = composer(page).getByRole("button", { name: "Start generation", exact: true });
  const imageRadio = imageMode(page);
  const quoteSelector = ".cdk-overlay-pane .credit-cost-label";
  await guard();
  if (await agent.count() !== 1 || await agent.getAttribute("aria-pressed", { timeout: uiTimeout }) !== "false" ||
      await box.count() !== 1 || await composer(page).getByRole("button", { name: "Ingredient", exact: true }).count()) throw new Stop(composerError);
  if (!await imageRadio.isVisible()) await click(settings(page), guard);
  if (await imageRadio.count() !== 1 || !await imageRadio.isChecked({ timeout: uiTimeout }) ||
      await single(page).count() !== 1 || !await single(page).isChecked({ timeout: uiTimeout })) throw new Stop(composerError);
  const amounts = await page.locator(quoteSelector).and(page.locator(":visible")).allInnerTexts();
  if (amounts.length !== 1 || !zeroQuote.test(amounts[0].replace(/\s+/g, " ").trim())) throw new Stop(costError);
  const model = (await settings(page).innerText({ timeout: uiTimeout })).replace(/\s+/g, " ").trim();
  if (!/\bNano Banana (?:3|2\.1|2 Lite)\b/i.test(model)) throw new Stop(composerError);

  await guard();
  await page.keyboard.press("Escape");
  await imageRadio.waitFor({ state: "hidden", timeout: uiTimeout });
  await guard();
  await box.fill(prompt, { timeout: uiTimeout });
  await page.locator(".page-container").evaluateAll(items => items.forEach(item => { item.scrollTop = 0; }));
  const before = new Set(await page.locator(`${tile} ${image}`).evaluateAll(images => images.map(img => img.getAttribute("data-media-id")!)));
  if (await page.locator(`${tile} flow-error-tile:visible`).count()) throw new Stop("Flow already shows a failed tile in this view. Inspect the project before generating another image.");
  await prepareOutput();
  await click(settings(page), guard);
  await guard();
  const actionError = async () => {
    try { await guard(); } catch (error) { if (error instanceof Stop) return error.message; }
    return "Flow's Start generation button was not actionable. Nothing was generated.";
  };
  const moveError = "Flow's Start generation button was not reached by the pointer. Nothing was generated.";
  const problemMessage = (problem: StartProblem, afterInput = false) => {
    if (typeof problem === "object") return noticeMessage(problem.notice);
    if (problem === "model" || problem === "prompt") return afterInput ? `The Flow ${problem} changed during submission.` : composerError;
    const message = ({ origin: originError, project: projectError, captcha: captchaError, cost: costError, composer: composerError })[problem];
    return afterInput ? message.replace(/ Nothing was generated\.$/, "") : message;
  };
  return { before, async submit() {
    await guard();
    const control = await watch.beforeClick(start.elementHandle({ timeout: uiTimeout })).catch(async () => { throw new NotSubmitted(await actionError()); });
    const prepareControl = async () => {
      await control.waitForElementState("visible", { timeout: uiTimeout });
      await control.waitForElementState("enabled", { timeout: uiTimeout });
      await control.scrollIntoViewIfNeeded({ timeout: uiTimeout }); // Also waits for stability, without sending pointer input.
    };
    const notActionable = await Promise.race([prepareControl().catch(actionError), watch.interrupted]);
    if (notActionable) throw new NotSubmitted(notActionable);
    try { watch.assertStayed(); } catch (error) { throw new NotSubmitted((error as Stop).message); }
    const armed = noticeProbe(page).then(probe => control.evaluateHandle((button, opts) => {
      const visible = (el: Element) => el.getClientRects().length > 0 && getComputedStyle(el).visibility === "visible";
      const norm = (text: string) => text.replace(/\s+/g, " ").trim();
      const shown = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)].filter(visible);
      const label = (node: Element) => norm(node.getAttribute("aria-label") ?? (node as HTMLElement).innerText);
      const snapshot = (): StartProblem | { x: number; y: number } => {
        if (location.origin !== opts.origin || location.protocol !== new URL(opts.origin).protocol) return "origin";
        if (location.pathname !== `/project/${opts.project}`) return "project";
        if (shown(opts.captchaSelector).length) return "captcha";
        const notices = opts.probe();
        if (notices.length) {
          const texts = notices.map(node => node.textContent?.trim() ?? "");
          return { notice: texts.find(text => opts.challenge.test(text) || opts.quota.test(text)) ?? texts.find(Boolean) ?? "" };
        }
        const quotes = shown(opts.quoteSelector);
        if (quotes.length !== 1 || !opts.zeroQuote.test(norm(quotes[0].innerText))) return "cost";
        const radioLabel = (node: Element) => {
          const explicit = node.getAttribute("aria-label");
          if (explicit !== null) return norm(explicit);
          // Read the text label without icon ligatures; do not alter the live controls.
          const copy = node.cloneNode(true) as HTMLElement;
          copy.querySelectorAll('mat-icon, .material-icons, .material-symbols-outlined, [aria-hidden="true"], [role="img"]').forEach(icon => icon.remove());
          return norm(copy.textContent ?? "");
        };
        const selected = [...document.querySelectorAll('.cdk-overlay-pane input[type="radio"]:checked, .cdk-overlay-pane [role="radio"][aria-checked="true"]')]
          .flatMap(node => node instanceof HTMLInputElement && node.labels?.length
            ? [...node.labels].filter(visible).map(radioLabel) : visible(node) ? [radioLabel(node)] : []);
        const setting = shown('[aria-label="Settings trigger"]');
        const editors = shown(opts.composerSelector + ' .ProseMirror[contenteditable="true"]');
        const buttons = shown(opts.composerSelector + ' button, ' + opts.composerSelector + ' [role="button"]');
        const agents = buttons.filter(node => /^(Flow )?Agent$/.test(label(node)));
        if (setting.length !== 1 || norm(setting[0].innerText) !== opts.model) return "model";
        if (editors.length !== 1 || editors[0].innerText.replace(/\n+$/, "") !== opts.prompt) return "prompt";
        if (!selected.includes("Image") || !selected.includes("x1") || selected.some(name => name === "Video" || /^x[2-9]\d*$/.test(name)) ||
            agents.length !== 1 || agents[0].getAttribute("aria-pressed") !== "false" || buttons.some(node => /^(Ingredient|Sign in)$/.test(label(node))) ||
            !(button instanceof HTMLElement) || !buttons.includes(button) || button.matches(":disabled, [aria-disabled=true]")) return "composer";
        const rect = button.getBoundingClientRect();
        const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
        const at = document.elementFromPoint(x, y);
        return at && button.contains(at) ? { x, y } : "composer";
      };
      const isPoint = (check: ReturnType<typeof snapshot>): check is { x: number; y: number } =>
        typeof check === "object" && "x" in check;
      const initial = snapshot();
      const events = ["pointermove", "pointerdown", "mousedown", "pointerup", "mouseup", "click"];
      let reached = false;
      let ready = false;
      let pressed = false;
      let acceptedPress = false;
      let clicked = false;
      let refusal: StartProblem | "unknown" | undefined;
      const check = (event?: Event) => {
        refusal = "unknown"; // Fail closed if a DOM read throws.
        const current = snapshot();
        if (!isPoint(current)) refusal = current;
        else if (event && !event.composedPath().includes(button)) refusal = "composer";
        else refusal = undefined;
      };
      const disarm = () => {
        for (const type of events) window.removeEventListener(type, capture, true);
        return { clicked, refusal };
      };
      const capture = (event: Event) => {
        // A mouse click from our press has nonzero detail; keyboard activation is a different gesture.
        if (!event.isTrusted || (event.type === "click" && (event as MouseEvent).detail === 0)) return;
        if (event.type === "pointermove") {
          reached = event.composedPath().includes(button);
          return;
        }
        // Any new press belongs to the next gesture, even if remote cleanup failed.
        if (event.type === "pointerdown" && (!ready || pressed)) { disarm(); return; }
        try {
          if (event.type === "pointerdown") {
            pressed = true;
            check(event);
          } else if (event.type === "pointerup" || event.type === "mouseup" || event.type === "click") {
            if (!refusal && pressed) {
              if (acceptedPress) check(event);
              else refusal = "unknown";
            }
            if (event.type === "click") {
              clicked = pressed && !refusal;
              disarm();
            }
          }
        } finally {
          if (refusal) {
            event.preventDefault();
            event.stopImmediatePropagation();
          }
        }
      };
      const hovered = isPoint(initial) && button.matches(":hover");
      if (isPoint(initial)) for (const type of events) window.addEventListener(type, capture, true);
      return { initial, hovered, disarm, afterMove() {
        window.removeEventListener("pointermove", capture, true);
        const current = snapshot();
        ready = isPoint(current) && reached && button.matches(":hover");
        return isPoint(current) ? ready : current;
      }, afterPress() {
        if (!pressed) {
          // No main-window press receipt: input may have gone into a frame.
          pressed = true;
          refusal = "unknown";
        } else if (!refusal) check(); // Include changes made by the page while handling the press.
        acceptedPress = !refusal;
        return refusal;
      } };
    }, { origin, project, prompt, model, captchaSelector, probe, challenge, quota, quoteSelector, zeroQuote, composerSelector })
      .finally(() => { void probe.dispose().catch(() => {}); }));
    let dispatch: Promise<void> | undefined;
    let pressDispatched = false;
    const disarm = async () => {
      // Do not unguard input still in flight, even if a browser dialog interrupts the caller.
      await dispatch?.catch(() => {});
      const handle = await armed;
      try { return await handle.evaluate(guard => guard.disarm()); }
      finally { await handle.dispose().catch(() => {}); }
    };
    let cleanup: ReturnType<typeof disarm> | undefined;
    try {
      const handle = await watch.beforeClick(armed);
      const { initial, hovered } = await watch.beforeClick(handle.evaluate(guard => ({ initial: guard.initial, hovered: guard.hovered })));
      if (typeof initial !== "object" || !("x" in initial)) throw new NotSubmitted(problemMessage(initial));
      watch.assertStayed();
      const interrupted = watch.interrupted.then(message => { throw new Stop(message); });
      dispatch = (async () => {
        // Ensure the one approach ends with a real move even when the pointer is already at the target.
        if (hovered) { await page.mouse.move(-1, -1); watch.assertStayed(); }
        await page.mouse.move(initial.x, initial.y);
        watch.assertStayed();
        const moved = await handle.evaluate(guard => guard.afterMove());
        if (moved !== true) throw new Stop(moved === false || moved === "composer" ? moveError : problemMessage(moved));
        watch.assertStayed();
        let releaseAtStart = false;
        try {
          pressDispatched = true;
          await page.mouse.down();
          const refusal = await handle.evaluate(guard => guard.afterPress());
          if (refusal && refusal !== "unknown") throw new Stop(problemMessage(refusal, true));
          watch.assertStayed();
          releaseAtStart = refusal === undefined;
        } finally {
          try {
            // Move away before releasing a refused press. An iframe may have captured the pointer.
            if (!releaseAtStart) await page.mouse.move(-1, -1);
          } finally { await page.mouse.up(); }
        }
      })();
      await Promise.race([dispatch, interrupted]);
      cleanup = disarm();
      const receipt = await Promise.race([cleanup, interrupted]);
      if (receipt.refusal && receipt.refusal !== "unknown") throw new Stop(problemMessage(receipt.refusal, true));
      watch.assertStayed();
      if (!receipt.clicked) throw new Error("Could not confirm the Start generation click.");
    } catch (error) {
      if (!pressDispatched) throw new NotSubmitted(error instanceof Stop ? error.message : moveError);
      if (error instanceof NotSubmitted) throw new Stop(error.message.replace(/ Nothing was generated\.$/, ""));
      throw error;
    } finally {
      // With a native dialog open, removal can only run once the page can execute again.
      cleanup ??= disarm();
      await Promise.race([cleanup.catch(() => {}), watch.interrupted]);
    }
  } };
}

export class NotSubmitted extends Stop {}

const sourceError = "Flow original source check failed. Nothing was saved; inspect the project.";

// A blob has no request of its own. Correlate it with the one observed original fetch for this tile.
export function validateOriginalSource(download: Pick<OriginalDownload, "url">, requests: readonly Request[], mediaId: string, origin = FLOW_ORIGIN, loopbackContentOrigin?: string, bytes?: Buffer): void | Promise<void> {
  const trusted = (url: URL, expected: string) => url.origin === expected && url.protocol === new URL(expected).protocol && !url.username && !url.password;
  try {
    const raw = download.url();
    const url = new URL(raw);
    const blob = url.protocol === "blob:";
    let allowed = origin;
    let matching: Request[];
    if (blob) {
      const testOrigins = [origin, loopbackContentOrigin].every(value => value && /^http:\/\/127\.0\.0\.1:\d+$/.test(value));
      allowed = testOrigins ? loopbackContentOrigin! : FLOW_CONTENT_ORIGIN;
      const inner = new URL(url.pathname);
      if (url.origin !== origin || !trusted(inner, origin) || !/^[a-zA-Z0-9_-]{1,128}$/.test(mediaId)) throw new Error();
      matching = requests.filter(request => {
        if (request.method() !== "GET" || request.existingResponse()?.status() !== 200 || request.failure()) return false;
        const source = new URL(request.url());
        return trusted(source, allowed) && source.pathname === `/image/${mediaId}`;
      });
    } else {
      if (!trusted(url, origin)) throw new Error();
      matching = requests.filter(request => request.url() === raw);
    }
    if (matching.length !== 1) throw new Error();
    const seen = new Set(requests);
    const checkHop = (hop: Request) => {
      const source = new URL(hop.url());
      if (!trusted(source, allowed) || (blob && (!seen.has(hop) || source.pathname !== `/image/${mediaId}`))) throw new Error();
    };
    for (let hop: Request | null = matching[0]; hop; hop = hop.redirectedFrom()) checkHop(hop);
    for (let hop = matching[0].redirectedTo(); hop; hop = hop.redirectedTo()) checkHop(hop);
    if (blob && bytes !== undefined) {
      const response = matching[0].existingResponse()!;
      return matching[0].sizes().then(size => {
        if (size.responseBodySize > originalSizeLimit) throw new Error();
        return response.body();
      }).then(body => {
        if (!bytes.equals(body)) throw new Error();
        validateOriginalSource(download, requests, mediaId, origin, loopbackContentOrigin);
      }).catch(() => { throw new Stop(sourceError); });
    }
  } catch {
    // Browser and URL errors may contain signed query parameters. Never surface them.
    throw new Stop(sourceError);
  }
}

export type OriginalReceiver = {
  receive(click: () => Promise<void>): Promise<OriginalDownload>;
  close(): Promise<void>;
};

export async function receiveOriginal(page: Page, guard: (waitUntil?: number) => Promise<void>, before: Set<string>, armDownload: () => Promise<OriginalReceiver>, confirmResult: () => void, resultTimeout = 120_000): Promise<{ download: OriginalDownload; mediaId: string }> {
  const deadline = performance.now() + resultTimeout;
  let found: string | undefined;
  while (performance.now() < deadline) {
    await guard(deadline);
    if (await page.locator(`${tile} flow-error-tile:visible`).count()) {
      throw new GenerationRejected("Flow reported a generation failure. No retry was attempted; inspect the project.");
    }
    const ids = await page.locator(`${tile} ${image}`).evaluateAll(images => images
      .filter(img => img instanceof HTMLImageElement && img.complete && img.naturalWidth && img.getClientRects().length &&
        !/\d+%/.test((img.closest("flow-grid-tile-container") as HTMLElement).innerText))
      .map(img => img.getAttribute("data-media-id")!));
    const fresh = ids.filter(id => !before.has(id));
    if (fresh.length > 1) throw new Stop("More than one new image appeared. Inspect the project; no image was saved.");
    if (fresh.length === 1 && fresh[0] === found) break;
    found = fresh[0];
    await pause(Math.min(400, Math.max(0, deadline - performance.now())));
  }
  if (!found || performance.now() >= deadline) throw new Stop("No confirmed Flow result arrived. Inspect the project; do not resubmit.");
  confirmResult();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(found)) throw new Stop("Flow original source check failed: unrecognized image ID. Nothing was saved.");
  const downloadMenu = page.getByRole("menuitem", { name: "Download", exact: true });
  const original = page.getByRole("menuitem", { name: /^(?:\d+K )?Original(?: size(?: \(\d+K\))?)?$/i });
  const backdrop = ".cdk-overlay-backdrop";
  let menuUrl: string | undefined;
  let step: "menu" | "download" = "menu";
  try {
    const result = page.locator(`${tile}:has(${image}[data-media-id="${found}"])`);
    await guard();
    const box = await result.boundingBox({ timeout: uiTimeout });
    if (!box) throw new Stop("The generated image is no longer visible. Download its original manually from Flow.");
    await guard();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    const alreadyOpen = await page.locator(backdrop).count();
    await guard();
    if (!alreadyOpen) menuUrl = page.url();
    await result.getByRole("button", { name: "More options", exact: true }).click({ timeout: uiTimeout });
    await click(downloadMenu, guard);
    await original.waitFor({ state: "visible", timeout: uiTimeout });
    step = "download";
    await guard();
    const receiver = await armDownload();
    await guard(); // Keep notice waiting outside the receiver's download timeout.
    return { download: await receiver.receive(() => original.click({ timeout: uiTimeout })), mediaId: found };
  } catch (error) {
    if (menuUrl !== undefined) {
      const closeBy = Date.now() + 850;
      const cleanup = guard(0).then(async () => {
        const probe = await noticeProbe(page);
        try {
          await page.evaluate(opts => {
            if (Date.now() >= opts.closeBy || location.href !== opts.menuUrl || !/^\/project\/[0-9a-f-]+$/i.test(location.pathname)) return;
            if (opts.probe().length) return;
            if ([...document.querySelectorAll(opts.captchaSelector)].some(node => node.getClientRects().length && getComputedStyle(node).visibility === "visible")) return;
            const backdrops = document.querySelectorAll<HTMLElement>(opts.backdrop);
            if (backdrops.length === 1 && Date.now() < opts.closeBy) backdrops[0].click();
          }, { closeBy, menuUrl, probe, captchaSelector, backdrop });
        } finally { void probe.dispose().catch(() => {}); }
      });
      await Promise.race([cleanup.catch(() => {}), pause(850, undefined, { ref: false })]);
    }
    throw new Stop(redactDownloadUrls(`Flow original ${step} failed. ${error instanceof Stop
      ? error.message : "Inspect the project and download it manually; do not resubmit."}`));
  }
}

export class GenerationRejected extends Stop {}
