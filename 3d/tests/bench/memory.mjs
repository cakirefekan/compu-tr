// node --experimental-websocket 3d/tests/bench/memory.mjs [http://localhost:8095] [--dpr=2] [--edits=10] [--json=out.json]
// How much memory the tool and its embeds take, to be watched from one release to the next (Safari closed a lesson page
// when the Mac ran short of memory: see README, "Bellek"). In a headless Chrome of its own at 1440x900 and the given
// devicePixelRatio: the full tool empty, with the example house and after some storey-height changes; a lesson page with
// one frame 700 px tall (a two-storey house with sized walls, windows and a door); a page of six such frames scrolled
// through twice and back. It prints, for each: the JS heap after a forced GC, the WebGL drawing buffer (its size, MSAA
// or not, and its bytes as estimated: glmeter.js), the textures, buffers and renderbuffers made and not deleted, the
// WebAssembly memory, the undo steps, the frames loaded, and the resident memory of Chrome's processes (ps). Where the
// page changes its language in place (i18n-live.js), also the house after --langs=10 changes there and back, with the
// callbacks held, the elements and the listeners (none may grow: langcheck.mjs asserts it).
// Numbers only: nothing is asserted (the context-loss check is glloss.mjs).
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { page, sleep } from "./chrome.mjs";

const arg = (k, d) => { const a = process.argv.find(x => x.startsWith("--" + k + "=")); return a ? a.slice(k.length + 3) : d; };
const base = (process.argv.slice(2).find(a => /^http/.test(a)) || "http://localhost:8095").replace(/\/$/, "");
const DPR = Number(arg("dpr", 2)), EDITS = Number(arg("edits", 10)), LANGS = Number(arg("langs", 10)), JSON_OUT = arg("json", "");
const METER = readFileSync(new URL("./glmeter.js", import.meta.url), "utf8");
const NOTOUR = `try { localStorage.setItem("compu3d:tour", "1"); } catch (e) {}`;
const rows = [];

