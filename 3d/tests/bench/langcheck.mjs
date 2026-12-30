// node --experimental-websocket 3d/tests/bench/langcheck.mjs http://localhost:8095 [folder for the pictures]
// The language changed in the settings keeps the reader's place (main.js, keep.js), checked in a headless Chrome of its
// own with real clicks and keys (the two <select>s, the language and the walls' view, are set by script: a headless
// browser cannot open their list). At 1440x900 and 390x844: the example house, three things deleted, Plan, into
// 1. Kat, the walls' view Kaba / Raw, a wall selected, Listeler on its second tab, the view panned and zoomed;
// TR -> EN -> TR, each time all as before, then Cmd+Z brings the three things back one by one. Also: a blank project
// in the dark theme with the view turned, ?ui=en in the address, a running job (asked first), and a record that is
// not this page's (too old, another project) left alone.
// In place (i18n-live.js; there is no reload for a language: main.js): the
// same house at both sizes with no reload (a mark on window and performance.timeOrigin survive), each change under
// 300 ms, and no word of the old language left in what can be seen (stale.mjs; the words of a module that cannot
// follow yet are listed, not failed: docs/live-language.md). Then: ten changes leave no callbacks, elements or heap
// behind; an open menu (the settings, the library with its search) stays open in the new words, the focus where it was;
// a toast of words that follow follows, one of plain words goes; a job running is not asked about and goes on; ?ui=
// in the address follows. The panels and dialogs of the checks, lists, command search and film (docs/live-language.md,
// group B), each open with a state of its own: open still after the change, that state kept, no old word, nothing held
// once closed. groupC: the same with the sheets (a sheet open on its stage), the hand-in (a folder being written)
// and the tour open. Exit 1 when a check fails. groupD: a wall being drawn. LANGCHECK_ONLY=a, b, c or d runs that part alone.
import { page, sleep } from "./chrome.mjs";
import { STALE, split } from "./stale.mjs";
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
// the words of the other language on the page, after a change in place: failed for the shell and live modules, listed
// for the pending ones
// (lists: what lists the others' words, the command search: a word of a module that cannot follow yet is that module's)
async function noStale(run, from, to, tag, { lists = false } = {}) {
  const r = await run(`await (${STALE(from, to)}).then(x => JSON.stringify(x), e => "ERR " + e.message)`);
  if (typeof r !== "string" || r.startsWith("ERR")) { ok(false, tag + ": the old words could be looked for", String(r)); return; }
  const parsed = JSON.parse(r), { words, nodes } = parsed, pend = await run(`compu3dTest.I.pending()`);
  const found = lists ? parsed.found.map(f => (pend.includes(f.owner) ? { ...f, dom: f.owner } : f)) : parsed.found, { stale, waiting } = split(found, pend);
  ok(words > 500 && nodes > 30 && stale.length === 0, tag + ": no word of the old language left (" + words + " words, " + nodes + " texts)", stale.slice(0, 6).map(f => f.text + " [" + (f.dom || f.owner) + "/" + f.owner + " " + f.where + "]").join(" | "));
  const by = {}; for (const f of waiting) by[f.dom || f.owner] = (by[f.dom || f.owner] || 0) + 1;
  if (waiting.length) console.log("info " + tag + ": still in the old language, modules not yet live: " + Object.entries(by).map(([k, n]) => k + " " + n).join(", "));
}
// the page as it was: not reloaded since the mark
const MARK = `(() => { window.__c3mark = window.__c3mark || Math.random(); return { mark: window.__c3mark, origin: performance.timeOrigin }; })()`;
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
    await K.shot(tag.replace(" ", "-") + "-0-before");
    const m0 = await run(MARK);
    const inPlace = async (label) => {
      const m = await run(MARK), l = await run(`compu3dTest.lastLang`);
      ok(m.mark === m0.mark && m.origin === m0.origin, tag + ": " + label + " in place, the page not reloaded");
      ok(l && l.changed && l.ms < 300, tag + ": " + label + " took under 300 ms", l ? Math.round(l.ms) + " ms, " + l.ran + " callbacks" : "no record");
    };
    const a = await K.switchTo("en");
    ok(a.t >= 0, tag + ": TR -> EN " + "changed" + " and back in its place (no dialog held it)", "in " + a.took + " ms");
    await inPlace("TR -> EN");
    const s1 = await K.state(); await K.shot(tag.replace(" ", "-") + "-1-en");
    compare(s0, s1, tag + " TR->EN");
    await noStale(run, "tr", "en", tag + " TR->EN");
    const b = await K.switchTo("tr");
    ok(b.t >= 0, tag + ": EN -> TR", "in " + b.took + " ms");
    await inPlace("EN -> TR");
    const s2 = await K.state(); await K.shot(tag.replace(" ", "-") + "-2-tr");
    compare(s1, s2, tag + " EN->TR");
    await noStale(run, "en", "tr", tag + " EN->TR");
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
    const b0 = await run(MARK);
    const a = await K.switchTo("tr"); const s1 = await K.state(); await K.shot("blank-1-tr");
    const b1 = await run(MARK);
    ok(b1.mark === b0.mark && b1.origin === b0.origin, "blank: EN -> TR with no reload");
    ok(a.t >= 0, "blank: EN -> TR", a.took + " ms");
    compare(s0, s1, "blank EN->TR");
    // ?ui=en in the address: it wins over the stored choice; switching in the menu writes the new one into the address
    await send("Page.navigate", { url: base + "/?ui=en" }); await K.until(`window.compu3dTest && document.documentElement.lang === "en"`); await sleep(1500);
    ok((await K.state()).lang === "en", "?ui=en: English although Türkçe is stored");
    const b = await K.switchTo("tr"); const s2 = await K.state();
    ok(b.t >= 0 && s2.lang === "tr" && /[?&]ui=tr\b/.test(s2.url), "?ui=en: Türkçe chosen -> the address says ui=tr", s2.url);
    // a video or a PDF being made: not asked about (nothing stops it, no reload), the language changes, the job goes on
    const j0 = await run(MARK);
    await run(`window.__asked = 0; window.confirm = () => { window.__asked++; return false; }; compu3dTest.app.ctx.busy.push(() => "video"); true`);
    await K.click(`document.querySelector('[data-act="settings"]')`);
    await run(`const s = document.querySelector('.c3-menu select[data-set="lang"]'); s.value = "en"; s.dispatchEvent(new Event("change", { bubbles: true })); true`);
    await sleep(1500);
    const kept = await run(`({ asked: window.__asked, lang: document.documentElement.lang, stored: localStorage.getItem("compu3d:lang"), jobs: compu3dTest.app.busyJobs().length })`), j1 = await run(MARK);
    ok(kept.asked === 0 && kept.lang === "en" && kept.stored === "en" && kept.jobs === 1 && j1.mark === j0.mark, "a job running: not asked about, the language changed in place, the job goes on", JSON.stringify(kept));
    await K.key("Escape");
    await run(`compu3dTest.app.ctx.busy.length = 0; true`);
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

