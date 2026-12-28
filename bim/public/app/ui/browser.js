// The project tree (p1-spec.md §8): the levels with a plan (a click shows its plan), then categories › families ›
// types with how many elements each has (select them, edit the type), the library's families to load, and the
// project's materials.
import { h } from "./dom.js";
import * as M from "../model.js";
import { S, project, attempt, select, setLevel } from "./state.js";
import { t, say } from "../i18n.js";
import { famName, typeName } from "./fields.js";

const SHOWN = ["wall", "floor", "ceiling", "roof", "door", "window", "opening", "column", "component", "stair", "ramp", "railing", "room", "separation", "grid"];
const open = new Set(["wall"]);
let naming = null;   // a material being named: {id, dup, text}
export function renderBrowser(root, { editType, openLevels }) {
  const p = project(), kids = [];
  kids.push(h("div", { class: "tree-head" }, h("h2", {}, t("ui.tree.levels")), h("button", { type: "button", class: "btn ghost small", "data-act": "levels", onclick: openLevels }, t("ui.tree.manage"))));
  kids.push(h("ul", { class: "levels" }, M.levels(p).filter(l => l.values.makePlan !== false).map(l => h("li", {},
    h("button", { type: "button", class: "lvl" + (l.id === S.level ? " on" : ""), "data-level": l.id, onclick: () => setLevel(l.id) },
      h("span", {}, say(l.values.name)), h("span", { class: "quiet" }, (l.values.elevation / 100).toLocaleString(document.documentElement.lang, { minimumFractionDigits: 2 }) + " m"))))));
  kids.push(h("h2", {}, t("ui.tree.families")));
  const ul = h("ul", { class: "cats" });
  for (const cat of SHOWN) {
    const fams = p.families.filter(f => f.category === cat); if (!fams.length) continue;
    const n = M.elementsOf(p, cat).length, isOpen = open.has(cat);
    ul.append(h("li", { class: "cat" + (isOpen ? " open" : ""), "data-cat": cat },
      h("button", { type: "button", class: "cat-row", onclick: () => { isOpen ? open.delete(cat) : open.add(cat); renderBrowser(root, { editType, openLevels }); } }, h("span", { class: "tw" }, isOpen ? "▾" : "▸"), t("cat." + cat), h("span", { class: "count" }, String(n))),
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
        onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); done(); } if (e.key === "Escape") { naming = null; renderBrowser(root, { editType, openLevels }); } } });
      const done = () => { const n = naming; if (attempt(q => (n.dup ? M.duplicateMaterial(q, m.id, n.text) : M.renameMaterial(q, m.id, n.text)))) naming = null; renderBrowser(root, { editType, openLevels }); };
      setTimeout(() => { input.focus(); input.select(); });
      return h("li", { class: "mat naming", "data-material": m.id }, h("span", { class: "quiet" }, t(naming.dup ? "ui.mat.newName" : "ui.mat.rename")), input,
        h("button", { type: "button", class: "btn small", "data-act": "material-ok", onclick: done }, t("ui.mat.ok")));
    }
    return h("li", { class: "mat", "data-material": m.id },
      h("input", { type: "color", class: "swatch", value: m.color, title: t("ui.mat.color"), "data-act": "material-color", onchange: (e) => attempt(q => M.setMaterialColor(q, m.id, e.target.value)) }),
      h("span", { class: "mat-name" }, say(m.name)),
      h("button", { type: "button", class: "btn ghost small", "data-act": "material-duplicate", title: t("ui.mat.duplicate"), onclick: () => { naming = { id: m.id, dup: true, text: M.nextName(say(m.name)) }; renderBrowser(root, { editType, openLevels }); } }, "⧉"),
      h("button", { type: "button", class: "btn ghost small", "data-act": "material-rename", title: t("ui.mat.renameBtn"), onclick: () => { naming = { id: m.id, dup: false, text: say(m.name) }; renderBrowser(root, { editType, openLevels }); } }, "✎"));
  })));
  root.replaceChildren(...kids);
}
