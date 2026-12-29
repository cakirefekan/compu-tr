// The views area (p2a-spec.md §11): open views as tabs above the drawing, and a thin strip under them, in words: the
// active view's scale, detail level, style, crop (on, visible), "Temporary hide/isolate" and "Show hidden". A
// temporary state frames the drawing in the accent colour with a label naming it (tempFrame).
import { h } from "./dom.js";
import * as M from "../model.js";
import * as VM from "../views/model.js";
import { effective } from "../views/effective.js";
import { S, project, attempt, openView, closeView, setTemp, tempOf, notify, openSheet } from "./state.js";
import { sheetStrip, sheetTabName } from "./sheets.js";
import { t } from "../i18n.js";

export const SCALES = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000];
export function renderTabs(root) {
  const p = project(), cur = S.sheet || S.view;
  root.replaceChildren(...S.open.map(id => {
    // (P2b) a sheet's tab: "A101 - name"; while a view on it is active, the view's name after it
    if (/^sh\d+$/.test(id)) {
      const name = sheetTabName(p, id); if (!name) return null;
      const act = id === S.sheet && S.active ? (VM.view(p, S.view) || {}).name : null;
      return h("div", { class: "tab sheet-tab" + (id === cur ? " on" : "") + (act ? " activated" : ""), "data-tab": id },
        h("button", { type: "button", class: "tab-name", onclick: () => openSheet(id) }, name, act ? h("span", { class: "tab-active" }, " · " + t("ui.sh.activeLabel", { view: act })) : null),
        h("button", { type: "button", class: "tab-x", title: t("ui.v.closeTab"), "aria-label": t("ui.v.closeTab"), onclick: () => closeView(id) }, "×"));
    }
    const v = VM.view(p, id); if (!v) return null;
    return h("div", { class: "tab" + (id === cur ? " on" : ""), "data-tab": id },
      h("button", { type: "button", class: "tab-name", onclick: () => openView(id) }, v.name),
      h("button", { type: "button", class: "tab-x", title: t("ui.v.closeTab"), "aria-label": t("ui.v.closeTab"), onclick: () => closeView(id) }, "×"));
  }).filter(Boolean));
}
// the strip of the active view; a field a template controls is greyed and says so
export function renderStrip(root, { openVG, sheets }) {
  const p = project(), v = S.view && VM.view(p, S.view);
  if (S.sheet && !S.active) { sheetStrip(root, sheets); return; }
  if (!v) { root.replaceChildren(); return; }
  const tmp = tempOf(), e = effective(p, S.view, tmp), ctl = e.controlled, dep = e.dependent;
  const locked = (k) => ctl.has(k) || dep;
  const set = (patch) => attempt(q => VM.setView(q, dep ? e.annotHost : S.view, patch));
  const why = (k) => (ctl.has(k) ? t("ui.v.fromTemplate") : dep ? t("ui.v.fromPrimary") : null);
  const kids = [];
  if (e.drawAs !== "3d") {
    const sc = e.scale, opts = SCALES.includes(sc) ? SCALES : [...SCALES, sc].sort((a, b) => a - b);
    kids.push(h("label", { class: "inline", title: why("scale") }, h("span", { class: "quiet" }, t("ui.v.scale")),
      h("select", { "data-key": "view-scale", disabled: locked("scale"), onchange: (ev) => set({ scale: Number(ev.target.value) }) }, opts.map(x => h("option", { value: x, selected: x === sc }, "1:" + x)))));
  }
  kids.push(h("div", { class: "seg", title: why("detail") || t("ui.v.detail") }, VM.DETAILS.map(d => h("button", { type: "button", "data-detail": d, class: e.detail === d ? "on" : "", disabled: locked("detail"), onclick: () => set({ detail: d }) }, t("ui.v.detail." + d)))));
  kids.push(h("label", { class: "inline", title: why("style") }, h("span", { class: "quiet" }, t("ui.v.style")),
    h("select", { "data-key": "view-style", disabled: locked("style"), onchange: (ev) => set({ style: ev.target.value }) }, VM.STYLES.map(x => h("option", { value: x, selected: e.style === x }, t("ui.v.style." + x))))));
  if (e.drawAs !== "3d" && e.drawAs !== "drafting") {
    const c = v.crop;
    const crop = (k, on) => attempt(q => VM.setView(q, S.view, { crop: cropWith(q, S.view, k, on) }));
    kids.push(h("label", { class: "inline" }, h("input", { type: "checkbox", "data-key": "crop-on", checked: c.on, onchange: (ev) => crop("on", ev.target.checked) }), t("ui.v.cropOnShort")),
      h("label", { class: "inline" }, h("input", { type: "checkbox", "data-key": "crop-visible", checked: c.visible, onchange: (ev) => crop("visible", ev.target.checked) }), t("ui.v.cropVisibleShort")));
  }
  // temporary hide/isolate (session only, behaviour-map §17)
  const sel = S.sel.filter(id => M.element(p, id)), cats = [...new Set(sel.map(id => M.element(p, id).category))];
  const T = tmp || {}, temp = (x) => setTemp(S.view, { ...T, ...x });
  const menu = h("details", { class: "menu", "data-menu": "temp" }, h("summary", { class: "btn small" + (tmp ? " on" : "") }, t("ui.v.temp")),
    h("div", { class: "menu-list" },
      h("button", { type: "button", "data-temp": "hide-el", disabled: !sel.length, onclick: () => temp({ hide: { cats: T.hide?.cats || [], els: [...new Set([...(T.hide?.els || []), ...sel])] } }) }, t("ui.v.temp.hideEl")),
      h("button", { type: "button", "data-temp": "hide-cat", disabled: !sel.length, onclick: () => temp({ hide: { els: T.hide?.els || [], cats: [...new Set([...(T.hide?.cats || []), ...cats])] } }) }, t("ui.v.temp.hideCat")),
      h("button", { type: "button", "data-temp": "iso-el", disabled: !sel.length, onclick: () => temp({ isolate: { cats: [], els: sel } }) }, t("ui.v.temp.isoEl")),
      h("button", { type: "button", "data-temp": "iso-cat", disabled: !sel.length, onclick: () => temp({ isolate: { els: [], cats } }) }, t("ui.v.temp.isoCat")),
      h("button", { type: "button", "data-temp": "reset", disabled: !(T.hide || T.isolate), onclick: () => setTemp(S.view, { reveal: T.reveal, props: T.props }) }, t("ui.v.temp.reset")),
      h("button", { type: "button", "data-temp": "apply", disabled: !(T.hide || T.isolate), onclick: () => { if (attempt(q => VM.applyTemp(q, e.dependent ? e.annotHost : S.view, T))) setTemp(S.view, { reveal: T.reveal, props: T.props }); } }, t("ui.v.temp.apply"))));
  kids.push(menu);
  kids.push(h("button", { type: "button", class: "btn small" + (T.reveal ? " on" : ""), "data-act": "reveal", "aria-pressed": String(!!T.reveal), onclick: () => temp({ reveal: !T.reveal }) }, t("ui.v.reveal")));
  if (T.reveal && sel.length) kids.push(h("button", { type: "button", class: "btn small", "data-act": "unhide", onclick: () => attempt(q => VM.unhide(q, e.dependent ? e.annotHost : S.view, { els: sel })) }, t("ui.v.unhideEl")));
  kids.push(h("button", { type: "button", class: "btn small ghost", "data-act": "vg", onclick: () => openVG() }, t("ui.v.vgShort")));
  root.replaceChildren(...kids);
  if (S.active) sheetStrip(root, sheets);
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
