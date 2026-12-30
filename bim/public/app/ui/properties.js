// The properties panel (p1-spec.md §8, regrouped by tasarim.md §2): the selection's category with its type and level,
// the type selector, then "This element's values" (changed here): the category's basic fields open (at most five),
// the rest in closed groups whose summary names what they hold ("Constraints · base offset, top offset, …"), a wall's
// attachments and the shape of one element in groups too; then "The type's values" (shown, changed only in the type
// editor, with how many elements share the type) closed under "All fields (N)", and Edit type…. A value given by a
// formula carries an ƒ and shows its formula; worked-out values are greyed. The element's errors and warnings at
// the bottom. Several elements of one category: their common values, a value that differs shown as "—". A group the
// user opened stays open while the panel is drawn again; a closed group's body names its summary as data-opener
// (the browser checks open it before they click inside).
import { h } from "./dom.js";
import * as M from "../model.js";
import { GROUPS, LAYERED } from "../params.js";
import { S, project, attempt, notify, select, describe } from "./state.js";
import { t, say } from "../i18n.js";
import { termHint } from "../terms.js";
import { field, show, showU, labelOf, famName, typeName, formulaText, fullTypeName } from "./fields.js";
import { removeAsk } from "./annotprops.js";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// the type selector's choices: the family's types (a system family: the types of its category's system families)
export function typeChoices(p, els) {
  const fam = M.familyOf(p, els[0]); if (!fam) return [];
  return p.families.filter(f => f.id === fam.id || (fam.kind === "system" && f.kind === "system" && f.template === fam.template)).flatMap(f => f.types.map(ty => ({ ty, f })));
}
export const typeLabel = (ty) => typeName(ty);
// the first fields of a category, shown open (tasarim.md §2: five basic fields; the rest in groups that name what
// they hold). A category not listed: its first instance fields.
const BASIC = {
  wall: ["length", "baseConstraint", "topConstraint", "unconnectedHeight", "locationLine"],
  floor: ["level", "heightOffset", "area"], ceiling: ["level", "heightOffset", "area"], roof: ["baseLevel", "baseOffset", "slope", "area"],
  door: ["level", "sillHeight", "headHeight", "mark"], window: ["level", "sillHeight", "headHeight", "mark"], opening: ["width", "height", "sillHeight", "baseConstraint", "topConstraint"],
  column: ["baseLevel", "topLevel", "baseOffset", "topOffset", "rotation"], component: ["level", "offset", "rotation", "mark"],
  stair: ["baseLevel", "topLevel", "width", "desiredRisers", "actualTreadDepth"], ramp: ["baseLevel", "topLevel", "width", "slope", "length"],
  railing: ["level", "offset"], room: ["name", "number", "area", "level", "upperLimit"], level: ["name", "elevation"], grid: ["name"],
  text: ["text", "hAlign", "vAlign", "rotation"],
};
// the groups the user opened stay open while the panel is drawn again
const openGroups = new Set();
export const openGroup = (key) => { openGroups.add(key); };
export const grp = (key, summary, more, body, { count, title } = {}) => {
  const d = h("details", { class: "grp-d", "data-grp": key, open: openGroups.has(key), ontoggle: () => { if (d.open) openGroups.add(key); else openGroups.delete(key); } },
    h("summary", { "data-sum": key, title: title || null }, summary, count !== undefined ? h("span", { class: "n" }, String(count)) : null, more ? h("small", {}, more) : null),
    h("div", { class: "grp-body", "data-opener": `#props summary[data-sum="${key}"]` }, body));
  return d;
};
export function renderProperties(root, { editType }) {
  const p = project(), ev = S.ev, els = S.sel.map(id => M.element(p, id)).filter(Boolean);
  const kids = [];
  if (!els.length) { root.replaceChildren(h("p", { class: "lead" }, t("ctx.p.lead"))); return; }
  const cats = new Set(els.map(e => e.category));
  if (cats.size > 1) {
    kids.push(h("div", { class: "props-head" }, h("div", { class: "cat" }, t("ui.props.mixed", { n: els.length }))));
    kids.push(actions(els));
    root.replaceChildren(...kids); return;
  }
  const e0 = els[0], fam = M.familyOf(p, e0), cat = e0.category, types = new Set(els.map(e => e.type));
  const lvId = (ev.values(e0.id) || {}).level || (ev.values(e0.id) || {}).baseConstraint || (ev.values(e0.id) || {}).baseLevel, lv = lvId && M.element(p, lvId);
  kids.push(h("div", { class: "props-head" },
    h("div", { class: "cat", title: termHint("cat." + cat, { ifc: true }) || null }, t("cat." + cat) + (els.length > 1 ? " × " + els.length : "")),
    h("div", { class: "fam quiet" }, [types.size === 1 && M.type(p, e0.type) ? typeName(M.type(p, e0.type)) : null, lv && lv.category === "level" ? say(lv.values.name) : null, famName(fam) + " · " + t("familyKind." + fam.kind)].filter(Boolean).join(" · "))));
  const choices = typeChoices(p, els);
  if (choices.length > 1 || cat !== "level") kids.push(h("label", { class: "row type-select" }, h("span", { class: "lbl" }, t("ui.props.type")),
    h("select", { "data-key": "type", onchange: (e) => attempt(q => els.reduce((r, el) => M.changeType(r, el.id, e.target.value), q)) },
      types.size > 1 ? h("option", { value: "", selected: true, disabled: true }, "—") : null,
      choices.map(({ ty }) => h("option", { value: ty.id, selected: types.size === 1 && ty.id === e0.type }, typeName(ty))))));

  // ---- this element's values: the basic fields open, then each group closed, naming what it holds
  const instDefs = fam.params.filter(d => d.scope === "instance" && els.every(el => M.defOf(M.familyOf(p, el), d.key)));
  const rowOf = (d) => {
    const vals = els.map(el => (ev.values(el.id) || {})[d.key]), mixed = !vals.every(v => same(v, vals[0]));
    const ro = d.readOnly || !!d.formula || (cat === "wall" && d.key === "unconnectedHeight" && els.some(el => el.values.topConstraint));
    const input = d.formula ? h("span", { class: "val", title: t("ui.props.formula", { f: formulaText(fam, d) }) }, h("b", { class: "fx" }, "ƒ "), showU(p, d, vals[0]))
      : field(p, d, vals[0], { mixed, readOnly: ro, onBad: () => notify(t("ui.badValue", { what: labelOf(d) }), "error"),
        onSet: (v) => attempt(q => els.reduce((r, el) => M.setParamMoving(r, el.id, d.key, v), q)) });
    return h("label", { class: "row" + (ro ? " ro" : "") + (d.formula ? " formula" : ""), "data-key": d.key }, h("span", { class: "lbl" }, labelOf(d)), input);
  };
  const want = BASIC[cat] || instDefs.filter(d => !d.readOnly).slice(0, 5).map(d => d.key);
  const basic = want.map(k => instDefs.find(d => d.key === k)).filter(Boolean).slice(0, 5);
  const rest = instDefs.filter(d => !basic.includes(d));
  // (the caption only over values: a dimension or a tag has none here, its own block follows)
  const iblock = h("section", { class: "block inst-block", "data-block": "instance" }, instDefs.length ? h("h3", { class: "cap", title: termHint("ui.props.instanceParams") || null }, t("ui.props.instanceParams")) : null, basic.map(rowOf));
  for (const g of GROUPS) {
    const ds = rest.filter(d => d.group === g), att = g === "constraints" && cat === "wall"; if (!ds.length && !att) continue;
    const names = [...ds.slice(0, 3).map(d => labelOf(d).toLocaleLowerCase(document.documentElement.lang)), ...(att ? [t("ui.attach").toLocaleLowerCase(document.documentElement.lang)] : [])].join(", ") + (ds.length > 3 ? "…" : "");
    // (a wall's attachments to floors, ceilings and roofs sit with its constraints)
    iblock.append(grp("i-" + g, t("group." + g), names, [...ds.map(rowOf), att ? attachments(p, els) : null], { count: ds.length, title: termHint("group." + g) }));
  }
  kids.push(iblock);
  // (O-T, behaviour-map §34 T4) a chain of short straight walls on one circle (an older file's arc) made one arc wall
  if (cat === "wall" && els.length >= 2) kids.push(h("div", { class: "actions" }, h("button", { type: "button", class: "btn small", "data-act": "join-arc", title: t("ui.joinArcHint"), onclick: () => attempt(q => M.joinArc(q, els.map(x => x.id)), { select: [els[0].id] }) }, t("ui.joinArc"))));

  // ---- the type's values: how many share it, the values (changed in the type editor), Edit type…
  const typeDefs = fam.params.filter(d => d.scope === "type");
  const tblock = h("section", { class: "block type-block", "data-block": "type" }, h("h3", { class: "cap", title: termHint("ui.props.typeParams") || null }, t("ui.props.typeParams")));
  if (types.size === 1) {
    const ty = M.type(p, e0.type), tv = ev.typeValues(ty.id), n = M.instancesOf(p, ty.id).length;
    tblock.append(h("p", { class: "share note", "data-share": n }, t("ui.props.shared", { n })));
    const body = [];
    for (const g of GROUPS) {
      const ds = typeDefs.filter(d => d.group === g); if (!ds.length) continue;
      body.push(h("h4", { title: termHint("group." + g) || null }, t("group." + g)));
      for (const d of ds) body.push(h("div", { class: "row ro" + (d.formula ? " formula" : ""), "data-key": d.key },
        h("span", { class: "lbl" }, labelOf(d)), h("span", { class: "val", title: d.formula ? t("ui.props.formula", { f: formulaText(fam, d) }) : null }, d.formula ? h("b", { class: "fx" }, "ƒ ") : null, showU(p, d, tv[d.key]))));
    }
    if (LAYERED.has(fam.template) && ty.layers) {
      body.push(h("h4", { title: termHint("ui.layers") || null }, t("ui.layers")));
      body.push(h("table", { class: "layers-mini" }, ty.layers.map(l => h("tr", { class: l.core ? "core" : "" },
        h("td", {}, t("layer." + l.function)), h("td", {}, say(M.material(p, l.material)?.name || "")), h("td", { class: "num" }, showU(p, { kind: "length" }, l.thickness))))));
    }
    const nT = typeDefs.length + (LAYERED.has(fam.template) && ty.layers ? 1 : 0);
    if (body.length) tblock.append(grp("type", t("ctx.p.allFields", { n: nT }), typeDefs.slice(0, 3).map(d => labelOf(d).toLocaleLowerCase(document.documentElement.lang)).join(", ") + (typeDefs.length > 3 ? "…" : ""), body));
    tblock.append(h("button", { type: "button", class: "btn line", "data-act": "edit-type", title: t("shell.d.editType"), onclick: () => editType(ty.id) }, t("ui.props.editType")));
  } else tblock.append(h("p", { class: "quiet" }, t("ui.props.typesDiffer")));
  kids.push(tblock);
  if (els.length === 1) { const sh = shapeBlock(p, e0); if (sh) kids.push(sh); }
  kids.push(actions(els));
  // ---- errors and warnings
  const issues = els.flatMap(el => ev.issuesOf(el.id));
  if (issues.length) kids.push(h("section", { class: "block issues" }, h("h3", {}, t("ui.props.issues")),
    issues.map(i => h("p", { class: "issue " + i.severity }, t(i.key, fmtArgs(p, i.args))))));
  root.replaceChildren(...kids);
}
function fmtArgs(p, a = {}) { const o = { ...a }; for (const k of Object.keys(o)) if (typeof o[k] === "number") o[k] = show(p, { kind: "number" }, Math.round(o[k] * 10) / 10); if (o.param) o.param = labelOf(M.defOf(M.familyOf(p, M.element(p, S.sel[0])) || { params: [] }, o.param) || { key: o.param, builtin: true }); return o; }
function actions(els) {
  const one = els.length === 1 ? els[0] : null, row = h("div", { class: "actions" });
  if (one && one.category === "wall") row.append(h("button", { type: "button", class: "btn", "data-act": "flip", onclick: () => attempt(q => M.flip(q, one.id)) }, t("ui.act.flipWall")));
  if (one && (one.category === "door" || one.category === "window")) {
    row.append(h("button", { type: "button", class: "btn", "data-act": "flip-facing", onclick: () => attempt(q => M.flip(q, one.id, "facing")) }, t("ui.act.flipFacing")));
    if (one.category === "door") row.append(h("button", { type: "button", class: "btn", "data-act": "flip-hand", onclick: () => attempt(q => M.flip(q, one.id, "hand")) }, t("ui.act.flipHand")));
  }
  row.append(h("button", { type: "button", class: "btn danger", "data-act": "delete", onclick: () => { const how = removeAsk(els.map(e => e.id)); if (how && attempt(q => M.remove(q, els.map(e => e.id), how))) select([]); } }, t("ui.act.delete")));
  return row;
}
// walls' tops attached to a floor, ceiling or roof, their bases to a floor (or neither); several selected walls are
// attached together (the tool's rule). An entry is named
// "Category: Family: Type (Level)", as the type selector names types.
function attachments(p, walls) {
  const pick = (which, cats) => {
    const key = which === "top" ? "attachTop" : "attachBase", cur = walls.map(w => w.geom[key] || ""), mixed = !cur.every(x => x === cur[0]);
    const list = p.elements.filter(e => cats.includes(e.category));
    return h("label", { class: "row" }, h("span", { class: "lbl" }, t(which === "top" ? "ui.attachTop" : "ui.attachBase")),
      h("select", { "data-key": "attach-" + which, onchange: (e) => { const v = e.target.value; if (v === "__mixed") return; attempt(q => walls.reduce((r, w) => (v ? M.attach(r, w.id, which, v) : M.detach(r, w.id, which)), q)); } },
        mixed ? h("option", { value: "__mixed", selected: true, disabled: true }, "—") : null,
        h("option", { value: "", selected: !mixed && !cur[0] }, t("ui.none")), list.map(x => h("option", { value: x.id, selected: !mixed && x.id === cur[0] }, hostName(p, x)))));
  };
  // (O-T, behaviour-map §34 U49) more hosts for the top: the ones it has (each detached alone), one more added, all detached
  const more = [];
  const tops = walls.map(w => M.topHosts(w)), same = tops.every(x => JSON.stringify(x) === JSON.stringify(tops[0]));
  if (same && tops[0].length) {
    for (const id of tops[0].slice(1)) { const x = M.element(p, id); if (x) more.push(h("div", { class: "row", "data-attach-also": id }, h("span", { class: "lbl" }, t("ui.attachAlso")), h("span", { class: "quiet" }, hostName(p, x)),
      h("button", { type: "button", class: "btn small ghost", "data-act": "detach-one", onclick: () => attempt(q => walls.reduce((r, w) => M.detach(r, w.id, "top", id), q)) }, t("ui.detach")))); }
    const rest = p.elements.filter(e => ["roof", "floor", "ceiling"].includes(e.category) && !tops[0].includes(e.id));
    if (rest.length) more.push(h("label", { class: "row" }, h("span", { class: "lbl" }, t("ui.attachAdd")),
      h("select", { "data-key": "attach-top-add", onchange: (e) => { const v = e.target.value; if (v) attempt(q => walls.reduce((r, w) => M.attach(r, w.id, "top", v, { add: true }), q)); } },
        h("option", { value: "", selected: true }, "—"), rest.map(x => h("option", { value: x.id }, hostName(p, x))))));
  }
  const any = walls.some(w => M.topHosts(w).length || w.geom.attachBase);
  if (any) more.push(h("div", { class: "actions" }, h("button", { type: "button", class: "btn small", "data-act": "detach-all", onclick: () => attempt(q => walls.reduce((r, w) => M.detach(M.detach(r, w.id, "top"), w.id, "base"), q)) }, t("ui.detachAll"))));
  return h("div", { class: "attach", "data-block": "attach" }, h("h4", {}, t("ui.attach")), pick("top", ["roof", "floor", "ceiling"]), ...more, pick("base", ["floor"]));
}
function hostName(p, x) {
  const v = S.ev.values(x.id) || {}, lv = v.level || v.baseLevel, L = lv && M.element(p, lv);
  return t("cat." + x.category) + ": " + fullTypeName(p, x.type) + (L ? " (" + say(L.values.name) + ")" : "") + (v.mark ? " " + v.mark : "");
}

