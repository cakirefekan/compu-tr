// node --experimental-websocket bim/tests/bench/sheets.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// P2b sheets (K18.a) through the interface: a sheet with a title block and one without; a view dragged from the tree
// onto the sheet and one placed from the Place view list; the second placement of a view refused; the viewport moved
// by its handle and pinned; resized by a corner handle and by typed size (the view's crop changes); the scale changed
// on the sheet (the box keeps its centre); Title on sheet typed; the title and the extension line dragged; viewport
// types (Title only, No title, when multiple); activated by a double click, a text note added in the view, deactivated
// by a double click outside and by Esc; a schedule placed on two sheets; the PDF of two sheets as one file and as
// separate files, read back. Every check's name starts with its objective. Without an address, a php server of its
// own on port 8403.
import { check, sleep } from "./kit.mjs";

const set = (sel, value) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("change", { bubbles: true })); })()`;
await check("sheets", async ({ pip, run, send, ok, shot, click, at, key, tool, mode, mouse, until }) => {
  // (a promise's value, through the page: the evaluation here does not wait for promises)
  const runAsync = async (code) => { await run(`window.__r = undefined; (${code}).then(r => { window.__r = JSON.stringify(r); }, e => { window.__r = JSON.stringify({ error: String(e) }); })`); await until(`window.__r !== undefined`); return JSON.parse(await run(`window.__r`)); };
  const S = (js) => run(`(() => { const { S, VM, M, SM, RV, SC, project, ev } = bimTest, p = project(); return ${js}; })()`);
  const scr = (q) => run(`bimTest.plan.toScreen([${q[0]}, ${q[1]}])`);
  const drag = async (a, b) => {
    const A = await scr(a), B = await scr(b);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: A.x, y: A.y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: A.x, y: A.y, button: "left", buttons: 1, clickCount: 1 });
    for (let i = 1; i <= 6; i++) await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: A.x + (B.x - A.x) * i / 6, y: A.y + (B.y - A.y) * i / 6, buttons: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: B.x, y: B.y, button: "left", buttons: 0, clickCount: 1 });
    await sleep(150);
  };
  const dbl = async (q) => { const A = await scr(q); await mouse(A.x, A.y); await mouse(A.x, A.y); await sleep(150); };
  const box = (vp) => S(`SM.viewportBox(p, ev(), ${JSON.stringify(vp)})`);
  const near = (a, b, tol = 0.6) => Math.abs(a - b) <= tol;
  await run(`window.prompt = (q, d) => d; window.confirm = () => true;`);
  await pip(false); await sleep(80);
  await run(`(() => { const v = bimTest.plan.view; v.cx = 400; v.cy = 300; v.k = 0.5; bimTest.plan.redraw(); })()`);
  await tool("wall"); await mode("rect"); await at(0, 0); await at(800, 600);
  await tool("door"); await at(300, 0); await tool("select");
  const plan0 = await S(`S.view`), plan1 = await S(`VM.views(p).find(v => v.kind === "plan" && v.level !== VM.view(p, S.view).level).id`);

  // ---- sheets: with a title block, and with None
  await click(`[data-cmd="sheet.new"]`); await sleep(150);
  await run(set(`#sheetdlg input[data-key="new-sheet-name"]`, "Zemin kat planı")); await run(set(`#sheetdlg select[data-key="new-sheet-view"]`, "")); 
  await click(`[data-act="new-sheet-ok"]`); await sleep(200);
  const a = await S(`S.sheet`);
  ok(!!a && (await S(`SM.sheet(p, S.sheet).number`)) === "A101" && (await S(`!!SM.titleblockOf(p, S.sheet)`)), "K18.a: a new sheet A101 with the A3 title block, open in a tab");
  ok(await run(`!!document.querySelector('#view-tabs [data-tab="${a}"]') && !!document.querySelector('#tree [data-open-sheet="${a}"]')`), "K18.a: the sheet in the tabs and in the tree (Sheets)");
  await click(`[data-act="new-sheet"]`); await sleep(150);
  await run(set(`#sheetdlg select[data-key="new-sheet-tb"]`, "")); await run(set(`#sheetdlg input[data-key="new-sheet-name"]`, "Üst kat")); await run(set(`#sheetdlg select[data-key="new-sheet-view"]`, "")); 
  await click(`[data-act="new-sheet-ok"]`); await sleep(200);
  const b = await S(`S.sheet`);
  ok(b !== a && (await S(`SM.sheet(p, S.sheet).number`)) === "A102" && !(await S(`SM.titleblockOf(p, S.sheet)`)), "K18.a: a sheet with None (no title block): A102");

  // ---- a view dragged from the tree onto the open sheet A101; one placed from the list onto A102
  await click(`#tree [data-open-sheet="${a}"]`); await sleep(150);
  await run(`(() => { const svg = document.getElementById("plan-svg"), q = bimTest.plan.toScreen([180, 150]), dt = new DataTransfer(); dt.setData("text/x-bim-view", ${JSON.stringify(plan0)}); svg.dispatchEvent(new DragEvent("dragover", { dataTransfer: dt, clientX: q.x, clientY: q.y, bubbles: true, cancelable: true })); svg.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, clientX: q.x, clientY: q.y, bubbles: true, cancelable: true })); })()`);
  await sleep(200);
  const vp = await S(`SM.viewportOfView(p, ${JSON.stringify(plan0)})?.id`);
  ok(!!vp && (await S(`SM.sheetOf(p, ${JSON.stringify(plan0)})`)) === a, "K18.a: a floor plan dragged from the project tree onto the sheet");
  const b0 = await box(vp);
  ok(near((b0[0] + b0[2]) / 2, 180) && near((b0[1] + b0[3]) / 2, 150), "K18.a: the viewport's box is centred where it was dropped", JSON.stringify(b0));
  await click(`#tree [data-open-sheet="${b}"]`); await sleep(150);
  await click(`[data-act="place-view"]`); await sleep(150);
  ok(await run(`document.querySelector('[data-place-view="${plan0}"]').disabled && /A101/.test(document.querySelector('[data-place-view="${plan0}"]').textContent)`), "K18.a: Place view: a view already on a sheet is greyed with its sheet's number");
  ok(await run(`[...document.querySelectorAll('[data-place-view]')].some(b => b.disabled && /3B|3D/.test(b.textContent))`), "K18.a: Place view: a 3D view is greyed with the reason");
  await click(`[data-place-view="${plan1}"]`); await sleep(100);
  await at(200, 150); await sleep(200);
  ok((await S(`SM.sheetOf(p, ${JSON.stringify(plan1)})`)) === b, "K18.a: a view placed from the Place view list with a click");
  // the second placement of a view: refused, with the sheet's number
  await run(`(() => { const svg = document.getElementById("plan-svg"), q = bimTest.plan.toScreen([300, 200]), dt = new DataTransfer(); dt.setData("text/x-bim-view", ${JSON.stringify(plan0)}); svg.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, clientX: q.x, clientY: q.y, bubbles: true, cancelable: true })); })()`);
  await sleep(150);
  ok((await S(`SM.viewportsOf(p, ${JSON.stringify(b)}).length`)) === 1 && /A101/.test(await run(`document.querySelector("[data-notice]")?.textContent || ""`)), "K18.a: a view on one sheet only: the second placement refused, naming A101");
  await shot("two-sheets");

  // ---- move (the middle handle), pin
  await click(`#tree [data-open-sheet="${a}"]`); await sleep(150);
  await run(`bimTest.select([${JSON.stringify(vp)}])`); await sleep(120);
  let bx = await box(vp), c = [(bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2];
  await drag(c, [c[0] + 20, c[1] - 10]);
  let b1 = await box(vp);
  ok(near(b1[0] - bx[0], 20, 1.1) && near(b1[1] - bx[1], -10, 1.1), "K18.a: the viewport moved by dragging its handle", JSON.stringify([bx, b1]));
  await click(`[data-act="vp-pin"]`); await sleep(120);
  ok(await S(`!!M.element(p, ${JSON.stringify(vp)}).pinned`), "K18.a: the viewport pinned");
  bx = await box(vp); c = [(bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2];
  await drag(c, [c[0] + 30, c[1]]);
  ok(JSON.stringify(await box(vp)) === JSON.stringify(bx), "K18.a: a pinned viewport does not move");
  await click(`[data-act="vp-pin"]`); await sleep(120);

  // ---- size: a corner handle, then typed width and height (the view's crop)
  bx = await box(vp);
  await drag([bx[2], bx[3]], [bx[2] - 25, bx[3] - 15]);
  let crop = await S(`VM.view(p, ${JSON.stringify(plan0)}).crop`);
  b1 = await box(vp);
  ok(crop.on && near(b1[2], bx[2] - 25, 1.1) && near(b1[3], bx[3] - 15, 1.1) && near(b1[0], bx[0], 0.01), "K18.a i: the viewport resized by its corner handle: the view's crop is on and smaller", JSON.stringify([bx, b1]));
  await run(set(`#props input[data-key="vp-crop-w"]`, "90")); await sleep(150);
  await run(set(`#props input[data-key="vp-crop-h"]`, "70")); await sleep(150);
  b1 = await box(vp);
  ok(near(b1[2] - b1[0], 90, 0.01) && near(b1[3] - b1[1], 70, 0.01), "K18.a i: the crop's width and height typed in paper mm", JSON.stringify(b1));
  const before = b1;
  await run(set(`#props select[data-key="vp-scale"]`, "50")); await sleep(200);
  b1 = await box(vp);
  ok((await S(`VM.view(p, ${JSON.stringify(plan0)}).scale`)) === 50 && near(b1[2] - b1[0], 180, 0.05) && near((b1[0] + b1[2]) / 2, (before[0] + before[2]) / 2, 0.05), "K18.a i: the scale changed on the sheet: the box doubles about its centre");
  await run(set(`#props select[data-key="vp-scale"]`, "100")); await sleep(200);

  // ---- title: Title on sheet, dragged; the extension line dragged
  await run(set(`#props input[data-key="vp-title-on-sheet"]`, "ZEMİN KAT PLANI")); await sleep(150);
  const titleText = () => run(`[...document.querySelectorAll('#plan-svg .vp-title-text')].map(n => n.textContent).join("|")`);
  ok((await titleText()) === "ZEMİN KAT PLANI" && (await S(`VM.view(p, ${JSON.stringify(plan0)}).titleOnSheet`)) === "ZEMİN KAT PLANI", "K18.a ii: Title on sheet typed: the sheet shows it (the view keeps its name)");
  let T = await S(`(() => { const m = M.element(p, ${JSON.stringify(vp)}); return { at: m.geom.titleAt, len: m.geom.titleLen }; })()`);
  bx = await box(vp);
  await drag([bx[0] + T.at[0], bx[1] + T.at[1]], [bx[0] + T.at[0] + 10, bx[1] + T.at[1] - 6]);
  let T2 = await S(`M.element(p, ${JSON.stringify(vp)}).geom.titleAt`);
  ok(near(T2[0], T.at[0] + 10, 1.1) && near(T2[1], T.at[1] - 6, 1.1), "K18.a ii: the view title dragged to a new place", JSON.stringify([T.at, T2]));
  const geo = () => run(`(() => { const { titleGeometry, project, ev } = bimTest, g = titleGeometry(project(), ev(), ${JSON.stringify(vp)}); return { end: g.end, len: g.len }; })()`);
  const g = await geo();
  await drag(g.end, [g.end[0] + 30, g.end[1]]);
  const g2 = await geo();
  ok(near(g2.len, g.len + 30, 1.1), "K18.a ii: the extension line lengthened by dragging its end", JSON.stringify([g.len, g2.len]));
  await shot("title");

  // ---- viewport types: Title only, No title, a duplicated type showing its title when multiple
  const types = await S(`Object.fromEntries(M.familyOf(p, M.element(p, ${JSON.stringify(vp)})).types.map(t => [t.name, t.id]))`);
  await run(set(`#props select[data-key="type"]`, types["type.viewport.titleOnly"])); await sleep(150);
  ok((await run(`document.querySelectorAll('#plan-svg .vp-title-line').length`)) === 0 && (await titleText()) !== "", "K18.a ii: the viewport type Title only: the title without the extension line");
  await run(set(`#props select[data-key="type"]`, types["type.viewport.noTitle"])); await sleep(150);
  ok((await titleText()) === "", "K18.a ii: the viewport type No title");
  await run(`(() => { const { M, project, commit } = bimTest; let p = project(), id; [p, id] = M.duplicateType(p, ${JSON.stringify(types["type.viewport.titleLine"])}, "Çoksa başlık"); p = M.setTypeParam(p, id, "showTitle", "multiple"); commit(p); window.__multi = id; })()`);
  await run(set(`#props select[data-key="type"]`, await run(`window.__multi`))); await sleep(150);
  ok((await titleText()) === "", "K18.a ii: Show title when multiple: one viewport on the sheet, no title");
  await run(`(() => { const { SM, project, commit, ev, S } = bimTest; const v = bimTest.VM.views(project()).find(v => v.kind === "section" || v.kind === "elevation").id; commit(SM.placeView(project(), ev(), { sheet: S.sheet, view: v, at: [330, 230] })[0]); })()`);
  await sleep(150);
  ok((await titleText()).includes("ZEMİN KAT PLANI"), "K18.a ii: Show title when multiple: two viewports, the title shows");
  await run(`bimTest.select([${JSON.stringify(vp)}])`); await sleep(100);
  await run(set(`#props select[data-key="type"]`, types["type.viewport.titleLine"])); await sleep(150);

  // ---- activate (double click), a text note in the view, deactivate (double click outside; Esc)
  bx = await box(vp); c = [(bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2];
  await run(`bimTest.select([])`); await sleep(80);
  await dbl(c);
  ok((await S(`S.active`)) === vp && (await S(`S.view`)) === plan0, "K18.a iii: a double click inside the viewport activates the view");
  ok(await run(`(() => { const s = document.getElementById("active-slot"), b = s.querySelector('[data-act="deactivate"]'); return document.body.dataset.sheet === "active" && /Yerinde düzenleniyor/.test(s.textContent) && s.getClientRects().length > 0 && !!b && b.getClientRects().length > 0; })()`), "K18.a iii: the sheet says which view is active, beside the view chip, with Finish editing (visible)");
  ok(await run(`document.querySelectorAll('#plan-svg .pl-content .half').length > 3`), "K18.a iii: the title block and the rest of the sheet in halftone");
  await run(`bimTest.S.annot = { ...(bimTest.S.annot || {}), text: "Yeni not" }`);
  await tool("text"); await at(400, 300); await tool("select");
  ok(await S(`p.elements.some(e => e.category === "text" && e.geom.view === ${JSON.stringify(plan0)} && e.values.text === "Yeni not")`), "K18.a iii: a text note added in the active view belongs to the view");
  const outside = await S(`(() => { const m = M.element(p, ${JSON.stringify(vp)}), k = 10 / VM.view(p, m.geom.placed).scale, b = SM.viewportBox(p, ev(), m.id), x = [b[0] - 12, (b[1] + b[3]) / 2]; return [(x[0] - m.geom.at[0]) / k, (x[1] - m.geom.at[1]) / k]; })()`);
  await dbl(outside);
  ok((await S(`S.active`)) === null && (await S(`S.sheet`)) === a, "K18.a iii: a double click outside the viewport deactivates it");
  ok(await run(`[...document.querySelectorAll('#plan-svg .pl-content text')].some(n => n.textContent === "Yeni not")`), "K18.a iii: the note shows on the sheet");
  await run(`bimTest.select([${JSON.stringify(vp)}])`); await sleep(100);
  await click(`[data-act="activate"]`); await sleep(150);
  ok((await S(`S.active`)) === vp, "K18.a iii: Activate view from the strip");
  await key("Escape"); await sleep(120);
  ok((await S(`S.active`)) === null, "K18.a iii: Esc deactivates");

  // ---- a schedule on two sheets
  await run(`(() => { const { SC, project, commit } = bimTest; commit(SC.addSchedule(project(), { category: "door" })[0]); })()`);
  for (const sh of [a, b]) {
    await click(`#tree [data-open-sheet="${sh}"]`); await sleep(120);
    await click(`[data-act="place-schedule"]`); await sleep(120);
    await click(`[data-place-schedule]`); await sleep(80);
    await at(30, 280); await sleep(150);
  }
  ok((await S(`p.elements.filter(e => e.category === "schedview").length`)) === 2, "K18.a: the same schedule placed on two sheets");
  await shot("sheet-b");

  // ---- PDF: one file, separate files
  await click(`[data-act="sheet-pdf"]`); await sleep(150);
  await click(`[data-act="pdf-all"]`); await sleep(80);
  await click(`[data-act="pdf-sheets-ok"]`); await sleep(1500);
  const info = await runAsync(`(async () => { const m = await import("./app/check/checks-p2b.js"); const d = bimTest.lastDownload(); return { name: d.name, info: await m.readPdfInfo(d.text) }; })()`);
  ok(/\.pdf$/.test(info.name) && info.info.pages.length === 2 && near(info.info.pages[0].w, 420, 0.05) && near(info.info.pages[0].h, 297, 0.05), "K18.a: the PDF of two sheets as one file: two A3 pages at true size", JSON.stringify(info));
  await click(`[data-act="sheet-pdf"]`); await sleep(150);
  await click(`[data-act="pdf-all"]`); await click(`[data-pdf-how="separate"]`); await sleep(80);
  await click(`[data-act="pdf-sheets-ok"]`); await sleep(1500);
  const zipName = await run(`(() => { const d = bimTest.lastDownload(), b = d.text, s = new TextDecoder("latin1").decode(b); return { name: d.name, files: [...s.matchAll(/A10\\d-[^\\u0000]*?\\.pdf/g)].map(m => m[0]) }; })()`);
  ok(/\.zip$/.test(zipName.name) && zipName.files.some(f => f.startsWith("A101-Zemin kat plan")) && zipName.files.some(f => f.startsWith("A102-")), "K18.a: separate files: one PDF per sheet named number-name, in a zip", JSON.stringify(zipName));
  // ---- code review P2: Ctrl+C on a viewport copies nothing and says so; P1: a placed schedule deleted from the tree,
  // then the page reloaded: the project is still there (its autosave is a valid file)
  await run(`bimTest.openSheet(${JSON.stringify(a)})`); await sleep(150);
  await run(`bimTest.select([${JSON.stringify(vp)}])`); await sleep(100);
  const nVp = await S(`p.elements.filter(e => e.category === "viewport").length`);
  await key("c", process.platform === "darwin" ? 4 : 2); await sleep(150);
  ok((await S(`p.elements.filter(e => e.category === "viewport").length`)) === nVp && /not copied|kopyalanmaz/.test(await run(`document.querySelector("[data-notice]")?.textContent || ""`)), "review P2: Ctrl+C on a viewport: nothing copied, a notice says why");
  await run(`window.confirm = () => true`);
  const sid = await S(`SC.schedules(p).find(x => p.elements.some(e => e.category === "schedview" && e.geom.schedule === x.id)).id`);
  await click(`[data-schedule-item="${sid}"] [data-act="delete-schedule"]`); await sleep(1500);
  const nEl = await S(`p.elements.length`), nSh = await S(`SM.sheets(p).length`);
  ok((await S(`p.elements.filter(e => e.category === "schedview").length`)) === 0, "review P1: a schedule deleted from the tree takes its placed copies with it");
  await send("Page.reload", {}); await sleep(400); await until(`document.documentElement.dataset.ready === "1"`, 8000); await sleep(300);
  ok((await S(`SM.sheets(p).length`)) === nSh && (await S(`p.elements.length`)) === nEl, "review P1: after a reload the kept project opens with its sheets", JSON.stringify([nSh, nEl]));
  await run(`bimTest.openSheet(${JSON.stringify(a)})`); await sleep(150);
  // undo keeps the sheet tab working
  await key("z", process.platform === "darwin" ? 4 : 2); await sleep(150);
  ok((await S(`!!S.sheet`)), "undo on a sheet keeps the sheet open");
}, { port: 8403 });
