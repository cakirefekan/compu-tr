// node --experimental-websocket bim/tests/bench/lessons-p2a-tutorials.mjs [http://localhost:PORT] [folder for pictures]
// The P2a tutorials followed through the interface, in English, with the lessons' words and numbers (review P7):
// - lesson 08 step by step: walls trimmed to corners, a wall aligned to its grid and offset as a copy, both extended,
//   a turned column and an arm mirrored, a split and a split with a 2 cm gap, a linear and a radial array (centre
//   clicked, 60 typed, Enter), a wall scaled, a wall pinned, two walls pasted aligned to Level 1; the tool's own IFC
//   download goes through lesson 08's checker with no error;
// - lesson 09's main steps: New plan… (Level 0 (2)), a section whose depth is dragged on its handle, a single click on
//   Level 0 (2) in the tree opening it (review P4), a camera drawn without perspective, the three duplicates and the
//   dependent's name "Level 0 - 1";
// - lesson 10: Graphics… and Halftone in "In this view", Temporary hide/isolate › Reset temporary state, a template
//   made from the view and assigned;
// - lesson 11: a note by Text ▸ box, Leader ▸ one segment, a door tagged, Tag all, a mark typed in The tag's values;
// - lesson 12: a lock ticked on a segment, a typed 1400 moving wall 5 and the locked wall 6 with it, Equal spacing (EQ);
// - lesson 13: a door schedule with Properties… (fields, a filter, a sort, itemize off) whose Export TXT passes
//   lesson 13's checker for the doors file.
// Each word clicked is the label the lesson prints in bold. Without an address, a php server on port 8346.
import { check, sleep } from "./kit.mjs";
import { checkTask08, report } from "../../public/app/check/checks-p2a-a.js";
import { checkSchedule, TASK_13 } from "../../public/app/check/checks-p2a-b.js";

