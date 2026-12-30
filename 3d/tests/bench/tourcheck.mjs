// node --experimental-websocket 3d/tests/bench/tourcheck.mjs [http://localhost:8095] [--out DIR] [--quick]
// The first visit's tour (app/tour.js) in a headless Chrome, with real input (CDP mouse, keys and touch), not a unit
// test. Needs the dev server: php -S localhost:8095 3d/scripts/dev-router.php (from the repository's root).
//  1. Layout: 1440x900, 1280x800, 768x1024 and 390x844 (a touch phone), Turkish and English, light and dark, and a
//     pseudo-language "xx" added here only (every English string 60 % longer, a 33-letter word in it), left to right
//     and right to left. At every step: the card inside the window, not over its control, nothing sticking out of
//     it, its words filled (no key, no "{x}"); on the phone docked full width and pointing at the bottom tabs; with
//     "rtl" the buttons mirrored. Steps moved with real keys (desktop) and real taps (phone).
//  2. A first visit starts it; Esc closes it, the focus goes back, it is remembered and does not come again.
//     ?p= and #x= links get the chip, not the tour; the chip starts it. /embed/, the lesson pages and a lesson link
//     in the full tool get neither.
//  3. The "?" menu and the command search (Cmd/Ctrl+K: "tur", "tutorial", "tanıtım") open it; keys do not reach
//     the tool behind it; Tab stays in the card; a resize to a phone moves it to the phone's controls; the theme;
//     a reload comes back to the same step; reduced motion; the UI as it was; the example house from its last card;
//     the contrast of its words. The language chosen on its first card changes in place (i18n-live.js): no reload (a
//     mark on window and performance.timeOrigin survive), the tour still open at its step in that language, no word
//     of the old language left (stale.mjs), the choice kept as the settings keep it.
// Screenshots: DIR (default: the system's temp folder / tourcheck). Exit 1 when something failed.
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { page, sleep } from "./chrome.mjs";
import { STALE, split } from "./stale.mjs";

const args = process.argv.slice(2), base = args.find(a => /^http/.test(a)) || "http://localhost:8095";
const out = args.includes("--out") ? args[args.indexOf("--out") + 1] : join(tmpdir(), "tourcheck"); mkdirSync(out, { recursive: true });
const QUICK = args.includes("--quick");
const fails = [], notes = [];
const fail = (m) => { fails.push(m); console.log("  FAIL " + m); };
const ok = (c, m) => { if (!c) fail(m); return !!c; };
const SIZES = [[1440, 900], [1280, 800], [768, 1024], [390, 844]];

function tools(run, send) {
  const T = {};
  T.size = async (w, h) => {
    const mobile = w < 620;
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
    await send("Emulation.setTouchEmulationEnabled", mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  };
  T.go = async (url, wait = 4000) => { await send("Page.navigate", { url: "about:blank" }); await sleep(100); await send("Page.navigate", { url }); await sleep(wait); };
  T.shot = async (name) => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(out, name + ".png"), Buffer.from(r.data, "base64")); };
  T.center = (sel) => run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  T.click = async (sel) => {
    const c = await T.center(sel); if (!c) return false;
    const [x, y] = c;
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
    await sleep(250); return true;
  };
  T.tap = async (sel) => {
    const c = await T.center(sel); if (!c) return false;
    const [x, y] = c;
    await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await sleep(300); return true;
  };
  const VK = { Escape: 27, Enter: 13, Tab: 9, ArrowRight: 39, ArrowLeft: 37, w: 87, k: 75 };
  T.key = async (key, modifiers = 0) => {
    const code = key.length === 1 ? "Key" + key.toUpperCase() : key, vk = VK[key] || key.toUpperCase().charCodeAt(0);
    const text = key.length === 1 && !(modifiers & 6) ? key : undefined;
    await send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", key, code, windowsVirtualKeyCode: vk, modifiers, text });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk, modifiers });
    await sleep(200);
  };
  T.type = async (text) => { await send("Input.insertText", { text }); await sleep(250); };
  T.state = () => run(`(() => { const c = document.querySelector(".c3-tour-card"); if (!c) return null; const t = compu3dTest.app.ctx.tour; return { step: t.step, title: c.querySelector("h2")?.textContent, lang: c.getAttribute("lang"), dir: c.getAttribute("dir"), focusIn: c.contains(document.activeElement) }; })()`);
  T.waitTour = async (ms = 4000) => { for (let i = 0; i < ms / 100; i++) { if (await run(`!!document.querySelector(".c3-tour-card")`)) { await sleep(350); return true; } await sleep(100); } return false; };
  return T;
}

