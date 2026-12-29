// The project tree (p1-spec.md §8): the levels with a plan (a click shows its plan), then categories › families ›
// types with how many elements each has (select them, edit the type), the library's families to load, and the
// project's materials.
// P2a (A, p2a-spec.md §11): first the views by kind (floor plans, ceiling plans, sections, elevations, details,
// drafting views, 3D), dependents under their primary, each with a small menu (open, duplicate three ways, rename,
// delete, template); a floor plan's entry carries its level (data-level) and opens it; then the view templates.
import { h } from "./dom.js";
import * as M from "../model.js";
import * as VM from "../views/model.js";
import { S, project, attempt, select, openView, openSheet } from "./state.js";
import * as SM from "../sheets/model.js";
import { t, say } from "../i18n.js";
import { famName, typeName } from "./fields.js";
import * as SC from "../schedule.js";

const SHOWN = ["wall", "floor", "ceiling", "roof", "door", "window", "opening", "column", "component", "stair", "ramp", "railing", "room", "separation", "grid",
  // P2a (B): annotation families (their types are duplicated, renamed and edited in the type editor, K13.c, K15.c)
  "text", "tag", "dimension", "detailline", "region", "detail", "insulation", "modeltext",
  // P2b: title blocks, viewport types (their titles), revision clouds
  "titleblock", "viewport", "revcloud"];
