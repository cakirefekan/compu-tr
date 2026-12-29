// node --experimental-websocket bim/tests/bench/close.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// What the P1 reviews and the lessons' tool gaps asked for, through the interface (bim/lessons/README.md, "Tool gaps"):
// the automatic ceiling ignores a room separation line; Backspace while drawing keeps the selection; Tab is the
// page's own when the pointer is not over the plan; several walls attached to a roof at once, the hosts named by
// family, type and level; the walls of the level below picked in the upper plan (From walls); a wall opening's place
// typed in the Shape block; Rotate by a typed angle; a column following its grid (Moves with grids); a material
// duplicated and renamed in the project tree; a door family's material made an instance parameter; two rooms in one
// region warned; and the check page offering every lesson.
import { LESSONS } from "../../public/app/check/lessons.js";
import { check, sleep } from "./kit.mjs";
import { names } from "../brand-words.mjs";

await check("close", async ({ run, send, ok, shot, click, at, key, type, st, tool, mode, ids, val, base }) => {
  const el = (id) => run(`JSON.parse(JSON.stringify(bimTest.project().elements.find(e => e.id === ${JSON.stringify(id)})))`);
  const scr = (x, y) => run(`bimTest.plan.toScreen([${x}, ${y}])`);
  const move = async (x, y) => { const q = await scr(x, y); await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: q.x, y: q.y }); await sleep(40); };
  const press = async (k, code, vk, modifiers = 0, text) => {
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers, ...(text ? { text } : {}) });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers }); await sleep(80);
  };
  const typeKeys = async (s) => { for (const c of s) await press(c, /\d/.test(c) ? "Digit" + c : "Minus", c.charCodeAt(0), 0, c); };
  const view = async (cx, cy, k) => { await run(`(() => { const v = bimTest.plan.view; v.cx = ${cx}; v.cy = ${cy}; v.k = ${k}; bimTest.plan.redraw(); })()`); await sleep(30); };
  const choose = async (sel, value) => run(`(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("change", { bubbles: true })); return s.value; })()`);
  const issues = () => run(`[...document.querySelectorAll("#props .issue")].map(x => x.textContent).join(" | ")`);
  const levels = await run(`bimTest.M.levels(bimTest.project()).map(l => l.id)`);

  await click(`[data-view="plan"]`); await sleep(100);
  await view(400, 300, 0.45);
  // ---- a box of four walls, 0..800 x 0..600, and a separation line at x = 400
  await tool("wall"); await mode("rect"); await at(0, 0); await at(800, 600);
  const walls = await ids("wall");
  ok(walls.length === 4, "four walls");
  await tool("separation"); await at(400, 0); await at(400, 600);
  // ---- the automatic ceiling ignores it
  await tool("ceiling"); await mode("auto"); await at(200, 300);
  const ceil = (await ids("ceiling"))[0], cl = ceil && (await el(ceil)).geom.loop, xs = cl ? cl.map(q => q[0]) : [0];
  ok(!!ceil && Math.max(...xs) - Math.min(...xs) > 700, "the automatic ceiling fills the room across the separation line", JSON.stringify(cl));
  // ---- two rooms in the region the line splits, then the line deleted: both warn
  await tool("room"); await at(200, 300); await at(600, 300);
  const rooms = await ids("room");
  ok(rooms.length === 2, "two rooms");
  const sep = (await ids("separation"))[0];
  await run(`bimTest.select(["${sep}"])`); await sleep(50); await click(`#props [data-act="delete"]`); await sleep(100);
  await run(`bimTest.select(["${rooms[0]}"])`); await sleep(80);
  ok(/same enclosed region|aynı kapalı alanda|başka bir mahal/.test(await issues()), "a room sharing its region with another warns", await issues());
  await press("z", "KeyZ", 90, process.platform === "darwin" ? 4 : 2); await sleep(80);

  // ---- Backspace while drawing does not delete the selected wall
  await run(`bimTest.select(["${walls[0]}"])`); await sleep(50);
  await tool("wall"); await mode("line"); await at(100, 900);
  await press("Backspace", "Backspace", 8);
  ok((await ids("wall")).length === 4, "Backspace while drawing keeps the selected wall");
  await press("Escape", "Escape", 27); await press("Escape", "Escape", 27);

  // ---- Tab: the chain over the plan, the page's own off the plan
  await tool("select");
  await move(400, 0);
  await press("Tab", "Tab", 9);
  ok(((await run(`bimTest.tools.state().chain`)) || []).length === 4, "Tab over a wall highlights its chain");
  await press("Tab", "Tab", 9);
  const ub = await run(`(() => { const r = document.querySelector("#props").getBoundingClientRect(); return { x: r.left + 20, y: r.top + 20 }; })()`);
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: ub.x, y: ub.y }); await sleep(60);
  await run(`(() => { const b = document.querySelector("[data-tool='select']"); b.focus(); })()`);
  const before = await run(`document.activeElement.dataset.tool || ""`);
  await press("Tab", "Tab", 9);
  ok(!(await run(`bimTest.tools.state().chain`)), "Tab off the plan does not toggle a chain");
  ok((await run(`document.activeElement.dataset.tool || document.activeElement.tagName`)) !== before, "and focus moves on as usual");

  // ---- a roof from the walls; the two short walls attached to it at once
  await tool("roof"); await mode("walls"); await move(400, 0); await at(400, 0);
  const roof = (await ids("roof"))[0];
  ok(!!roof, "a roof from the walls");
  const short = [];
  for (const w of walls) { const g = (await el(w)).geom; if (Math.abs(g.a[0] - g.b[0]) < 1) short.push(w); }
  await tool("select");
  await run(`bimTest.select(${JSON.stringify(short)})`); await sleep(80);
  const optText = await run(`[...document.querySelectorAll('#props [data-key="attach-top"] option')].map(o => o.textContent).join(" | ")`);
  ok(/Çatı: .*: .*\(/.test(optText), "the attachment list names a host by category, family, type and level", optText);
  await choose(`#props [data-key="attach-top"]`, roof); await sleep(120);
  const att = [];
  for (const w of short) att.push((await el(w)).geom.attachTop);
  ok(att.length === 2 && att.every(x => x === roof), "two selected walls attached to the roof at once");

  // ---- the plan of Level 1: the walls below show faintly; a floor picked from them
  await click(`[data-level="${levels[1]}"]`); await sleep(100);
  await tool("floor"); await mode("walls"); await move(400, 0);
  ok((await run(`document.querySelectorAll("#plan-svg [data-underlay]").length`)) === 4, "From walls in the upper plan shows the four walls below");
  await at(400, 0);
  const fl = (await ids("floor"))[0];
  ok(!!fl && (await val(fl, "level")) === levels[1], "a floor on Level 1 picked from the walls of Level 0");
  await click(`[data-level="${levels[0]}"]`); await sleep(100);

  // ---- a wall opening; its place typed in the Shape block
  await tool("opening"); await move(200, 0); await at(200, 0);
  const op = (await ids("opening"))[0];
  await type(`#props [data-block="shape"] input[data-key="t"]`, "2,5");
  ok((await el(op)).geom.t === 250, "the opening's place along its wall typed: 2,5 m", JSON.stringify((await el(op)).geom));

  // ---- grids crossing at (1200, 0), a column on the crossing; the grid moved: the column follows
  await view(1200, 200, 0.45);
  await tool("grid"); await at(1200, -200); await at(1200, 500); await at(1000, 0); await at(1400, 0);
  await tool("column"); await at(1200, 0);
  const col = (await ids("column"))[0];
  ok(JSON.stringify((await el(col)).geom.at) === "[1200,0]", "a column on the grid crossing", JSON.stringify((await el(col)).geom.at));
  ok((await val(col, "movesWithGrids")) === true, "Moves with grids is on by default");
  const g1 = (await ids("grid"))[0];
  await run(`bimTest.select(["${g1}"])`); await sleep(50);
  await tool("move"); await at(1200, 300); await at(1300, 300);
  ok(JSON.stringify((await el(col)).geom.at) === "[1300,0]", "the column follows the moved grid", JSON.stringify((await el(col)).geom.at));

  // ---- Rotate by a typed angle
  await run(`bimTest.select(["${col}"])`); await sleep(50);
  await tool("rotate"); await at(1300, 0);
  await typeKeys("45"); await press("Enter", "Enter", 13, 0, "\r");
  ok((await val(col, "rotation")) === 45, "Rotate: 45 typed after the centre turns the column 45°", String(await val(col, "rotation")));
  await tool("select");

  // ---- materials: duplicate, then rename
  const nm = await run(`bimTest.project().materials.length`);
  await run(`document.querySelector('.mats li:first-child').scrollIntoView({ block: "center" })`); await sleep(60);
  await click(`.mats li:first-child [data-act="material-duplicate"]`); await sleep(80);
  await run(`(() => { const i = document.querySelector('[data-key="material-name"]'); i.value = "L07-ALCI"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await run(`document.querySelector('[data-act="material-ok"]').scrollIntoView({ block: "center" })`); await click(`[data-act="material-ok"]`); await sleep(100);
  const mats = await run(`bimTest.project().materials.map(m => m.name)`);
  ok(mats.length === nm + 1 && mats.includes("L07-ALCI"), "a material duplicated under a new name", mats.join(", "));
  await run(`document.querySelector('.mats li:last-child').scrollIntoView({ block: "center" })`); await sleep(60);
  await click(`.mats li:last-child [data-act="material-rename"]`); await sleep(80);
  await run(`(() => { const i = document.querySelector('[data-key="material-name"]'); i.value = "L07-GYPSUM"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await run(`document.querySelector('[data-act="material-ok"]').scrollIntoView({ block: "center" })`); await click(`[data-act="material-ok"]`); await sleep(100);
  ok((await run(`bimTest.project().materials.map(m => m.name)`)).includes("L07-GYPSUM"), "and renamed");

  // ---- a door family's material made an instance parameter in the type editor
  await run(`document.querySelector('[data-cat="door"]').scrollIntoView({ block: "center" })`); await click(`[data-cat="door"] .cat-row`); await sleep(80);
  await run(`document.querySelector('[data-cat="door"] [data-act="tree-edit-type"]').scrollIntoView({ block: "center" })`); await click(`[data-cat="door"] [data-act="tree-edit-type"]`); await sleep(120);
  await click(`[data-tab="family"]`); await sleep(80);
  await choose(`select[data-scope="material"]`, "instance"); await sleep(80);
  await click(`[data-act="apply"]`); await sleep(150);
  ok((await run(`bimTest.project().families.find(f => f.category === "door").params.find(d => d.key === "material").scope`)) === "instance", "a door family's material made an instance parameter");
  await shot("1");

  // ---- the check page: every lesson, chosen by ?lesson=
  await send("Page.navigate", { url: base + "/app/check/?lesson=06&lang=en" });
  await sleep(400);
  ok(await run(`document.documentElement.dataset.ready === "1"`), "the check page starts");
  const opts = await run(`[...document.querySelectorAll("#lesson option")].map(o => o.textContent)`);
  ok(opts.length === LESSONS.length && LESSONS.every(l => opts.some(o => o.includes(l.n))) && /06/.test(await run(`document.querySelector("#lesson").selectedOptions[0].textContent`)), "it offers every lesson with a check (" + LESSONS.length + ") and starts on ?lesson=06", opts.join(" | "));
  const r = await run(`checkText("ISO-10303-21;\\nHEADER;\\nFILE_SCHEMA(('IFC4'));\\nENDSEC;\\nDATA;\\nENDSEC;\\nEND-ISO-10303-21;").ok`);
  ok(r === false, "an empty IFC file does not pass");
  ok(!names(await run("document.documentElement.outerHTML")), "the check page names no other program");
  await send("Page.navigate", { url: base + "/?lang=tr" });
  await sleep(500);
}, { port: 8313 });
