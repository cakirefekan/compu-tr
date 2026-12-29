// node --experimental-websocket bim/tests/bench/titleblocks.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// P2b title blocks and revisions (K18.b) through the interface: project information typed in its dialog shows on two
// sheets; a project field typed on one sheet's title block (double click) shows on the other; Drawn by typed on the
// sheet and Checked by in the sheet's properties; the title block's type changed (A3 to A1) with the viewports kept;
// the Scale label "As indicated"; the Revisions dialog (add, move, numbering per sheet, issue: the row locked); a
// revision cloud sketched with Space flipping its arcs and tagged; Revisions on sheet; the revision table and the
// current revision; a sheet list made, a cell edited, exported and read by lesson 14's checker. Every check's name
// starts with its objective. Without an address, a php server of its own on port 8404.
import { check, sleep } from "./kit.mjs";

const set = (sel, value) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("change", { bubbles: true })); })()`;
await check("titleblocks", async ({ pip, run, ok, shot, click, at, key, type, tool, mode, mouse, until }) => {
  const S = (js) => run(`(() => { const { S, VM, M, SM, RV, TB, INFO, SC, project, ev } = bimTest, p = project(); return ${js}; })()`);
  const runAsync = async (code) => { await run(`window.__r = undefined; (${code}).then(r => { window.__r = JSON.stringify(r); }, e => { window.__r = JSON.stringify({ error: String(e) }); })`); await until(`window.__r !== undefined`); return JSON.parse(await run(`window.__r`)); };
  const scr = (q) => run(`bimTest.plan.toScreen([${q[0]}, ${q[1]}])`);
  const dbl = async (q) => { const A = await scr(q); await mouse(A.x, A.y); await mouse(A.x, A.y); await sleep(200); };
  const texts = () => run(`[...document.querySelectorAll('#plan-svg .pl-content text')].map(n => n.textContent)`);
  const field = (key) => S(`(() => { const tb = SM.titleblockOf(p, S.sheet), L = TB.layout(M.typeValuesOf(p, tb.type), M.familyOf(p, tb).libraryId), f = L.fields.find(x => x.key === ${JSON.stringify(key)}); return [(f.box[0] + f.box[2]) / 2, (f.box[1] + f.box[3]) / 2]; })()`);
  await run(`window.prompt = (q, d) => d; window.confirm = () => true;`);
  await pip(false); await sleep(80);
  await run(`(() => { const v = bimTest.plan.view; v.cx = 400; v.cy = 300; v.k = 0.5; bimTest.plan.redraw(); })()`);
  await tool("wall"); await mode("rect"); await at(0, 0); await at(800, 600); await tool("select");
  const plan0 = await S(`S.view`), plan1 = await S(`VM.views(p).find(v => v.kind === "plan" && v.level !== VM.view(p, S.view).level).id`);
  for (const name of ["Zemin kat planı", "Kesit ve kapılar"]) {
    await click(`[data-cmd="sheet.new"]`); await sleep(150);
    await run(set(`#sheetdlg input[data-key="new-sheet-name"]`, name)); await run(set(`#sheetdlg select[data-key="new-sheet-view"]`, "")); 
    await click(`[data-act="new-sheet-ok"]`); await sleep(200);
  }
  const [a, b] = await S(`SM.sheets(p).map(s => s.id)`);

  // ---- project information in its dialog: on both sheets
  await click(`#info-btn`); await sleep(150);
  await run(set(`#sheetdlg input[data-key="info-clientName"]`, "Ege Yapı A.Ş."));
  await run(set(`#sheetdlg input[data-key="info-projectNumber"]`, "2026-14"));
  await run(set(`#sheetdlg input[data-key="info-projectAddress"]`, "İzmir"));
  await click(`[data-act="info-ok"]`); await sleep(200);
  ok((await S(`p.info.clientName`)) === "Ege Yapı A.Ş." && (await texts()).includes("2026-14"), "K18.b: project information typed in its dialog shows in the title block");
  await click(`#tree [data-open-sheet="${a}"]`); await sleep(150);
  ok((await texts()).includes("Ege Yapı A.Ş.") && (await texts()).includes("İzmir"), "K18.b: the same project information on the other sheet");

  // ---- a project field typed on a sheet (double click on its label): every sheet shows it
  await dbl(await field("projectStatus"));
  ok(await run(`!!document.querySelector('input.label-editor[data-key="label-project-projectStatus"]') && /tüm paftalarda/.test(document.querySelector('.label-tip')?.textContent || "")`), "K18.b: a double click on a project field opens it in place, saying it is on every sheet");
  await type(`input.label-editor`, "Uygulama projesi"); await sleep(150);
  await click(`#tree [data-open-sheet="${b}"]`); await sleep(150);
  ok((await texts()).includes("Uygulama projesi") && (await S(`p.info.projectStatus`)) === "Uygulama projesi", "K18.b: a project field typed on one sheet shows on every sheet");

  // ---- sheet fields: Drawn by on the sheet (double click), Checked by in the properties
  await click(`#tree [data-open-sheet="${a}"]`); await sleep(150);
  await dbl(await field("drawnBy"));
  await type(`input.label-editor[data-key="label-sheet-drawnBy"]`, "L14-A"); await sleep(150);
  ok((await S(`SM.sheet(p, ${JSON.stringify(a)}).values.drawnBy`)) === "L14-A" && (await texts()).includes("L14-A"), "K18.b: Drawn by typed in the title block on the sheet");
  await click(`#tree [data-open-sheet="${b}"]`); await sleep(150);
  ok(!(await texts()).includes("L14-A"), "K18.b: a sheet field is the sheet's own (not on the other sheet)");
  await run(set(`#props input[data-key="sheet-checkedBy"]`, "EÇ")); await sleep(150);
  await run(set(`#props input[data-key="sheet-drawnBy"]`, "L14-B")); await sleep(150);
  ok((await S(`SM.sheet(p, ${JSON.stringify(b)}).values.checkedBy`)) === "EÇ" && (await texts()).includes("EÇ"), "K18.b: Checked by typed in the sheet's properties shows in the title block");
  await dbl(await field("scale"));
  ok(!(await run(`!!document.querySelector('input.label-editor')`)) && /hesaplanır/.test(await run(`document.querySelector("[data-notice]")?.textContent || ""`)), "K18.b: the Scale label is worked out, not typed");

  // ---- the scale label: As indicated; the title block's type changed with the viewports kept
  await click(`#tree [data-open-sheet="${a}"]`); await sleep(150);
  await run(`(() => { const { SM, VM, project, commit, ev, S } = bimTest; let p = project(); p = SM.placeView(p, ev(), { sheet: S.sheet, view: ${JSON.stringify(plan0)}, at: [120, 160] })[0]; p = VM.setView(p, ${JSON.stringify(plan1)}, { scale: 50 }); commit(p); commit(SM.placeView(project(), bimTest.ev(), { sheet: S.sheet, view: ${JSON.stringify(plan1)}, at: [280, 160] })[0]); })()`);
  await sleep(200);
  ok((await texts()).includes("Gösterildiği gibi"), "K18.b: the Scale label says As indicated with two scales on the sheet");
  const a1 = await S(`p.families.find(f => f.libraryId === "titleblock.std").types.find(t => t.name === "type.tb.A1").id`);
  await run(`bimTest.select([])`); await sleep(80);
  await run(set(`#props select[data-key="sheet-titleblock"]`, a1)); await sleep(200);
  ok(JSON.stringify(await S(`SM.paperOf(p, ${JSON.stringify(a)})`)) === "[841,594]" && (await S(`SM.viewportsOf(p, ${JSON.stringify(a)}).length`)) === 2, "K18.b: the title block changed from A3 to A1; the viewports stay");
  await shot("a1");
  const a3 = await S(`p.families.find(f => f.libraryId === "titleblock.std").types.find(t => t.name === "type.tb.A3").id`);
  await run(set(`#props select[data-key="sheet-titleblock"]`, a3)); await sleep(150);

  // ---- revisions: add, move, numbering per sheet, issue (the row locked)
  await click(`#revisions-btn`); await sleep(150);
  await run(set(`#sheetdlg input[data-key="rev-description-0"]`, "Ruhsat")); await sleep(100);
  await run(set(`#sheetdlg input[data-key="rev-date-0"]`, "2026-12-20")); await sleep(100);
  await click(`[data-act="rev-add"]`); await sleep(120);
  await run(set(`#sheetdlg input[data-key="rev-description-1"]`, "Uygulama")); await sleep(100);
  ok((await S(`p.revisions.map(r => r.description).join("|")`)) === "Ruhsat|Uygulama" && (await run(`document.querySelectorAll('#sheetdlg [data-rev-row]').length`)) === 2, "K18.b: revisions entered in the Revisions dialog (the default row and an added one)");
  await run(`document.querySelectorAll('#sheetdlg [data-act="rev-down"]')[0].click()`); await sleep(120);
  ok((await S(`p.revisions.map(r => r.description).join("|")`)) === "Uygulama|Ruhsat", "K18.b: a revision moved down: the sequence changes");
  await run(`document.querySelectorAll('#sheetdlg [data-act="rev-up"]')[1].click()`); await sleep(120);
  await click(`[data-rev-by="sheet"]`); await sleep(120);
  ok((await S(`p.revisionSettings.by`)) === "sheet" && (await run(`document.querySelectorAll('#sheetdlg [data-rev-number]').length`)) === 0, "K18.b: numbering per sheet (the per-project number column goes)");
  await click(`[data-rev-by="project"]`); await sleep(120);
  await key("Escape"); await sleep(120);

  // ---- a revision cloud in the plan (Space flips the arcs), tagged
  await click(`#tree [data-open-view="${plan0}"]`); await sleep(150);
  await run(`(() => { const v = bimTest.plan.view; v.cx = 400; v.cy = 300; v.k = 0.5; bimTest.plan.redraw(); })()`);
  await tool("revcloud"); await mode("rect");
  await at(100, 100); await key(" "); await at(300, 250); await sleep(150);
  const cloud = await S(`p.elements.find(e => e.category === "revcloud")?.id`);
  ok(!!cloud && (await S(`M.element(p, ${JSON.stringify(cloud)}).geom.flip`)) === true && (await S(`M.element(p, ${JSON.stringify(cloud)}).values.revision`)) === (await S(`p.revisions[1].id`)), "K18.b: a revision cloud sketched in the plan, its arcs flipped with Space, given the latest revision");
  await tool("select"); await run(`bimTest.select([${JSON.stringify(cloud)}])`); await sleep(100);
  await run(set(`#props select[data-key="cloud-revision"]`, await S(`p.revisions[0].id`))); await sleep(120);
  ok((await S(`M.element(p, ${JSON.stringify(cloud)}).values.revision`)) === (await S(`p.revisions[0].id`)), "K18.b: the cloud's revision chosen in its properties");
  await tool("tag"); await at(100, 100); await tool("select");
  const tag = await S(`p.elements.find(e => e.category === "tag" && e.geom.host === ${JSON.stringify(cloud)})?.id`);
  ok(!!tag && (await run(`[...document.querySelectorAll('#plan-svg text.revcloud-tag')].map(n => n.textContent).join("")`)) === "1", "K18.b: the cloud tagged: the tag shows its revision number");

  // ---- issue revision 1: locked
  await click(`#revisions-btn`); await sleep(150);
  await run(`document.querySelector('#sheetdlg input[data-key="rev-issued-0"]').click()`); await sleep(150);
  ok((await S(`p.revisions[0].issued`)) && (await run(`document.querySelector('#sheetdlg input[data-key="rev-description-0"]').disabled`)), "K18.b: revision 1 issued: its row is locked");
  await key("Escape"); await sleep(100);
  await run(`bimTest.select([${JSON.stringify(cloud)}])`); await sleep(100); await key("Delete"); await sleep(120);
  ok(!!(await S(`M.element(p, ${JSON.stringify(cloud)})`)), "K18.b: a cloud of an issued revision cannot be deleted");

  // ---- the revision table and the current revision; Revisions on sheet
  await click(`#tree [data-open-sheet="${a}"]`); await sleep(150);
  ok((await texts()).includes("Ruhsat") && (await run(`document.querySelector('#props input[data-key="sheet-currentRevision"]').value`)) === "1", "K18.b: the title block's revision table lists the cloud's revision; Current revision 1");
  await click(`#tree [data-open-sheet="${b}"]`); await sleep(150);
  await run(`document.querySelector('#props [data-rev="' + bimTest.project().revisions[1].id + '"]').click()`); await sleep(150);
  ok((await texts()).includes("Uygulama") && (await run(`document.querySelector('#props input[data-key="sheet-currentRevision"]').value`)) === "2", "K18.b: Revisions on sheet: revision 2 ticked on A102 shows in its table; Current revision 2");
  await shot("revisions");

  // ---- the sheet list: made, a cell edited, exported, read by lesson 14's checker
  await click(`[data-act="new-sheet-list"]`); await sleep(200);
  ok(await run(`document.getElementById("schedule").open && [...document.querySelectorAll('#schedule thead th')].map(th => th.textContent).join("|") === "Pafta numarası|Pafta adı"`), "K18.b: a sheet list made from the tree: Sheet number, Sheet name");
  await click(`[data-act="sch-props"]`); await sleep(120);
  for (const f of ["drawnBy", "currentRevision"]) { await run(set(`.sch-props select[data-key="sch-add-field"]`, f)); await click(`[data-act="field-add"]`); await sleep(100); }
  await type(`#schedule input[data-sch-cell="1:1"]`, "Kesit ve kapılar"); await sleep(150);
  ok((await S(`SM.sheet(p, ${JSON.stringify(b)}).name`)) === "Kesit ve kapılar", "K18.b: a sheet's name edited in the sheet list");
  await click(`[data-act="sch-txt"]`); await sleep(120);
  const r = await runAsync(`(async () => { const m = await import("./app/check/checks-p2b.js"); return m.checkSheetList(bimTest.lastDownload().text, m.TASK_14.sheetList); })()`);
  ok(r.ok && r.results.every(x => x.ok), "K18.b: the exported sheet list passes lesson 14's checker", JSON.stringify(r.results.filter(x => !x.ok).map(x => x.msg.en)));
}, { port: 8404 });
