// node --experimental-websocket 3d/tests/bench/lessonrules.mjs [http://localhost:8095]
// The section rule and the parcel limit rule as a learn.compu.tr lesson uses them: a lesson-like page with one
// embed.js frame (a two-storey house with a pitched roof on a parcel "Ada 12" just made: no limits, the general
// setbacks), the rules in its <pre data-check>, the page listening to compu3d:check. The reader's steps: a section
// along y, 1 typed in the section bar; TAKS 0,20, KAKS 0,30, Hmax 9,5 and the setbacks typed into the parcel's panel.
// Checked: the results before (no section, limits not entered), after each step, in English after a language change
// and back; the page's compu3d:check {ok: true, scene} once all is done, the scene with its section and limits;
// the section moved or taken away: failed again. Then Hmax 6,50 under the ridge (6,80) and over the top slab
// (6,00): the panel's number, its "exceeds" and hmax() <= parsel agree. Exit 1 when a check fails.
import { page, sleep } from "./chrome.mjs";
import * as R from "../../public/app/recipes.js";
import * as M from "../../public/core/mesh.js";
import * as SC from "../../public/app/scene.js";

const base = (process.argv.slice(2).find(a => /^http/.test(a)) || "http://localhost:8095").replace(/\/$/, "");
let failed = 0;
const ok = (c, what, more = "") => { console.log((c ? "ok   " : "FAIL ") + what + (more ? "  " + more : "")); if (!c) failed++; };

// the scene (as the unit tests build it), in metres
let n = 0;
const obj = (kind, name, recipe, pos, parent = "", extra = {}) => ({ id: kind + (++n), name, kind, color: "#999999", pos, rot: [0, 0, 0],
  mesh: recipe ? R.make(recipe) : { v: [], f: [] }, type: "t" + n, parent, made: "", ...(recipe ? { recipe } : {}), ...extra });
const X = 200, Y = 150;
const wall = (name, path, st, z) => obj("wall", name, { type: "wall", params: { path, closed: false, thickness: 20, height: 280 } }, [X, Y, z], st);
const parcel = obj("parcel", "Ada 12", { type: "parcel", params: { outline: [[0, 0], [1000, 0], [1000, 800], [0, 800]], front: 500, side: 300, rear: 300, taks: null, kaks: null, hmax: null, kot: 0, frontEdge: 0, assumed: true } }, [0, 0, 0]);
parcel.mesh = M.mapVerts(M.plane(1000, 800), [0, 1, 2, 3], q => M.add(q, [500, 400, 0]));
const g = obj("storey", "Zemin Kat", null, [0, 0, 0], "", { elevation: 0, height: 300 }), k1 = obj("storey", "1. Kat", null, [0, 0, 300], "", { elevation: 300, height: 300 });
const roof = obj("roof", "Çatı", null, [X, Y, 600], k1.id);
roof.mesh = { v: [[0, 0, 0], [600, 0, 0], [600, 400, 0], [0, 400, 0], [0, 200, 80], [600, 200, 80]], f: [[0, 1, 5, 4], [3, 4, 5, 2], [0, 4, 3], [1, 2, 5], [0, 3, 2, 1]] };
const scene = { unit: "m", objects: [parcel, g, k1,
  wall("Güney", [[0, 10], [600, 10]], g.id, 0), wall("Kuzey", [[0, 390], [600, 390]], g.id, 0), wall("Batı", [[10, 20], [10, 380]], g.id, 0), wall("Doğu", [[590, 20], [590, 380]], g.id, 0),
  obj("slab", "Döşeme", { type: "slab", params: { outline: [[0, 0], [600, 0], [600, 400], [0, 400]], thickness: 20 } }, [X, Y, 280], k1.id),
  obj("wall", "Kat duvarı", { type: "wall", params: { path: [[10, 10], [590, 10], [590, 390], [10, 390]], closed: true, thickness: 20, height: 280 } }, [X, Y, 300], k1.id),
  obj("slab", "Tavan", { type: "slab", params: { outline: [[0, 0], [600, 0], [600, 400], [0, 400]], thickness: 20 } }, [X, Y, 580], k1.id), roof] };
const json = SC.toJSON(scene);
const RULES = "section = y\nsection(y) = 1 ± 0,05\nlimit(taks) = 0,20\nlimit(kaks) = 0,30\nlimit(hmax) = 9,5\nlimit(front) = 5\nlimit(side) = 3\nlimit(rear) = 3";

