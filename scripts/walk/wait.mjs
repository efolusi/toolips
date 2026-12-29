// wait.mjs: how a check of the walk waits. It waits for a condition in the page, never for a fixed time: a fixed
// sleep is too short on a slow runner and wasted time on a fast one. Every wait gives up after TIMEOUT_MS with an
// error that names what did not happen. It also holds the input the checks emulate: a desktop pointer that hovers,
// or, with WALK_TOUCH=1, a touch phone at 390 px without a hover pointer (run-all.mjs runs that pass).

const TIMEOUT_MS = 20000;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** The touch pass: a phone with a coarse pointer that cannot hover. */
export const TOUCH = process.env.WALK_TOUCH === "1";

/** The input media features a check emulates, for the mouse pass or the touch pass. */
export const INPUT_MEDIA = TOUCH
  ? [{ name: "hover", value: "none" }, { name: "any-hover", value: "none" }, { name: "pointer", value: "coarse" }, { name: "any-pointer", value: "coarse" }]
  : [{ name: "hover", value: "hover" }, { name: "pointer", value: "fine" }];

/** Emulates the input of the pass on a tab: touch events and the media features (the colour scheme is the check's). */
export async function emulateInput(send, features = []) {
  await send("Emulation.setTouchEmulationEnabled", { enabled: TOUCH });
  await send("Emulation.setEmulatedMedia", { features: [...INPUT_MEDIA, ...features] });
}

/** The widths a check walks: its own, or only 390 px in the touch pass. */
export const walkWidths = (widths) => (TOUCH ? [390] : widths);

/** Polls an expression in the page until it is true. */
export async function until(send, expression, what, timeout = TIMEOUT_MS) {
  const end = Date.now() + timeout;
  for (;;) {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r?.result?.value === true) return;
    if (Date.now() > end) throw new Error(`walk: ${what} did not happen within ${timeout / 1000} s`);
    await pause(50);
  }
}

/** Two animation frames: the styles of the last change are applied and painted. */
export const frames = (send) => until(send, "new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))", "two animation frames");

/**
 * In the page: every time-based CSS transition and animation that ends has ended. Left out: an endless one, and a
 * scroll-driven one (Meridian's table fade, `animation-timeline: scroll()`), which stays "running" as long as its
 * scroller exists and moves only when the page scrolls, never with time.
 */
export const AT_REST = `document.getAnimations().every((a) => !(a.timeline instanceof DocumentTimeline) || a.playState !== "running" || a.effect?.getComputedTiming().endTime === Infinity)`;

/** The page has come to rest after a change: two frames, no transition running, two frames. */
export async function settled(send) {
  await frames(send);
  await until(send, AT_REST, "the page coming to rest");
  await frames(send);
}

/**
 * Opens a URL and waits until the new document has loaded with its fonts and come to rest. The old document is marked
 * first, so a redirect or a reload of the same URL cannot be mistaken for the new page. `rest: false` skips the frames
 * and the rest, for a page whose scripts are switched off.
 */
export async function navigate(send, url, { rest = true } = {}) {
  await send("Runtime.evaluate", { expression: "window.__walkLeft = true" });
  await send("Page.navigate", { url });
  await until(send, `!window.__walkLeft && document.readyState === "complete" && document.fonts.status === "loaded"`, `loading ${url}`);
  if (rest) await settled(send);
}
