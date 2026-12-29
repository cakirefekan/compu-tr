// node --experimental-websocket bim/tests/bench/lessons-b.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// The tutorials of lessons 05, 06 and 07 (with 06 §4.5, the ramp by its boundary) followed through the interface, step by step, with the words and numbers the
// lessons give: grids, a column family loaded from the library, a duplicated column type, a column on a crossing,
// copies with typed distances, a 45° rotation, a move undone; a stair drawn with a typed run, its risers, a landing,
// a ramp first too steep, a railing type, railings on the stair and the ramp and one sketched and edited; a wall type
// whose interior layer gets gypsum board, a room split by a separation line, the line moved and undone, a timber door
// type. After each lesson the tool's own IFC download goes through that lesson's checker (checks-b.js): no errors.
// Without an address, a php server of its own on port 8290 (this branch's range is 8290-8294).
import { check, sleep } from "./kit.mjs";
import { checkTask05, checkTask06, checkTask07, report } from "../../public/app/check/checks-b.js";

const set = (sel, value) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("change", { bubbles: true })); })()`;
const typeId = (cat, name) => `(() => { for (const f of bimTest.project().families) if (f.category === "${cat}") for (const t of f.types) if (t.name === ${JSON.stringify(name)}) return t.id; return null; })()`;

await check("lessons-b", async ({ run, ok, shot, click, at, key, type, st, tool, mode, ids, val, box, mod }) => {
  const errorsOf = (r) => r.results.filter(x => !x.ok && x.severity === "error").map(x => x.id);
  const fresh = async (name) => { await click("#new"); await sleep(100); await click("#info-btn"); await sleep(100); await run(set(`#sheetdlg input[data-key="info-projectName"]`, name)); await run(set(`#sheetdlg select[data-key="info-unit"]`, "cm")); await click(`#sheetdlg [data-act="info-ok"]`); await sleep(80); };
  const duplicateFromTree = async (cat, typeName, newName) => {
    const id = await run(typeId(cat, typeName));
    if (!(await box(`[data-cat="${cat}"] [data-type="${id}"]`))) await click(`[data-cat="${cat}"] .cat-row`);
    await click(`[data-type="${id}"] [data-act="tree-edit-type"]`);
    await click(`#type-editor [data-act="duplicate"]`);
    await type(`#type-editor input[data-key="typeName"]`, newName);
  };
  // Apply commits the editor's draft; the new type exists in the project from then on
  const apply = async (cat, name) => { await click(`#type-editor [data-act="apply"]`); return name ? run(typeId(cat, name)) : null; };
  const download = async () => { await click("#ifc"); return (await run(`bimTest.lastDownload()`)).text; };

  // ================= lesson 05 =================
  await fresh("L05 Kolonlar");
  const [L0, L1] = await run(`bimTest.M.levels(bimTest.project()).map(l => l.id)`);
  await tool("grid");
  for (const x of [0, 500, 1000]) { await at(x, -100); await at(x, 700); }
  await at(-100, 0); await at(1100, 0);
  const g4 = (await ids("grid"))[3];
  ok((await val(g4, "name")) === "4", "05 §1: the fourth grid is called 4", await val(g4, "name"));
  await tool("select"); await run(`bimTest.select(["${g4}"])`); await sleep(50);
  ok(/System family|Sistem ailesi/.test(await run(`document.querySelector("#props .props-head").textContent`)), "05 §2: a grid is a system family");
  await type(`[data-block="instance"] input[data-key="name"]`, "A");
  await tool("grid"); await at(-100, 600); await at(1100, 600);
  ok(JSON.stringify(await run(`bimTest.project().elements.filter(e => e.category === "grid").map(e => e.values.name)`)) === '["1","2","3","A","B"]', "05 §1: grids 1, 2, 3, A, B");
  await click(`[data-ptab="tree"]`); await click(`#tree summary[data-tsum="families"]`); await sleep(80);
  ok(!!(await box(`[data-lib="column.rect"]`)), "05 §2: the library lists the column family");
  await click(`[data-lib="column.rect"]`);
  ok(!(await box(`[data-lib="column.rect"]`)) && (await run(`bimTest.project().families.some(f => f.category === "column")`)), "05 §2: loaded, it leaves the library list");
  await duplicateFromTree("column", "type.column.40x40", "L05-COL");
  const col = await apply("column", "L05-COL");
  ok(!!col && (await run(`bimTest.ev().typeValues("${col}").width`)) === 40, "05 §3: the type L05-COL, 40 cm");
  await tool("column"); await run(set(`select[data-key="placeType"]`, col)); await sleep(50);
  await at(0, 0);
  const c1 = (await ids("column"))[0];
  ok(!!c1 && (await val(c1, "baseLevel")) === L0 && (await val(c1, "topLevel")) === L1 && (await val(c1, "roomBounding")) === true && (await val(c1, "rotation")) === 0, "05 §4: on Level 0 up to Level 1, bounds rooms, not turned");
  ok(/Loadable family|Yüklenebilir aile/.test(await run(`document.querySelector("#props .props-head").textContent`)), "05 §2: the column family is loadable");
  // copy with typed distances (the pointer to the right of the start point first)
  const typed = async (q, dist, toward) => { await at(q[0], q[1]); await run(`bimTest.plan.svg.dispatchEvent(new PointerEvent("pointermove", { clientX: bimTest.plan.toScreen(${JSON.stringify(toward)}).x, clientY: bimTest.plan.toScreen(${JSON.stringify(toward)}).y, bubbles: true }))`); for (const c of String(dist)) await key(c); await key("Enter"); };
  await tool("copy"); await typed([0, 0], 500, [200, 0]);
  await typed([500, 0], 500, [700, 0]);
  ok(JSON.stringify(await run(`bimTest.project().elements.filter(e => e.category === "column").map(e => e.geom.at)`)) === "[[0,0],[500,0],[1000,0]]", "05 §5: two copies 500 cm apart");
  await key("Escape"); await key("Escape");
  await at(0, 0); await at(500, 0, { modifiers: 8 }); await at(1000, 0, { modifiers: 8 });
  ok((await st()).sel.length === 3, "05 §5: three selected with Shift", JSON.stringify((await st()).sel));
  await tool("copy"); await at(0, 0); await at(0, 600);
  const cols = await ids("column");
  ok(cols.length === 6 && (await run(`bimTest.project().elements.filter(e => e.category === "column").every(e => e.type === "${col}")`)), "05 §5: six columns of L05-COL");
  ok((await run(`document.querySelector('[data-type="${col}"] .count').textContent`)) === "6", "05 §5: the tree counts 6");
  await key("Escape"); await key("Escape");
  const b3 = await run(`bimTest.project().elements.find(e => e.category === "column" && e.geom.at[0] === 1000 && e.geom.at[1] === 600).id`);
  await run(`bimTest.select(["${b3}"])`); await sleep(50);
  await tool("rotate"); await at(1000, 600); await at(1100, 700);
  ok((await val(b3, "rotation")) === 45 && (await run(`bimTest.project().elements.filter(e => e.category === "column" && e.id !== "${b3}").every(e => bimTest.ev().values(e.id).rotation === 0)`)), "05 §6: the B/3 column turned 45°, the others 0°");
  await key("Escape"); await key("Escape");
  const a2 = await run(`bimTest.project().elements.find(e => e.category === "column" && e.geom.at[0] === 500 && e.geom.at[1] === 0).id`);
  await run(`bimTest.select(["${a2}"])`); await sleep(50);
  await tool("move"); await typed([500, 0], 100, [700, 0]);
  ok(JSON.stringify(await run(`bimTest.project().elements.find(e => e.id === "${a2}").geom.at`)) === "[600,0]", "05 §7: moved 100 cm");
  ok((await run(`document.querySelector('#props [data-block="shape"] input[data-key="x0"]')?.value`)) === "600", "05 §7: the Shape block shows x = 600");
  await key("Escape"); await key("Escape"); await key("z", mod);
  ok(JSON.stringify(await run(`bimTest.project().elements.find(e => e.id === "${a2}").geom.at`)) === "[500,0]", "05 §7: undone, back at A/2");
  let r = checkTask05(await download());
  ok(errorsOf(r).length === 0 && r.ok, "05: the tool's IFC passes lesson 05's check", report(r, "en").replace(/\n/g, " | "));
  await shot("05");

  // ================= lesson 06 =================
  await fresh("L06 Merdiven");
  await tool("stair");
  await typed([0, 0], 448, [0, 200]);
  const st6 = (await ids("stair"))[0];
  ok(!!st6 && (await val(st6, "height")) === 300 && (await val(st6, "risers")) === 17 && Math.abs((await val(st6, "actualRiserHeight")) - 17.647) < 0.01 && (await val(st6, "actualTreadDepth")) === 28 && (await val(st6, "width")) === 120, "06 §2: 17 risers of 17.65 cm, treads 28, width 120, height 300");
  await tool("select"); await run(`bimTest.select(["${st6}"])`); await sleep(50);
  const issues = () => run(`document.querySelector("#props .issues")?.textContent || ""`);
  await type(`[data-block="instance"] input[data-key="desiredRisers"]`, "15");
  ok(/The risers are higher than the highest allowed|Rıht en yüksek rıhttan yüksek/.test(await issues()), "06 §2: 15 risers: too high", await issues());
  await type(`[data-block="instance"] input[data-key="desiredRisers"]`, "17");
  await type(`[data-block="instance"] input[data-key="actualTreadDepth"]`, "25");
  ok(/The treads are shallower than allowed|Basamak en dar basamaktan dar/.test(await issues()), "06 §2: treads 25: too shallow");
  await type(`[data-block="instance"] input[data-key="actualTreadDepth"]`, "28");
  await type(`[data-block="instance"] input[data-key="landingAfter"]`, "8");
  ok(/The drawn line is shorter than the stair's run|Çizilen çizgi merdivenin kolundan kısa/.test(await issues()), "06 §3: a landing: the line is too short");
  await type(`#props [data-block="shape"] input[data-key="y1"]`, "568");
  ok((await issues()) === "", "06 §3: lengthened to 568: no warning");
  await type(`[data-block="instance"] input[data-key="landingAfter"]`, "0");
  await type(`#props [data-block="shape"] input[data-key="y1"]`, "448");
  await tool("ramp"); await typed([300, 0], 600, [300, 200]);
  const rp = (await ids("ramp"))[0];
  await tool("select"); await run(`bimTest.select(["${rp}"])`); await sleep(50);
  ok(/1\/2 > 1\/12/.test(await issues()), "06 §4: too steep: 1/2 > 1/12", await issues());
  await run(set(`[data-block="instance"] select[data-key="topLevel"]`, await run(`bimTest.M.levels(bimTest.project())[0].id`))); await sleep(50);
  await type(`[data-block="instance"] input[data-key="topOffset"]`, "50");
  ok((await issues()) === "" && (await val(rp, "length")) === 600, "06 §4: Level 0 + 50 cm over 600 cm: allowed");
  // §4.5: the same ramp by its boundary (start edge 600..720 at y = 0, far edge at y = 600), then undone
  await tool("ramp"); await mode("boundary"); await at(600, 0); await at(720, 0); await at(660, 600);
  const rp2 = (await ids("ramp")).find(x => x !== rp);
  ok(!!rp2 && (await val(rp2, "width")) === 120 && (await val(rp2, "length")) === 600, "06 §4.5: a ramp by its boundary: 120 wide, 600 long");
  await run(`bimTest.tools.setTool("select")`); await run(`document.querySelector("#undo").click()`); await sleep(100);
  ok((await ids("ramp")).length === 1, "06 §4.5: undone, one ramp");
  await duplicateFromTree("railing", "type.railing.steel100", "L06-RAIL");
  const rail = await apply("railing", "L06-RAIL");
  ok(!!rail && (await run(`bimTest.ev().typeValues("${rail}").railingHeight`)) === 100, "06 §5: the railing type L06-RAIL, 100 cm");
  await tool("railing"); await mode("host"); await run(set(`select[data-key="placeType"]`, rail)); await sleep(50);
  await at(-30, 200); await at(30, 200); await at(270, 300); await at(330, 300);
  ok((await run(`bimTest.project().elements.filter(e => e.category === "railing" && e.geom.host).map(e => e.geom.host + ":" + e.geom.side).sort().join(",")`)) === [st6 + ":left", st6 + ":right", rp + ":left", rp + ":right"].sort().join(","), "06 §6: one railing on each side of the stair and the ramp");
  const [, L1b] = await run(`bimTest.M.levels(bimTest.project()).map(l => l.id)`);
  await click(`[data-level="${L1b}"]`);
  await tool("railing"); await mode("line");
  await at(-60, 450); await at(-60, 600); await at(60, 600); await key("Enter");
  const drawn = await run(`bimTest.project().elements.filter(e => e.category === "railing" && e.geom.path).map(e => e.id)`);
  ok(drawn.length === 1 && (await val(drawn[0], "level")) === L1b, "06 §7: a railing drawn on Level 1");
  await tool("select"); await run(`bimTest.select(["${drawn[0]}"])`); await sleep(50);
  await type(`#props [data-block="shape"] input[data-key="x2"]`, "160");
  await click(`#props [data-block="shape"] tr[data-point="0"] [data-act="insert-point"]`);
  ok((await run(`bimTest.project().elements.find(e => e.id === "${drawn[0]}").geom.path.length`)) === 4, "06 §7: a point added");
  await click(`#props [data-block="shape"] tr[data-point="1"] [data-act="remove-point"]`);
  ok((await run(`JSON.stringify(bimTest.project().elements.find(e => e.id === "${drawn[0]}").geom.path)`)) === "[[-60,450],[-60,600],[160,600]]", "06 §7: and removed; the last point at x = 160");
  r = checkTask06(await download());
  ok(errorsOf(r).length === 0 && r.ok, "06: the tool's IFC passes lesson 06's check", report(r, "en").replace(/\n/g, " | "));
  await shot("06");

  // ================= lesson 07 =================
  await fresh("L07 Mahaller");
  await click(`[data-level="${await run(`bimTest.M.levels(bimTest.project())[0].id`)}"]`);
  await duplicateFromTree("wall", "type.wall.brick19plaster", "L07-WALL");
  await click(`[data-tab="layers"]`);
  const gyp = await run(`bimTest.project().materials.find(m => m.libKey === "gypsum").id`);
  const last = await run(`document.querySelectorAll("#type-editor [data-layer]").length - 1`);
  await run(set(`#type-editor [data-layer="${last}"] select[data-key="material"]`, gyp)); await sleep(50);
  const wt = await apply("wall", "L07-WALL");
  ok((await run(`JSON.stringify(bimTest.project().families.flatMap(f => f.types).find(t => t.id === "${wt}").layers.map(l => [l.thickness, bimTest.project().materials.find(m => m.id === l.material).libKey]))`)) === '[[2,"plaster"],[19,"brick"],[2,"gypsum"]]', "07 §2: plaster, brick, gypsum board");
  await tool("wall"); await mode("rect"); await run(set(`select[data-key="placeType"]`, wt)); await sleep(50);
  await at(0, 0); await at(1000, 600);
  ok((await ids("wall")).length === 4, "07 §3: four walls");
  await tool("room"); await at(300, 300);
  const r1 = (await ids("room"))[0];
  await type(`[data-block="instance"] input[data-key="name"]`, "Living");
  const area = async (id) => Math.round((await val(id, "area")) / 100) / 100;
  ok((await area(r1)) === 56.37 && (await val(r1, "number")) === "1", "07 §4: one room, 56.37 m²", await area(r1));
  await tool("separation"); await at(600, 0); await at(600, 600);
  ok((await area(r1)) === 33.96, "07 §4: the line splits it: 33.96 m²", await area(r1));
  await tool("room"); await at(800, 300);
  const r2 = (await ids("room")).find(x => x !== r1);
  await type(`[data-block="instance"] input[data-key="name"]`, "Kitchen");
  ok((await area(r2)) === 22.42 && (await val(r2, "number")) === "2", "07 §4: the kitchen, number 2, 22.42 m²", await area(r2));
  const sep = (await ids("separation"))[0];
  await tool("select"); await run(`bimTest.select(["${sep}"])`); await sleep(50);
  await tool("move"); await typed([600, 300], 50, [400, 300]);
  ok((await area(r1)) === 31.07 && (await area(r2)) === 25.3, "07 §5: moved 50 cm: 31.07 and 25.30 m²", (await area(r1)) + " " + (await area(r2)));
  await key("Escape"); await key("Escape"); await key("z", mod);
  ok((await area(r1)) === 33.96 && (await area(r2)) === 22.42, "07 §5: undone");
  await duplicateFromTree("door", "type.door.90x210", "L07-DOOR");
  const timber = await run(`bimTest.project().materials.find(m => m.libKey === "timber").id`);
  await run(set(`#type-editor select[data-key="material"]`, timber)); await sleep(50);
  const dt = await apply("door", "L07-DOOR");
  ok((await run(`bimTest.ev().typeValues("${dt}").material`)) === timber, "07 §6: L07-DOOR is timber");
  await tool("door"); await run(set(`select[data-key="placeType"]`, dt)); await sleep(50);
  await at(300, 600);
  ok((await ids("door")).length === 1, "07 §6: the door in the upper wall");
  r = checkTask07(await download());
  ok(errorsOf(r).length === 0 && r.ok, "07: the tool's IFC passes lesson 07's check", report(r, "en").replace(/\n/g, " | "));
  await shot("07");
}, { port: 8290 });
