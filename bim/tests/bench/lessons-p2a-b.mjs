// node --experimental-websocket bim/tests/bench/lessons-p2a-b.mjs [http://localhost:PORT]
// Lessons 11-13's task checks in the browser: the check page (app/check/?lesson=11, 12, 13) offers each lesson,
// its file input takes the lesson's file kind (.txt for the schedules of 11 and 13, .ifc for 12), each passing fixture
// passes with no error and no warning, a variant fails on the check it breaks, the message is there in both languages,
// the page names no other program, and there are no console errors. The tutorials themselves are followed in
// bench/lessons-p2a-tutorials.mjs.
// Without an address, a php server of its own on port 8337 (P2a course author B's range is 8337-8340), stopped at the end.
import { page, sleep } from "../../../3d/tests/bench/chrome.mjs";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { names } from "../brand-words.mjs";

const pub = fileURLToPath(new URL("../../public/", import.meta.url));
const fx = (l, f) => readFileSync(new URL(`../../lessons/${l}/fixtures/${f}`, import.meta.url), "utf8");
const CASES = [
  { q: "11", id: "11-text-tags", accept: ".txt", files: [fx("11-text-tags", "task-11-doors-pass.txt"), fx("11-text-tags", "task-11-rooms-pass.txt")],
    bad: (t) => t.split('"D-03"').join('"3"'), check: "rows", en: /Not found: D-03/, tr: /etiketlerinde/ },
  { q: "12", id: "12-dimensions-details", accept: ".ifc", files: [fx("12-dimensions-details", "task-12-pass.ifc")],
    bad: (t) => t.split("#150=IFCCARTESIANPOINT((15000.0,0.,0.));").join("#150=IFCCARTESIANPOINT((15200.0,0.,0.));"), check: "locked", en: /120 cm/, tr: /kilitlenmeliydi/ },
  { q: "13", id: "13-schedules", accept: ".txt", files: [fx("13-schedules", "task-13-doors-pass.txt"), fx("13-schedules", "task-13-windows-pass.txt")],
    bad: (t) => t.split('"900"\t"3"').join('"900"\t"4"'), check: "values", en: /filter may be missing/, tr: /süzgeç/ },
];
let base = process.argv[2], server = null;
if (!base) { base = "http://localhost:8337"; server = spawn("php", ["-S", "localhost:8337", "-t", pub], { stdio: "ignore" }); await sleep(600); }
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
    for (const c of CASES) {
      const L = "3.x lesson " + c.q;
      ok(await open(`?lesson=${c.q}&lang=en`), `${L}: the check page loads with ?lesson=${c.q}`);
      ok(await run("document.getElementById('lesson').value") === c.id, `${L}: the lesson is chosen`);
      ok((await run("document.title")).includes("Lesson " + c.q), `${L}: the title names it`);
      const acc = await run("document.getElementById('file').accept");
      ok(acc.split(",").includes(c.accept), `${L}: the file input takes ${c.accept}`, acc);
      for (const [i, F] of c.files.entries()) {
        const r = await run(`(() => { const r = window.checkText(${JSON.stringify(F)}); return { ok: r.ok, bad: r.results.filter(x => !x.ok).map(x => x.id), shown: document.querySelectorAll('#out li').length, head: document.getElementById('head').textContent }; })()`);
        ok(r.ok && r.bad.length === 0 && r.shown >= 4 && r.head === "The model matches the task.", `${L}: passing file ${i + 1} passes on the page`, JSON.stringify(r));
      }
      const w = await run(`(() => { const r = window.checkText(${JSON.stringify(c.bad(c.files[0]))}); const li = document.querySelector('#out li[data-check="${c.check}"]'); return { ok: r.ok, cls: li && li.className, text: li && li.textContent }; })()`);
      ok(!w.ok && w.cls === "error" && c.en.test(w.text || ""), `${L}: a wrong file fails the ${c.check} check`, w.text);
      await run("document.getElementById('lang').click()");
      const tr = await run(`document.querySelector('#out li[data-check="${c.check}"]').textContent`);
      ok(c.tr.test(tr), `${L}: the same message in Turkish`, tr);
      ok(!names(await run("document.body.innerText")), `${L}: the page names no other program`);
    }
    ok(errors.length === 0, "no errors in the console", errors.join(" | "));
  });
} finally {
  if (server) { const gone = new Promise(r => server.on("exit", r)); server.kill(); await gone; }
}
console.log("lessons-p2a-b: " + (failed ? failed + " FAILED" : "all ok"));
process.exitCode = failed ? 1 : 0;