// every check of a step's layout, in the page
const LAYOUT = `(() => {
  const c = document.querySelector(".c3-tour-card"), h = document.querySelector(".c3-tour-hole"); if (!c) return { none: true };
  const vw = innerWidth, vh = innerHeight, r = c.getBoundingClientRect(), bad = [];
  if (r.left < -0.5 || r.top < -0.5 || r.right > vw + 0.5 || r.bottom > vh + 0.5) bad.push("card outside the window " + JSON.stringify([r.left, r.top, r.right, r.bottom].map(Math.round)));
  const hr = h.getBoundingClientRect(), target = !h.classList.contains("c3-tour-none");
  if (target && r.left < hr.right - 1 && r.right > hr.left + 1 && r.top < hr.bottom - 1 && r.bottom > hr.top + 1) bad.push("card over its control");
  { const a = c.querySelector(".c3-tour-arrow"); a.style.display = "none"; if (c.scrollWidth > c.clientWidth + 1) bad.push("text wider than the card"); a.style.display = ""; }
  if (c.style.maxHeight && c.scrollHeight > c.clientHeight + 1) bad.push("card scrolls (" + c.scrollHeight + " > " + c.clientHeight + ")");
  for (const e of c.querySelectorAll("h2, p, button, select, footer, header, .c3-tour-next")) { const q = e.getBoundingClientRect(); if (q.width && (q.left < r.left - 1 || q.right > r.right + 1 || q.bottom > r.bottom + 1)) bad.push("sticks out: " + (e.className || e.tagName) + " " + Math.round(q.right - r.right)); }
  const text = c.innerText;
  if (/\\{\\w+\\}/.test(text)) bad.push("a placeholder left: " + text.match(/\\{\\w+\\}/)[0]);
  if (/\\b[a-z]+_(t|b)\\b/.test(text)) bad.push("a key shown: " + text.match(/\\b[a-z]+_(t|b)\\b/)[0]);
  const btn = (k) => c.querySelector('[data-tour-do="' + k + '"]:not(.c3-tour-x)')?.getBoundingClientRect(), nx = btn("next"), bk = btn("back"), x = c.querySelector(".c3-tour-x").getBoundingClientRect();
  return { bad, step: compu3dTest.app.ctx.tour.step, side: c.dataset.side, card: [r.left, r.top, r.width, r.height].map(Math.round), hole: target ? [hr.left, hr.top, hr.width, hr.height].map(Math.round) : null,
    dir: c.getAttribute("dir"), nextLeftOfBack: nx && bk ? nx.left < bk.left : null, xLeft: x.left < r.left + r.width / 2, title: c.querySelector("h2").textContent,
    nb: document.querySelector(".c3-narrow")?.getBoundingClientRect().top ?? null };
})()`;

const pad = (dir) => `await (async (m) => {
  const fill = ["xxxx", "xxxxxxx", "xx", "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx", "xxxxx"];
  const grow = (s) => { const want = Math.ceil(s.length * 1.6); let o = s, i = 0; while (o.length < want) o += " " + fill[i++ % fill.length]; return o; };
  const t = {}; for (const [k, v] of Object.entries(m.TOUR.en)) t[k] = k === "_meta" ? { name: "Pseudo", dir: "${dir}" } : typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([c, x]) => [c, grow(x)])) : grow(v);
  m.TOUR.xx = t; document.documentElement.lang = "xx"; return true;
})(await import("/app/tour-words.js"))`;

