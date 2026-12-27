// node --experimental-websocket 3d/tests/bench/bench.mjs [http://localhost:8095] [--edits=100]
// How long the everyday edits take on the example house, in a headless Chrome of its own (the dev server has
// to be running: php -S localhost:8095 3d/scripts/dev-router.php). For each: "shown", from the edit to the
// first frame that shows it; "done", to the end of the work it starts (openings cut again, plaster).
// Not a test: it prints, it does not fail. The numbers depend on the machine; compare two versions on one.
import { page, sleep } from "./chrome.mjs";

const base = process.argv.slice(2).find(a => /^http/.test(a)) || "http://localhost:8095";
const edits = Number((process.argv.find(a => a.startsWith("--edits=")) || "").slice(8)) || 0;
await page(async ({ run, send }) => {
  await send("Page.navigate", { url: base + "/" }); await sleep(2500);
  const load = await run(`await (async () => {
    const SC = await import("/app/scene.js"), j = await (await fetch("/examples/iki-katli-ev.json")).json(), t = performance.now();
    window.ed = compu3dTest.ed; ed.replace(SC.parse(j, {})); ed.showSaved(); return performance.now() - t; })()`);
  await sleep(4000);
  // an edit: its call, the first frame after it, the last frame after the last change (1,2 s of quiet ends it)
  await run(`window.frame = () => new Promise(r => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => r(performance.now()); c.port2.postMessage(0); }));
    window.timed = async (f) => {
      let last = 0, off = false; const seen = () => { if (!off) last = performance.now(); };
      ed.on("change", seen); ed.on("settled", seen);
      await frame(); const t0 = performance.now(); f(); const call = performance.now() - t0, shown = (await frame()) - t0;
      let end = shown, at = last;
      while (performance.now() - Math.max(last, t0 + end) < 1200 || ed.settling) { await new Promise(r => setTimeout(r, 20)); if (last !== at) { at = last; end = (await frame()) - t0; } }
      off = true; return { call, shown, done: end };
    }; 0`);
  const wall = `ed.scene.objects.find(o => o.name === "Duvar 10")`, win = `ed.scene.objects.find(o => o.kind === "window" && ed.instancesOf(o) > 1)`;
  const jobs = {
    "wall moved 10 cm": `ed.select([${wall}.id]); ed.moveBy([10, 0, 0])`,
    "its undo": `ed.undo()`,
    "window width 1,80 (twins)": `ed.setItemParams(${win}.id, { width: 180 }, "all")`,
    "that undo": `ed.undo()`,
    "a storey hidden": `ed.setHidden(ed.scene.objects.filter(o => o.kind === "storey")[1].id, true)`,
    "shown again": `ed.setHidden(ed.scene.objects.filter(o => o.kind === "storey")[1].id, false)`,
  };
  console.log(`example loaded in ${Math.round(load)} ms, ${await run("ed.scene.objects.length")} objects`);
  console.log("edit".padEnd(28) + "call".padStart(8) + "shown".padStart(8) + "done".padStart(8) + "   ms, the middle of 3");
  const got = {};
  for (let k = 0; k < 3; k++) for (const [name, code] of Object.entries(jobs)) (got[name] ||= []).push(await run(`await timed(() => { ${code} })`));
  for (const [name, r] of Object.entries(got)) console.log(name.padEnd(28) + ["call", "shown", "done"].map(k => String(Math.round(r.map(x => x[k]).sort((a, b) => a - b)[1])).padStart(8)).join(""));
  // a wall carried with the mouse: 40 moves, one every 16 ms; the frames that showed it somewhere new are counted
  const mouse = (type, px, py, buttons) => send("Input.dispatchMouseEvent", { type, x: px, y: py, button: type === "mouseMoved" && !buttons ? "none" : "left", buttons, clickCount: type === "mouseMoved" ? 0 : 1 });
  const carry = async (name, view) => {
    await run(`${view}; ed.select([${wall}.id]); ed.setTool("move"); 0`); await sleep(900);
    const [x, y] = await run(`(() => { const w = ${wall}, p = ed._screen([w.pos[0], w.pos[1] - 25, 285]), r = ed.canvas.getBoundingClientRect(); return [p.x + r.left, p.y + r.top]; })()`);
    const at = () => run(`${wall}.pos.join()`), was = await at();
    await mouse("mouseMoved", x, y, 0); await mouse("mousePressed", x, y, 1);
    await run(`window.seen = []; window.look = true; (function f(prev) { if (!look) return; const p = ${wall}.pos.join(); if (p !== prev) seen.push(performance.now()); requestAnimationFrame(() => f(p)); })(${wall}.pos.join()); 0`);
    const sent = [];
    for (let i = 1; i <= 40; i++) { sent.push(mouse("mouseMoved", x + i * 6, y + i * 3, 1)); await sleep(16); }
    await Promise.all(sent); await run("await frame()");
    const ts = await run(`look = false; seen.map((t, i) => i ? t - seen[i - 1] : 0).slice(1)`);
    const now = await at();
    await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await mouse("mouseReleased", x + 240, y + 120, 0);
    const mean = ts.reduce((a, b) => a + b, 0) / ts.length;
    console.log(`a wall carried ${name}, 40 moves: ${ts.length + 1} shown, ${Math.round(1000 / mean)} frames a second, slowest ${Math.round(Math.max(...ts))} ms${was === now ? " (IT DID NOT MOVE)" : ""}`);
  };
  const up = `ed.scene.objects.filter(o => o.kind === "storey")[1].id`;
  await carry("in the plan", `ed.enter(${wall}.parent); ed.setView("plan")`);
  await carry("in the perspective", `ed.enter(""); ed.setHidden(${up}, true); ed.setView("persp")`);
  await run(`ed.setHidden(${up}, false); 0`); await sleep(1500);
  if (edits) {
    const heap = async () => { await send("HeapProfiler.collectGarbage"); await send("HeapProfiler.collectGarbage"); const h = await send("Runtime.getHeapUsage"); return (h.usedSize + (h.backingStorageSize || 0)) / 1048576; };
    await run(`ed.setTool("select"); 0`); await send("HeapProfiler.enable"); const h0 = await heap();
    for (let i = 0; i < edits; i++) { await run(`ed.select([${wall}.id]); ed.moveBy([${i % 2 ? -10 : 10}, 0, 0]); 0`); await sleep(60); }
    await sleep(3000); const h1 = await heap();
    console.log(`${edits} edits: memory ${Math.round(h0)} -> ${Math.round(h1)} MB (+${Math.round(h1 - h0)})`);
  }
});
