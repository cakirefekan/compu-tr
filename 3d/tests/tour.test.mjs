// node 3d/tests/tour.test.mjs: the first visit's tour (app/tour.js, app/tour-words.js). Its words: the same keys in
// every language, none empty, the same placeholders, plurals with "other"; the fallback chain (requested > en > tr);
// placeholders and plurals filled; the seen flag; what a page load does (start, the chip, nothing); the resume
// after a reload; every step's words there. The page itself: tests/bench/tourcheck.mjs (a real browser).
import assert from "node:assert/strict";
import { TOUR } from "../public/app/tour-words.js";
import * as T from "../public/app/tour.js";
import { FEATURES } from "../public/app/features.js";
import { S } from "../public/app/strings.js";

// ---------- the tables ----------
const langs = Object.keys(TOUR);
assert.ok(langs.includes("tr") && langs.includes("en"), "tr and en");
// (a table is shown only in a language the tool speaks: the tour has exactly the tool's languages, no more, no fewer)
assert.deepEqual(langs.slice().sort(), Object.keys(S).sort(), "the tour's languages are strings.js's languages");
const keys = Object.keys(TOUR.tr).sort();
const holes = (v) => JSON.stringify(v).match(/\{\w+\}/g)?.sort().join() || "";
for (const l of langs) {
  assert.deepEqual(Object.keys(TOUR[l]).sort(), keys, l + ": the same keys as tr");
  assert.ok(TOUR[l]._meta && String(TOUR[l]._meta.name).trim(), l + ": _meta.name");
  assert.ok(["ltr", "rtl"].includes(TOUR[l]._meta.dir), l + ": _meta.dir is ltr or rtl");
  for (const k of keys) {
    if (k === "_meta") continue;
    const v = TOUR[l][k];
    if (v && typeof v === "object") {
      assert.ok(typeof v.other === "string" && v.other.trim(), `${l}.${k}: a plural has "other"`);
      for (const c of Object.keys(v)) assert.ok(["zero", "one", "two", "few", "many", "other"].includes(c), `${l}.${k}: ${c} is a plural category`);
    } else assert.ok(typeof v === "string" && v.trim(), `${l}.${k} is empty`);
    // (a placeholder in one language is in the others: {key} must not get lost in a translation)
    const want = holes(typeof TOUR.tr[k] === "object" ? TOUR.tr[k].other : TOUR.tr[k]), got = holes(typeof v === "object" ? v.other : v);
    assert.equal(got, want, `${l}.${k}: the same placeholders as tr`);
  }
}
// every step's words are in the table
for (const st of T.STEPS) for (const k of [st.t, st.b, ...(st.at || []).flatMap(a => [a.t, a.b])].filter(Boolean)) assert.ok(k in TOUR.tr, "a step's word: " + k);
assert.ok(T.STEPS.length <= 7, "seven steps at most");
assert.ok("help_touch_b" in TOUR.tr && "route_menu_b" in TOUR.tr && "route_phone_b" in TOUR.tr, "the narrow and touch variants");
// the tour is a feature module: words.test.mjs checks its WORDS too
assert.ok(FEATURES.includes("tour"), "features.js loads the tour");
assert.equal(T.WORDS, TOUR);