await page(async ({ run, send, pid }) => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: DPR, mobile: false });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: METER + "\n" + NOTOUR });
  await send("HeapProfiler.enable");
  const rss = () => {
    const o = {};
    for (const l of execFileSync("ps", ["-axo", "pid=,ppid=,rss=,command="], { encoding: "utf8" }).split("\n")) {
      const m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/.exec(l);
      if (!m || (Number(m[1]) !== pid && Number(m[2]) !== pid)) continue;
      const t = Number(m[1]) === pid ? "browser" : (/--type=([\w-]+)/.exec(m[4]) || [])[1] || "other";
      o[t] = (o[t] || 0) + Math.round(Number(m[3]) / 1024);
    }
    return o;
  };
  const heap = async () => { await send("HeapProfiler.collectGarbage"); await sleep(250); await send("HeapProfiler.collectGarbage"); const h = await send("Runtime.getHeapUsage"); const d = await send("Memory.getDOMCounters").catch(() => ({})); return { heapMB: Math.round(h.usedSize / 1048576 * 10) / 10, docs: d.documents }; };
  const fmtCtx = (c) => c.map(x => `${x.W}x${x.H}${x.aa ? " msaa" : ""}${x.lost ? " lost" : ""} ${x.fbMB}MB`).join(", ");
  const say = (tag, r) => { rows.push({ tag, ...r }); console.log(tag.padEnd(34), Object.entries(r).map(([k, v]) => k + " " + (typeof v === "object" ? JSON.stringify(v) : v)).join(" | ")); };

  // ---- the full tool
  await send("Page.navigate", { url: base + "/?ui=tr" });
  for (let i = 0; i < 100; i++) { await sleep(150); if (await run(`!!window.compu3dTest`).catch(() => false)) break; }
  await sleep(1500);
  const tool = async (tag) => {
    const h = await heap();
    const g = JSON.parse(await run(`JSON.stringify((() => { const r = __gl.report(), ed = compu3dTest.ed; return { r, undo: ed.historyJSON(9999).undo.length, objs: ed.scene.objects.length }; })())`));
    say(tag, { heapMB: h.heapMB, canvas: fmtCtx(g.r.ctx), texMB: g.r.texMB, bufMB: g.r.bufMB, rbMB: g.r.rbMB, gpuEstMB: g.r.gpuMB, wasmMB: g.r.wasmMB, undo: g.undo, objects: g.objs, rssMB: rss() });
  };
  await tool("tool: empty");
  await run(`await (async () => {
    const SC = await import("/app/scene.js"); window.ed = compu3dTest.ed;
    window.settle = async () => { await new Promise(r => setTimeout(r, 100)); for (let i = 0; ed.settling && i < 3000; i++) await new Promise(r => setTimeout(r, 10)); await new Promise(r => setTimeout(r, 200)); };
    ed.replace(SC.parse(await (await fetch("/examples/iki-katli-ev.json", { cache: "no-store" })).json(), {})); ed.showSaved(); await settle();
  })()`);
  await sleep(1500);
  await tool("tool: example house");
  for (let i = 0; i < EDITS; i++) await run(`await (async () => { const st = ed.scene.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0))[0]; ed.setStorey(st.id, { height: ${i % 2 ? 300 : 320} }); await settle(); })()`);
  await sleep(1000);
  await tool(`tool: +${EDITS} storey heights`);
  // (compu3d:langlive: for an older page that still reloaded while a module could not follow; ignored now)
  if (LANGS > 0 && await run(`!!(compu3dTest.I && compu3dTest.app.ctx.setLang)`)) {
    const els = () => run(`({ subs: compu3dTest.I.subscribers(), els: document.getElementsByTagName("*").length })`);
    await run(`localStorage.setItem("compu3d:langlive", "1"); true`);
    const e0 = await els(), d0 = await send("Memory.getDOMCounters").catch(() => ({}));
    let ms = 0; for (let i = 0; i < LANGS; i++) { ms = Math.max(ms, (await run(`compu3dTest.app.ctx.setLang("${["en", "tr"][i % 2]}"); compu3dTest.lastLang`)).ms); await sleep(50); }
    if (LANGS % 2) await run(`compu3dTest.app.ctx.setLang("tr"); true`);
    await sleep(500); await run(`localStorage.removeItem("compu3d:langlive"); true`);
    const e1 = await els(), d1 = await send("Memory.getDOMCounters").catch(() => ({}));
    await tool(`tool: +${LANGS} language changes`);
    say("  (the changes)", { slowestMs: Math.round(ms), callbacks: e0.subs + " -> " + e1.subs, elements: e0.els + " -> " + e1.els, listeners: d0.jsEventListeners + " -> " + d1.jsEventListeners });
  }

  // ---- a lesson's scene (as the lesson "Ölçü değişir" has: two storeys of four sized walls, three windows, a door)
  const lesson = await run(`await (async () => {
    const R = await import("/app/recipes.js"), SC = await import("/app/scene.js"); const ed = compu3dTest.ed;
    let n = 0; const id = (k) => k + "_" + (++n);
    const st = { id: id("st"), name: "Zemin Kat", kind: "storey", color: "#888888", pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, type: id("t"), parent: "", made: "", elevation: 0, height: 300 };
    const P = [[0, 0], [1000, 0], [1000, 800], [0, 800]];
    const walls = P.map((a, i) => { const rc = { type: "wall", params: { path: [a, P[(i + 1) % 4]], thickness: 25, height: 280 } }; return { id: id("w"), name: "Duvar " + (i + 1), kind: "wall", color: "#cccccc", pos: [0, 0, 0], rot: [0, 0, 0], recipe: rc, mesh: R.make(rc), type: "tw", parent: st.id, made: "" }; });
    ed.replace({ unit: "m", objects: [st, ...walls] }); ed.enter(st.id); await settle();
    for (const [t, p, at, r] of [["window", { width: 120, height: 120, sill: 90 }, [300, 0, 90], 0], ["window", { width: 120, height: 120, sill: 90 }, [700, 0, 90], 0], ["window", { width: 120, height: 120, sill: 90 }, [1000, 400, 90], 90], ["door", { width: 90, height: 210 }, [500, 800, 0], 180]]) { ed.placeItem(t, p, at, r); await settle(); }
    ed.enter(""); ed.copyStorey(st.id); await settle();
    return JSON.stringify(SC.toLinkJSON(ed.scene));
  })()`);

  // ---- lesson pages (the frames are of this server; the page is too, as on a site that serves both)
  const PAGE = (n, live) => `await (async () => {
    document.head.innerHTML = '<meta charset="utf-8">'; document.body.innerHTML = ""; document.body.style.cssText = "margin:0;font:17px/1.6 system-ui";
    const main = document.createElement("main"); main.style.cssText = "max-width:860px;margin:0 auto;padding:24px"; document.body.appendChild(main);
    const scene = ${JSON.stringify(lesson)};
    for (let i = 0; i < ${n}; i++) {
      const p = document.createElement("p"); p.textContent = "Bir duvarın ölçüsü değiştiğinde pencereler ve kapılar onunla birlikte gelir. ".repeat(14); main.appendChild(p);
      const d = document.createElement("div"); d.className = "compu3d"; d.setAttribute("data-ui", "tr"); d.setAttribute("data-height", "700"); d.setAttribute("data-task", "Zemin katın yüksekliğini 3,2 m yapın.");
      const j = document.createElement("script"); j.type = "application/json"; j.setAttribute("data-scene", ""); j.textContent = scene; d.appendChild(j);
      const c = document.createElement("pre"); c.setAttribute("data-check", ""); c.textContent = "count = 0"; d.appendChild(c); main.appendChild(d);
    }
    const s = document.createElement("script"); s.src = "${base}/embed.js"; ${live ? `s.setAttribute("data-live", "${live}");` : ""} document.head.appendChild(s); await new Promise(r => s.onload = r);
    return true;
  })()`;
  const frames = async () => JSON.parse(await run(`JSON.stringify([...document.querySelectorAll("iframe.compu3d-frame")].map(f => { try { const w = f.contentWindow; return w.__gl ? { ...w.__gl.report(), ready: !!(w.compu3dTest && w.compu3dTest.ed.scene.objects.length > 5) } : { ready: false }; } catch (e) { return { ready: false }; } }))`));
  const settled = async (min) => { for (let i = 0; i < 200; i++) { const f = await frames(); if (f.length >= min && f.every(x => x.ready)) return f; await sleep(150); } return frames(); };
  const lessonRow = async (tag, f) => {
    const h = await heap();
    say(tag, { heapMB: h.heapMB, docs: h.docs, frames: f.length, canvas: f.map(x => fmtCtx(x.ctx || [])).join(" / "), gpuEstMB: Math.round(f.reduce((a, x) => a + (x.gpuMB || 0), 0) * 10) / 10, wasmMB: f.reduce((a, x) => a + (x.wasmMB || 0), 0), rssMB: rss() });
  };
  await send("Page.navigate", { url: base + "/404.html" }); await sleep(800);
  await lessonRow("blank page", []);
  await run(PAGE(1)); await run(`document.querySelector(".compu3d-box").scrollIntoView(); true`);
  await settled(1); await sleep(3000);
  await lessonRow("lesson: one frame (700 px)", await frames());

  await send("Page.navigate", { url: base + "/404.html" }); await sleep(800);
  await run(PAGE(6));
  const H = await run(`document.documentElement.scrollHeight`);
  let most = 0, mostGpu = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < H; y += 700) {
      await run(`scrollTo(0, ${y}); true`); await sleep(1800);
      const f = await frames(); most = Math.max(most, f.length); mostGpu = Math.max(mostGpu, f.reduce((a, x) => a + (x.gpuMB || 0), 0));
    }
    await run(`scrollTo(0, 0); true`); await sleep(2500);
  }
  await sleep(3000);
  const f6 = await frames();
  await lessonRow("six frames: scrolled twice, at top", f6);
  say("six frames: while scrolling", { mostFrames: most, mostGpuEstMB: Math.round(mostGpu * 10) / 10, liveAtTop: await run(`window.compu3d.live()`) });
});
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(rows, null, 1));
