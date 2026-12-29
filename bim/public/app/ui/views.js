// The views area (p2a-spec.md §11; tasarim.md: the tabs are the views): open views (2D, 3D, sheets) as tabs above the
// drawing, and the view chip's box (renderStrip, in index.html's #pop-view), in words: the active view's scale, detail level, style, crop (on, visible), "Temporary hide/isolate" and "Show hidden". A
// temporary state frames the drawing in the accent colour with a label naming it (tempFrame).
import { h } from "./dom.js";
import { say } from "../i18n.js";
import * as M from "../model.js";
import * as VM from "../views/model.js";
import * as SM from "../sheets/model.js";
import { effective } from "../views/effective.js";
import { S, project, attempt, openView, closeView, setTemp, tempOf, notify, openSheet } from "./state.js";
import { sheetStrip, sheetTabName } from "./sheets.js";
import { t } from "../i18n.js";

export const SCALES = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000];
export function renderTabs(root) {
  const p = project(), cur = S.is3d ? S.view3d : S.sheet || S.view;
  const tab = (id, cls, name, open, extra = null) => h("div", { class: "vtab" + cls + (id === cur ? " on" : ""), "data-tab": id, role: "tab", "aria-selected": String(id === cur) },
    h("button", { type: "button", class: "tab-name", onclick: open, onauxclick: (e) => { if (e.button === 1) closeView(id); } }, name, extra),
    h("button", { type: "button", class: "tab-x", title: t("ui.v.closeTab"), "aria-label": t("ui.v.closeTab"), onclick: () => closeView(id) }, "×"));
  root.replaceChildren(...S.open.map(id => {
    // (P2b) a sheet's tab: "A101 - name"; while a view on it is active, the view's name after it
    if (/^sh\d+$/.test(id)) {
      const name = sheetTabName(p, id); if (!name) return null;
      const act = id === S.sheet && S.active ? (VM.view(p, S.view) || {}).name : null;
      return tab(id, " sheet-tab" + (act ? " activated" : ""), name, () => openSheet(id), act ? h("span", { class: "tab-active" }, " · " + t("ui.sh.activeLabel", { view: act })) : null);
    }
    const v = VM.view(p, id); if (!v) return null;
    return tab(id, v.kind === "3d" ? " tab3d" : "", v.name, () => openView(id));
  }).filter(Boolean));
  const on = root.querySelector(".vtab.on"); if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest", inline: "nearest" });
}
// the view chip's words: the active view's name and its scale (a sheet: its number and paper; a 3D view: its style)
export function viewChipLabel() {
  const p = project();
  if (S.sheet && !S.active) {
    const sh = (p.sheets || []).find(x => x.id === S.sheet); if (!sh) return { name: "", sub: "" };
    const tb = SM.titleblockOf(p, sh.id);
    return { name: sh.number, sub: tb ? say(M.type(p, tb.type)?.name || "") : "" };
  }
  if (S.is3d) { const v = VM.view(p, S.view3d); return { name: v ? v.name : "", sub: v ? t("ui.v.style." + effective(p, v.id).style) : "" }; }
  const v = S.view && VM.view(p, S.view); if (!v) return { name: "", sub: "" };
  const e = effective(p, S.view, tempOf());
  return { name: v.name, sub: e.drawAs === "3d" ? "" : "1:" + e.scale };
}
// The view chip's box (tasarim.md §2): "This view · <name>", then labelled rows for the often used settings (scale,
// detail, style), Show hidden and Temporary hide/isolate; under "Advanced" a list, each with one line saying what it
// is (visibility and lines, view range, underlay, crop, view template, all view settings). A 3D view: its style, its
// section box; a sheet: its own strip (ui/sheets.js). D: {openVG, openTemplates, sheets, all(block)}.
const vrow = (label, ctl, attrs = {}) => h("div", { class: "vrow", ...attrs }, h("span", { class: "lbl" }, label), ctl);
const item = (label, sub, attrs, fn) => h("button", { type: "button", class: "mi", ...attrs, onclick: fn }, h("span", {}, label, sub ? h("small", {}, sub) : null));
const head = (name) => h("div", { class: "cap" }, t("shell.chip.head", { name }));
function strip3d(root, D) {
  const p = project(), v = VM.view(p, S.view3d); if (!v) { root.replaceChildren(); return; }
  const e = effective(p, v.id), set = (patch) => attempt(q => VM.setView(q, v.id, patch));
  const kids = [head(v.name), vrow(t("ui.v.style"),
    h("select", { "data-key": "view3d-style", onchange: (ev) => set({ style: ev.target.value }) }, VM.STYLES.map(x => h("option", { value: x, selected: e.style === x }, t("ui.v.style." + x)))))];
  if (v.box3d) kids.push(vrow(t("ui.v.box"), h("input", { type: "checkbox", "data-key": "box3d-on", checked: !!v.box3d.on, onchange: (ev) => set({ box3d: { ...v.box3d, on: ev.target.checked } }) })));
  kids.push(h("hr"), h("div", { class: "cap" }, t("shell.chip.adv")), item(t("shell.chip.all"), t("shell.chip.allSub"), { "data-act": "chip-all" }, () => D.all("view3d")));
  root.replaceChildren(...kids);
}
// the strip of the active view; a field a template controls is greyed and says so
export function renderStrip(root, D) {
  const p = project(), v = S.view && VM.view(p, S.view);
  if (S.sheet && !S.active) { sheetStrip(root, D.sheets); return; }
  if (S.is3d) { strip3d(root, D); return; }
  if (!v) { root.replaceChildren(); return; }
  const tmp = tempOf(), e = effective(p, S.view, tmp), ctl = e.controlled, dep = e.dependent;
  const locked = (k) => ctl.has(k) || dep;
  const set = (patch) => attempt(q => VM.setView(q, dep ? e.annotHost : S.view, patch));
  const why = (k) => (ctl.has(k) ? t("ui.v.fromTemplate") : dep ? t("ui.v.fromPrimary") : null);
  const kids = [head(v.name)];
  if (e.drawAs !== "3d") {
    const sc = e.scale, opts = SCALES.includes(sc) ? SCALES : [...SCALES, sc].sort((a, b) => a - b);
    kids.push(vrow(t("ui.v.scale"), h("select", { "data-key": "view-scale", "aria-label": t("ui.v.scale"), disabled: locked("scale"), onchange: (ev) => set({ scale: Number(ev.target.value) }) }, opts.map(x => h("option", { value: x, selected: x === sc }, "1:" + x))), { title: why("scale") }));
  }
  kids.push(vrow(t("ui.v.detail"), h("div", { class: "seg", role: "group", "aria-label": t("ui.v.detail") }, VM.DETAILS.map(d => h("button", { type: "button", "data-detail": d, class: e.detail === d ? "on" : "", "aria-pressed": String(e.detail === d), disabled: locked("detail"), onclick: () => set({ detail: d }) }, t("ui.v.detail." + d)))), { title: why("detail") }));
  kids.push(vrow(t("ui.v.style"), h("select", { "data-key": "view-style", "aria-label": t("ui.v.style"), disabled: locked("style"), onchange: (ev) => set({ style: ev.target.value }) }, VM.STYLES.map(x => h("option", { value: x, selected: e.style === x }, t("ui.v.style." + x)))), { title: why("style") }));
  // Show hidden; temporary hide/isolate (session only, behaviour-map §17)
  const sel = S.sel.filter(id => M.element(p, id)), cats = [...new Set(sel.map(id => M.element(p, id).category))];
  const T = tmp || {}, temp = (x) => setTemp(S.view, { ...T, ...x });
  kids.push(h("hr"), item(t("ui.v.reveal"), t("shell.chip.revealSub"), { class: "mi" + (T.reveal ? " on" : ""), "data-act": "reveal", "aria-pressed": String(!!T.reveal) }, () => temp({ reveal: !T.reveal })));
  if (T.reveal && sel.length) kids.push(item(t("ui.v.unhideEl"), "", { "data-act": "unhide" }, () => attempt(q => VM.unhide(q, e.dependent ? e.annotHost : S.view, { els: sel }))));
  const tb = (k, word, dis, fn) => h("button", { type: "button", class: "btn small", "data-temp": k, disabled: dis, onclick: fn }, t(word));
  kids.push(h("details", { class: "menu", "data-menu": "temp" }, h("summary", { class: "mi" + (tmp && (tmp.hide || tmp.isolate) ? " on" : "") }, h("span", {}, t("ui.v.temp"), h("small", {}, t(sel.length ? "shell.chip.tempSub" : "shell.chip.tempNone")))),
    h("div", { class: "menu-list" },
      tb("hide-el", "ui.v.temp.hideEl", !sel.length, () => temp({ hide: { cats: T.hide?.cats || [], els: [...new Set([...(T.hide?.els || []), ...sel])] } })),
      tb("hide-cat", "ui.v.temp.hideCat", !sel.length, () => temp({ hide: { els: T.hide?.els || [], cats: [...new Set([...(T.hide?.cats || []), ...cats])] } })),
      tb("iso-el", "ui.v.temp.isoEl", !sel.length, () => temp({ isolate: { cats: [], els: sel } })),
      tb("iso-cat", "ui.v.temp.isoCat", !sel.length, () => temp({ isolate: { els: [], cats } })),
      tb("reset", "ui.v.temp.reset", !(T.hide || T.isolate), () => setTemp(S.view, { reveal: T.reveal, props: T.props })),
      tb("apply", "ui.v.temp.apply", !(T.hide || T.isolate), () => { if (attempt(q => VM.applyTemp(q, e.dependent ? e.annotHost : S.view, T))) setTemp(S.view, { reveal: T.reveal, props: T.props }); }))));
  // Advanced
  kids.push(h("hr"), h("div", { class: "cap" }, t("shell.chip.adv")), item(t("shell.chip.vg"), t("shell.chip.vgSub"), { "data-act": "vg" }, () => D.openVG()));
  if (e.range) kids.push(item(t("shell.chip.rangeOne"), t("shell.chip.rangeSub"), { "data-act": "chip-range" }, () => D.all("range")));
  if (e.underlay) kids.push(item(t("ui.v.underlay"), t("shell.chip.underlaySub"), { "data-act": "chip-underlay" }, () => D.all("underlay")));
  if (e.drawAs !== "3d" && e.drawAs !== "drafting") {
    const c = v.crop;
    const crop = (k, on) => attempt(q => VM.setView(q, S.view, { crop: cropWith(q, S.view, k, on) }));
    kids.push(h("div", { class: "mi crop-row" }, h("span", {}, t("ui.v.crop"), h("small", {}, t("shell.chip.cropSub"))),
      h("label", { class: "inline" }, h("input", { type: "checkbox", "data-key": "crop-on", checked: c.on, onchange: (ev) => crop("on", ev.target.checked) }), t("ui.v.cropOnShort")),
      h("label", { class: "inline" }, h("input", { type: "checkbox", "data-key": "crop-visible", checked: c.visible, onchange: (ev) => crop("visible", ev.target.checked) }), t("ui.v.cropVisibleShort"))));
  }
  kids.push(item(t("shell.chip.templates"), t("shell.chip.templatesSub"), { "data-act": "chip-templates" }, () => D.openTemplates()));
  kids.push(item(t("shell.chip.all"), t("shell.chip.allSub"), { "data-act": "chip-all" }, () => D.all("view")));
  root.replaceChildren(...kids);
  void notify;
}
// the crop with one setting changed; turning it on in a plan without a box takes the drawing's extent (§3.5)
export function cropWith(p, id, k, on) {
  const v = VM.view(p, id), c = { ...v.crop, [k]: on };
  if (k === "on" && on && !c.box) c.box = S.extentOf ? S.extentOf(id) : [-500, -500, 1500, 1000];
  if (k === "visible" && on && !c.box) c.box = S.extentOf ? S.extentOf(id) : [-500, -500, 1500, 1000];
  return c;
}
// the frame and label of a temporary state round the 2D pane
export function tempFrame(pane) {
  const T = tempOf(), words = [];
  if (T && (T.hide?.els?.length || T.hide?.cats?.length)) words.push(t("ui.v.state.hide"));
  if (T && (T.isolate?.els?.length || T.isolate?.cats?.length)) words.push(t("ui.v.state.isolate"));
  if (T && T.reveal) words.push(t("ui.v.state.reveal"));
  if (T && T.props && Object.keys(T.props).length) words.push(t("ui.v.state.props"));
  pane.classList.toggle("temp", words.length > 0);
  const lab = pane.querySelector(".temp-label");
  if (lab) lab.textContent = words.join(" · ");
}
