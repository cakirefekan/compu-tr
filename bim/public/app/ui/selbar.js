// The selection bar (tasarim.md §2, §6.5): in the slot under the drawing while something is selected and no tool
// draws. What is selected and its type (Type ▾), the common modify tools with their letter keys (Move T, Copy K,
// Rotate D, Mirror A, Align H, Trim/Extend U, Split B; in English their own initials), "More ▾" with the rare ones,
// Properties and Delete. A bar that does not fit its box folds its tools into More, Split first, then Trim/Extend,
// Align, Mirror, Rotate, the name, Copy, Move (measured: ui/shell.js foldBar; the menu's twin of a folded tool is
// [data-fold-for]). Only the tools the active view offers
// are shown (a sheet: none of the modify tools; a viewport selected: Edit the view in place).
//   installSelbar({offered, useTool, deleteSel}) once (ui/main.js). The letters: onKey, only while something is
//   selected and the Select tool is on.
import { h, $ } from "./dom.js";
import * as M from "../model.js";
import { S, project, attempt } from "./state.js";
import { t, lang } from "../i18n.js";
import { onRender, onKey, setPanel, closePops, openPop } from "./shell.js";
import { run } from "./commands.js";
import { typeChoices, typeLabel } from "./properties.js";

const MAIN = ["move", "copy", "rotate", "mirror", "align", "trim", "split"];
const MORE = ["offset", "splitgap", "array", "scale", "pin", "clip", "paste"];
export const LETTERS = {
  tr: { move: "T", copy: "K", rotate: "D", mirror: "A", align: "H", trim: "U", split: "B", offset: "O", array: "Z" },
  en: { move: "M", copy: "C", rotate: "R", mirror: "I", align: "A", trim: "T", split: "S", offset: "O", array: "Y" },
};
const letter = (id) => (LETTERS[lang()] || LETTERS.en)[id] || "";
let C = null, lastKey = "";