// ---- the shape of one element after placing (model.js reshape, setRoofEdge): end points of a line, the points of a
// boundary or path (each one changed, inserted after, or removed), a roof's edges with their slope settings
const SHAPE_WORD = { x: "ui.shape.x", y: "ui.shape.y", slope: "ui.shape.slope", overhang: "ui.shape.overhang" };
const LEN = { kind: "length", key: "x" }, ANG = { kind: "angle", key: "slope" };
function shapeBlock(p, el) {
  const g = el.geom, c = el.category, rows = [];
  const num = (key, v, set, def = LEN) => field(p, { ...def, key }, v, { onSet: set, onBad: () => notify(t("ui.badValue", { what: t(SHAPE_WORD[key.replace(/\d+$/, "")]) }), "error") });
  const xy = (q, i, set) => [h("td", {}, num("x" + i, q[0], (v) => set([v, q[1]]))), h("td", {}, num("y" + i, q[1], (v) => set([q[0], v])))];
  if (["wall", "stair", "ramp", "separation", "grid"].includes(c)) {
    for (const k of ["a", "b"]) rows.push(h("tr", { "data-point": k }, h("th", {}, t(k === "a" ? "ui.shape.a" : "ui.shape.b")), xy(g[k], k === "a" ? 0 : 1, (q) => attempt(r => M.reshape(r, el.id, { [k]: q })))));
    // (O-T) a wall's arc: the bulge, the arc's middle's distance from the chord (left of a → b positive; 0: straight)
    if (c === "wall") rows.push(h("tr", { "data-point": "bulge" }, h("th", { title: t("ui.shape.bulgeHint") }, t("ui.shape.bulge")),
      h("td", { colspan: 2 }, field(p, { kind: "length", key: "bulge" }, g.bulge || 0, { onSet: (v) => attempt(r => M.reshape(r, el.id, { bulge: v })), onBad: () => notify(t("ui.badValue", { what: t("ui.shape.bulge") }), "error") }))));
    return block(h("table", { class: "shape" }, head(["", "x", "y"]), rows));
  }
  // a door, window or wall opening: its centre's distance from its wall's start, along the wall
  if (g.host && g.t !== undefined) {
    return block(h("p", { class: "quiet" }, t("ui.shape.alongNote")), h("table", { class: "shape" }, h("tr", { "data-point": "t" }, h("th", {}, t("ui.shape.along")),
      h("td", {}, field(p, { kind: "length", key: "t" }, g.t, { onSet: (v) => attempt(r => M.reshape(r, el.id, { t: v })), onBad: () => notify(t("ui.badValue", { what: t("ui.shape.along") }), "error") })))));
  }
  if (c === "column" || c === "component" || c === "room") {
    const k = c === "room" ? "point" : "at";
    return block(h("table", { class: "shape" }, head(["", "x", "y"]), h("tr", { "data-point": k }, h("th", {}, t("ui.shape.at")), xy(g[k], 0, (q) => attempt(r => M.reshape(r, el.id, { [k]: q }))))));
  }
  const list = g.loop || g.path || (g.edges && g.edges.map(e => e.a));
  if (!list) return null;
  const closed = !g.path, key = g.loop ? "loop" : g.path ? "path" : "loop";
  const put = (pts) => attempt(r => M.reshape(r, el.id, { [key]: pts }));
  const mid = (i) => { const a = list[i], b = list[(i + 1) % list.length]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  list.forEach((q, i) => {
    const cells = [h("th", {}, String(i + 1)), ...xy(q, i, (nq) => put(list.map((x, j) => (j === i ? nq : x))))];
    const canAdd = closed || i < list.length - 1, canRemove = list.length > (closed ? 3 : 2);
    cells.push(h("td", { class: "pt-acts" },
      canAdd ? h("button", { type: "button", class: "btn small ghost", "data-act": "insert-point", title: t("ui.shape.insert"), onclick: () => put([...list.slice(0, i + 1), mid(i), ...list.slice(i + 1)]) }, "+") : null,
      canRemove ? h("button", { type: "button", class: "btn small ghost", "data-act": "remove-point", title: t("ui.shape.remove"), onclick: () => put(list.filter((_, j) => j !== i)) }, "×") : null));
    rows.push(h("tr", { "data-point": i }, cells));
    // a roof: under each corner, the edge that starts there (defines slope, slope, overhang)
    if (g.edges) {
      const e = g.edges[i];
      rows.push(h("tr", { class: "edge", "data-edge": i }, h("td", {}), h("td", { colspan: 3 }, h("div", { class: "edge-row" },
        h("label", { class: "inline" }, h("input", { type: "checkbox", "data-key": "definesSlope" + i, checked: e.definesSlope, onchange: (ev) => attempt(r => M.setRoofEdge(r, el.id, i, { definesSlope: ev.target.checked })) }), t("ui.shape.definesSlope")),
        h("label", { class: "inline" }, t("param.slope"), num("slope" + i, e.slope, (v) => attempt(r => M.setRoofEdge(r, el.id, i, { slope: v })), ANG)),
        h("label", { class: "inline" }, t("ui.overhang"), num("overhang" + i, e.overhang, (v) => attempt(r => M.setRoofEdge(r, el.id, i, { overhang: v }))))))));
    }
  });
  const cols = ["", "x", "y", ""];
  return block(h("p", { class: "quiet" }, t(g.edges ? "ui.shape.edgesNote" : closed ? "ui.shape.loopNote" : "ui.shape.pathNote")), h("table", { class: "shape" }, head(cols), rows));
}
const head = (cols) => h("tr", {}, cols.map(x => h("th", {}, x)));
const block = (...kids) => h("div", { class: "shape-wrap", "data-block": "shape" }, grp("shape", t("ui.shape"), t("ctx.p.shapeSub"), kids));
