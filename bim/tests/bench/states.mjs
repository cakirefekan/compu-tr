// node --experimental-websocket bim/tests/bench/states.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// Lesson 17's light practice of the common data environment idea (K20.c) through the interface, as the tutorial does
// it: two sheets; the sheet's properties show Work in progress and open the Sheet states dialog; a new sheet offers
// Share only; A101 shared with a date and a note (journal entry 1); a move without a note refused; the dialog found in
// All and by the search ("WIP"); back to work in progress, shared again, published; A102 still offers Share only; the
// sheet renumbered while the journal keeps the old number; the journal saved in the project file; the dialog in
// English; the Lessons list names lessons 16 and 17. Every check's name but the last starts with its objective. Without an address, a php server of its own on port 8287.
import { check, sleep } from "./kit.mjs";

const set = (sel, value) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("input", { bubbles: true })); s.dispatchEvent(new Event("change", { bubbles: true })); })()`;
await check("states", async ({ run, ok, shot, click, at, tool, mode, pip, until }) => {
  const S = (js) => run(`(() => { const { S, SM, ST, project } = bimTest, p = project(); return ${js}; })()`);
  const runAsync = async (code) => { await run(`window.__r = undefined; (${code}).then(r => { window.__r = JSON.stringify(r); }, e => { window.__r = JSON.stringify({ error: String(e) }); })`); await until(`window.__r !== undefined`); return JSON.parse(await run(`window.__r`)); };
  const txt = (sel) => run(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); return el ? el.textContent.trim() : null; })()`);
  const moves = (id) => run(`[...document.querySelectorAll('#sheetdlg [data-st-sheet="${id}"]')].map(b => b.dataset.stMove)`);
  const move = async (id, to, date, note) => { await run(set(`#sheetdlg input[data-key="st-date"]`, date)); await run(set(`#sheetdlg input[data-key="st-note"]`, note)); await click(`#sheetdlg [data-st-move="${to}"][data-st-sheet="${id}"]`); await sleep(150); };
  await run(`window.prompt = (q, d) => d; window.confirm = () => true;`);
  await pip(false); await sleep(80);
  await run(`(() => { const v = bimTest.plan.view; v.cx = 500; v.cy = 300; v.k = 0.5; bimTest.plan.redraw(); })()`);
  await tool("wall"); await mode("rect"); await at(0, 0); await at(1000, 600); await tool("select");
  const plan0 = await S(`S.view`);
  for (const [num, name, view] of [["A101", "Zemin kat planı", plan0], ["A102", "Notlar", ""]]) {
    await click(`[data-cmd="sheet.new"]`); await sleep(150);
    await run(set(`#sheetdlg input[data-key="new-sheet-number"]`, num)); await run(set(`#sheetdlg input[data-key="new-sheet-name"]`, name));
    await run(set(`#sheetdlg select[data-key="new-sheet-view"]`, view));
    await click(`[data-act="new-sheet-ok"]`); await sleep(200);
  }
  const [a, b] = await S(`SM.sheets(p).map(s => s.id)`);
  await click(`#tree [data-open-sheet="${a}"]`); await sleep(150);
  ok((await txt(`#props [data-key="sheet-state-value"]`)) === "Devam eden çalışma", "K20.c: a new sheet's properties show Information container state: Work in progress");

  // ---- the dialog from the sheet's properties: Share only, no moves yet
  await click(`#props [data-act="sheet-states-props"]`); await sleep(150);
  ok((await run(`document.querySelectorAll('#sheetdlg [data-st-row]').length`)) === 2 && JSON.stringify(await moves(a)) === '["shared"]' && JSON.stringify(await moves(b)) === '["shared"]', "K20.c: the Sheet states dialog lists both sheets; work in progress offers Share only (no Publish)");
  ok((await run(`!!document.querySelector('#sheetdlg [data-st-empty]')`)), "K20.c: the journal says no moves yet");
  await shot("empty");

  // ---- share A101 with a date and a note
  await move(a, "shared", "2027-01-04", "koordinasyon için");
  ok((await S(`ST.stateOf(p, ${JSON.stringify(a)})`)) === "shared" && (await txt(`#sheetdlg [data-st-state="${a}"]`)) === "Paylaşıldı" && JSON.stringify(await moves(a)) === '["wip","published"]', "K20.c: A101 shared with a date and a note; it now offers Back to work in progress and Publish");
  ok((await S(`JSON.stringify(ST.journal(p)[0])`)) === JSON.stringify({ seq: 1, sheet: a, number: "A101", name: "Zemin kat planı", from: "wip", to: "shared", date: "2027-01-04", note: "koordinasyon için" }) && /A101 - Zemin kat planı/.test(await txt(`#sheetdlg [data-st-entry="1"]`)), "K20.c: the journal's entry 1: date, sheet, move and note");
  // ---- a move without a note is refused
  ok((await run(`document.querySelector('#sheetdlg input[data-key="st-note"]').value`)) === "", "K20.c: the note box is empty again after a move");
  await click(`#sheetdlg [data-st-move="shared"][data-st-sheet="${b}"]`); await sleep(150);
  ok((await S(`ST.stateOf(p, ${JSON.stringify(b)})`)) === "wip" && (await S(`ST.journal(p).length`)) === 1 && (await S(`S.notice && S.notice.kind`)) === "error", "K20.c: a move without a note is refused and changes nothing");
  await click(`#sheetdlg [data-act="dlg-cancel"]`); await sleep(100);

  // ---- the same dialog from All and from the search
  await click(`[data-cmd="sheet.states"]`); await sleep(150);
  ok((await run(`document.getElementById("sheetdlg").open && document.querySelectorAll('#sheetdlg [data-st-row]').length === 2`)), "K20.c: All › Sheets and revisions › Sheet states opens the dialog");
  const found = await runAsync(`(async () => { const c = await import("./app/ui/commands.js"); return ["WIP", "arşiv", "paftaların durumu"].map(q => c.search(q)[0]?.id); })()`);
  ok(JSON.stringify(found) === '["sheet.states","sheet.states","sheet.states"]', "K20.c: the command search finds Sheet states by WIP, arşiv and its name", JSON.stringify(found));

  // ---- comments: back to work in progress, shared again, published
  await move(a, "wip", "2027-01-06", "yorum: bir kapı ekleyin");
  await move(a, "shared", "2027-01-08", "kapı eklendi, inceleme için");
  await move(a, "published", "2027-01-11", "sonraki aşama için onaylandı ve kabul edildi");
  ok((await S(`ST.stateOf(p, ${JSON.stringify(a)})`)) === "published" && (await txt(`#sheetdlg [data-st-state="${a}"]`)) === "Yayımlandı" && JSON.stringify(await moves(a)) === '["wip"]', "K20.c: A101 back to work in progress, shared again, then published; published offers Back to work in progress");
  ok(JSON.stringify(await moves(b)) === '["shared"]' && (await S(`ST.stateOf(p, ${JSON.stringify(b)})`)) === "wip", "K20.c: A102 is still work in progress and still offers Share only");
  ok((await S(`ST.journal(p).map(j => j.from + ">" + j.to).join(" ")`)) === "wip>shared shared>wip wip>shared shared>published" && (await run(`document.querySelector('#sheetdlg [data-st-entry]').dataset.stEntry`)) === "4", "K20.c: the journal holds the four moves in order, the newest shown at the top");
  await shot("published");
  await click(`#sheetdlg [data-act="dlg-cancel"]`); await sleep(100);

  // ---- renumbered: the journal keeps the number of that moment
  await run(set(`#props input[data-key="sheet-number"]`, "A201")); await sleep(150);
  ok((await S(`SM.sheet(p, ${JSON.stringify(a)}).number`)) === "A201" && (await txt(`#props [data-key="sheet-state-value"]`)) === "Yayımlandı", "K20.c: A101 renumbered A201; its properties show Published");
  await click(`#props [data-act="sheet-states-props"]`); await sleep(150);
  ok(/^A201 - /.test(await txt(`#sheetdlg [data-st-row="${a}"] td`)) && (await run(`[1, 2, 3, 4].every(n => /A101 - /.test(document.querySelector('#sheetdlg [data-st-entry="' + n + '"]')?.textContent || ""))`)), "K20.c: the table shows A201 while all four journal entries keep A101 (tutorial step 6)");
  // ---- the project file keeps states and journal
  const file = await runAsync(`(async () => { const F = await import("./app/project-file.js"); const q = F.fromJSON(F.toJSON(bimTest.project())); return [q.sheets.map(s => s.state || "wip").join(","), q.journal.length, F.validate(JSON.parse(F.toJSON(bimTest.project()))).length]; })()`);
  ok(JSON.stringify(file) === '["published,wip",4,0]', "K20.c: the project file keeps the states and the journal", JSON.stringify(file));
  // ---- English
  await click(`#sheetdlg [data-act="dlg-cancel"]`); await sleep(100);
  await run(`bimTest.switchLang("en")`); await sleep(200);
  await click(`[data-cmd="sheet.states"]`); await sleep(150);
  ok((await txt(`#sheetdlg [data-st-state="${a}"]`)) === "Published" && (await txt(`#sheetdlg header h2`)) === "Sheet states" && /Work in progress → Shared/.test(await txt(`#sheetdlg [data-st-entry="1"]`)), "K20.c: the dialog and the journal in English");
  await shot("en");
  // ---- the tool's Lessons list names the level 1 lessons too (16 and 17 are read, not done in the tool)
  await click(`#sheetdlg [data-act="dlg-cancel"]`); await sleep(100);
  await run(`bimTest.run("help.lessons")`); await sleep(150);
  const lessons = await run(`[...document.querySelectorAll('#lessons [data-lesson]')].map(li => li.dataset.lesson + " " + li.textContent)`);
  ok(lessons.includes("16 openBIM and IFC") && lessons.includes("17 An introduction to ISO 19650"), "the Lessons list names lesson 16 and lesson 17", JSON.stringify(lessons.slice(-3)));
  await run(`document.getElementById("lessons").close()`);
}, { port: 8287 });
