// node --experimental-websocket 3d/tests/bench/langcheck.mjs http://localhost:8095 [folder for the pictures]
// The language changed in the settings keeps the reader's place (main.js, keep.js), checked in a headless Chrome of its
// own with real clicks and keys (the two <select>s, the language and the walls' view, are set by script: a headless
// browser cannot open their list). At 1440x900 and 390x844: the example house, three things deleted, Plan, into
// 1. Kat, the walls' view Kaba / Raw, a wall selected, Listeler on its second tab, the view panned and zoomed;
// TR -> EN -> TR, each time all as before, then Cmd+Z brings the three things back one by one. Also: a blank project
// in the dark theme with the view turned, ?ui=en in the address, a running job (asked first), and a record that is
// not this page's (too old, another project) left alone. Exit 1 when a check fails.
import { page, sleep } from "./chrome.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

// (the first visit's tour would open over the page: this check is not about it)
const NOTOUR = `try { localStorage.setItem("compu3d:tour", "1"); sessionStorage.removeItem("compu3d:tour-resume"); } catch (e) {}`;
const base = (process.argv[2] || "http://localhost:8095").replace(/\/$/, ""), out = process.argv[3] || "";
if (out) mkdirSync(out, { recursive: true });
let failed = 0;
const ok = (c, what, more = "") => { console.log((c ? "ok   " : "FAIL ") + what + (more ? "  " + more : "")); if (!c) failed++; };

