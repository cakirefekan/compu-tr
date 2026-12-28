// node bim/tests/schedules.test.mjs: schedules (p2a-spec.md §7, behaviour-map §21): door and window schedules with
// their default fields; the fields of a category; each filter operator, case sensitivity, at most 8 filters; sort and
// then-by; itemize off collapses (no sort: one row); headers, footers with count and totals, blank lines, grand
// totals; a cell edited (an instance value on one or many elements, a type value on every element of the type);
// read-only cells; the schedule follows the model; delimited text with each delimiter and qualifier; the file.
import { test, done, assert, near, M, evaluate, house, typeNamed } from "./lib.mjs";
const SC = await import("../public/app/schedule.js");
const F = await import("../public/app/project-file.js");
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
function doors() {
  let { p, l0, l1, walls } = house({ w: 800, d: 600 }), id; const ds = [], ws = [];
  const d80 = typeNamed(p, "door", "type.door.80x210"), d90 = typeNamed(p, "door", "type.door.90x210"), w60 = typeNamed(p, "window", "type.window.60x60"), w120 = typeNamed(p, "window", "type.window.120x150");
  for (const [ty, w, t] of [[d90, 0, 150], [d80, 0, 400], [d90, 0, 650], [d80, 2, 300]]) { [p, id] = M.addDoor(p, { type: ty, host: walls[w], t }); ds.push(id); }
  for (const [ty, w, t] of [[w60, 1, 150], [w120, 1, 400], [w120, 3, 300]]) { [p, id] = M.addWindow(p, { type: ty, host: walls[w], t }); ws.push(id); }
  // an upper wall with a door, on the other level
  let up; [p, up] = M.addWall(p, { a: [0, 0], b: [800, 0], level: l1 }); [p, id] = M.addDoor(p, { type: d90, host: up, t: 200 }); ds.push(id);
  return { p, l0, l1, ds, ws, d80, d90, w60, w120 };
}
const texts = (R) => R.rows.map(r => r.cells.map(c => c.text));
const col = (R, k) => R.rows.filter(r => r.kind === "item").map(r => r.cells[R.keys.indexOf(k)].text);