// ---------- in place: what changing the language leaves behind, open menus, toasts, a job, the address ----------
async function inPlace() {
  await page(async (cdp) => {
    const K = kit(cdp), { send } = cdp, run = K.run;
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: CATCH }); await send("Page.addScriptToEvaluateOnNewDocument", { source: NOTOUR });
    await send("HeapProfiler.enable");
    await send("Page.navigate", { url: base + "/" }); await K.until(`window.compu3dTest`); await sleep(1000);
    await run(`localStorage.setItem("compu3d:lang", "tr"); localStorage.removeItem("__errs"); true`);
    await send("Page.reload"); await K.until(`window.compu3dTest && compu3dTest.app.ctx.ready`); await sleep(1500);
    await K.click(`document.querySelector('[data-card="example"]')`); await K.until(`compu3dTest.ed.scene.objects.length > 100`); await sleep(2500);
    const m0 = await run(MARK);
    const flip = (v) => run(`compu3dTest.app.ctx.setLang("${v}"); compu3dTest.lastLang`);
    const count = async () => { await send("HeapProfiler.collectGarbage"); await sleep(150); await send("HeapProfiler.collectGarbage"); const hp = await send("Runtime.getHeapUsage"), d = await send("Memory.getDOMCounters"); return { ...(await run(`({ subs: compu3dTest.I.subscribers(), els: document.getElementsByTagName("*").length })`)), heap: hp.usedSize / 1048576, nodes: d.nodes, listeners: d.jsEventListeners }; };
    // ten changes there and back: after the first round, nothing more is held
    await flip("en"); await flip("tr"); await sleep(300);
    const c0 = await count(), took = [];
    for (let i = 0; i < 10; i++) { took.push((await flip(i % 2 ? "tr" : "en")).ms); await sleep(30); }
    await sleep(300); const c1 = await count();
    ok(c1.subs === c0.subs && c1.els === c0.els, "in place: ten changes leave no callbacks or elements behind", JSON.stringify({ subs: [c0.subs, c1.subs], els: [c0.els, c1.els] }));
    ok(c1.listeners <= c0.listeners + 5 && c1.nodes <= c0.nodes * 1.05 + 200, "in place: and no listeners or nodes", JSON.stringify({ listeners: [c0.listeners, c1.listeners], nodes: [c0.nodes, c1.nodes] }));
    ok(c1.heap < c0.heap + 3, "in place: the heap does not grow", c0.heap.toFixed(1) + " -> " + c1.heap.toFixed(1) + " MB");
    ok(Math.max(...took) < 300, "in place: every change under 300 ms", took.map(Math.round).join(" "));
    // the settings menu open, its language select focused: still open in the other language, the focus kept there
    await K.click(`document.querySelector('[data-act="settings"]')`);
    await run(`const s = document.querySelector('.c3-menu select[data-set="lang"]'); s.focus(); s.value = "en"; s.dispatchEvent(new Event("change", { bubbles: true })); true`); await sleep(400);
    const st = await run(`(() => { const m = document.querySelector(".c3-menu"), s = m.querySelector('select[data-set="lang"]'); return { open: !m.hidden, value: s && s.value, focus: document.activeElement === s, label: m.querySelector("label")?.firstChild?.nodeValue.trim(), lang: document.documentElement.lang }; })()`);
    ok(st.open && st.value === "en" && st.focus && st.lang === "en" && st.label === "Unit", "in place: the settings stay open, in English, the focus on the language", JSON.stringify(st));
    await noStale(run, "tr", "en", "in place, the settings open");
    await K.key("Escape");
    // the library open with a search typed: open still, the search kept and run again on the other language's names
    // (a Turkish word finds nothing among the English ones: the "none" line says so)
    await run(`compu3dTest.app.ctx.setLang("tr"); true`); await sleep(200);
    await K.click(`document.querySelector('.c3-tools [data-act="draw"]:not([hidden])') || document.querySelector('.c3-tools [data-act="library"]')`); await sleep(300);
    if (await run(`!!document.querySelector('.c3-drawmenu:not([hidden]) [data-act="library"]')`)) await K.click(`document.querySelector('.c3-drawmenu [data-act="library"]')`);
    await sleep(300);
    await run(`const i = document.querySelector(".c3-lib input"); i.value = "kapı"; i.dispatchEvent(new Event("input", { bubbles: true })); true`);
    const l0 = await run(`[...document.querySelectorAll(".c3-lib [data-item]:not([hidden])")].map(b => b.dataset.item).join()`);
    await run(`compu3dTest.app.ctx.setLang("en"); true`); await sleep(300);
    const l1 = await run(`({ open: !document.querySelector(".c3-lib").hidden, find: document.querySelector(".c3-lib input")?.value, items: [...document.querySelectorAll(".c3-lib [data-item]:not([hidden])")].map(b => b.dataset.item).join(), none: !document.querySelector(".c3-lib [data-none]").hidden, head: document.querySelector(".c3-lib > b")?.textContent })`);
    await run(`const i = document.querySelector(".c3-lib input"); i.value = "door"; i.dispatchEvent(new Event("input", { bubbles: true })); true`);
    const l2 = await run(`[...document.querySelectorAll(".c3-lib [data-item]:not([hidden])")].map(b => b.dataset.item).join()`);
    ok(/door/.test(l0) && l1.open && l1.find === "kapı" && !l1.items && l1.none && l1.head === "Library" && /door/.test(l2), "in place: the library stays open with its search, run again on the English names", JSON.stringify({ l0, ...l1, l2 }));
    await K.key("Escape");
    // toasts: one of words that follow follows; one of plain words goes
    await run(`compu3dTest.app.toast(() => document.documentElement.lang === "tr" ? "Türkçe söz" : "English words", { tone: "warn", ms: 20000, action: { label: () => document.documentElement.lang === "tr" ? "Düğme" : "Button", run() { } } }); compu3dTest.app.ctx.setLang("tr"); true`); await sleep(200);
    const t1 = await run(`({ shown: !document.querySelector(".c3-toast").hidden, text: document.querySelector(".c3-toast span").textContent, btn: document.querySelector(".c3-toast button")?.textContent })`);
    ok(t1.shown && t1.text === "Türkçe söz" && t1.btn === "Düğme", "in place: a toast of words that follow, follows", JSON.stringify(t1));
    await run(`compu3dTest.app.toast("Plain words", { ms: 20000 }); compu3dTest.app.ctx.setLang("en"); true`); await sleep(200);
    ok(await run(`document.querySelector(".c3-toast").hidden`), "in place: a toast of plain words goes");
    // a job running: not asked about (nothing stops it), the language changes, the job is still there
    await run(`window.__asked = 0; window.confirm = () => { window.__asked++; return false; }; compu3dTest.app.ctx.busy.push(() => "video"); true`);
    await K.click(`document.querySelector('[data-act="settings"]')`);
    await run(`const s = document.querySelector('.c3-menu select[data-set="lang"]'); s.value = "tr"; s.dispatchEvent(new Event("change", { bubbles: true })); true`); await sleep(400);
    const j = await run(`({ asked: window.__asked, lang: document.documentElement.lang, stored: localStorage.getItem("compu3d:lang"), jobs: compu3dTest.app.busyJobs().length })`);
    ok(j.asked === 0 && j.lang === "tr" && j.stored === "tr" && j.jobs === 1, "in place: a job running is not asked about and goes on", JSON.stringify(j));
    await K.key("Escape");
    await run(`compu3dTest.app.ctx.busy.length = 0; true`);
    // ?ui=en in the address: the change writes the new language there, still in place
    await send("Page.navigate", { url: base + "/?ui=en" }); await K.until(`window.compu3dTest && compu3dTest.app.ctx.ready && document.documentElement.lang === "en"`); await sleep(1500);
    const m1 = await run(MARK); await flip("tr"); await sleep(200);
    const u = await run(`({ url: location.search, lang: document.documentElement.lang })`), m2 = await run(MARK);
    ok(u.lang === "tr" && /[?&]ui=tr\b/.test(u.url) && m2.mark === m1.mark, "in place: ?ui=en becomes ui=tr, no reload", JSON.stringify(u));
    ok(m0.mark !== m1.mark, "(the mark is the page's: a navigation makes a new one)");
    const errs = await K.errors();
    ok(!errs.length, "in place: no console errors", errs.slice(0, 3).join(" | "));
  });
}

