// node --experimental-websocket bim/tests/bench/objectives.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// The in-P1 objectives (bim/docs/objectives.json) that tools.mjs, smoke.mjs and editing.mjs do not already do
// through the interface, each done here with the mouse and the fields, as a student would; every check starts
// with the objective's id (bim/tests/coverage.json points here). The rest are mapped to those three files.
import { check, sleep } from "./kit.mjs";

await check("objectives", async ({ pip, run, send, ok, shot, click, at, st, tool, mode, ids, val, type, key }) => {
  const el = (id) => run(`JSON.parse(JSON.stringify(bimTest.project().elements.find(e => e.id === ${JSON.stringify(id)})))`);
  const view = async (cx, cy, k) => { await run(`(() => { const v = bimTest.plan.view; v.cx = ${cx}; v.cy = ${cy}; v.k = ${k}; bimTest.plan.redraw(); })()`); await sleep(30); };
  const choose = (sel, value) => run(`(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("change", { bubbles: true })); return s.value; })()`);
  const tick = (sel) => run(`(() => { const c = document.querySelector(${JSON.stringify(sel)}); c.click(); return c.checked; })()`);
  await pip(false); await sleep(100);
  await view(300, 200, 0.6);
  const [L0, L1] = await run(`bimTest.M.levels(bimTest.project()).map(l => l.id)`);

  // ---- K09.a a level with and without its plan view; K09.b its elevation edited
  await click("#levels-btn");
  await click(`#levels [data-act="add-level"]`);
  const L2 = (await run(`bimTest.M.levels(bimTest.project()).map(l => l.id)`))[2];
  ok(!!L2 && (await run(`!!document.querySelector('#tree [data-level="${L2}"]')`)), "K09.a: a level added, with its plan in the tree");
  await tick(`#levels [data-level="${L2}"] input[data-key="makePlan"]`); await sleep(50);
  ok(!(await run(`!!document.querySelector('#tree [data-level="${L2}"]')`)) && (await run(`!!bimTest.project().elements.find(e => e.id === "${L2}")`)), "K09.a: the same level without a plan view (still a level)");
  await type(`#levels [data-level="${L1}"] input[data-key="elevation"]`, "3,2");
  ok((await run(`bimTest.project().elements.find(e => e.id === "${L1}").values.elevation`)) === 320, "K09.b: a level's elevation edited in the levels window");
  await click(`#levels .close`);

  // ---- K05.a / K05.b grids drawn, one renamed, the next continues the name
  await tool("grid"); await at(0, -100); await at(0, 500);
  const g1 = (await ids("grid"))[0];
  await tool("select"); await run(`bimTest.select(["${g1}"])`); await sleep(50);
  await type(`#props [data-block="instance"] input[data-key="name"]`, "A");
  ok((await val(g1, "name")) === "A", "K05.b: a grid renamed in its properties (bubble A)");
  await tool("grid"); await at(600, -100); await at(600, 500);
  const g2 = (await ids("grid"))[1];
  ok((await val(g2, "name")) === "B", "K05.b: the next grid continues the name (B)", await val(g2, "name"));
  await tool("grid"); await at(-100, 0); await at(700, 0); await tool("grid"); await at(-100, 400); await at(700, 400);
  ok((await ids("grid")).length === 4, "K05.a: grid lines positioned by two clicks each");

  // ---- K01.a the location line chosen before drawing; K01.b base and top constraints in the properties
  await tool("wall"); await mode("rect");
  // (the location line is in the tool options' More menu: tasarim.md §2)
  await click("#opt-more"); await sleep(80);
  ok(await run(`!!document.querySelector('#menu-opt select[data-key="placeLocationLine"]').getClientRects().length`), "K01.a: the wall's More menu holds the location line");
  await choose(`#menu-opt select[data-key="placeLocationLine"]`, "finishExterior");
  await key("Escape"); await sleep(60);
  await at(0, 0); await at(600, 400);
  const walls = await ids("wall");
  ok(walls.length === 4 && (await val(walls[0], "locationLine")) === "finishExterior", "K01.a: walls drawn on the grid crossings with the location line chosen first (Finish face: exterior)");
  await tool("select"); await run(`bimTest.select(["${walls[0]}"])`); await sleep(50);
  ok((await val(walls[0], "topConstraint")) === L1, "K01.b: a new wall's top is bound to the level above");
  await choose(`#props [data-block="instance"] select[data-key="topConstraint"]`, "");
  await type(`#props [data-block="instance"] input[data-key="unconnectedHeight"]`, "2,5");
  await type(`#props [data-block="instance"] input[data-key="baseOffset"]`, "0,1");
  ok((await val(walls[0], "topConstraint")) === null && (await val(walls[0], "unconnectedHeight")) === 250 && (await run(`bimTest.ev().geom("${walls[0]}").zmax`)) === 260, "K01.b: top unconnected 2.5 m over a base offset of 0.1 m", await run(`bimTest.ev().geom("${walls[0]}").zmax`));

  // ---- K02.b a window's sill height; head height follows; facing flipped
  await tool("window"); await at(300, 400);
  const win = (await ids("window"))[0];
  await tool("select"); await run(`bimTest.select(["${win}"])`); await sleep(50);
  await type(`#props [data-block="instance"] input[data-key="sillHeight"]`, "1");
  ok((await val(win, "sillHeight")) === 100 && (await val(win, "headHeight")) === 100 + (await run(`bimTest.ev().typeValues(bimTest.project().elements.find(e => e.id === "${win}").type).height`)), "K02.b: a window's sill height set; its head height follows (read only)");
  const f0 = await val(win, "flipFacing");
  await run(`document.querySelector('#props [data-act="flip-facing"]').click()`); await sleep(50);
  ok((await val(win, "flipFacing")) === !f0, "K02.b: the window's facing flipped");

  // ---- K07.a/b/c a room, renamed and renumbered; a wall that stops bounding it
  await tool("room"); await at(150, 200);
  const rm = (await ids("room"))[0];
  await tool("select"); await run(`bimTest.select(["${rm}"])`); await sleep(50);
  await type(`#props [data-block="instance"] input[data-key="name"]`, "Salon");
  await type(`#props [data-block="instance"] input[data-key="number"]`, "101");
  ok((await val(rm, "name")) === "Salon" && (await val(rm, "number")) === "101" && /Salon 101/.test(await run(`document.querySelector('#plan-svg .room-tag[data-host="${rm}"]').textContent`)), "K07.b: a room renamed and renumbered; its tag shows both");
  await tool("separation"); await at(300, 0); await at(300, 400);
  const area1 = await run(`bimTest.ev().room("${rm}").area`);
  await tool("select"); await run(`bimTest.select([bimTest.project().elements.find(e => e.category === "separation").id])`); await sleep(50);
  await run(`(() => { document.querySelector('#props [data-act="delete"]').click(); })()`); await sleep(50);
  await run(`bimTest.select(["${walls[1]}"])`); await sleep(50);
  ok((await run(`document.querySelector('#props [data-key="roomBounding"] input').checked`)), "K07.c: a wall shows that it bounds rooms");
  await tick(`#props [data-key="roomBounding"] input`); await sleep(50);
  ok((await val(walls[1], "roomBounding")) === false && !(await run(`bimTest.ev().room("${rm}").enclosed`)), "K07.c: unticked, the room is no longer enclosed by it", area1);

  // ---- K12.a a family loaded from the library; K05.c a column at a grid crossing, then changed
  await run(`(() => { const b = document.querySelector('#tree [data-lib="column.rect"]'); b.click(); })()`); await sleep(50);
  ok(await run(`bimTest.project().families.some(f => f.category === "column")`), "K12.a: a family loaded from the library in the project tree");
  await tool("column"); await at(598, 3);
  const col = (await ids("column"))[0];
  ok(JSON.stringify((await el(col)).geom.at) === "[600,0]", "K05.c: a column placed on a grid crossing (it snaps)", JSON.stringify((await el(col)).geom.at));
  await tool("select"); await run(`bimTest.select(["${col}"])`); await sleep(50);
  await type(`#props [data-block="instance"] input[data-key="rotation"]`, "45");
  ok((await val(col, "rotation")) === 45, "K05.c: the column changed in its properties (rotation 45°)");

  // ---- K04 a component with an offset and a rotation
  await tool("component"); await at(450, 250);
  const cmp = (await ids("component"))[0];
  await tool("select"); await run(`bimTest.select(["${cmp}"])`); await sleep(50);
  const offKey = await run(`["offset", "heightOffset", "baseOffset"].find(k => document.querySelector('#props [data-block="instance"] input[data-key="' + k + '"]'))`);
  if (offKey) await type(`#props [data-block="instance"] input[data-key="${offKey}"]`, "0,4");
  await type(`#props [data-block="instance"] input[data-key="rotation"]`, "90");
  ok(!!offKey && (await val(cmp, offKey)) === 40 && (await val(cmp, "rotation")) === 90, "K04: a component placed on the level, then given an offset and a rotation", offKey);

  // ---- K06.a a straight stair with a landing
  await view(1200, 200, 0.5);
  await tool("stair"); await at(1100, -100); await at(1100, 600);
  const stair = (await ids("stair"))[0];
  await tool("select"); await run(`bimTest.select(["${stair}"])`); await sleep(50);
  await type(`#props [data-block="instance"] input[data-key="landingAfter"]`, "8");
  ok((await val(stair, "landingAfter")) === 8 && !!(await run(`bimTest.ev().geom("${stair}").run.landing`)), "K06.a: a straight stair with a run, a landing after riser 8");

  // ---- K12.d another material: the window type's frame, and one layer of the wall type
  await view(300, 200, 0.6);
  await run(`bimTest.select(["${win}"])`); await sleep(50);
  await click(`#props [data-act="edit-type"]`);
  const mats = await run(`bimTest.project().materials.map(m => m.id)`);
  await choose(`#type-editor [data-key="frameMaterial"] select`, mats[1]);
  await click(`#type-editor [data-act="apply"]`);
  ok((await run(`bimTest.ev().typeValues(bimTest.project().elements.find(e => e.id === "${win}").type).frameMaterial`)) === mats[1], "K12.d: a material given to a part of an element (the window type's frame)");
  await run(`bimTest.select(["${walls[2]}"])`); await sleep(50);
  await click(`#props [data-act="edit-type"]`); await click(`#type-editor [data-tab="layers"]`);
  const m0 = await run(`document.querySelector('#type-editor [data-layer="0"] select[data-key="material"]').value`), m1 = mats.find(m => m !== m0);
  await choose(`#type-editor [data-layer="0"] select[data-key="material"]`, m1);
  await click(`#type-editor [data-act="apply"]`);
  ok((await run(`bimTest.project().families.flatMap(f => f.types).find(t => t.id === bimTest.project().elements.find(e => e.id === "${walls[2]}").type).layers[0].material`)) === m1, "K12.d: a wall layer's material changed in the type editor");
  await shot("objectives");
}, { port: 8282 });