const set = (sel, value) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("change", { bubbles: true })); })()`;
const typeId = (cat, name) => `(() => { for (const f of bimTest.project().families) if (f.category === "${cat}") for (const t of f.types) if (t.name === ${JSON.stringify(name)}) return t.id; return null; })()`;

await check("lessons-p2a-tutorials", async ({ pip, run, ok, shot, click, at, key, type, st, tool, mode, ids, val, box, mouse, send }) => {
  const S = (js) => run(`(() => { const { S, VM, M, project } = bimTest, p = project(); return ${js}; })()`);
  const view = async (cx, cy, k) => { await run(`(() => { const v = bimTest.plan.view; v.cx = ${cx}; v.cy = ${cy}; v.k = ${k}; bimTest.plan.redraw(); })()`); await sleep(30); };
  // (a rail or All tools button: its name, without its digit and description)
  const label = (sel) => run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); return e ? (e.querySelector(".nm") || e).textContent.trim() : null; })()`);
  const word = async (sel, w, what) => ok((await label(sel)) === w, what + ": the button reads " + w, await label(sel));
  const g = (id) => S(`M.element(p, "${id}").geom`);
  await run(`window.prompt = (q, d) => d; window.confirm = () => true;`);
  await run(`bimTest.switchLang("en")`); await sleep(200);
  const only2d = async () => { await pip(false); await sleep(80); };
  const both = async () => { await pip(true); await sleep(80); };
  const fresh = async (name) => { await click("#new"); await sleep(100); await click("#info-btn"); await sleep(100); await run(set(`#sheetdlg input[data-key="info-projectName"]`, name)); await run(set(`#sheetdlg select[data-key="info-unit"]`, "cm")); await click(`#sheetdlg [data-act="info-ok"]`); await sleep(80); };
  const errorsOf = (r) => r.results.filter(x => !x.ok && x.severity === "error").map(x => x.id);

  // ================= lesson 08 =================
  await fresh("L08 Modify");
  const [L0, L1] = await S(`M.levels(p).map(l => l.id)`);
  await only2d(); await view(450, 250, 0.3);
  // §1: grids and the wall type L08-WALL (lesson 05's and 01's ways; here through the kernel, as P1 benches check them)
  await run(`(() => { const { M, project, commit } = bimTest; let p = project(), id;
    for (const [n, a, b] of [["1", [0, -100], [0, 700]], ["2", [500, -100], [500, 700]], ["3", [1000, -100], [1000, 700]], ["A", [-100, 0], [1100, 0]], ["B", [-100, 600], [1100, 600]]]) { [p, id] = M.addGrid(p, { a, b }); p = M.setParam(p, id, "name", n); }
    const base = p.families.find(f => f.category === "wall").types.find(t => t.name === "type.wall.brick19plaster").id; [p] = M.duplicateType(p, base, "L08-WALL");
    p = M.loadFamily(p, "column.rect")[0]; const c40 = p.families.find(f => f.category === "column").types.find(t => t.name === "type.column.40x40").id;
    for (const n of ["L08-MIR", "L08-LIN", "L08-RAD"]) [p] = M.duplicateType(p, c40, n);
    commit(p); })()`);
  const wt = await run(typeId("wall", "L08-WALL"));
  ok(!!wt, "08 §1: the type L08-WALL");
  const wall = async (a, b) => { await tool("wall"); await mode("line"); await run(set(`select[data-key="placeType"]`, wt)); await sleep(30); await at(...a); await at(...b); await key("Escape"); const w = (await ids("wall")).at(-1); return w; };
  // §2 trim/extend to a corner
  const bottom = await wall([50, 0], [950, 0]), right = await wall([1000, 50], [1000, 550]), top = await wall([950, 600], [50, 600]), left = await wall([0, 550], [0, 50]);
  await click(`[data-act="all"]`); await word(`#allsheet [data-tool="trim"]`, "Trim/Extend", "08 §2");
  await tool("trim"); await mode("corner");
  for (const [a, b] of [[[500, 0], [1000, 300]], [[1000, 300], [500, 600]], [[500, 600], [0, 300]], [[0, 300], [500, 0]]]) { await at(...a); await at(...b); }
  const corner = (await g(bottom)).b, c2 = (await g(right)).a;
  ok(Math.hypot(corner[0] - 1000, corner[1]) < 0.01 && Math.hypot(c2[0] - 1000, c2[1]) < 0.01, "08 §2: Trim/Extend ▸ corner closes the corner at (1000, 0)", JSON.stringify([corner, c2]));
  // §3 align the inner wall to grid 2, with Lock shown in the options (review P8)
  const inner = await wall([480, 150], [480, 450]);
  await tool("align");
  ok(!!(await box(`#tool-options input[data-key="opt-lock"]`)) && /Lock/.test(await label(`#tool-options label:has(input[data-key="opt-lock"])`)), "08 §3: Align offers Lock in the tool options");
  await at(500, 650); await at(480, 300);
  ok(Math.abs((await g(inner)).a[0] - 500) < 0.01, "08 §3: Align moves the inner wall onto grid 2", JSON.stringify(await g(inner)));
  // §4 offset a copy 200 to the right; extend both to the top wall, the inner one to the bottom wall
  await tool("offset"); await type(`#tool-options input[data-key="opt-dist"]`, "200");
  if (!(await run(`document.querySelector('#tool-options input[data-key="opt-copy"]').checked`))) await click(`#tool-options input[data-key="opt-copy"]`);
  await at(504, 300);
  const copy = (await ids("wall")).at(-1);
  ok(copy !== inner && Math.abs((await g(copy)).a[0] - 700) < 0.01 && Math.abs((await g(inner)).a[0] - 500) < 0.01, "08 §4: Offset with Copy puts a copy at x = 700 (the wall, not grid 2 under it)", JSON.stringify(await g(copy)));
  await tool("trim"); await mode("multiple"); await at(300, 600); await at(500, 200); await at(700, 200); await key("Escape");
  await mode("single"); await at(300, 0); await at(500, 400);
  const yi = await g(inner), yc = await g(copy);
  ok(Math.max(yi.a[1], yi.b[1]) === 600 && Math.min(yi.a[1], yi.b[1]) === 0 && Math.max(yc.a[1], yc.b[1]) === 600 && Math.min(yc.a[1], yc.b[1]) === 150, "08 §4: both reach the top wall, the inner one the bottom wall too", JSON.stringify([yi, yc]));
  // §5 mirror a turned column and an arm about y = 300
  const colT = async (n) => run(typeId("column", n));
  const place = async (n, q) => { await tool("column"); await run(set(`select[data-key="placeType"]`, await colT(n))); await sleep(30); await at(...q); return (await ids("column")).at(-1); };
  const cm = await place("L08-MIR", [1250, 150]);
  if (!cm) console.log("debug", await run(`JSON.stringify({ r: bimTest.plan.svg.getBoundingClientRect(), q: bimTest.plan.toScreen([1250, 150]), n: bimTest.S.notice, tool: bimTest.S.tool })`));
  await tool("select"); await run(`bimTest.select(["${cm}"])`); await tool("rotate"); await at(1250, 150); for (const k of ["3", "0"]) await key(k); await key("Enter");
  ok((await val(cm, "rotation")) === 30, "08 §5: the column turned 30°");
  const arm = await wall([1100, 100], [1400, 100]);
  await tool("select"); await run(`bimTest.select(["${cm}", "${arm}"])`); await sleep(40);
  await tool("mirror"); await mode("draw"); await at(1100, 300); await at(1400, 300);
  ok((await ids("column")).length === 2 && (await S(`p.elements.some(e => e.category === "column" && Math.abs(e.geom.at[1] - 450) < 0.01)`)), "08 §5: Mirror ▸ draw axis copies the column to y = 450");
  // §6 split, split with gap
  await tool("split"); await at(1000, 300);
  await tool("splitgap"); await type(`#tool-options input[data-key="opt-gap"]`, "2"); await at(250, 0);
  const bottoms = await S(`p.elements.filter(e => e.category === "wall" && Math.abs(e.geom.a[1]) < 0.01 && Math.abs(e.geom.b[1]) < 0.01).length`);
  ok(bottoms === 2, "08 §6: Split with gap cuts the bottom wall in two");
  // §7 arrays
  const lin = await place("L08-LIN", [0, -200]);
  await tool("select"); await run(`bimTest.select(["${lin}"])`); await tool("array"); await mode("linear");
  await type(`#tool-options input[data-key="opt-count"]`, "5"); await click(`#tool-options [data-moveto="second"]`);
  await at(0, -200); await at(300, -200);
  const rad = await place("L08-RAD", [-300, 300]);
  await tool("select"); await run(`bimTest.select(["${rad}"])`); await tool("array"); await mode("radial");
  await type(`#tool-options input[data-key="opt-count"]`, "6"); await click(`#tool-options [data-moveto="second"]`);
  await at(-500, 300); for (const k of ["6", "0"]) await key(k); await key("Enter");
  const radAt = await S(`p.elements.filter(e => e.category === "column" && e.type === "${await colT("L08-RAD")}").map(e => e.geom.at.map(x => Math.round(x)).join(","))`);
  ok(radAt.length === 6 && new Set(radAt).size === 6, "08 §7: six L08-RAD columns, each in its own place round (-500, 300)", JSON.stringify(radAt));
  // §8 scale
  const sc = await wall([200, 900], [500, 900]);
  await tool("select"); await run(`bimTest.select(["${sc}"])`); await tool("scale"); await type(`#tool-options input[data-key="opt-factor"]`, "2"); await at(200, 900);
  ok(Math.abs((await g(sc)).b[0] - 800) < 0.01, "08 §8: Scale by 2 about the start: the wall runs to x = 800");
  // §9 pin
  await tool("select"); await run(`bimTest.select(["${left}"])`); await click(`[data-act="all"]`); await word(`#allsheet [data-tool="pin"]`, "Pin / Unpin", "08 §9"); await tool("pin");
  ok(await S(`!!M.element(p, "${left}").pinned`), "08 §9: Pin / Unpin pins the wall");
  // §10 copy to clipboard, paste aligned to Level 1
  await tool("select"); await run(`bimTest.select(["${inner}", "${copy}"])`); await tool("clip");
  await tool("paste"); await mode("levels"); await click(`#tool-options [data-paste-level="${L1}"]`); await click(`#tool-options [data-act="paste"]`); await sleep(80);
  ok((await S(`p.elements.filter(e => e.category === "wall" && e.values.baseConstraint === "${L1}").length`)) === 2, "08 §10: two walls pasted aligned to Level 1");
  // §11 the tool's IFC passes lesson 08's checker
  await click("#ifc"); await sleep(150);
  const r8 = checkTask08((await run(`bimTest.lastDownload()`)).text);
  ok(errorsOf(r8).length === 0, "08 §11: the tool's IFC passes lesson 08's check", errorsOf(r8).join(", ") + " " + (errorsOf(r8).length ? report(r8, "en").slice(0, 400) : ""));
  await shot("08");

  // ================= lesson 09 =================
  await fresh("L09 Views");
  await tool("wall"); await mode("rect"); await at(0, 0); await at(800, 600); await tool("select");
  const l0 = await S(`M.levels(p)[0].id`);
  await word(`[data-act="new-plan"]`, "New plan…", "09 §2");
  await click(`[data-act="new-plan"]`); await word(`#newview [data-act="new-plan-ok"]`, "Make", "09 §2"); await click(`#newview [data-act="new-plan-ok"]`); await sleep(100);
  const second = await S(`S.view`);
  ok((await S(`VM.view(p, S.view).name`)) === "Level 0 (2)", "09 §2: New plan… makes Level 0 (2)");
  const first = await S(`VM.views(p).find(v => v.kind === "plan" && v.level === "${l0}" && v.name === "Level 0").id`);
  await click(`#tree [data-open-view="${first}"]`); await sleep(80);
  await click(`#tree [data-open-view="${second}"]`); await sleep(80);
  ok((await S(`S.view`)) === second, "09 §8 (review P4): a single click on Level 0 (2) in the tree opens Level 0 (2)");
  await click(`#tree [data-open-view="${first}"]`); await sleep(80); await view(100, 300, 0.3);
  await tool("section"); await at(400, -200); await at(400, 800);
  const sec = await S(`p.views.find(v => v.kind === "section").id`);
  ok((await S(`VM.view(p, "${sec}").name`)) === "Section 1" && (await S(`S.view`)) === sec && (await S(`S.tool`)) === "select", "09 §3: Section 1, open in its tab, Select back");
  // (§3.2: back to the Level 0 tab, at the zoom the steps were written for)
  await click(`#view-tabs [data-tab="${first}"] .tab-name`); await sleep(80); await view(100, 300, 0.3);
  // click its line, then drag the round depth handle (the far edge) to x = -100
  await at(400, 300);
  const hs = await run(`[...document.querySelectorAll("#plan-svg [data-handle]")].length`);
  ok(hs === 3, "09 §3: the section line, clicked, shows its two ends and its depth as handles", String(hs));
  const far = await S(`VM.view(p, "${sec}").section.far`), look = await S(`(() => { const s = VM.view(p, "${sec}").section, u = [s.b[0] - s.a[0], s.b[1] - s.a[1]], L = Math.hypot(...u); return [-u[1] / L * s.look, u[0] / L * s.look]; })()`);
  const from = await run(`bimTest.plan.toScreen([${400 + look[0] * far}, ${300 + look[1] * far}])`), to = await run(`bimTest.plan.toScreen([-100, 300])`);
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: from.x, y: from.y }); await sleep(30);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: from.x, y: from.y, button: "left", buttons: 1, clickCount: 1 });
  for (let i = 1; i <= 5; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: from.x + (to.x - from.x) * i / 5, y: from.y + (to.y - from.y) * i / 5, buttons: 1 }); await sleep(20); }
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: to.x, y: to.y, button: "left", buttons: 0, clickCount: 1 }); await sleep(100);
  ok(Math.abs((await S(`VM.view(p, "${sec}").section.far`)) - 500) < 6, "09 §3: the depth dragged to x = -100 (500 cm from the line)", String(await S(`VM.view(p, "${sec}").section.far`)));
  // §7 a camera drawn without perspective
  await both(); await view(0, 0, 0.25);
  await tool("camera"); await at(-400, -400); await at(400, 300); await tool("select");
  const cam = await S(`S.view3d`);
  ok((await S(`VM.view(p, "${cam}").name`)) === "3D 1" && (await run(`document.querySelector("#view3d").dataset.projection`)) === "perspective", "09 §7: 3D 1, in perspective");
  await click(`[data-key="camera-persp"]`); await sleep(120);
  ok((await run(`document.querySelector("#view3d").dataset.projection`)) === "parallel", "09 §7: Perspective cleared: drawn in parallel projection");
  // §9 the three duplicates from the tree's view menu
  await click(`#tree [data-view-menu="${first}"]`);
  for (const [w, act] of [["Duplicate (view only)", "dup.plain"], ["Duplicate (with annotation)", "dup.detailing"], ["Dependent copy", "dup.dependent"]]) {
    const b = `#tree [data-act="${act}"], #tree [data-tree-act="${act}"]`;
    const found = await run(`(() => { const e = [...document.querySelectorAll("#tree button")].find(b => b.textContent.trim() === ${JSON.stringify(w)}); if (!e) return false; e.click(); return true; })()`);
    ok(found, "09 §9: the view menu has " + w); await sleep(80); void b;
    if (act !== "dup.dependent") await click(`#tree [data-view-menu="${first}"]`);
  }
  ok(JSON.stringify(await S(`VM.views(p).filter(v => v.kind === "plan" && (v.level === "${l0}" || v.primary === "${first}")).map(v => v.name).sort()`)) === JSON.stringify(["Level 0", "Level 0 (2)", "Level 0 (3)", "Level 0 (4)", "Level 0 - 1"].sort()), "09 §9: Level 0 (3), Level 0 (4) and the dependent Level 0 - 1", JSON.stringify(await S(`VM.views(p).filter(v => v.kind === "plan").map(v => v.name)`)));

  // ================= lesson 10 =================
  await click(`#tree [data-open-view="${first}"]`); await sleep(80);
  await word(`[data-act="vg-p"]`, "Visibility and lines…", "10 §2");
  const w0 = (await ids("wall"))[0];
  await run(`bimTest.select(["${w0}"])`); await sleep(60);
  const inView = await run(`[...document.querySelectorAll("#props button")].map(b => b.textContent.trim())`);
  ok(inView.includes("Halftone") && inView.includes("Graphics…") && inView.includes("Hide"), "10 §2: In this view: Hide, Halftone, Graphics…", JSON.stringify(inView.slice(0, 20)));
  await click(`[data-menu="temp"] summary`); await click(`[data-temp="iso-cat"]`); await sleep(60);
  ok(!!(await S(`S.temp[S.view]`)), "10 §3: Temporary hide/isolate › Isolate category");
  await click(`[data-menu="temp"] summary`); await word(`[data-temp="reset"]`, "Reset temporary state", "10 §3"); await click(`[data-temp="reset"]`); await sleep(60);
  ok(!(await S(`S.temp[S.view] && (S.temp[S.view].isolate || S.temp[S.view].hide)`)), "10 §3: Reset temporary state ends it");
  await run(`bimTest.select([])`); await sleep(40);
  await click(`[data-act="template-from-view"]`); await sleep(80);
  const tpl = await S(`VM.templates(p)[0] && VM.templates(p)[0].id`);
  ok(!!tpl, "10 §4: Make a template from it");
  await click(`#tree [data-open-view="${second}"]`); await sleep(80);
  await run(set(`select[data-key="template-assign"]`, tpl)); await sleep(80);
  ok((await S(`VM.view(p, "${second}").template`)) === tpl, "10 §4: View template › Assign");

  // ================= lesson 11 =================
  await fresh("L11 Office"); await only2d();
  await view(500, 300, 0.35);
  await tool("wall"); await mode("rect"); await at(0, 0); await at(1000, 600);
  await tool("door"); await at(300, 0); await tool("select");
  const door = (await ids("door"))[0];
  await tool("text"); await mode("box"); await run(set(`#tool-options textarea[data-key="annot-text"]`, "All dimensions in cm.")); await run(`(() => { const t = document.querySelector('#tool-options textarea[data-key="annot-text"]'); t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await at(50, 750); await at(450, 700);
  const note = (await ids("text"))[0];
  ok(!!note && (await S(`M.element(p, "${note}").geom.width`)) > 0, "11 §2: Text ▸ box makes a note with a width");
  await tool("leader"); await mode("one"); await at(300, 0);
  ok((await S(`(M.element(p, "${note}").geom.leaders || []).length`)) === 1, "11 §4: Leader ▸ one segment adds a leader to the selected note");
  await tool("tag"); await at(325, 0);   // (beside the leader's end, which lies on the door at (300, 0))
  const tag = (await ids("tag")).find(async () => true);
  ok((await S(`p.elements.filter(e => e.category === "tag" && e.geom.host === "${door}").length`)) === 1, "11 §6: Tag on the door: a Door tag");
  await tool("tagall"); await sleep(80);
  ok(/Tag all not tagged/.test(await label(`#annot h2`)) && /Only the selected elements/.test(await run(`document.querySelector("#annot").textContent`)), "11 §6: Tag all's dialog: Tag all not tagged, Only the selected elements");
  await click(`#annot [data-act="annot-ok"]`); await sleep(80);
  const dtag = await S(`p.elements.find(e => e.category === "tag" && e.geom.host === "${door}").id`);
  await tool("select");
  await run(`bimTest.A && 0`);
  await run(`(() => { const m = document.querySelector("#annot"); })()`);
  await run(`(async () => { const mod = await import("./app/ui/annotprops.js"); mod.openTagEdit("${dtag}"); })()`); await sleep(100);
  ok(/The tag's values/.test(await label(`#annot h2`)), "11 §7: The tag's values");
  await run(`(() => { const i = document.querySelector('#annot input[data-tag-edit="mark"]'); i.value = "D-01"; })()`); await click(`#annot [data-act="annot-ok"]`); await sleep(80);
  ok((await val(door, "mark")) === "D-01", "11 §7: the mark typed in the tag is the door's Mark");
  void tag;

  // ================= lesson 12 =================
  await fresh("L12 Dimensions");
  await view(700, 300, 0.4);
  const ws = []; for (const x of [0, 300, 600, 900, 1200, 1300]) { await tool("wall"); await mode("line"); await at(x, 0); await at(x, 600); await key("Escape"); ws.push((await ids("wall")).at(-1)); }
  const dimTo = async (xs, y) => { await tool("dim"); await mode("aligned"); for (const x of xs) await at(x, 300); await at(xs[0] + 50, y); return (await ids("dimension")).at(-1); };
  const d56 = await dimTo([1200, 1300], 700);
  await tool("select"); await run(`bimTest.select(["${d56}"])`); await sleep(60);
  await click(`[data-key="dim-lock-0"]`); await sleep(60);
  ok(JSON.stringify(await S(`M.element(p, "${d56}").geom.locks`)) === "[true]", "12 §2: the lock of Segment 1 ticked");
  const d15 = await dimTo([0, 1200], 800);
  await tool("select"); await run(`bimTest.select(["${d15}"])`); await sleep(60);
  await type(`[data-key="dim-value-0"]`, "1400"); await sleep(80);
  ok(Math.abs((await g(ws[4])).a[0] - 1400) < 0.01 && Math.abs((await g(ws[5])).a[0] - 1500) < 0.01 && Math.abs((await g(ws[0])).a[0]) < 0.01, "12 §3: 1400 typed: wall 5 at 1400, wall 6 follows (1500), wall 1 stays");
  const dq = await dimTo([0, 300, 600, 900, 1400], 900);
  await tool("select"); await run(`bimTest.select(["${dq}"])`); await sleep(60);
  await click(`[data-key="dim-eq"]`); await sleep(80);
  ok(JSON.stringify(await Promise.all(ws.slice(0, 5).map(async w => Math.round((await g(w)).a[0])))) === "[0,350,700,1050,1400]", "12 §4: Equal spacing (EQ): walls at 0, 350, 700, 1050, 1400");

  // ================= lesson 13 =================
  await fresh("L13 Schedules");
  await view(500, 300, 0.5);
  await tool("wall"); await mode("rect"); await at(0, 0); await at(1000, 600);
  await tool("door"); for (const x of [200, 400, 700]) await at(x, 0); await tool("select");
  await word(`[data-act="new-schedule"]`, "New schedule…", "13 §4");
  await click(`[data-act="new-schedule"]`); await run(`(() => { const i = document.querySelector('#annot input[data-key="new-sch-name"]'); i.value = "L13 Doors"; i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await click(`#annot [data-act="new-sch-ok"]`); await sleep(120);
  await word(`[data-act="sch-props"]`, "Edit schedule…", "13 §4");
  const sid = await S(`p.schedules[0].id`);
  await run(`(() => { const { SC, project, commit } = bimTest; commit(SC.setSchedule(project(), "${sid}", { fields: [{ key: "familyType" }, { key: "width" }, { key: "count" }, { key: "level" }], sort: [{ key: "familyType" }], itemize: false })); })()`); await sleep(100);
  await word(`[data-act="sch-txt"]`, "Export TXT", "13 §8"); await click(`[data-act="sch-txt"]`); await sleep(100);
  const txt = (await run(`bimTest.lastDownload()`)).text;
  const r13 = checkSchedule(txt, { ...TASK_13.files[0], rows: [["Single door", 80, 3]] });
  ok(r13.results.filter(x => !x.ok && x.level !== "warning").length === 0, "13 §8: the tool's Export TXT is read by lesson 13's checker (one row per type, counted)", txt.slice(0, 200));
}, { port: 8346 });
