// node --experimental-websocket bim/tests/bench/checkpage-p2b.mjs [http://localhost:PORT]
// Lesson 14's and the capstone's task checks in the browser: the check page (app/check/?lesson=14, 15) offers
// each lesson, its file input takes .txt and .pdf (and .ifc for 15), each passing fixture passes with no error and no
// warning (text through checkText, PDF bytes through checkBytes, and a PDF chosen in the file input itself), a wrong
// file fails on the check it breaks, the message is there in both languages, the page names no other program, and
// there are no console errors. Lesson 14's tutorial in the tool waits for the sheets interface (p2b-spec.md §12,
// lessons-p2b.mjs).
// Without an address, a php server of its own on port 8409 (the P2b course author's range is 8409-8412), stopped at the end.
import { page, sleep } from "../../../3d/tests/bench/chrome.mjs";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { names } from "../brand-words.mjs";

const pub = fileURLToPath(new URL("../../public/", import.meta.url));
const fxPath = (l, f) => fileURLToPath(new URL(`../../lessons/${l}/fixtures/${f}`, import.meta.url));
const txt = (l, f) => readFileSync(fxPath(l, f), "utf8"), bytes = (l, f) => [...readFileSync(fxPath(l, f))];
// a one-page A3 PDF (the sheets not combined)
const onePage = [..."%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 1190.55 841.89] >>\nendobj\n%%EOF\n"].map(c => c.charCodeAt(0));
const CASES = [
  { q: "14", id: "14-sheets", accept: [".txt", ".pdf"],
    texts: [txt("14-sheets", "task-14-sheets-pass.txt")], pdfs: [["14-sheets", "task-14-sheets-pass.pdf"]],
    bad: (t) => t.replace("L14-B", "L14-XX"), check: "values", en: /Drawn By is "L14-XX"/, tr: /Çizen "L14-XX"/ },
  { q: "15", id: "15-capstone", accept: [".ifc", ".txt", ".pdf"],
    texts: [txt("15-capstone", "task-15-pass.ifc"), txt("15-capstone", "task-15-doors-pass.txt")], pdfs: [["15-capstone", "task-15-sheets-pass.pdf"]],
    bad: (t) => t.replace('"D-02"', '"D-03"'), badOf: 1, check: "rows", en: /Not found: D-02/, tr: /Bulunamayan: D-02/ },
];
let base = process.argv[2], server = null;
if (!base) { base = "http://localhost:8409"; server = spawn("php", ["-S", "localhost:8409", "-t", pub], { stdio: "ignore" }); await sleep(600); }
base = base.replace(/\/$/, "");
let failed = 0;
const ok = (c, what, more = "") => { console.log((c ? "ok   " : "FAIL ") + what + (more !== "" ? "  " + more : "")); if (!c) failed++; return c; };
try {
  await page(async ({ run, send, ws }) => {
    const errors = [];
    ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map(a => a.value).join(" ")); });
    const open = async (q) => {
      await send("Page.navigate", { url: base + "/app/check/" + q });
      for (let i = 0; i < 200; i++) { try { if (await run("document.documentElement.dataset.ready === '1'")) return true; } catch { /* loading */ } await sleep(50); }
      return false;
    };
    const summary = "({ ok: r.ok, bad: r.results.filter(x => !x.ok).map(x => x.id), shown: document.querySelectorAll('#out li').length, head: document.getElementById('head').textContent })";
    for (const c of CASES) {
      const L = (c.q === "14" ? "K18.a K18.b" : "capstone") + " lesson " + c.q;
      ok(await open(`?lesson=${c.q}&lang=en`), `${L}: the check page loads with ?lesson=${c.q}`);
      ok(await run("document.getElementById('lesson').value") === c.id, `${L}: the lesson is chosen`);
      const acc = (await run("document.getElementById('file').accept")).split(",");
      ok(c.accept.every(a => acc.includes(a)), `${L}: the file input takes ${c.accept.join(", ")}`, acc.join(","));
      for (const [i, F] of c.texts.entries()) {
        const r = await run(`await (async () => { const r = await window.checkText(${JSON.stringify(F)}); return ${summary}; })()`);
        ok(r.ok && r.bad.length === 0 && r.shown >= 3 && r.head === "The model matches the task.", `${L}: passing text file ${i + 1} passes on the page`, JSON.stringify(r));
      }
      for (const [l, f] of c.pdfs) {
        const r = await run(`await (async () => { const r = await window.checkBytes(${JSON.stringify(bytes(l, f))}); return ${summary}; })()`);
        ok(r.ok && r.bad.length === 0 && r.shown === 3, `${L}: the passing PDF passes on the page (bytes)`, JSON.stringify(r));
        // the same PDF chosen in the page's own file input
        await run("document.getElementById('out').replaceChildren()");
        const { root } = await send("DOM.getDocument", {}), { nodeId } = await send("DOM.querySelector", { nodeId: root.nodeId, selector: "#file" });
        await send("DOM.setFileInputFiles", { nodeId, files: [fxPath(l, f)] });
        let li = 0; for (let k = 0; k < 60 && li < 3; k++) { await sleep(50); li = await run("document.querySelectorAll('#out li').length"); }
        const pages = await run("document.querySelector('#out li[data-check=\"pdf:pages\"]')?.className");
        ok(li === 3 && pages === "ok", `${L}: the PDF chosen in the file input is read as bytes and passes`, `${li} ${pages}`);
      }
      const one = await run(`await (async () => { const r = await window.checkBytes(${JSON.stringify(onePage)}); const li = document.querySelector('#out li[data-check="pdf:pages"]'); return { ok: r.ok, cls: li && li.className, text: li && li.textContent }; })()`);
      ok(!one.ok && one.cls === "error" && /combine/.test(one.text), `${L}: a one-page PDF fails the page count`, one.text);
      const w = await run(`await (async () => { const r = await window.checkText(${JSON.stringify(c.bad(c.texts[c.badOf ?? 0]))}); const li = document.querySelector('#out li[data-check="${c.check}"]'); return { ok: r.ok, cls: li && li.className, text: li && li.textContent }; })()`);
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
console.log("checkpage-p2b: " + (failed ? failed + " FAILED" : "all ok"));
process.exitCode = failed ? 1 : 0;
