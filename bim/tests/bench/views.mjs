// node --experimental-websocket bim/tests/bench/views.mjs [http://localhost:PORT] [folder for pictures] (kit.mjs)
// P2a views (K10.a-2.2.h) done through the interface: a new floor and ceiling plan; a section and an elevation drawn
// in a plan and opened; detail, view and reference callouts; a drafting view; the default 3D view with a section
// box; a camera; crop on, its corner dragged, the annotation crop; the three duplicates; a level dragged in a section.
// Every check's name starts with its objective. Without an address, a php server of its own on port 8290.
import { check, sleep } from "./kit.mjs";

const set = (sel, value) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event("change", { bubbles: true })); })()`;
await check("views", async ({ pip, run, ok, shot, click, at, key, type, st, tool, mode, ids, mouse, send, box }) => {
  const S = (js) => run(`(() => { const { S, VM, project } = bimTest, p = project(); return ${js}; })()`);
  const view = async (cx, cy, k) => { await run(`(() => { const v = bimTest.plan.view; v.cx = ${cx}; v.cy = ${cy}; v.k = ${k}; bimTest.plan.redraw(); })()`); await sleep(30); };
  await run(`window.prompt = (q, d) => d; window.confirm = () => true;`);
  await pip(false); await sleep(80);
  await view(250, 200, 0.6);
  // a box of four walls to look at
  await tool("wall"); await mode("rect"); await at(0, 0); await at(500, 400);
  await tool("select");
  ok((await ids("wall")).length === 4, "four walls");

  // ---- K10.a new floor and ceiling plans
  const n0 = await S(`p.views.length`);
  await click(`[data-act="new-plan"]`);
  await run(set(`#newview select[data-key="new-kind"]`, "ceiling"));
  await type(`#newview input[data-key="new-scale"]`, "50");
  await click(`#newview [data-act="new-plan-ok"]`); await sleep(100);
  const c1 = await S(`S.view`);
  ok((await S(`p.views.length`)) === n0 + 1 && (await S(`VM.view(p, S.view).kind`)) === "ceiling" && (await S(`VM.view(p, S.view).scale`)) === 50, "K10.a: a ceiling plan made from the dialog and opened");
  ok(!!(await box(`#view-tabs [data-tab="${c1}"]`)), "K10.a: it opens in a tab");
  await click(`[data-act="new-plan"]`);
  await click(`#newview [data-act="new-plan-ok"]`); await sleep(100);
  ok((await S(`VM.view(p, S.view).kind`)) === "plan" && /\(2\)$/.test(await S(`VM.view(p, S.view).name`)), "K10.a: a second floor plan of the level");
  // (seen, not only in the page: the Project panel shown and Other views opened by a click)
  await click(`[data-ptab="tree"]`); await sleep(60);
  if (!(await run(`document.querySelector('#tree [data-tsec="other"]').open`))) { await click(`#tree [data-tsec="other"] > summary`); await sleep(80); }
  ok(!!(await run(`!!document.querySelector('#tree [data-tsec="other"] [data-view-group="ceiling"]')?.getClientRects().length`)), "K10.a: the tree lists ceiling plans (under Other views), seen");

  // ---- K10.b a section and an elevation
  await click(`[data-level="${await S(`bimTest.M.levels(p)[0].id`)}"]`); await sleep(80);
  await view(250, 200, 0.6);
  await tool("section"); await at(-100, 200); await at(600, 200);
  const sec = await S(`p.views.find(v => v.kind === "section").id`);
  ok(!!sec, "K10.b: a section drawn in the plan");
  ok((await S(`S.view`)) === sec && (await S(`S.tool`)) === "select", "K10.b: the section opens in its tab and Select comes back");
  await click(`[data-level="${await S(`bimTest.M.levels(p)[0].id`)}"]`); await sleep(80);
  ok(await run(`!!document.querySelector('#plan-svg [data-id="${sec}"].marker')`), "K10.b: its line is in the plan");
  await tool("select");
  await click(`[data-open-view="${sec}"]`); await sleep(150);
  ok((await S(`S.view`)) === sec && (await run(`document.querySelectorAll('#plan-svg .ly-cut path').length`)) > 0, "K10.b: the section opened shows the walls it cuts");
  await shot("section");
  await click(`[data-level="${await S(`bimTest.M.levels(p)[0].id`)}"]`); await sleep(80);
  await view(250, 0, 0.3);
  await tool("elevation"); await at(250, -700); await at(250, -600);
  const el = await S(`p.views.filter(v => v.kind === "elevation").at(-1).id`);
  ok((await S(`p.views.filter(v => v.kind === "elevation").length`)) === 5 && (await S(`VM.view(p, "${el}").section.dir`)) === 90, "K10.b: an elevation placed looking north");
  await tool("select");
  await click(`[data-open-view="${el}"]`); await sleep(150);
  ok((await run(`document.querySelectorAll('#plan-svg .ly-proj path').length`)) > 0 && (await run(`document.querySelectorAll('#plan-svg .ly-cut path').length`)) === 0, "K10.b: the elevation shows the walls in projection, cutting none");

  // ---- K10.d a drafting view
  await click(`[data-act="new-drafting"]`);
  await type(`#newview input[data-key="new-name"]`, "Parapet detail");
  await click(`#newview [data-act="new-drafting-ok"]`); await sleep(100);
  const dr = await S(`S.view`);
  ok((await S(`VM.view(p, S.view).kind`)) === "drafting" && (await S(`VM.view(p, S.view).name`)) === "Parapet detail", "K10.d: a drafting view made and opened");

  // ---- K10.c callouts
  await click(`[data-level="${await S(`bimTest.M.levels(p)[0].id`)}"]`); await sleep(80);
  const plan = await S(`S.view`);
  await view(250, 200, 0.6);
  await tool("callout"); await mode("detail"); await at(-50, -50); await at(150, 150);
  const det = await S(`p.views.find(v => v.kind === "callout" && v.subtype === "detail").id`);
  ok(!!det && (await S(`VM.view(p, "${det}").scale`)) === 20 && (await S(`VM.view(p, "${det}").parent`)) === plan, "K10.c: a detail callout drawn in the plan, at 1:20");
  await mode("view"); await at(300, 200); await at(550, 450);
  ok((await S(`p.views.some(v => v.kind === "callout" && v.subtype === "view")`)), "K10.c: a view callout");
  await mode("reference");
  await run(set(`#tool-options select[data-key="opt-refTarget"]`, dr));
  await at(-200, 300); await at(-100, 400);
  ok((await S(`VM.view(p, "${plan}").refCallouts.some(r => r.target === "${dr}")`)), "K10.c: a reference callout to the drafting view");
  await tool("select");
  ok(await run(`!!document.querySelector('#plan-svg [data-id="${det}"].marker')`), "K10.c: the callout's box is in the plan");
  await click(`[data-open-view="${det}"]`); await sleep(120);
  ok((await S(`S.view`)) === det && (await run(`document.querySelectorAll('#plan-svg .ly-cut path').length`)) > 0, "K10.c: the detail callout opens as a plan of its box");

  // ---- K10.e the default 3D view with a section box
  await pip(true); await sleep(80);
  await run(`(() => { const c = document.querySelector('#props input[data-key="box3d-on"]'); c.click(); })()`); await sleep(100);
  await type(`#props input[data-key="box3d-hi2"]`, "1,5");
  ok((await S(`VM.view(p, S.view3d).box3d.on`)) && (await S(`VM.view(p, S.view3d).box3d.hi[2]`)) === 150 && (await run(`document.querySelector("#view3d").dataset.box`)) === "on", "K10.e: the default 3D view gets a section box, its top at 1.5 m");
  await shot("box");

  // ---- K10.f a camera (the 3D window stays open: the camera's view is drawn there)
  await pip(true); await sleep(80);
  await click(`[data-level="${await S(`bimTest.M.levels(p)[0].id`)}"]`); await sleep(80);
  await view(250, 200, 0.4);
  await tool("camera"); await at(-400, -400); await at(250, 200);
  const cam = await S(`S.view3d`);
  ok((await S(`VM.view(p, S.view3d).subtype`)) === "camera" && (await S(`VM.view(p, S.view3d).camera.eye[0]`)) === -400 && (await run(`document.querySelector("#view3d").dataset.camera`)) === "on", "K10.f: a camera placed in the plan; the 3D pane looks through it");
  await tool("select");
  ok(!!(await box(`[data-open-view="${cam}"]`)), "K10.f: the camera view is in the tree");

  // ---- K10.g crop
  await run(`(() => { const c = document.querySelector('#view-strip input[data-key="crop-on"]'); c.click(); })()`); await sleep(80);
  await run(`(() => { const c = document.querySelector('#view-strip input[data-key="crop-visible"]'); c.click(); })()`); await sleep(80);
  ok((await S(`VM.view(p, S.view).crop.on`)) && Array.isArray(await S(`VM.view(p, S.view).crop.box`)) && (await run(`!!document.querySelector('#plan-svg .crop-box')`)), "K10.g: crop turned on, its region shown");
  // the region typed closer round the walls in the properties, then its corner dragged
  for (const [k, v] of [["u0", "-1"], ["v0", "-1"], ["u1", "6"], ["v1", "5"]]) await type(`#props input[data-key="crop-${k}"]`, v);
  const box0 = await S(`VM.view(p, S.view).crop.box`);
  await view(250, 200, 0.6);
  // the crop region picked on its edge, its upper right corner dragged in
  await at((box0[0] + box0[2]) / 2, box0[3]);
  const h = await run(`(() => { const hs = [...document.querySelectorAll('#plan-svg [data-handle]')]; const r = hs[2] && hs[2].getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; })()`);
  ok(!!h, "K10.g: the crop region's corners are handles");
  if (h) {
    const to = await run(`bimTest.plan.toScreen([550, 450])`);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: h.x, y: h.y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: h.x, y: h.y, button: "left", buttons: 1, clickCount: 1 });
    for (let i = 1; i <= 5; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: h.x + (to.x - h.x) * i / 5, y: h.y + (to.y - h.y) * i / 5, button: "left", buttons: 1 }); await sleep(20); }
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: to.x, y: to.y, button: "left", buttons: 0, clickCount: 1 }); await sleep(120);
  }
  const box1 = await S(`VM.view(p, S.view).crop.box`);
  ok(Math.abs(box1[2] - 550) < 6 && Math.abs(box1[3] - 450) < 6, "K10.g: the crop region dragged to a new corner", JSON.stringify(box1));
  await run(`(() => { const c = document.querySelector('#props input[data-key="crop-annot"]'); c.click(); })()`); await sleep(80);
  ok((await S(`VM.view(p, S.view).crop.annotation`)) && (await run(`!!document.querySelector('#plan-svg .annot-crop')`)), "K10.g: the annotation crop turned on");

  // ---- K10.h duplicate in three ways (the tree's menu)
  const base = await S(`S.view`), before = await S(`p.views.map(v => v.id)`);
  for (const m of ["plain", "detailing", "dependent"]) {
    await click(`[data-view-menu="${base}"]`);
    await click(`[data-view-act="dup.${m}"]`); await sleep(100);
  }
  const dups = await S(`p.views.filter(v => !${JSON.stringify(before)}.includes(v.id))`);
  ok(dups.length === 3 && dups.filter(v => v.primary === base).length === 1 && dups.filter(v => !v.primary && v.kind === "plan").length === 2, "K10.h: duplicated plain, with annotation and as a dependent", JSON.stringify(dups.map(v => [v.name, v.primary || ""])));
  const dep = dups.find(v => v.primary)?.id;
  ok(!!dep && !!(await box(`[data-open-view="${dep}"].dep`)), "K10.h: the dependent view is listed under its primary");
  ok((await S(`S.view`)) === dep && (await run(`!!document.querySelector('#view-strip select[data-key="view-scale"]:disabled')`)), "K10.h: a dependent view takes its scale from its primary");

  // ---- a level dragged in a section (K09.b in a view)
  await click(`[data-open-view="${sec}"]`); await sleep(120);
  const L1 = await S(`bimTest.M.levels(p)[1].id`);
  const u1 = await run(`bimTest.plan.drawing().extent[2]`);
  await at(u1 - 50, 300);
  ok((await st()).sel[0] === L1, "K09.b: a level picked in the section", JSON.stringify((await st()).sel));
  const lh = await run(`(() => { const r = document.querySelector('#plan-svg [data-handle]')?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; })()`);
  if (lh) {
    const to = await run(`bimTest.plan.toScreen([0, 320])`);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: lh.x, y: lh.y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: lh.x, y: lh.y, button: "left", buttons: 1, clickCount: 1 });
    for (let i = 1; i <= 5; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: lh.x, y: lh.y + (to.y - lh.y) * i / 5, button: "left", buttons: 1 }); await sleep(20); }
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: lh.x, y: to.y, button: "left", buttons: 0, clickCount: 1 }); await sleep(150);
  }
  const z1 = await S(`bimTest.M.element(p, "${L1}").values.elevation`);
  ok(Math.abs(z1 - 320) <= 5, "K09.b: the level dragged up in the section; its elevation follows", String(z1));
  // ---- the PDF of the views (what the views' tasks hand in)
  await click(`#pdf`); await sleep(80);
  await run(`(() => { for (const c of document.querySelectorAll('#newview input[data-pdf]')) if (c.dataset.pdf === "${sec}" || c.dataset.pdf === "${plan}") c.checked = true; })()`);
  await click(`#newview [data-act="pdf-ok"]`);
  let pdf = null; for (let i = 0; i < 50 && !(pdf && /\.pdf$/.test(pdf.name)); i++) { await sleep(100); pdf = await run(`(() => { const d = bimTest.lastDownload(); return d ? { name: d.name, head: String.fromCharCode(...d.text.slice(0, 5)), n: d.text.length } : null; })()`); }
  ok(pdf && /\.pdf$/.test(pdf.name) && pdf.head === "%PDF-" && pdf.n > 5000, "K10.b: the plan and the section downloaded as a PDF", JSON.stringify(pdf));
  await shot("end");
  void mouse; void key;
}, { port: 8290 });
