// node 3d/tests/i18n-live.test.mjs: the language changed in place (app/i18n-live.js): the live tables, the marked
// words put in again, the callbacks in their order and once each, the ones of an element gone dropped, a callback
// that throws not stopping the others, unsubscribing, the pending parts, and no callbacks left behind
import * as I from "../public/app/i18n-live.js";
import { S, TIPS } from "../public/app/strings.js";
import assert from "node:assert/strict";

// a few elements of a page, enough for apply(): dataset, attributes, text, querySelectorAll of the marked ones
function el(data = {}, text = "") {
  const attrs = new Map(), e = { dataset: { ...data }, textContent: text, isConnected: true, kids: [],
    getAttribute: (a) => (attrs.has(a) ? attrs.get(a) : null), setAttribute: (a, v) => attrs.set(a, String(v)),
    matches: () => Object.keys(e.dataset).some(k => /^t($|[A-Z])/.test(k)),
    querySelectorAll: () => { const out = []; const walk = (x) => x.kids.forEach(k => { if (k.matches()) out.push(k); walk(k); }); walk(e); return out; } };
  return e;
}
const T = { tr: { hello: "Merhaba", bye: "Hoşça kal" }, en: { hello: "Hello", bye: "Goodbye" } };
I.initLang("tr");
I.addTable("s", S); I.addTable("t", T); I.addTable("tips", (k, L) => TIPS[L][k]);

// lang(), live(): read the language now
{
  const s = I.live(S), t = I.live(T);
  assert.equal(I.lang(), "tr");
  assert.equal(s.help, S.tr.help); assert.equal(t.hello, "Merhaba");
  assert.ok("hello" in t); assert.deepEqual(Object.keys(t), ["hello", "bye"]);
  I.setLang("en");
  assert.equal(I.lang(), "en"); assert.equal(s.help, S.en.help); assert.equal(t.hello, "Hello");
  I.setLang("tr");
}
// word(): the default table, a named one, a function table (a tooltip's name is its first part), nothing
{
  assert.equal(I.word("help"), S.tr.help);
  assert.equal(I.word("t:bye"), "Hoşça kal");
  assert.equal(I.word("t:bye", "en"), "Goodbye");
  assert.equal(I.word("tips:undo"), TIPS.tr.undo[0]);
  assert.equal(I.word("none:x"), ""); assert.equal(I.word("t:nothing"), "");
}
// apply(): the text and the attributes of the marked elements, and nothing else
{
  const root = el(), a = el({ t: "t:hello" }, "Merhaba"), b = el({ tAria: "t:bye", tTitle: "help" }), c = el({}, "Merhaba"), d = el({ tPlaceholder: "t:hello", tTipraw: "t:bye", tLabel: "t:hello" });
  root.kids.push(a, c); a.kids.push(b); c.kids.push(d);
  I.setLang("en", { root });
  assert.equal(a.textContent, "Hello"); assert.equal(b.getAttribute("aria-label"), "Goodbye"); assert.equal(b.getAttribute("title"), S.en.help);
  assert.equal(c.textContent, "Merhaba", "an unmarked element is left alone");
  assert.equal(d.getAttribute("placeholder"), "Hello"); assert.equal(d.getAttribute("data-tipraw"), "Goodbye"); assert.equal(d.getAttribute("label"), "Hello");
  assert.equal(I.apply(root), 0, "a second time: nothing to change");
  I.setLang("tr", { root }); assert.equal(a.textContent, "Merhaba");
}
// callbacks: in rising order, then as they came; once per change; the same language is no change
{
  const seen = [], offs = [
    I.onLangChange((l, was) => seen.push("panel " + l + " " + was), { order: I.ORDER.panel }),
    I.onLangChange(() => seen.push("state"), { order: I.ORDER.state }),
    I.onLangChange(() => seen.push("shell a"), { order: I.ORDER.shell }),
    I.onLangChange(() => seen.push("shell b"), { order: I.ORDER.shell }),
    I.onLangChange(() => seen.push("layout"), { order: I.ORDER.layout }),
  ];
  const r = I.setLang("en");
  assert.deepEqual(seen, ["state", "shell a", "shell b", "panel en tr", "layout"]);
  assert.ok(r.changed && r.ran === 5 && r.ms >= 0);
  assert.deepEqual(I.setLang("en"), { changed: false, ms: 0, ran: 0 }, "the language it has: nothing runs");
  assert.equal(seen.length, 5);
  assert.equal(I.setLang("xx").changed, true, "anything but en is Türkçe"); assert.equal(I.lang(), "tr");
  offs.forEach(f => f()); offs.forEach(f => f());   // (twice: harmless)
  assert.equal(I.subscribers(), 0);
}
// a callback that throws: said, the others run; one that unsubscribes another while running: that one does not run
{
  const said = [], e0 = console.error; console.error = (...a) => said.push(a.join(" "));
  let ran = 0, offB = null;
  const offA = I.onLangChange(() => { offB(); throw new Error("boom"); });
  offB = I.onLangChange(() => { ran += 100; });
  const offC = I.onLangChange(() => { ran++; });
  I.setLang("en"); console.error = e0;
  assert.equal(ran, 1); assert.equal(said.length, 1); assert.match(said[0], /boom/);
  offA(); offC(); assert.equal(I.subscribers(), 0);
}
// an element's callback: dropped once the element is out of the page (a panel drawn again leaves no callbacks behind)
{
  let n = 0;
  for (let i = 0; i < 50; i++) { const box = el(); I.onLangChange(() => { n++; }, { el: box }); box.isConnected = false; }
  const keep = el(); const off = I.onLangChange(() => { n += 1000; }, { el: keep });
  assert.equal(I.subscribers(), 51);
  I.setLang("tr");
  assert.equal(n, 1000); assert.equal(I.subscribers(), 1, "the 50 gone are dropped");
  off(); assert.equal(I.subscribers(), 0);
}
// a callback added by a callback: not run in the change that added it, run in the next
{
  let late = 0; const offs = [];
  offs.push(I.onLangChange(() => { if (offs.length === 1) offs.push(I.onLangChange(() => { late++; })); }));
  I.setLang("en"); assert.equal(late, 0); I.setLang("tr"); assert.equal(late, 1);
  offs.forEach(f => f()); assert.equal(I.subscribers(), 0);
}
// the parts that cannot follow yet
{
  assert.deepEqual(I.pending(), []);
  I.markPending("lists"); I.markPending("sheets"); I.markPending("lists");
  assert.deepEqual(I.pending(), ["lists", "sheets"]);
  I.markLive("lists"); assert.deepEqual(I.pending(), ["sheets"]); I.markLive("sheets"); assert.deepEqual(I.pending(), []);
}
// fast: a thousand marked elements and a hundred callbacks in well under the page's budget
{
  const root = el(); for (let i = 0; i < 1000; i++) root.kids.push(el({ t: i % 2 ? "t:hello" : "help", tAria: "t:bye" }));
  const offs = Array.from({ length: 100 }, () => I.onLangChange(() => { }));
  const r = I.setLang("en", { root });
  assert.ok(r.ms < 50, "took " + r.ms + " ms");
  offs.forEach(f => f());
}
console.log("i18n-live: ok");
