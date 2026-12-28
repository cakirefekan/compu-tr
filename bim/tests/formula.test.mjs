// node bim/tests/formula.test.mjs: the formula language (p1-spec.md §3): grammar and precedence, every function,
// the units table case by case, the bare-number rule, what is not implemented, names (case, spaces, TR and EN
// labels), DOMAIN errors and error positions.
import { test, done, assert, near, M, familyOfCategory } from "./lib.mjs";
const F = await import("../public/app/formula.js");
const { namesOf } = await import("../public/app/resolve.js");
const CF = await import("../public/core/formula.js"), { DIM } = await import("../public/app/params.js");

test("the core's language", () => {
  // app/formula.js is the core's module, name for name; the kinds that take formulas have the same dimension
  for (const k of Object.keys(CF)) assert.equal(F[k], CF[k], k);
  for (const [k, d] of Object.entries(DIM)) assert.equal(CF.DIM[k] ?? null, d, k);
});

const KIND = { Width: "length", Height: "length", "Rough Width": "length", A: "area", Vol: "volume", Ang: "angle", n: "number", k: "integer", ok: "yesno", label: "text", mat: "material" };
const VAL = { Width: 100, Height: 200, "Rough Width": 50, A: 20000, Vol: 1e6, Ang: 30, n: 3, k: 2, ok: true, label: "x" };
const names = new Map(Object.keys(KIND).map(k => [k, k]));
const ctx = (more = {}) => ({ names, kindOf: (k) => KIND[k], scopeOf: () => "type", scope: "type", ...more });
const scope = (k) => (k in VAL ? F.valueOf(KIND[k], VAL[k]) : undefined);
const run = (text, more) => { const c = F.compile(text, ctx(more)); return { ...F.evaluate(c.ast, scope), canonical: c.canonical, dim: c.dim }; };
const v = (text) => run(text).v;
const err = (text, code, more) => { try { run(text, more); } catch (e) { assert.ok(e instanceof F.FormulaError, String(e)); assert.equal(e.code, code, text + ": " + e.code); return e; } assert.fail(text + " should fail with " + code); };