// ---------- 1. layout ----------
async function layout() {
  const combos = [["tr", "light", "ltr"], ["tr", "dark", "ltr"], ["en", "light", "ltr"], ["en", "dark", "ltr"], ["xx", "dark", "ltr"], ["xx", "light", "rtl"]];
  for (const [w, h] of QUICK ? [SIZES[0], SIZES[3]] : SIZES) {
    await page(async ({ run, send }) => {
      const T = tools(run, send); await T.size(w, h);
      for (const [lang, theme, dir] of QUICK ? combos.slice(1, 2).concat(combos.slice(5)) : combos) {
        const name = `${w}x${h}-${lang}${dir === "rtl" ? "-rtl" : ""}-${theme}`;
        // (the language and the theme as the settings keep them: an address with ?ui= would hide the card's language list)
        await T.go(`${base}/`, 1500);
        await run(`localStorage.setItem("compu3d:lang", "${lang === "xx" ? "en" : lang}"); localStorage.setItem("compu3d:theme", "${theme}"); 0`);
        await T.go(`${base}/`, 3500);
        // (the first load starts it by itself: closed here, opened again in the language being tried)
        if (await T.waitTour(2500)) await T.key("Escape");
        if (lang === "xx") await run(pad(dir));
        await run(`compu3dTest.app.ctx.tour.start(); 0`);
        if (!ok(await T.waitTour(), name + ": the tour did not open")) return;
        const phone = w < 620, seen = [];
        for (let i = 0; i < 8; i++) {
          const L = await run(LAYOUT); if (L.none) break;
          seen.push(L.step);
          L.bad.forEach(b => fail(`${name} ${L.step}: ${b}`));
          if (dir === "rtl") { ok(L.dir === "rtl", `${name} ${L.step}: dir rtl`); if (L.nextLeftOfBack !== null) ok(L.nextLeftOfBack, `${name} ${L.step}: Next left of Back in rtl`); ok(L.xLeft, `${name} ${L.step}: the close button on the left in rtl`); }
          else { if (L.nextLeftOfBack !== null) ok(!L.nextLeftOfBack, `${name} ${L.step}: Next right of Back`); }
          if (phone) {
            ok(L.card[0] === 8 && L.card[2] === w - 16, `${name} ${L.step}: docked full width on the phone ${L.card}`);
            if (["tools", "panel", "route"].includes(L.step)) ok(L.hole && L.nb != null && L.hole[1] >= L.nb - 6, `${name} ${L.step}: points at the bottom tabs`);
          }
          if (lang === "tr" && i === 0) ok(/hoş geldiniz/.test(L.title), `${name}: Turkish words`);
          if (lang === "en" && i === 0) ok(/Welcome/.test(L.title), `${name}: English words`);
          if (lang === "xx" && i === 0) ok(/xx/.test(L.title), `${name}: the pseudo-language's words`);
          await T.shot(`${name}-${i + 1}-${L.step}`);
          // real input: taps on the phone, keys or clicks on a desktop
          if (phone) await T.tap('.c3-tour-card [data-tour-do="next"]');
          else if (i % 2) await T.click('.c3-tour-card [data-tour-do="next"]');
          else await T.key(dir === "rtl" ? "ArrowLeft" : "ArrowRight");
          await sleep(200);
        }
        ok(!(await run(`!!document.querySelector(".c3-tour")`)), `${name}: closed after the last step`);
        ok(seen.length >= 6 && seen[0] === "welcome" && seen.at(-1) === "help", `${name}: steps ${seen.join(" ")}`);
        notes.push(`${name}: ${seen.join(" › ")}`);
        if (lang === "xx") await run(`delete (await import("/app/tour-words.js")).TOUR.xx; document.documentElement.lang = "en"; 0`);
      }
    });
  }
}

