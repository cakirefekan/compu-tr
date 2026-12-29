// The project panel (p1-spec.md §8, made calmer by tasarim.md §2): the views open at first — floor plans (each with its
// level's elevation; a click shows its plan), sections, 3D — then Other views (ceiling plans, elevations, details,
// drafting views), Sheets (each with its placed views and schedules; + New sheet), Schedules (+ New schedule, + Sheet
// list), View templates, and two advanced sections closed: Families and types (categories › families › types with
// how many elements each has: select them, edit the type; the library's families to load) and Materials (duplicate,
// rename, colour). Levels and grids… and Project information… at the bottom. Each view has a small menu (open,
// duplicate three ways, rename, delete, template). A closed section's body names its summary as data-opener.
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
const open = new Set();
let naming = null;   // a material being named: {id, dup, text}
const GROUP_OF = (v) => (v.kind === "callout" ? (v.subtype === "detail" ? "detail" : null) : v.kind === "section" && v.subtype === "detail" ? "detail" : v.kind);
const VIEW_GROUPS = ["plan", "ceiling", "section", "elevation", "detail", "drafting", "3d"];
let menuFor = null;
// the sections that are open (views open at first; sheets and schedules open; the advanced ones closed); a section the
// user opens or closes stays so while the panel is drawn again
const openSecs = new Set(["sheets", "schedules"]);
const sec = (key, title, { sub, adv, attrs = {} } = {}, ...kids) => {
  const d = h("details", { class: "tsec", "data-tsec": key, open: openSecs.has(key), ontoggle: () => { if (d.open) openSecs.add(key); else openSecs.delete(key); } },
    h("summary", { "data-tsum": key, ...attrs }, title, sub !== undefined ? h("small", {}, sub) : null, adv ? h("em", {}, t("ctx.t.adv")) : null),
    h("div", { class: "tbody", "data-opener": `#tree summary[data-tsum="${key}"]` }, kids));
  return d;
};
export const openSection = (key) => { openSecs.add(key); };
export function renderBrowser(root, { editType, openLevels, views = {} }) {
  const p = project(), kids = [], again = () => renderBrowser(root, { editType, openLevels, views });
  kids.push(h("div", { class: "tree-head" }, h("h3", { class: "cap" }, t("ui.tree.views"))),
    h("div", { class: "tacts" }, h("button", { type: "button", class: "btn small", "data-act": "new-plan", onclick: () => views.newPlan && views.newPlan() }, t("ui.tree.newPlan")),
      h("button", { type: "button", class: "btn small", "data-act": "new-drafting", onclick: () => views.newDrafting && views.newDrafting() }, t("ui.tree.newDrafting"))));
  const all = VM.views(p);
  // a view callout sits with its parent's kind
  const groupOf = (v) => GROUP_OF(v) || VM.drawAsOf(p, v);
  const entry = (v, depth = 0) => {
    const lvl = v.kind === "plan" && !v.primary ? M.element(p, v.level) : null;
    // (the view in front; a 3D view only while it is seen, in its tab or in the 3D window)
    const on = S.sheet && !S.active ? false : S.is3d ? v.id === S.view3d : v.id === S.view || (S.pip && v.id === S.view3d);
    const row = h("li", { class: "view-item", "data-view-item": v.id },
      // (P2b: a view is dragged from here onto the open sheet)
      h("button", { type: "button", class: "lvl" + (on ? " on" : "") + (depth ? " dep" : ""), "data-open-view": v.id, draggable: SM.placeable(v) ? "true" : null, ondragstart: (e) => { e.dataTransfer.setData("text/x-bim-view", v.id); e.dataTransfer.effectAllowed = "copy"; }, ...(lvl ? { "data-level": lvl.id } : {}), onclick: () => (views.open || openView)(v.id), ondblclick: () => (views.open || openView)(v.id) },
        h("span", {}, v.name), lvl ? h("span", { class: "quiet" }, (lvl.values.elevation / 100).toLocaleString(document.documentElement.lang, { minimumFractionDigits: 2 }) + " m") : v.template ? h("span", { class: "quiet" }, "◦") : null),
      h("button", { type: "button", class: "btn ghost small more", "data-view-menu": v.id, title: t("ui.tree.viewMenu"), onclick: () => { menuFor = menuFor === v.id ? null : v.id; again(); } }, "…"));
    if (menuFor === v.id) row.append(viewMenu(p, v, again));
    return [row, ...all.filter(x => x.primary === v.id).map(x => entry(x, depth + 1))];
  };
  const group = (g) => { const list = all.filter(v => !v.primary && groupOf(v) === g); return list.length ? [h("h4", { "data-view-group": g }, t("ui.tree.group." + g)), h("ul", { class: "levels views-list" }, list.flatMap(v => entry(v)))] : []; };
  // floor plans, sections and 3D open; ceiling plans, elevations, details and drafting views under Other views
  for (const g of ["plan", "section", "3d"]) kids.push(...group(g));
  const other = ["ceiling", "elevation", "detail", "drafting"], nOther = all.filter(v => !v.primary && other.includes(groupOf(v))).length;
  if (nOther) kids.push(sec("other", t("ctx.t.otherViews"), { sub: other.filter(g => all.some(v => !v.primary && groupOf(v) === g)).map(g => t("ui.tree.group." + g).toLocaleLowerCase(document.documentElement.lang)).join(", ") + " · " + nOther }, ...other.flatMap(group)));
  // P2b: the sheets ("A101 - name"), each with its placed views and schedules; New sheet…
  const shs = SM.sheets(p);
  kids.push(sec("sheets", t("ui.tree.sheets"), { sub: String(shs.length), attrs: { "data-view-group": "sheets" } },
    shs.length ? h("ul", { class: "levels views-list sheets-list" }, shs.flatMap(sh => {
      const placed = SM.viewportsOf(p, sh.id).map(vp => VM.view(p, vp.geom.placed)).filter(Boolean), scheds = SM.schedulesOn(p, sh.id).map(e => SC.schedule(p, e.geom.schedule)).filter(Boolean);
      return [h("li", { class: "view-item", "data-sheet-item": sh.id },
        h("button", { type: "button", class: "lvl" + (S.sheet === sh.id ? " on" : ""), "data-open-sheet": sh.id, onclick: () => openSheet(sh.id) }, h("span", {}, sh.number + " - " + sh.name)),
        h("button", { type: "button", class: "btn ghost small more", "data-act": "rename-sheet", title: t("ui.tree.act.rename"), onclick: () => { const n = prompt(t("ui.sh.renameNumber"), sh.number); if (n === null) return; const m = prompt(t("ui.sh.renameName"), sh.name); if (m === null) return; attempt(q => SM.setSheet(q, sh.id, { number: n, name: m })); } }, "✎"),
        h("button", { type: "button", class: "btn ghost small more", "data-act": "delete-sheet", title: t("ui.tree.act.delete"), onclick: () => { if (confirm(t("ui.sh.deleteAsk", { name: sh.number + " - " + sh.name }))) attempt(q => SM.removeSheet(q, sh.id)); } }, "×")),
        ...placed.map(v => h("li", { class: "view-item sub" }, h("button", { type: "button", class: "lvl dep", "data-sheet-view": v.id, onclick: () => (views.open || openView)(v.id) }, h("span", {}, v.name)))),
        ...scheds.map(x => h("li", { class: "view-item sub" }, h("button", { type: "button", class: "lvl dep", "data-sheet-schedule": x.id, onclick: () => views.openSchedule && views.openSchedule(x.id) }, h("span", {}, x.name))))];
    })) : null,
    h("div", { class: "tacts" }, h("button", { type: "button", class: "btn small", "data-act": "new-sheet", title: t("ui.tree.newSheet"), onclick: () => views.newSheet && views.newSheet() }, t("ui.tree.newSheet")))));
  // P2a (B): the schedules, each opened, renamed or deleted here; New schedule…
  const sch = SC.schedules(p);
  kids.push(sec("schedules", t("ui.tree.schedules"), { sub: String(sch.length), attrs: { "data-view-group": "schedules" } },
    sch.length ? h("ul", { class: "levels views-list" }, sch.map(x => h("li", { class: "view-item", "data-schedule-item": x.id },
      h("button", { type: "button", class: "lvl" + (views.openSchedule && views.currentSchedule && views.currentSchedule() === x.id ? " on" : ""), "data-open-schedule": x.id, onclick: () => views.openSchedule && views.openSchedule(x.id) }, h("span", {}, x.name), h("span", { class: "quiet" }, t("cat." + x.category))),
      h("button", { type: "button", class: "btn ghost small more", "data-act": "rename-schedule", title: t("ui.tree.act.rename"), onclick: () => { const n = prompt(t("ui.tree.renameAsk"), x.name); if (n) attempt(q => SC.renameSchedule(q, x.id, n)); } }, "✎"),
      h("button", { type: "button", class: "btn ghost small more", "data-act": "delete-schedule", title: t("ui.tree.act.delete"), onclick: () => { if (confirm(t("ui.sch.deleteAsk", { name: x.name }))) attempt(q => SC.removeSchedule(q, x.id)); } }, "×")))) : null,
    h("div", { class: "tacts" }, h("button", { type: "button", class: "btn small", "data-act": "new-schedule", title: t("ui.tree.newSchedule"), onclick: () => views.newSchedule && views.newSchedule() }, t("ui.tree.newSchedule")),
      h("button", { type: "button", class: "btn small", "data-act": "new-sheet-list", title: t("ui.tree.newSheetList"), onclick: () => { const out = attempt(q => SC.addSchedule(q, { category: "sheet" })); if (out && views.openSchedule) views.openSchedule(out[1]); } }, t("ui.tree.newSheetList")))));
  const tpls = VM.templates(p);
  if (tpls.length) kids.push(sec("templates", t("ui.tree.templates"), { sub: String(tpls.length) }, h("ul", { class: "levels" }, tpls.map(x => h("li", {}, h("button", { type: "button", class: "lvl", "data-template-item": x.id, onclick: () => views.templates && views.templates() }, h("span", {}, x.name), h("span", { class: "quiet" }, t("ui.tpl.for." + x.for))))))));
  // families and types (each category closed until opened), the library's families to load, the materials: advanced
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
  const lib = M.library().filter(f => !p.families.some(x => x.libraryId === f.libId));
  kids.push(sec("families", t("ui.tree.families"), { adv: true }, ul,
    lib.length ? [h("h4", {}, t("ui.tree.library")), h("ul", { class: "lib" }, lib.map(f => h("li", {},
      h("button", { type: "button", class: "type-name", "data-lib": f.libId, onclick: () => attempt(q => M.loadFamily(q, f.libId)) }, h("span", {}, t("cat." + f.category) + ": " + say(f.name)), h("span", { class: "count" }, "+")))))] : null));
  // the project's materials: duplicate (the way to make a new one), rename, change the colour
  kids.push(sec("materials", t("ui.tree.materials"), { sub: String(p.materials.length), adv: true }, h("ul", { class: "mats" }, p.materials.map(m => {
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
  }))));
  kids.push(h("div", { class: "tfoot" }, h("button", { type: "button", class: "btn small", "data-act": "levels", onclick: openLevels }, t("shell.file.levels")),
    h("button", { type: "button", class: "btn small", "data-act": "tree-info", onclick: () => views.info && views.info() }, t("shell.file.info"))));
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
