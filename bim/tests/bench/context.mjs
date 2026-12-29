// node --experimental-websocket bim/tests/bench/context.mjs [http://localhost:PORT]: the parts that follow what is
// selected (tasarim.md §2, §6.5, §6.7, §6.10): the selection bar (what, Type, the modify tools with their letter keys,
// More, Properties, Delete; narrow widths), the drawing staying put when the bar comes, the regrouped properties
// (five basic fields, closed groups that stay open once opened, the type's values, Edit type), nothing selected (a
// lead line, scale and detail, All view settings), the project's name and unit in Project information, the calmer
// Project panel, New sheet with the view to put on it, the PDF list's boxes beside their names, room tags read at a
// plan's scale.
import { check, sleep } from "./kit.mjs";

const set = (sel, value) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("change", { bubbles: true })); })()`;
await check("context", async ({ run, ok, shot, click, at, key, type, st, box, send, mod }) => {
  const S = (js) => run(`(() => { const { S, M, VM, SM, project } = bimTest, p = project(); return ${js}; })()`);
  const shown = async (sel) => !!(await box(sel));
  await run(`bimTest.run("help.sample")`); await sleep(400);
  const walls = await S(`p.elements.filter(e => e.category === "wall").map(e => e.id)`);
  const west = await S(`p.elements.find(e => e.category === "wall" && e.geom.a[0] === 0 && e.geom.b[0] === 0).id`);

  // ---- the selection bar
  ok(!(await shown("#selbar")), "nothing selected: no selection bar");
  const before = await run(`bimTest.plan.toScreen([400, 300])`);
  await at(0, 300); await sleep(120);
  ok((await st()).sel[0] === west && await shown("#selbar") && /Duvar/.test(await run(`document.querySelector("#selbar [data-sel-name]").textContent`)), "a wall clicked: the selection bar under the drawing names it");
  const after = await run(`bimTest.plan.toScreen([400, 300])`);
  ok(Math.abs(after.x - before.x) < 1 && Math.abs(after.y - before.y) < 1, "the drawing does not move when the bar comes", JSON.stringify([before, after]));
  const tools = await run(`[...document.querySelectorAll("#selbar [data-sel-tool]")].map(b => b.dataset.selTool + ":" + (b.querySelector("kbd")?.textContent || "")).join()`);
  ok(tools === "move:T,copy:K,rotate:D,mirror:A,align:H,trim:U,split:B", "Move T, Copy K, Rotate D, Mirror A, Align H, Trim/Extend U, Split B", tools);
  ok(await shown(`#selbar [data-sel-act="props"]`) && await shown(`#selbar [data-sel-act="delete"]`) && await shown("#sel-more"), "Properties, Delete and More are on the bar");
  await shot("1-bar");
  // Type ▾ on the bar
  const other = await S(`M.familyOf(p, M.element(p, ${JSON.stringify(west)})).types.find(t => t.id !== M.element(p, ${JSON.stringify(west)}).type)?.id || ""`);
  if (other) { await run(set(`#selbar select[data-key="selbar-type"]`, other)); await sleep(120); }
  ok(!other || (await S(`M.element(p, ${JSON.stringify(west)}).type`)) === other, "the bar's Type changes the wall's type");
  if (other) { await key("z", mod); await sleep(120); }
  // the letters, only while something is selected
  await run(`bimTest.select(["${west}"])`); await sleep(80);
  await key("t"); await sleep(80);
  ok((await st()).tool === "move" && !(await shown("#selbar")), "T: Move, and the tool's options take the slot");
  await key("Escape"); await sleep(60); await click(`[data-tool="select"]`); await sleep(60);
  await run(`bimTest.select([])`); await sleep(60);
  await key("t"); await sleep(60);
  ok((await st()).tool === "select", "nothing selected: T does nothing");
  // More
  await run(`bimTest.select(["${west}"])`); await sleep(80);
  await click("#sel-more"); await sleep(100);
  const more = await run(`[...document.querySelectorAll("#menu-more [data-more-tool], #menu-more [data-more-cmd]")].filter(b => b.getClientRects().length).map(b => b.dataset.moreTool || b.dataset.moreCmd).join()`);
  ok(more === "offset,splitgap,array,scale,pin,clip,paste,vset.temp,tag,fam.editType", "More: the rare modify tools, temporary hide/isolate, tag, edit type", more);
  await click(`[data-more-tool="offset"]`); await sleep(80);
  ok((await st()).tool === "offset" && (await run(`document.getElementById("menu-more").hidden`)), "More › Offset picks the tool and closes the menu");
  await click(`[data-tool="select"]`); await sleep(60);
  // Delete (then undone)
  await run(`bimTest.select(["${west}"])`); await sleep(60);
  const n0 = (await st()).n;
  await click(`#selbar [data-sel-act="delete"]`); await sleep(120);
  ok((await st()).n < n0 && !(await S(`!!M.element(p, ${JSON.stringify(west)})`)), "the bar's Delete deletes the wall");
  await key("z", mod); await sleep(150);
  ok(await S(`!!M.element(p, ${JSON.stringify(west)})`), "and it comes back with undo");

  // ---- the properties of a selection
  await run(`bimTest.select(["${west}"])`); await sleep(100);
  const basic = await run(`[...document.querySelectorAll('#props [data-block="instance"] > label.row')].map(r => r.dataset.key).join()`);
  ok(basic === "length,baseConstraint,topConstraint,unconnectedHeight,locationLine", "five basic fields open: length, base, top, free height, location line", basic);
  ok(await run(`[...document.querySelectorAll('#props [data-block="instance"] details')].every(d => !d.open) && document.querySelectorAll('#props [data-block="instance"] details').length >= 2`), "the other groups closed");
  ok(/Bağlantılar/.test(await run(`document.querySelector('#props summary[data-sum="i-constraints"]').textContent`)) && /alt kaçıklık/.test(await run(`document.querySelector('#props summary[data-sum="i-constraints"]').textContent`)), "a group's summary names what it holds (Constraints · base offset, …)");
  ok((await run(`document.querySelector('#props [data-block="instance"] .cap').textContent`)) === "Bu elemanın değerleri" && (await run(`document.querySelector('#props [data-block="type"] .cap').textContent`)) === "Tipin değerleri", "This element's values; The type's values");
  ok(/^Tüm alanlar \(\d+\)/.test(await run(`document.querySelector('#props summary[data-sum="type"]').textContent`)) && await shown(`#props [data-act="edit-type"]`), "the type's values under All fields (N), Edit type at hand");
  await type(`#props [data-block="instance"] input[data-key="baseOffset"]`, "0,1");
  ok((await S(`M.element(p, ${JSON.stringify(west)}).values.baseOffset`)) === 10 && (await run(`document.querySelector('#props details[data-grp="i-constraints"]').open`)), "a value typed in a group: the group stays open after the panel is drawn again");
  await shot("2-props");

  // ---- nothing selected
  await run(`bimTest.select([])`); await sleep(100);
  ok(await shown("#props .lead") && !(await run(`!!document.querySelector('#props [data-key="projectName"]')`)), "nothing selected: a lead line; the project's name is not in the properties");
  await type(`#props input[data-key="view-scale-q"]`, "50");
  ok((await S(`VM.view(p, S.view).scale`)) === 50, "the view's scale at hand");
  ok(!(await run(`document.querySelector('#props details[data-grp="view-all"]').open`)) && (await run(`!!document.querySelector('#props details[data-grp="view-all"] [data-block="view"]')`)), "All view settings closed, every setting inside");
  // the project's name and unit: File › Project information…
  await click("#info-btn"); await sleep(120);
  await run(set(`#sheetdlg input[data-key="info-projectName"]`, "Bağlam")); await run(set(`#sheetdlg select[data-key="info-unit"]`, "cm"));
  await click(`#sheetdlg [data-act="info-ok"]`); await sleep(120);
  ok((await S(`p.name`)) === "Bağlam" && (await S(`p.units.length`)) === "cm", "File › Project information…: the project's name and length unit");

  // ---- the Project panel
  await click(`[data-ptab="tree"]`); await sleep(100);
  const secs = await run(`Object.fromEntries([...document.querySelectorAll("#tree details.tsec")].map(d => [d.dataset.tsec, d.open]))`);
  ok(secs.families === false && secs.materials === false && secs.sheets === true && secs.schedules === true && secs.other === false, "Families and types, Materials and Other views closed; Sheets and Schedules open", JSON.stringify(secs));
  ok(await shown(`#tree [data-view-group="plan"]`) && await shown(`#tree [data-view-group="3d"]`) && !(await shown(`#tree [data-view-group="ceiling"]`)), "floor plans and 3D at hand; ceiling plans under Other views");
  await click(`#tree summary[data-tsum="families"]`); await sleep(100);
  ok(await run(`[...document.querySelectorAll("#tree .cats > li")].every(li => !li.classList.contains("open"))`), "families and types: each category closed on first open");
  await shot("3-tree");
  await click(`[data-ptab="props"]`); await sleep(60);

  // ---- New sheet with the view to put on it; the PDF list
  await run(`bimTest.setWork("pafta")`); await sleep(200);
  await click(`#tools [data-cmd="sheet.new"]`); await sleep(150);
  ok(await shown(`#sheetdlg select[data-key="new-sheet-tb"]`) && !(await run(`document.querySelector('#sheetdlg select[data-key="new-sheet-tb"]').size > 1`)), "the title block: one line, its paper size in its name");
  const plan1 = await S(`VM.views(p).find(v => v.kind === "plan" && !v.primary && !SM.sheetOf(p, v.id)).id`);
  await run(set(`#sheetdlg select[data-key="new-sheet-view"]`, plan1));
  await click(`[data-act="new-sheet-ok"]`); await sleep(250);
  const placed = await S(`(() => { const vps = SM.viewportsOf(p, S.sheet), paper = SM.paperOf(p, S.sheet), b = vps[0] && SM.viewportBox(p, bimTest.ev(), vps[0].id); return { n: vps.length, view: vps[0]?.geom.placed, inside: !!b && b[0] >= 0 && b[1] >= 0 && b[2] <= paper[0] && b[3] <= paper[1] }; })()`);
  ok(placed.n === 1 && placed.view === plan1 && placed.inside, "New sheet › View to put on it: the sheet opens with that view on the paper", JSON.stringify(placed));
  await shot("4-sheet");
  await click(`#tools [data-cmd="file.sheetPdf"]`); await sleep(150);
  const gap = await run(`(() => { const r = document.querySelector("#sheetdlg .pdf-row"), c = r.querySelector("input").getBoundingClientRect(), s = r.querySelector("span").getBoundingClientRect(); return s.left - c.right; })()`);
  ok(gap >= 0 && gap < 24, "the PDF list: each box beside its sheet's name", gap);
  await key("Escape"); await sleep(80);
  await run(`bimTest.setWork("model")`); await sleep(200);

  // ---- room tags read at a plan's scale (the sample fitted at 1440 × 900)
  await run(`bimTest.run("help.sample")`); await sleep(400);
  const tagH = await run(`(() => { const t = [...document.querySelectorAll("#plan-svg .room-tag text, #plan-svg [class*=room-tag] text")][0]; return t ? t.getBoundingClientRect().height : 0; })()`);
  ok(tagH >= 12, "the sample's room tag is at least 12 px high at the fitted zoom", tagH);

  // ---- narrow widths and both languages: the bar measures itself; the tools it has no room for are in More (Split
  // first, then Trim/Extend, Align, Mirror, Rotate, Copy, Move), each tool in exactly one of the two, and the bar fits
  const wall = await S(`p.elements.find(e => e.category === "wall").id`);
  for (const [w, hgt, lang] of [[1440, 900, "en"], [1120, 800, "tr"], [1024, 768, "tr"], [700, 900, "en"], [520, 800, "tr"], [480, 800, "en"]]) {
    await run(`bimTest.switchLang("${lang}")`); await sleep(100);
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: hgt, deviceScaleFactor: 1, mobile: false }); await sleep(300);
    await run(`bimTest.select(["${wall}"])`); await sleep(150);
    await click("#sel-more"); await sleep(100);
    const where = await run(`["move", "copy", "rotate", "mirror", "align", "trim", "split"].map(id => { const inBar = !!document.querySelector('#selbar [data-sel-tool="' + id + '"]')?.getClientRects().length, inMenu = !!document.querySelector('#menu-more [data-more-tool="' + id + '"]')?.getClientRects().length; return id + ":" + (inBar && !inMenu ? "bar" : inMenu && !inBar ? "more" : "both/none"); }).join()`);
    const order = where.split(",").map(x => x.endsWith(":more")), folded = order.lastIndexOf(false) < order.indexOf(true) || !order.includes(true);
    const fits = await run(`(() => { const b = document.getElementById("selbar"), d = b.querySelector('[data-sel-act="delete"]').getBoundingClientRect(); return b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= innerWidth && d.right <= b.getBoundingClientRect().right; })()`);
    ok(!/both\/none/.test(where) && folded && fits, `${w} px (${lang}): the bar fits with Delete seen; each tool in the bar or in More, folded from the end`, where);
    await shot("5-" + w);
    await key("Escape"); await run(`bimTest.select([])`); await sleep(80);
  }
  await send("Emulation.clearDeviceMetricsOverride"); await run(`bimTest.switchLang("tr")`); await sleep(300);

  // ---- English: the letters are its own initials
  await run(`bimTest.switchLang("en")`); await sleep(200);
  await run(`bimTest.select(["${wall}"])`); await sleep(100);
  const en = await run(`[...document.querySelectorAll("#selbar [data-sel-tool]")].map(b => b.querySelector("kbd")?.textContent || "").join("")`);
  await key("m"); await sleep(80);
  ok(en === "MCRIATS" && (await st()).tool === "move", "English: Move M, Copy C, Rotate R, Mirror I, Align A, Trim T, Split S; M picks Move", en);
  await key("Escape"); await run(`bimTest.switchLang("tr")`); await sleep(100);
});