// ---------- in place: the project, the set-up, the tree, the views and the right-click menu, open as they change ----------
// (group A of docs/live-language.md: project.js, setup.js, outliner.js, views.js, context.js, editor.js) Each state is
// opened, the language changed, and then: no word of the old language, what was open still open, a field being typed
// still holding its text and the focus, and the page not reloaded
async function openParts() {
  await page(async (cdp) => {
    const K = kit(cdp), { send } = cdp, run = K.run, type = (t) => send("Input.insertText", { text: t });
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: CATCH }); await send("Page.addScriptToEvaluateOnNewDocument", { source: NOTOUR });
    await send("Page.navigate", { url: base + "/" }); await K.until(`window.compu3dTest`); await sleep(1000);
    await run(`localStorage.setItem("compu3d:lang", "tr"); localStorage.removeItem("__errs"); true`);
    await send("Page.reload"); await K.until(`window.compu3dTest && compu3dTest.app.ctx.ready`); await sleep(1500);
    const flip = (v) => run(`compu3dTest.app.ctx.setLang("${v}"); compu3dTest.lastLang`);
    const m0 = await run(MARK), subs0 = await run(`compu3dTest.I.subscribers()`);
    // the card of an empty page, the keyboard on one of its choices
    await run(`document.querySelector('.c3-prj-card [data-card="blank"]')?.focus(); true`);
    await flip("en"); await sleep(200);
    const c = await run(`(() => { const k = document.querySelector(".c3-prj-card"); return { shown: !!k && !k.hidden, head: k?.querySelector("h2")?.textContent, focus: document.activeElement?.dataset.card || "", aria: k?.getAttribute("aria-label") }; })()`);
    ok(c.shown && c.head === "New project" && c.aria === "New project" && c.focus === "blank", "in place, A: the empty page's card in English, the focus on the same choice", JSON.stringify(c));
    await noStale(run, "tr", "en", "in place, A: the card");
    await flip("tr");
    await K.click(`document.querySelector('[data-card="example"]')`); await K.until(`compu3dTest.ed.scene.objects.length > 100`); await sleep(2500);
    // Proje › Proje bilgileri, a field half typed (not left yet: not saved), Projelerim under it
    await run(`compu3dTest.app.ctx.openProject("info", ["owner"]); true`); await sleep(400);
    await run(`const i = document.querySelector('[data-f="owner"]'); i.focus(); i.value = ""; true`); await type("Ayşe Y");
    const u0 = await run(`document.activeElement.__kept = 1; compu3dTest.ed.historyJSON(99).undo.length`);
    await flip("en"); await sleep(300);
    const p = await run(`(() => { const a = document.activeElement, b = document.querySelector(".c3-prj"); return { dock: compu3dTest.app.ctx.dock.current, same: a?.__kept === 1, f: a?.dataset.f, v: a?.value, more: !!a?.closest("details.c3-prj-more")?.open, heads: [...b.querySelectorAll("summary h3")].map(h => h.textContent).join("|"), cmd: compu3dTest.app.ctx.commands.find(x => x.id === "project.new")?.title, undo: compu3dTest.ed.historyJSON(99).undo.length }; })()`);
    ok(p.dock === "project" && p.same && p.f === "owner" && p.v === "Ayşe Y" && p.more && /Project information/.test(p.heads) && /My projects/.test(p.heads) && p.cmd === "New project" && p.undo === u0, "in place, A: Proje stays open, the field typed is the same field, with its text and the focus, nothing saved by the change", JSON.stringify(p));
    await noStale(run, "tr", "en", "in place, A: the project panel");
    // Yeni bina kur, a number typed in it
    await flip("tr"); await run(`document.activeElement.blur(); compu3dTest.app.ctx.openProject("setup"); true`); await sleep(400);
    await run(`const i = document.querySelector('[data-s="storeys"]'); i.focus(); i.select(); true`); await type("3");
    await run(`const i = document.querySelector('[data-s="storeys"]'); i.__kept = 1; i.dispatchEvent(new Event("input", { bubbles: true })); true`);
    await flip("en"); await sleep(200);
    const s = await run(`(() => { const a = document.activeElement, f = a?.closest(".c3-set2"); return { s: a?.dataset.s, same: a?.__kept === 1, v: a?.value, legend: f?.querySelector("legend")?.textContent, open: !!f?.closest("details")?.open }; })()`);
    ok(s.s === "storeys" && s.same && s.v === "3" && s.legend === "Plot and zoning" && s.open, "in place, A: Set up a building, open, in English, the number typed kept with the focus", JSON.stringify(s));
    await noStale(run, "tr", "en", "in place, A: setting up a building");
    // a dialog open (delete a project: asked, never done here)
    await flip("tr"); await run(`compu3dTest.app.ctx.openProject("mine"); true`); await sleep(500);
    await K.click(`document.querySelector('.c3-prj-list [data-prj="remove"]')`); await sleep(200);
    await flip("en"); await sleep(100);
    const d = await run(`(() => { const g = document.querySelector("dialog.c3-prj-dlg[open]"); return { open: !!g, text: g?.querySelector("p")?.textContent, focus: document.activeElement?.dataset.dlg, b: [...(g?.querySelectorAll("button") || [])].map(x => x.textContent).join("|") }; })()`);
    ok(d.open && /^Delete "/.test(d.text) && d.b === "Cancel|Delete" && d.focus === "", "in place, A: the dialog stays open in English, the focus on Cancel", JSON.stringify(d));
    await noStale(run, "tr", "en", "in place, A: the dialog");
    await K.click(`document.querySelector('dialog.c3-prj-dlg [data-dlg=""]')`);
    ok(await run(`!document.querySelector("dialog.c3-prj-dlg") && compu3dTest.ed.scene.objects.length > 100`), "in place, A: the dialog closes with Cancel, the project still there");
    await run(`compu3dTest.app.ctx.dock.close(); true`); await sleep(200);
    // Görünümler, a view's name being typed; then Göster, with a filter on (its chip)
    await flip("tr"); await K.click(`document.querySelector('[data-vw="views"]')`); await K.click(`document.querySelector('[data-vwpop="views"] [data-v="save"]')`); await sleep(200);
    await run(`const i = document.querySelector('[data-vwpop="views"] input'); i.value = ""; i.focus(); true`); await type("Ön cephe");
    await flip("en"); await sleep(100);
    const v = await run(`(() => { const p = document.querySelector('[data-vwpop="views"]'), a = document.activeElement; return { open: !p.hidden, input: a?.tagName === "INPUT" && p.contains(a), v: a?.value, save: p.querySelector('[data-v="save"]')?.textContent, btn: document.querySelector('[data-vw="views"] span')?.textContent }; })()`);
    ok(v.open && v.input && v.v === "Ön cephe" && /Save/.test(v.save) && v.btn === "Views", "in place, A: Views stays open, the name being typed kept with the focus", JSON.stringify(v));
    await noStale(run, "tr", "en", "in place, A: Views");
    await K.key("Escape"); await K.key("Escape");
    await run(`compu3dTest.ed.setViewFilter({ cats: ["walls", "roof"] }); true`); await sleep(200);
    await K.click(`document.querySelector('[data-vw="show"]')`); await flip("tr"); await sleep(200);
    const sh = await run(`(() => { const p = document.querySelector('[data-vwpop="show"]'); return { open: !p.hidden, head: p.querySelector("b")?.textContent, chip: document.querySelector(".c3-vwchips [data-v=chip]")?.textContent }; })()`);
    ok(sh.open && sh.head === "Kategoriler" && /Duvarlar/.test(sh.chip || ""), "in place, A: Show stays open in Turkish, the filter's chip in Turkish", JSON.stringify(sh));
    await noStale(run, "en", "tr", "in place, A: Show and the chips");
    await K.key("Escape"); await run(`compu3dTest.ed.setViewFilter(null); true`);
    // the right-click menu on a wall, its "Başka kata kopyala" submenu open, the keyboard in it
    await run(`const ed = compu3dTest.ed; ed.select([ed.scene.objects.find(o => o.kind === "wall").id]); const r = ed.canvas.getBoundingClientRect(); compu3dTest.app.ctx.clipboard.open(r.left + r.width / 2, r.top + r.height / 2, true); true`); await sleep(200);
    await run(`const b = [...document.querySelectorAll(".c3-ctx button")].find(x => x.getAttribute("aria-haspopup")); b.focus(); b.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); true`); await sleep(100);
    const sel0 = await run(`compu3dTest.ed.selection.map(x => x.id).join()`);
    await flip("en"); await sleep(100);
    const m = await run(`(() => { const l = [...document.querySelectorAll(".c3-ctx")]; return { n: l.length, first: l[0]?.querySelector("button span")?.textContent, sub: l.length > 1 && l[1].contains(document.activeElement), haspop: l[0]?.querySelector('[aria-expanded="true"] span')?.textContent, sel: compu3dTest.ed.selection.map(x => x.id).join() }; })()`);
    ok(m.n === 2 && m.first === "Copy" && m.sub && m.haspop === "Copy to storey" && m.sel === sel0, "in place, A: the right-click menu and its submenu stay open in English, the focus in the submenu", JSON.stringify(m));
    await noStale(run, "tr", "en", "in place, A: the right-click menu");
    await run(`document.querySelectorAll(".c3-ctx").forEach(x => x.remove()); compu3dTest.ed.select([]); true`);
    // a distance measured and left on the view: it says it in the other language too, the tool and the line kept
    await flip("tr"); await run(`compu3dTest.ed.setTool("measure"); true`); await sleep(200);
    const vb = await K.box(`compu3dTest.ed.canvas`);
    await K.clickAt(vb.x - 120, vb.y + 40); await K.clickAt(vb.x + 80, vb.y + 60); await sleep(300);
    const me0 = await run(`[...document.querySelectorAll(".c3-mlabel")].find(x => !x.hidden)?.textContent || ""`);
    await flip("en"); await sleep(300);
    const me1 = await run(`({ t: [...document.querySelectorAll(".c3-mlabel")].find(x => !x.hidden)?.textContent || "", tool: compu3dTest.ed.tool })`);
    ok(/^Mesafe: /.test(me0) && me1.t === me0.replace(/^Mesafe: /, "Distance: ").replace(/(\d),(\d)/g, "$1.$2") && me1.tool === "measure", "in place, A: a distance left on the view says it in English", JSON.stringify({ me0, ...me1 }));
    await K.key("Escape"); await run(`compu3dTest.ed.setTool("select"); true`);
    // the tree, a search typed (a Turkish word: the English names have no "pencere", it says so in English)
    await flip("tr"); await run(`const i = document.querySelector(".c3-olfind input"); i.focus(); i.value = "pencere"; i.dispatchEvent(new Event("input", { bubbles: true })); true`); await sleep(300);
    const t0 = await run(`document.querySelectorAll(".c3-olrow").length`);
    await flip("en"); await sleep(300);
    const t = await run(`(() => { const i = document.querySelector(".c3-olfind input"); return { v: i.value, focus: document.activeElement === i, ph: i.placeholder, bar: document.querySelector(".c3-olfind p span")?.textContent, kind: document.querySelector(".c3-olrow.kind span, .c3-olrow span")?.textContent }; })()`);
    ok(t0 > 0 && t.v === "pencere" && t.focus && /^Search/.test(t.ph) && /found|Nothing/.test(t.bar || ""), "in place, A: the tree's search kept, run again, its words in English", JSON.stringify({ t0, ...t }));
    await run(`const i = document.querySelector(".c3-olfind input"); i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); true`); await sleep(300);
    await noStale(run, "tr", "en", "in place, A: the tree");
    // ten changes more: no callbacks held; the page never reloaded
    for (let i = 0; i < 10; i++) await flip(i % 2 ? "en" : "tr");
    const subs1 = await run(`compu3dTest.I.subscribers()`), m1 = await run(MARK);
    ok(subs1 === subs0 && m1.mark === m0.mark && m1.origin === m0.origin, "in place, A: no reload, no callbacks left behind", JSON.stringify({ subs: [subs0, subs1] }));
    const errs = await K.errors();
    ok(!errs.length, "in place, A: no console errors", errs.slice(0, 3).join(" | "));
  });
}

