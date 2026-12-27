// theme-first-frame-check.mjs: the theme control shows the right pair before any script runs.
// Usage: node theme-first-frame-check.mjs <base url> <devtools port of the Chrome that chrome.mjs starts>
// With script execution off, and the system theme light and then dark, it reads which icon pair of the theme
// button CSS shows: on a dark page the sun with the light-theme name, on a light page the moon with the dark name.
// It reads the bar copy of the button (the phone menu holds a second one). The button itself may be hidden without script; the pair inside it is what the first painted frame holds.
const [base, port] = process.argv.slice(2);
const want = { en: { light: "Switch to dark theme", dark: "Switch to light theme" }, id: { light: "Ganti ke tema gelap", dark: "Ganti ke tema terang" } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
let bad = 0;
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setScriptExecutionDisabled", { value: true });
for (const lang of ["en", "id"]) {
  for (const theme of ["light", "dark"]) {
    await send("Emulation.setEmulatedMedia", { features: [{ name: "hover", value: "hover" }, { name: "pointer", value: "fine" }, { name: "prefers-color-scheme", value: theme }] });
    await send("Page.navigate", { url: `${base}/${lang}` });
    await sleep(2000);
    const r = await send("Runtime.evaluate", { returnByValue: true, expression: `JSON.stringify([...document.querySelector(".site-header .head-actions .theme-btn").querySelectorAll(":scope > span")].filter((s) => getComputedStyle(s).display !== "none").map((s) => s.textContent.trim()))` });
    const shown = JSON.parse(r.result.value ?? "[]");
    const ok = shown.length === 1 && shown[0] === want[lang][theme];
    if (!ok) bad++;
    console.log(`${ok ? "ok  " : "FAIL"} ${lang} ${theme}, script off: shown ${JSON.stringify(shown)}, want "${want[lang][theme]}"`);
  }
}
ws.close();
console.log(bad ? `${bad} check(s) fail` : "the first frame shows the right theme pair");
process.exit(bad ? 1 : 0);
