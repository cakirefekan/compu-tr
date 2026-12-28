// node --experimental-websocket 3d/tests/bench/glloss.mjs [http://localhost:8095]
// The 3D view's drawing context lost (a browser short of memory takes it back; WEBGL_lose_context stands in for it here),
// checked in a headless Chrome of its own (editor.js "gl", main.js, embed.js):
// - full tool, the example house: lost and given back, the view is drawn again by itself (no input) and looks as before;
//   lost for good, a notice offers to reload the view, and the reload brings the project and its undo steps back;
// - a lesson frame: lost for good, the page puts it away (the frame's picture and a button), a scroll does not load it
//   again, the button does, with the reader's change and its undo step;
// - a frame put away by a scroll lets its context go (compu3d:release) before it is removed.
// Exit 1 when a check fails.
import { page, sleep } from "./chrome.mjs";

const base = (process.argv.slice(2).find(a => /^http/.test(a)) || "http://localhost:8095").replace(/\/$/, "");
let failed = 0;
const ok = (c, what, more = "") => { console.log((c ? "ok   " : "FAIL ") + what + (more ? "  " + more : "")); if (!c) failed++; };
// (counts the draw calls of every WebGL context of the page and its frames)
const COUNT = `(() => { if (window.__draws != null) return; window.__draws = 0; for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!P) continue; for (const k of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) { const f = P.prototype[k]; if (f) P.prototype[k] = function (...a) { window.__draws++; return f.apply(this, a); }; } } })();
  try { localStorage.setItem("compu3d:tour", "1"); } catch (e) {}`;
// a picture of the view, in its own task (the drawing buffer is still there): its mean colour and how much it varies
const LOOK = `JSON.parse(await (async (ed) => { const url = ed.thumbnail(160); const img = new Image(); img.src = url; await img.decode(); const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let s = 0, s2 = 0, n = 0; for (let i = 0; i < d.length; i += 4) { const y = (d[i] + d[i + 1] + d[i + 2]) / 3; s += y; s2 += y * y; n++; } const m = s / n; return JSON.stringify({ mean: Math.round(m), sd: Math.round(Math.sqrt(Math.max(0, s2 / n - m * m))) }); })`;