// (an evaluation sent while the page reloads may never be answered: given up after a while)
const within = (p, ms, what) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("no answer: " + what)), ms))]);
function kit(cdp) {
  const send = cdp.send, run = (js, ms = 30000) => within(cdp.run(js), ms, String(js).slice(0, 60));
  const shot = async (name) => { if (!out) return; const s = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(out, name + ".png"), Buffer.from(s.data, "base64")); };
  const box = (js) => run(`(() => { const el = ${js}; if (!el || !el.getClientRects().length) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  const clickAt = async (x, y, modifiers = 0) => {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, modifiers });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1, modifiers });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1, modifiers });
    await sleep(200);
  };
  const click = async (js) => { const b = await box(js); if (!b) throw new Error("not on the page: " + js); await clickAt(b.x, b.y); };
  const drag = async (x0, y0, x1, y1, button = "left") => {
    const bs = { left: 1, right: 2 }[button];
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x0, y: y0 });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: x0, y: y0, button, buttons: bs, clickCount: 1 });
    for (let i = 1; i <= 12; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x0 + (x1 - x0) * i / 12, y: y0 + (y1 - y0) * i / 12, button, buttons: bs }); await sleep(16); }
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: x1, y: y1, button, buttons: 0, clickCount: 1 }); await sleep(250);
  };
  const wheel = async (x, y, dy) => { await send("Input.dispatchMouseEvent", { type: "mouseWheel", x, y, deltaX: 0, deltaY: dy }); await sleep(250); };
  const key = async (k, modifiers = 0) => {
    const codes = { Delete: 46, Escape: 27, z: 90 }, c = codes[k], code = k.length === 1 ? "Key" + k.toUpperCase() : k;
    await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code, windowsVirtualKeyCode: c, modifiers });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: c, modifiers });
    await sleep(250);
  };
  // (a page of the browser's own may come up over ours, which then runs as a hidden tab: closed, ours in front)
  const front = async () => { try { const t = await within(send("Target.getTargets"), 3000, "targets"); for (const x of t.targetInfos) if (x.type === "page" && x.url.startsWith("chrome://")) await send("Target.closeTarget", { targetId: x.targetId }).catch(() => { }); await within(send("Page.bringToFront"), 3000, "front"); } catch { /* not now */ } };
  const until = async (js, ms = 20000) => { const t0 = Date.now(); for (let i = 0; ; i++) { if (i % 20 === 19) await front(); try { if (await run(js, 3000)) return Date.now() - t0; } catch { /* reloading */ } if (Date.now() - t0 > ms) return -1; await sleep(50); } };
  // what is kept, as the page has it
  const state = () => run(`(() => { const { app, ed } = compu3dTest, v = ed.captureView(), p = app.ctx.project?.current || {};
    return { view: v.view, cam: v.cam, section: v.section, cutZ: v.cutZ ?? null, wallView: ed.wallView, phase: ed.phase, inside: ed.inside, sel: ed.selection.map(s => s.id), mode: ed.mode, tool: ed.tool,
      dock: app.ctx.dock.current, tab: document.querySelector("[data-lst-tab][aria-selected=true]")?.dataset.lstTab || "", undo: ed.historyJSON(99).undo.length, redo: ed.historyJSON(99).redo.length,
      n: ed.scene.objects.length, kind: p.kind, id: p.id, note: p.note ? p.note.key : "", lang: document.documentElement.lang, theme: document.documentElement.dataset.theme, restoring: document.documentElement.classList.contains("c3-restoring"),
      saved: p.state, url: location.pathname + location.search }; })()`);
  // the language, from the settings menu: the menu opened by a click, the <select> set by script
  const switchTo = async (lang) => {
    await front();
    ok(await run(`document.visibilityState`) === "visible", "the page is in front before the switch");
    await click(`document.querySelector('[data-act="settings"]')`);
    await run(`localStorage.setItem("__t0", Date.now()); const s = document.querySelector('.c3-menu select[data-set="lang"]'); s.value = "${lang}"; s.dispatchEvent(new Event("change", { bubbles: true })); true`);
    await sleep(300);
    const t = await until(`document.documentElement.lang === "${lang}" && window.compu3dTest && !document.documentElement.classList.contains("c3-restoring") && compu3dTest.app.ctx.ready !== undefined`);
    await sleep(600);
    const took = await run(`Date.now() - Number(localStorage.getItem("__t0"))`);
    return { t, took };
  };
  const errors = () => run(`JSON.parse(localStorage.getItem("__errs") || "[]")`);
  return { run, front, shot, box, clickAt, click, drag, wheel, key, until, state, switchTo, errors };
}
// console errors and uncaught faults of every page and frame, kept in localStorage (the page reloads)
const CATCH = `(() => { const keep = (m) => { try { const l = JSON.parse(localStorage.getItem("__errs") || "[]"); l.push(location.pathname + ": " + String(m).slice(0, 300)); localStorage.setItem("__errs", JSON.stringify(l)); } catch { } };
  const e0 = console.error; console.error = (...a) => { keep(a.map(x => x && x.stack || x).join(" ")); e0.apply(console, a); };
  addEventListener("error", (e) => keep(e.message)); addEventListener("unhandledrejection", (e) => keep(e.reason && e.reason.stack || e.reason)); })()`;

const same = (a, b, eps = 0.5) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) <= eps);
function compare(a, b, label) {
  ok(b.lang !== a.lang || label.includes("same"), label + ": the language changed", a.lang + " -> " + b.lang);
  ok(b.view === a.view, label + ": view", a.view + " / " + b.view);
  ok(b.cam.type === a.cam.type && same(b.cam.pos, a.cam.pos) && same(b.cam.target, a.cam.target) && Math.abs((b.cam.half || 0) - (a.cam.half || 0)) < 0.5, label + ": camera", JSON.stringify(b.cam));
  ok(JSON.stringify(b.section) === JSON.stringify(a.section) && b.cutZ === a.cutZ, label + ": section");
  ok(b.wallView === a.wallView, label + ": walls' view", b.wallView);
  ok(b.phase === a.phase, label + ": phase");
  ok(b.inside === a.inside, label + ": inside", b.inside);
  ok(b.sel.join() === a.sel.join() && b.mode === a.mode, label + ": selection", b.sel.join());
  ok(b.tool === a.tool, label + ": tool", b.tool);
  ok(b.dock === a.dock && b.tab === a.tab, label + ": panel", b.dock + " " + b.tab);
  ok(b.undo === a.undo && b.redo === a.redo, label + ": undo steps", b.undo + "/" + b.redo);
  ok(b.n === a.n && (b.id === a.id || (a.kind === "fresh" && b.kind === "fresh")), label + ": the same project", a.kind === "fresh" ? "(a blank page has a new id at each start)" : "");
  ok(b.kind === a.kind && !b.note, label + ": not 'open in another tab', no message", b.kind + " " + b.note);
  ok(b.theme === a.theme, label + ": theme");
}

// ---------- the example house, real clicks ----------
async function house({ w, h, phone }) {
  const tag = phone ? "phone" : "desk";
  await page(async (cdp) => {
    const K = kit(cdp), { send } = cdp, run = K.run;
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: !!phone });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: CATCH }); await send("Page.addScriptToEvaluateOnNewDocument", { source: NOTOUR });
    await send("Page.navigate", { url: base + "/" }); await K.until(`window.compu3dTest && document.querySelector(".c3-prj-card, .c3-start, button")`);
    await sleep(1500);
    await run(`localStorage.setItem("compu3d:lang", "tr"); localStorage.setItem("compu3d:tour", "1"); true`); await send("Page.reload"); await K.until(`window.compu3dTest`); await sleep(2000);
    await K.click(`document.querySelector('[data-card="example"]')`);
    await K.until(`compu3dTest.ed.scene.objects.length > 100`); await sleep(2500);
    const ed = `compu3dTest.ed`, scr = (js) => run(`(() => { const r = ${ed}.canvas.getBoundingClientRect(), p = ${ed}._screen(${js}); return { x: r.left + p.x, y: r.top + p.y }; })()`);
    // three plants deleted, each a step (clicked in the view, Delete)
    const plants = await run(`${ed}.scene.objects.filter(o => o.kind === "plant").map(o => o.id)`), gone = [];
    for (const id of plants) for (const up of [450, 250, 60]) {
      if (gone.length === 3 || gone.includes(id)) break;
      const p = await scr(`(() => { const o = ${ed}.scene.objects.find(x => x.id === "${id}"); return [o.pos[0], o.pos[1], (o.pos[2] || 0) + ${up}]; })()`);
      if (phone ? p.x < 15 || p.y < 130 || p.x > w - 15 || p.y > h - 120 : p.x < 140 || p.y < 100 || p.x > w - 300 || p.y > h - 60) continue;
      await K.clickAt(p.x, p.y);
      // (whatever one thing the click took: a plant, or what stands in front of it on a narrow screen)
      const picked = await run(`${ed}.selection.length === 1 && ${ed}.mode === "object" ? ${ed}.selection[0].id : ""`);
      if (!picked || gone.includes(picked)) continue;
      const n0 = await run(`${ed}.historyJSON(99).undo.length`);
      await K.key("Delete");
      if (await run(`${ed}.historyJSON(99).undo.length`) > n0) gone.push(picked);
    }
    ok(gone.length === 3 && (await K.state()).undo === 3, tag + ": three things deleted with clicks and Delete", gone.join());
    // Plan, into 1. Kat (the storey chosen in the tree or the summary), the walls' view, a wall of it selected
    await K.key("Escape");
    await K.click(`document.querySelector('[data-view="plan"]')`); await sleep(500);
    if (phone) await run(`compu3dTest.app.ctx.goStorey("st1"); true`);   // (a phone shows neither the tree nor the summary beside the view)
    else await K.click(`[...document.querySelectorAll(".c3-propbox button, .c3-propbox [role=button]")].find(b => /^\\s*1\\. Kat/.test(b.textContent))`);
    await sleep(600);
    await run(`const s = document.querySelector(".c3-wallview"); s.value = "raw"; s.dispatchEvent(new Event("change", { bubbles: true })); true`);
    await sleep(500);
    const wall = await run(`${ed}.scene.objects.filter(o => o.kind === "wall" && o.parent === "st1").map(o => o.id)`);
    for (const id of wall) {
      const p = await scr(`(() => { const o = ${ed}.scene.objects.find(x => x.id === "${id}"), v = o.mesh.v.map(q => [q[0] + o.pos[0], q[1] + o.pos[1]]); const c = v.reduce((a, q) => [a[0] + q[0] / v.length, a[1] + q[1] / v.length], [0, 0]); return [c[0], c[1], 420]; })()`);
      await K.clickAt(p.x, p.y);
      if ((await run(`${ed}.selection.map(s => s.id).join()`)) === id) break;
    }
    const picked = await run(`${ed}.selection.map(s => (${ed}.scene.objects.find(o => o.id === s.id) || {}).kind).join()`);
    ok(picked === "wall", tag + ": a wall of 1. Kat selected by a click in the plan", picked);
    // Listeler on its second tab (on a phone: from the steps menu)
    if (phone) {
      await K.click(`document.querySelector('[data-sheet="steps"]')`); await sleep(500);
      const b = await K.box(`[...document.querySelectorAll("button, [role=menuitem], a")].find(b => b.getClientRects().length && /Listeler/.test(b.textContent) && !b.closest(".c3-route"))`);
      ok(!!b, tag + ": Listeler in the phone's steps sheet");
      if (b) await K.clickAt(b.x, b.y); else await run(`compu3dTest.app.ctx.dock.open("lists"); true`);
    }
    else await K.click(`document.querySelector('[data-dock="lists"]')`);
    await sleep(800);
    await K.click(`document.querySelectorAll("[data-lst-tab]")[1]`); await sleep(800);
    // the view moved: panned (right drag) and zoomed (the wheel); a plan does not turn
    const c = await run(`(() => { const r = ${ed}.canvas.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 3 }; })()`);
    await K.drag(c.x, c.y, c.x + 60, c.y + 30, "right"); await K.wheel(c.x, c.y, -240);
    const s0 = await K.state();
    ok(s0.view === "plan" && s0.inside === "st1" && s0.wallView === "raw" && s0.dock === "lists" && s0.tab && s0.tab !== "rooms", tag + ": the place before", JSON.stringify({ v: s0.view, i: s0.inside, w: s0.wallView, d: s0.dock, t: s0.tab }));
    await K.shot(tag + "-0-before");
    const a = await K.switchTo("en");
    ok(a.t >= 0, tag + ": TR -> EN reloaded and back in its place (no dialog held it)", "in " + a.took + " ms");
    const s1 = await K.state(); await K.shot(tag + "-1-en");
    compare(s0, s1, tag + " TR->EN");
    const b = await K.switchTo("tr");
    ok(b.t >= 0, tag + ": EN -> TR", "in " + b.took + " ms");
    const s2 = await K.state(); await K.shot(tag + "-2-tr");
    compare(s1, s2, tag + " EN->TR");
    // the three deletions undone one by one (Cmd+Z in the view)
    await K.clickAt(c.x, h - 20 > c.y ? c.y : c.y).catch(() => { });
    await K.key("Escape");
    await K.front(); const ns = [];
    for (let i = 0; i < 3; i++) { await K.key("z", 4); ns.push(await run(`${ed}.scene.objects.length`)); }
    const back = await run(`${JSON.stringify(gone)}.map(id => ${ed}.scene.objects.some(o => o.id === id))`);
    ok(ns[0] > s2.n && ns[1] > ns[0] && ns[2] > ns[1] && back.every(Boolean), tag + ": Cmd+Z brings the three back one by one", [s2.n, ...ns].join(" -> "));
    const errs = await K.errors();
    ok(!errs.length, tag + ": no console errors", errs.slice(0, 3).join(" | "));
  });
}

// ---------- a blank project in the dark theme, turned; ?ui=en; a job running; a record that is not this page's ----------
async function others() {
  await page(async (cdp) => {
    const K = kit(cdp), { send } = cdp, run = K.run;
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: CATCH }); await send("Page.addScriptToEvaluateOnNewDocument", { source: NOTOUR });
    await send("Page.navigate", { url: base + "/" }); await K.until(`window.compu3dTest`); await sleep(1500);
    await run(`localStorage.setItem("compu3d:theme", "dark"); localStorage.setItem("compu3d:lang", "en"); localStorage.setItem("compu3d:tour", "1"); true`);
    await send("Page.reload"); await K.until(`window.compu3dTest`); await sleep(2500);
    await K.click(`document.querySelector(".c3-prj-card .c3-mini, .c3-card [data-close], [aria-label=Close]")`).catch(() => { });
    // turned with a drag, a section from the section tool's typed height, the grid on
    const c = await run(`(() => { const r = compu3dTest.ed.canvas.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    await K.drag(c.x - 80, c.y, c.x + 60, c.y - 40);
    const s0 = await K.state();
    ok(s0.theme === "dark" && s0.kind === "fresh", "blank: a blank page in the dark theme", s0.kind + " " + s0.theme);
    const a = await K.switchTo("tr"); const s1 = await K.state(); await K.shot("blank-1-tr");
    ok(a.t >= 0, "blank: EN -> TR", a.took + " ms");
    compare(s0, s1, "blank EN->TR");
    // ?ui=en in the address: it wins over the stored choice; switching in the menu writes the new one into the address
    await send("Page.navigate", { url: base + "/?ui=en" }); await K.until(`window.compu3dTest && document.documentElement.lang === "en"`); await sleep(1500);
    ok((await K.state()).lang === "en", "?ui=en: English although Türkçe is stored");
    const b = await K.switchTo("tr"); const s2 = await K.state();
    ok(b.t >= 0 && s2.lang === "tr" && /[?&]ui=tr\b/.test(s2.url), "?ui=en: Türkçe chosen -> the address says ui=tr", s2.url);
    // a video or a PDF being made: asked first; "no" keeps the language and the job
    await run(`window.__asked = 0; window.confirm = () => { window.__asked++; return false; }; compu3dTest.app.ctx.busy.push(() => "video"); true`);
    await K.click(`document.querySelector('[data-act="settings"]')`);
    await run(`const s = document.querySelector('.c3-menu select[data-set="lang"]'); s.value = "en"; s.dispatchEvent(new Event("change", { bubbles: true })); true`);
    await sleep(1500);
    const kept = await run(`({ asked: window.__asked, lang: document.documentElement.lang, stored: localStorage.getItem("compu3d:lang"), menu: document.querySelector('.c3-menu select[data-set="lang"]')?.value || "" })`);
    ok(kept.asked === 1 && kept.lang === "tr" && kept.stored === "tr" && (kept.menu === "tr" || kept.menu === ""), "a job running: asked, 'no' keeps all", JSON.stringify(kept));
    // records that are not this page's: too old, another project: left alone (and taken away)
    const id = (await K.state()).id;
    await run(`sessionStorage.setItem("compu3d:keep", JSON.stringify({ v: 1, at: Date.now() - 60e3, project: { id: "${id}", kind: "fresh" }, lang: "tr", state: { inside: "zzz", dock: "lists" } })); true`);
    await send("Page.reload"); await K.until(`window.compu3dTest && !document.documentElement.classList.contains("c3-restoring")`); await sleep(2000);
    let s = await K.state(); ok(s.dock === "" && !(await run(`sessionStorage.getItem("compu3d:keep")`)), "a record too old: not used, and gone", s.dock);
    await run(`sessionStorage.setItem("compu3d:keep", JSON.stringify({ v: 1, at: Date.now(), project: { id: "another", kind: "own" }, lang: "tr", state: { dock: "lists" } })); true`);
    await send("Page.reload"); await K.until(`window.compu3dTest && !document.documentElement.classList.contains("c3-restoring")`); await sleep(2000);
    s = await K.state(); ok(s.dock === "", "a record of another project: not used", s.dock);
    // a frame (/embed/) never takes one meant for the full tool
    await run(`sessionStorage.setItem("compu3d:keep", JSON.stringify({ v: 1, at: Date.now(), project: { id: "", kind: "fresh" }, lang: "tr", state: { dock: "lists" } })); true`);
    await send("Page.navigate", { url: base + "/embed/?ui=en" }); await K.until(`window.compu3dTest`); await sleep(2000);
    ok(!!(await run(`sessionStorage.getItem("compu3d:keep")`)) && !(await run(`document.documentElement.classList.contains("c3-restoring")`)), "a frame leaves the record alone");
    await run(`sessionStorage.removeItem("compu3d:keep"); true`);
    const errs = await K.errors();
    ok(!errs.length, "others: no console errors", errs.slice(0, 3).join(" | "));
  });
}

