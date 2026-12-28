// node --experimental-websocket 3d/tests/bench/formulas.mjs [http://localhost:8095]
// A group's attributes and light formulas in the full tool (app/attrs.js, attrpanel.js, README "Öznitelikler ve hafif formüller"), in a
// headless Chrome of its own: a bookshelf whose board count follows its height (a formula typed in the folded
// "Öznitelikler" panel, by real clicks and keys), its height changed in the panel, scaled, undone and done again; a
// window in a wall whose panes follow its width; a plain group's attribute from its measured width; the scene file
// (version 3, read back the same) and a scene with no attributes still written as version 2; the language switched
// (TR -> EN): the formulas stay and read in English. Exit 1 when a check fails.
import { page, sleep } from "./chrome.mjs";

const base = (process.argv.slice(2).find(a => /^http/.test(a)) || "http://localhost:8095").replace(/\/$/, "");
let failed = 0;
const ok = (c, what, more = "") => { console.log((c ? "ok   " : "FAIL ") + what + (more ? "  " + more : "")); if (!c) failed++; };
const within = (p, ms, what) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("no answer: " + what)), ms))]);

await page(async (cdp) => {
  const { send } = cdp, run = (js, ms = 30000) => within(cdp.run(js), ms, String(js).slice(0, 60));
  const until = async (js, ms = 20000) => { const t0 = Date.now(); for (;;) { try { if (await run(js, 3000)) return true; } catch { /* reloading */ } if (Date.now() - t0 > ms) return false; await sleep(50); } };
  const box = (js) => run(`(() => { const el = ${js}; if (!el || !el.getClientRects().length) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  const click = async (js) => {
    const b = await box(js); if (!b) throw new Error("not on the page: " + js);
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: b.x, y: b.y, button: "left", buttons: type === "mousePressed" ? 1 : 0, clickCount: 1 });
    await sleep(250);
  };
  const type = async (text) => { await send("Input.insertText", { text }); await sleep(100); };
  const enter = async () => { for (const t of ["rawKeyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type: t, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(400); };
  const selectAll = () => run(`(() => { const a = document.activeElement; if (a && a.select) a.select(); return true; })()`);

  await send("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.setItem("compu3d:tour", "1"); localStorage.setItem("compu3d:lang", localStorage.getItem("compu3d:lang") || "tr"); } catch (e) {}
    addEventListener("error", (e) => { try { const l = JSON.parse(localStorage.getItem("__errs") || "[]"); l.push(String(e.message)); localStorage.setItem("__errs", JSON.stringify(l)); } catch { } });` });
  await send("Page.navigate", { url: base + "/" }); await until(`window.compu3dTest && compu3dTest.ed.scene`); await sleep(2000);
  const H = `const { ed } = compu3dTest, SC = await import("/app/scene.js"), A = await import("/app/attrs.js"), S = (await import("/app/strings.js")).S;
    const settle = async () => { await new Promise(r => setTimeout(r, 150)); for (let i = 0; ed.settling && i < 3000; i++) await new Promise(r => setTimeout(r, 10)); await new Promise(r => setTimeout(r, 200)); };
    const shelf = () => ed.scene.objects.find(o => o.recipe && o.recipe.type === "shelf"), boards = () => { const s = shelf(); const b = ed.scene.objects.find(o => o.parent === s.id && o.part === "body"); return b ? b.mesh.f.length / 6 - 3 : -1; };`;
  const look = () => run(`await (async () => { ${H} const s = shelf(); return { h: s.recipe.params.height, n: s.recipe.params.shelves, boards: boards(), drive: s.attrs && s.attrs.drive, list: s.attrs && s.attrs.list, undo: ed.historyJSON(99).undo.length }; })()`);

  // ---- a bookshelf, its formula typed in the panel
  await run(`await (async () => { ${H} ed.replace({ unit: "cm", objects: [] }); await settle(); ed.placeItem("shelf", { height: 180, shelves: 5 }, [0, 0, 0]); await settle(); ed.tool !== "select" && ed.setTool && ed.setTool("select"); ed.select([shelf().id]); await settle(); return true; })()`);
  ok(await run(`!!document.querySelector("details.c3-attrs") && !document.querySelector("details.c3-attrs").open`), "the panel has the Öznitelikler fold, folded");
  await click(`document.querySelector("details.c3-attrs > summary")`);
  ok(await run(`document.querySelector("details.c3-attrs").open`), "a click opens it");
  // an attribute: added, named, made a length of 35 cm
  await click(`document.querySelector("[data-attr-add]")`);
  ok(await run(`document.activeElement && document.activeElement.dataset.p === "attrname"`), "the new attribute's name has the focus");
  await selectAll(); await type("Raf aralığı"); await enter();
  await run(`(() => { const s = document.querySelector('[data-p="attrkind"]'); s.value = "length"; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`); await sleep(400);
  await click(`document.querySelector('.c3-attr [data-p="attrval"]')`); await selectAll(); await type("35"); await enter();
  // a wrong formula first: said, nothing changes
  const u0 = (await look()).undo;
  await click(`document.querySelector('[data-p="attrf"][data-k="shelves"]')`); await type("Yükseklik + 10"); await enter();
  ok((await look()).undo === u0 && /10 cm/.test(await run(`document.querySelector(".c3-toast").textContent`)), "a formula whose units do not match is refused and the reader told (10 cm)");
  await click(`document.querySelector('[data-p="attrf"][data-k="shelves"]')`); await selectAll(); await type("rounddown(Yükseklik / Raf aralığı) + 1"); await enter();
  let s = await look();
  ok(s.drive && s.drive.shelves === "rounddown(height / a1) + 1" && s.list[0].value === 35 && s.n === 6 && s.boards === 6, "typed formula: 180 / 35 -> 6 boards", JSON.stringify(s));
  ok(await run(`document.querySelector("details.c3-attrs").open && document.querySelector('[data-p="lib"][data-k="shelves"]').readOnly`), "the fold stays open; the driven size is read only in the sizes above");
  // the height changed in the panel's own size field
  await click(`document.querySelector('[data-p="lib"][data-k="height"]')`); await selectAll(); await type("250"); await enter();
  s = await look(); ok(s.h === 250 && s.n === 8 && s.boards === 8, "height 250 in the panel -> 8 boards", JSON.stringify(s));
  // scaled up and down in z
  await run(`await (async () => { ${H} ed.select([shelf().id]); ed.scaleBy(0.6, [0, 0, 1]); await settle(); return true; })()`);
  s = await look(); ok(Math.abs(s.h - 150) < 0.5 && s.n === 5 && s.boards === 5, "scaled to 0.6 in z: 150 high, 5 boards made again (not squashed)", JSON.stringify(s));
  // undo and redo
  await run(`await (async () => { ${H} ed.undo(); await settle(); return true; })()`); s = await look(); ok(s.h === 250 && s.boards === 8, "undo: 250, 8 boards");
  await run(`await (async () => { ${H} ed.undo(); await settle(); return true; })()`); s = await look(); ok(s.h === 180 && s.n === 6 && s.boards === 6, "undo: 180, 6");
  await run(`await (async () => { ${H} ed.undo(); await settle(); return true; })()`); s = await look(); ok(!s.drive && s.n === 5 && s.boards === 5, "undo: no formula, the 5 boards it had");
  await run(`await (async () => { ${H} for (let i = 0; i < 3; i++) ed.redo(); await settle(); return true; })()`); s = await look(); ok(Math.abs(s.h - 150) < 0.5 && s.n === 5 && s.drive, "redo all: back to the scaled one");

  // ---- a window in a wall: panes follow the width; a plain group's attribute from its width; the scene file
  const r = JSON.parse(await run(`await (async () => { ${H}
    const out = {};
    const wall = { id: "w1", name: "Duvar", kind: "wall", color: "#cccccc", pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, type: "tw", parent: "", made: "", recipe: { type: "wall", params: { path: [[0, 0], [800, 0]], thickness: 25, height: 280 } } };
    const R = await import("/app/recipes.js"); wall.mesh = R.make(wall.recipe);
    const keep = SC.toJSON(ed.scene).objects.filter(o => !o.parent || ed.scene.objects.some(x => x.id === o.parent));
    ed.replace(SC.parse({ ...SC.toJSON(ed.scene), objects: [...SC.toJSON(ed.scene).objects, SC.toJSON({ unit: "cm", objects: [wall] }).objects[0]] }, {})); await settle();
    ed.placeItem("window", { width: 120, height: 120, sill: 90 }, [400, 0, 100]); await settle();
    const win = ed.scene.objects.find(o => o.kind === "window"); out.placed = !!win;
    if (win) {
      const c = A.compileFor(win, "panes", "round(Genişlik / 60 cm)", { S }); ed.setAttrs(win.id, A.changed(win, { drive: ["panes", c.f] })); await settle();
      ed.setItemParams(win.id, { width: 240 }, "one"); await settle();
      const w2 = ed.scene.objects.find(o => o.kind === "window");
      out.panes = w2.recipe.params.panes; out.wallCut = (ed.scene.objects.find(o => o.id === "w1").cut || []).some(x => x.guest === w2.id);
    }
    // a plain group of two boxes, 300 wide: Fiyat = Genişlik / 1 cm * 2
    const b = (id, x) => ({ id, name: id, kind: "shape", color: "#888888", pos: [x, 1000, 0], rot: [0, 0, 0], mesh: { v: [[-50, -50, 0], [50, -50, 0], [50, 50, 0], [-50, 50, 0], [-50, -50, 100], [50, -50, 100], [50, 50, 100], [-50, 50, 100]], f: [[[0, 3, 2, 1]], [[4, 5, 6, 7]], [[0, 1, 5, 4]], [[1, 2, 6, 5]], [[2, 3, 7, 6]], [[3, 0, 4, 7]]] }, type: "t" + id, parent: "g1", made: "" });
    const g = { id: "g1", name: "Grup", kind: "assembly", color: "#888888", pos: [0, 1000, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, type: "tg", parent: "", made: "" };
    ed.addObjects([g, b("b1", -100), b("b2", 100)], { select: ["g1"] }); await settle();
    let gg = ed.scene.objects.find(o => o.id === "g1"); gg = { ...gg, attrs: A.changed(gg, { key: "a1", name: "Fiyat", kind: "number", value: 0 }) };
    const cf = A.compileFor(gg, "a1", "Genişlik / 1 cm * 2", { S }); ed.setAttrs("g1", A.changed(gg, { key: "a1", f: cf.f })); await settle();
    out.price = ed.attrsNow(ed.scene.objects.find(o => o.id === "g1")).values.get("a1");
    const j = SC.toJSON(ed.scene); out.v = j.v; out.file = j.objects.filter(o => o.attrs).length;
    const back = SC.parse(JSON.parse(JSON.stringify(j)), {}); out.same = JSON.stringify(back.objects.filter(o => o.attrs).map(o => o.attrs)) === JSON.stringify(ed.scene.objects.filter(o => o.attrs).map(o => o.attrs));
    out.plainV = SC.toJSON({ unit: "m", objects: ed.scene.objects.filter(o => !o.attrs && !o.parent).map(o => ({ ...o, attrs: undefined })) }).v;
    ed.select([shelf().id]); await settle();
    return JSON.stringify(out); })()`));
  ok(r.placed && r.panes === 4 && r.wallCut, "a window 240 wide: 4 panes, still cut in its wall", JSON.stringify(r));
  ok(r.price === 600, "a plain group 300 wide: Fiyat = 600 from its measured width", String(r.price));
  ok(r.v === 3 && r.file === 3 && r.same, "the scene file: version 3, the attributes read back the same");
  ok(r.plainV === 2, "a scene with no attributes is still written as version 2");

  // ---- the language switched: the formulas stay, read in English
  await until(`compu3dTest.app.ctx.project?.current?.state === "saved" || /saved|kaydedildi/i.test(document.body.innerText)`, 8000); await sleep(800);
  await click(`document.querySelector('[data-act="settings"]')`);
  await run(`(() => { const s = document.querySelector('.c3-menu select[data-set="lang"]'); s.value = "en"; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await sleep(500);
  ok(await until(`document.documentElement.lang === "en" && window.compu3dTest && !document.documentElement.classList.contains("c3-restoring")`), "the page came back in English");
  await sleep(1500);
  const en = await run(`(() => { const { ed } = compu3dTest, sh = ed.scene.objects.find(o => o.recipe && o.recipe.type === "shelf"); if (sh) ed.select([sh.id]); return true; })()`);
  await sleep(500);
  if (await run(`!!document.querySelector("details.c3-attrs") && !document.querySelector("details.c3-attrs").open`)) await click(`document.querySelector("details.c3-attrs > summary")`);
  const shown = await run(`(() => { const i = document.querySelector('[data-p="attrf"][data-k="shelves"]'); return { f: i ? i.value : null, title: document.querySelector("details.c3-attrs > summary")?.textContent || "" }; })()`);
  ok(en && shown.f === "rounddown(Height / Raf aralığı) + 1" && /Attributes/.test(shown.title), "after the switch: the formula reads in English", JSON.stringify(shown));
  const errs = await run(`JSON.parse(localStorage.getItem("__errs") || "[]")`);
  ok(!errs.length, "no errors on the page", errs.join(" | "));
});
console.log(failed ? failed + " check(s) failed" : "formulas: all checks passed");
process.exit(failed ? 1 : 0);