// ---------- in place, group B: the check panel, the lists, the command search and the shortcuts, the film's dialog,
// a library item's attributes: each open with a state of its own, the language changed under it ----------
async function groupB() {
  await page(async (cdp) => {
    const K = kit(cdp), { send } = cdp, run = K.run;
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: CATCH }); await send("Page.addScriptToEvaluateOnNewDocument", { source: NOTOUR });
    await send("Page.navigate", { url: base + "/" }); await K.until(`window.compu3dTest`); await sleep(1000);
    await run(`localStorage.setItem("compu3d:lang", "tr"); localStorage.removeItem("__errs"); true`);
    await send("Page.reload"); await K.until(`window.compu3dTest && compu3dTest.app.ctx.ready`); await sleep(1500);
    await K.click(`document.querySelector('[data-card="example"]')`); await K.until(`compu3dTest.ed.scene.objects.length > 100`); await sleep(2500);
    const m0 = await run(MARK), mine = ["audit", "lists", "palette"];
    ok(!(await run(`compu3dTest.I.pending()`)).some(x => mine.includes(x)), "B: the check, the lists and the command search are live", (await run(`compu3dTest.I.pending()`)).join());
    const flip = async (v, ms = 700) => { const l = await run(`compu3dTest.app.ctx.setLang("${v}"); compu3dTest.lastLang`); await sleep(ms); return l; };
    const subs = () => run(`compu3dTest.I.subscribers()`);
    // a change, and how long until what sel shows is drawn again in the new words (what is read again, after the change)
    const drawn = async (sel, v) => {
      await run(`(() => { const t = { a: document.querySelector(${JSON.stringify(sel)})?.textContent, t0: performance.now() }; window.__drawn = null; const f = () => { const b = document.querySelector(${JSON.stringify(sel)})?.textContent; if (b && b !== t.a) window.__drawn = performance.now() - t.t0; else if (performance.now() - t.t0 < 5000) setTimeout(f, 2); }; compu3dTest.app.ctx.setLang("${v}"); f(); return true; })()`);
      await sleep(1200); return run(`window.__drawn`);
    };
    const s0 = await subs();
    // the check panel: a subject chosen, the zoning folded open, a row shown, scrolled
    await run(`compu3dTest.app.ctx.dock.open("audit"); true`);
    await K.until(`document.querySelector(".c3-aud .c3-aud-list, .c3-aud .c3-aud-say")`, 20000); await sleep(800);
    const groups = await run(`[...document.querySelectorAll('.c3-aud [data-aud="groupf"] option')].map(o => o.value).filter(Boolean)`);
    if (groups.length) await run(`const s = document.querySelector('.c3-aud [data-aud="groupf"]'); s.value = ${JSON.stringify(groups.at(-1))}; s.dispatchEvent(new Event("change", { bubbles: true })); true`);
    await sleep(300);
    await run(`const d = document.querySelector(".c3-aud-im"); if (d) d.open = true; const r = document.querySelector(".c3-aud-rules"); if (r) r.open = true; true`);
    if (await run(`(() => { const b = document.querySelector(".c3-aud-list [data-aud=go]"); b?.scrollIntoView({ block: "center" }); return !!b; })()`)) { await sleep(200); await K.click(`document.querySelector(".c3-aud-list [data-aud=go]")`); }
    await run(`const b = document.querySelector(".c3-aud").closest(".c3-dockbody") || document.querySelector(".c3-aud"); b.scrollTop = 120; true`);
    const audit = () => run(`(() => { const a = document.querySelector(".c3-aud"), b = a.closest(".c3-dockbody") || a; return { open: compu3dTest.app.ctx.dock.current, group: a.querySelector('[data-aud="groupf"]')?.value || "", im: !!a.querySelector(".c3-aud-im")?.open, rules: !!a.querySelector(".c3-aud-rules")?.open, at: a.querySelector(".c3-aud-row.on")?.dataset.key || "", top: b.scrollTop, head: document.querySelector('.c3-dockpanel:not([hidden]) h2')?.textContent || "", text: a.querySelector(".c3-aud-t")?.textContent || "", foot: a.querySelector(".c3-aud-end")?.textContent || "" }; })()`);
    const a0 = await audit(), la = await flip("en", 1200), a1 = await audit();
    ok(la && la.changed && la.ms < 300, "B audit: the change took under 300 ms", la ? Math.round(la.ms) + " ms" : "");
    ok(a1.open === "audit" && a1.group === a0.group && a1.im === a0.im && a1.rules === a0.rules && a1.at === a0.at && Math.abs(a1.top - a0.top) < 2, "B audit: open, the subject, the folds, the row shown and the scroll kept", JSON.stringify({ a0: { ...a0, text: "", foot: "" }, a1: { ...a1, text: "", foot: "" } }));
    ok(a1.head === "Check" && a0.head === "Denetim" && /pre-check/.test(a1.foot) && (!a0.text || a1.text !== a0.text), "B audit: its heading, rows and foot in English", JSON.stringify({ head: a1.head, text: a1.text.slice(0, 60) }));
    await noStale(run, "tr", "en", "B audit open");
    await flip("tr");
    ok((await audit()).head === "Denetim", "B audit: and back in Turkish");
    const da = [await drawn(".c3-aud-looked", "en"), await drawn(".c3-aud-looked", "tr")];
    ok(da.every(x => x != null && x < 300), "B audit: checked again and drawn in the new words under 300 ms", da.map(x => x == null ? "never" : Math.round(x) + " ms").join(" "));
    // closed, the language changed, opened again: checked again in the new words
    await run(`compu3dTest.app.ctx.dock.close(); true`); await sleep(200); await flip("en", 200);
    await run(`compu3dTest.app.ctx.dock.open("audit"); true`); await sleep(1500);
    ok((await audit()).head === "Check", "B audit: closed over a change, opened again in English");
    await noStale(run, "tr", "en", "B audit opened again");
    await run(`compu3dTest.app.ctx.dock.close(); true`); await flip("tr", 200);
    // the lists: the quantities, a trade folded open, a search typed, wide
    await run(`compu3dTest.app.ctx.lists.open("doors"); true`); await sleep(1200);
    await run(`const i = document.querySelector(".c3-lst [data-lst=find]"); i.value = "K"; i.dispatchEvent(new Event("input", { bubbles: true })); true`); await sleep(300);
    await K.click(`document.querySelector(".c3-lst [data-lst=wide]")`);
    const lists = () => run(`(() => { const a = document.querySelector(".c3-lst"); return { open: compu3dTest.app.ctx.dock.current, tab: a.querySelector("[data-lst-tab][aria-selected=true]")?.dataset.lstTab, find: a.querySelector("[data-lst=find]").value, wide: a.querySelector("[data-lst=wide]").getAttribute("aria-pressed"), wideText: a.querySelector("[data-lst=wide]").textContent, rows: a.querySelectorAll(".c3-lst-row").length, tabText: a.querySelector("[data-lst-tab=doors]").textContent, th: [...a.querySelectorAll("thead th")].map(x => x.textContent).join("|"), ph: a.querySelector("[data-lst=find]").placeholder }; })()`);
    const l0 = await lists(), ll = await flip("en", 1500), l1 = await lists();
    ok(ll && ll.ms < 300, "B lists: the change took under 300 ms", ll ? Math.round(ll.ms) + " ms" : "");
    ok(l1.open === "lists" && l1.tab === "doors" && l1.find === "K" && l1.wide === "true" && l1.rows === l0.rows && l0.rows > 0, "B lists: open, the tab, the search, wide and its rows kept", JSON.stringify({ l0: { tab: l0.tab, find: l0.find, wide: l0.wide, rows: l0.rows }, l1: { tab: l1.tab, find: l1.find, wide: l1.wide, rows: l1.rows } }));
    ok(l1.tabText === "Doors" && l1.wideText === "Narrow" && l1.ph === "Search" && l1.th !== l0.th, "B lists: its tabs, buttons and table head in English", JSON.stringify({ tab: l1.tabText, wide: l1.wideText, th: l1.th.slice(0, 80) }));
    await noStale(run, "tr", "en", "B lists open");
    // and the quantities, a trade open
    await K.click(`document.querySelector("[data-lst-tab=quantities]")`); await K.until(`document.querySelector(".c3-lst table.qty")`, 30000); await sleep(400);
    const dq = [await drawn(".c3-lst thead", "tr"), await drawn(".c3-lst thead", "en"), await drawn(".c3-lst thead", "tr")];
    ok(dq.every(x => x != null && x < 300), "B lists: the quantities read again and drawn in the new words under 300 ms", dq.map(x => x == null ? "never" : Math.round(x) + " ms").join(" "));
    const q = await run(`({ tab: document.querySelector("[data-lst-tab][aria-selected=true]")?.dataset.lstTab, open: [...document.querySelectorAll(".c3-lst [data-lst-fold][aria-expanded=true]")].map(b => b.dataset.lstFold).join(), text: document.querySelector("[data-lst-tab=quantities]").textContent })`);
    ok(q.tab === "quantities" && /concrete/.test(q.open) && q.text === "Metraj", "B lists: the quantities in Turkish, the trade open kept", JSON.stringify(q));
    await noStale(run, "en", "tr", "B lists quantities");
    await K.click(`document.querySelector(".c3-lst [data-lst=wide]")`);
    await run(`compu3dTest.app.ctx.dock.close(); true`); await sleep(300);
    // the command search: open with a search typed, the row moved down; then the shortcut sheet with its filter
    await run(`compu3dTest.app.ctx.palette.open(); const i = document.querySelector(".c3-pal input"); i.value = "kat"; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })); true`); await sleep(300);
    const pal = () => run(`(() => { const b = document.querySelector(".c3-pal"); return { open: !b.hidden, find: b.querySelector("input")?.value, ph: b.querySelector("input")?.placeholder, focus: document.activeElement === b.querySelector("input"), at: b.querySelector("[aria-selected=true]")?.dataset.i, n: b.querySelectorAll("[role=option]").length, first: b.querySelector("[role=option] span")?.textContent || "" }; })()`);
    const p0 = await pal(), cmd0 = await run(`compu3dTest.app.ctx.commands.filter(c => /^(audit|lists_|film)/.test(c.id)).map(c => c.id + "=" + c.title + " · " + c.group)`);
    await flip("en", 500); const p1 = await pal(), cmd1 = await run(`compu3dTest.app.ctx.commands.filter(c => /^(audit|lists_|film)/.test(c.id)).map(c => c.id + "=" + c.title + " · " + c.group)`);
    ok(p1.open && p1.find === "kat" && p1.focus && p1.at === p0.at && p1.ph === "A tool, command, view or library item", "B palette: open, the search, the row and the focus kept, in English", JSON.stringify({ p0, p1 }));
    await noStale(run, "tr", "en", "B palette open", { lists: true });
    ok(cmd0.length >= 6 && cmd0.every((c, i) => c !== cmd1[i]), "B palette: the checks', lists' and film's commands are named in the language now", cmd1.slice(0, 3).join(" | "));
    const other = await run(`(() => { const I = compu3dTest.I, c = compu3dTest.app.ctx.commands, a = c.map(x => x.title), b = (I.setLang("tr"), c.map(x => x.title)); I.setLang("en"); return c.filter((x, i) => a[i] === b[i] && !/^(audit|lists_|film)/.test(x.id)).map(x => x.id); })()`);
    if (other.length) console.log("info B palette: commands of other parts that keep one title in both languages: " + other.join(", "));
    await K.key("Escape");
    await run(`compu3dTest.app.ctx.palette.sheet(); const i = document.querySelector(".c3-pal input"); i.value = "undo"; i.dispatchEvent(new Event("input", { bubbles: true })); true`); await sleep(300);
    const sh = () => run(`(() => { const b = document.querySelector(".c3-pal"); return { open: !b.hidden, sheet: b.classList.contains("c3-palsheet"), find: b.querySelector("input")?.value, shown: [...b.querySelectorAll("[data-find]")].filter(r => !r.hidden).length, h: b.querySelector("h2")?.textContent }; })()`);
    const h0 = await sh(); await flip("tr", 500); const h1 = await sh();
    ok(h1.open && h1.sheet && h1.find === "undo" && h1.h === "Klavye kısayolları" && h0.h === "Keyboard shortcuts", "B shortcuts: open, the filter kept, in Turkish", JSON.stringify({ h0, h1 }));
    await noStale(run, "en", "tr", "B shortcuts open");
    await K.key("Escape");
    // the film's dialog: a size and a line typed, the focus on the line
    const sf0 = await subs();
    await run(`compu3dTest.app.ctx.film.video(); true`); await K.until(`document.querySelector(".c3-film")`, 10000); await sleep(1200);
    await run(`const b = document.querySelector('.c3-film [data-f="by"]'); b.value = "Ada Yılmaz"; b.focus(); const p = document.querySelector('.c3-film [data-f="per"]'); p.value = "4"; p.dispatchEvent(new Event("change", { bubbles: true })); true`);
    const film = () => run(`(() => { const f = document.querySelector(".c3-film"); if (!f) return null; return { by: f.querySelector('[data-f="by"]').value, per: f.querySelector('[data-f="per"]').value, size: f.querySelector('[data-f="size"]').value, focus: document.activeElement === f.querySelector('[data-f="by"]'), h: f.querySelector("h2").textContent, go: f.querySelector('[data-f="go"]').textContent, est: f.querySelector('[data-f="est"]').textContent, sec: f.querySelector('[data-f="per"] option:checked').textContent }; })()`);
    const f0 = await film(); await flip("en", 500); const f1 = await film();
    ok(!!f1 && f1.by === "Ada Yılmaz" && f1.per === "4" && f1.size === f0.size && f1.focus, "B film: the dialog open, its choices and the focus kept", JSON.stringify({ f0, f1 }));
    ok(!!f1 && f1.h === "Download the construction sequence as a video" && f1.go === "Make the video" && f1.sec === "4 s" && f1.est !== f0.est, "B film: its words in English", JSON.stringify(f1));
    await noStale(run, "tr", "en", "B film open");
    ok(!(await run(`compu3dTest.I.pending()`)).includes("film"), "B film: loaded, it is live", (await run(`compu3dTest.I.pending()`)).join());
    await run(`document.querySelector('.c3-film [data-f="close"]').click(); true`); await sleep(300);
    ok(await subs() === sf0, "B film: closed, it holds no callback", sf0 + " -> " + (await subs()));
    await flip("tr", 300);
    // a door's attributes, folded open: open still, in the other language
    const door = await run(`compu3dTest.ed.scene.objects.find(o => o.kind === "door" && o.recipe)?.id || ""`);
    if (door) {
      await run(`compu3dTest.ed.select(["${door}"]); compu3dTest.app.ctx.drawProps(); true`); await sleep(400);
      await run(`const d = document.querySelector("details.c3-attrs"); if (d) { d.open = true; d.dispatchEvent(new Event("toggle")); } true`); await sleep(200);
      const at = () => run(`(() => { const d = document.querySelector("details.c3-attrs"); return d ? { open: d.open, s: d.querySelector("summary").textContent.trim(), help: d.querySelector(".c3-attrhelp").textContent } : null; })()`);
      const t0 = await at(); await flip("en", 500); const t1 = await at();
      ok(!!t0 && !!t1 && t1.open && /^Attributes/.test(t1.s) && /^Öznitelikler/.test(t0.s) && /^Example/.test(t1.help), "B attributes: the fold open still, in English", JSON.stringify({ t0: t0 && t0.s, t1 }));
      await noStale(run, "tr", "en", "B attributes open");
      await run(`compu3dTest.ed.select([]); true`); await flip("tr", 300);
    }
    // ten changes with all of them mounted: nothing more held
    await run(`compu3dTest.app.ctx.dock.open("audit"); true`); await sleep(800);
    const n0 = await subs(), e0 = await run(`document.getElementsByTagName("*").length`);
    for (let i = 0; i < 10; i++) await flip(i % 2 ? "tr" : "en", 120);
    await sleep(800);
    const n1 = await subs(), e1 = await run(`document.getElementsByTagName("*").length`);
    ok(n1 === n0 && n0 <= s0 + 1 && Math.abs(e1 - e0) <= 2, "B: ten changes with the check open leave no callbacks or elements behind", JSON.stringify({ subs: [s0, n0, n1], els: [e0, e1] }));
    const m1 = await run(MARK);
    ok(m1.mark === m0.mark && m1.origin === m0.origin, "B: all in place, the page never reloaded");
    // (the lists' Widen button gives a ResizeObserver loop notice, the language changed or not: as before, not this check's)
    const errs = (await K.errors()).filter(e => !/ResizeObserver loop/.test(e));
    ok(!errs.length, "B: no console errors", errs.slice(0, 3).join(" | "));
  });
}