export function installSelbar(ctx) {
  C = ctx;
  onRender(fill);
  onKey((e) => {
    if (!S.sel.length || S.tool !== "select" || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return false;
    const k = e.key.toLocaleUpperCase(lang() === "tr" ? "tr" : "en"), id = Object.keys(LETTERS[lang()] || {}).find(x => letter(x) === k);
    if (!id || !C.offered().has(id)) return false;
    C.useTool(id); return true;
  });
}
function fill() {
  const bar = $("#selbar"), menu = $("#menu-more"), p = project();
  const els = S.sel.map(id => M.element(p, id)).filter(Boolean);
  // (a new selection or a tool closes the More menu: it belonged to the bar drawn before)
  const key = S.tool + ":" + S.sel.join(",");
  if (key !== lastKey) { lastKey = key; if (!menu.hidden) closePops(); }
  if (!els.length || S.tool !== "select") { bar.dataset.on = "0"; if (bar.childElementCount) bar.replaceChildren(); return; }
  bar.dataset.on = "1";
  const has = C.offered(), cats = new Set(els.map(e => e.category)), one = els.length === 1 ? els[0] : null;
  const kids = [h("span", { class: "nm", "data-sel-name": "", "data-fold": 60 }, cats.size > 1 ? t("ctx.sel.mixed", { n: els.length }) : t("cat." + els[0].category) + (els.length > 1 ? " × " + els.length : ""))];
  // Type ▾ (the same choices as the properties' type selector)
  if (cats.size === 1) {
    const ch = typeChoices(p, els), types = new Set(els.map(e => e.type));
    if (ch.length > 1) kids.push(h("select", { "data-key": "selbar-type", title: t("ctx.sel.type"), "aria-label": t("ui.props.type"), onchange: (e) => attempt(q => els.reduce((r, el) => M.changeType(r, el.id, e.target.value), q)) },
      types.size > 1 ? h("option", { value: "", selected: true, disabled: true }, "—") : null,
      ch.map(({ ty }) => h("option", { value: ty.id, selected: types.size === 1 && ty.id === els[0].type }, typeLabel(ty)))));
  }
  const tools = MAIN.filter(id => has.has(id));
  if (tools.length) {
    kids.push(h("span", { class: "sep" }));
    tools.forEach((id) => {
      const k = letter(id), order = { split: 10, trim: 20, align: 30, mirror: 40, rotate: 50, copy: 70, move: 80 }[id];
      kids.push(h("button", { type: "button", class: "b", "data-sel-tool": id, "data-fold": order, "data-fold-id": id, title: `${t("tool." + id)}${k ? " (" + k + ")" : ""}: ${t("tip." + id)}`, "aria-keyshortcuts": k || null, onclick: () => C.useTool(id) },
        t("tool." + id), k ? h("kbd", {}, k) : null));
    });
  }
  // (P2b) a viewport on a sheet: edit its view in place
  const vp = one && one.category === "viewport" && S.sheet && !S.active;
  if (vp) kids.push(h("span", { class: "sep" }), h("button", { type: "button", class: "b", "data-sel-cmd": "sheet.activate", onclick: () => run("sheet.activate") }, t("shell.cmd.activate")));
  // More ▾
  const items = moreItems(has, els, tools);
  kids.push(h("button", { type: "button", class: "b", id: "sel-more", "data-pop": "menu-more", "data-fold-more": "", "data-keep": items.some(x => !x.hasAttribute("data-fold-for") && x.tagName !== "HR") ? "" : null, "aria-haspopup": "menu", "aria-expanded": "false", title: t("ctx.sel.moreTitle"), onclick: (e) => { if (!$("#menu-more").hidden) closePops(); else openPop("menu-more", e.currentTarget); } }, t("ctx.sel.more") + " ▾"));
  kids.push(h("span", { class: "sep" }),
    h("button", { type: "button", class: "b", "data-sel-act": "props", title: t("ctx.sel.propsTitle"), onclick: () => setPanel("props") }, t("shell.ptab.props")),
    h("button", { type: "button", class: "b danger", "data-sel-act": "delete", title: t("ctx.sel.delete") + " (Delete)", onclick: () => C.deleteSel() }, t("ui.act.delete")));
  bar.replaceChildren(...kids);
  menu.replaceChildren(...items);
  menu.dataset.opener = "#sel-more";
}
// the More menu: the bar's tools it had no room for (shown by foldBar); the rare modify tools; temporary hide/isolate,
// tag, edit type
function moreItems(has, els, tools) {
  const it = (label, sub, k, attrs, fn) => h("button", { type: "button", class: "mi", role: "menuitem", ...attrs, onclick: () => { closePops(); fn(); } }, h("span", {}, label, sub ? h("small", {}, sub) : null), h("kbd", {}, k || ""));
  const tool = (id, attrs = {}) => it(t("tool." + id), t("tip." + id), letter(id), { "data-more-tool": id, ...attrs }, () => C.useTool(id));
  const out = [];
  for (const id of tools) out.push(tool(id, { "data-fold-for": id, hidden: true }));
  if (tools.length) out.push(h("hr", { class: "fold-hr", hidden: true }));
  const rare = MORE.filter(id => has.has(id));
  for (const id of rare) out.push(tool(id));
  const extra = [];
  if (!S.is3d && S.view && !S.sheet) extra.push(it(t("shell.cmd.temp"), t("ctx.sel.tempSub"), "", { "data-more-cmd": "vset.temp" }, () => run("vset.temp")));
  if (has.has("tag") && els.some(e => ["door", "window", "wall", "column", "component", "room"].includes(e.category))) extra.push(it(t("ctx.sel.tag"), t("tip.tag"), "", { "data-more-tool": "tag" }, () => C.useTool("tag")));
  if (els.length === 1 && els[0].type && M.type(project(), els[0].type)) extra.push(it(t("shell.cmd.editType"), t("shell.d.editType"), "", { "data-more-cmd": "fam.editType" }, () => run("fam.editType")));
  if (extra.length && rare.length) out.push(h("hr"));
  out.push(...extra);
  return out;
}
