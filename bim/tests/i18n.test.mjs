// node bim/tests/i18n.test.mjs: Turkish and English from the start (p1-spec.md §8): every strings.js key in both
// languages; every parameter, choice, layer function, category, group, library name and message key the kernel
// uses has its text; built-in labels are unique within each template in each language (formulas read them); every
// string the interface asks for, and each tool's name, modes and hints, exists.
import { readFileSync, readdirSync } from "node:fs";
import { test, done, assert } from "./lib.mjs";
const { S } = await import("../public/app/strings.js");
const P = await import("../public/app/params.js");
const Lib = await import("../public/app/library.js");
const { CATEGORIES } = await import("../public/app/model.js");
const I = await import("../public/app/i18n.js");
const Tools = await import("../public/app/tools.js");
const app = new URL("../public/app/", import.meta.url);
const files = [...readdirSync(app).filter(f => f.endsWith(".js")), ...readdirSync(new URL("geom/", app)).map(f => "geom/" + f), ...readdirSync(new URL("views/", app)).map(f => "views/" + f), ...readdirSync(new URL("annot/", app)).map(f => "annot/" + f), ...readdirSync(new URL("sheets/", app)).map(f => "sheets/" + f)];
const code = files.map(f => readFileSync(new URL(f, app), "utf8")).join("\n"), modelCode = readFileSync(new URL("model.js", app), "utf8"), formulaCode = readFileSync(new URL("../core/formula.js", app), "utf8");  // (app/formula.js re-exports the core's)

test("both languages", () => {
  assert.deepEqual(Object.keys(S.tr).sort(), Object.keys(S.en).sort());
  for (const l of ["tr", "en"]) for (const [k, v] of Object.entries(S[l])) assert.ok(typeof v === "string" && v.trim(), l + " " + k);
  // the places to fill are the same in both
  for (const k of Object.keys(S.tr)) assert.deepEqual((S.tr[k].match(/\{\w+\}/g) || []).sort(), (S.en[k].match(/\{\w+\}/g) || []).sort(), k);
  assert.equal(I.t("level.default", { n: 2 }, "en"), "Level 2"); assert.equal(I.t("level.default", { n: 2 }, "tr"), "Kat 2");
  assert.equal(I.lang(), "tr"); I.setLang("en"); assert.equal(I.say("mat.brick"), "Brick"); I.setLang("tr"); assert.equal(I.say("mat.brick"), "Tuğla"); assert.equal(I.say("My name"), "My name");
});
test("every key used has a text", () => {
  const want = new Set();
  for (const k of P.builtinKeys()) want.add("param." + k);
  for (const t of P.TEMPLATES) for (const d of P.defsFor(t)) for (const o of d.options || []) want.add("choice." + o);
  for (const f of P.LAYER_FUNCTIONS) want.add("layer." + f);
  for (const c of CATEGORIES) want.add("cat." + c);
  for (const g of P.GROUPS) want.add("group." + g);
  for (const k of P.KINDS) want.add("kind." + k);
  for (const f of [...Lib.SYSTEM, ...Lib.LOADABLE]) { want.add(f.name); for (const t of f.types) want.add(t.name); }
  for (const m of Lib.MATERIALS) want.add(m.name);
  for (const m of code.matchAll(/"((?:issue|err\.\w+|room|level|project|ifc)\.[A-Za-z_.]+)"/g)) if (!m[1].endsWith(".")) want.add(m[1]);
  for (const m of code.matchAll(/fail\("([A-Z_]+)"/g)) want.add("err.model." + m[1]);
  for (const m of code.matchAll(/new (?:M\.)?ModelError\("([A-Z_]+)"/g)) want.add("err.model." + m[1]);
  for (const k of ["face.ext", "face.int", "core.ext", "core.int", "center", "axis", "end.a", "end.b", "grid", "line", "face", "face.top", "face.bottom", "level", "arc", "point"]) want.add("ref." + k);
  void modelCode;
  for (const m of code.matchAll(/(?:return|why =) "((?:LAYERS|SKETCH)_[A-Z_]+)"/g)) want.add("err.model." + m[1]);
  for (const m of code.matchAll(/new FormulaError\("([A-Z_]+)"/g)) want.add("err.formula." + m[1]);
  for (const m of formulaCode.matchAll(/fail\("([A-Z_]+)"/g)) want.add("err.formula." + m[1]);
  for (const m of code.matchAll(/new FileError\("([A-Z_]+)"/g)) want.add("err.file." + m[1]);
  for (const m of code.matchAll(/error: "([A-Z_]+)"/g)) want.add("issue." + m[1]);
  for (const c of ["SYNTAX", "UNKNOWN_NAME", "UNKNOWN_FUNCTION", "ARITY", "UNITS", "KIND", "SCOPE", "CYCLE", "NOT_IMPLEMENTED", "DOMAIN", "SELF"]) want.add("err.formula." + c);
  const missing = [...want].filter(k => !I.has(k));
  assert.deepEqual(missing, [], "no text for: " + missing.join(", "));
  assert.ok(want.size > 200);
});
test("labels unique per template", () => {
  for (const t of P.TEMPLATES) for (const l of ["tr", "en"]) {
    const seen = new Map();
    for (const d of P.defsFor(t)) { const s = I.label(d.key, l); assert.ok(!seen.has(s), `${t} ${l}: "${s}" for ${seen.get(s)} and ${d.key}`); seen.set(s, d.key); }
  }
});
test("the interface's strings", () => {
  // every key the interface asks for (app/ui, plan.js, tools.js, view3d.js, index.html), and each tool's name, modes and hints
  const ui = ["ui/main.js", "ui/state.js", "ui/fields.js", "ui/properties.js", "ui/typeeditor.js", "ui/levels.js", "ui/browser.js", "ui/views.js", "ui/viewprops.js", "ui/vg.js", "ui/templates.js", "ui/newview.js", "views/pane.js", "views/export.js", "tools.js", "view3d.js", "annot-tools.js", "ui/sheets.js", "ui/sheetdialogs.js", "ui/annotprops.js", "ui/schedule.js"].map(f => readFileSync(new URL(f, app), "utf8")).join("\n")
    + readFileSync(new URL("../index.html", app), "utf8");
  const want = new Set();
  for (const m of ui.matchAll(/\bt\("([a-zA-Z0-9_.]+)"/g)) if (!m[1].endsWith(".")) want.add(m[1]);
  for (const m of ui.matchAll(/data-t(?:-title)?="([a-zA-Z0-9_.]+)"/g)) want.add(m[1]);
  for (const m of ui.matchAll(/"(ui\.[a-zA-Z0-9_.]+)"/g)) if (!m[1].endsWith(".")) want.add(m[1]);   // (a prefix: "ui.v.detail." + d)
  for (const [id, T] of Object.entries(Tools.TOOLS)) {
    want.add("tool." + id);
    for (const m of T.modes || [null]) { if (m) want.add("mode." + m); for (const step of ["first", "next"]) want.add(`hint.${id}${m ? "." + m : ""}.${step}`); }
  }
  const missing = [...want].filter(k => !I.has(k));
  assert.deepEqual(missing, [], "no text for: " + missing.join(", "));
  assert.ok(want.size > 150, want.size);
  // and every tool is on the strip once
  assert.deepEqual(Tools.GROUPS.flat().sort(), Object.keys(Tools.TOOLS).sort());
});
done("i18n.test.mjs");