// ---------- in place, with the sheets, the hand-in and the tour open (sheets.js, exchange.js, tour.js) ----------
// The set made, a sheet open on the stage with its row's menu and "Diğer biçimler" open: after the change the same
// sheet is open, drawn again in the new words, the panel as it was; the hand-in panel with a sheet unticked and the
// other formats open stays so; a folder begun in Turkish is written in Turkish to its end while its bar speaks the new
// language; the tour stays at its step in the new words. Ten changes with the sheet open leave nothing behind.
async function groupC() {
  await page(async (cdp) => {
    const K = kit(cdp), { send } = cdp, run = K.run, C = `compu3dTest.app.ctx`;
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: CATCH }); await send("Page.addScriptToEvaluateOnNewDocument", { source: NOTOUR });
    await send("HeapProfiler.enable");
    await send("Page.navigate", { url: base + "/" }); await K.until(`window.compu3dTest`); await sleep(1000);
    await run(`localStorage.setItem("compu3d:lang", "tr"); localStorage.removeItem("__errs"); true`);
    await send("Page.reload"); await K.until(`window.compu3dTest && compu3dTest.app.ctx.ready`); await sleep(1500);
    await K.click(`document.querySelector('[data-card="example"]')`); await K.until(`compu3dTest.ed.scene.objects.length > 100`); await sleep(2500);
    const m0 = await run(MARK);
    const flip = async (v) => { const l = await run(`${C}.setLang("${v}"); compu3dTest.lastLang`); return l; };
    const drawnSheet = `(() => { const s = document.querySelector(".c3-sht-stage"), r = s && document.querySelector(".c3-sht-page").shadowRoot; return !!s && !s.hidden && !s.querySelector(".c3-sht-line").textContent && !!r?.querySelector("svg"); })()`;
    // the sheets: the set (the example house comes with one; else made), the first plan open, its row's menu open,
    // the other formats open
    await run(`${C}.dock.open("sheets"); true`); await sleep(600);
    if (await run(`!!document.querySelector('.c3-sht [data-sht="make"]')`)) await K.click(`document.querySelector('.c3-sht [data-sht="make"]')`);
    await K.until(`(compu3dTest.ed.scene.doc.sheets?.list?.length || 0) > 3 && !document.querySelector(".c3-sht-busy")?.textContent`, 90000);
    await sleep(500);
    await K.click(`[...document.querySelectorAll('.c3-sht li')].find(l => compu3dTest.ed.scene.doc.sheets.list.find(x => x.id === l.dataset.id)?.type === "plan").querySelector(".c3-sht-t")`);
    await K.until(drawnSheet, 60000);
    await K.click(`document.querySelector('.c3-sht li.open [data-sht="menu"]')`); await sleep(300);
    await run(`document.querySelector(".c3-sht-out details").open = true; true`); await sleep(200);
    const sheetState = `(() => { const s = document.querySelector(".c3-sht-stage"), li = document.querySelector(".c3-sht li.open"); return { dock: ${C}.dock.current, open: li?.dataset.id || "", menu: li?.querySelector('[data-sht="menu"]').getAttribute("aria-expanded"), other: !!document.querySelector(".c3-sht-out details")?.open, stage: !s.hidden, back: s.querySelector('[data-sht="back"]').textContent, prev: s.querySelector('[data-sht="prev"]').getAttribute("aria-label"), svg: document.querySelector(".c3-sht-page").shadowRoot.innerHTML, n: compu3dTest.ed.scene.objects.length, undo: compu3dTest.ed.historyJSON(99).undo.length }; })()`;
    const a0 = await run(sheetState);
    ok(a0.dock === "sheets" && a0.open && a0.menu === "true" && a0.other && a0.stage && a0.back === "Modele dön" && /Pafta no/.test(a0.svg), "sheets: the set there, a plan open on its stage, its menu and the other formats open", JSON.stringify({ ...a0, svg: a0.svg.length }));
    const l1 = await flip("en");
    ok(l1 && l1.changed && l1.ms < 300, "sheets open: TR -> EN took under 300 ms", l1 ? Math.round(l1.ms) + " ms" : "no record");
    await K.until(drawnSheet, 60000); await sleep(800);
    const a1 = await run(sheetState);
    ok(a1.open === a0.open && a1.menu === "true" && a1.other && a1.stage && a1.n === a0.n && a1.undo === a0.undo, "sheets open: the same sheet open, its menu and the other formats still open, the model as it was", JSON.stringify({ open: a1.open, menu: a1.menu, other: a1.other, undo: [a0.undo, a1.undo] }));
    ok(a1.back === "Back to the model" && a1.prev === "Previous sheet" && /Sheet no/.test(a1.svg) && !/Pafta no/.test(a1.svg), "sheets open: the stage and the drawing in English", a1.back + " | " + a1.prev);
    await noStale(run, "tr", "en", "in place, a sheet open");
    // ten changes there and back with the sheet open: nothing held
    const count = async () => { await send("HeapProfiler.collectGarbage"); await sleep(150); await send("HeapProfiler.collectGarbage"); const d = await send("Memory.getDOMCounters"); return { ...(await run(`({ subs: compu3dTest.I.subscribers(), els: document.getElementsByTagName("*").length })`)), listeners: d.jsEventListeners }; };
    await flip("tr"); await K.until(drawnSheet, 60000); await flip("en"); await K.until(drawnSheet, 60000); await sleep(500);
    const c0 = await count(), took = [];
    for (let i = 0; i < 10; i++) { took.push((await flip(i % 2 ? "en" : "tr")).ms); await K.until(drawnSheet, 60000); }
    await sleep(800); const c1 = await count();
    ok(c1.subs === c0.subs && c1.els === c0.els && c1.listeners <= c0.listeners + 5, "sheets open: ten changes leave no callbacks, elements or listeners", JSON.stringify({ c0, c1 }));
    ok(Math.max(...took) < 300, "sheets open: every change under 300 ms", took.map(Math.round).join(" "));
    await flip("tr"); await K.until(drawnSheet, 60000); await sleep(500);
    await noStale(run, "en", "tr", "in place, a sheet open (back)");
    await K.click(`document.querySelector('.c3-sht-stage [data-sht="back"]')`); await sleep(300);
    // the hand-in: the other formats open, one sheet unticked for the DXF
    await run(`${C}.dock.open("out"); true`); await sleep(800);
    await run(`document.querySelector(".c3-out-other").open = true; document.querySelector(".c3-out-row details").open = true; const x = document.querySelectorAll(".c3-out [data-sheet]")[1]; x.click(); true`); await sleep(400);
    const outState = `(() => { const e = document.querySelector(".c3-out"); return { dock: ${C}.dock.current, other: e.querySelector(".c3-out-other").open, more: e.querySelector(".c3-out-row details").open, off: [...e.querySelectorAll("[data-sheet]")].filter(x => !x.checked).map(x => x.dataset.sheet).join(), h3: e.querySelector("h3").textContent, legend: e.querySelector("legend").textContent, aria: e.querySelector('[data-out="ifc"]').getAttribute("aria-label"), sum: e.querySelector(".c3-out-row summary").textContent, title: document.querySelector('.c3-dockpanel[data-panel="out"] h2, [data-panel="out"] h2')?.textContent || "" }; })()`;
    const o0 = await run(outState);
    await flip("en"); await sleep(400);
    const o1 = await run(outState);
    ok(o0.off && o1.off === o0.off && o1.other && o1.more && o1.dock === "out", "hand-in open: still open, the other formats open, the sheet left unticked still unticked", JSON.stringify({ o0: o0.off, o1: o1.off }));
    ok(o1.h3 === "Hand-in folder (.zip)" && o1.legend === "Model: what goes in" && o1.aria === "Download IFC" && /ticked/.test(o1.sum), "hand-in open: its words in English", JSON.stringify(o1));
    await noStale(run, "tr", "en", "in place, the hand-in open");
    // a folder begun in Turkish: written in Turkish to its end, while its bar follows the language
    await flip("tr"); await sleep(300);
    await run(`window.__got = []; ${C}.download = (b, n) => window.__got.push(n); true`);
    await K.click(`document.querySelector('.c3-out [data-out="zip"]')`); await sleep(500);
    await flip("en");
    await K.until(`!document.querySelector(".c3-out-run").hidden || window.__got.length`, 20000);
    const bar = await run(`document.querySelector(".c3-out-run").hidden ? "(done)" : document.querySelector(".c3-out-run b").textContent`);
    await K.until(`window.__got.length > 0`, 180000);
    const got = await run(`window.__got`);
    ok(got.length === 1 && /_teslim\.zip$/.test(got[0]), "hand-in: a folder begun in Turkish ends in Turkish", got.join());
    ok(bar === "(done)" || bar.startsWith("Preparing: Hand-in folder"), "hand-in: its bar in the language now", bar);
    // the tour at its third step: the same step, in English, the focus on the card
    await run(`${C}.dock.close(); ${C}.setLang("tr"); ${C}.tour.start("tools"); true`); await K.until(`!!document.querySelector(".c3-tour-card h2")`); await sleep(500);
    const tourState = `(() => ({ open: ${C}.tour.open, step: ${C}.tour.step, h2: document.querySelector(".c3-tour-card h2").textContent, lang: document.querySelector(".c3-tour-card").getAttribute("lang"), focus: document.activeElement === document.querySelector(".c3-tour-card") }))()`;
    const t0 = await run(tourState); await flip("en"); await sleep(300); const t1 = await run(tourState);
    ok(t0.step === "tools" && t1.open && t1.step === "tools" && t0.h2 === "Araçlar" && t1.h2 === "Tools" && t1.lang === "en" && t1.focus, "tour open: the same step in English, the focus on the card", JSON.stringify({ t0, t1 }));
    await noStale(run, "tr", "en", "in place, the tour open");
    await run(`${C}.tour.close(); true`);
    const m1 = await run(MARK);
    ok(m1.mark === m0.mark && m1.origin === m0.origin, "sheets, hand-in, tour: never reloaded");
    const errs = await K.errors();
    ok(!errs.length, "sheets, hand-in, tour: no console errors", errs.slice(0, 3).join(" | "));
  });
}

