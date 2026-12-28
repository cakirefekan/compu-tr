// node --experimental-websocket 3d/tests/bench/embedpanel.mjs [http://localhost:8095]
// A lesson's frame at its default height (embed.js: 500 px and the task strip), as learn.compu.tr reported two faults:
// the name field ("Ad") out of reach once something is selected, and the mouse wheel over the frame's side panel
// scrolling the lesson page instead of the panel. In a headless Chrome of its own, on a lesson-like page (the frames
// of this server, the page too) at 1280x800 and 390x844, with a one-line task (one scroll for the whole panel) and a
// two-line one (the tree and the properties scroll apart): something selected, its name field is in sight and
// clickable; the wheel over the properties scrolls them and, at their end, not the page; the wheel over the tree
// reaches the properties when the tree has nothing to scroll; another thing selected after scrolling down: its name
// field is in sight again. Exit 1 when a check fails.
import { page, sleep } from "./chrome.mjs";

const base = (process.argv.slice(2).find(a => /^http/.test(a)) || "http://localhost:8095").replace(/\/$/, "");
let failed = 0;
const ok = (c, what, more = "") => { console.log((c ? "ok   " : "FAIL ") + what + (more ? "  " + more : "")); if (!c) failed++; };
const TASKS = { short: "Kırmızı kutuyu seçin ve adını Masa yapın.", long: "Kırmızı kutuyu seçin. Sağdaki panelde adını Masa yapın, sonra yüksekliğini 3 m yapın ve Kontrol et düğmesine basarak görevin tamamlandığını görün; takılırsanız Baştan al." };

