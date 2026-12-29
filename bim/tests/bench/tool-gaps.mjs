// node --experimental-websocket bim/tests/bench/tool-gaps.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// The tool gaps closed after the 2026-12-29 verification (behaviour-map §34), used in the real page: a joined wall
// dragged by its middle control (held at right angles, the neighbours follow; Shift frees it), Move with and without
// Disjoin, Trim/Extend multiple by a box (left to right: inside; right to left: crossing), a dimension's witness line
// cycled by its control and its text dragged and reset, Duplicate in the type editor giving the new type to the
// selection, a wall's top attached to two ceilings and detached, a redundant room's tag, the 3D section box's face
// control dragged. Without an address, a php server of its own on port 8505.
import { check, sleep } from "./kit.mjs";

const set = (sel, value) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("change", { bubbles: true })); })()`;
await check("tool-gaps", async ({ run, send, ok, shot, click, at, key, st, tool, mode, ids }) => {
  const S = (js) => run(`(() => { const { S, VM, M, A, project } = bimTest, p = project(); return ${js}; })()`);
  const g = (id) => S(`JSON.parse(JSON.stringify(M.element(p, "${id}").geom))`);
  const view = async (cx, cy, k) => { await run(`(() => { const v = bimTest.plan.view; v.cx = ${cx}; v.cy = ${cy}; v.k = ${k}; bimTest.plan.redraw(); })()`); await sleep(30); };
  const near = (a, b, t = 0.6) => Math.abs(a[0] - b[0]) < t && Math.abs(a[1] - b[1]) < t;
  const scr = (q) => run(`bimTest.plan.toScreen([${q[0]}, ${q[1]}])`);
  // a press, a few moves and a release (screen pixels)
  const dragPx = async (a, b, modifiers = 0) => {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: a.x, y: a.y, modifiers });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: a.x, y: a.y, button: "left", buttons: 1, clickCount: 1, modifiers });
    for (let i = 1; i <= 6; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: a.x + (b.x - a.x) * i / 6, y: a.y + (b.y - a.y) * i / 6, button: "left", buttons: 1, modifiers }); await sleep(20); }
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: b.x, y: b.y, button: "left", buttons: 0, clickCount: 1, modifiers });
    await sleep(120);
  };
  const drag = async (a, b, modifiers) => dragPx(await scr(a), await scr(b), modifiers);
  const handlePx = (sel) => run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await run(`window.confirm = () => true;`);
  await click(`[data-view="plan"]`); await sleep(80);
  await view(250, 200, 0.6);

  // ---- a room of four walls (clockwise from the bottom left)
  await tool("wall"); await mode("rect"); await at(0, 0); await at(500, 400); await key("Escape");
  const walls = await ids("wall");
  const geo = await Promise.all(walls.map(g));
  const bottom = walls[geo.findIndex(x => Math.abs(x.a[1]) < 0.5 && Math.abs(x.b[1]) < 0.5)];
  ok(walls.length === 4 && !!bottom, "four walls drawn as a rectangle");
  await tool("select"); await at(250, 0); await sleep(120);
  ok((await run(`!!document.querySelector('#plan-svg [data-move-handle]')`)), "the selected wall shows its move control in its middle");
  // dragged by (60, -80): held at right angles, it goes down 80; the side walls' ends follow
  await dragPx(await handlePx('#plan-svg [data-move-handle]'), await scr([310, -80]));
  let gb = await g(bottom);
  const sides = (await Promise.all(walls.map(g))).filter(x => near(x.a, gb.a) || near(x.b, gb.a) || near(x.a, gb.b) || near(x.b, gb.b));
  ok(near(gb.a, [0, -80]) && near(gb.b, [500, -80]) || near(gb.a, [500, -80]) && near(gb.b, [0, -80]), "a joined wall dragged moves only at right angles to itself", JSON.stringify(gb));
  ok(sides.length === 3, "the two side walls' ends followed it (the joins hold)", sides.length);
  await shot("drag");
  // Shift held: as dragged
  await run(`bimTest.select([${JSON.stringify(bottom)}])`); await sleep(80);
  await dragPx(await handlePx('#plan-svg [data-move-handle]'), await scr([290, -120]), 8);
  gb = await g(bottom);
  ok(near([Math.min(gb.a[0], gb.b[0]), gb.a[1]], [40, -120]), "with Shift the wall moves as dragged", JSON.stringify(gb));
  await key("z", 0); // (nothing: a plain key)
  await run(`bimTest.S.h && 0`);
  // ---- Move: without Disjoin the neighbours follow, with it they stay
  const top = walls[geo.findIndex(x => Math.abs(x.a[1] - 400) < 0.5 && Math.abs(x.b[1] - 400) < 0.5)];
  await run(`bimTest.select([${JSON.stringify(top)}])`); await sleep(60);
  await tool("move");
  ok((await run(`!!document.querySelector('#tool-options input[data-key="opt-disjoin"]')`)), "Move offers Disjoin");
  await at(0, 400); await at(0, 450);
  const follow = (await Promise.all(walls.filter(w => w !== top && w !== bottom).map(g)));
  ok(follow.every(x => Math.max(x.a[1], x.b[1]) > 449), "Move without Disjoin: the side walls stretch to the moved wall", JSON.stringify(follow));
  await run(`document.querySelector('#tool-options input[data-key="opt-disjoin"]').click()`);
  await run(`bimTest.select([${JSON.stringify(top)}])`); await at(0, 450); await at(0, 500);
  const stay = (await Promise.all(walls.filter(w => w !== top && w !== bottom).map(g)));
  ok(stay.every(x => Math.max(x.a[1], x.b[1]) < 451) && Math.abs((await g(top)).a[1] - 500) < 0.6, "Move with Disjoin: the side walls stay where they were");
  await run(`document.querySelector('#tool-options input[data-key="opt-disjoin"]').click()`);
  await key("Escape"); await tool("select");

  // ---- Trim/Extend multiple by a box
  await run(`(() => { const { M, project, commit, S } = bimTest; let p = project(); const l = S.level;
    [p] = M.addWall(p, { a: [900, -200], b: [900, 600], level: l });
    [p] = M.addSeparation(p, { a: [600, 100], b: [1100, 100], level: l });
    [p] = M.addSeparation(p, { a: [650, 300], b: [850, 300], level: l });
    commit(p); })()`); await sleep(120);
  const seps = await ids("separation"), bnd = (await ids("wall")).at(-1);
  await view(850, 200, 0.6);
  await tool("trim"); await mode("multiple");
  await at(900, 500);   // the boundary
  await drag([620, 50], [880, 350]);   // left to right: only what lies inside (the short line)
  ok(near((await g(seps[1])).b, [900, 300]) && near((await g(seps[0])).b, [1100, 100]), "a box drawn left to right extends only what lies inside it");
  await drag([880, 350], [620, 50]);   // right to left: what it touches; the start side (x < 900) is kept
  ok(Math.abs((await g(seps[0])).b[0] - 900) < 0.6 && Math.abs((await g(seps[0])).a[0] - 600) < 0.6, "a box drawn right to left trims what it crosses, keeping the side where it started", JSON.stringify(await g(seps[0])));
  void bnd;
  await key("Escape"); await key("Escape"); await tool("select");

  // ---- a dimension: the witness control cycles centre → interior → exterior; the text dragged and reset
  await view(250, 200, 0.6);
  const left = walls[geo.findIndex(x => Math.abs(x.a[0]) < 0.5 && Math.abs(x.b[0]) < 0.5)], right = walls[geo.findIndex(x => Math.abs(x.a[0] - 500) < 0.5 && Math.abs(x.b[0] - 500) < 0.5)];
  const dim = await run(`(() => { const { A, project, commit, S } = bimTest; const [p, d] = A.addDimension(project(), S.ev, { view: S.view, kind: "aligned", refs: [{ el: ${JSON.stringify(left)}, kind: "center" }, { el: ${JSON.stringify(right)}, kind: "center" }], at: [250, 250] }); commit(p); bimTest.select([d]); return d; })()`); await sleep(150);
  const val = () => S(`A.dimValues(p, S.ev, ${JSON.stringify(dim)})[0]`);
  const v0 = await val();
  const ctl = await handlePx('#plan-svg .handle.witness[data-handle="2"]');
  ok(!!ctl, "the selected dimension shows a control on each witness line");
  await dragPx(ctl, ctl);   // a click
  const r1 = await S(`M.element(p, ${JSON.stringify(dim)}).geom.refs[1]`);
  ok(r1.kind === "face" && Math.abs(Math.abs(await val() - v0) - 9.5) < 1.5, "a click on the witness control moves the reference to a face", JSON.stringify(r1));
  await dragPx(await handlePx('#plan-svg .handle.witness[data-handle="2"]'), await handlePx('#plan-svg .handle.witness[data-handle="2"]'));
  const r2 = await S(`M.element(p, ${JSON.stringify(dim)}).geom.refs[1]`);
  ok(r2.kind === "face" && r2.side !== r1.side, "a second click: the other face", JSON.stringify(r2));
  const tx = await handlePx('#plan-svg .handle.text');
  await dragPx(tx, { x: tx.x + 40, y: tx.y - 50 });
  const off = await S(`M.element(p, ${JSON.stringify(dim)}).geom.textOff`);
  ok(Array.isArray(off) && off[0] && off[0][1] > 0, "the dimension's text dragged away keeps its offset", JSON.stringify(off));
  await click(`#props [data-act="reset-dim-text"]`); await sleep(100);
  ok((await S(`M.element(p, ${JSON.stringify(dim)}).geom.textOff === undefined`)), "Reset dimension text position puts it back");
  await shot("dim");

  // ---- Duplicate in the type editor gives the new type to the selected wall
  await run(`bimTest.select([${JSON.stringify(left)}])`); await sleep(100);
  const t0 = await S(`M.element(p, ${JSON.stringify(left)}).type`);
  await click(`#props [data-act="edit-type"]`); await sleep(150);
  await click(`#type-editor [data-act="duplicate"]`); await sleep(80);
  await click(`#type-editor [data-act="name-ok"]`); await sleep(80);
  ok((await run(`document.querySelector('#type-editor input[data-key="useNew"]').checked`)), "after Duplicate, giving the new type to the selection is ticked");
  await click(`#type-editor [data-act="apply"]`); await sleep(150);
  ok((await S(`M.element(p, ${JSON.stringify(left)}).type`)) !== t0, "the selected wall has the new type");

  // ---- a wall's top attached to two ceilings, then detached
  const [c1, c2] = await run(`(() => { const { M, project, commit, S } = bimTest; let p = project(), a, b; const l = S.level;
    [p, a] = M.addCeiling(p, { loop: [[-50, -200], [200, -200], [200, 50], [-50, 50]], level: l, values: { heightOffset: 240 } });
    [p, b] = M.addCeiling(p, { loop: [[300, -200], [600, -200], [600, 50], [300, 50]], level: l, values: { heightOffset: 200 } });
    commit(p); return [a, b]; })()`); await sleep(120);
  await run(`bimTest.select([${JSON.stringify(bottom)}])`); await sleep(100);
  await run(set(`#props select[data-key="attach-top"]`, c1)); await sleep(120);
  await run(set(`#props select[data-key="attach-top-add"]`, c2)); await sleep(120);
  ok(JSON.stringify(await S(`M.topHosts(M.element(p, ${JSON.stringify(bottom)}))`)) === JSON.stringify([c1, c2]) && (await run(`!!document.querySelector('#props [data-attach-also="${c2}"]')`)), "a wall's top attached to two ceilings from the properties");
  await click(`#props [data-act="detach-all"]`); await sleep(120);
  ok((await S(`M.topHosts(M.element(p, ${JSON.stringify(bottom)})).length`)) === 0, "Detach all lets go of both");

  // ---- two rooms in one region: the second one's tag says it is redundant
  await run(`(() => { const { M, project, commit, S } = bimTest; let p = project(); const l = S.level, P = [[1300, 0], [1300, 400], [1800, 400], [1800, 0]];
    for (let i = 0; i < 4; i++) [p] = M.addWall(p, { a: P[i], b: P[(i + 1) % 4], level: l }); commit(p); })()`); await sleep(120);
  await view(1550, 200, 0.6);
  await tool("room"); await at(1400, 100); await at(1700, 300); await tool("select"); await sleep(120);
  ok((await run(`document.querySelector('#plan-svg').textContent.includes("Fazla mahal")`)), "the second room's tag shows Redundant room");

  // ---- a true arc wall drawn with the Arc box, its middle dragged, a door placed on it
  await click(`[data-view="plan"]`); await sleep(120);
  await view(300, -700, 0.6);
  await tool("wall"); await mode("line");
  await run(`(() => { const c = document.querySelector('#tool-options input[data-key="arc"]'); if (!c.checked) c.click(); })()`); await sleep(60);
  const nw0 = (await ids("wall")).length;
  await at(0, -600); await at(600, -600); await at(300, -900); await key("Escape"); await key("Escape");
  const arcW = (await ids("wall")).filter((_, i) => i >= nw0);
  const ag = arcW.length === 1 ? await g(arcW[0]) : null;
  ok(arcW.length === 1 && ag && Math.abs(ag.bulge + 300) < 1, "the Arc box draws one wall whose location line is an arc", JSON.stringify(ag));
  ok(Math.abs((await S(`S.ev.values(${JSON.stringify(arcW[0])}).length`)) - Math.PI * 300) < 1, "its length is the arc's (π · 3 m)");
  await run(`(() => { const c = document.querySelector('#tool-options input[data-key="arc"]'); if (c && c.checked) c.click(); })()`);
  await tool("select"); await run(`bimTest.select([${JSON.stringify(arcW[0])}])`); await sleep(120);
  ok((await run(`document.querySelectorAll('#plan-svg [data-id="${arcW[0]}"] path, #plan-svg path[data-id="${arcW[0]}"]').length`)) > 0, "the arc wall is drawn in the plan");
  const midH = await run(`(() => { const hs = [...document.querySelectorAll('#plan-svg .handle.mid')]; if (!hs.length) return null; const r = hs[0].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await dragPx(midH, await scr([300, -800]));
  ok(Math.abs((await g(arcW[0])).bulge + 200) < 3, "the arc's middle dragged: a flatter arc", (await g(arcW[0])).bulge);
  await tool("door"); await at(300, -800); await tool("select"); await sleep(100);
  const drs = await S(`M.elementsOf(p, "door").filter(d => d.geom.host === ${JSON.stringify(arcW[0])}).map(d => d.id)`);
  ok(drs.length === 1 && (await S(`S.ev.issuesOf(${JSON.stringify(drs[0] || "")}).filter(i => i.severity === "error").length`)) === 0, "a door placed on the arc wall");
  await shot("arc");

  // ---- the 3D view's section box: a face control dragged
  await click(`[data-view="both"]`); await sleep(150);
  await run(`(() => { const c = document.querySelector('#props input[data-key="box3d-on"]'); if (c && !c.checked) c.click(); })()`); await sleep(200);
  if (!(await S(`VM.view(p, S.view3d) && VM.view(p, S.view3d).box3d.on`))) { await run(`(() => { const { VM, project, commit, S } = bimTest; const v = VM.view(project(), S.view3d); commit(VM.setView(project(), v.id, { box3d: { ...v.box3d, on: true } })); })()`); await sleep(200); }
  await run(`(() => { const { VM, project, commit, S } = bimTest; const v = VM.view(project(), S.view3d); commit(VM.setView(project(), v.id, { box3d: { on: true, lo: [-100, -300, -50], hi: [700, 600, 350] } })); })()`); await sleep(250);
  await run(`bimTest.view.fit()`); await sleep(150);
  ok((await run(`document.querySelector("#view3d").dataset.boxHandles`)) === "6", "the section box has six face controls");
  const hi0 = await S(`VM.view(p, S.view3d).box3d.hi[2]`);
  const hz = await run(`bimTest.view.handleAt(2, "hi")`), hz2 = await run(`bimTest.view.handleAt(2, "lo")`);
  await dragPx(hz, { x: hz.x + (hz2.x - hz.x) * 0.3, y: hz.y + (hz2.y - hz.y) * 0.3 });
  const hi1 = await S(`VM.view(p, S.view3d).box3d.hi[2]`);
  ok(hi1 < hi0 - 1, "the top face's control dragged down lowers the box's top", hi0 + " -> " + hi1);
  await shot("box");
  void st; void mode;
}, { port: 8505 });
