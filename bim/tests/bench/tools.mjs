// node --experimental-websocket bim/tests/bench/tools.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// Every place and edit tool once, through the interface: walls drawn as a chain with a typed length; a window;
// a wall opening and a shaft (it cuts the floor); a polygon floor; a ceiling found by clicking inside the walls; a roof by rectangle; a stair, a ramp and railings
// (sketched, and on the stair); a room split by a separation line; a column (its family loaded on the way) and a
// component; a roof's edges set one by one (gable, shed, a slope typed), a railing's path and a wall's end changed
// in the Shape block, a floor from the walls to their core; a wall's top attached to the roof; move, copy, rotate; the Delete key; the type selector; several walls selected (a value that differs
// shown as "—", one value set on all); a layer set refused with why; the project kept over a reload; New.
import { check, sleep } from "./kit.mjs";

await check("tools", async ({ run, ok, shot, click, at, key, type, st, tool, mode, ids, val, box, mod }) => {
  const [L0, L1] = await run(`bimTest.M.levels(bimTest.project()).map(l => l.id)`);
  // ---- walls as a chain: 0,0 -> 800,0 (typed: 8 m) -> 800,500 -> 0,500 -> back to the start
  await tool("wall"); await mode("line");
  await at(0, 0);
  await run(`bimTest.plan.svg.dispatchEvent(new PointerEvent("pointermove", { clientX: bimTest.plan.toScreen([300, 0]).x, clientY: bimTest.plan.toScreen([300, 0]).y, bubbles: true }))`);
  for (const c of "8") await key(c);
  await key("Enter");
  let walls = await ids("wall");
  ok(walls.length === 1 && (await run(`JSON.stringify(bimTest.project().elements.find(e => e.id === "${walls[0]}").geom.b)`)) === "[800,0]", "a typed length sets the wall's end (8 m)", await run(`JSON.stringify(bimTest.project().elements.find(e => e.id === "${walls[0] || ""}")?.geom.b)`));
  await at(800, 500); await at(0, 500); await at(0, 0);
  walls = await ids("wall");
  ok(walls.length === 4 && (await st()).tool === "wall", "a closed chain of four walls");
  await key("Escape");
  // ---- a window on the far wall
  await tool("window"); await at(400, 500);
  const wins = await ids("window");
  ok(wins.length === 1 && (await run(`bimTest.ev().geom(bimTest.project().elements.find(e => e.id === "${wins[0]}").geom.host).cuts.length`)) === 1, "a window cuts its wall");
  // ---- a wall opening; a shaft
  await tool("opening"); await at(800, 250);
  const opening = (await ids("opening"))[0];
  ok(!!opening && (await run(`bimTest.ev().geom(bimTest.project().elements.find(e => e.id === "${opening}").geom.host).cuts.length`)) === 1, "a wall opening cuts its wall");
  await tool("shaft"); await mode("rect"); await at(650, 400); await at(700, 450);
  const shafts = await run(`bimTest.project().elements.filter(e => e.category === "opening" && e.geom.loop).map(e => e.id)`);
  ok(shafts.length === 1, "a shaft");
  // ---- a floor drawn as a polygon, closed on its first point
  await tool("floor"); await mode("poly");
  for (const [x, y] of [[0, 0], [800, 0], [800, 500], [0, 500], [0, 0]]) await at(x, y);
  ok((await ids("floor")).length === 1, "a polygon floor");
  ok((await run(`bimTest.ev().geom(bimTest.project().elements.find(e => e.category === "floor").id).slab.holes.length`)) === 1, "the shaft cuts the floor");
  // ---- a ceiling found inside the walls
  await tool("ceiling"); await mode("auto"); await at(200, 200);
  const ceil = await ids("ceiling");
  ok(ceil.length === 1 && Math.abs((await val(ceil[0], "area")) - ((800 - 19) * (500 - 19) - 50 * 50)) < 1, "a ceiling from the walls round a point (less the shaft)", ceil.length && (await val(ceil[0], "area")) / 1e4);
  // ---- a room, then a separation line splits it
  await tool("room"); await at(200, 250);
  const r1 = (await ids("room"))[0], whole = await run(`bimTest.ev().room("${r1}").area`);
  await tool("separation"); await at(400, 0); await at(400, 500);
  ok((await ids("separation")).length === 1, "a separation line");
  ok((await run(`bimTest.ev().room("${r1}").area`)) < whole * 0.6, "it splits the room", (await run(`bimTest.ev().room("${r1}").area`)) / 1e4);
  // ---- a stair, railings on it and sketched, a ramp
  await tool("stair"); await at(600, 50); await at(600, 450);
  const stairs = await ids("stair");
  ok(stairs.length === 1 && (await val(stairs[0], "actualRiserHeight")) > 0, "a stair", stairs.length && await val(stairs[0], "actualRiserHeight"));
  await tool("railing"); await mode("host"); await at(650, 200);
  await mode("line"); await at(100, 450); await at(300, 450); await key("Enter");
  const rails = await ids("railing");
  ok(rails.length === 2 && (await run(`bimTest.project().elements.filter(e => e.category === "railing" && e.geom.host === "${stairs[0]}").length`)) === 1, "railings: one on the stair, one sketched");
  await tool("ramp"); await at(-150, 0); await at(-150, 500);
  const ramps = await ids("ramp");
  ok(ramps.length === 1, "a ramp");
  await tool("select"); await at(-150, 250);
  ok((await st()).sel[0] === ramps[0] && /1\/12/.test(await run(`document.querySelector("#props .issues")?.textContent || ""`)), "too steep: its error is shown with it", await run(`document.querySelector("#props .issues")?.textContent || ""`));
  // ---- a roof by rectangle on the upper level
  await click(`[data-level="${L1}"]`);
  await tool("roof"); await mode("rect"); await at(-40, -40); await at(840, 540);
  const roofs = await ids("roof");
  ok(roofs.length === 1 && (await val(roofs[0], "baseLevel")) === L1, "a roof by rectangle on the upper level");
  // ---- the roof's edges, one by one (Shape block): two edges stop defining a slope (gable), then one more (shed)
  await tool("select"); await run(`bimTest.select(["${roofs[0]}"])`); await sleep(50);
  const edgeBox = (i) => `(() => { const c = document.querySelector('#props [data-block="shape"] input[data-key="definesSlope${i}"]'); c.click(); })()`;
  ok(await run(`!!document.querySelector('#props [data-block="shape"] input[data-key="definesSlope0"]')`), "a selected roof lists its edges");
  await run(edgeBox(1)); await sleep(30); await run(edgeBox(3)); await sleep(30);
  ok((await run(`bimTest.ev().geom("${roofs[0]}").roof.form`)) === "gable", "two edges cleared: a gable roof", await run(`bimTest.ev().geom("${roofs[0]}").roof.form`));
  await run(edgeBox(2)); await sleep(30);
  ok((await run(`bimTest.ev().geom("${roofs[0]}").roof.form`)) === "shed", "one sloped edge left: a shed roof");
  await type(`#props [data-block="shape"] input[data-key="slope0"]`, "20");
  ok((await run(`bimTest.project().elements.find(e => e.id === "${roofs[0]}").geom.edges[0].slope`)) === 20 && (await val(roofs[0], "slope")) === 20, "an edge's slope typed in");
  await key("z", mod); await key("z", mod); await key("z", mod); await key("z", mod);
  ok((await run(`bimTest.ev().geom("${roofs[0]}").roof.form`)) === "hip", "undone, step by step: a hip roof again");
  await click(`[data-level="${L0}"]`);
  // ---- a sketched railing's path: a point added, then moved
  const sk = await run(`bimTest.project().elements.find(e => e.category === "railing" && e.geom.path).id`);
  await run(`bimTest.select(["${sk}"])`); await sleep(50);
  await click(`#props [data-block="shape"] [data-point="0"] [data-act="insert-point"]`);
  ok((await run(`bimTest.project().elements.find(e => e.id === "${sk}").geom.path.length`)) === 3, "a point added to the railing's path");
  await type(`#props [data-block="shape"] input[data-key="y1"]`, "4");
  ok((await run(`bimTest.project().elements.find(e => e.id === "${sk}").geom.path[1][1]`)) === 400, "the new point moved (y 4 m)", await run(`JSON.stringify(bimTest.project().elements.find(e => e.id === "${sk}").geom.path)`));
  // ---- a floor from the walls, extended to their core
  await tool("floor"); await mode("walls");
  await run(`(() => { const c = document.querySelector('#tool-options input[data-key="toCore"]'); c.click(); })()`);
  await at(400, 0);
  const floors2 = await ids("floor");
  ok(floors2.length === 2, "a floor from the walls");
  // (these walls are one core layer drawn anticlockwise, so their exterior faces, and core faces, look into the room)
  ok(Math.abs((await val(floors2[1], "area")) - ((800 - 19) * (500 - 19) - 50 * 50)) < 1, "with the core option: on the walls' core faces", (await val(floors2[1], "area")) / 1e4);
  await key("z", mod);
  await tool("select");
  // ---- a wall's end typed in the Shape block
  await run(`bimTest.select(["${walls[0]}"])`); await sleep(50);
  ok(await run(`!!document.querySelector('#props [data-block="shape"] input[data-key="x1"]')`), "a wall shows its start and end");
  await type(`#props [data-block="shape"] input[data-key="x1"]`, "7,5");
  ok((await run(`JSON.stringify(bimTest.project().elements.find(e => e.id === "${walls[0]}").geom.b)`)) === "[750,0]", "the wall's end moved to x 7.5 m");
  await key("z", mod);
  // ---- a wall's top attached to the roof: it follows the roof's underside
  await tool("select"); await at(800, 100);
  const aw = (await st()).sel[0];
  await run(`(() => { const s = document.querySelector('#props select[data-key="attach-top"]'); s.value = "${roofs[0]}"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  ok((await val(aw, "topAttached")) === true && (await run(`bimTest.ev().geom("${aw}").zmax`)) > 300, "a wall's top attached to the roof rises under it", await run(`bimTest.ev().geom("${aw}").zmax`));
  // ---- a column (the family is loaded on the way) and a component
  await tool("column");
  ok((await run(`bimTest.project().families.some(f => f.category === "column")`)), "the column family is loaded");
  await at(200, 100);
  await tool("component"); await at(150, 350);
  ok((await ids("column")).length === 1 && (await ids("component")).length === 1, "a column and a component");
  // ---- move, copy, rotate the column
  const col = (await ids("column"))[0];
  await tool("select"); await at(200, 100);
  ok((await st()).sel[0] === col, "the column selected");
  await tool("move"); await at(200, 100); await at(250, 100);
  ok((await run(`JSON.stringify(bimTest.project().elements.find(e => e.id === "${col}").geom.at)`)) === "[250,100]", "moved 50 cm");
  await tool("copy"); await at(250, 100); await at(250, 200);
  ok((await ids("column")).length === 2, "copied");
  await tool("rotate"); await at(250, 200); await at(250, 300);
  ok((await val((await st()).sel[0], "rotation")) === 90, "rotated 90°", await val((await st()).sel[0], "rotation"));
  await key("Escape");
  // ---- the Delete key
  const n = (await st()).n;
  await key("Delete");
  ok((await st()).n === n - 1, "Delete removes the selection");
  // ---- the type selector: a wall becomes a partition
  await tool("select"); await at(0, 250);
  const w = (await st()).sel[0];
  const part = await run(`bimTest.project().families.find(f => f.category === "wall").types.find(t => t.name === "type.wall.partition10").id`);
  await run(`(() => { const s = document.querySelector('#props select[data-key="type"]'); s.value = "${part}"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  ok((await run(`bimTest.project().elements.find(e => e.id === "${w}").type`)) === part, "the type selector changes the wall's type");
  // ---- several walls: a differing value shows "—", one value set on all
  await at(150, 0, { modifiers: 8 });
  ok((await st()).sel.length === 2, "two walls selected with Shift");
  ok((await run(`document.querySelector('#props select[data-key="type"]').value`)) === "", "their types differ: the selector shows —");
  await type(`[data-block="instance"] input[data-key="baseOffset"]`, "0,1");
  ok((await val(w, "baseOffset")) === 10 && (await val((await st()).sel[1], "baseOffset")) === 10, "one value set on both");
  // ---- a layer set the kernel refuses: the reason, nothing applied
  await at(800, 100);
  await click(`#props [data-act="edit-type"]`); await click(`#type-editor [data-tab="layers"]`);
  await run(`(() => { const c = document.querySelector('#type-editor [data-layer="0"] input[data-key="core"]'); c.click(); })()`);
  ok(!!(await run(`document.querySelector('#type-editor [data-error="layers"]')?.textContent`)), "a type without a core layer is refused, with why", await run(`document.querySelector('#type-editor [data-error="layers"]')?.textContent || ""`));
  await click(`#type-editor [data-act="cancel"]`);
  ok(!(await run(`document.getElementById("type-editor").open`)), "Cancel closes the editor, nothing changed");
  await shot("model");
  // ---- kept over a reload
  const before = await run(`bimTest.project().elements.length`);
  await sleep(1300);
  await run(`location.reload()`); await sleep(400);
  await (async () => { for (let i = 0; i < 100; i++) { try { if (await run(`document.documentElement.dataset.ready === "1"`)) return; } catch { } await sleep(100); } })();
  ok((await run(`bimTest.project().elements.length`)) === before, "the project is kept over a reload");
  // ---- New: an empty project, and undo brings the old one back
  await click(`#new`);
  ok((await run(`bimTest.project().elements.filter(e => e.category !== "level").length`)) === 0, "New: an empty project");
  await key("z", mod);
  ok((await run(`bimTest.project().elements.length`)) === before, "undo brings the old one back");
}, { port: 8273 });
