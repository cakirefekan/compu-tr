// Lesson 14's tutorial end state built with the kernel (bim/lessons/14-sheets/en/1-tutorial.md): a house with two
// doors and a section, project information, sheets A101 (the plan, cropped, Title on sheet) and A102 (the section
// with Title only, the door schedule), revision 1 issued with a cloud and a tag in the plan, revision 2 ticked on
// A102, and a sheet list with Sheet number, Sheet name, Drawn by, Current revision. Used by
// lesson-p2b-tool.test.mjs (and once to write the lesson's PDF fixture).
import { M, evaluate } from "./lib.mjs";
const X = await import("../public/app/sheets/index.js");
const SC = await import("../public/app/schedule.js");
const A = await import("../public/app/annot/model.js");
const { SM, RV, INFO } = X, VM = M.VM;
export function lesson14(lang = "en") {
  let p = M.createProject({ name: "L14 Sheets", guid: "l14", date: new Date(0), lang }), id;
  const [l0] = M.levels(p).map(l => l.id), up = M.levels(p)[1].id;
  const pts = [[0, 0], [0, 600], [1000, 600], [1000, 0]], walls = [];
  for (let i = 0; i < 4; i++) { [p, id] = M.addWall(p, { a: pts[i], b: pts[(i + 1) % 4], level: l0, values: { topConstraint: up } }); walls.push(id); }
  const bottom = walls.find(w => { const e = M.element(p, w); return e.geom.a[1] === 0 && e.geom.b[1] === 0; });
  const door = p.families.find(f => f.category === "door").types[0].id;
  for (const t of [300, 700]) { const e = M.element(p, bottom), x = Math.abs(t - e.geom.a[0]); [p] = M.addDoor(p, { type: door, host: bottom, t: x }); }
  let sec; [p, sec] = VM.addSection(p, { a: [500, -200], b: [500, 800] });
  let ds; [p, ds] = SC.addSchedule(p, { category: "door", lang });
  p = INFO.setInfo(p, { clientName: "Ege Yapı", projectNumber: "2026-14", projectAddress: "İzmir" });
  let tb, a, b; [p, tb] = SM.titleblockType(p, "type.tb.A3");
  [p, a] = SM.addSheet(p, { number: "A101", name: lang === "tr" ? "Zemin kat planı" : "Ground floor plan", titleblockType: tb });
  [p, b] = SM.addSheet(p, { number: "A102", name: lang === "tr" ? "Kesit ve kapılar" : "Section and doors", titleblockType: tb });
  p = SM.setSheet(p, a, { drawnBy: "L14-A" }); p = SM.setSheet(p, b, { drawnBy: "L14-B", checkedBy: "EÇ" });
  p = INFO.setLabel(p, b, { scope: "project", key: "projectStatus" }, lang === "tr" ? "Uygulama" : "Construction");
  const plan = VM.views(p).find(v => v.kind === "plan" && v.level === l0 && !v.primary).id;
  let vp, vs; [p, vp] = SM.placeView(p, evaluate(p), { sheet: a, view: plan, at: [170, 160] });
  [p, vs] = SM.placeView(p, evaluate(p), { sheet: b, view: sec, at: [170, 150] });
  [p] = SM.placeSchedule(p, { sheet: b, schedule: ds, at: [30, 280] });
  const box = SM.viewportBox(p, evaluate(p), vp);
  p = SM.setViewportCrop(p, evaluate(p), vp, [box[0], box[1], box[0] + 120, box[1] + 80]);
  p = SM.setTitleOnSheet(p, plan, lang === "tr" ? "ZEMİN KAT" : "GROUND FLOOR");
  p = SM.setTitle(p, vp, { titleLen: 70 });
  const fam = M.familyOf(p, M.element(p, vs)); p = M.changeType(p, vs, fam.types.find(t => t.name === "type.viewport.titleOnly").id);
  const r1 = p.revisions[0].id; p = RV.setRevision(p, r1, { description: lang === "tr" ? "Ruhsat" : "Permit", date: "2026-12-20" });
  let r2; [p, r2] = RV.addRevision(p, { description: lang === "tr" ? "Uygulama" : "Construction", date: "2026-12-28" });
  let c; [p, c] = RV.addCloud(p, { view: plan, loops: [[[200, -40], [400, -40], [400, 120], [200, 120]]], revision: r1 });
  [p] = A.addTag(p, evaluate(p), { view: plan, host: c, at: [430, 140] });
  p = RV.setRevision(p, r1, { issued: true });
  p = SM.setSheet(p, b, { revisions: [r2] });
  let sl; [p, sl] = SC.addSchedule(p, { category: "sheet", fields: ["number", "name", "drawnBy", "currentRevision"], lang });
  return { p, ev: evaluate(p), a, b, plan, sec, vp, vs, cloud: c, list: sl, r1, r2 };
}