for (const [w, h, phone] of [[1280, 800, false], [390, 844, true]]) for (const [tag, task] of Object.entries(TASKS)) {
  await page(async ({ run, send }) => {
    const label = `${w}x${h} ${tag} task`;
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: phone });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.setItem("compu3d:tour", "1"); } catch (e) {}` });
    await send("Page.navigate", { url: base + "/404.html" }); await sleep(800);
    await run(`await (async () => {
      document.head.innerHTML = '<meta charset="utf-8">'; document.body.innerHTML = ""; document.body.style.cssText = "margin:0;font:17px/1.6 system-ui";
      const main = document.createElement("main"); main.style.cssText = "max-width:46rem;margin:0 auto;padding:${phone ? 12 : 24}px"; document.body.appendChild(main);
      const p = () => { const x = document.createElement("p"); x.textContent = "Ders metni. ".repeat(90); main.appendChild(x); };
      p();
      const d = document.createElement("div"); d.className = "compu3d"; d.setAttribute("data-ui", "tr"); d.setAttribute("data-tools", "select move"); d.setAttribute("data-task", ${JSON.stringify(task)});
      const j = document.createElement("script"); j.type = "application/json"; j.setAttribute("data-scene", "");
      j.textContent = JSON.stringify({ unit: "m", objects: [{ name: "Kutu", box: [2, 2, 2], color: "#dd3333" }, { name: "Silindir", cylinder: [1, 2], at: [4, 0, 0] }, { name: "Küre", sphere: 1, at: [-4, 0, 1] }] }); d.appendChild(j);
      const c = document.createElement("pre"); c.setAttribute("data-check", ""); c.textContent = "count(Masa) = 1"; d.appendChild(c); main.appendChild(d);
      p(); p();
      const s = document.createElement("script"); s.src = "${base}/embed.js"; document.head.appendChild(s); await new Promise(r => s.onload = r);
      window.FR = () => document.querySelector("iframe.compu3d-frame"); return true; })()`);
    await run(`document.querySelector(".compu3d-box, div.compu3d").scrollIntoView({ block: "center" }); true`);
    for (let i = 0; i < 150 && !(await run(`(() => { try { return FR().contentWindow.compu3dTest.ed.scene.objects.length === 3; } catch (e) { return false; } })()`)); i++) await sleep(150);
    await sleep(1500);
    const inner = await run(`FR().contentWindow.innerHeight`);
    // (a phone's frame shows the panel when its button is pressed)
    if (phone) await run(`(() => { const d = FR().contentDocument; if (d.querySelector(".c3").clientWidth <= 620) d.querySelector('[data-act="panel"]').click(); return true; })()`);
    const select = (name) => run(`await (async () => { const T = FR().contentWindow.compu3dTest; T.ed.select([T.ed.scene.objects.find(o => o.name === "${name}").id]); await new Promise(r => setTimeout(r, 400)); return true; })()`);
    // the name field: inside the frame and inside every box that clips it, and what a click at its middle would reach
    const nameField = () => run(`(() => { const f = FR(), d = f.contentDocument, n = d.querySelector('.c3-props [data-p="name"]'); if (!n) return { there: false };
      const r = n.getBoundingClientRect(); let vis = r.top >= 0 && r.bottom <= f.contentWindow.innerHeight;
      for (let e = n.parentElement; e && e !== d.body; e = e.parentElement) { const st = getComputedStyle(e); if (/auto|scroll|hidden/.test(st.overflowY)) { const b = e.getBoundingClientRect(); if (r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5) vis = false; } }
      const at = d.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { there: true, vis, hit: at === n, top: Math.round(r.top) }; })()`);
    // a point over a part of the panel, in the page's coordinates
    const over = (sel, dy = 30) => run(`(() => { const f = FR(), r = f.getBoundingClientRect(), b = f.contentDocument.querySelector("${sel}").getBoundingClientRect(); return { x: Math.round(r.left + b.left + b.width / 2), y: Math.round(r.top + Math.min(b.bottom - 10, b.top + ${dy})) }; })()`);
    const wheel = async (p, dy, n = 1) => { for (let i = 0; i < n; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p.x, y: p.y }); await send("Input.dispatchMouseEvent", { type: "mouseWheel", x: p.x, y: p.y, deltaX: 0, deltaY: dy }); await sleep(250); } };
    const scrolls = () => run(`JSON.stringify([...FR().contentDocument.querySelectorAll(".c3-panel, .c3-treebox, .c3-propbox")].map(e => Math.round(e.scrollTop)))`);
    const room = () => run(`[...FR().contentDocument.querySelectorAll(".c3-panel, .c3-treebox, .c3-propbox")].some(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight - e.clientHeight > 2)`);

    await select("Kutu");
    let nf = await nameField();
    ok(nf.there && nf.vis && nf.hit, label + ": a thing selected, its name field is in sight and clickable", JSON.stringify({ inner, ...nf }));
    // the wheel over the properties: they scroll, the page does not, not even past their end
    const y0 = await run(`scrollY`), s0 = await scrolls(), pr = await over(".c3-propbox", 120);
    await wheel(pr, 200);
    const s1 = await scrolls(), y1 = await run(`scrollY`);
    ok(!(await room()) || (s1 !== s0 && y1 === y0), label + ": the wheel over the properties scrolls them, not the page", `page ${y0}->${y1} panel ${s0}->${s1}`);
    await wheel(pr, 400, 6);
    ok(!(await room()) || (await run(`scrollY`)) === y0, label + ": past their end the page stays where it was", `page ${y0}->${await run(`scrollY`)}`);
    // another thing selected while scrolled down: its name field comes into sight
    await select("Silindir");
    nf = await nameField();
    ok(nf.there && nf.vis && nf.hit, label + ": another thing selected after scrolling down: its name field is in sight", JSON.stringify(nf));
    // the wheel over the tree (which has three rows: nothing of its own to scroll): the panel, not the page
    await run(`[...FR().contentDocument.querySelectorAll(".c3-panel, .c3-treebox, .c3-propbox")].forEach(e => e.scrollTop = 0); true`);
    const t0 = await scrolls(), yt = await run(`scrollY`);
    await wheel(await over(".c3-treebox", 20), 300, 2);
    ok(!(await room()) || ((await run(`scrollY`)) === yt && (await scrolls()) !== t0), label + ": the wheel over the tree scrolls the panel, not the page", `page ${yt}->${await run(`scrollY`)} panel ${t0}->${await scrolls()}`);
    // and over the 3D view the page still scrolls only as before (the view zooms): nothing asked of it here
  });
}
console.log(failed ? failed + " check(s) failed" : "embedpanel: all checks passed");
process.exit(failed ? 1 : 0);