// ---------- 2. who gets it ----------
async function arrivals() {
  await page(async ({ run, send }) => {
    const T = tools(run, send); await T.size(1440, 900);
    // a first visit: started; Esc closes it; remembered
    await T.go(`${base}/?ui=tr`, 3000);
    ok(await T.waitTour(3000), "a first visit starts the tour");
    const s = await T.state(); ok(s && s.step === "welcome" && s.focusIn, "it starts at the welcome with the focus in the card");
    await T.key("w"); ok(await run(`compu3dTest.ed.tool`) === "select", "a key typed during the tour does not reach the tool (W)");
    await T.key("Escape");
    ok(!(await run(`!!document.querySelector(".c3-tour")`)), "Esc closes it");
    ok(await run(`localStorage.getItem("compu3d:tour")`) === "1", "remembered: compu3d:tour = 1");
    ok(await run(`!!document.activeElement && document.activeElement !== document.body`), "the focus went somewhere after closing");
    await T.go(`${base}/?ui=tr`, 4000);
    ok(!(await run(`!!document.querySelector(".c3-tour, .c3-tour-chip")`)), "not again on the next visit, no chip either");
    // a shared link and a lesson link, made here
    // (CDP's repl mode awaits a top-level await, not an async function's promise)
    const link = await run(`await (await import("/app/link.js")).pack({ scene: { unit: "m", objects: [] } })`);
    const lesson = await run(`await (await import("/app/link.js")).pack({ scene: { unit: "m", objects: [] }, task: "Bir kutu çizin.", check: "count(box) >= 1" })`);
    ok(typeof link === "string" && link.length > 10 && typeof lesson === "string", "links made");
    // a project link (?p=): the chip, not the tour; the chip starts it
    await run(`localStorage.clear(); 0`);
    await T.go(`${base}/?ui=tr&p=missing123`, 4500);
    ok(!(await run(`!!document.querySelector(".c3-tour")`)), "?p= does not start the tour");
    ok(await run(`!!document.querySelector(".c3-tour-chip")`), "?p= offers the chip");
    await T.shot("chip-1440");
    await T.click(".c3-tour-chip [data-chip=go]");
    ok(await T.waitTour(2000), "the chip starts the tour");
    await T.key("Escape");
    // #x= a shared link
    await run(`localStorage.clear(); 0`);
    await T.go(`${base}/?ui=en#x=${link}`, 4500);
    ok(!(await run(`!!document.querySelector(".c3-tour")`)), "#x= does not start the tour");
    ok(await run(`!!document.querySelector(".c3-tour-chip")`), "#x= offers the chip");
    await T.click(".c3-tour-chip [data-chip=x]");
    ok(!(await run(`!!document.querySelector(".c3-tour-chip")`)) && (await run(`localStorage.getItem("compu3d:tour")`)) === "1", "the chip's ✕ takes it away for good");
    // a lesson link in the full tool: nothing
    await run(`localStorage.clear(); 0`);
    await T.go(`${base}/?ui=tr#x=${lesson}`, 4500);
    ok(await run(`compu3dTest.app.ctx.lesson`), "the lesson link is a lesson");
    ok(!(await run(`!!document.querySelector(".c3-tour, .c3-tour-chip")`)), "a lesson link: no tour, no chip");
    ok(!(await run(`compu3dTest.app.ctx.commands.find(c => c.id === "tour").when()`)), "a lesson: the command search does not list the tour");
    // /embed/
    await run(`localStorage.clear(); 0`);
    await T.go(`${base}/embed/?ui=tr`, 4000);
    ok(!(await run(`!!document.querySelector(".c3-tour, .c3-tour-chip")`)), "/embed/: no tour");
    ok(!(await run(`[...document.querySelectorAll("script, link")].some(e => /tour/.test(e.src || e.href || ""))`)), "/embed/: tour.css not even loaded");
    // the lesson pages: their frames
    for (const p of ["dersler", "mimari"]) {
      await run(`localStorage.clear(); 0`);
      await T.go(`${base}/__tests/${p}.html?origin=${base}`, 9000);
      const r = await run(`(() => { const fr = [...document.querySelectorAll("iframe")]; let tours = 0, reach = 0, app = 0; for (const f of fr) { try { const d = f.contentDocument; if (!d) continue; reach++; if (d.querySelector(".c3")) app++; if (d.querySelector(".c3-tour, .c3-tour-chip")) tours++; } catch { } } return { frames: fr.length, reach, app, tours, top: !!document.querySelector(".c3-tour, .c3-tour-chip") }; })()`);
      notes.push(`${p}: ${JSON.stringify(r)}`);
      ok(r.frames > 0 && r.app > 0, `${p}: the lesson frames loaded (${JSON.stringify(r)})`);
      ok(!r.tours && !r.top, `${p}: no tour in the lesson page or its frames`);
    }
  });
}

