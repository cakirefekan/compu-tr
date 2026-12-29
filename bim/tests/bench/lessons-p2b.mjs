// node --experimental-websocket bim/tests/bench/lessons-p2b.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// Lesson 14's tutorial (bim/lessons/14-sheets/tr/1-ogretici.md) step by step through the interface: a house with two
// doors and a section, a door schedule, project information, sheets A101 and A102, Drawn by on the sheet and in the
// properties, a project field typed on a sheet, the plan dragged onto A101, the section placed from the list, the
// schedule placed, the crop typed, Title on sheet, Title only, the view activated with a note added, a revision with
// a cloud and a tag issued, revision 2 on A102, the sheet list and the PDF; then the end state's TXT and PDF through
// the check page with lesson 14. Without an address, a php server of its own on port 8405.
import { check, sleep } from "./kit.mjs";

const set = (sel, value) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("change", { bubbles: true })); })()`;
await check("lessons-p2b", async ({ pip, run, send, ok, shot, click, at, key, type, tool, mode, mouse, until, base }) => {
  const S = (js) => run(`(() => { const { S, VM, M, SM, RV, TB, INFO, SC, project, ev } = bimTest, p = project(); return ${js}; })()`);
  const scr = (q) => run(`bimTest.plan.toScreen([${q[0]}, ${q[1]}])`);
  const dbl = async (q) => { const A = await scr(q); await mouse(A.x, A.y); await mouse(A.x, A.y); await sleep(200); };
  const field = (key) => S(`(() => { const tb = SM.titleblockOf(p, S.sheet), L = TB.layout(M.typeValuesOf(p, tb.type), M.familyOf(p, tb).libraryId), f = L.fields.find(x => x.key === ${JSON.stringify(key)}); return [(f.box[0] + f.box[2]) / 2, (f.box[1] + f.box[3]) / 2]; })()`);
  const zoom = () => run(`(() => { const v = bimTest.plan.view; v.cx = 500; v.cy = 300; v.k = 0.45; bimTest.plan.redraw(); })()`);
  await run(`window.prompt = (q, d) => d; window.confirm = () => true;`);
  await pip(false); await sleep(80);
  // §1 a house, a section, a door schedule
  await run(`(() => { const { project, commit } = bimTest; commit({ ...project(), name: "L14 Paftalar" }); })()`);
  await zoom();
  await tool("wall"); await mode("rect"); await at(0, 0); await at(1000, 600);
  await tool("door"); await at(300, 0); await at(700, 0);
  await tool("section"); await at(500, -200); await at(500, 800); await tool("select");
  const plan = await S(`VM.views(p).find(v => v.kind === "plan" && !v.primary && v.level === M.levels(p)[0].id).id`), sec = await S(`VM.views(p).find(v => v.kind === "section").id`);
  ok((await S(`p.elements.filter(e => e.category === "door").length`)) === 2 && !!sec, "lesson 14 §1: a house with two doors and a section");
  await click(`[data-act="new-schedule"]`); await sleep(120); await click(`[data-act="new-sch-ok"]`); await sleep(150);
  await run(`document.getElementById("schedule").close()`);
  // §2 project information
  await click(`#info-btn`); await sleep(120);
  await run(set(`#sheetdlg input[data-key="info-clientName"]`, "Ege Yapı")); await run(set(`#sheetdlg input[data-key="info-projectNumber"]`, "2026-14")); await run(set(`#sheetdlg input[data-key="info-projectAddress"]`, "İzmir"));
  await click(`[data-act="info-ok"]`); await sleep(150);
  // §3 two sheets
  for (const [n, name] of [["A101", "Zemin kat planı"], ["A102", "Kesit ve kapılar"]]) {
    await click(`[data-cmd="sheet.new"]`); await sleep(150);
    await run(set(`#sheetdlg input[data-key="new-sheet-number"]`, n)); await run(set(`#sheetdlg input[data-key="new-sheet-name"]`, name)); await run(set(`#sheetdlg select[data-key="new-sheet-view"]`, "")); 
    await click(`[data-act="new-sheet-ok"]`); await sleep(200);
  }
  const [a, b] = await S(`SM.sheets(p).map(s => s.id)`);
  ok((await S(`SM.sheets(p).map(s => s.number + " " + s.name).join("|")`)) === "A101 Zemin kat planı|A102 Kesit ve kapılar", "lesson 14 §3: two A3 sheets A101 and A102");
  // §4 sheet information
  await click(`#tree [data-open-sheet="${a}"]`); await sleep(150);
  await dbl(await field("drawnBy")); await type(`input.label-editor`, "L14-A"); await sleep(120);
  await click(`#tree [data-open-sheet="${b}"]`); await sleep(150);
  await run(set(`#props input[data-key="sheet-drawnBy"]`, "L14-B")); await run(set(`#props input[data-key="sheet-checkedBy"]`, "EÇ")); await sleep(120);
  await dbl(await field("projectStatus")); await type(`input.label-editor`, "Uygulama"); await sleep(120);
  ok((await S(`[SM.sheet(p, ${JSON.stringify(a)}).values.drawnBy, SM.sheet(p, ${JSON.stringify(b)}).values.drawnBy, p.info.projectStatus].join("|")`)) === "L14-A|L14-B|Uygulama", "lesson 14 §4: Drawn by on each sheet; a project field typed on A102");
  // §5 views on the sheets
  await click(`#tree [data-open-sheet="${a}"]`); await sleep(150);
  await run(`(() => { const svg = document.getElementById("plan-svg"), q = bimTest.plan.toScreen([160, 160]), dt = new DataTransfer(); dt.setData("text/x-bim-view", ${JSON.stringify(plan)}); svg.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, clientX: q.x, clientY: q.y, bubbles: true, cancelable: true })); })()`); await sleep(200);
  await click(`#tree [data-open-sheet="${b}"]`); await sleep(150);
  await click(`[data-act="place-view"]`); await sleep(120);
  ok(await run(`document.querySelector('[data-place-view="${plan}"]').disabled`), "lesson 14 §5: Place view: the plan is greyed (on sheet A101)");
  await click(`[data-place-view="${sec}"]`); await sleep(80); await at(170, 150); await sleep(150);
  await click(`[data-act="place-schedule"]`); await sleep(120); await click(`[data-place-schedule]`); await sleep(80); await at(30, 280); await sleep(150);
  ok((await S(`[SM.sheetOf(p, ${JSON.stringify(plan)}), SM.sheetOf(p, ${JSON.stringify(sec)}), SM.schedulesOn(p, ${JSON.stringify(b)}).length].join("|")`)) === `${a}|${b}|1`, "lesson 14 §5: the plan on A101, the section and the door schedule on A102");
  // §6–§7 size and title
  await click(`#tree [data-open-sheet="${a}"]`); await sleep(150);
  const vp = await S(`SM.viewportOfView(p, ${JSON.stringify(plan)}).id`);
  await run(`bimTest.select([${JSON.stringify(vp)}])`); await sleep(120);
  await run(set(`#props input[data-key="vp-crop-w"]`, "120")); await sleep(120); await run(set(`#props input[data-key="vp-crop-h"]`, "80")); await sleep(120);
  await run(set(`#props input[data-key="vp-title-on-sheet"]`, "ZEMİN KAT")); await sleep(120);
  const bx = await S(`SM.viewportBox(p, ev(), ${JSON.stringify(vp)})`);
  ok(Math.abs(bx[2] - bx[0] - 120) < 0.01 && Math.abs(bx[3] - bx[1] - 80) < 0.01 && (await S(`SM.titleOf(p, ${JSON.stringify(plan)})`)) === "ZEMİN KAT", "lesson 14 §6–§7: the crop typed 120 × 80 mm; Title on sheet ZEMİN KAT");
  await click(`#tree [data-open-sheet="${b}"]`); await sleep(150);
  const vs = await S(`SM.viewportOfView(p, ${JSON.stringify(sec)}).id`);
  await run(`bimTest.select([${JSON.stringify(vs)}])`); await sleep(120);
  await run(set(`#props select[data-key="type"]`, await S(`M.familyOf(p, M.element(p, ${JSON.stringify(vs)})).types.find(t => t.name === "type.viewport.titleOnly").id`))); await sleep(150);
  ok((await run(`document.querySelectorAll('#plan-svg .vp-title-line').length`)) === 0, "lesson 14 §7: the section's viewport: Title only");
  // (a duplicated viewport type showing its title only when the sheet has several viewports, in the type editor)
  await click(`#props [data-act="edit-type"]`); await sleep(150);
  await click(`#type-editor [data-act="duplicate"]`); await sleep(100);
  await run(`(() => { const i = document.querySelector('#type-editor input[data-key="typeName"]'); i.value = "Çoksa başlık"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await click(`#type-editor [data-act="name-ok"]`); await sleep(100);
  await run(set(`#type-editor select[data-key="showTitle"]`, "multiple")); await sleep(100);
  await run(`(() => { const c = document.querySelector('#type-editor input[data-key="useNew"]'); if (!c.checked) c.click(); })()`); await sleep(60);
  await click(`#type-editor [data-act="apply"]`); await sleep(150);
  ok((await S(`(() => { const e = M.element(p, ${JSON.stringify(vs)}); return M.type(p, e.type).name + "|" + M.typeValuesOf(p, e.type).showTitle; })()`)) === "Çoksa başlık|multiple" && (await run(`document.querySelectorAll('#plan-svg .vp-title-text').length`)) === 0, "lesson 14 §7: a duplicated viewport type with Show title when multiple: one viewport, no title");
  await run(set(`#props select[data-key="type"]`, await S(`M.familyOf(p, M.element(p, ${JSON.stringify(vs)})).types.find(t => t.name === "type.viewport.titleOnly").id`))); await sleep(150);
  // §8 activate, a note, deactivate
  await click(`#tree [data-open-sheet="${a}"]`); await sleep(150);
  const c = await S(`(() => { const b = SM.viewportBox(p, ev(), ${JSON.stringify(vp)}); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; })()`);
  await run(`bimTest.select([])`); await sleep(60); await dbl(c);
  await run(`bimTest.S.annot = { ...(bimTest.S.annot || {}), text: "Salon" }`);
  await tool("text"); await at(500, 300); await tool("select");
  await click(`[data-act="deactivate"]`); await sleep(150);
  ok((await S(`p.elements.some(e => e.category === "text" && e.geom.view === ${JSON.stringify(plan)} && e.values.text === "Salon")`)) && (await S(`S.active`)) === null, "lesson 14 §8: the plan activated on the sheet, a note added in it, deactivated");
  // §9 revisions, a cloud and a tag
  await click(`#revisions-btn`); await sleep(150);
  await run(set(`#sheetdlg input[data-key="rev-description-0"]`, "Ruhsat")); await run(set(`#sheetdlg input[data-key="rev-date-0"]`, "2026-12-20")); await sleep(80);
  await click(`[data-act="rev-add"]`); await sleep(120); await run(set(`#sheetdlg input[data-key="rev-description-1"]`, "Uygulama")); await sleep(80);
  await key("Escape"); await sleep(100);
  await click(`#tree [data-open-view="${plan}"]`); await sleep(150); await zoom();
  await tool("revcloud"); await mode("rect"); await at(200, -60); await at(400, 120); await sleep(120);
  const cloud = await S(`p.elements.find(e => e.category === "revcloud").id`);
  await tool("select"); await run(`bimTest.select([${JSON.stringify(cloud)}])`); await sleep(100);
  await run(set(`#props select[data-key="cloud-revision"]`, await S(`p.revisions[0].id`))); await sleep(120);
  await tool("tag"); await at(200, -60); await tool("select");
  await click(`#revisions-btn`); await sleep(150); await run(`document.querySelector('#sheetdlg input[data-key="rev-issued-0"]').click()`); await sleep(120); await key("Escape"); await sleep(100);
  await click(`#tree [data-open-sheet="${b}"]`); await sleep(150);
  await run(`document.querySelector('#props [data-rev="' + bimTest.project().revisions[1].id + '"]').click()`); await sleep(150);
  ok((await S(`[RV.currentRevision(p, ev(), ${JSON.stringify(a)})?.seq, RV.currentRevision(p, ev(), ${JSON.stringify(b)})?.seq, p.revisions[0].issued, p.elements.some(e => e.category === "tag" && e.geom.host === ${JSON.stringify(cloud)})].join("|")`)) === "1|2|true|true", "lesson 14 §9: revision 1 issued with its cloud and tag on A101; revision 2 on A102");
  await shot("a102");
  // §10 the sheet list and the PDF
  await click(`[data-act="new-sheet-list"]`); await sleep(200);
  await click(`[data-act="sch-props"]`); await sleep(120);
  for (const f of ["drawnBy", "currentRevision"]) { await run(set(`.sch-props select[data-key="sch-add-field"]`, f)); await click(`[data-act="field-add"]`); await sleep(100); }
  await click(`[data-act="sch-txt"]`); await sleep(120);
  await run(`localStorage.setItem("l14:txt", bimTest.lastDownload().text)`);
  await run(`document.getElementById("schedule").close()`);
  await click(`[data-act="sheet-pdf"]`); await sleep(150); await click(`[data-act="pdf-all"]`); await click(`[data-pdf-how="one"]`); await click(`[data-act="pdf-sheets-ok"]`);
  ok(await until(`/\\.pdf$/.test(bimTest.lastDownload()?.name || "")`, 8000), "lesson 14 §10: the sheet list exported as text; both sheets as one PDF");
  await run(`(() => { const b = bimTest.lastDownload().text; let s = ""; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); localStorage.setItem("l14:pdf", btoa(s)); })()`);
  // the check page, lesson 14
  await send("Page.navigate", { url: base + "/app/check/?lesson=14&lang=en" });
  await until(`document.documentElement.dataset.ready === "1"`);
  const t = await run(`(() => { const r = window.checkText(localStorage.getItem("l14:txt")); return { ok: r.ok, bad: r.results.filter(x => !x.ok).map(x => x.msg.en) }; })()`);
  ok(t.ok && !t.bad.length && /Lesson 14/.test(await run(`document.title`)), "lesson 14: the tool's sheet list passes the check page", JSON.stringify(t.bad));
  // (checkBytes gives a Promise of the result, the check page's own)
  const r = await run(`await (async () => { const s = atob(localStorage.getItem("l14:pdf")), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); const x = await window.checkBytes(b); return { ok: x.ok, bad: x.results.filter(y => !y.ok).map(y => y.msg.en), shown: document.querySelectorAll('#out li').length }; })()`);
  ok(r.ok && !r.bad.length && r.shown === 3, "lesson 14: the tool's PDF passes the check page (two A3 pages)", JSON.stringify(r));
  await shot("checkpage");
}, { port: 8405 });
