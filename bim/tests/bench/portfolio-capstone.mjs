// node --experimental-websocket bim/tests/bench/portfolio-capstone.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// A capstone brief's check report in the portfolio (lesson 18 wired into lesson 25), through the interface: brief 1's
// reference project (the lesson's fixture) opened in the tool and checked in Help › Capstone check; File › Portfolio
// then starts that project on brief 1; the portfolio made holds the check report (every check passing, the evidence by
// criterion, the note on what is checked on the lesson file check page) with no people value in it; and the page the
// tool made, dropped on the lesson file check page with brief 1's other files, passes the package with complete
// evidence. Without an address, a php server of its own on port 9109.
import { check, sleep } from "./kit.mjs";
import { readFileSync, readdirSync } from "node:fs";

const FX = new URL("../../lessons/18-capstone-projects/fixtures/", import.meta.url);
const files = readdirSync(FX).sort().map(f => ({ name: f, bytes: [...readFileSync(new URL(f, FX))] }));
const project = readFileSync(new URL("brief-1-project.json", FX), "utf8");
await check("portfolio-capstone", async ({ run, send, ok, shot, click, until, base }) => {
  const runAsync = async (code) => { await run(`window.__r = undefined; (${code}).then(r => { window.__r = JSON.stringify(r); }, e => { window.__r = JSON.stringify({ error: String(e) }); })`); await until(`window.__r !== undefined`, 60000); return JSON.parse(await run(`window.__r`)); };
  await run(`window.prompt = (q, d) => d; window.confirm = () => true;`);
  await runAsync(`(async () => { const F = await import("./app/project-file.js"), St = await import("./app/ui/state.js"); St.replace(F.fromJSON(${JSON.stringify(project)})); return 1; })()`);
  await sleep(300);
  // a name in Drawn by, which the portfolio must leave out
  await run(`(() => { const { commit, project, SM } = bimTest; let p = project(); for (const s of SM.sheets(p)) p = SM.setSheet(p, s.id, { drawnBy: "Zeynep Kaya" }); commit(p); })()`); await sleep(200);
  // ---- the Portfolio dialog before any check: no brief
  await run(`bimTest.run("file.portfolio")`); await sleep(250);
  const before = await run(`document.querySelector('#portfolio select[data-pf="brief"][data-entry="current"]').value`);
  const options = await run(`[...document.querySelectorAll('#portfolio select[data-pf="brief"][data-entry="current"] option')].map(o => o.value)`);
  ok(before === "" && ["l15", "18-1", "18-2", "18-3", "18-4"].every(id => options.includes(id)), "K21.a: the Portfolio dialog offers the four briefs of lesson 18; no brief before a check", JSON.stringify({ before, options }));
  await run(`document.getElementById("portfolio").close()`);
  // ---- Help › Capstone check on brief 1
  await run(`bimTest.run("help.capstone")`); await sleep(200);
  await click(`#sheetdlg [data-act="cap-run"]`); await sleep(200);
  ok((await run(`document.querySelector("#sheetdlg [data-cap-head]")?.dataset.capHead`)) === "ok", "K21.a: brief 1's reference passes the Capstone check in the tool");
  await click(`#sheetdlg [data-act="dlg-cancel"]`); await sleep(100);
  // ---- the portfolio starts on the brief just checked
  await run(`bimTest.run("file.portfolio")`); await sleep(250);
  const brief = await run(`document.querySelector('#portfolio select[data-pf="brief"][data-entry="current"]').value`);
  ok(brief === "18-1", "K21.a: File › Portfolio starts the project on the brief checked in Capstone check", brief);
  await shot("dialog");
  await click(`#portfolio [data-act="pf-make"]`);
  ok(await until(`!!document.querySelector('#portfolio [data-pf-result]')`, 60000), "K21.a: Make the portfolio gives the files");
  await click(`#portfolio [data-pf-download="html"]`); await sleep(100);
  const H = await run(`(() => { const d = bimTest.lastDownload(); return typeof d.text === "string" ? d.text : new TextDecoder().decode(d.text); })()`);
  ok(/Denetim: Proje 1: tek katlı ev/.test(H) && /Kanıt tamam: bütün denetimler geçti\. Bu bir not değildir\./.test(H) && !/class="error"/.test(H), "K21.a: the portfolio holds brief 1's check report, every check passing, not a mark");
  ok(/Rubriğin otomatik kanıtı, ölçüte göre:/.test(H) && /Değişim \(IFC\): tutuyor/.test(H) && /Geçmiş: tutuyor/.test(H), "K21.a: the report gives the rubric's automatic evidence by criterion");
  ok(/Ara kayıtlar ve portfolyo sayfasının kendisi buradan denetlenemez/.test(H) && /IDS ile denetim daha sonra gelecek/.test(H), "K21.a: the report says what only the lesson file check page checks, and that IDS comes later");
  ok(/Her paftada Çizen dolu\./.test(H) && !/Zeynep Kaya/.test(H), "K21.q: the report says Drawn by is filled, and the name itself is not in the portfolio");
  // ---- the page the tool made passes as the package's portfolio page
  await send("Page.navigate", { url: base + "/app/check/?lesson=18.1&lang=tr" });
  ok(await until(`document.documentElement.dataset.ready === "1"`), "K21.a: the lesson file check page loads with ?lesson=18.1");
  const pkg = files.map(f => (f.name.endsWith(".html") ? { name: "portfolyo.html", bytes: [...new TextEncoder().encode(H)] } : f));
  const r = await runAsync(`(async () => { const r = await window.checkFiles(${JSON.stringify(pkg)}); return { ok: r.ok, bad: r.results.filter(x => !x.ok && x.severity === "error").map(x => x.id), offline: r.results.find(x => x.id === "portfolio:offline")?.ok, ev: document.getElementById("evidence").dataset.complete }; })()`);
  ok(r.ok && r.offline === true && r.ev === "1", "K21.a: the portfolio the tool made passes as the package's portfolio page, with complete evidence", JSON.stringify(r));
  await shot("page");
}, { port: 9109 });
