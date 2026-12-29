// node --experimental-websocket bim/tests/bench/editing.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// The editing and sketching that P1's objectives name and that the first round left out (p1b), through the
// interface: points dragged in the plan (a wall's end onto a grid crossing, a floor's corner onto a grid line, a
// point added to a railing's path from an edge's middle, a roof's corner, a grid's end), Shift forcing horizontal
// while drawing, a start-end-radius arc (one arc wall by a point, a floor edge by a typed radius), Tab (a wall's
// chain selected; snap points stepped through), pick lines (a floor from four grid lines), a ramp by its boundary,
// a room placed without its tag, Space flipping the selected wall, and the keys listed in their dialog.
import { check, sleep } from "./kit.mjs";

await check("editing", async ({ run, send, ok, shot, click, at, st, tool, mode, ids, val, mod }) => {
  const el = (id) => run(`JSON.parse(JSON.stringify(bimTest.project().elements.find(e => e.id === ${JSON.stringify(id)})))`);
  const scr = (x, y) => run(`bimTest.plan.toScreen([${x}, ${y}])`);
  const move = async (x, y, modifiers = 0, buttons = 0) => { const q = await scr(x, y); await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: q.x, y: q.y, modifiers, buttons }); await sleep(30); };
  // a drag from one model point to another, through a few steps
  const drag = async ([x0, y0], [x1, y1], modifiers = 0) => {
    const a = await scr(x0, y0), b = await scr(x1, y1);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: a.x, y: a.y }); await sleep(20);
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: a.x, y: a.y, button: "left", buttons: 1, clickCount: 1, modifiers }); await sleep(20);
    for (let i = 1; i <= 5; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: a.x + (b.x - a.x) * i / 5, y: a.y + (b.y - a.y) * i / 5, button: "left", buttons: 1, modifiers }); await sleep(20); }
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: b.x, y: b.y, button: "left", buttons: 0, clickCount: 1, modifiers }); await sleep(80);
  };
  const press = async (key, code, vk, modifiers = 0, text) => {
    await send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: vk, modifiers, ...(text ? { text } : {}) });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk, modifiers }); await sleep(80);
  };
  const typeKeys = async (s) => { for (const c of s) await press(c, /\d/.test(c) ? "Digit" + c : "Period", c.charCodeAt(0), 0, c); };
  // the plan's view: centre and scale (screen px per cm), so that every point clicked is on the pane
  const view = async (cx, cy, k) => { await run(`(() => { const v = bimTest.plan.view; v.cx = ${cx}; v.cy = ${cy}; v.k = ${k}; bimTest.plan.redraw(); })()`); await sleep(30); };
  const near = (a, b, tol = 0.01) => Math.abs(a[0] - b[0]) <= tol && Math.abs(a[1] - b[1]) <= tol;

  await click(`[data-view="plan"]`); await sleep(100);
  await view(500, 300, 0.4);
  // ---- grids A (x = 0), B (x = 1000), 1 (y = 0), 2 (y = 600); walls round 0..800 x 0..500 (rectangle)
  await tool("grid");
  for (const [a, b] of [[[0, -150], [0, 750]], [[1000, -150], [1000, 750]], [[-150, 0], [1150, 0]], [[-150, 600], [1150, 600]]]) { await at(...a); await at(...b); }
  const grids = await ids("grid");
  ok(grids.length === 4, "four grid lines");
  await tool("wall"); await mode("rect"); await at(100, 100); await at(800, 500);
  const walls = await ids("wall");
  ok(walls.length === 4, "four walls by rectangle");

  // ---- the handles: a wall's end dragged onto the crossing of grids B and 2 (it snaps exactly)
  await tool("select");
  await run(`bimTest.select(["${walls[0]}"])`); await sleep(50);
  const W0 = await el(walls[0]);
  ok((await run(`document.querySelectorAll("#plan-svg .handle:not(.move)").length`)) === 2 && (await run(`document.querySelectorAll("#plan-svg .handle.move").length`)) === 1, "a selected wall shows its two end handles (and its move control, O-T)");
  await drag(W0.geom.b, [996, 604]);
  const W0b = await el(walls[0]);
  ok(near(W0b.geom.b, [1000, 600]), "a wall's end dragged onto a grid crossing snaps to it", JSON.stringify(W0b.geom.b));
  ok(near(W0b.geom.a, W0.geom.a), "its other end stays");
  await press("z", "KeyZ", 90, mod); await sleep(50);
  ok(near((await el(walls[0])).geom.b, W0.geom.b), "the drag is one undo step");

  await view(100, 900, 0.5);
  // ---- Shift while drawing: horizontal from the last point
  await tool("wall"); await mode("line");
  await at(-100, 900);
  await move(300, 940, 8);
  await at(300, 940, { modifiers: 8 });
  await press("Escape", "Escape", 27);
  const sw = (await ids("wall")).filter(id => !walls.includes(id));
  const SW = sw.length ? await el(sw[0]) : null;
  ok(SW && near(SW.geom.b, [300, 900]), "Shift held: the wall goes horizontal from its start", SW && JSON.stringify(SW.geom.b));
  await press("Escape", "Escape", 27);

  await view(1600, 200, 0.4);
  // ---- a start-end-radius arc: a curved wall (start, end, a point it passes through)
  await tool("wall"); await mode("line");
  await run(`(() => { const c = document.querySelector('#tool-options input[data-key="arc"]'); c.click(); })()`);
  ok(await run(`bimTest.S.arc === true`), "the Arc box is on the wall tool");
  const before = (await ids("wall")).length;
  await at(1200, 0); await at(1200, 400);
  ok((await run(`bimTest.tools.state().arcEnd`)) !== null, "after start and end, the arc waits for its third point");
  await at(1400, 200);
  const arcWalls = (await ids("wall")).slice(before);
  const ends = [];
  for (const id of arcWalls) ends.push((await el(id)).geom.b);
  // (O-T, behaviour-map §34 T4: one true arc wall, its middle on the circle; before, a chain of straight pieces)
  const AW = arcWalls.length === 1 ? await el(arcWalls[0]) : null, mid = AW && await run(`(() => { const g = bimTest.ev().geom(${JSON.stringify(arcWalls[0])}).frame; return g.loc(g.L / 2); })()`);
  ok(AW && Math.abs(Math.abs(AW.geom.bulge) - 200) < 0.01 && Math.abs(Math.hypot(mid[0] - 1200, mid[1] - 200) - 200) < 0.01, "a curved wall: one arc wall on the circle (r 2 m)", arcWalls.length);
  ok(near(ends.at(-1), [1200, 400]), "the arc ends on its end point");
  await press("Escape", "Escape", 27); await press("Escape", "Escape", 27);
  // a floor in polygon mode: two lines, then an arc with a typed radius (2.5 m) closing back to the start
  await tool("floor"); await mode("poly");
  await run(`(() => { const c = document.querySelector('#tool-options input[data-key="arc"]'); if (!c.checked) c.click(); c.click(); })()`);
  await at(1600, 0); await at(2000, 0); await at(2000, 400);
  await run(`(() => { const c = document.querySelector('#tool-options input[data-key="arc"]'); c.click(); })()`);
  await at(1600, 400);
  await move(1750, 550);
  await typeKeys("2.5"); await press("Enter", "Enter", 13, 0, "\r");
  await run(`(() => { const c = document.querySelector('#tool-options input[data-key="arc"]'); c.click(); })()`);
  await press("Enter", "Enter", 13, 0, "\r");
  const fl = (await ids("floor"))[0];
  const F = fl ? await el(fl) : null;
  ok(F && F.geom.loop.length > 5, "a floor with an arc edge of a typed radius", F && F.geom.loop.length);
  const k = 250 - Math.sqrt(250 * 250 - 200 * 200);   // sagitta of a 4 m chord on r 2.5 m: 1 m
  ok(F && Math.abs(Math.max(...F.geom.loop.map(q => q[1])) - (400 + k)) < 1, "it bulges toward the cursor by the arc's sagitta (1 m)", F && Math.max(...F.geom.loop.map(q => q[1])));
  await run(`bimTest.S.arc = false`);

  // ---- a floor's corner dragged near grid line 1 (past the line's drawn end): it lands on the line
  await tool("select"); await run(`bimTest.select(["${fl}"])`); await sleep(50);
  const c3 = F.geom.loop.findIndex(q => near(q, [2000, 0]));
  await drag([2000, 0], [2100, -6]);
  const F2 = await el(fl);
  ok(near(F2.geom.loop[c3], [2100, 0], 0.02), "a floor corner dragged near a grid line lands on it", JSON.stringify(F2.geom.loop[c3]));
  // the circle in an edge's middle adds a point
  const n0 = F2.geom.loop.length, a0 = F2.geom.loop[0], a1 = F2.geom.loop[1];
  const m = [(a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2];
  await drag(m, [m[0], m[1] - 100]);
  ok((await el(fl)).geom.loop.length === n0 + 1, "dragging an edge's middle adds a corner");

  await view(300, 1200, 0.5);
  // ---- a sketched railing: a point added from the middle of its path, then its end dragged
  await tool("railing"); await mode("line"); await at(100, 1200); await at(500, 1200); await press("Enter", "Enter", 13, 0, "\r");
  const rl = (await ids("railing"))[0];
  await tool("select"); await run(`bimTest.select(["${rl}"])`); await sleep(50);
  await drag([300, 1200], [300, 1300]);
  let R = await el(rl);
  ok(R.geom.path.length === 3 && near(R.geom.path[1], [300, 1300]), "a railing path gets a point dragged from its middle", JSON.stringify(R.geom.path));
  await drag([500, 1200], [600, 1200]);
  R = await el(rl);
  ok(near(R.geom.path[2], [600, 1200]), "a railing path's end dragged", JSON.stringify(R.geom.path));

  await view(450, 300, 0.5);
  // ---- Tab: the chain of the four walls, selected with one click
  await tool("select"); await run(`bimTest.select([])`); await sleep(30);
  await move(450, 100); await press("Tab", "Tab", 9);
  ok(((await run(`bimTest.tools.state().chain`)) || []).length === 4, "Tab on a wall highlights its chain of four");
  await at(450, 100);
  ok((await st()).sel.length === 4, "a click then selects the whole chain", (await st()).sel.length);
  // Tab in From walls: one wall only
  await tool("floor"); await mode("walls"); await move(450, 100); await press("Tab", "Tab", 9);
  ok((await run(`bimTest.tools.state().single`)) === true, "Tab in From walls: one wall instead of the chain");
  await press("Escape", "Escape", 27);

  // ---- Tab while drawing: two snap points close together (drawn zoomed in), stepped through (zoomed out)
  await view(-400, 1500, 3);
  await tool("separation"); await at(-400, 1450); await at(-400, 1500); await at(-392, 1500); await at(-392, 1550);
  await view(-500, 1500, 0.6);
  await tool("wall"); await mode("line"); await at(-800, 1500);
  await move(-397, 1500);
  const s1 = await run(`bimTest.tools.state()`);
  await press("Tab", "Tab", 9);
  const s2 = await run(`bimTest.tools.state()`);
  ok(s1.choices >= 2 && s1.hover && s2.hover && !near(s1.hover, s2.hover), "Tab steps to the next snap point nearby", JSON.stringify([s1.hover, s2.hover, s1.choices]));
  await press("Escape", "Escape", 27); await press("Escape", "Escape", 27);

  await view(500, 300, 0.4);
  // ---- pick lines: a floor from grids A, 1, B, 2 (each meets the next)
  await tool("floor"); await mode("lines");
  await at(0, 300); await at(500, 0); await at(1000, 300); await at(500, 600);
  ok((await run(`bimTest.tools.state().lines`)) === 4, "four lines picked");
  await press("Enter", "Enter", 13, 0, "\r");
  const fls = await ids("floor"), pf = fls.length ? await el(fls.at(-1)) : null;
  ok(fls.length === 2 && Math.abs((await val(fls.at(-1), "area")) - 1000 * 600) < 1, "a floor from picked grid lines: 10 × 6 m", pf && JSON.stringify(pf.geom.loop));

  await view(75, -1200, 0.3);
  // ---- a ramp by its boundary: start edge 0..150 at y -600, far edge at y -1800
  await tool("ramp"); await mode("boundary");
  await at(0, -600); await at(150, -600); await at(75, -1800);
  const rp = (await ids("ramp"))[0], RP = rp ? await el(rp) : null;
  ok(RP && (await val(rp, "width")) === 150 && near(RP.geom.a, [75, -600]) && near(RP.geom.b, [75, -1800]), "a ramp by its boundary: width 1.5 m, run 12 m", RP && JSON.stringify([RP.geom, await val(rp, "width")]));

  await view(450, 300, 0.5);
  // ---- a room without its tag
  await tool("room");
  await run(`(() => { const c = document.querySelector('#tool-options input[data-key="roomTag"]'); c.click(); })()`);
  await at(400, 300);
  const rm = (await ids("room"))[0];
  ok(rm && !(await run(`!!document.querySelector('#plan-svg .room-tag[data-host="${rm}"]')`)), "a room placed without its tag: no label in the plan");
  // (P2a: a room's tag is an element of its own; with Tag on placement ticked again the next room gets one)
  await run(`(() => { const c = document.querySelector('#tool-options input[data-key="roomTag"]'); c.click(); })()`);
  await at(150, 150);
  const rm2 = (await ids("room")).find(x => x !== rm);
  ok(rm2 && await run(`!!document.querySelector('#plan-svg .room-tag[data-host="${rm2}"]')`), "a room placed with Tag on placement: its tag shows");
  await tool("select");

  await view(-300, 0, 0.4);
  // ---- a roof's corner and a grid's end dragged
  await tool("roof"); await mode("rect"); await at(-600, -200); await at(-300, -500);
  const rf = (await ids("roof"))[0];
  await tool("select"); await run(`bimTest.select(["${rf}"])`); await sleep(50);
  const RF = await el(rf), ci = RF.geom.edges.findIndex(e => near(e.a, [-300, -500]));
  await drag([-300, -500], [-250, -550]);
  const RF2 = await el(rf);
  ok(near(RF2.geom.edges[ci].a, [-250, -550]) && near(RF2.geom.edges[(ci + 3) % 4].b, [-250, -550]), "a roof corner dragged: both edges follow");
  await view(0, 700, 0.5);
  await run(`bimTest.select(["${grids[0]}"])`); await sleep(50);
  await drag([0, 750], [0, 850], 8);
  ok(near((await el(grids[0])).geom.b, [0, 850]), "a grid line's end dragged (Shift: straight)", JSON.stringify((await el(grids[0])).geom.b));

  // ---- Space flips the selected wall
  await run(`bimTest.select(["${walls[1]}"])`); await sleep(50);
  const g0 = JSON.stringify((await el(walls[1])).geom);
  await run(`document.activeElement && document.activeElement.blur && document.activeElement.blur()`);
  await press(" ", "Space", 32, 0, " ");
  ok(JSON.stringify((await el(walls[1])).geom) !== g0, "Space flips the selected wall", JSON.stringify((await el(walls[1])).geom));

  // ---- the keys, listed
  await click("#keys-btn");
  const rows = await run(`[...document.querySelectorAll('#keys [data-keyrow]')].map(li => li.dataset.keyrow)`);
  ok(["esc", "shift", "tab", "space"].every(k => rows.includes(k)) && (await run(`document.getElementById("keys").open`)), "the Keys dialog lists Esc, Shift, Tab and Space");
  await press("Escape", "Escape", 27);
  await shot("editing");
}, { port: 8281 });
