// node --experimental-websocket 3d/tests/bench/coats.mjs [http://localhost:8095]
// The coats follow an edit: after each everyday edit on the example house, what refreshCoats left must be what
// floorLayers makes for the whole building, in the same step, and an undo must bring the old back. Fails if not.
import assert from "node:assert/strict";
import { page, sleep } from "./chrome.mjs";

const base = process.argv.slice(2).find(a => /^http/.test(a)) || "http://localhost:8095";
await page(async ({ run, send }) => {
  await send("Page.navigate", { url: base + "/" }); await sleep(2500);
  await run(`await (async () => {
    const SC = await import("/app/scene.js"); window.M = await import("/app/mesh.js");
    window.ed = compu3dTest.ed; ed.replace(SC.parse(await (await fetch("/examples/iki-katli-ev.json")).json(), {})); ed.showSaved();
    window.settle = async () => { await new Promise(r => setTimeout(r, 30)); for (let i = 0; ed.settling && i < 800; i++) await new Promise(r => setTimeout(r, 10)); if (ed.settling) throw new Error("never settled"); };
    // every layer by its part, its room and its opening: how much of it there is, and where
    window.sum = () => { const r = {}; for (const o of ed.scene.objects) if (o.kind === "layer") { const p = ed.scene.objects.find(x => x.id === o.parent), k = [o.part, p ? p.name : "", (o.name.match(/\\(.*?\\)/) || [""])[0]].join("|"); (r[k] ||= []).push(Math.abs(M.volume(o.mesh))); } for (const k in r) r[k].sort((a, b) => a - b); return r; };
    window.diff = (A, B) => [...new Set([...Object.keys(A), ...Object.keys(B)])].filter(k => { const a = A[k] || [], b = B[k] || []; return a.length !== b.length || a.some((v, i) => Math.abs(v - b[i]) > 30 + v * 2e-5); });
    window.named = (n) => ed.scene.objects.find(o => o.name === n); window.first = (k) => ed.scene.objects.find(o => o.kind === k);
    window.move = (id, x) => { ed.select([id]); ed.moveBy([x, 0, 0]); };
    ed.on("coats", () => { window.failed = (window.failed || 0) + 1; });
    await ed.floorLayers(); await settle();
  })()`);
  const check = async (name, steps, edit) => {
    const r = JSON.parse(await run(`await (async () => {
      const before = sum(), h = ed.history.undo; ${edit}; await settle();
      const steps = ed.history.undo - h, got = sum(); await ed.floorLayers(); await settle(); const all = sum();
      ed.undo(); await settle(); const again = sum(); for (let i = 0; i < steps; i++) { ed.undo(); await settle(); }
      return JSON.stringify({ steps, wrong: diff(got, all), again: diff(got, again), back: steps > 0 ? diff(sum(), before) : [], moved: diff(before, got).length }); })()`));
    assert.deepEqual([r.steps, r.wrong, r.again, r.back], [steps, [], [], []], name);
    assert.ok(name.startsWith("nothing") ? !r.moved : r.moved, name + ": the coats changed");
    console.log("ok", name);
  };
  await check("a twin window's width, all of them", 1, `ed.setItemParams(ed.scene.objects.find(o => o.kind === "window" && ed.instancesOf(o) > 1).id, { width: 180 }, "all")`);
  await check("a window's height, only this", 1, `ed.setItemParams(first("window").id, { height: 100 }, "one")`);
  await check("a wall moved", 1, `move(named("Duvar 10").id, -20)`);
  await check("two edits, one on the heels of the other", 2, `move(named("Duvar 10").id, -10); ed.setItemParams(first("window").id, { height: 100 }, "one")`);
  await check("nothing: an edit undone before its coats", 0, `move(named("Duvar 10").id, -10); ed.undo()`);
  await check("undone before its coats, then redone", 1, `move(named("Duvar 10").id, -10); ed.undo(); ed.redo()`);
  await check("a window deleted", 1, `ed.select([first("window").id]); ed.deleteSelection()`);
  await check("an edit under a hidden storey", 3, `const up = ed.scene.objects.filter(o => o.kind === "storey")[1].id; ed.setHidden(up, true); ed.setItemParams(first("window").id, { height: 110 }, "one"); await settle(); ed.setHidden(up, false)`);
  // a cut that cannot be made: the old coats stay, and it is said
  const kept = JSON.parse(await run(`await (async () => {
    // (the page's own copy of the module, whatever its address)
    const src = performance.getEntriesByType("resource").map(e => e.name).find(n => /\\/boolean\\.js/.test(n)), w = await (await import(src)).load(), P = Object.getPrototypeOf(w.Manifold.cube([1, 1, 1])), real = P.subtract, was = sum();
    P.subtract = () => { throw new Error("no cut"); }; let r; try { r = await ed.refreshCoats([first("window").id]); } finally { P.subtract = real; }
    return JSON.stringify([r, diff(sum(), was), window.failed || 0, ed.settling, !document.querySelector(".c3-toast").hidden && !!document.querySelector(".c3-toast button")]); })()`));
  assert.deepEqual(kept, [false, [], 1, false, true], "the old coats kept, a notice with its button");
  console.log("ok a cut that cannot be made");
});
