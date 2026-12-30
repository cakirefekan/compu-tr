// node bim/tests/lesson17-states.test.mjs: lesson 17's light practice of the common data environment idea in the
// tool (sheets/states.js, K20.c): a sheet's information container state (work in progress, shared, published), the
// moves our rules allow, each with a date and a note, and the journal (the archive) that keeps every move; the project
// file keeps both and refuses a broken journal.
import { test, done, assert, M } from "./lib.mjs";
const { SM, ST } = await import("../public/app/sheets/index.js");
const F = await import("../public/app/project-file.js");
const start = () => {
  let p = M.createProject({ name: "L17", guid: "g", date: new Date(0) }), a, b;
  [p, a] = SM.addSheet(p, { number: "A101", name: "Plan", lang: "en" });
  [p, b] = SM.addSheet(p, { number: "A102", name: "Section", lang: "en" });
  return { p, a, b };
};
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };

test("a new sheet is work in progress and moves through shared to published", () => {
  let { p, a, b } = start();
  assert.equal(ST.stateOf(p, a), "wip"); assert.equal(ST.stateOf(p, b), "wip");
  p = ST.moveSheet(p, a, "shared", { date: "2027-01-04", note: "for coordination" });
  assert.equal(ST.stateOf(p, a), "shared"); assert.equal(ST.stateOf(p, b), "wip", "the other sheet keeps its state");
  p = ST.moveSheet(p, a, "published", { date: "2027-01-11", note: "authorised for the next stage" });
  assert.equal(ST.stateOf(p, a), "published");
  p = ST.moveSheet(p, a, "wip", { date: "2027-01-12", note: "next round" });
  assert.equal(ST.stateOf(p, a), "wip");
  assert.deepEqual(ST.MOVES, { wip: ["shared"], shared: ["wip", "published"], published: ["wip"] });
});
test("work in progress never goes straight to published; shared goes back with comments; a move needs a date and a note", () => {
  let { p, a } = start();
  assert.equal(code(() => ST.moveSheet(p, a, "published", { date: "2027-01-04", note: "x" })), "STATE_MOVE");
  assert.equal(ST.canMove(p, a, "published"), false); assert.equal(ST.canMove(p, a, "shared"), true);
  assert.equal(code(() => ST.moveSheet(p, a, "archived", { date: "2027-01-04", note: "x" })), "STATE_UNKNOWN");
  assert.equal(code(() => ST.moveSheet(p, a, "shared", { date: "4.1.2027", note: "x" })), "STATE_DATE");
  assert.equal(code(() => ST.moveSheet(p, a, "shared", { date: "2027-02-30", note: "x" })), "STATE_DATE");
  assert.equal(code(() => ST.moveSheet(p, a, "shared", { date: "2027-01-04", note: "   " })), "STATE_NOTE_EMPTY");
  assert.equal(code(() => ST.moveSheet(p, a, "shared", { date: "2027-01-04", note: "x".repeat(ST.NOTE_MAX + 1) })), "STATE_NOTE_LONG");
  assert.equal(code(() => ST.moveSheet(p, "sh999", "shared", { date: "2027-01-04", note: "x" })), "NO_SHEET");
  assert.equal(ST.stateOf(p, a), "wip"); assert.equal(ST.journal(p).length, 0, "a refusal changes nothing");
  p = ST.moveSheet(p, a, "shared", { date: "2027-01-04", note: "for comment" });
  p = ST.moveSheet(p, a, "wip", { date: "2027-01-06", note: "comments to work in" });
  assert.equal(ST.stateOf(p, a), "wip");
  assert.equal(code(() => SM.setSheet(p, a, { state: "published" })), "UNKNOWN_PARAM", "the state moves only through moveSheet");
});
test("the journal keeps every move in order with the sheet's number and name of that moment, and stays when the sheet goes", () => {
  let { p, a, b } = start();
  p = ST.moveSheet(p, a, "shared", { date: "2027-01-04", note: " for coordination " });
  p = SM.setSheet(p, a, { number: "A201", name: "Ground floor plan" });
  p = ST.moveSheet(p, a, "published", { date: "2027-01-11", note: "authorised" });
  p = ST.moveSheet(p, b, "shared", { date: "2027-01-11", note: "for information" });
  const j = ST.journal(p);
  assert.deepEqual(j.map(e => e.seq), [1, 2, 3]);
  assert.deepEqual(j[0], { seq: 1, sheet: a, number: "A101", name: "Plan", from: "wip", to: "shared", date: "2027-01-04", note: "for coordination" });
  assert.deepEqual([j[1].number, j[1].name, j[1].from, j[1].to], ["A201", "Ground floor plan", "shared", "published"]);
  p = SM.removeSheet(p, b);
  assert.equal(ST.journal(p).length, 3, "the archive keeps the deleted sheet's entry");
  assert.equal(ST.journal(p)[2].number, "A102");
  ST.journal(p).pop(); assert.equal(ST.journal(p).length, 3, "journal() hands out a copy");
});
test("the project file keeps a sheet's state and the journal, and refuses a broken one", () => {
  let { p, a } = start();
  assert.deepEqual(F.validate(JSON.parse(F.toJSON(p))), [], "a project without moves (no state, no journal) is fine");
  p = ST.moveSheet(p, a, "shared", { date: "2027-01-04", note: "for coordination" });
  const q = F.fromJSON(F.toJSON(p));
  assert.equal(ST.stateOf(q, a), "shared"); assert.deepEqual(ST.journal(q), ST.journal(p));
  const o = JSON.parse(F.toJSON(p));
  const bad = (change) => { const x = structuredClone(o); change(x); return F.validate(x).map(r => r[0]); };
  assert.ok(bad(x => { x.sheets[0].state = "archived"; }).includes("sheets[0].state"));
  assert.ok(bad(x => { x.journal[0].seq = 5; }).includes("journal[0]"));
  assert.ok(bad(x => { x.journal[0].note = ""; }).includes("journal[0]"));
  assert.ok(bad(x => { x.journal[0].by = "someone"; }).includes("journal[0].by"));
  // as strict as moveSheet: a date that does not exist, a note over NOTE_MAX, a move the rules do not allow
  assert.ok(bad(x => { x.journal[0].date = "2027-02-31"; }).includes("journal[0]"));
  assert.ok(bad(x => { x.journal[0].note = "x".repeat(ST.NOTE_MAX + 1); }).includes("journal[0]"));
  assert.deepEqual(bad(x => { x.journal[0].note = "x".repeat(ST.NOTE_MAX); }), []);
  assert.ok(bad(x => { x.journal[0].to = "published"; }).includes("journal[0]"));
  assert.ok(bad(x => { x.journal = {}; }).includes("journal"));
});
done("lesson17-states.test.mjs");