test("precedence", () => {
  assert.equal(v("2 + 3 * 4"), 14); assert.equal(v("(2 + 3) * 4"), 20); assert.equal(v("10 - 4 - 3"), 3); assert.equal(v("12 / 3 / 2"), 2);
  assert.equal(v("2 ^ 3 ^ 2"), 512); assert.equal(v("-2 ^ 2"), -4); assert.equal(v("(-2) ^ 2"), 4); assert.equal(v("2 * -3"), -6);
  assert.equal(v("1 + 2 > 2 and 3 < 4"), true); assert.equal(v("ok or ok and not(ok)"), true);
  assert.equal(run("Width * 2 + 10 cm").v, 210);
});
test("functions", () => {
  near(v("sqrt(16)"), 4); near(v("abs(-3)"), 3); near(v("sin(30°)"), 0.5); near(v("cos(60 deg)"), 0.5); near(v("tan(45°)"), 1);
  near(v("asin(0.5)"), 30); near(v("acos(0.5)"), 60); near(v("atan(1)"), 45); near(v("pi() * 2"), 2 * Math.PI); near(v("pi"), Math.PI);
  // rounding, as the program's help page gives it (behaviour-map.md §3)
  assert.equal(v("round(3.5)"), 4); assert.equal(v("round(-3.7)"), -4); assert.equal(v("roundup(3.1)"), 4); assert.equal(v("rounddown(3.7)"), 3);
  assert.equal(v("round(Width / 30 cm)"), 3); assert.equal(run("round(Width + 0.4 cm)").v, 100);
  assert.equal(v("if(Width > 1 m, 1, 2)"), 2); assert.equal(v("if(Width = 1 m, 1, 2)"), 1); assert.equal(v("if(Width < 1 m; 1; 2)"), 2);
  assert.equal(v("and(ok, yes)"), true); assert.equal(v("or(no, no, ok)"), true); assert.equal(v("not(ok)"), false);
  assert.equal(v("evet"), true); assert.equal(v("hayır"), false); assert.equal(v("IF(ok, 1, 2)"), 1);
  assert.equal(run('if(ok, "a", "b")').v, "a");
});
test("units", () => {
  const dim = (t) => run(t).dim;
  assert.equal(v("2 m"), 200); assert.equal(v("90 cm"), 90); assert.equal(v("5 mm"), 0.5); assert.equal(v(".5 m"), 50); assert.equal(v("30°"), 30);
  assert.equal(dim("Width + 10 cm"), "L1"); assert.equal(dim("Width * Height"), "L2"); assert.equal(dim("Width * Height * 2 m"), "L3");
  assert.equal(dim("A / Width"), "L1"); assert.equal(dim("Vol / A"), "L1"); assert.equal(dim("Width / Height"), "L0"); assert.equal(dim("Width ^ 2"), "L2");
  assert.equal(dim("sqrt(A)"), "L1"); assert.equal(dim("Ang * 2"), "angle"); assert.equal(dim("Ang / 2"), "angle"); assert.equal(dim("Ang / Ang"), "L0");
  assert.equal(dim("asin(n / 4)"), "angle"); assert.equal(dim("sin(Ang)"), "L0"); assert.equal(dim("abs(-Width)"), "L1"); assert.equal(dim("round(Ang)"), "angle");
  assert.equal(dim("Width > Height"), "bool"); assert.equal(dim("if(ok, Width, 1 m)"), "L1");
  for (const t of ["Width + A", "Width * A * Width", "Width ^ 4", "Width / A", "Ang + Width", "Ang * Ang", "Width / Ang", "sqrt(Width)", "sin(Width)", "asin(Width)",
    "Width > A", "if(ok, Width, A)", "if(Width, 1, 2)", "not(Width)", "ok + 1", "ok > ok", "Width ^ n"]) err(t, "UNITS");
});
test("bare numbers get no unit", () => {
  assert.equal(err("Width + 10", "UNITS").args.hint, "10 cm");
  assert.equal(err("sin(30)", "UNITS").args.hint, "30°");
  assert.equal(err("if(ok, Width, 50)", "UNITS").args.hint, "50 cm");
  assert.equal(err("Width > 1", "UNITS").args.hint, "1 cm");
  assert.equal(run("Width * 2").v, 200);                  // a plain number scales
  err("Width", "KIND", { kind: "number" });             // a length is not a number parameter
  assert.equal(err("2", "KIND", { kind: "length" }).args.hint, "2 cm");
});
test("not implemented", () => {
  for (const t of ["Width <= Height", "Width >= Height", "Width <> Height", "Width != Height"]) err(t, "NOT_IMPLEMENTED");
  assert.equal(err("Width <= Height", "NOT_IMPLEMENTED").args.hint, "not(a > b)");
  for (const t of ["log(2)", "ln(2)", "exp(1)", "LOG(2)"]) err(t, "NOT_IMPLEMENTED");
});
test("names", () => {
  assert.equal(run("Rough Width * 2").v, 100);           // a name with a space, the longest name first
  err("width * 2", "UNKNOWN_NAME");                     // names are case sensitive
  err("WIDTH", "UNKNOWN_NAME");
  err("foo(2)", "UNKNOWN_FUNCTION");
  err("mat * 2", "KIND"); err("label + 1", "UNITS");
  err("Width", "SELF", { self: "Width" });
  // a type formula may not use an instance parameter
  err("Width * 2", "SCOPE", { scopeOf: (k) => (k === "Width" ? "instance" : "type") });
  // TR and EN labels of a real family: the same stored text
  const p = M.createProject({ guid: "g" }), door = familyOfCategory(p, "door"), nm = namesOf(door);
  const dctx = { names: nm, kindOf: (k) => M.defOf(door, k)?.kind, scopeOf: (k) => M.defOf(door, k)?.scope, scope: "instance", kind: "length" };
  const tr = F.compile("Denizlik yüksekliği + Yükseklik", dctx), en = F.compile("Sill height + Height", dctx), keys = F.compile("sillHeight + height", dctx);
  assert.equal(tr.canonical, "sillHeight + height"); assert.equal(en.canonical, tr.canonical); assert.equal(keys.canonical, tr.canonical);
  const { label } = { label: (k) => ({ sillHeight: "Denizlik yüksekliği", height: "Yükseklik" })[k] };
  assert.equal(F.display(tr.ast, label, "tr"), "Denizlik yüksekliği + Yükseklik");
});
test("canonical text reads back the same", () => {
  for (const t of ["Width*2+10cm", "(Width+Height)*2", "-(2^2)", "if(ok,Width,1m)", "ok and ok or not(ok)", "2^3^2", "(2^3)^2", "Width-(Height-Width)", "Width/(2*3)", "round(Width/30cm)*30cm", "30°*2", "yes"]) {
    const c = F.compile(t, ctx()), again = F.compile(c.canonical, ctx());
    assert.equal(again.canonical, c.canonical, t);
    assert.deepEqual(F.evaluate(again.ast, scope), F.evaluate(c.ast, scope), t);
  }
});
test("domain", () => {
  for (const t of ["sqrt(-1)", "Width / 0 cm", "1 / 0", "asin(2)", "acos(-1.5)", "tan(90°)"]) { const c = F.compile(t, ctx()); assert.throws(() => F.evaluate(c.ast, scope), (e) => e.code === "DOMAIN", t); }
  const c = F.compile("Width * 2", ctx()); assert.throws(() => F.evaluate(c.ast, () => undefined), (e) => e.code === "DOMAIN");
});
test("syntax and positions", () => {
  for (const t of ["2 +", "(2", "2 3", "Width Height", "*2", "", "if(ok, 1, 2", "1 < 2 < 3", '"open', "2..3", "Width # 2"]) err(t, "SYNTAX");
  err("sqrt(1, 2)", "ARITY"); err("if(ok, 1)", "ARITY"); err("not()", "ARITY");
  const e = err("Width + foo", "UNKNOWN_NAME"); assert.equal(e.pos, 8); assert.equal(e.len, 3);
  const u = err("Height * 2 + Width + 10", "UNITS"); assert.equal(u.pos, 0); assert.equal(u.len, 23);
  const n = err("2 * (Width <= 1 m)", "NOT_IMPLEMENTED"); assert.equal(n.pos, 11); assert.equal(n.len, 2);
  assert.equal(err("Width ^ 2 + ", "SYNTAX").pos, 12);
});
test("deps and integers", () => {
  assert.deepEqual([...F.compile("Width + if(ok, Height, Rough Width)", ctx()).deps].sort(), ["Height", "Rough Width", "Width", "ok"]);
  assert.equal(F.toKind("integer", { v: 2.6, dim: "L0" }), 3);
  assert.equal(F.compile("n * 1.5", ctx({ kind: "integer" })).dim, "L0");
});
done("formula.test.mjs");
