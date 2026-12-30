// node --experimental-websocket bim/tests/bench/capstone.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// Lesson 18's capstone check through the interface, as the tutorial does it: the command search finds Capstone check
// (by "bitirme", "capstone", "rubrik"); the dialog offers the four briefs; a new project fails brief 1 and the evidence
// is not complete; brief 1's reference project (the lesson's fixture, opened in the tool) passes with complete
// evidence; a room's name taken away fails on rooms:named and comes back; the revision's date cleared fails the history
// and typed again in the Revisions dialog passes; the dialog in English; then the lesson file check page with brief
// 1's whole package dropped together (several files): it passes with "evidence complete", fails without the interim
// save, with an empty page in the portfolio's place and with a portfolio page that loads from the network; the Lessons list names lesson 18. Every check's name but
// the last two starts with its objective. Without an address, a php server of its own on port 9104.
import { check, sleep } from "./kit.mjs";
import { readFileSync, readdirSync } from "node:fs";

const FX = new URL("../../lessons/18-capstone-projects/fixtures/", import.meta.url);
const files = readdirSync(FX).sort().map(f => ({ name: f, bytes: [...readFileSync(new URL(f, FX))] }));
const project = readFileSync(new URL("brief-1-project.json", FX), "utf8");
const set = (sel, value) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("input", { bubbles: true })); s.dispatchEvent(new Event("change", { bubbles: true })); })()`;

await check("capstone", async ({ run, send, ok, shot, click, until, base }) => {
  const runAsync = async (code) => { await run(`window.__r = undefined; (${code}).then(r => { window.__r = JSON.stringify(r); }, e => { window.__r = JSON.stringify({ error: String(e) }); })`); await until(`window.__r !== undefined`, 30000); return JSON.parse(await run(`window.__r`)); };
  const dlg = () => run(`(() => { const d = document.getElementById("sheetdlg"); return { open: d.open, title: d.querySelector("header h2")?.textContent, head: d.querySelector("[data-cap-head]")?.dataset.capHead || null, complete: d.querySelector(".cap-evidence")?.dataset.complete || null, errors: [...d.querySelectorAll("li.cap-error")].map(li => li.dataset.check), lines: d.querySelectorAll(".cap-list li").length }; })()`);
  const line = (id) => run(`(() => { const li = document.querySelector('#sheetdlg li[data-check="${id}"]'); return li ? { cls: li.className, text: li.textContent } : null; })()`);
  const checkNow = async () => { await click(`#sheetdlg [data-act="cap-run"]`); await sleep(200); return dlg(); };
  await run(`window.prompt = (q, d) => d; window.confirm = () => true;`);

  // ---- the command: found by its words, opened from All
  const found = await runAsync(`(async () => { const c = await import("./app/ui/commands.js"); return ["bitirme", "capstone", "rubrik", "bitirme projesi denetimi"].map(q => c.search(q)[0]?.id); })()`);
  ok(JSON.stringify(found) === '["help.capstone","help.capstone","help.capstone","help.capstone"]', "K21.a: the command search finds Capstone check by bitirme, capstone, rubrik and its name", JSON.stringify(found));
  await click(`[data-cmd="help.capstone"]`); await sleep(200);
  const briefs = await run(`[...document.querySelectorAll('#sheetdlg select[data-key="cap-brief"] option')].map(o => o.value + " " + o.textContent)`);
  ok((await dlg()).open && (await dlg()).title === "Bitirme projesi denetimi" && JSON.stringify(briefs.map(b => b.split(" ")[0])) === '["18-1","18-2","18-3","18-4"]' && /Proje 1: tek katlı ev/.test(briefs[0]), "K21.a: All › Help › Capstone check opens the dialog with the four briefs", JSON.stringify(briefs));

  // ---- a new project does not meet brief 1
  let d = await checkNow();
  ok(d.head === "bad" && d.complete === "0" && d.errors.includes("rooms") && d.errors.includes("sheets") && d.lines > 20, "K21.a: a new project fails brief 1 on rooms and sheets; the evidence is not complete", JSON.stringify(d));
  await shot("new");
  await click(`#sheetdlg [data-act="dlg-cancel"]`); await sleep(100);

  // ---- brief 1's reference project opened in the tool passes
  await runAsync(`(async () => { const F = await import("./app/project-file.js"), St = await import("./app/ui/state.js"); St.replace(F.fromJSON(${JSON.stringify(project)})); return 1; })()`);
  await sleep(300);
  await run(`bimTest.run("help.capstone")`); await sleep(200);
  d = await checkNow();
  ok(d.head === "ok" && d.complete === "1" && d.errors.length === 0, "K21.a: brief 1's reference project passes in the tool with complete evidence", JSON.stringify(d));
  ok(/Projenin otomatik kanıtı tamam \(bir not değildir\)/.test(await run(`document.querySelector("#sheetdlg .cap-evidence").textContent`)) && /bitirme projesi bu araçta/i.test(await run(`document.getElementById("sheetdlg").textContent`)), "K21.c: the dialog says the evidence is not a grade and gives the honest limit");
  await shot("pass");
  // a room's name taken away, then given back
  await run(`(() => { const { M, project, commit, ev } = bimTest, p = project(), r = p.elements.find(e => e.category === "room" && ev().values(e.id).number === "02"); commit(M.setParam(p, r.id, "name", "Oda")); })()`); await sleep(150);
  d = await checkNow();
  const named = await line("rooms:named");
  ok(d.head === "bad" && d.complete === "0" && named && named.cls === "cap-error" && /02 Oda/.test(named.text), "K21.a: the room 02 renamed to the default name fails on rooms:named, saying which room", JSON.stringify(named));
  await runAsync(`(async () => { (await import("./app/ui/state.js")).undo(); return 1; })()`); await sleep(150);
  d = await checkNow();
  ok(d.head === "ok" && d.complete === "1", "K21.a: undone, it passes again", JSON.stringify(d));
  await click(`#sheetdlg [data-act="dlg-cancel"]`); await sleep(100);

  // ---- K21.b: the revision's date: cleared fails the history, typed in the Revisions dialog passes
  await run(`bimTest.run("file.revisions")`); await sleep(200);
  await run(set(`#sheetdlg input[data-key="rev-date-0"]`, "")); await sleep(150);
  await click(`#sheetdlg [data-act="dlg-cancel"]`); await sleep(100);
  await run(`bimTest.run("help.capstone")`); await sleep(200);
  d = await checkNow();
  const rev = await line("history:revisions");
  ok(rev && rev.cls === "cap-error" && /0 revizyon/.test(rev.text) && d.complete === "0", "K21.b: a revision without a date is not counted: the history fails", JSON.stringify(rev));
  await click(`#sheetdlg [data-act="dlg-cancel"]`); await sleep(100);
  await run(`bimTest.run("file.revisions")`); await sleep(200);
  await run(set(`#sheetdlg input[data-key="rev-date-0"]`, "2027-01-10")); await sleep(150);
  await click(`#sheetdlg [data-act="dlg-cancel"]`); await sleep(100);
  await run(`bimTest.run("help.capstone")`); await sleep(200);
  d = await checkNow();
  ok(d.complete === "1" && (await line("history:revisions"))?.cls === "cap-ok", "K21.b: the date typed in the Revisions dialog: the history holds again", JSON.stringify(d));
  // ---- English
  await click(`#sheetdlg [data-act="dlg-cancel"]`); await sleep(100);
  await run(`bimTest.switchLang("en")`); await sleep(200);
  await run(`bimTest.run("help.capstone")`); await sleep(200);
  d = await checkNow();
  ok(d.title === "Capstone check" && /automatic evidence is complete \(not a grade\)/.test(await run(`document.querySelector("#sheetdlg .cap-evidence").textContent`)) && /Project 1: a single-storey house/.test(await run(`document.querySelector('#sheetdlg select[data-key="cap-brief"]').selectedOptions[0].textContent`)), "K21.a: the dialog in English", JSON.stringify(d));
  await shot("en");
  await click(`#sheetdlg [data-act="dlg-cancel"]`); await sleep(100);
  // ---- the Lessons list names lesson 18
  await run(`bimTest.run("help.lessons")`); await sleep(150);
  const lessons = await run(`[...document.querySelectorAll('#lessons [data-lesson]')].map(li => li.dataset.lesson + " " + li.textContent)`);
  ok(lessons.some(l => /^18 Capstone projects/.test(l)) && lessons.some(l => /^15 Level 1 final task/.test(l)), "the Lessons list names lesson 18 and lesson 15's new name", JSON.stringify(lessons.slice(-4)));
  await run(`document.getElementById("lessons").close()`);

  // ---- the lesson file check page: the whole package at once
  await send("Page.navigate", { url: base + "/app/check/?lesson=18.1&lang=en" });
  ok(await until(`document.documentElement.dataset.ready === "1"`), "K21.a: the check page loads with ?lesson=18.1");
  ok((await run(`document.getElementById("lesson").value`)) === "18-capstone-projects:1" && (await run(`document.getElementById("file").multiple`)) === true && /\.json/.test(await run(`document.getElementById("file").accept`)), "K21.a: brief 1 is chosen and the file input takes several files, .json among them");
  const page = (list) => runAsync(`(async () => { const r = await window.checkFiles(${JSON.stringify(list)}); return { ok: r.ok, bad: r.results.filter(x => !x.ok && x.severity === "error").map(x => x.id), shown: document.querySelectorAll("#out li").length, ev: document.getElementById("evidence").dataset.complete, evText: document.getElementById("evidence").textContent }; })()`);
  let r = await page(files);
  ok(r.ok && r.bad.length === 0 && r.ev === "1" && /not a grade/.test(r.evText) && r.shown > 40, "K21.a: brief 1's package dropped together passes on the page with complete evidence", JSON.stringify({ ...r, evText: undefined }));
  r = await page(files.filter(f => !/save-1/.test(f.name)));
  ok(!r.ok && JSON.stringify(r.bad) === '["history:saves"]' && r.ev === "0", "K21.b: without the interim save the package fails on history:saves", JSON.stringify(r.bad));
  r = await page(files.map(f => (f.name.endsWith(".html") ? { ...f, bytes: [...new TextEncoder().encode("<!doctype html><html><head></head><body></body></html>")] } : f)));
  ok(!r.ok && JSON.stringify(r.bad) === '["portfolio:made"]' && r.ev === "0", "K21.a: an empty page in the portfolio's place fails: it is not the tool's portfolio page", JSON.stringify(r.bad));
  // (the fixture's own page, the tool's, with one style sheet from another site added)
  const net = files.map(f => (f.name.endsWith(".html") ? { ...f, bytes: [...new TextEncoder().encode(new TextDecoder().decode(Uint8Array.from(f.bytes)).replace("</head>", '<link rel="stylesheet" href="https://example.org/x.css"></head>'))] } : f));
  r = await page(net);
  ok(!r.ok && JSON.stringify(r.bad) === '["portfolio:offline"]', "K21.a: a portfolio page that loads from the network fails", JSON.stringify(r.bad));
  await run(`document.getElementById("lang").click()`); await sleep(100);
  ok(/ara kayıt/.test(await run(`document.getElementById("out").textContent`)) || /ağa bağlanıyor/.test(await run(`document.getElementById("out").textContent`)), "K21.a: the page's messages in Turkish");
  await shot("page");
}, { port: 9104 });