// ---------- the fallback chain, placeholders, plurals ----------
const fake = {
  tr: { _meta: { name: "Türkçe", dir: "ltr" }, a: "tr a", b: "tr b", only_tr: "yalnız tr", n: { other: "{n} adım" } },
  en: { _meta: { name: "English", dir: "ltr" }, a: "en a", b: "en b", n: { one: "{n} step", other: "{n} steps" } },
  de: { _meta: { name: "Deutsch", dir: "ltr" }, a: "de a", n: { one: "{n} Schritt", other: "{n} Schritte" } },
  ar: { _meta: { name: "العربية", dir: "rtl" }, a: "ar a" },
};
assert.deepEqual(T.chain("de", fake), ["de", "en", "tr"]);
assert.deepEqual(T.chain("de-AT", fake), ["de", "en", "tr"], "a region falls back to its language");
assert.deepEqual(T.chain("xx", fake), ["en", "tr"], "an unknown language: en, then tr");
assert.deepEqual(T.chain("tr", fake), ["tr", "en"]);
assert.equal(T.say("de", "a", {}, fake), "de a");
assert.equal(T.say("de", "b", {}, fake), "en b", "a missing key comes from en");
assert.equal(T.say("de", "only_tr", {}, fake), "yalnız tr", "then from tr");
assert.equal(T.say("de", "nowhere", {}, fake), "nowhere", "a key nowhere is shown as itself, not as undefined");
assert.equal(T.say("en", "n", { n: 1 }, fake), "1 step");
assert.equal(T.say("en", "n", { n: 7 }, fake), "7 steps");
assert.equal(T.say("de", "n", { n: 1 }, fake), "1 Schritt");
assert.equal(T.say("tr", "n", { n: 1 }, fake), "1 adım", "Turkish has one form: other");
assert.equal(T.say("ar", "n", { n: 3 }, fake), "3 steps", "a plural missing in ar comes whole from en, with en's rules");
assert.equal(T.dirOf("ar", fake), "rtl");
assert.equal(T.dirOf("de", fake), "ltr");
assert.equal(T.dirOf("xx", fake), "ltr");
// the real table
assert.equal(T.say("tr", "count", { i: 2, n: 7 }), "2 / 7");
assert.equal(T.say("en", "step_of", { i: 2, n: 7 }), "Step 2 of 7");
assert.equal(T.say("en", "length", { n: 7 }), "7 steps, about a minute");
assert.equal(T.say("en", "length", { n: 1 }), "1 step, about a minute");
assert.equal(T.say("tr", "length", { n: 6 }), "6 adım, bir dakika kadar");
assert.match(T.say("en", "help_b", { key: "Ctrl+K" }), /\(Ctrl\+K\)/);
assert.equal(T.say("en", "count", { i: 1 }), "1 / {n}", "a placeholder without a value stays visible, not undefined");
assert.equal(T.say("fr", "next"), "Next", "a language with no table: English");
// the table a string came from (a fallback is marked with its own lang)
assert.deepEqual(T.sayAt("de", "b", {}, fake), { text: "en b", lang: "en" });
assert.deepEqual(T.sayAt("de", "a", {}, fake), { text: "de a", lang: "de" });
// numbers in the language's own digits
assert.equal(T.say("ar", "c", { i: 5 }, { ar: { _meta: { name: "ar", dir: "rtl" }, c: "{i}" } }), new Intl.NumberFormat("ar").format(5));
// the counter isolated left to right (rtl text would show "5 / 7" as "7 / 5")
assert.equal(T.isoNums("5 / 7"), "\u20665 / 7\u2069");
assert.equal(T.isoNums("خطوة 5 / 7"), "خطوة \u20665 / 7\u2069");
assert.equal(T.isoNums("Step 5 of 7"), "Step 5 of 7", "numbers not joined: left as they are");
// a control's name in bold, after escaping
const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
assert.equal(T.rich("**Yeni bina kur** <x>", esc), "<b>Yeni bina kur</b> &lt;x&gt;");
// the views step: with the storey buttons on screen, or saying how they come
assert.ok(T.STEPS.find(s => s.id === "views").at.some(a => a.need === "storeys") && "views_plain_b" in TOUR.tr, "views: with and without the storey buttons");

// ---------- the seen flag ----------
const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };
const s1 = store();
assert.equal(T.seen(s1), false);
T.markSeen(s1);
assert.equal(T.seen(s1), true);
assert.equal(s1.m.get("compu3d:tour"), "1", "kept as compu3d:tour");
const broken = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("denied"); } };
assert.equal(T.seen(broken), true, "a storage that cannot be read: the tour does not push itself");
assert.doesNotThrow(() => T.markSeen(broken));

// ---------- what a page load does ----------
assert.equal(T.arrival({ seen: false, lesson: false, url: "https://3d.compu.tr/" }), "start");
assert.equal(T.arrival({ seen: true, lesson: false, url: "https://3d.compu.tr/" }), "");
assert.equal(T.arrival({ seen: false, lesson: true, url: "https://3d.compu.tr/" }), "", "never in a lesson");
assert.equal(T.arrival({ seen: false, lesson: false, url: "https://3d.compu.tr/?p=abc123" }), "chip", "a project link: offered, not started");
assert.equal(T.arrival({ seen: false, lesson: false, url: "https://3d.compu.tr/#x=AbC_-1" }), "chip", "a shared link: offered");
assert.equal(T.arrival({ seen: true, lesson: false, url: "https://3d.compu.tr/?p=abc123" }), "");

// ---------- the resume after a reload ----------
const now = 1_000_000_000;
assert.equal(T.resumeOf(JSON.stringify({ step: "tools", at: now - 3000 }), now), "tools");
assert.equal(T.resumeOf(JSON.stringify({ step: "tools", at: now - 10 * 60000 }), now), "", "an old one is forgotten");
assert.equal(T.resumeOf(JSON.stringify({ step: "tools", at: now + 5000 }), now), "", "one from the future is not trusted");
assert.equal(T.resumeOf("not json", now), "");
assert.equal(T.resumeOf(null, now), "");
assert.equal(T.resumeOf(JSON.stringify({ step: 3, at: now }), now), "");
assert.equal(T.resumeOf(JSON.stringify({ step: "views", at: now - 1000, why: "hide" }), now, false), "", "left for another address: not resumed");
assert.equal(T.resumeOf(JSON.stringify({ step: "views", at: now - 1000, why: "hide" }), now, true), "views", "a reload: resumed");
assert.equal(T.resumeOf(JSON.stringify({ step: "welcome", at: now - 1000, why: "lang" }), now, false), "welcome", "the language's change: resumed however the page came back");
console.log("tour ok");