// ---------- 3. the ways in, and what it leaves ----------
async function ways() {
  await page(async ({ run, send }) => {
    const T = tools(run, send); await T.size(1440, 900);
    await T.go(`${base}/?ui=tr&theme=light`, 3000);
    if (await T.waitTour(2500)) await T.click('.c3-tour-card button.c3-tour-skip');
    ok(!(await run(`!!document.querySelector(".c3-tour")`)), "Atla closes it");
    const before = await run(`(() => { const a = compu3dTest.app; return JSON.stringify({ dock: a.ctx.dock.current, tool: compu3dTest.ed.tool, view: compu3dTest.ed.view, sheet: document.querySelector(".c3").dataset.sheet || "", cls: document.querySelector(".c3").className, menus: document.querySelectorAll('[role=menu]:not([hidden])').length, theme: document.documentElement.dataset.theme }); })()`);
    // the "?" menu
    await T.click('[data-tour="help"]');
    ok(await run(`!!document.querySelector('[data-help="tour"]')`), "the ? menu lists Tanıtım turu");
    ok(/Tanıtım turu/.test(await run(`document.querySelector('[data-help="tour"]').textContent`)), "its words");
    await T.click('[data-help="tour"]');
    ok(await T.waitTour(), "the ? menu opens the tour");
    ok((await T.state()).focusIn, "the focus is in the card");
    // Tab stays inside
    for (let i = 0; i < 6; i++) await T.key("Tab");
    ok((await T.state()).focusIn, "Tab stays in the card");
    await T.key("Tab", 8);
    ok((await T.state()).focusIn, "Shift+Tab stays in the card");
    await T.key("Escape");
    ok(await run(`document.activeElement?.dataset?.tour`) === "help", "the focus goes back to the ? button");
    // the command search, three words
    for (const q of ["tur", "tutorial", "tanıtım"]) {
      await T.key("k", 4);   // Cmd+K (meta)
      let open = await run(`!!document.querySelector(".c3-pal:not([hidden]), [class*=c3-pal] input:focus")`);
      if (!open) { await T.key("k", 2); open = await run(`!!document.activeElement?.closest?.("[class*=c3-pal]")`); }
      ok(open, `the command search opens (${q})`);
      await T.type(q);
      const first = await run(`(() => { const a = document.activeElement?.closest?.("[class*=c3-pal]"); const l = a && a.querySelector('[aria-selected="true"], .on, li, button'); return l ? l.textContent : ""; })()`);
      notes.push(`search "${q}": first ${JSON.stringify(first.slice(0, 60))}`);
      await T.key("Enter");
      ok(await T.waitTour(), `the command search "${q}" opens the tour`);
      await T.key("Escape");
    }
    // a resize to a phone while it points at the tools
    await run(`compu3dTest.app.ctx.tour.start("tools"); 0`); await T.waitTour();
    ok((await T.state()).step === "tools", "opened at the tools");
    const d1 = await run(LAYOUT);
    await T.size(390, 844); await sleep(900);
    const d2 = await run(LAYOUT);
    ok(d2.step === "tools" && d2.hole && d2.nb != null && d2.hole[1] >= d2.nb - 6 && d2.card[2] === 374, `a resize to a phone: same step, now the Tools tab, docked (${JSON.stringify(d2.hole)} ${d2.card})`);
    d2.bad.forEach(b => fail("after the resize: " + b));
    await T.shot("resize-phone-tools");
    await T.size(1440, 900); await sleep(900);
    const d3 = await run(LAYOUT);
    ok(d3.step === "tools" && JSON.stringify(d3.hole) === JSON.stringify(d1.hole), "and back: the rail again");
    // the theme while it is open
    const bg1 = await run(`getComputedStyle(document.querySelector(".c3-tour-card")).backgroundColor`);
    await run(`document.documentElement.dataset.theme = "dark"; 0`); await sleep(200);
    const bg2 = await run(`getComputedStyle(document.querySelector(".c3-tour-card")).backgroundColor`);
    ok(bg1 !== bg2, `the card follows the theme (${bg1} > ${bg2})`);
    await run(`document.documentElement.dataset.theme = "light"; 0`);
    // contrast of its words, light and dark
    for (const th of ["light", "dark"]) {
      await run(`document.documentElement.dataset.theme = "${th}"; 0`); await sleep(150);
      const c = await run(`(() => {
        const rgb = (s) => s.match(/[\\d.]+/g).slice(0, 3).map(Number), lum = (c) => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const ratio = (a, b) => { const x = lum(rgb(a)), y = lum(rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        const card = document.querySelector(".c3-tour-card"), cs = (s) => getComputedStyle(card.querySelector(s)), bg = getComputedStyle(card).backgroundColor;
        const p = cs('[data-tour-do="next"].c3-tour-primary'), back = cs(".c3-tour-count");
        return { text: ratio(cs("p").color, bg), title: ratio(cs("h2").color, bg), muted: ratio(back.color, bg), primary: ratio(p.color, p.backgroundColor), skip: ratio(cs(".c3-tour-skip").color, bg) };
      })()`);
      notes.push(`contrast ${th}: ${Object.entries(c).map(([k, v]) => k + " " + v.toFixed(2)).join(", ")}`);
      for (const [k, v] of Object.entries(c)) ok(v >= 4.5, `contrast ${th} ${k}: ${v.toFixed(2)} < 4.5`);
      await T.shot(`contrast-${th}`);
    }
    await run(`document.documentElement.dataset.theme = "light"; 0`);
    // reduced motion
    const mo1 = await run(`getComputedStyle(document.querySelector(".c3-tour-hole")).transitionDuration`);
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await sleep(150);
    const mo2 = await run(`getComputedStyle(document.querySelector(".c3-tour-hole")).transitionDuration`);
    ok(mo1 !== "0s" && /^0s(, 0s)*$/.test(mo2), `reduced motion: no movement (${mo1} > ${mo2})`);
    await send("Emulation.setEmulatedMedia", { features: [] });
    await T.key("Escape");
    const after = await run(`(() => { const a = compu3dTest.app; return JSON.stringify({ dock: a.ctx.dock.current, tool: compu3dTest.ed.tool, view: compu3dTest.ed.view, sheet: document.querySelector(".c3").dataset.sheet || "", cls: document.querySelector(".c3").className, menus: document.querySelectorAll('[role=menu]:not([hidden])').length, theme: document.documentElement.dataset.theme }); })()`);
    ok(before === after, `the UI as it was (${before} / ${after})`);
    // a reload at a step: back at that step
    await run(`compu3dTest.app.ctx.tour.start("views"); 0`); await T.waitTour();
    await run(`location.reload(); 0`); await sleep(4500);
    ok(await T.waitTour(2500) && (await T.state()).step === "views", "a reload at a step comes back to it");
    await T.key("Escape");
    ok(!(await run(`sessionStorage.getItem("compu3d:tour-resume")`)), "the resume is used up");
    await run(`location.reload(); 0`); await sleep(4000);
    ok(!(await run(`!!document.querySelector(".c3-tour")`)), "a reload after closing: no tour");
    // the language from the first card: in place, no reload, the tour where it was, no old word left (an address
    // without ?ui=, which would win over the choice)
    await run(`localStorage.setItem("compu3d:lang", "tr"); 0`); await T.go(`${base}/`, 3500);
    await run(`compu3dTest.app.ctx.tour.start(); 0`); await T.waitTour();
    ok((await T.state()).lang === "tr", "in Turkish first");
    const mk = `(() => { window.__c3mark = window.__c3mark || Math.random(); return { mark: window.__c3mark, origin: performance.timeOrigin }; })()`, k0 = await run(mk);
    await run(`(() => { const s = document.querySelector("[data-tour-lang]"); s.focus(); s.value = "en"; s.dispatchEvent(new Event("change", { bubbles: true })); })(); 0`);
    await sleep(1500);
    const k1 = await run(mk), s3 = await T.state(), l3 = await run(`compu3dTest.lastLang`);
    ok(k1.mark === k0.mark && k1.origin === k0.origin && l3 && l3.lang === "en" && l3.ms < 300, `in place: the tour's language changed with no reload, in ${l3 ? Math.round(l3.ms) : "?"} ms`);
    ok(!(await run(`compu3dTest.I.pending()`)).length, "in place: no module waiting", (await run(`compu3dTest.I.pending()`)).join());
    ok(s3 && s3.step === "welcome" && s3.lang === "en" && /Welcome/.test(s3.title), `in place: the tour still open at its step, in English: ${JSON.stringify(s3)}`);
    ok(await run(`localStorage.getItem("compu3d:lang")`) === "en", "the language kept as the settings keep it");
    await T.shot("lang-inplace-en");
    { const r = JSON.parse(await run(`await (${STALE("tr", "en")}).then(x => JSON.stringify(x))`)), { stale, waiting } = split(r.found, await run(`compu3dTest.I.pending()`));
      ok(!stale.length, "in place, the tour open: no word of the old language left: " + stale.slice(0, 4).map(f => f.text + " [" + (f.dom || f.owner) + "]").join(" | "));
      if (waiting.length) notes.push("in place, the tour open: still in the old language, modules not yet live: " + [...new Set(waiting.map(f => f.dom || f.owner))].join(", ")); }
    await T.key("Escape");
    await run(`sessionStorage.removeItem("compu3d:tour-resume"); 0`);
    // the last card: the example house
    await run(`compu3dTest.app.ctx.tour.start("help"); 0`); await T.waitTour();
    await T.click('.c3-tour-card [data-tour-do="example"]'); await sleep(5000);
    ok(!(await run(`!!document.querySelector(".c3-tour")`)), "the example closes the tour");
    ok(await run(`compu3dTest.ed.scene.objects.length`) > 20, "and opens the example house");
    await run(`localStorage.setItem("compu3d:lang", "tr"); 0`);
  });
  // the phone: real taps through it, the ✕
  await page(async ({ run, send }) => {
    const T = tools(run, send); await T.size(390, 844);
    await T.go(`${base}/?ui=tr&theme=dark`, 3000);
    ok(await T.waitTour(3000), "the phone: a first visit starts it");
    const seen = [];
    for (let i = 0; i < 3; i++) { seen.push((await T.state()).step); await T.tap('.c3-tour-card [data-tour-do="next"]'); }
    await T.tap('.c3-tour-card [data-tour-do="back"]');
    seen.push((await T.state()).step);
    ok(seen.join() === "welcome,start,tools,tools", "taps: next, next, next, back > " + seen.join());
    await T.tap(".c3-tour-x");
    ok(!(await run(`!!document.querySelector(".c3-tour")`)), "the phone: ✕ closes it");
    ok(await run(`getComputedStyle(document.querySelector('[data-tour="nb-tools"]')).display !== "none"`), "the phone's bottom tabs are there");
  });
}

await layout();
await arrivals();
await ways();
console.log("\n" + notes.join("\n"));
console.log(`\n${fails.length ? fails.length + " failed" : "all passed"}; screenshots in ${out}`);
process.exit(fails.length ? 1 : 0);
