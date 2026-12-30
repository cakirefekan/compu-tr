// The browser checks' shared part: check(name, work) runs work(k) in a headless Chrome of its own
// (3d/tests/bench/chrome.mjs) on the tool, with a fresh localStorage, and prints the tally. The address is the first
// argument (node ... smoke.mjs http://localhost:PORT [folder for pictures]); without one a php server of its own is
// started on PORT (default 8272; ports 8270-8289 are this repository's) and stopped at the end.
// k: {run, send, ok, shot, until, mouse, click (opens the closed menu, tab or All tools sheet holding it first), at
// (a click on the plan at model cm), key, type (into a field,
// then Enter), tool, mode, ids(category), val(id, key), st(), box, errors, pip(on) (the 3D window), ws (the DevTools
// socket, for a check that listens to the page's events: portfolio.mjs counts network requests)}
import { page, sleep } from "../../../3d/tests/bench/chrome.mjs";
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { names } from "../brand-words.mjs";
export { sleep };

export async function check(name, work, { port = 8272 } = {}) {
  const pub = fileURLToPath(new URL("../../public/", import.meta.url));
  let base = process.argv[2], server = null;
  const out = process.argv[3] || "";
  if (out) mkdirSync(out, { recursive: true });
  if (!base) { base = "http://localhost:" + port; server = spawn("php", ["-S", "localhost:" + port, "-t", pub], { stdio: "ignore" }); await sleep(600); }
  base = base.replace(/\/$/, "");
  let failed = 0;
  const ok = (c, what, more = "") => { console.log((c ? "ok   " : "FAIL ") + what + (more !== "" ? "  " + more : "")); if (!c) failed++; return c; };
  try {
    await page(async ({ run, send, ws }) => {
      const errors = [];
      ws.addEventListener("message", (e) => {
        const m = JSON.parse(e.data);
        if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
        if (m.method === "Runtime.consoleAPICalled" && (m.params.type === "error" || m.params.type === "assert")) errors.push(m.params.args.map(a => a.value ?? a.description).join(" "));
        if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !/favicon/.test(m.params.entry.url || "")) errors.push(m.params.entry.text + " " + (m.params.entry.url || ""));
      });
      await send("Log.enable");
      const shot = async (n) => { if (!out) return; const s = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(out, name + "-" + n + ".png"), Buffer.from(s.data, "base64")); };
      const until = async (js, ms = 15000) => { const t0 = Date.now(); for (;;) { try { if (await run(js)) return true; } catch { /* loading */ } if (Date.now() - t0 > ms) return false; await sleep(60); } };
      const mouse = async (x, y, { button = "left", clickCount = 1, modifiers = 0 } = {}) => {
        await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, modifiers });
        await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button, buttons: 1, clickCount, modifiers });
        await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button, buttons: 0, clickCount, modifiers });
        await sleep(60);
      };
      const box = (sel) => run(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el || !el.getClientRects().length) return null; el.scrollIntoView({ block: "nearest", inline: "nearest" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      // (a button in a closed menu, a hidden panel tab or the All tools sheet: the menu, tab or sheet is opened first by
      // a click on its opener, data-opener in index.html; a tool not on the work's rail is found in All tools)
      const hiddenOpener = (sel) => run(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return ${JSON.stringify(/data-tool=|data-cmd=/.test(sel) ? '[data-act="all"]' : "")} || null; for (let n = el, out = null; ; n = n.parentElement) { if (!n || n === document.body) return out; if (n.dataset && n.dataset.opener && !n.getClientRects().length) out = n.dataset.opener; } })()`);
      const click = async (sel) => {
        let b = await box(sel);
        for (let i = 0; !b && i < 4; i++) { const o = await hiddenOpener(sel); if (!o) break; const ob = await box(o); if (!ob) break; await mouse(ob.x, ob.y); await sleep(120); b = await box(sel); }
        if (!b) throw new Error("not on the page: " + sel);
        await mouse(b.x, b.y); await sleep(60);
      };
      const at = async (x, y, opts) => { const q = await run(`bimTest.plan.toScreen([${x}, ${y}])`); await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: q.x, y: q.y }); await sleep(20); await mouse(q.x, q.y, opts); };
      const key = async (k, modifiers = 0) => {
        const codes = { Enter: 13, Escape: 27, Delete: 46, Backspace: 8 }, code = k.length === 1 ? (/\d/.test(k) ? "Digit" + k : "Key" + k.toUpperCase()) : k;
        await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: codes[k] || k.toUpperCase().charCodeAt(0), modifiers, ...(k === "Enter" ? { text: "\r" } : k.length === 1 && !(modifiers & 6) ? { text: k } : {}) });
        await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: codes[k] || 0, modifiers });
        await sleep(80);
      };
      const type = async (sel, text) => { await click(sel); await run(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); el.focus(); el.select && el.select(); })()`); await send("Input.insertText", { text }); await key("Enter"); await sleep(120); };
      const st = () => run(`(() => { const { S, project } = bimTest, p = project(); return { n: p.elements.length, sel: S.sel.slice(), level: S.level, tool: S.tool, past: S.h.past.length, future: S.h.future.length, lang: document.documentElement.lang }; })()`);
      const tool = (id) => click(`[data-tool="${id}"]`);
      // the 3D window beside the plan (P1's "Plan / Both / 3D" switch became the 3D window: tasarim.md §2)
      const pip = async (on) => { if ((await run("!!bimTest.S.pip")) !== on) await click(on ? "#pip-btn" : "#pip-close"); await sleep(80); };
      const mode = (m) => click(`[data-mode="${m}"]`);
      const ids = (cat) => run(`bimTest.project().elements.filter(e => e.category === "${cat}").map(e => e.id)`);
      const val = (id, k) => run(`bimTest.ev().values(${JSON.stringify(id)})[${JSON.stringify(k)}]`);
      const mod = process.platform === "darwin" ? 4 : 2;
      await send("Page.navigate", { url: base + "/" });
      await until(`document.readyState === "complete"`);
      await run(`localStorage.clear()`);
      await send("Page.navigate", { url: base + "/?lang=tr" });
      ok(await until(`document.documentElement.dataset.ready === "1"`), "the tool starts");
      // (the start card of a first visit: smoke.mjs checks it; the other checks start with it closed)
      if (await box(`[data-act="card-close"]`)) { await click(`[data-act="card-close"]`); await sleep(60); }
      await work({ run, send, ok, shot, until, mouse, click, at, key, type, st, tool, mode, ids, val, box, errors, mod, base, pip, ws });
      ok(!names(await run("document.documentElement.outerHTML + document.title")), "no other program's name on the page");
      ok(errors.length === 0, "no console errors", errors.slice(0, 3).join(" | "));
    });
  } finally { if (server) server.kill(); }
  console.log(failed ? `${name}: ${failed} FAILED` : `${name}: all ok`);
  process.exitCode = failed ? 1 : 0;
}
