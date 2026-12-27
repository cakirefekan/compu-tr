// node --experimental-websocket 3d/tests/bench/recut.mjs [http://localhost:8095]
// Walls keep their openings in every scene that is handed on (editor.js hostsNow, cutReady; app/hosts.js): a two-storey
// house of four sized walls a storey, three windows and a door (copied up with "Katı üste kopyala"); each change that
// makes a sized wall again, and the scene taken at once (as a lesson's compu3d:check takes it). Then in embeds: a
// lesson whose check passes when the ground storey is 3.2 m, its check scene, and the next frame starting from it; and
// the broken scene the live build handed on (tests/recut-broken.json) opened in a frame and in the full tool.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { page, sleep } from "./chrome.mjs";

const base = process.argv.slice(2).find(a => /^http/.test(a)) || "http://localhost:8095";
const broken = readFileSync(new URL("../recut-broken.json", import.meta.url), "utf8");
const HELP = `
  const SC = await import("/app/scene.js"), R = await import("/app/recipes.js");
  const settle = async (ed) => { await new Promise(r => setTimeout(r, 150)); for (let i = 0; ed.settling && i < 3000; i++) await new Promise(r => setTimeout(r, 10)); await new Promise(r => setTimeout(r, 300)); };
  // guests that have no hole in their host, by the JSON; walls with guests as bare as their sizes make them, in a scene
  const unlisted = (j) => { const by = new Map(j.objects.map(o => [o.id, o])); return j.objects.filter(g => g.host && g.void && !((by.get(g.host) || {}).cut || []).some(c => c.guest === g.id)).length; };
  const bare = (sc) => [...new Set(sc.objects.filter(g => g.host && g.void).map(g => g.host))].map(h => sc.objects.find(x => x.id === h)).filter(w => w && w.recipe && w.recipe.type === "wall").filter(w => { const b = R.make(w.recipe); return b.v.length === w.mesh.v.length && b.f.length === w.mesh.f.length; }).length;
`;
await page(async ({ run, send }) => {
  await send("Page.navigate", { url: base + "/?ui=tr" }); await sleep(3000);
  const ops = JSON.parse(await run(`await (async () => { ${HELP}
    const ed = compu3dTest.ed;
    let n = 0; const id = (k) => k + "_" + (++n);
    const st = { id: id("st"), name: "Zemin Kat", kind: "storey", color: "#888888", pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, type: id("t"), parent: "", made: "", elevation: 0, height: 300 };
    const P = [[0, 0], [1000, 0], [1000, 800], [0, 800]];
    const walls = P.map((a, i) => { const rc = { type: "wall", params: { path: [a, P[(i + 1) % 4]], thickness: 25, height: 280 } }; return { id: id("w"), name: "Duvar " + (i + 1), kind: "wall", color: "#cccccc", pos: [0, 0, 0], rot: [0, 0, 0], recipe: rc, mesh: R.make(rc), type: "tw", parent: st.id, made: "" }; });
    ed.replace({ unit: "m", objects: [st, ...walls] }); ed.enter(st.id); await settle(ed);
    for (const [t, p, at, r] of [["window", { width: 120, height: 120, sill: 90 }, [300, 0, 90], 0], ["window", { width: 120, height: 120, sill: 90 }, [700, 0, 90], 0], ["window", { width: 120, height: 120, sill: 90 }, [1000, 400, 90], 90], ["door", { width: 90, height: 210 }, [500, 800, 0], 180]]) { ed.placeItem(t, p, at, r); await settle(ed); }
    ed.enter(""); ed.copyStorey(st.id); await settle(ed);
    const house = SC.toJSON(ed.scene), out = {};
    const OPS = {
      storeyHeight: (Z, W) => ed.setStorey(Z.id, { height: 320 }),
      thicknessAll: (Z, W) => ed.setSized(W("Duvar 1").id, { thickness: 30 }, "all"),
      thicknessOne: (Z, W) => ed.setSized(W("Duvar 1").id, { thickness: 30 }, "one"),
      heightOne: (Z, W) => ed.setSized(W("Duvar 1").id, { height: 300 }),
      sizeMany: (Z, W) => ed.setSizeMany([W("Duvar 1").id, W("Duvar 2").id], { height: 290 }),
      recipeParams: (Z, W) => ed.setRecipeParams(W("Duvar 2").id, { height: 270 }),
      moveWall: (Z, W) => ed.moveBy([50, 0, 0], W("Duvar 2").id),
      undoRedo: (Z, W) => { ed.setStorey(Z.id, { height: 320 }); ed.undo(); ed.redo(); },
    };
    for (const [k, op] of Object.entries(OPS)) {
      ed.replace(SC.parse(house, {})); ed.enter(""); await settle(ed);
      const Z = ed.scene.objects.find(x => x.kind === "storey" && !x.elevation), W = (nm) => ed.scene.objects.find(x => x.name === nm && x.parent === Z.id);
      op(Z, W);
      out[k] = { unlisted: unlisted(SC.toJSON(ed.scene)), bare: bare(ed.scene) };
    }
    out.house = house;
    // the broken scene opened in the full tool: healed with nothing done
    ed.load(SC.parse(${JSON.stringify(broken)}, {})); await settle(ed); await new Promise(r => setTimeout(r, 1500));
    out.openedBroken = { unlisted: unlisted(SC.toJSON(ed.scene)), bare: bare(ed.scene), canUndo: ed.historyJSON().undo.length };
    return JSON.stringify(out);
  })()`));
  const house = ops.house; delete ops.house;
  console.log("changes, the scene at once:", JSON.stringify(ops));
  for (const [k, r] of Object.entries(ops)) { assert.equal(r.unlisted, 0, k); assert.equal(r.bare, 0, k); }
  assert.equal(ops.openedBroken.canUndo, 0, "healing is no step");

  // ---- embeds: a lesson's check scene, the next frame starting from it, and the broken scene in a frame
  await send("Page.navigate", { url: base + "/404.html" }); await sleep(800);
  const emb = JSON.parse(await run(`await (async () => { ${HELP}
    const house = ${JSON.stringify(house)}, o = {};
    document.body.innerHTML = ""; document.body.style.cssText = "display:block;margin:0;padding:0 20px;width:1000px;max-width:none";
    const s = document.createElement("script"); s.src = "${base}/embed.js"; s.setAttribute("data-live", "all"); document.head.appendChild(s); await new Promise(r => s.onload = r);
    const mk = (scene, check) => { const d = document.createElement("div"); d.className = "compu3d"; d.setAttribute("data-ui", "tr"); d.setAttribute("data-keep", ""); d.setAttribute("data-height", "560"); d.setAttribute("data-task", "Zemin katı 3,2 m yapın");
      const j = document.createElement("script"); j.type = "application/json"; j.setAttribute("data-scene", ""); j.textContent = JSON.stringify(scene); d.appendChild(j);
      const c = document.createElement("pre"); c.setAttribute("data-check", ""); c.textContent = check; d.appendChild(c); document.body.appendChild(d); window.compu3d.scan(); return d; };
    const frameOf = (d) => d.previousElementSibling && d.previousElementSibling.querySelector("iframe");
    const ready = async (d) => { for (let i = 0; i < 300; i++) { const f = frameOf(d), T = f && f.contentWindow && f.contentWindow.compu3dTest; if (T && T.ed.scene.objects.length > 5) return T; await new Promise(r => setTimeout(r, 50)); } throw new Error("no frame"); };
    // (the two "Duvar 1" together: 5.8 m high, 6.0 once the ground storey is 3.2 m)
    const ws = house.objects.filter(x => x.name === "Duvar 1"), H0 = Math.max(...ws.map(w => w.at[2] + w.recipe.params.height)) - Math.min(...ws.map(w => w.at[2]));
    const d1 = mk(house, 'height(Duvar "Duvar 1") >= ' + (H0 + 0.1).toFixed(2));
    let got = null; d1.addEventListener("compu3d:check", (e) => { if (e.detail.ok) got = e.detail.scene; });
    const T = await ready(d1); await new Promise(r => setTimeout(r, 300));
    const Z = T.ed.scene.objects.filter(x => x.kind === "storey").sort((a, b) => a.elevation - b.elevation)[0];
    T.ed.setStorey(Z.id, { height: Z.height + 20 });
    for (let i = 0; i < 200 && !got; i++) await new Promise(r => setTimeout(r, 25));
    o.check = got ? unlisted(got) : "none";
    const d2 = mk(got || house, "count = 0"), T2 = await ready(d2); await new Promise(r => setTimeout(r, 300));
    o.carried = bare(T2.ed.scene);
    const d3 = mk(${broken}, "count = 0"), T3 = await ready(d3);
    for (let i = 0; i < 100 && bare(T3.ed.scene); i++) await new Promise(r => setTimeout(r, 50));
    o.broken = bare(T3.ed.scene); o.brokenUndo = T3.ed.historyJSON().undo.length;
    d1.previousElementSibling.remove(); d2.previousElementSibling.remove();
    return JSON.stringify(o);
  })()`));
  console.log("embeds:", JSON.stringify(emb));
  assert.equal(emb.check, 0, "the check scene keeps its cut");
  assert.equal(emb.carried, 0, "the next frame has the holes");
  assert.equal(emb.broken, 0, "a broken scene heals in a frame");
  assert.equal(emb.brokenUndo, 0);

  // ---- the broken scene stored as a project of this browser: opened by ?p= (the engine not loaded yet) and by the
  // session with the engine loaded, it is healed on screen and written back healed (session.js healed); a whole one is
  // not written again
  await send("Page.navigate", { url: base + "/?ui=tr" }); await sleep(2500);
  const STORE = `const SC = await import("/app/scene.js"), ST = await import("/app/store.js"), store = await ST.openStore();
    const unlisted = (j) => { const by = new Map(j.objects.map(o => [o.id, o])); return j.objects.filter(g => g.host && g.void && !((by.get(g.host) || {}).cut || []).some(c => c.guest === g.id)).length; };`;
  const ids = JSON.parse(await run(`await (async () => { ${STORE} const a = await store.create("Kırık A", { scene: ${broken} }), b = await store.create("Kırık B", { scene: ${broken} }), c = await store.create("Sağlam", { scene: ${JSON.stringify(house)} }); return JSON.stringify([a.id, b.id, c.id]); })()`));
  const stored = (id) => run(`await (async () => { ${STORE} const x = await store.load(${JSON.stringify(id)}); return JSON.stringify({ here: unlisted(SC.toJSON(compu3dTest.ed.scene)), undo: compu3dTest.ed.historyJSON().undo.length, stored: unlisted(x.payload.scene), rev: x.rev }); })()`).then(JSON.parse);
  const kept = {};
  await send("Page.navigate", { url: base + "/?ui=tr&p=" + ids[0] }); await sleep(4000); kept.byAddress = await stored(ids[0]);
  await run(`await (async () => { const B = await import("/app/boolean.js"); await B.load(); await compu3dTest.app.ctx.project.open(${JSON.stringify(ids[1])}); })()`); await sleep(3500); kept.bySession = await stored(ids[1]);
  await send("Page.navigate", { url: base + "/?ui=tr&p=" + ids[2] }); await sleep(4000); kept.whole = await stored(ids[2]);
  await run(`await (async () => { ${STORE} for (const id of ${JSON.stringify(ids)}) await store.remove(id); })()`);
  console.log("stored projects:", JSON.stringify(kept));
  for (const k of ["byAddress", "bySession"]) { assert.equal(kept[k].here, 0, k); assert.equal(kept[k].undo, 0, k); assert.equal(kept[k].stored, 0, k + ": written back healed"); assert.equal(kept[k].rev, 2, k); }
  assert.equal(kept.whole.rev, 1, "a whole project is not written again");
});
console.log("recut ok");
