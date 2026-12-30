// 3d.compu.tr: the full tool's larger features, each a module of its own. They load after the editor, side
// by side, and only in the full tool: a lesson's frame (/embed/) stays small. A module app/<name>.js exports
//   mount(ctx)              adds its panel, property sections, keys, commands (ctx: ui.js, "what the feature
//                           modules get"). The modules are mounted one after another in the order below,
//                           which is also the order of their property sections and of their keys. mount
//                           returns soon: what takes long (a store, a big import) goes on behind it
//   WORDS = {tr: {...}, en: {...}}   everything it shows (tests/words.test.mjs: the same keys in both)
//   live = true             it follows a change of the language in place (i18n-live.js): it reads ctx.ui / ctx.s when
//                           it draws, and draws again in ctx.onLang(fn, {order, el}). A module mounted without it is
//                           "pending": while one is, main.js names it in the console (its words stay till it redraws)
//                           (docs/live-language.md)
//   css = true              when it has a style sheet, app/<name>.css: linked here. Class prefixes, one per
//                           module: c3-prj (project), c3-set2 (setup), c3-ol (outliner), c3-vw (views),
//                           c3-pal (palette), c3-aud (audit), c3-lst (lists), c3-sht (sheets), c3-out (exchange),
//                           c3-ctx (context: the clipboard and the right-click menu), c3-tour (tour: the first visit's tour)
// Nothing here may count on another module being there: ctx.audit?.counts(), dock.has("sheets").
import { markPending } from "./i18n-live.js";
export const FEATURES = ["project", "setup", "outliner", "views", "palette", "audit", "lists", "sheets", "exchange", "context", "tour"];
const SLOW = 4000;      // ms: a mount or a style sheet that hangs does not keep the others waiting
const orLate = (p, what) => Promise.race([p, new Promise(r => setTimeout(() => r(what), SLOW))]);
function styleOf(f) {
  return new Promise((done) => {
    const l = document.createElement("link");
    l.rel = "stylesheet"; l.href = new URL(`./${f}.css`, import.meta.url).href;
    l.onload = () => done(); l.onerror = () => { console.warn("feature " + f + ": no style sheet"); done(); };
    document.head.append(l);
  });
}
export async function loadFeatures(ctx) {
  const mods = await Promise.all(FEATURES.map(f => import(`./${f}.js`).catch(e => { console.warn("feature " + f + ": " + e.message); return null; })));
  await orLate(Promise.all(mods.map((m, i) => (m && m.css ? styleOf(FEATURES[i]) : null))));
  for (const [i, m] of mods.entries()) {
    if (!m) continue;
    if (m.live !== true) markPending(FEATURES[i]);
    try { if (await orLate(Promise.resolve(m.mount(ctx)).then(() => ""), "late") === "late") console.warn("feature " + FEATURES[i] + ": still mounting"); }
    catch (e) { console.error("feature " + FEATURES[i], e); }
  }
  ctx.ready = true;
}
