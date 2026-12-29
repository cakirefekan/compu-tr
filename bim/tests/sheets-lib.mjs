// P2b tests' shared part: the sheet modules and a small project with two sheets (A3) and the example model's views.
import { M, evaluate, example } from "./lib.mjs";
export const X = await import("../public/app/sheets/index.js");
export const { SM, RV, TB, INFO, EX, FR } = X;
export const R = await import("../public/app/sheets/render.js");
export const SC = await import("../public/app/schedule.js");
export const VM = M.VM;
export const planOf = (p, level) => VM.views(p).find(v => v.kind === "plan" && v.level === level && !v.primary).id;
export function sheetProject() {
  let { p, ids } = example(), tb, a, b;
  [p, tb] = SM.titleblockType(p, "type.tb.A3");
  [p, a] = SM.addSheet(p, { titleblockType: tb, name: "Zemin kat planı" });
  [p, b] = SM.addSheet(p, { titleblockType: tb, name: "Kesit" });
  return { p, ids, tb, a, b, plan: planOf(p, ids.l0), ev: () => evaluate(p) };
}
export const err = (fn) => { try { fn(); } catch (e) { return e; } return null; };