const open = new Set(["wall"]);
let naming = null;   // a material being named: {id, dup, text}
const GROUP_OF = (v) => (v.kind === "callout" ? (v.subtype === "detail" ? "detail" : null) : v.kind === "section" && v.subtype === "detail" ? "detail" : v.kind);
const VIEW_GROUPS = ["plan", "ceiling", "section", "elevation", "detail", "drafting", "3d"];
let menuFor = null;
export function renderBrowser(root, { editType, openLevels, views = {} }) {
  const p = project(), kids = [], again = () => renderBrowser(root, { editType, openLevels, views });
  kids.push(h("div", { class: "tree-head" }, h("h2", {}, t("ui.tree.views")), h("button", { type: "button", class: "btn ghost small", "data-act": "levels", onclick: openLevels }, t("ui.tree.manage"))),
    h("div", { class: "tree-acts" }, h("button", { type: "button", class: "btn ghost small", "data-act": "new-plan", onclick: () => views.newPlan && views.newPlan() }, t("ui.tree.newPlan")),
      h("button", { type: "button", class: "btn ghost small", "data-act": "new-drafting", onclick: () => views.newDrafting && views.newDrafting() }, t("ui.tree.newDrafting"))));
  const all = VM.views(p);
  // a view callout sits with its parent's kind
  const groupOf = (v) => GROUP_OF(v) || VM.drawAsOf(p, v);
  const entry = (v, depth = 0) => {
    const lvl = v.kind === "plan" && !v.primary ? M.element(p, v.level) : null;
    const on = v.id === S.view || v.id === S.view3d;
    const row = h("li", { class: "view-item", "data-view-item": v.id },
      // (P2b: a view is dragged from here onto the open sheet)
      h("button", { type: "button", class: "lvl" + (on ? " on" : "") + (depth ? " dep" : ""), "data-open-view": v.id, draggable: SM.placeable(v) ? "true" : null, ondragstart: (e) => { e.dataTransfer.setData("text/x-bim-view", v.id); e.dataTransfer.effectAllowed = "copy"; }, ...(lvl ? { "data-level": lvl.id } : {}), onclick: () => (views.open || openView)(v.id), ondblclick: () => (views.open || openView)(v.id) },
        h("span", {}, v.name), lvl ? h("span", { class: "quiet" }, (lvl.values.elevation / 100).toLocaleString(document.documentElement.lang, { minimumFractionDigits: 2 }) + " m") : v.template ? h("span", { class: "quiet" }, "◦") : null),
      h("button", { type: "button", class: "btn ghost small more", "data-view-menu": v.id, title: t("ui.tree.viewMenu"), onclick: () => { menuFor = menuFor === v.id ? null : v.id; again(); } }, "…"));
    if (menuFor === v.id) row.append(viewMenu(p, v, again));
    return [row, ...all.filter(x => x.primary === v.id).map(x => entry(x, depth + 1))];
  };
  for (const g of VIEW_GROUPS) {
    const list = all.filter(v => !v.primary && groupOf(v) === g); if (!list.length) continue;
    kids.push(h("h4", { "data-view-group": g }, t("ui.tree.group." + g)), h("ul", { class: "levels views-list" }, list.flatMap(v => entry(v))));
  }
  // P2b: the sheets ("A101 - name"), each with its placed views and schedules; New sheet…
  kids.push(h("div", { class: "tree-head" }, h("h4", { "data-view-group": "sheets" }, t("ui.tree.sheets")),
    h("button", { type: "button", class: "btn ghost small", "data-act": "new-sheet", onclick: () => views.newSheet && views.newSheet() }, t("ui.tree.newSheet"))));
  const shs = SM.sheets(p);
  if (shs.length) kids.push(h("ul", { class: "levels views-list sheets-list" }, shs.flatMap(sh => {
    const placed = SM.viewportsOf(p, sh.id).map(vp => VM.view(p, vp.geom.placed)).filter(Boolean), scheds = SM.schedulesOn(p, sh.id).map(e => SC.schedule(p, e.geom.schedule)).filter(Boolean);
    return [h("li", { class: "view-item", "data-sheet-item": sh.id },
      h("button", { type: "button", class: "lvl" + (S.sheet === sh.id ? " on" : ""), "data-open-sheet": sh.id, onclick: () => openSheet(sh.id) }, h("span", {}, sh.number + " - " + sh.name)),
      h("button", { type: "button", class: "btn ghost small more", "data-act": "rename-sheet", title: t("ui.tree.act.rename"), onclick: () => { const n = prompt(t("ui.sh.renameNumber"), sh.number); if (n === null) return; const m = prompt(t("ui.sh.renameName"), sh.name); if (m === null) return; attempt(q => SM.setSheet(q, sh.id, { number: n, name: m })); } }, "✎"),
      h("button", { type: "button", class: "btn ghost small more", "data-act": "delete-sheet", title: t("ui.tree.act.delete"), onclick: () => { if (confirm(t("ui.sh.deleteAsk", { name: sh.number + " - " + sh.name }))) attempt(q => SM.removeSheet(q, sh.id)); } }, "×")),
      ...placed.map(v => h("li", { class: "view-item sub" }, h("button", { type: "button", class: "lvl dep", "data-sheet-view": v.id, onclick: () => (views.open || openView)(v.id) }, h("span", {}, v.name)))),
      ...scheds.map(x => h("li", { class: "view-item sub" }, h("button", { type: "button", class: "lvl dep", "data-sheet-schedule": x.id, onclick: () => views.openSchedule && views.openSchedule(x.id) }, h("span", {}, x.name))))];
  })));
  // P2a (B): the schedules, each opened, renamed or deleted here; New schedule…
  kids.push(h("div", { class: "tree-head" }, h("h4", { "data-view-group": "schedules" }, t("ui.tree.schedules")),
    h("button", { type: "button", class: "btn ghost small", "data-act": "new-schedule", onclick: () => views.newSchedule && views.newSchedule() }, t("ui.tree.newSchedule")),
    h("button", { type: "button", class: "btn ghost small", "data-act": "new-sheet-list", onclick: () => { const out = attempt(q => SC.addSchedule(q, { category: "sheet" })); if (out && views.openSchedule) views.openSchedule(out[1]); } }, t("ui.tree.newSheetList"))));
  const sch = SC.schedules(p);
  if (sch.length) kids.push(h("ul", { class: "levels views-list" }, sch.map(x => h("li", { class: "view-item", "data-schedule-item": x.id },
    h("button", { type: "button", class: "lvl" + (views.openSchedule && views.currentSchedule && views.currentSchedule() === x.id ? " on" : ""), "data-open-schedule": x.id, onclick: () => views.openSchedule && views.openSchedule(x.id) }, h("span", {}, x.name), h("span", { class: "quiet" }, t("cat." + x.category))),
    h("button", { type: "button", class: "btn ghost small more", "data-act": "rename-schedule", title: t("ui.tree.act.rename"), onclick: () => { const n = prompt(t("ui.tree.renameAsk"), x.name); if (n) attempt(q => SC.renameSchedule(q, x.id, n)); } }, "✎"),
    h("button", { type: "button", class: "btn ghost small more", "data-act": "delete-schedule", title: t("ui.tree.act.delete"), onclick: () => { if (confirm(t("ui.sch.deleteAsk", { name: x.name }))) attempt(q => SC.removeSchedule(q, x.id)); } }, "×")))));
  const tpls = VM.templates(p);
  if (tpls.length) kids.push(h("h4", {}, t("ui.tree.templates")), h("ul", { class: "levels" }, tpls.map(x => h("li", {}, h("button", { type: "button", class: "lvl", "data-template-item": x.id, onclick: () => views.templates && views.templates() }, h("span", {}, x.name), h("span", { class: "quiet" }, t("ui.tpl.for." + x.for)))))));
  kids.push(h("h2", {}, t("ui.tree.families")));
  const ul = h("ul", { class: "cats" });
  for (const cat of SHOWN) {
    const fams = p.families.filter(f => f.category === cat); if (!fams.length) continue;
    const n = M.elementsOf(p, cat).length, isOpen = open.has(cat);
    ul.append(h("li", { class: "cat" + (isOpen ? " open" : ""), "data-cat": cat },
      h("button", { type: "button", class: "cat-row", onclick: () => { isOpen ? open.delete(cat) : open.add(cat); again(); } }, h("span", { class: "tw" }, isOpen ? "▾" : "▸"), t("cat." + cat), h("span", { class: "count" }, String(n))),
      isOpen ? h("ul", {}, fams.map(f => h("li", { class: "fam" }, h("div", { class: "fam-name quiet" }, famName(f)),
        h("ul", {}, f.types.map(ty => { const k = M.instancesOf(p, ty.id).length; return h("li", { class: "type", "data-type": ty.id },
          h("button", { type: "button", class: "type-name", title: t("ui.tree.selectAll"), onclick: () => { if (k) select(M.instancesOf(p, ty.id).map(e => e.id)); S.place[cat] = ty.id; } }, typeName(ty), h("span", { class: "count" }, String(k))),
          h("button", { type: "button", class: "btn ghost small", "data-act": "tree-edit-type", title: t("ui.props.editType"), onclick: () => editType(ty.id) }, "…")); }))))) : null));
  }
  kids.push(ul);
  // the library: families not loaded yet
  const lib = M.library().filter(f => !p.families.some(x => x.libraryId === f.libId));
  if (lib.length) kids.push(h("h2", {}, t("ui.tree.library")), h("ul", { class: "lib" }, lib.map(f => h("li", {},
    h("button", { type: "button", class: "type-name", "data-lib": f.libId, onclick: () => attempt(q => M.loadFamily(q, f.libId)) }, h("span", {}, t("cat." + f.category) + ": " + say(f.name)), h("span", { class: "count" }, "+"))))));
  // the project's materials: duplicate (the way to make a new one), rename, change the colour
  kids.push(h("h2", {}, t("ui.tree.materials")), h("ul", { class: "mats" }, p.materials.map(m => {
    if (naming && naming.id === m.id) {
      const input = h("input", { type: "text", "data-key": "material-name", value: naming.text, oninput: (e) => { naming.text = e.target.value; },
        onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); done(); } if (e.key === "Escape") { naming = null; again(); } } });
      const done = () => { const n = naming; if (attempt(q => (n.dup ? M.duplicateMaterial(q, m.id, n.text) : M.renameMaterial(q, m.id, n.text)))) naming = null; again(); };
      setTimeout(() => { input.focus(); input.select(); });
      return h("li", { class: "mat naming", "data-material": m.id }, h("span", { class: "quiet" }, t(naming.dup ? "ui.mat.newName" : "ui.mat.rename")), input,
        h("button", { type: "button", class: "btn small", "data-act": "material-ok", onclick: done }, t("ui.mat.ok")));
    }
    return h("li", { class: "mat", "data-material": m.id },
      h("input", { type: "color", class: "swatch", value: m.color, title: t("ui.mat.color"), "data-act": "material-color", onchange: (e) => attempt(q => M.setMaterialColor(q, m.id, e.target.value)) }),
      h("span", { class: "mat-name" }, say(m.name)),
      h("button", { type: "button", class: "btn ghost small", "data-act": "material-duplicate", title: t("ui.mat.duplicate"), onclick: () => { naming = { id: m.id, dup: true, text: M.nextName(say(m.name)) }; again(); } }, "⧉"),
      h("button", { type: "button", class: "btn ghost small", "data-act": "material-rename", title: t("ui.mat.renameBtn"), onclick: () => { naming = { id: m.id, dup: false, text: say(m.name) }; again(); } }, "✎"));
  })));
  root.replaceChildren(...kids);
}
// a view's menu: open, duplicate (plain, with annotation, dependent), rename, delete, template (apply, assign, none,
// a new one from this view)
function viewMenu(p, v, again) {
  const close = () => { menuFor = null; again(); };
  const act = (key, fn, extra = {}) => h("button", { type: "button", "data-view-act": key, ...extra, onclick: () => { fn(); close(); } }, t("ui.tree.act." + key));
  const tpls = VM.templates(p);
  const on = SM.sheetOf(p, v.id);
  return h("div", { class: "view-menu menu-list" },
    act("open", () => openView(v.id)),
    on ? act("openSheet", () => openSheet(on)) : null,
    ...["plain", "detailing", "dependent"].map(m => act("dup." + m, () => { const out = attempt(q => VM.duplicateView(q, v.id, m)); if (out) openView(out[1]); })),
    act("rename", () => { const n = prompt(t("ui.tree.renameAsk"), v.name); if (n) attempt(q => VM.renameView(q, v.id, n)); }),
    act("delete", () => { if (confirm(t("ui.v.deleteAsk", { name: v.name }))) attempt(q => VM.removeView(q, v.id)); }),
    v.kind !== "drafting" && !v.primary ? [
      ...tpls.map(x => act("apply", () => attempt(q => VM.applyTemplate(q, v.id, x.id)), { "data-tpl": x.id, title: x.name })).map((b, i) => { b.textContent = t("ui.tree.act.applyName", { name: tpls[i].name }); return b; }),
      ...tpls.map(x => act("assign", () => attempt(q => VM.assignTemplate(q, [v.id], x.id)), { "data-tpl": x.id })).map((b, i) => { b.textContent = t("ui.tree.act.assignName", { name: tpls[i].name }); return b; }),
      v.template ? act("none", () => attempt(q => VM.assignTemplate(q, [v.id], null))) : null,
      act("makeTemplate", () => { const n = prompt(t("ui.v.templateName"), v.name); if (n) attempt(q => VM.addTemplate(q, { name: n, from: v.id })); }),
    ] : null);
}
