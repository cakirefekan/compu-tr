// 3d.compu.tr: the "Öznitelikler / Attributes" fold of a selected group's (or library item's) panel (attrs.js holds the
// rules, README "Öznitelikler ve hafif formüller" the scope). Folded until the reader opens it; the full tool only (not in a lesson, not in a
// page's frame). ui.js puts html() in the panel and passes the panel's changes and clicks here.
import * as A from "./attrs.js";
import * as U from "../core/units.js";

export const WORDS = {
  tr: {
    title: "Öznitelikler", intro: "Bu gruba kendi değerlerinizi verin; formüller onları ve grubun ölçülerini kullanabilir.",
    intro_item: "Formül verilen ölçü kendiliğinden hesaplanır; parçalar yeni ölçüye göre yeniden yapılır.",
    sizes: "Ölçüler", own: "Sizin öznitelikleriniz", none: "Henüz öznitelik yok.", add: "+ Öznitelik ekle", remove: "Sil", base: "Öznitelik",
    name: "Ad", kind: "Tür", value: "Değer", formula: "Formül", f_ph: "formül yok", measured: "ölçülür",
    k_length: "Uzunluk", k_number: "Sayı", k_text: "Yazı", k_yesno: "Evet / hayır",
    help: "Örnek: rounddown(Yükseklik / 35 cm) + 1. Uzunluklara birim yazın (35 cm, 0.6 m); ondalık için nokta. İşlevler: round, roundup, rounddown, if(koşul, a, b), and, or, not, sqrt, abs, sin, cos, tan.",
    driven: "Bu ölçüyü bir formül veriyor (Öznitelikler).",
    n_empty: "Ad boş olamaz.", n_chars: "Ad bir harfle başlamalı; harf, rakam, boşluk ve _ kullanılabilir.", n_taken: "Bu ad zaten kullanılıyor.", n_word: "Bu ad formül dilinin bir sözcüğü.",
    bad_value: "Bu değer bu türe uymuyor.", full: "Bir gruba en çok {n} öznitelik verilir.",
    SYNTAX: "Formül okunamadı.", UNKNOWN_NAME: "Bu ad yok: {name}.", UNKNOWN_FUNCTION: "Bu işlev yok: {name}.", ARITY: "{name} işlevine yanlış sayıda değer verildi.",
    UNITS: "Birimler uyuşmuyor.", KIND: "Sonuç bu değerin türüne uymuyor.", CYCLE: "Formüller birbirini döngüyle kullanıyor: {name}.",
    NOT_IMPLEMENTED: "Bu henüz yok: {name}.", DOMAIN: "Hesaplanamadı: sıfıra bölme, eksik değer ya da sıfır ve altı bir ölçü.", SELF: "Formül kendi değerini kullanamaz.", READ_ONLY: "Bu ölçü grubun parçalarından ölçülür; formülle verilmez.",
    hint: "Öneri: {hint}", held: "Formül {got} veriyor; bu öğe {lo} ile {hi} arasını alır, {v} kullanıldı.", in_use: "Bu özniteliği şu formüller kullanıyor: {list}. Önce o formülleri değiştirin.", comma: "Ondalık için virgül değil nokta yazın (0.35 m).",
  },
  en: {
    title: "Attributes", intro: "Give this group values of your own; formulas can use them and the group's sizes.",
    intro_item: "A size given by a formula is worked out by itself; the parts are made again to the new size.",
    sizes: "Sizes", own: "Your attributes", none: "No attributes yet.", add: "+ Add an attribute", remove: "Remove", base: "Attribute",
    name: "Name", kind: "Kind", value: "Value", formula: "Formula", f_ph: "no formula", measured: "measured",
    k_length: "Length", k_number: "Number", k_text: "Text", k_yesno: "Yes / no",
    help: "Example: rounddown(Height / 35 cm) + 1. Give lengths a unit (35 cm, 0.6 m); a point for decimals. Functions: round, roundup, rounddown, if(condition, a, b), and, or, not, sqrt, abs, sin, cos, tan.",
    driven: "A formula gives this size (Attributes).",
    n_empty: "A name cannot be empty.", n_chars: "A name starts with a letter; letters, digits, spaces and _ may follow.", n_taken: "This name is already used.", n_word: "This name is a word of the formula language.",
    bad_value: "This value does not fit this kind.", full: "A group takes at most {n} attributes.",
    SYNTAX: "The formula cannot be read.", UNKNOWN_NAME: "No such name: {name}.", UNKNOWN_FUNCTION: "No such function: {name}.", ARITY: "{name} was given the wrong number of values.",
    UNITS: "The units do not match.", KIND: "The result does not fit this value's kind.", CYCLE: "The formulas use each other in a loop: {name}.",
    NOT_IMPLEMENTED: "Not there yet: {name}.", DOMAIN: "Cannot be worked out: a division by zero, a missing value or a size of zero or less.", SELF: "A formula cannot use its own value.", READ_ONLY: "This size is measured from the group's parts; no formula gives it.",
    hint: "Try: {hint}", held: "The formula gives {got}; this item takes {lo} to {hi}, so {v} is used.", in_use: "These formulas use this attribute: {list}. Change them first.", comma: "Write a point, not a comma, for decimals (0.35 m).",
  },
};
const esc = (x) => String(x ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// which panels the reader opened (by thing): a redraw keeps them open
const opened = new Set();
export const isOpen = (id) => opened.has(id);
export function toggled(details) { const id = details.dataset.attrsFor; if (!id) return; if (details.open) opened.add(id); else opened.delete(id); }

// a formula error in the reader's words
export function message(e, lang) {
  const w = WORDS[lang === "en" ? "en" : "tr"], a = (e && e.args) || {};
  let t = (w[e && e.code] || w.SYNTAX).replace("{name}", a.name || "");
  if (a.hint && a.hint !== "empty" && a.hint !== "end") t += " " + w.hint.replace("{hint}", a.hint);
  return t;
}
const valueText = (kind, v, unit, lang) => (kind === "length" ? U.show(v, unit, lang) : kind === "integer" || kind === "number" ? String(Math.round(v * 1e6) / 1e6).replace(".", lang === "tr" ? "," : ".") : String(v ?? ""));

// the fold: o the thing, S the interface's words (strings.js S), unit the scene's, solved: ed.attrsNow(o)
export function html(o, { S, lang, unit, solved }) {
  const w = WORDS[lang === "en" ? "en" : "tr"], list = (o.attrs && o.attrs.list) || [], drive = (o.attrs && o.attrs.drive) || {};
  const label = A.labelOf(o, S, lang), shown = (f) => A.show(o, f, label, lang), err = (k) => (solved.errors.has(k) ? `<p class="c3-bad c3-attrerr" role="alert">${esc(message(solved.errors.get(k), lang))}</p>` : heldNote(k));
  const heldNote = (k) => { const x = solved.held && solved.held.get(k); return x ? `<p class="c3-muted c3-attrheld">${esc(w.held.replace("{got}", x.got).replace("{lo}", x.lo).replace("{hi}", x.hi).replace("{v}", Math.max(x.lo, Math.min(x.hi, x.got))))}</p>` : ""; };
  const sizes = A.sizesOf(o), n = list.length + Object.keys(drive).length;
  const sizeRows = sizes.map(z => {
    const v = valueText(z.kind, solved.values.get(z.key), unit, lang) + (z.kind === "length" ? " " + unit : "");
    return z.readOnly
      ? `<p class="c3-row c3-attrsize"><span>${esc(label(z.key))}</span> <b>${esc(v)}</b> <small class="c3-muted">${esc(w.measured)}</small></p>`
      : `<label class="c3-row"><span>${esc(label(z.key))} <small>${esc(v)}</small></span><input data-p="attrf" data-k="${esc(z.key)}" type="text" spellcheck="false" autocomplete="off" placeholder="${esc(w.f_ph)}" value="${esc(drive[z.key] ? shown(drive[z.key]) : "")}" aria-label="${esc(label(z.key) + ": " + w.formula)}"></label>${err(z.key)}`;
  }).join("");
  const own = list.map(a => {
    const v = solved.values.get(a.key), kind = a.kind, has = !!a.f;
    const valueField = kind === "yesno"
      ? `<label class="c3-check"><input data-p="attrval" data-k="${esc(a.key)}" type="checkbox"${v ? " checked" : ""}${has ? " disabled" : ""}> ${esc(w.value)}</label>`
      : `<label class="c3-row"><span>${esc(w.value)}${kind === "length" ? ` <small>${esc(unit)}</small>` : ""}</span><input data-p="attrval" data-k="${esc(a.key)}" type="text"${kind === "text" ? "" : ' inputmode="decimal"'} value="${esc(valueText(kind, v, unit, lang))}"${has ? " readonly" : ""}></label>`;
    return `<div class="c3-attr" data-key="${esc(a.key)}">
      <div class="c3-attrhead"><input data-p="attrname" data-k="${esc(a.key)}" value="${esc(a.name)}" maxlength="40" aria-label="${esc(w.name)}">
        <select data-p="attrkind" data-k="${esc(a.key)}" aria-label="${esc(w.kind)}">${A.KINDS.map(k => `<option value="${k}"${kind === k ? " selected" : ""}>${esc(w["k_" + k])}</option>`).join("")}</select>
        <button type="button" class="c3-mini" data-attr-rm="${esc(a.key)}" aria-label="${esc(w.remove + ": " + a.name)}">×</button></div>
      ${valueField}
      <label class="c3-row"><span>${esc(w.formula)}</span><input data-p="attrf" data-k="${esc(a.key)}" type="text" spellcheck="false" autocomplete="off" placeholder="${esc(w.f_ph)}" value="${esc(has ? shown(a.f) : "")}"></label>${err(a.key)}</div>`;
  }).join("");
  return `<details class="c3-attrs" data-attrs-for="${esc(o.id)}"${opened.has(o.id) ? " open" : ""}><summary>${esc(w.title)}${n ? ` <small>(${n})</small>` : ""}</summary>
    <p class="c3-muted">${esc(o.recipe ? w.intro_item : w.intro)}</p>
    <h3 class="c3-sub">${esc(w.sizes)}</h3>${sizeRows}
    <h3 class="c3-sub">${esc(w.own)}</h3>${own || `<p class="c3-muted">${esc(w.none)}</p>`}
    <p><button type="button" class="c3-mini" data-attr-add>${esc(w.add)}</button></p>
    <p class="c3-muted c3-attrhelp">${esc(w.help)}</p></details>`;
}

// a change in the fold -> the new attrs to give ed.setAttrs, or {say: what to tell the reader} (nothing changes)
export function change(o, inp, { S, lang, unit }) {
  const w = WORDS[lang === "en" ? "en" : "tr"], k = inp.dataset.k, p = inp.dataset.p, a = ((o.attrs && o.attrs.list) || []).find(x => x.key === k);
  if (p === "attrf") {
    const text = inp.value.trim(), isSize = !a;
    if (!text) return A.changed(o, isSize ? { drive: [k, null] } : { key: k, f: null });
    const c = A.compileFor(o, k, text, { S });
    if (c.error) return { say: message(c.error, lang) + (/\d,\d/.test(text) ? " " + w.comma : "") };
    return A.changed(o, isSize ? { drive: [k, c.f] } : { key: k, f: c.f });
  }
  if (!a) return { say: "" };
  if (p === "attrname") {
    const n = inp.value.trim().replace(/\s+/g, " "), why = A.nameProblem(o, n, S, k);
    return why ? { say: w["n_" + why] } : A.changed(o, { key: k, name: n });
  }
  if (p === "attrkind") return A.KINDS.includes(inp.value) ? A.changed(o, { key: k, kind: inp.value }) : { say: "" };
  if (p === "attrval") {
    let v;
    if (a.kind === "yesno") v = !!inp.checked;
    else if (a.kind === "text") v = inp.value.slice(0, 200);
    else if (a.kind === "length") v = U.parseLength(inp.value, unit);
    else v = U.parseNumber(inp.value);
    if (v == null || (typeof v === "number" && !Number.isFinite(v))) return { say: w.bad_value };
    return A.changed(o, { key: k, value: v });
  }
  return { say: "" };
}
// a new attribute, named "Öznitelik 1" ("Attribute 1") or the next free number
export function added(o, { S, lang }) {
  const w = WORDS[lang === "en" ? "en" : "tr"], list = (o.attrs && o.attrs.list) || [];
  if (list.length >= A.MAX) return { say: w.full.replace("{n}", A.MAX) };
  let i = list.length + 1; while (A.nameProblem(o, w.base + " " + i, S)) i++;
  return A.changed(o, { key: A.nextKey(o), name: w.base + " " + i, kind: "number", value: 0 });
}
// an attribute removed; refused (with what uses it) while a formula reads it
export function removed(o, key, { S, lang } = {}) {
  const users = A.usersOf(o, key);
  if (users.length) { const w = WORDS[lang === "en" ? "en" : "tr"], label = A.labelOf(o, S, lang); return { say: w.in_use.replace("{list}", users.map(label).join(", ")) }; }
  return A.changed(o, { remove: key });
}
export const drivenNote = (lang) => WORDS[lang === "en" ? "en" : "tr"].driven;