// ---------- the frame and the two lesson pages share the code: they load, with no console errors ----------
async function pages() {
  await page(async (cdp) => {
    const K = kit(cdp), { send } = cdp, run = K.run;
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: CATCH }); await send("Page.addScriptToEvaluateOnNewDocument", { source: NOTOUR });
    for (const path of ["/embed/", "/__tests/dersler.html?origin=" + base, "/__tests/mimari.html?origin=" + base]) {
      await send("Page.navigate", { url: base + path }); await sleep(500); await run(`localStorage.removeItem("__errs"); true`).catch(() => { });
      await send("Page.reload"); await sleep(6000); await K.front();
      const r = await run(`({ frames: document.querySelectorAll("iframe").length, live: [...document.querySelectorAll("iframe")].filter(f => { try { return !!f.contentWindow.compu3dTest; } catch { return false; } }).length, tool: !!window.compu3dTest })`);
      const errs = await K.errors();
      ok((path === "/embed/" ? r.tool : r.frames > 0 && r.live > 0) && !errs.length, path + ": loads, no console errors", JSON.stringify(r) + " " + errs.slice(0, 3).join(" | "));
    }
  });
}

await house({ w: 1440, h: 900 });
await house({ w: 390, h: 844, phone: true });
await others();
await pages();
console.log(failed ? failed + " failed" : "all passed");
process.exit(failed ? 1 : 0);
