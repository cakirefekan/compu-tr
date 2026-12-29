// The sample house (Help › Sample house, the start card): built with the kernel, as a student would build it —
// two levels, four walls up to Level 1, a floor, a door, a window, a room with its tag, a section across, and sheet A101 with the
// ground floor plan on it. A new project, one step of undo like New project.
import * as M from "../model.js";
import * as VM from "../views/model.js";
import { evaluate } from "../evaluate.js";
import { SM } from "../sheets/index.js";
import { t } from "../i18n.js";

export function sampleHouse(lang) {
  let p = M.createProject({ name: t("shell.sample.name"), lang }), id;
  const [l0, l1] = M.levels(p).map(l => l.id);
  const pts = [[0, 0], [800, 0], [800, 600], [0, 600]], walls = [];
  for (let i = 0; i < 4; i++) { [p, id] = M.addWall(p, { a: pts[i], b: pts[(i + 1) % 4], level: l0, values: { topConstraint: l1 } }); walls.push(id); }
  [p] = M.addFloor(p, { loop: pts, level: l0 });
  const door = p.families.find(f => f.category === "door")?.types[0]?.id, win = p.families.find(f => f.category === "window")?.types[0]?.id;
  if (door) [p] = M.addDoor(p, { type: door, host: walls[0], t: 250 });
  if (win) [p] = M.addWindow(p, { type: win, host: walls[2], t: 400 });
  let room; [p, room] = M.addRoom(p, { point: [400, 300], level: l0, values: { name: t("shell.sample.room") } });
  const plan0 = VM.views(p).find(v => v.kind === "plan" && v.level === l0 && !v.primary).id;
  [p] = VM.placeTag(p, { view: plan0, host: room, at: [400, 300] });
  [p] = VM.addSection(p, { a: [400, -250], b: [400, 850], lang });
  let tb, sh; [p, tb] = SM.titleblockType(p, "type.tb.A3");
  [p, sh] = SM.addSheet(p, { number: "A101", name: t("shell.sample.sheet"), titleblockType: tb, lang });
  [p] = SM.placeView(p, evaluate(p), { sheet: sh, view: plan0, at: [200, 150] });
  return p;
}