await page(async ({ run, send }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.setItem("compu3d:tour", "1"); localStorage.setItem("compu3d:lang", "tr"); } catch (e) {}` });
  await send("Page.navigate", { url: base + "/404.html" }); await sleep(800);
  await run(`await (async () => {
    document.head.innerHTML = '<meta charset="utf-8">'; document.body.innerHTML = ""; document.body.style.cssText = "margin:0;font:17px/1.6 system-ui";
    const d = document.createElement("div"); d.className = "compu3d"; d.setAttribute("data-ui", "tr"); d.setAttribute("data-tools", "select section");
    d.setAttribute("data-task", "Binayı y = 1 m'den kesin; parselin paneline TAKS 0,20, KAKS 0,30, Hmax 9,5 ve çekmeleri yazın.");
    const j = document.createElement("script"); j.type = "application/json"; j.setAttribute("data-scene", ""); j.textContent = ${JSON.stringify(JSON.stringify(json))}; d.appendChild(j);
    const c = document.createElement("pre"); c.setAttribute("data-check", ""); c.textContent = ${JSON.stringify(RULES)}; d.appendChild(c);
    document.body.appendChild(d);
    window.EV = []; document.addEventListener("compu3d:check", (e) => EV.push({ ok: e.detail.ok, scene: e.detail.scene || null }));
    const s = document.createElement("script"); s.src = "${base}/embed.js"; document.head.appendChild(s); await new Promise(r => s.onload = r);
    window.FR = () => document.querySelector("iframe.compu3d-frame"); window.T = () => FR().contentWindow.compu3dTest; window.D = () => FR().contentDocument;
    return true; })()`);
  for (let i = 0; i < 200 && !(await run(`(() => { try { return T().ed.scene.objects.length === ${json.objects.length} && T().app.ctx.ready; } catch (e) { return false; } })()`)); i++) await sleep(150);
  await sleep(2500);
  const result = () => run(`(() => { T().app.runChecks(true); return D().querySelector(".c3-result").textContent; })()`);
  const allOk = () => run(`T().app.runChecks().ok`);
  const lang = async (v) => { await run(`T().app.ctx.setLang("${v}"); true`); await sleep(600); };

  // before: no section, no limit entered
  let t = await result();
  ok(/Kesit: yok, beklenen y/.test(t) && /Kesit \(y\): kesit yok/.test(t), "before: the section rules say there is none", t);
  ok(/TAKS sınırı: girilmedi, beklenen 0,2/.test(t) && /Hmax sınırı: girilmedi, beklenen 9,5 m/.test(t), "before: the limits are not entered", t);
  ok(/Ön bahçe çekmesi: girilmedi \(genel değer 5 m\)/.test(t), "before: a general setback is not taken for an entered one", t);
  await lang("en");
  t = await result();
  ok(/Section: none, expected y/.test(t) && /Site coverage limit: not entered, expected 0.2/.test(t) && !/girilmedi|Kesit/.test(t), "in English after a language change, no reload", t);
  await lang("tr");
  ok(/Kesit: yok/.test(await result()), "and back in Turkish");

  // the section: along y, 1 typed in the section bar
  await run(`(() => { T().ed.sectionAxis("y"); return true; })()`); await sleep(300);
  await run(`(() => { const i = D().querySelector('.c3-secbar [data-sec="pos"]'); i.focus(); i.value = "1"; i.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); return true; })()`); await sleep(400);
  const bar = await run(`({ shown: !D().querySelector(".c3-secbar").hidden, v: D().querySelector('.c3-secbar [data-sec="pos"]').value, var: D().querySelector(".c3-secvar").textContent, pos: T().ed.sectionInfo().pos })`);
  ok(bar.shown && bar.var === "y" && Math.abs(bar.pos - 100) < 1e-6 && /^1([,.]0+)?$/.test(bar.v), "the section bar: y = 1", JSON.stringify(bar));
  t = await result();
  ok(!/Kesit/.test(t) && /girilmedi/.test(t), "the section rules pass, the limits do not yet", t);

  // the parcel's panel: the limits typed
  await run(`(() => { T().ed.select([T().ed.scene.objects.find(o => o.kind === "parcel").id]); return true; })()`); await sleep(500);
  for (const [k, v] of [["taks", "0,20"], ["kaks", "0,30"], ["hmax", "9,5"], ["front", "5"], ["side", "3"], ["rear", "3"]]) {
    const there = await run(`(() => { const i = D().querySelector('.c3-props [data-p="parcel"][data-k="${k}"]'); if (!i) return false; i.value = "${v}"; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
    if (!there) ok(false, "the parcel's panel has a field " + k);
    await sleep(250);
  }
  await sleep(800);
  const P = await run(`JSON.stringify(T().ed.scene.objects.find(o => o.kind === "parcel").recipe.params)`);
  ok(await allOk(), "all the rules pass once the reader has done the steps", P);
  // the page heard it: compu3d:check {ok: true, scene}, the scene with its section and its limits
  for (let i = 0; i < 40 && !(await run(`EV.some(e => e.ok)`)); i++) await sleep(150);
  const ev = await run(`(() => { const e = EV.filter(x => x.ok).pop(); if (!e) return null; const p = e.scene.objects.find(o => o.kind === "parcel"); return { n: EV.length, firstBad: EV[0] && EV[0].ok === false, section: e.scene.view && e.scene.view.section, params: p && p.recipe && p.recipe.params }; })()`);
  ok(ev && ev.firstBad, "the page heard compu3d:check {ok: false} first", JSON.stringify(ev && ev.n));
  ok(ev && ev.section && Math.abs(ev.section.p[1] - 1) < 1e-6 && Math.abs(Math.abs(ev.section.n[1]) - 1) < 1e-6, "then {ok: true, scene}: its view.section y = 1", JSON.stringify(ev && ev.section));
  ok(ev && ev.params && ev.params.taks === 0.2 && ev.params.kaks === 0.3 && Math.abs(ev.params.hmax - 9.5) < 1e-9 && ev.params.front === 5 && !ev.params.assumed, "and the limits as entered", JSON.stringify(ev && ev.params));
  // the rules' scene goes back through the check as the next lesson step would read it (data-from): still ok
  ok(await run(`await (async () => { const C = await import(FR().contentWindow.location.origin + "/app/checks.js"), SCm = await import(FR().contentWindow.location.origin + "/app/scene.js"); const e = EV.filter(x => x.ok).pop(); return C.evaluate(C.parseRules(${JSON.stringify(RULES)}), { scene: SCm.parse(e.scene), unit: "m", selected: [], views: new Set(), exported: new Set() }, "tr").ok; })()`), "the scene sent passes the same rules on its own (its saved section)");

  // the Plan view opened over the y cut: its own cut is not the reader's, the y cut behind it is still read
  const evBefore = await run(`EV.length`);
  await run(`(() => { T().ed.setView("plan"); return true; })()`); await sleep(600);
  ok(await run(`T().ed.sectionInfo().plan === true`), "the Plan view is open (its own level cut on the screen)");
  ok(await allOk(), "the rules still pass while the Plan view is open (the y cut kept behind it)", await result());
  ok(await run(`EV.slice(${evBefore}).every(e => e.ok)`), "and the page heard no compu3d:check {ok: false}");
  await run(`(() => { T().ed.setView("persp"); return true; })()`); await sleep(600);
  ok(await allOk() && (await run(`T().ed.sectionInfo().axis`)) === "y", "back in perspective: the y cut, the rules pass");
  // a level cut on the upper storey: made inside 1. Kat at h = 1,2, read 1,2 inside it, outside it, and in the scene sent
  const PLAN = "section = plan\nsection(plan) = 1,2\nsection(h) = 1,2";
  const planRules = async (extra) => run(`await (async () => { const C = await import(FR().contentWindow.location.origin + "/app/checks.js"); const rs = C.parseRules(${JSON.stringify(PLAN)}); return C.evaluate(rs, ${extra}, "tr").results.map(r => [r.ok, r.text]); })()`);
  await run(`(() => { T().ed.enter(T().ed.scene.objects.find(o => o.name === "1. Kat").id); T().ed.sectionAxis("z"); return true; })()`); await sleep(400);
  await run(`(() => { const i = D().querySelector('.c3-secbar [data-sec="pos"]'); i.focus(); i.value = "1,2"; i.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); return true; })()`); await sleep(400);
  const inK = await run(`({ pos: T().ed.sectionInfo().pos, z: T().ed.scene.view.section.p[2] })`);
  ok(Math.abs(inK.pos - 120) < 1e-6 && Math.abs(inK.z - 420) < 1e-6, "inside 1. Kat the bar shows h = 1,2 (z = 4,2 in the world)", JSON.stringify(inK));
  let pr = await planRules("T().app.state()");
  ok(pr.every(r => r[0]), "section(plan) = 1,2 passes inside the storey", JSON.stringify(pr));
  await run(`(() => { T().ed.enter(""); return true; })()`); await sleep(400);
  const outK = await run(`T().ed.sectionInfo().pos`);
  pr = await planRules("T().app.state()");
  ok(Math.abs(outK - 420) < 1e-6 && pr.every(r => r[0]), "outside it the bar shows 4,2, the rule still reads 1,2 (the storey the cut is in)", outK + " " + JSON.stringify(pr));
  pr = await planRules(`await (async () => { const S = await import(FR().contentWindow.location.origin + "/app/scene.js"); return { scene: S.parse(JSON.parse(JSON.stringify(S.toJSON(T().ed.scene)))), unit: "m", selected: [], views: new Set(), exported: new Set() }; })()`);
  ok(pr.every(r => r[0]), "the scene alone (its saved cut) reads 1,2 as well", JSON.stringify(pr));
  await run(`(() => { T().ed.sectionAxis("y"); T().ed.setSectionPos(100); return true; })()`); await sleep(400);

  // the section moved, then taken away: failed again, said in the language now
  await run(`(() => { T().ed.setSectionPos(200); return true; })()`); await sleep(300);
  t = await result();
  ok(/Kesit \(y\): 2 m, beklenen 1 m/.test(t), "the section moved to y = 2: it fails, and says where it is", t);
  await lang("en");
  t = await result();
  ok(/Section \(y\): 2 m, expected 1 m/.test(t), "the same in English", t);
  await lang("tr");
  await run(`(() => { T().ed.sectionAxis("x"); return true; })()`); await sleep(300);
  t = await result();
  ok(/Kesit: x, beklenen y/.test(t) && /Kesit \(y\): kesit x yönünde/.test(t), "turned to x: in another direction", t);
  await run(`(() => { T().ed.clearSection(); return true; })()`); await sleep(300);
  t = await result();
  ok(/Kesit: yok, beklenen y/.test(t), "taken away: there is none", t);
  for (let i = 0; i < 20 && (await run(`EV[EV.length - 1].ok`)); i++) await sleep(150);
  ok(await run(`EV[EV.length - 1].ok === false`), "the page heard compu3d:check {ok: false} again without a scene change");

  // the height: Hmax 6,50, the ridge at 6,80, the top slab at 6,00
  await run(`(() => { T().ed.select([T().ed.scene.objects.find(o => o.kind === "parcel").id]); return true; })()`); await sleep(400);
  await run(`(() => { const i = D().querySelector('.c3-props [data-p="parcel"][data-k="hmax"]'); i.value = "6,5"; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`); await sleep(800);
  const row = await run(`(() => { const r = [...D().querySelectorAll(".c3-props .c3-table tr")].find(tr => /Bina yüksekliği/.test(tr.textContent)); return r ? { text: r.cells[1].textContent.trim(), bad: !!r.querySelector(".c3-bad"), good: !!r.querySelector(".c3-good") } : null; })()`);
  ok(row && /^6,80? \/ 6,50? m/.test(row.text) && row.bad && !row.good, "the parcel's panel: 6,8 / 6,5 m, exceeds (the highest point, the ridge)", JSON.stringify(row));
  const h = await run(`await (async () => { const C = await import(FR().contentWindow.location.origin + "/app/checks.js"); const rs = C.parseRules("hmax() <= parsel\\nhmax() <= 6,5\\nlimit(hmax) = 6,5"); await C.prepare(rs); return C.evaluate(rs, T().app.state(), "tr").results.map(r => [r.ok, r.text]); })()`);
  ok(h[0][0] === false && /6,8 m, beklenen ≤ 6,5 m/.test(h[0][1]) && h[1][0] === false && h[2][0] === true, "hmax() reads the same 6,8 m and fails as the panel says; limit(hmax) = 6,5 reads the entered value", JSON.stringify(h));
  await lang("en");
  const rowEn = await run(`(() => { const r = [...D().querySelectorAll(".c3-props .c3-table tr")].find(tr => /Building height|height/i.test(tr.cells[0] && tr.cells[0].textContent)); return r ? { text: r.cells[1].textContent.trim(), bad: !!r.querySelector(".c3-bad") } : null; })()`);
  ok(rowEn && /^6\.80? \/ 6\.50? m/.test(rowEn.text) && rowEn.bad, "the same in English", JSON.stringify(rowEn));
  await lang("tr");
  const errs = await run(`(() => { try { return JSON.parse(FR().contentWindow.localStorage.getItem("__errs") || "[]"); } catch (e) { return []; } })()`);
  ok(!errs.length, "no errors in the frame", JSON.stringify(errs));
});
console.log(failed ? failed + " check(s) failed" : "lessonrules: all checks passed");
process.exit(failed ? 1 : 0);
