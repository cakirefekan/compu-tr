// The active view's properties, in the right panel when nothing is selected (p2a-spec.md §11; tasarim.md §2): a line
// that says what to do (click something), the view's scale and detail level, then "All view settings" (closed) with
// the view: name, scale, detail level, display model, style, view range (four rows: level and
// offset), underlay, crop, far clip; the 3D view in the 3D pane: style, section box, camera; the view template (name,
// assign, apply, make one from this view). Rows a template controls are greyed "from template". A "Temporary
// properties" switch sends changes of the view's scale, detail level and style to the session only.
// inViewBlock(): with a selection, "In this view": hide, halftone, override, pin / unpin.
import { h } from "./dom.js";
import * as M from "../model.js";
import * as VM from "../views/model.js";
import * as X from "../modify.js";
import { effective } from "../views/effective.js";
import { S, project, attempt, notify, setTemp, tempOf, openView, select } from "./state.js";
import { t, say } from "../i18n.js";
import { termHint } from "../terms.js";
import { field } from "./fields.js";
import { grp } from "./properties.js";

const LEN = (key) => ({ kind: "length", key });
const NUM = (key) => ({ kind: "integer", key });
const row = (label, ctl, { key, ro, why } = {}) => h("label", { class: "row" + (ro ? " ro" : ""), "data-key": key, title: why || null }, h("span", { class: "lbl" }, label), ctl, why ? h("span", { class: "quiet small" }, why) : null);
const sel = (key, list, cur, on, dis) => h("select", { "data-key": key, disabled: dis, onchange: (e) => on(e.target.value) }, list.map(([v, txt]) => h("option", { value: v ?? "", selected: (v ?? "") === (cur ?? "") }, txt)));
export function renderViewProps(root, { openVG, openTemplates }) {
  const p = project(), kids = [h("p", { class: "lead" }, t("ctx.p.lead"))];
  const v2 = !S.is3d && S.view && VM.view(p, S.view), v3 = S.view3d && VM.view(p, S.view3d);
  // the view in front: its scale and detail level at hand; every other setting under All view settings
  if (v2) {
    const e = effective(p, S.view, tempOf(S.view)), ctl = e.controlled, dep = e.dependent;
    kids.push(h("h3", { class: "cap" }, t("ctx.p.thisView", { name: v2.name })));
    if (e.drawAs !== "3d") kids.push(row(t("ui.v.scale"), h("span", { class: "with-unit" }, h("span", { class: "unit" }, "1:"),
      field(p, NUM("view-scale-q"), e.scale, { readOnly: ctl.has("scale") || dep, onSet: (x) => attempt(q => VM.setView(q, S.view, { scale: x })), onBad: () => notify(t("ui.badValue", { what: t("ui.v.scale") }), "error") })), { key: "scale-q", ro: ctl.has("scale") || dep }));
    kids.push(row(t("ui.v.detail"), sel("view-detail-q", VM.DETAILS.map(d => [d, t("ui.v.detail." + d)]), e.detail, (x) => attempt(q => VM.setView(q, S.view, { detail: x })), ctl.has("detail") || dep), { key: "detail-q", ro: ctl.has("detail") || dep }));
    kids.push(grp("view-all", t("shell.chip.all").replace(/…$/, ""), t("ctx.p.viewAllSub"), [viewBlock(p, S.view, { openVG, openTemplates })]));
  }
  if (v3 && (S.is3d || S.pip)) kids.push(S.is3d ? h("div", {}, h("h3", { class: "cap" }, t("ctx.p.thisView", { name: v3.name })), block3d(p, S.view3d)) : grp("view-3d", t("ui.v.view3d") + ": " + v3.name, t("ctx.p.view3dSub"), [block3d(p, S.view3d)]));
  kids.push(h("p", { class: "note" }, t("ctx.p.projectMoved")));
  root.replaceChildren(...kids);
}
function viewBlock(p, id, { openVG, openTemplates }) {
  const v = VM.view(p, id), tmp = tempOf(id), e = effective(p, id, tmp), ctl = e.controlled, dep = e.dependent, temporary = !!(tmp && tmp.tempMode);
  const host = dep ? e.annotHost : id;
  const why = (k) => (ctl.has(k) ? t("ui.v.fromTemplate") : dep && !["name", "crop"].includes(k) ? t("ui.v.fromPrimary") : null);
  const ro = (k) => !temporary && !!why(k);
  // a change: to the session while Temporary properties is on (scale, detail, style, display), else to the view
  const put = (patch) => {
    if (temporary && Object.keys(patch).every(k => ["scale", "detail", "style", "display"].includes(k))) { setTemp(id, { ...(tmp || {}), props: { ...((tmp && tmp.props) || {}), ...patch } }); return; }
    attempt(q => VM.setView(q, id, patch));
  };
  const kids = [h("h3", {}, t("ui.v.view")), h("p", { class: "quiet", "data-kind": v.kind, title: termHint("ui.v.kind." + v.kind) || null }, t("ui.v.kind." + v.kind) + (dep ? " · " + t("ui.v.dependentOf", { name: VM.view(p, v.primary).name }) : ""))];
  kids.push(row(t("ui.v.name"), h("input", { type: "text", "data-key": "view-name", value: v.name, onchange: (ev) => attempt(q => VM.renameView(q, id, ev.target.value)) }), { key: "name" }));
  kids.push(h("label", { class: "row" }, h("span", { class: "lbl" }, t("ui.v.tempProps")),
    h("input", { type: "checkbox", "data-key": "temp-props", checked: temporary, onchange: (ev) => setTemp(id, { ...(tmp || {}), tempMode: ev.target.checked || undefined, props: ev.target.checked ? (tmp && tmp.props) : undefined }) })));
  if (e.drawAs !== "3d") kids.push(row(t("ui.v.scale"), h("span", { class: "with-unit" }, h("span", { class: "unit" }, "1:"), field(p, NUM("view-scale-n"), e.scale, { readOnly: ro("scale"), onSet: (x) => put({ scale: x }), onBad: () => notify(t("ui.badValue", { what: t("ui.v.scale") }), "error") })), { key: "scale", ro: ro("scale"), why: why("scale") }));
  kids.push(row(t("ui.v.detail"), sel("view-detail", VM.DETAILS.map(d => [d, t("ui.v.detail." + d)]), e.detail, (x) => put({ detail: x }), ro("detail")), { key: "detail", ro: ro("detail"), why: why("detail") }));
  kids.push(row(t("ui.v.display"), sel("view-display", VM.DISPLAYS.map(d => [d, t("ui.v.display." + d)]), e.display, (x) => put({ display: x }), ro("display")), { key: "display", ro: ro("display"), why: why("display") }));
  kids.push(row(t("ui.v.style"), sel("view-style-p", VM.STYLES.map(d => [d, t("ui.v.style." + d)]), e.style, (x) => put({ style: x }), ro("style")), { key: "style", ro: ro("style"), why: why("style") }));
  // the view range (plans and ceiling plans)
  if (e.range) {
    const r = e.range, levels = [[null, t("ui.v.ownLevel")], ...M.levels(p).map(l => [l.id, say(l.values.name)])];
    const rr = h("section", { class: "block", "data-block": "range" }, h("h4", {}, t("ui.v.range")), why("range") ? h("p", { class: "quiet" }, why("range")) : null);
    for (const k of ["top", "cut", "bottom", "depth"]) {
      const pl = r[k];
      rr.append(h("div", { class: "row range-row", "data-range": k }, h("span", { class: "lbl" }, t("ui.v.range." + k)),
        sel("range-level-" + k, levels, pl.level, (x) => attempt(q => VM.setRange(q, id, { ...r, [k]: { ...pl, level: x || null } })), ro("range")),
        field(p, LEN("range-offset-" + k), pl.offset, { readOnly: ro("range"), onSet: (x) => attempt(q => VM.setRange(q, id, { ...r, [k]: { ...pl, offset: x } })), onBad: () => notify(t("ui.badValue", { what: t("ui.v.range." + k) }), "error") })));
    }
    kids.push(rr);
  }
  if (e.underlay) {
    const u = e.underlay, levels = [[null, t("ui.none")], ...M.levels(p).map(l => [l.id, say(l.values.name)])];
    kids.push(h("section", { class: "block", "data-block": "underlay" }, h("h4", {}, t("ui.v.underlay")),
      row(t("ui.v.underlay.base"), sel("underlay-base", levels, u.base, (x) => attempt(q => VM.setView(q, id, { underlay: { ...u, base: x || null } })), dep)),
      row(t("ui.v.underlay.top"), sel("underlay-top", levels, u.top, (x) => attempt(q => VM.setView(q, id, { underlay: { ...u, top: x || null } })), dep)),
      row(t("ui.v.underlay.orient"), sel("underlay-orient", [["down", t("ui.v.underlay.down")], ["up", t("ui.v.underlay.up")]], u.orient, (x) => attempt(q => VM.setView(q, id, { underlay: { ...u, orient: x } })), ro("underlay")), { why: why("underlay") })));
  }
  if (e.drawAs !== "3d" && e.drawAs !== "drafting") {
    const c = v.crop, setC = (patch) => attempt(q => VM.setView(q, id, { crop: { ...c, ...patch } }));
    const b = c.box || [0, 0, 0, 0];
    kids.push(h("section", { class: "block", "data-block": "crop" }, h("h4", {}, t("ui.v.crop")),
      row(t("ui.v.cropOn"), h("input", { type: "checkbox", "data-key": "crop-on-p", checked: c.on, onchange: (ev) => setC({ on: ev.target.checked, box: c.box || S.extentOf(id) }) })),
      row(t("ui.v.cropVisible"), h("input", { type: "checkbox", "data-key": "crop-visible-p", checked: c.visible, onchange: (ev) => setC({ visible: ev.target.checked, box: c.box || S.extentOf(id) }) })),
      row(t("ui.v.cropAnnot"), h("input", { type: "checkbox", "data-key": "crop-annot", checked: c.annotation, onchange: (ev) => setC({ annotation: ev.target.checked, box: c.box || S.extentOf(id) }) })),
      c.box ? h("div", { class: "row crop-box" }, ["u0", "v0", "u1", "v1"].map((k, i) => field(p, LEN("crop-" + k), b[i], { onSet: (x) => { const n = b.slice(); n[i] = x; if (VM.isBox(n)) setC({ box: n }); else notify(t("ui.badValue", { what: t("ui.v.crop") }), "error"); } }))) : null));
  }
  if (e.section) {
    kids.push(row(t("ui.v.farClip"), sel("far-clip", VM.FAR_CLIPS.map(d => [d, t("ui.v.farClip." + d)]), e.farClip, (x) => attempt(q => VM.setView(q, id, { farClip: x })), ro("farClip")), { why: why("farClip") }));
    kids.push(row(t("ui.v.far"), field(p, LEN("far-offset"), e.section.far, { readOnly: dep, onSet: (x) => attempt(q => VM.setView(q, id, { section: { ...VM.view(q, id).section, far: x } })) })));
  }
  // the template
  if (v.kind !== "drafting" && !dep) {
    const list = VM.templates(p), mine = v.template && VM.template(p, v.template);
    kids.push(h("section", { class: "block", "data-block": "template" }, h("h4", {}, t("ui.v.template")),
      h("p", { class: "quiet", "data-template": v.template || "" }, mine ? mine.name : t("ui.none")),
      row(t("ui.v.assign"), sel("template-assign", [[null, t("ui.none")], ...list.map(x => [x.id, x.name])], v.template, (x) => attempt(q => VM.assignTemplate(q, [id], x || null))), { key: "assign" }),
      row(t("ui.v.apply"), sel("template-apply", [["", "—"], ...list.map(x => [x.id, x.name])], "", (x) => { if (x) attempt(q => VM.applyTemplate(q, id, x)); }), { key: "apply" }),
      h("div", { class: "actions" },
        h("button", { type: "button", class: "btn small", "data-act": "template-from-view", onclick: () => { const n = prompt(t("ui.v.templateName"), v.name); if (n) attempt(q => VM.addTemplate(q, { name: n, from: id })); } }, t("ui.v.makeTemplate")),
        h("button", { type: "button", class: "btn small", "data-act": "templates", onclick: () => openTemplates() }, t("ui.v.templates")))));
  }
  kids.push(h("div", { class: "actions" },
    h("button", { type: "button", class: "btn small", "data-act": "vg-p", onclick: () => openVG() }, t("ui.v.vg")),
    ["plain", "detailing", "dependent"].map(m => h("button", { type: "button", class: "btn small", "data-dup": m, onclick: () => { const out = attempt(q => VM.duplicateView(q, id, m)); if (out) openView(out[1]); } }, t("ui.v.dup." + m))),
    h("button", { type: "button", class: "btn small danger", "data-act": "delete-view", onclick: () => { if (confirm(t("ui.v.deleteAsk", { name: v.name }))) attempt(q => VM.removeView(q, id)); } }, t("ui.v.delete"))));
  return h("section", { class: "block view-block", "data-block": "view", "data-view": id }, kids);
}
// the 3D view shown in the 3D pane: style, section box, camera
function block3d(p, id) {
  const v = VM.view(p, id), put = (patch) => attempt(q => VM.setView(q, id, patch));
  const kids = [h("h3", {}, t("ui.v.view3d") + ": " + v.name),
    row(t("ui.v.style"), sel("view3d-style", VM.STYLES.map(d => [d, t("ui.v.style." + d)]), v.style, (x) => put({ style: x })), { key: "style3d" }),
    row(t("ui.v.box"), h("input", { type: "checkbox", "data-key": "box3d-on", checked: v.box3d.on, onchange: (e) => put({ box3d: { ...v.box3d, on: e.target.checked } }) }))];
  if (v.box3d.on) for (const [k, lab] of [["lo", "ui.v.boxLo"], ["hi", "ui.v.boxHi"]]) kids.push(h("div", { class: "row box3d-row", "data-box": k }, h("span", { class: "lbl" }, t(lab)),
    [0, 1, 2].map(i => field(p, LEN(`box3d-${k}${i}`), v.box3d[k][i], { onSet: (x) => { const b = { ...v.box3d, [k]: v.box3d[k].slice() }; b[k][i] = x; put({ box3d: b }); } }))));
  if (v.camera) {
    kids.push(row(t("ui.v.persp"), h("input", { type: "checkbox", "data-key": "camera-persp", checked: v.camera.persp, onchange: (e) => put({ camera: { ...v.camera, persp: e.target.checked } }) })));
    for (const [k, lab] of [["eye", "ui.v.eye"], ["target", "ui.v.target"]]) kids.push(h("div", { class: "row cam-row", "data-cam": k }, h("span", { class: "lbl" }, t(lab)),
      [0, 1, 2].map(i => field(p, LEN(`cam-${k}${i}`), v.camera[k][i], { onSet: (x) => { const c = { ...v.camera, [k]: v.camera[k].slice() }; c[k][i] = x; put({ camera: c }); } }))));
  }
  return h("section", { class: "block view3d-block", "data-block": "view3d" }, kids);
}
// "In this view": the selection hidden or in halftone in the active view, its own graphics, pinned or not
export function inViewBlock() {
  const p = project(), els = S.sel.filter(id => M.element(p, id)); if (!els.length || !S.view) return null;
  const e = effective(p, S.view), host = e.dependent ? e.annotHost : S.view, v = VM.view(p, host);
  const half = els.every(id => v.overrides.el[id]?.halftone), pinned = els.every(id => M.element(p, id).pinned);
  return h("section", { class: "block", "data-block": "inview" }, h("h3", {}, t("ui.v.inView")), h("div", { class: "actions" },
    h("button", { type: "button", class: "btn small", "data-act": "hide-in-view", onclick: () => { if (attempt(q => VM.hide(q, host, { els }))) select([]); } }, t("ui.v.hideInView")),
    h("button", { type: "button", class: "btn small", "data-act": "halftone", "aria-pressed": String(half), onclick: () => attempt(q => VM.halftone(q, host, els, !half)) }, t(half ? "ui.v.halftoneOff" : "ui.v.halftone")),
    h("button", { type: "button", class: "btn small", "data-act": "override", onclick: () => S.openVGEls && S.openVGEls(els) }, t("ui.v.override")),
    h("button", { type: "button", class: "btn small", "data-act": "pin", "aria-pressed": String(pinned), onclick: () => attempt(q => (pinned ? X.unpin(q, els) : X.pin(q, els))) }, t(pinned ? "ui.v.unpin" : "ui.v.pin"))));
}
