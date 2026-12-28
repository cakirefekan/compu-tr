// node --experimental-websocket bim/tests/bench/display.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// P2a view display (2.3.a-2.3.c) through the interface: scale, detail level and style from the view strip; a category
// hidden and an element in halftone; temporary hide/isolate, reset and make permanent; show hidden and unhide; a view
// template made, assigned (rows greyed) and applied; temporary view properties; an underlay; the view range changed and
// a wall under 2 m drawn in projection. Without an address, a php server of its own on port 8291.
import { check, sleep } from "./kit.mjs";

const set = (sel, value) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("change", { bubbles: true })); })()`;
const tick = (sel) => `(() => { const c = document.querySelector(${JSON.stringify(sel)}); c.click(); })()`;
await check("display", async ({ run, ok, shot, click, at, type, st, tool, mode, ids }) => {
  const S = (js) => run(`(() => { const { S, VM, project } = bimTest, p = project(); return ${js}; })()`);
  const view = async (cx, cy, k) => { await run(`(() => { const v = bimTest.plan.view; v.cx = ${cx}; v.cy = ${cy}; v.k = ${k}; bimTest.plan.redraw(); })()`); await sleep(30); };
  const drawn = (id) => run(`!!document.querySelector('#plan-svg [data-id="${id}"]')`);
  await run(`window.prompt = (q, d) => "Plan 1:50"; window.confirm = () => true;`);
  await click(`[data-view="plan"]`); await sleep(80);
  await view(250, 200, 0.6);
  await tool("wall"); await mode("rect"); await at(0, 0); await at(500, 400);
  await tool("wall"); await mode("line"); await at(100, 100); await at(300, 100);
  const walls = await ids("wall"), low = walls[4];
  await tool("door"); await at(250, 0);
  const door = (await ids("door"))[0];
  await tool("select");
  const plan = await S(`S.view`);

  // ---- 2.3.a scale, detail level, style
  await run(set(`#view-strip select[data-key="view-scale"]`, "50"));
  await sleep(60);
  await click(`#view-strip [data-detail="fine"]`);
  await run(set(`#view-strip select[data-key="view-style"]`, "shaded"));
  await sleep(60);
  ok((await S(`[VM.view(p, S.view).scale, VM.view(p, S.view).detail, VM.view(p, S.view).style].join()`)) === "50,fine,shaded", "2.3.a: scale 1:50, detail fine and the shaded style set from the strip");
  await click(`#view-strip [data-detail="coarse"]`);
  ok(await run(`!!document.querySelector('#plan-svg [data-id="${walls[0]}"] path[fill="#3a3f44"]')`), "2.3.a: at coarse the cut walls are one dark outline");
  await click(`#view-strip [data-detail="medium"]`);

  // ---- 2.3.a hide a category (visibility and graphics), halftone an element
  await click(`#view-strip [data-act="vg"]`);
  await run(tick(`#vg tr[data-vg-row="door"] input[data-vg="visible"]`)); await sleep(80);
  ok(!(await drawn(door)) && (await S(`VM.view(p, S.view).overrides.cat.door.visible`)) === false, "2.3.a: doors hidden in this view from visibility and graphics");
  await run(tick(`#vg tr[data-vg-row="door"] input[data-vg="visible"]`)); await sleep(80);
  ok(await drawn(door), "2.3.a: and shown again");
  await run(`document.getElementById("vg").close()`);
  await at(0, 200);
  ok((await st()).sel[0] === walls[3] || (await st()).sel.length === 1, "a wall selected");
  const w = (await st()).sel[0];
  await click(`#props [data-act="halftone"]`); await sleep(60);
  ok((await S(`VM.view(p, S.view).overrides.el["${w}"].halftone`)) === true && (await run(`!!document.querySelector('#plan-svg [data-id="${w}"] .half')`)), "2.3.a: an element in halftone in this view");

  // ---- 2.3.a temporary hide / isolate, reset, make permanent
  await run(`(() => { document.querySelector('#view-strip [data-menu="temp"]').open = true; })()`);
  await click(`#view-strip [data-temp="hide-el"]`); await sleep(60);
  ok(!(await drawn(w)) && (await S(`VM.view(p, S.view).overrides.el["${w}"].visible !== false`)) && (await run(`document.querySelector(".plan-pane").classList.contains("temp")`)), "2.3.a: the wall hidden for now; the view is framed; nothing saved");
  await run(`(() => { document.querySelector('#view-strip [data-menu="temp"]').open = true; })()`);
  await click(`#view-strip [data-temp="reset"]`); await sleep(60);
  ok((await drawn(w)) && !(await run(`document.querySelector(".plan-pane").classList.contains("temp")`)), "2.3.a: reset brings it back");
  await at(250, 400);
  const north = (await st()).sel[0];
  await run(`(() => { document.querySelector('#view-strip [data-menu="temp"]').open = true; })()`);
  await click(`#view-strip [data-temp="iso-el"]`); await sleep(60);
  ok((await drawn(north)) && !(await drawn(walls[0] === north ? walls[1] : walls[0])), "2.3.a: one wall isolated");
  await run(`(() => { document.querySelector('#view-strip [data-menu="temp"]').open = true; })()`);
  await click(`#view-strip [data-temp="apply"]`); await sleep(80);
  ok((await S(`Object.values(VM.view(p, S.view).overrides.el).filter(o => o.visible === false).length`)) >= 4 && !(await S(`S.temp[S.view] && S.temp[S.view].isolate`)), "2.3.a: the isolation made permanent (the others hidden in the view)");

  // ---- 2.3.a show hidden and unhide
  await click(`#view-strip [data-act="reveal"]`); await sleep(60);
  ok(await run(`!!document.querySelector('#plan-svg .revealed')`), "2.3.a: show hidden draws the hidden elements in their own colour");
  await run(`bimTest.select(["${walls[0]}"])`); await sleep(60);
  await click(`#view-strip [data-act="unhide"]`); await sleep(60);
  await click(`#view-strip [data-act="reveal"]`); await sleep(60);
  ok(await drawn(walls[0]), "2.3.a: an element unhidden in the view");

  // ---- 2.3.a view templates: made from the view, assigned (rows greyed), applied
  await run(`bimTest.select([])`); await sleep(60);
  await click(`#props [data-act="template-from-view"]`); await sleep(80);
  const tpl = await S(`p.templates[0] && p.templates[0].id`);
  ok(!!tpl && (await S(`p.templates[0].name`)) === "Plan 1:50", "2.3.a: a view template made from the view");
  const other = await S(`p.views.find(v => v.kind === "plan" && v.id !== S.view).id`);
  await click(`[data-open-view="${other}"]`); await sleep(80);
  await run(set(`#props select[data-key="template-assign"]`, tpl)); await sleep(80);
  ok((await S(`VM.view(p, S.view).template`)) === tpl && (await S(`VM.view(p, S.view).scale`)) === 50 && (await run(`document.querySelector('#view-strip select[data-key="view-scale"]').disabled`)) && (await run(`!!document.querySelector('#props [data-key="scale"].ro')`)), "2.3.a: assigned: the view takes its values and the rows are greyed");
  await run(set(`#props select[data-key="template-assign"]`, "")); await sleep(80);
  await run(set(`#props select[data-key="view-detail"]`, "coarse")); await sleep(60);
  await run(set(`#props select[data-key="template-apply"]`, tpl)); await sleep(80);
  ok((await S(`VM.view(p, S.view).template`)) === null && (await S(`VM.view(p, S.view).detail`)) === "medium", "2.3.a: applied once: the values copied, no link");
  // temporary view properties
  await run(tick(`#props input[data-key="temp-props"]`)); await sleep(60);
  await run(set(`#props select[data-key="view-detail"]`, "fine")); await sleep(60);
  ok((await S(`VM.view(p, S.view).detail`)) === "medium" && (await S(`S.temp[S.view].props.detail`)) === "fine", "2.3.a: temporary view properties change the drawing, not the view");
  await run(tick(`#props input[data-key="temp-props"]`)); await sleep(60);

  // ---- 2.3.b underlay
  const L0 = await S(`bimTest.M.levels(p)[0].id`), L1 = await S(`bimTest.M.levels(p)[1].id`);
  await click(`[data-level="${L1}"]`); await sleep(80);
  await run(set(`#props select[data-key="underlay-base"]`, L0)); await sleep(100);
  ok((await S(`VM.view(p, S.view).underlay.base`)) === L0 && (await run(`document.querySelectorAll('#plan-svg .ly-underlay .half').length`)) > 0, "2.3.b: the level below as an underlay, in halftone");
  await run(set(`#props select[data-key="underlay-orient"]`, "up")); await sleep(80);
  ok((await S(`VM.view(p, S.view).underlay.orient`)) === "up", "2.3.b: the underlay looks up");

  // ---- 2.3.c view range
  // (a fresh plan of level 0: the first one has the isolation made permanent)
  await click(`[data-level="${L0}"]`); await sleep(80);
  await click(`[data-act="new-plan"]`); await click(`#newview [data-act="new-plan-ok"]`); await sleep(100);
  const lw = low;
  await type(`#props input[data-key="range-offset-cut"]`, "2,5");
  ok((await S(`VM.view(p, S.view).range.cut.offset`)) === 250, "2.3.c: the cut plane raised to 2.5 m");
  await type(`#props input[data-key="range-offset-cut"]`, "4");
  ok((await S(`VM.view(p, S.view).range.cut.offset`)) === 250 && /aralığı|range/i.test(await run(`document.querySelector("#status").textContent`)), "2.3.c: a cut plane above the top is refused");
  // a wall 1.5 m high under the cut plane is drawn in projection
  await run(`bimTest.select(["${lw}"])`); await sleep(60);
  await run(set(`#props [data-key="topConstraint"] select`, "")); await sleep(80);
  await type(`#props [data-key="unconnectedHeight"] input`, "1,5");
  await run(`bimTest.select([])`); await sleep(60);
  await type(`#props input[data-key="range-offset-cut"]`, "1");
  ok((await run(`!!document.querySelector('#plan-svg .ly-proj [data-id="${lw}"]')`)) && !(await run(`!!document.querySelector('#plan-svg .ly-cut [data-id="${lw}"]')`)), "2.3.c: a wall lower than 2 m, through the cut plane, is drawn in projection");
  await shot("end");
}, { port: 8291 });