test("door and window schedules with their default fields", () => {
  let { p, ds, ws } = doors(), a, b;
  [p, a] = SC.addSchedule(p, { category: "door", lang: "tr" });
  [p, b] = SC.addSchedule(p, { category: "window", lang: "en" });
  assert.equal(SC.schedule(p, a).name, "Kapı listesi"); assert.equal(SC.schedule(p, b).name, "Window Schedule");
  const R = SC.rows(p, evaluate(p), a, { lang: "en" });
  assert.deepEqual(R.head, ["Mark", "Family and type", "Width", "Height", "Level"]);
  assert.equal(R.rows.length, ds.length);
  assert.deepEqual(col(R, "mark"), ["1", "2", "3", "4", "5"]);
  assert.equal(SC.rows(p, evaluate(p), b, { lang: "en" }).rows.length, ws.length);
  assert.equal(code(() => SC.addSchedule(p, { category: "level" })), "KIND");
  assert.equal(code(() => SC.addSchedule(p, { category: "door", name: "Window Schedule" })), "NAME_TAKEN");
});
test("fieldsOf: the category's parameters, Family, Type, Family and type, Level, Count", () => {
  const { p } = doors(), keys = SC.fieldsOf(p, "door", "en").map(f => f.key);
  for (const k of ["mark", "width", "height", "sillHeight", "fireRating", "family", "type", "familyType", "level", "count"]) assert.ok(keys.includes(k), k);
  assert.ok(SC.fieldsOf(p, "room", "en").find(f => f.key === "area").readOnly);
  assert.ok(SC.fieldsOf(p, "column", "en").some(f => f.key === "width"), "a category with no family loaded: the library's");
});
test("filters: each operator, case sensitive, all must hold, at most 8", () => {
  let { p, l1 } = doors(), s;
  [p, s] = SC.addSchedule(p, { category: "door", fields: ["mark", "width", "level", "comments"] });
  const n = (filters) => SC.rows(SC.setSchedule(p, s, { filters }), evaluate(p), s, { lang: "en" }).rows.length;
  assert.equal(n([{ key: "width", op: "eq", value: "0.9" }]), 3);
  assert.equal(n([{ key: "width", op: "ne", value: "90 cm" }]), 2);
  assert.equal(n([{ key: "width", op: "gt", value: "0.85" }]), 3);
  assert.equal(n([{ key: "width", op: "lt", value: "0.85" }]), 2);
  assert.equal(n([{ key: "level", op: "eq", value: M.element(p, l1).values.name }]), 1);
  assert.equal(n([{ key: "familyType", op: "contains", value: "80" }]), 2);
  assert.equal(n([{ key: "mark", op: "begins", value: "1" }]), 1);
  assert.equal(n([{ key: "width", op: "eq", value: "0.9" }, { key: "mark", op: "ne", value: "1" }]), 2, "all filters hold");
  // case sensitive (behaviour-map §21)
  let q = M.setParam(p, doors().ds[0], "comments", "Yangın");
  assert.equal(SC.rows(SC.setSchedule(q, s, { filters: [{ key: "comments", op: "eq", value: "yangın" }] }), evaluate(q), s, {}).rows.length, 0);
  assert.equal(SC.rows(SC.setSchedule(q, s, { filters: [{ key: "comments", op: "eq", value: "Yangın" }] }), evaluate(q), s, {}).rows.length, 1);
  // a hidden field filters too
  const hid = SC.setSchedule(p, s, { fields: [{ key: "mark" }, { key: "width", hidden: true }], filters: [{ key: "width", op: "eq", value: "0.8" }] });
  const Rh = SC.rows(hid, evaluate(hid), s, { lang: "en" }); assert.deepEqual(Rh.head, ["Mark"]); assert.equal(Rh.rows.length, 2);
  assert.equal(code(() => SC.setSchedule(p, s, { filters: Array(9).fill({ key: "mark", op: "eq", value: "" }) })), "TOO_MANY_FILTERS");
  assert.equal(code(() => SC.setSchedule(p, s, { filters: [{ key: "nope", op: "eq", value: "" }] })), "BAD_FILTER");
});
test("sort and then by", () => {
  let { p } = doors(), s;
  [p, s] = SC.addSchedule(p, { category: "door", fields: ["mark", "type", "width"] });
  p = SC.setSchedule(p, s, { sort: [{ key: "width", desc: true }, { key: "mark", desc: true }] });
  const R = SC.rows(p, evaluate(p), s, { lang: "en" });
  assert.deepEqual(col(R, "mark"), ["5", "3", "1", "4", "2"]);
  // text in natural order: 10 after 9
  let q = M.setParam(p, doors().ds[0], "mark", "10");
  q = SC.setSchedule(q, s, { sort: [{ key: "mark" }] });
  assert.deepEqual(col(SC.rows(q, evaluate(q), s, {}), "mark"), ["2", "3", "4", "5", "10"]);
  assert.equal(code(() => SC.setSchedule(p, s, { sort: Array(5).fill({ key: "mark" }) })), "TOO_MANY_SORTS");
});
test("itemize off: rows of equal sort values collapse, counted; no sort key: one row", () => {
  let { p } = doors(), s;
  [p, s] = SC.addSchedule(p, { category: "door", fields: ["familyType", "width", "mark", "count"] });
  p = SC.setSchedule(p, s, { itemize: false, sort: [{ key: "familyType" }] });
  const R = SC.rows(p, evaluate(p), s, { lang: "en" });
  assert.equal(R.rows.length, 2);
  assert.deepEqual(R.rows.map(r => r.cells[3].text), ["2", "3"]);
  assert.deepEqual(R.rows.map(r => r.cells[2].text), ["—", "—"], "marks differ: a dash");
  assert.deepEqual(R.rows.map(r => r.ids.length), [2, 3]);
  const one = SC.setSchedule(p, s, { sort: [] }), R1 = SC.rows(one, evaluate(one), s, {});
  assert.equal(R1.rows.length, 1); assert.equal(R1.rows[0].cells[3].text, "5");
});
test("headers, footers with count and totals, blank lines, grand totals", () => {
  let { p } = doors(), s;
  [p, s] = SC.addSchedule(p, { category: "door", fields: ["mark", "type", "width", "count"] });
  p = SC.setSchedule(p, s, { sort: [{ key: "type", header: true, footer: true, blank: true }], grandTotals: true });
  const R = SC.rows(p, evaluate(p), s, { lang: "en" });
  assert.deepEqual(R.rows.map(r => r.kind), ["header", "item", "item", "footer", "blank", "header", "item", "item", "item", "footer", "blank", "total"]);
  const foot = R.rows[3]; assert.equal(foot.cells[3].text, "2"); assert.equal(foot.cells[2].text, "1.6", "the widths' total (m)");
  assert.equal(R.rows.at(-1).cells[3].text, "5"); assert.equal(R.rows.at(-1).cells[0].text, "Grand total");
});
test("setCell: an instance value on one or many elements, a type value on every element of the type", () => {
  let { p, ds, d90 } = doors(), s;
  [p, s] = SC.addSchedule(p, { category: "door", fields: ["mark", "width", "comments", "familyType"] });
  let R = SC.rows(p, evaluate(p), s, {});
  p = SC.setCell(p, evaluate(p), s, R.rows[0].ids, "mark", "D-01");
  assert.equal(M.element(p, ds[0]).values.mark, "D-01");
  R = SC.rows(p, evaluate(p), s, {}); assert.equal(R.rows[0].cells[0].text, "D-01", "the schedule follows the model");
  // a type value: all doors of the type change (behaviour-map §21)
  assert.equal(SC.cellReach(p, R.rows[0].ids, "width"), 3);
  p = SC.setCell(p, evaluate(p), s, R.rows[0].ids, "width", "1,0");
  assert.equal(M.instancesOf(p, d90).every(e => evaluate(p).values(e.id).width === 100), true);
  // review P11: a type width wider than one of its doors' walls is refused, nothing changed
  assert.equal(code(() => SC.setCell(p, evaluate(p), s, R.rows[0].ids, "width", "50")), "WALL_TOO_SHORT");
  // a collapsed row: the instance value goes to each element of it
  let q = SC.setSchedule(p, s, { itemize: false, sort: [{ key: "familyType" }] });
  const Rq = SC.rows(q, evaluate(q), s, {}), row = Rq.rows.find(r => r.ids.length === 2);
  q = SC.setCell(q, evaluate(q), s, row.ids, "comments", "Yangın kapısı");
  assert.ok(row.ids.every(id => M.element(q, id).values.comments === "Yangın kapısı"));
  assert.ok(!Rq.rows[0].cells.find(c => c.key === "familyType").editable);
  assert.equal(code(() => SC.setCell(p, evaluate(p), s, R.rows[0].ids, "familyType", "x")), "READ_ONLY");
  // rooms: the area is read only, the number unique
  let { p: r } = doors(), rs, r1, r2;
  [r, r1] = M.addRoom(r, { point: [200, 200], level: M.levels(r)[0].id }); [r, r2] = M.addRoom(r, { point: [500, 200], level: M.levels(r)[0].id });
  [r, rs] = SC.addSchedule(r, { category: "room" });
  const Rr = SC.rows(r, evaluate(r), rs, {});
  assert.equal(Rr.rows[0].cells.find(c => c.key === "area").editable, false);
  assert.equal(code(() => SC.setCell(r, evaluate(r), rs, Rr.rows[0].ids, "area", "5")), "READ_ONLY");
  assert.equal(code(() => SC.setCell(r, evaluate(r), rs, Rr.rows[0].ids, "number", M.element(r, r2).values.number)), "NUMBER_TAKEN");
  r = SC.setCell(r, evaluate(r), rs, Rr.rows[0].ids, "name", "Salon"); assert.equal(M.element(r, r1).values.name, "Salon");
});
test("toText: delimiters and qualifiers, one header row", () => {
  let { p } = doors(), s;
  [p, s] = SC.addSchedule(p, { category: "door", fields: ["mark", "width"] });
  p = SC.setCell(p, evaluate(p), s, SC.rows(p, evaluate(p), s, {}).rows[0].ids, "mark", 'A "1"');
  const R = SC.rows(p, evaluate(p), s, { lang: "en" });
  const tab = SC.toText(R, { delimiter: "\t", qualifier: '"' }).split("\r\n");
  assert.equal(tab[0], '"Mark"\t"Width"'); assert.equal(tab[1], '"A ""1"""\t"0.9"'); assert.equal(tab.length, R.rows.length + 2);
  assert.equal(SC.toText(R, { delimiter: ",", qualifier: "" }).split("\r\n")[2], "2,0.8");
  assert.equal(SC.toText(R, { delimiter: ";", qualifier: "'" }).split("\r\n")[2], "'2';'0.8'");
  assert.equal(SC.toText(R, { delimiter: " ", qualifier: "" }).split("\r\n")[0], "Mark Width");
  const tr = SC.toText(SC.rows(p, evaluate(p), s, { lang: "tr" }));
  assert.ok(tr.startsWith('"İşaret"') || tr.split("\r\n")[2].includes("0,8"), tr.slice(0, 40));
});
test("schedules in the file and removed", () => {
  let { p } = doors(), s;
  [p, s] = SC.addSchedule(p, { category: "door" });
  p = SC.setSchedule(p, s, { filters: [{ key: "width", op: "gt", value: "0.5" }], sort: [{ key: "mark", desc: true }] });
  const back = F.fromJSON(F.toJSON(p)); assert.deepEqual(back.schedules, p.schedules);
  p = SC.renameSchedule(p, s, "Kapılar"); assert.equal(SC.schedule(p, s).name, "Kapılar");
  p = SC.removeSchedule(p, s); assert.equal(SC.schedules(p).length, 0);
  assert.equal(code(() => SC.removeSchedule(p, s)), "NO_SCHEDULE"); void near;
});
done("schedules.test.mjs");
