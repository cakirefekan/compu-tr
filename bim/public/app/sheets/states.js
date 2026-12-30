// A sheet's information container state and the project's journal (lesson 17; our own light practice of the
// common data environment idea that ISO 19650 describes, not that standard). Pure, like model.js: every operation
// returns a new project; a refusal throws ModelError and changes nothing.
//   STATES = ["wip", "shared", "published"]; MOVES[from] = the states a sheet may go to from there
//   stateOf(p, sheetId) -> state ("wip" when none is stored); journal(p) -> entries, oldest first
//   canMove(p, sheetId, to) -> bool; moveSheet(p, sheetId, to, {date, note}) -> p
// Our rules: a new sheet is work in progress. It is shared after a check; from shared it goes back to work in progress
// (comments to work in) or is published (authorised); a published sheet goes back to work in progress for the next
// round. Work in progress never goes straight to published. Every move needs a date (YYYY-MM-DD) and a note and
// writes one entry to the journal: {seq, sheet, number, name, from, to, date, note}. The journal is the archive:
// nothing here edits or removes an entry, and an entry keeps the sheet's number and name as they were (it stays
// when the sheet is deleted). Undo takes back the whole last step, its entry included, as for every change.
// The state is a label: the sheet stays editable in every state. The fixed copy of a shared or published sheet is the
// PDF the student downloads at that moment.
import * as M from "../model.js";
import * as SM from "./model.js";

const fail = (code, args) => { throw new M.ModelError(code, args); };
export const STATES = ["wip", "shared", "published"];
export const MOVES = { wip: ["shared"], shared: ["wip", "published"], published: ["wip"] };
export const NOTE_MAX = 200;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
export function isDate(s) {
  const m = DATE.exec(String(s ?? "")); if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}
export function stateOf(p, sheetId) {
  const s = SM.sheet(p, sheetId); if (!s) fail("NO_SHEET", { id: sheetId });
  return s.state || "wip";
}
export const journal = (p) => (p.journal || []).slice();
export function canMove(p, sheetId, to) {
  const s = SM.sheet(p, sheetId);
  return !!s && (MOVES[s.state || "wip"] || []).includes(to);
}
export function moveSheet(p, sheetId, to, { date, note } = {}) {
  const s = SM.sheet(p, sheetId); if (!s) fail("NO_SHEET", { id: sheetId });
  if (!STATES.includes(to)) fail("STATE_UNKNOWN", { state: String(to) });
  const from = s.state || "wip";
  if (!MOVES[from].includes(to)) fail("STATE_MOVE", { from, to });
  if (!isDate(date)) fail("STATE_DATE", { date: String(date ?? "") });
  const n = String(note ?? "").trim();
  if (!n) fail("STATE_NOTE_EMPTY");
  if (n.length > NOTE_MAX) fail("STATE_NOTE_LONG", { max: NOTE_MAX });
  const log = journal(p), seq = log.length ? log[log.length - 1].seq + 1 : 1;
  return { ...p, sheets: p.sheets.map(x => (x.id === sheetId ? { ...x, state: to } : x)),
    journal: [...log, { seq, sheet: sheetId, number: s.number, name: s.name, from, to, date, note: n }] };
}