// ---------- in place, a wall being drawn (ui.js drawProps, editor.js drawMove) ----------
// The wall tool on, the first point clicked, the pointer moved: the panel shows the next wall's options and the tag
// its length and angle. After each change, with the pointer still: the same options in the new words (not the
// storey's summary), the tag and the typed-value field with the new decimal mark, the drawing still going.
async function groupD() {
  await page(async (cdp) => {
    const K = kit(cdp), { send } = cdp, run = K.run, C = `compu3dTest.app.ctx`;
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: CATCH }); await send("Page.addScriptToEvaluateOnNewDocument", { source: NOTOUR });
    await send("Page.navigate", { url: base + "/" }); await K.until(`window.compu3dTest`); await sleep(1000);
    await run(`localStorage.setItem("compu3d:lang", "tr"); localStorage.removeItem("__errs"); true`);
    await send("Page.reload"); await K.until(`window.compu3dTest && compu3dTest.app.ctx.ready`); await sleep(1500);
    await K.click(`document.querySelector('[data-card="example"]')`); await K.until(`compu3dTest.ed.scene.objects.length > 100`); await sleep(2500);
    const m0 = await run(MARK);
    await run(`compu3dTest.ed.setTool("wall"); true`); await sleep(400);
    const cv = await K.box(`compu3dTest.ed.canvas`), x0 = cv.x - 160, y0 = cv.y + 60, x1 = cv.x + 77, y1 = cv.y + 23;
    await K.clickAt(x0, y0);
    for (let i = 1; i <= 8; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x0 + (x1 - x0) * i / 8, y: y0 + (y1 - y0) * i / 8 }); await sleep(30); }
    await sleep(400);
    const st = `(() => { const ed = compu3dTest.ed, w = document.querySelector(".c3-props .c3-wallopts"), tg = document.querySelector(".c3-tag"); return { drawing: !!ed.drawing, tool: ed.tool, wall: !!w, head: w ? w.querySelector("h3").textContent : "", sides: w ? [...w.querySelectorAll("[data-wjust]")].map(b => b.textContent).join("/") : "", tag: tg && !tg.hidden ? tg.textContent : "", value: document.querySelector(".c3-value").value }; })()`;
    const a0 = await run(st);
    ok(a0.drawing && a0.tool === "wall" && a0.wall && /,\d/.test(a0.tag + a0.value), "wall drawn: a wall being drawn, its options in the panel, the tag in Turkish numbers", JSON.stringify(a0));
    for (const [v, side, dec] of [["en", "Axis", /\.\d/], ["tr", "Eksen", /,\d/]]) {
      await run(`${C}.setLang("${v}"); true`); await sleep(500);
      const a = await run(st);
      ok(a.drawing && a.tool === "wall" && a.wall && a.sides.includes(side), "wall drawn -> " + v + ": still drawing, the next wall's options kept, in the new words", JSON.stringify(a));
      ok(dec.test(a.tag) && dec.test(a.value) && !(v === "en" ? /,\d/ : /\.\d/).test(a.tag + a.value), "wall drawn -> " + v + ": the tag and the typed value in the new numbers, the pointer still", a.tag + " | " + a.value);
      await noStale(run, v === "en" ? "tr" : "en", v, "in place, a wall being drawn (" + v + ")");
    }
    await K.key("Escape"); await sleep(300);
    const m1 = await run(MARK);
    ok(m1.mark === m0.mark && m1.origin === m0.origin, "wall drawn: never reloaded");
    const errs = await K.errors();
    ok(!errs.length, "wall drawn: no console errors", errs.slice(0, 3).join(" | "));
  });
}

const only = process.env.LANGCHECK_ONLY || "";
if (!only) {
  await house({ w: 1440, h: 900 });
  await house({ w: 390, h: 844, phone: true });
  await inPlace();
}
if (!only || only === "a") await openParts();
if (!only || only === "b") await groupB();
if (!only || only === "c") await groupC();
if (!only || only === "d") await groupD();
if (!only) {
  await others();
  await pages();
}
console.log(failed ? failed + " failed" : "all passed");
process.exit(failed ? 1 : 0);
