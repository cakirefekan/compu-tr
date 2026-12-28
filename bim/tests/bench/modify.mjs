// node --experimental-websocket bim/tests/bench/modify.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// The modify tools (1.8.b-1.8.h) used once each from the tool strip with typed values: trim/extend to a corner and to
// an element, align, offset, mirror, split with and without a gap, linear and radial arrays, scale, pin and unpin,
// copy to the clipboard and paste aligned to a level. Without an address, a php server of its own on port 8292.
import { check, sleep } from "./kit.mjs";

const set = (sel, value) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("change", { bubbles: true })); })()`;
await check("modify", async ({ run, ok, shot, click, at, key, type, st, tool, mode, ids }) => {
  const S = (js) => run(`(() => { const { S, VM, M, project } = bimTest, p = project(); return ${js}; })()`);
  const g = (id) => S(`JSON.parse(JSON.stringify(M.element(p, "${id}").geom))`);
  const view = async (cx, cy, k) => { await run(`(() => { const v = bimTest.plan.view; v.cx = ${cx}; v.cy = ${cy}; v.k = ${k}; bimTest.plan.redraw(); })()`); await sleep(30); };
  const near = (a, b, t = 0.5) => Math.abs(a[0] - b[0]) < t && Math.abs(a[1] - b[1]) < t;
  await run(`window.confirm = () => false;`);
  await click(`[data-view="plan"]`); await sleep(80);
  await view(400, 200, 0.5);
  // two walls that do not meet, a grid
  await tool("wall"); await mode("line"); await at(0, 0); await at(400, 0); await key("Escape");
  await at(500, 100); await at(500, 500); await key("Escape"); await key("Escape");
  const [a, b] = await ids("wall");

  // ---- 1.8.b trim/extend
  await tool("trim"); await mode("corner"); await at(100, 0); await at(500, 300);
  ok(near((await g(a)).b, [500, 0]) && near((await g(b)).a, [500, 0]), "1.8.b: two walls trimmed/extended to a corner", JSON.stringify([await g(a), await g(b)]));
  await tool("wall"); await mode("line"); await at(0, 200); await at(300, 200); await key("Escape"); await key("Escape");
  const c = (await ids("wall"))[2];
  await tool("trim"); await mode("single"); await at(500, 400); await at(100, 200);
  ok(near((await g(c)).b, [500, 200]), "1.8.b: a wall extended to another (one element)");

  // ---- 1.8.c align and offset
  await tool("grid"); await at(-100, 300); await at(700, 300);
  const gr = (await ids("grid"))[0];
  await tool("align"); await at(300, 300); await at(150, 200);
  ok(Math.abs((await g(c)).a[1] - 300) < 0.5, "1.8.c: a wall aligned to a grid (its centre on the grid line)", JSON.stringify(await g(c)));
  await tool("offset");
  await type(`#tool-options input[data-key="opt-dist"]`, "2");
  await at(250, 2);
  ok(Math.abs((await g(a)).a[1] - 200) < 0.5, "1.8.c: a wall offset 2 m to the side clicked", JSON.stringify(await g(a)));
  await run(`(() => { const x = document.querySelector('#tool-options input[data-key="opt-copy"]'); x.click(); })()`);
  const n0 = (await ids("wall")).length;
  await at(250, 190);
  ok((await ids("wall")).length === n0 + 1, "1.8.c: offset with Copy keeps the wall and adds one");

  // ---- 1.8.d mirror about a picked axis
  await tool("select"); await run(`bimTest.select(["${b}"])`); await sleep(50);
  await tool("mirror"); await mode("pick"); await at(0, 300);
  const mb = (await st()).sel[0];
  ok(mb && mb !== b && Math.abs(Math.min((await g(mb)).a[1], (await g(mb)).b[1]) - 100) < 1 && Math.abs(Math.max((await g(mb)).a[1], (await g(mb)).b[1]) - 600) < 1, "1.8.d: a wall mirrored about a grid (a copy)", JSON.stringify(await g(mb)));
  await run(`bimTest.select(["${mb}"])`); await sleep(50);
  await tool("mirror"); await mode("draw"); await at(700, -100); await at(700, 700);
  ok((await S(`p.elements.filter(e => e.category === "wall" && Math.abs(e.geom.a[0] - 900) < 1).length`)) === 1, "1.8.d: mirrored about a drawn axis");

  // ---- 1.8.e split, with and without a gap
  const nb = (await ids("wall")).length;
  await tool("split"); await at(500, 50);
  ok((await ids("wall")).length === nb + 1, "1.8.e: a wall split in two");
  await tool("splitgap"); await type(`#tool-options input[data-key="opt-gap"]`, "0,02"); await at(100, 0);
  const pieces = await S(`p.elements.filter(e => e.category === "wall" && Math.abs(e.geom.a[1]) < 1 && Math.abs(e.geom.b[1]) < 1).map(e => [Math.min(e.geom.a[0], e.geom.b[0]), Math.max(e.geom.a[0], e.geom.b[0])]).sort((x, y) => x[0] - y[0])`);
  ok(pieces.length === 2 && Math.abs(pieces[1][0] - pieces[0][1] - 2) < 0.01, "1.8.e: split with a 2 cm gap", JSON.stringify(pieces));

  // ---- 1.8.f arrays
  await tool("column"); await at(-300, -300);
  const col = (await ids("column"))[0];
  await tool("select"); await run(`bimTest.select(["${col}"])`); await sleep(50);
  await tool("array"); await mode("linear"); await type(`#tool-options input[data-key="opt-count"]`, "5");
  await at(-300, -300); await at(0, -300);
  ok((await ids("column")).length === 5 && JSON.stringify(await S(`p.elements.filter(e => e.category === "column").map(e => e.geom.at[0]).sort((x, y) => x - y)`)) === "[-300,0,300,600,900]", "1.8.f: five columns arrayed at 3 m");
  await run(`bimTest.select(["${col}"])`); await sleep(50);
  await tool("array"); await mode("radial"); await type(`#tool-options input[data-key="opt-count"]`, "6");
  await click(`#tool-options [data-moveto="last"]`);
  await at(-300, -100); await key("Enter"); await sleep(80);
  const ring6 = await S(`p.elements.filter(e => e.category === "column" && Math.abs(Math.hypot(e.geom.at[0] + 300, e.geom.at[1] + 100) - 200) < 0.01).map(e => e.geom.at.map(x => Math.round(x)).join(","))`);
  ok((await ids("column")).length === 10 && new Set(ring6).size === 6, "1.8.f: a radial array of six round a centre (360° over the last)", JSON.stringify(ring6));
  // review P1: the angle typed after the centre (to the second); 360° to the second would stack the copies: refused
  await run(`bimTest.select(["${col}"])`); await sleep(50);
  await tool("array"); await mode("radial"); await type(`#tool-options input[data-key="opt-count"]`, "3");
  await click(`#tool-options [data-moveto="second"]`);
  await at(-300, -100); await key("Enter"); await sleep(80);
  ok((await ids("column")).length === 10, "1.8.f: 360° to the second is refused, no copy stacked on the original");
  await at(-300, -100); for (const k of ["9", "0"]) await key(k); await key("Enter"); await sleep(80);
  ok((await ids("column")).length === 12, "1.8.f: a typed 90° after the centre makes two more copies");
  await click("#undo"); await sleep(60);

  // ---- 1.8.g scale
  await run(`bimTest.select(["${c}"])`); await sleep(50);
  const c0 = await g(c);
  await tool("scale"); await type(`#tool-options input[data-key="opt-factor"]`, "2"); await at(0, 300);
  const c1 = await g(c);
  ok(Math.abs(Math.hypot(c1.b[0] - c1.a[0], c1.b[1] - c1.a[1]) - 2 * Math.hypot(c0.b[0] - c0.a[0], c0.b[1] - c0.a[1])) < 0.5, "1.8.g: a wall scaled by 2", JSON.stringify([c0, c1]));

  // ---- 1.8.h pin, unpin; copy and paste aligned
  await tool("select"); await run(`bimTest.select(["${c}"])`); await sleep(50);
  await tool("pin");
  ok((await S(`M.element(p, "${c}").pinned`)) === true, "1.8.h: a wall pinned");
  await run(`bimTest.select(["${c}"])`); await sleep(50);
  await key("Delete");
  ok(!!(await S(`M.element(p, "${c}")`)), "1.8.h: a pinned wall is not deleted while the question is declined");
  await tool("move"); await at(0, 300); await at(0, 400);
  ok(Math.abs((await g(c)).a[1] - 300) < 0.5 && /abitlen|pinned/i.test(await run(`document.querySelector("#status").textContent`)), "1.8.h: a pinned wall does not move", await run(`document.querySelector("#status").textContent`));
  await key("Escape"); await key("Escape");
  await run(`bimTest.select(["${c}"])`); await sleep(50);
  await click(`#props [data-act="pin"]`); await sleep(50);
  ok(!(await S(`M.element(p, "${c}").pinned`)), "1.8.h: unpinned from the properties");
  const L1 = await S(`M.levels(p)[1].id`);
  await run(`bimTest.select(["${a}", "${b}"])`); await sleep(50);
  await tool("clip");
  ok((await S(`S.clip && S.clip.elements.length`)) === 2, "1.8.h: two walls copied to the clipboard");
  await tool("paste"); await mode("levels");
  await run(`(() => { const x = document.querySelector('#tool-options input[data-paste-level="${L1}"]'); x.click(); })()`);
  await click(`#tool-options [data-act="paste"]`); await sleep(100);
  ok((await S(`p.elements.filter(e => e.category === "wall" && e.values.baseConstraint === "${L1}").length`)) === 2, "1.8.h: pasted aligned to the level above (same plan position)");
  await shot("end");
}, { port: 8292 });