await page(async ({ run, send }) => {
  await send("Page.addScriptToEvaluateOnNewDocument", { source: COUNT });
  const until = async (js, ms = 15000) => { for (let t = 0; t < ms; t += 100) { if (await run(js).catch(() => false)) return true; await sleep(100); } return false; };

  // ---- the full tool
  await send("Page.navigate", { url: base + "/?ui=tr" });
  await until(`!!window.compu3dTest`); await sleep(2500);   // (the session opens its project first)
  await run(`await (async () => { const SC = await import("/app/scene.js"); window.ed = compu3dTest.ed;
    window.settle = async () => { await new Promise(r => setTimeout(r, 100)); for (let i = 0; ed.settling && i < 3000; i++) await new Promise(r => setTimeout(r, 10)); await new Promise(r => setTimeout(r, 200)); };
    ed.replace(SC.parse(await (await fetch("/examples/iki-katli-ev.json", { cache: "no-store" })).json(), {})); ed.showSaved(); await settle();
    const st = ed.scene.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0))[0]; ed.setStorey(st.id, { height: 320 }); await settle();
    await compu3dTest.app.ctx.project.flush?.(); return true; })()`);
  await sleep(1500);
  console.log("     the house:", await run(`ed.scene.objects.length + " objects, " + ed.historyJSON(999).undo.length + " undo steps"`));
  const before = await run(`${LOOK}(ed))`);
  ok(before.sd > 8, "the house is drawn", JSON.stringify(before));
  await run(`window.__lose = ed.canvas.getContext("webgl2").getExtension("WEBGL_lose_context"); __lose.loseContext(); true`);
  ok(await until(`ed.glLost`, 2000), "lost: the editor knows");
  await run(`window.__d0 = __draws; __lose.restoreContext(); true`);
  ok(await until(`!ed.glLost && __draws > __d0`, 4000), "given back: drawn again with no input", await run(`(__draws - __d0) + " draw calls"`));
  await sleep(500);
  const after = await run(`${LOOK}(ed))`);
  ok(after.sd > 8 && Math.abs(after.mean - before.mean) < 6, "and it looks as before", JSON.stringify(after));
  // (lost for good, on a new project of two steps: a project opened with ed.replace keeps no steps over a reload, as
  // over a language change)
  await send("Page.navigate", { url: base + "/?ui=tr" });
  await until(`!!window.compu3dTest`); await sleep(2500);
  await run(`await (async () => { window.ed = compu3dTest.ed; ed.select([ed.scene.objects[0].id]); const c = ed.selectedCentre();
    for (const dx of [1, 2]) { ed.moveSelectionTo([c[0] + dx, c[1], c[2]]); await new Promise(r => setTimeout(r, 300)); }
    await compu3dTest.app.ctx.project.flush?.(); return true; })()`);
  const pos = await run(`ed.scene.objects[0].pos.join()`), undo = await run(`ed.historyJSON(999).undo.length`);
  await run(`ed.canvas.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext(); true`);
  ok(await until(`(() => { const t = document.querySelector(".c3-toast"); return t && !t.hidden && !!t.querySelector("button"); })()`, 6000), "lost for good: a notice with a way out", await run(`document.querySelector(".c3-toast").textContent`));
  await run(`document.querySelector(".c3-toast button").click(); true`);
  await sleep(2500);
  ok(await until(`!!(window.compu3dTest && compu3dTest.ed.scene.objects[0] && compu3dTest.ed.scene.objects[0].pos.join() === ${JSON.stringify(pos)} && !compu3dTest.ed.glLost)`, 20000), "reloaded: the project is back", pos);
  await sleep(1500);
  const u2 = await run(`compu3dTest.ed.historyJSON(999).undo.length`);
  ok(undo >= 2 && u2 === undo, "and its undo steps", u2 + " of " + undo);
  ok(await run(`compu3dTest.ed.canvas.getContext("webgl2").isContextLost() === false && __draws > 0`), "and a new view drawn");

  // ---- a lesson frame
  await send("Page.navigate", { url: base + "/404.html" }); await sleep(800);
  await run(`await (async () => {
    document.body.innerHTML = ""; document.body.style.cssText = "margin:0;padding:0 20px;width:1000px";
    const pad = () => { const p = document.createElement("div"); p.style.height = "2600px"; document.body.appendChild(p); };
    const mk = () => { const d = document.createElement("div"); d.className = "compu3d"; d.setAttribute("data-ui", "tr"); d.setAttribute("data-height", "600"); d.setAttribute("data-task", "Kutuyu taşıyın.");
      const j = document.createElement("script"); j.type = "application/json"; j.setAttribute("data-scene", ""); j.textContent = JSON.stringify({ unit: "m", objects: [{ name: "Kutu", box: [2, 2, 1] }, { name: "Kutu 2", box: [1, 1, 1], at: [3, 0, 0] }] }); d.appendChild(j);
      const c = document.createElement("pre"); c.setAttribute("data-check", ""); c.textContent = "count = 9"; d.appendChild(c); document.body.appendChild(d); };
    mk(); pad(); mk(); pad(); mk(); pad(); mk(); pad();
    const s = document.createElement("script"); s.src = "${base}/embed.js"; s.setAttribute("data-live", "1"); document.head.appendChild(s); await new Promise(r => s.onload = r);
    scrollTo(0, 0); return true; })()`);
  const frame0 = `document.querySelectorAll(".compu3d-box")[0].querySelector("iframe")`;
  ok(await until(`(() => { const f = ${frame0}; const T = f && f.contentWindow.compu3dTest; return !!(T && T.ed.scene.objects.length >= 2 && T.ed.canvas.width > 0); })()`, 20000), "the first frame is loaded");
  await sleep(1200);
  await run(`await (async () => { const T = ${frame0}.contentWindow.compu3dTest; T.ed.select([T.ed.scene.objects[0].id]); const c = T.ed.selectedCentre(); T.ed.moveSelectionTo([c[0] + 1, c[1], c[2]]); await new Promise(r => setTimeout(r, 400)); return true; })()`);
  const moved = await run(`${frame0}.contentWindow.compu3dTest.ed.scene.objects[0].pos.join()`);
  await run(`window.__flose = ${frame0}.contentWindow.compu3dTest.ed.canvas.getContext("webgl2").getExtension("WEBGL_lose_context"); __flose.loseContext(); true`);
  ok(await until(`!document.querySelectorAll(".compu3d-box")[0].querySelector("iframe:not([style*='none'])") && !!document.querySelector(".compu3d-box .compu3d-placeholder button")`, 8000), "lost for good in a frame: put away, a button in its place");
  await run(`scrollTo(0, 10); true`); await sleep(400); await run(`scrollTo(0, 0); true`); await sleep(1500);
  ok(await run(`!document.querySelectorAll(".compu3d-box")[0].querySelector("iframe:not([style*='none'])")`), "a scroll does not load it again");
  await run(`document.querySelectorAll(".compu3d-box")[0].querySelector(".compu3d-placeholder button").click(); true`);
  ok(await until(`(() => { const f = ${frame0}; const T = f && f.contentWindow && f.contentWindow.compu3dTest; return !!(T && T.ed.scene.objects.length >= 2 && T.ed.historyJSON().undo.length > 0); })()`, 20000), "the button loads it, with the reader's work");
  ok(await run(`${frame0}.contentWindow.compu3dTest.ed.scene.objects[0].pos.join()`) === moved, "the change is there", moved);
  await sleep(1000);
  const fresh = await run(`${LOOK}(${frame0}.contentWindow.compu3dTest.ed))`);
  ok(fresh.sd > 3, "and drawn", JSON.stringify(fresh));

  // ---- a frame put away by a scroll lets its context go first
  await run(`window.__fgl = ${frame0}.contentWindow.compu3dTest.ed.canvas.getContext("webgl2"); true`);
  const gone = JSON.parse(await run(`await (async () => { const box = document.querySelectorAll(".compu3d-box")[0], f = box.querySelector("iframe");
    document.querySelectorAll(".compu3d-box")[2].scrollIntoView();
    for (let i = 0; i < 800; i++) { if (__fgl.isContextLost()) return JSON.stringify({ lost: true, same: box.querySelector("iframe") === f, hidden: !!f && f.style.display === "none", ms: i * 10 }); await new Promise(r => setTimeout(r, 10)); }
    return JSON.stringify({ lost: false }); })()`));
  ok(gone.lost && gone.same && gone.hidden, "a frame scrolled away lets its context go first (told, while still in the page)", JSON.stringify(gone));
  ok(await until(`!document.querySelectorAll(".compu3d-box")[0].querySelector("iframe")`, 4000), "and is removed");
  ok(await until(`!!document.querySelectorAll(".compu3d-box")[0].querySelector(".compu3d-placeholder")`, 1000), "its placeholder in its place");
});
console.log(failed ? failed + " failed" : "all ok");
process.exit(failed ? 1 : 0);
