// node --experimental-websocket bim/tests/bench/portfolio.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// Lesson 25's portfolio (K21.p, K21.q) through the interface, as the tutorial does it: the sample house with a door
// schedule and a name typed in its sheet's Drawn by; File › Portfolio (also in All and by the search); the dialog
// offers the project in this browser with its sheets, views, schedules, IFC and history ticked; a second project
// added from a file; the personal fields start empty, a name typed is cleared by Clear the personal fields (and,
// after a portfolio was made with it, its files go too); a reflection typed (and not carried over to another project); the portfolio made: an HTML file, a PDF and a zip to download, each under 25 MB. The HTML holds the
// cover note, the sheet as a picture and its PDF, the views (the 3D one as a JPEG), the schedule, the IFC summary,
// the history and the reflection, and no name the student did not type. Then the HTML is opened in a frame without
// scripts, with the browser's network watched: every picture shows and no request goes out (0). The dialog in English.
// Every check's name but the last starts with its objective. Without an address, a php server of its own on port 9101.
import { check, sleep } from "./kit.mjs";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const set = (sel, value) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("input", { bubbles: true })); s.dispatchEvent(new Event("change", { bubbles: true })); })()`;
await check("portfolio", async ({ run, send, ok, shot, click, until, ws }) => {
  const txt = (sel) => run(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); return el ? el.textContent.trim() : null; })()`);
  const runAsync = async (code) => { await run(`window.__r = undefined; (${code}).then(r => { window.__r = JSON.stringify(r); }, e => { window.__r = JSON.stringify({ error: String(e) }); })`); await until(`window.__r !== undefined`, 60000); return JSON.parse(await run(`window.__r`)); };
  await run(`window.prompt = (q, d) => d; window.confirm = () => true;`);
  // ---- the sample house, a door schedule, a name in the sheet's title block (a people field)
  await run(`bimTest.run("help.sample")`); await sleep(300);
  await run(`(() => { const { commit, project, SC, SM } = bimTest; let p = project(); [p] = SC.addSchedule(p, { category: "door" }); const a = SM.sheets(p)[0].id; p = SM.setSheet(p, a, { drawnBy: "Zeynep Kaya" }); commit(p); })()`); await sleep(200);
  ok((await run(`bimTest.SM.sheets(bimTest.project())[0].values.drawnBy`)) === "Zeynep Kaya", "K21.q: the sample house's sheet A101 has a name in Drawn by (a people field)");

  // ---- File › Portfolio
  await click(`#menu-file [data-cmd="file.portfolio"]`); await sleep(250);
  ok((await run(`document.getElementById("portfolio").open`)) && (await txt(`#portfolio header h2`)) === "Portfolyo", "K21.p: File › Portfolyo opens the Portfolio dialog");
  ok((await run(`(() => { const e = document.querySelector('#portfolio [data-pf-entry="current"]'); return !!e && e.querySelector('[data-pf="on"]').checked && e.querySelectorAll('[data-pf-sheet]:checked').length === 1 && e.querySelector('[data-pf="ifc"]').checked && e.querySelector('[data-pf="history"]').checked && e.querySelectorAll('[data-pf-schedule]:checked').length === 1; })()`)),
    "K21.p: the project in this browser is offered with its sheet, schedule, IFC and history ticked");
  ok((await run(`document.querySelectorAll('#portfolio [data-pf-view]:checked').length >= 3 && [...document.querySelectorAll('#portfolio [data-pf-view]:checked')].some(i => bimTest.VM.view(bimTest.project(), i.dataset.pfView).kind === "3d")`)), "K21.p: the plans, the section and the 3D view are ticked under Views");
  ok((await run(`["name", "school", "contact"].every(k => document.querySelector('#portfolio [data-pf-personal="' + k + '"]').value === "")`)), "K21.q: the personal fields (name, school, contact) start empty");
  ok((await run(`document.querySelector('#portfolio [data-pf="strip"]').checked && document.querySelector('#portfolio [data-pf-people]')?.dataset.pfPeople === "1"`)), "K21.q: Empty the people fields of the title blocks is ticked, and the dialog says one people field is filled");
  await shot("dialog");
  await run(`document.getElementById("portfolio").close()`);
  // ---- the same command in All and by the search
  await click(`#allsheet [data-cmd="file.portfolio"]`); await sleep(200);
  ok((await run(`document.getElementById("portfolio").open`)), "K21.p: All › File › Portfolio opens the same dialog");
  const found = await runAsync(`(async () => { const c = await import("./app/ui/commands.js"); return ["portfolyo", "portfolio", "sunum"].map(q => c.search(q)[0]?.id); })()`);
  ok(JSON.stringify(found) === '["file.portfolio","file.portfolio","file.portfolio"]', "K21.p: the command search finds Portfolio by portfolyo, portfolio and sunum", JSON.stringify(found));

  // ---- a second project from a file
  await runAsync(`(async () => { const F = await import("./app/project-file.js"); const p = bimTest.project(); await bimTest.portfolio.add(F.toJSON({ ...p, name: "İkinci proje" }), "ikinci-proje.json"); return true; })()`); await sleep(150);
  ok((await run(`document.querySelectorAll('#portfolio [data-pf-entry]').length`)) === 2 && /İkinci proje/.test(await txt(`#portfolio [data-pf-entry="file1"]`)), "K21.p: a project added from a file is a second entry");
  await click(`#portfolio [data-act="pf-remove"][data-entry="file1"]`); await sleep(120);
  ok((await run(`document.querySelectorAll('#portfolio [data-pf-entry]').length`)) === 1, "K21.p: Remove takes the file's project out again");

  // ---- personal fields: typed, then cleared in one action
  await run(set(`#portfolio [data-pf-personal="name"]`, "Ali Veli")); await run(set(`#portfolio [data-pf-personal="school"]`, "Bir Okul"));
  await click(`#portfolio [data-act="pf-clear"]`); await sleep(120);
  ok((await run(`["name", "school", "contact"].every(k => document.querySelector('#portfolio [data-pf-personal="' + k + '"]').value === "")`)), "K21.q: Clear the personal fields empties name, school and contact in one action");
  ok((await run(`Object.keys(localStorage).every(k => !/Ali Veli|Bir Okul/.test(localStorage.getItem(k)))`)), "K21.q: the personal fields are never kept in the browser's storage");
  await run(set(`#portfolio textarea[data-pf="reflection"][data-entry="current"]`, "Kesiti merdivenin üstünden geçirdim."));
  await run(set(`#portfolio [data-pf="hours"]`, "6"));
  await click(`#portfolio [data-pf="zip"]`); await sleep(60);

  // ---- make it
  await click(`#portfolio [data-act="pf-make"]`);
  ok(await until(`!!document.querySelector('#portfolio [data-pf-result]')`, 60000), "K21.p: Make the portfolio gives the files to download");
  const files = await run(`[...document.querySelectorAll('#portfolio [data-pf-download]')].map(b => b.dataset.pfDownload).join(",")`);
  ok(files === "html,pdf,zip" && (await run(`document.querySelectorAll('#portfolio [data-pf-over]').length`)) === 0, "K21.p: an HTML file, a PDF and a zip, none above 25 MB", files);
  await shot("made");
  await click(`#portfolio [data-pf-download="pdf"]`); await sleep(100);
  const pdf = await runAsync(`(async () => { const d = bimTest.lastDownload(); const { readPdfInfo } = await import("./app/check/checks-p2b.js"); const i = await readPdfInfo(d.text); return { name: d.name, head: String.fromCharCode(...d.text.slice(0, 5)), pages: i.pages.length, author: /\\/Author/.test(new TextDecoder("latin1").decode(d.text)) }; })()`);
  ok(pdf.head === "%PDF-" && pdf.pages >= 5 && !pdf.author && /\.pdf$/.test(pdf.name), "K21.p: the PDF: cover, the project's pages, the sheet, the views; no author", JSON.stringify(pdf));
  await click(`#portfolio [data-pf-download="zip"]`); await sleep(100);
  const zip = await run(`(() => { const d = bimTest.lastDownload(), s = new TextDecoder("latin1").decode(d.text); return { pk: s.slice(0, 2), ifc: /\\.ifc/.test(s), pdf: (s.match(/paftalar\\.pdf/g) || []).length > 0, txt: /kapi-listesi\\.txt|liste\\.txt/.test(s), html: /\\.html/.test(s) }; })()`);
  ok(zip.pk === "PK" && zip.ifc && zip.pdf && zip.txt && zip.html, "K21.p: the zip holds the open files: IFC, the sheets' PDF, the schedule as text, the HTML", JSON.stringify(zip));
  await click(`#portfolio [data-pf-download="html"]`); await sleep(100);
  const H = await run(`(() => { const d = bimTest.lastDownload(); return typeof d.text === "string" ? d.text : new TextDecoder().decode(d.text); })()`);
  ok(/Bir eğitim aracında yapıldı/.test(H) && /Süre: 6 saat/.test(H), "K21.p: the HTML's cover says it was made in a learning tool, with the hours typed");
  ok(/A101 - /.test(H) && /src='data:image\/svg\+xml,<svg /.test(H) && /zip'te: 01-[a-z0-9-]+\/[a-z0-9-]+-paftalar\.pdf/.test(H) && !/data:application\/pdf;base64,/.test(H), "K21.p: the sheet as a picture; its PDF, in the zip, named there and not carried twice");
  ok(/data:image\/jpeg;base64,/.test(H), "K21.p: the 3D view's picture, drawn from the 3D view, as a JPEG");
  ok(/IfcWall/.test(H) && /Kat 0/.test(H) && /Kapı listesi|Kapı/.test(H) && /Kesiti merdivenin üstünden geçirdim\./.test(H) && /Değişiklik geçmişi/.test(H), "K21.p: the IFC summary (counts, storeys), the schedule, the history and the reflection");
  ok(!/Zeynep Kaya|Ali Veli|Bir Okul/.test(H) && !/data-personal=/.test(H), "K21.q: no name the student did not type: the title block's Drawn by emptied, the cleared fields absent");
  ok(!/<script|<link|@import|src=["'](?!data:)|href="(?!data:|#)/i.test(H), "K21.p: the HTML has no script, no linked file, no address but data: and its own anchors");
  const pageCheck = await runAsync(`(async () => { const C = await import("./app/check/checks-capstone.js"); return C.checkPortfolioPage(${JSON.stringify(H)}).results.map(r => r.id + ":" + r.ok); })()`);
  ok(JSON.stringify(pageCheck) === '["portfolio:made:true","portfolio:offline:true"]', "K21.p: lesson 18's checker takes this page as the tool's portfolio page, offline", JSON.stringify(pageCheck));

  // ---- a name typed, the portfolio made, then Clear: the files made with the name go too
  await run(`bimTest.portfolio.open()`); await sleep(150);
  await run(set(`#portfolio [data-pf-personal="name"]`, "Ali Veli"));
  await click(`#portfolio [data-act="pf-make"]`);
  ok((await until(`!!document.querySelector('#portfolio [data-pf-result]')`, 60000)) && /Ali Veli/.test(await run(`bimTest.portfolio.current()?.html || ""`)), "K21.q: a name typed is on the portfolio made");
  await click(`#portfolio [data-act="pf-clear"]`); await sleep(150);
  ok((await run(`document.querySelectorAll('#portfolio [data-pf-download]').length`)) === 0 && (await run(`bimTest.portfolio.current() === null`)) && (await run(`document.querySelector('#portfolio [data-pf="strip"]').checked`)),
    "K21.q: Clear the personal fields also drops the files made with the name: no download button, nothing kept, the people-field box ticked again");
  await run(`document.getElementById("portfolio").close()`);

  // ---- the HTML opened in a frame without scripts; the network watched
  const reqs = [];
  const listen = (e) => { const m = JSON.parse(e.data); if (m.method === "Network.requestWillBeSent") reqs.push(m.params.request.url); };
  ws.addEventListener("message", listen);
  await send("Network.enable");
  await run(`document.getElementById("portfolio").close()`);
  await run(`(() => { window.__pf = ${JSON.stringify(H)}; const f = document.createElement("iframe"); f.id = "pf-frame"; f.setAttribute("sandbox", "allow-same-origin"); f.style.cssText = "position:fixed;inset:20px;width:900px;height:800px;z-index:9999;background:#fff"; f.srcdoc = window.__pf; document.body.append(f); })()`);
  await until(`(() => { const d = document.getElementById("pf-frame").contentDocument; return d && d.readyState === "complete" && [...d.images].length > 0 && [...d.images].every(i => i.complete); })()`, 20000);
  await sleep(800);
  const shown = await run(`(() => { const d = document.getElementById("pf-frame").contentDocument; return { n: d.images.length, drawn: [...d.images].filter(i => i.naturalWidth > 0).length, scripts: d.scripts.length, title: d.title }; })()`);
  ok(shown.n >= 5 && shown.drawn === shown.n && shown.scripts === 0, "K21.p: opened without scripts, every picture of the HTML shows", JSON.stringify(shown));
  await shot("html");
  const out = reqs.filter(u => !/^(data|about|blob):/.test(u));
  ok(out.length === 0, "K21.p: opening the portfolio makes 0 network requests", out.slice(0, 3).join(" "));
  // (the watch itself: a page with one picture from the server is seen asking for it)
  reqs.length = 0;
  await run(`(() => { const f = document.createElement("iframe"); f.id = "pf-control"; f.setAttribute("sandbox", "allow-same-origin"); f.srcdoc = '<img src="' + location.origin + '/app/ui/style.css?control">'; document.body.append(f); })()`);
  await until(`(() => { const d = document.getElementById("pf-control").contentDocument; return d && d.readyState === "complete"; })()`, 10000); await sleep(500);
  ok(reqs.filter(u => /control/.test(u)).length === 1, "K21.p: the network watch does see a request when a page makes one (the count above is real)", reqs.join(" "));
  await run(`document.getElementById("pf-control").remove()`);
  if (process.argv[3]) writeFileSync(join(process.argv[3], "portfolio.html"), H);
  await send("Network.disable"); ws.removeEventListener("message", listen);
  await run(`document.getElementById("pf-frame").remove()`);

  // ---- another project opened: the choices and the reflection start again from its defaults
  await run(`bimTest.portfolio.open()`); await sleep(150);
  ok(/Kesiti merdivenin/.test(await run(`document.querySelector('#portfolio textarea[data-pf="reflection"][data-entry="current"]').value`)), "K21.p: the reflection stays while the same project is open");
  await run(`document.getElementById("portfolio").close()`);
  const g0 = await run(`bimTest.project().guid`);
  await run(`bimTest.run("help.sample")`); await sleep(300);
  await run(`bimTest.portfolio.open()`); await sleep(150);
  ok((await run(`bimTest.project().guid`)) !== g0 && (await run(`document.querySelector('#portfolio textarea[data-pf="reflection"][data-entry="current"]').value`)) === "" && (await run(`document.querySelectorAll('#portfolio [data-pf-schedule]:checked').length`)) === (await run(`bimTest.SC.schedules(bimTest.project()).length`)),
    "K21.p: after another project is opened, its own defaults: no reflection carried over from the other project");
  await run(`document.getElementById("portfolio").close()`);

  // ---- English
  await run(`bimTest.switchLang("en")`); await sleep(200);
  await click(`#menu-file [data-cmd="file.portfolio"]`); await sleep(200);
  ok((await txt(`#portfolio header h2`)) === "Portfolio" && /Clear the personal fields/.test(await txt(`#portfolio [data-act="pf-clear"]`)), "K21.q: the dialog in English, with Clear the personal fields");
  await run(`document.getElementById("portfolio").close()`);
  await run(`bimTest.run("help.lessons")`); await sleep(150);
  ok((await run(`[...document.querySelectorAll('#lessons [data-lesson]')].map(li => li.dataset.lesson + " " + li.textContent)`)).includes("25 The portfolio: showing your work in files others can open"), "K21.p: the Lessons list names lesson 25");
  await run(`document.getElementById("lessons").close()`);
  ok(true, "portfolio: done");
}, { port: 9101 });
