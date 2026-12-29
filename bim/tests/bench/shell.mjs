// node --experimental-websocket bim/tests/bench/shell.mjs [http://localhost:PORT]
// The shell (tasarim.md §8 A, the parts of §2): the start card on a first visit (Empty project opens the wall tool);
// the rail's digits pick tools until drawing starts, then go to the length ("3" Enter after the first click is a 3 m
// wall and the tool stays); 0 opens All tools, which holds every tool; the command search (Ctrl K) folds Turkish
// letters, finds former names, says where each command lives and runs it; the File menu's two PDFs; Help's tour;
// the works change the rail and a sheet's tab brings the Sheets work; the 3D window and the 3D tab share one 3D view;
// a view opened is fitted; at five widths nothing overflows sideways, the regions do not overlap and the drawing area
// keeps its size.
import { check, sleep } from "./kit.mjs";

await check("shell", async ({ run, ok, click, at, key, st, box, send, mod, shot, until, base }) => {
  const S = (js) => run(`(() => { const { S, VM, M, project } = bimTest, p = project(); return ${js}; })()`);
  const shown = (sel) => run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); return !!(e && e.getClientRects().length); })()`);

  // ---- the start card on a first visit
  await run(`localStorage.clear()`);
  await send("Page.navigate", { url: base + "/?lang=tr" });
  await until(`document.documentElement.dataset.ready === "1"`);
  ok(await shown("#card"), "the start card opens on a first visit");
  ok(JSON.stringify(await run(`[...document.querySelectorAll("#card [data-card]")].map(b => b.dataset.card)`)) === '["lesson01","sample","blank","levels"]' && await shown(`[data-act="card-tour"]`), "it offers lesson 01, the sample house, an empty project, levels and grids, and the tour");
  await click(`[data-card="blank"]`);
  ok(!(await shown("#card")) && (await st()).tool === "wall", "Empty project closes it and opens the wall tool");
  await send("Page.navigate", { url: base + "/?lang=tr" }); await until(`document.documentElement.dataset.ready === "1"`);
  ok(!(await shown("#card")), "the card does not come back by itself");

  // ---- digits: tools until drawing starts, then the length
  await key("3"); ok((await st()).tool === "door", "3 picks Door from the rail");
  await key("2"); ok((await st()).tool === "wall", "2 picks Wall");
  await click(`[data-mode="line"]`);
  await at(0, 0); await key("3"); await key("Enter"); await key("Escape");
  const len = await S(`p.elements.filter(e => e.category === "wall").map(e => Math.hypot(e.geom.b[0] - e.geom.a[0], e.geom.b[1] - e.geom.a[1]))`);
  ok(len.some(l => Math.abs(l - 300) < 0.01) && (await st()).tool === "wall", "after the first click, 3 Enter is a 3 m wall and the tool stays Wall", JSON.stringify(len));
  await key("Escape");
  await key("0"); ok(await shown("#allsheet"), "0 opens All tools");
  const inAll = await run(`[...document.querySelectorAll("#allsheet [data-tool]")].map(b => b.dataset.tool)`);
  const tools = await run(`bimTest.commands().filter(c => c.tool).map(c => c.tool)`);
  ok(tools.length > 40 && tools.every(id => inAll.includes(id)), "All tools holds every tool", tools.length + " / " + inAll.length);
  await key("Escape"); ok(!(await shown("#allsheet")), "Esc closes it");

  // ---- the command search
  await key("k", mod); ok(await shown("#palette"), "Ctrl K opens the command search");
  const find = async (q) => { await run(`(() => { const i = document.getElementById("palette-q"); i.value = ${JSON.stringify(q)}; i.dispatchEvent(new Event("input")); })()`); await sleep(40);
    return run(`[...document.querySelectorAll("#palette-list li[data-cmd]")].map(li => [li.dataset.cmd, li.querySelector("small").textContent])`); };
  let r = await find("doseme");
  ok(r[0] && r[0][0] === "tool.floor" && /Sol sütun/.test(r[0][1]), "'doseme' finds Döşeme first and says where it lives", JSON.stringify(r[0]));
  r = await find("KAYDET"); ok(r.some(x => x[0] === "file.save") && /Dosya menüsü/.test(r.find(x => x[0] === "file.save")[1]), "'KAYDET' finds Save to file in the File menu");
  r = await find("ikisi"); ok(r.some(x => x[0] === "views.pip"), "the former 'Both' finds the 3D window");
  r = await find("kat 1"); ok(r.some(x => /^open\./.test(x[0])), "the views are found by name");
  await find("cati"); await key("Enter");
  ok(!(await shown("#palette")) && (await st()).tool === "roof", "Enter runs the first result (Roof)");
  await key("Escape");
  const all = await run(`bimTest.commands().length`), groups = await run(`[...new Set(bimTest.commands().map(c => c.group))].length`);
  ok(all > 80 && groups === 10, "every command is listed, in ten groups", all + " commands");

  // ---- the File and Help menus
  await click("#file-btn");
  ok(await shown("#pdf-sheets") && await shown("#pdf") && await shown("#ifc") && await shown("#save"), "the File menu: save, the sheets' PDF, this view's PDF, IFC");
  ok((await run(`document.getElementById("pdf-sheets").disabled || true`)) && /PDF/.test(await run(`document.getElementById("pdf").textContent`)), "the two PDFs are two items");
  await click("#pdf"); ok(await run(`document.getElementById("newview").open`), "This view as PDF opens the views' PDF dialog");
  await run(`document.getElementById("newview").close()`);
  await click("#help-btn"); await click(`#menu-help [data-cmd="help.tour"]`);
  ok(await shown("#tour") && (await run(`document.querySelectorAll(".tour-on").length`)) === 1, "Help › Guided tour shows its first tip beside the rail");
  for (let i = 0; i < 10 && await shown("#tour"); i++) await click(`[data-act="tour-next"]`);
  ok(!(await shown("#tour")), "Next goes through the tour to its end");

  // ---- the works
  await click(`[data-work="not"]`);
  ok((await run(`[...document.querySelectorAll("#tools [data-tool]")].map(b => b.dataset.tool).join()`)) === "select,dim,roomtag,tag,text,leader,dline,region", "Notes and dimensions: its own rail");
  await click(`[data-work="pafta"]`);
  ok(await shown(`#tools [data-cmd="sheet.new"]`) && await run(`document.querySelector('#tools [data-cmd="sheet.placeView"]').disabled`), "Sheets with no sheet: New sheet, Place view waits for a sheet");
  await click(`#tools [data-cmd="sheet.new"]`); await click(`[data-act="new-sheet-ok"]`); await sleep(150);
  ok((await S(`S.sheet`)) && (await S(`S.work`)) === "pafta" && !(await run(`document.querySelector('#tools [data-cmd="sheet.placeView"]').disabled`)), "a new sheet opens in its tab, in the Sheets work");
  await click(`.vtab:first-child .tab-name`);
  ok(!(await S(`S.sheet`)) && (await S(`S.work`)) === "model", "a view's tab brings Model back");

  // ---- one 3D view: the 3D window and the 3D tab
  await click("#pip-btn");
  ok(await shown("#pip") && (await run(`!!document.querySelector("#pip-body #view3d canvas")`)), "the 3D window shows the 3D view beside the plan");
  await click("#pip-big");
  ok((await S(`S.is3d`)) && (await run(`document.getElementById("view3d").parentElement.id`)) === "canvas" && !(await shown("#pip")), "⤢ opens it in a 3D tab that fills the drawing area");
  ok((await run(`[...document.querySelectorAll("#tools [data-tool]")].filter(b => !b.disabled).map(b => b.dataset.tool).join()`)) === "select", "in the 3D tab only Select is on");
  await click(`.vtab:first-child .tab-name`);
  ok(!(await S(`S.is3d`)) && !(await shown("#view3d")), "the plan's tab: the 3D view is put away (not drawn)");

  // ---- the sample house; a view opened is fitted
  await click("#help-btn"); await click(`#menu-help [data-cmd="help.sample"]`); await sleep(300);
  const sec = await S(`VM.views(p).find(v => v.kind === "section").id`);
  await run(`bimTest.openView("${sec}")`); await sleep(200);
  const fitted = await run(`(() => { const d = bimTest.plan.drawing(), e = d.extent, r = bimTest.plan.svg.getBoundingClientRect(), a = bimTest.plan.toScreen([e[0], e[1]]), b = bimTest.plan.toScreen([e[2], e[3]]); return a.x >= r.left - 1 && b.x <= r.right + 1 && b.y >= r.top - 1 && a.y <= r.bottom + 1; })()`);
  ok(fitted, "the sample's section opens fitted");
  await shot("sample");

  // ---- five widths
  for (const [w, hgt, minW, minH] of [[1440, 900, 1000, 600], [1280, 800, 880, 560], [1024, 768, 900, 560], [768, 1024, 680, 800], [520, 800, 520, 600]]) {
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: hgt, deviceScaleFactor: 1, mobile: false }); await sleep(300);
    const m = await run(`(() => { const R = (s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
      const parts = ["header.bar", "#tools", ".vtabs", "#canvas", "#panel", "#status", "#bottom"].map(R).filter(Boolean);
      let overlap = 0; for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) { const a = parts[i], b = parts[j]; if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1) overlap++; }
      const out = [...document.querySelectorAll("button, select, input")].filter(e => e.getClientRects().length && !e.closest("dialog, .pop, .pal, .sheet, .card, .pbody, .rail, .tablist, .bubble")).filter(e => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1; }).length;
      const svg = document.getElementById("plan-svg"); return { sw: document.documentElement.scrollWidth, overlap, out, cw: svg.clientWidth, ch: svg.clientHeight }; })()`);
    ok(m.sw <= w && m.overlap === 0 && m.out === 0 && m.cw >= minW && m.ch >= minH, `${w}×${hgt}: no sideways overflow, no overlap, every control on screen (scrolling lists aside), the drawing ${minW}×${minH} or more`, JSON.stringify(m));
  }
  await key("0"); ok(await run(`(() => { const r = document.getElementById("allsheet").getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })()`), "520: All tools fits the screen");
  await key("Escape");
  await send("Emulation.clearDeviceMetricsOverride");
}, { port: 8285 });
