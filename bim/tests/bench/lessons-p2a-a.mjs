// node --experimental-websocket bim/tests/bench/lessons-p2a-a.mjs [http://localhost:PORT]
// Lesson 08's task check in the browser: the check page (app/check/?lesson=08) offers lesson 08, checks the
// passing fixture with no error and no warning, and a variant (the 2 cm gap made 11 cm) with the gap check failing, in
// both languages; no console errors. The tutorials themselves are followed in bench/lessons-p2a-tutorials.mjs.
// Without an address, a php server of its own on port 8333 (P2a course author A's range is 8333-8336), stopped at the end.
import { page, sleep } from "../../../3d/tests/bench/chrome.mjs";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { names } from "../brand-words.mjs";

const pub = fileURLToPath(new URL("../../public/", import.meta.url));
const F = readFileSync(new URL("../../lessons/08-modify-tools/fixtures/task-08-pass.ifc", import.meta.url), "utf8");
let base = process.argv[2], server = null;
if (!base) { base = "http://localhost:8333"; server = spawn("php", ["-S", "localhost:8333", "-t", pub], { stdio: "ignore" }); await sleep(600); }
base = base.replace(/\/$/, "");
let failed = 0;
const ok = (c, what, more = "") => { console.log((c ? "ok   " : "FAIL ") + what + (more !== "" ? "  " + more : "")); if (!c) failed++; return c; };
try {
  await page(async ({ run, send, ws }) => {
    const errors = [];
    ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); });
    const open = async (q) => {
      await send("Page.navigate", { url: base + "/app/check/" + q });
      for (let i = 0; i < 200; i++) { try { if (await run("document.documentElement.dataset.ready === '1'")) return true; } catch { /* loading */ } await sleep(50); }
      return false;
    };
    ok(await open("?lesson=08&lang=en"), "the check page loads with ?lesson=08");
    ok(await run("document.getElementById('lesson').value") === "08-modify-tools", "lesson 08 is chosen");
    ok((await run("document.title")).includes("Lesson 08"), "the title names lesson 08");
    const r = await run(`(() => { const r = window.checkText(${JSON.stringify(F)}); return { ok: r.ok, bad: r.results.filter(x => !x.ok).map(x => x.id), shown: document.querySelectorAll('#out li').length, head: document.getElementById('head').textContent }; })()`);
    ok(r.ok && r.bad.length === 0, "the passing fixture passes on the page", JSON.stringify(r.bad));
    ok(r.shown >= 15 && r.head === "The model matches the task.", "every check is listed under the verdict", r.shown + " " + r.head);
    const v = F.split("#116=IFCCARTESIANPOINT((12510.,20000.,0.));").join("#116=IFCCARTESIANPOINT((12600.,20000.,0.));");
    const w = await run(`(() => { const r = window.checkText(${JSON.stringify(v)}); const li = document.querySelector('#out li[data-check="gap"]'); return { ok: r.ok, cls: li && li.className, text: li && li.textContent }; })()`);
    ok(!w.ok && w.cls === "error" && /11 cm apart/.test(w.text), "a gap of 11 cm fails the gap check", w.text);
    await run("document.getElementById('lang').click()");
    const tr = await run("document.querySelector('#out li[data-check=\"gap\"]').textContent");
    ok(/11 cm/.test(tr) && /aralarında/.test(tr), "the same message in Turkish", tr);
    ok(!names(await run("document.body.innerText")), "the page names no other program");
    ok(errors.length === 0, "no errors in the console", errors.join(" | "));
  });
} finally {
  if (server) { const gone = new Promise(r => server.on("exit", r)); server.kill(); await gone; }
}
console.log("lessons-p2a-a: " + (failed ? failed + " FAILED" : "all ok"));
process.exitCode = failed ? 1 : 0;
