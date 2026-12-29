// The annotation tools of every 2D view (p2a-spec.md §11, B): text (a note by one click or a box by two corners,
// with no, one or two leader segments), leader (added to the selected note), tag (by category: click an element),
// tag all (a dialog), room tag (click in a room), dimension (aligned, linear, angular, radial, diameter: click the
// references, Tab steps through the ones under the cursor, then click where the dimension line goes), witness lines
// (add, remove, move on the selected dimension), detail line (line, circle, arc), filled region, masking region
// (rectangle or polygon), detail component, insulation, model text (plans). tools.js owns the pointer and the keys and
// hands these tools their clicks; their options sit in the tool strip (options()).
//   ANNOT_TOOLS, ANNOT_GROUP, createAnnot(pane, {reset}) -> {owns, activate, click, finish, cancel, busy, tab,
//     preview(tool, mode, hover) -> nodes, options(p) -> nodes, handles(el) -> handles | null, hint(tool, mode)}
import * as M from "./model.js";
import * as G from "./geom/util.js";
import * as A from "./annot/model.js";
import "./annot/draw.js";
import { h, s } from "./ui/dom.js";
import { ring, line } from "./views/pane.js";
import { S, project, attempt, notify, emit } from "./ui/state.js";
import { effective } from "./views/effective.js";
import { refsAt, describe as describeRef } from "./views/refs.js";
import { layout, corners, readable } from "./annot/text.js";
import { t, lang } from "./i18n.js";
import { parseLength, show } from "../core/units.js";
import * as RV from "./sheets/revisions.js";

export const ANNOT_TOOLS = {
  text: { cat: "text", modes: ["note", "box"], sys: "sys.text" }, leader: { modes: ["one", "two"] },
  tag: {}, tagall: { command: true }, roomtag: {},
  dim: { cat: "dimension", modes: ["aligned", "linear", "angular", "radial", "diameter"], sys: "sys.dimension" },
  witness: { modes: ["add", "remove", "move"] },
  dline: { cat: "detailline", modes: ["line", "circle", "arc"], sys: "sys.detailline" },
  region: { cat: "region", modes: ["rect", "poly"], sys: "sys.region" }, masking: { modes: ["rect", "poly"], sys: "sys.masking" },
  detailcomp: { cat: "detail", lib: "detail.break" }, insulation: { sys: "sys.insulation" }, modeltext: { cat: "modeltext", sys: "sys.modeltext" },
  // P2b: revision clouds (rectangle or polygon; Space flips the arcs of the cloud being drawn), in 2D views and on sheets
  revcloud: { modes: ["rect", "poly"], sys: "sys.revcloud" },
};
export const ANNOT_GROUP = ["text", "leader", "tag", "tagall", "roomtag", "dim", "witness", "dline", "region", "masking", "detailcomp", "insulation", "modeltext", "revcloud"];
const opts = () => (S.annot = S.annot || { text: "", leader: "none", orientation: "horizontal", tagLeader: false, leaderEnd: "attached", rotation: 0, insWidth: 10, bulge: 3, mtext: "" });
const pt2 = (q) => [Math.round(q[0] * 1e4) / 1e4, Math.round(q[1] * 1e4) / 1e4];

export function createAnnot(pane, hooks = {}) {
  let pts = [], refs = [], cand = [], ci = 0, wi = null;
  const owns = (tool) => !!ANNOT_TOOLS[tool];
  const cancel = () => { pts = []; refs = []; cand = []; ci = 0; wi = null; };
  const view = () => S.view;
  const eff = () => (S.view ? effective(project(), S.view) : null);
  const mmToCm = (x) => x * ((eff() && eff().scale) || 100) / 10;
  const typeOf = (cat) => (hooks.typeToPlace ? hooks.typeToPlace(project(), cat) : undefined);
  const selected = (cat) => { const e = S.sel.length === 1 ? M.element(project(), S.sel[0]) : null; return e && e.category === cat ? e : null; };
  function activate(tool) {
    cancel();
    const T = ANNOT_TOOLS[tool]; if (!T) return;
    if (T.sys && !project().families.some(f => f.libraryId === T.sys)) attempt(q => M.ensureFamily(q, T.sys)[0]);
    if (tool === "revcloud" && !project().families.some(f => f.libraryId === "tag.revcloud")) attempt(q => M.ensureFamily(q, "tag.revcloud")[0]);
    if (tool === "tagall") { hooks.openTagAll && hooks.openTagAll(); return; }
    if (tool === "leader" && !selected("text")) notify(t("ui.a.needText"));
    if (tool === "witness" && !selected("dimension")) notify(t("ui.a.needDim"));
  }
  const busy = () => pts.length > 0 || refs.length > 0 || wi !== null;
  function candidates(raw) { const e = eff(); if (!e) return []; return refsAt(project(), S.ev, S.view, raw, pane.px(8)).filter(r => { const x = M.element(project(), r.el); return x && x.category !== "dimension"; }); }
  // the text placed from the strip's words, with its leaders (clicked first: the arrow end, then the elbow)
  function placeText(at, width = 0) {
    const o = opts(), text = o.text || t("ui.a.textDefault"), type = typeOf("text");
    const lead = pts.length ? pts.slice() : null;
    pts = [];
    attempt(q => {
      let id; [q, id] = A.addText(q, { view: view(), type, at, text, width });
      if (lead) { const side = lead[0][0] < at[0] ? "left" : "right"; q = A.addLeader(q, id, { kind: lead.length === 2 ? "two" : "one", side, attach: "middle", pts: lead.length === 2 ? [lead[1], lead[0]] : [lead[0]] }); }
      return [q, id];
    }, (out) => ({ select: [out[1]] }));
  }
  function click(tool, mode, q, e = {}) {
    const p = project(), ev = S.ev, raw = e.raw || q, o = opts();
    switch (tool) {
      case "text": {
        const need = o.leader === "one" ? 1 : o.leader === "two" ? 2 : 0;
        if (pts.length < need) { pts.push(q); return; }
        if (mode === "box") {
          if (!pts.box) { pts.box = q; return; }
          const a = pts.box, w = Math.abs(q[0] - a[0]) * 10 / eff().scale, top = [Math.min(a[0], q[0]), Math.max(a[1], q[1])];
          delete pts.box; placeText(top, Math.round(w * 10) / 10); return;
        }
        placeText(q); return;
      }
      case "leader": {
        const el = selected("text"); if (!el) { notify(t("ui.a.needText"), "error"); return; }
        if (mode === "two" && !pts.length) { pts.push(q); return; }
        const list = mode === "two" ? [pts[0], q] : [q]; pts = [];
        const side = list.at(-1)[0] < el.geom.at[0] ? "left" : "right";
        attempt(r => A.addLeader(r, el.id, { kind: mode, side, attach: "middle", pts: list }), { select: [el.id] });
        return;
      }
      case "tag": {
        const id = e.id, el = id && M.element(p, id);
        if (!el || !A.TAGGABLE.includes(el.category)) { notify(t("ui.a.needTaggable"), "error"); return; }
        // (P2b: a revision tag on a sheet, for a cloud drawn on it)
        if (S.sheet && !S.active) { attempt(r => RV.addSheetTag(r, { sheet: S.sheet, host: el.id, at: [q[0] + 4, q[1] + 4] }), (out) => ({ select: [out[1]] })); return; }
        const values = { orientation: o.orientation, leader: !!o.tagLeader, leaderEnd: o.leaderEnd };
        let at;
        try { at = A.labelPoint(p, ev, view(), el.id); } catch { at = q; }
        if (o.tagLeader) at = [at[0], at[1] + mmToCm(12)];
        attempt(r => A.addTag(r, ev, { view: view(), host: el.id, at, values, ...(o.tagLeader && o.leaderEnd === "free" ? { end: q } : {}) }), (out) => ({ select: [out[1]] }));
        return;
      }
      case "roomtag": attempt(r => A.tagRoom(r, ev, { view: view(), point: q }), (out) => ({ select: [out[1]] })); return;
      case "dim": {
        const need = mode === "radial" || mode === "diameter" ? 1 : 2, max = mode === "angular" ? 2 : need === 1 ? 1 : 99;
        const c = candidates(raw), pick = c.length ? c[ci % c.length] : null;
        if (pick && refs.length < max && !refs.some(r => A.sameRef(r, pick))) { refs.push(pick); cand = []; ci = 0; notify(t("ui.a.refPicked", { what: describeRef(p, pick, lang()), n: refs.length })); return; }
        if (refs.length < need) { notify(t("ui.hint.needRef"), "error"); return; }
        return placeDim(mode, raw);
      }
      case "witness": {
        const d = selected("dimension"); if (!d) { notify(t("ui.a.needDim"), "error"); return; }
        if (mode === "remove" || (mode === "move" && wi === null)) {
          const i = nearestWitness(d, raw); if (i === null) { notify(t("ui.a.needWitness"), "error"); return; }
          if (mode === "remove") { attempt(r => A.removeWitness(r, d.id, i), { select: [d.id] }); return; }
          wi = i; return;
        }
        const c = candidates(raw), pick = c.length ? c[ci % c.length] : null; ci = 0;
        if (!pick) { notify(t("ui.hint.needRef"), "error"); return; }
        if (mode === "add") attempt(r => A.addWitness(r, ev, d.id, pick), { select: [d.id] });
        else { const i = wi; wi = null; attempt(r => A.moveWitness(r, ev, d.id, i, pick), { select: [d.id] }); }
        return;
      }
      case "dline": {
        const type = typeOf("detailline");
        if (mode === "line") {
          if (!pts.length) { pts = [q]; return; }
          const a = pts.at(-1); if (G.dist(a, q) < 0.1) return;
          if (attempt(r => A.addDetailLine(r, { view: view(), type, a, b: q }), (out) => ({ select: [out[1]] }))) pts = [q];
          return;
        }
        if (mode === "circle") { if (!pts.length) { pts = [q]; return; } const c = pts[0]; pts = []; attempt(r => A.addDetailLine(r, { view: view(), type, c, r: G.dist(c, q), a0: 0, a1: 360 }), (out) => ({ select: [out[1]] })); return; }
        if (pts.length < 2) { pts.push(q); return; }
        { const [c, a] = pts; pts = []; const a0 = Math.atan2(a[1] - c[1], a[0] - c[0]) * 180 / Math.PI; let a1 = Math.atan2(q[1] - c[1], q[0] - c[0]) * 180 / Math.PI; if (a1 <= a0) a1 += 360;
          attempt(r => A.addDetailLine(r, { view: view(), type, c, r: G.dist(c, a), a0, a1 }), (out) => ({ select: [out[1]] })); }
        return;
      }
      case "revcloud": case "region": case "masking": {
        if (mode === "rect") { if (!pts.length) { pts = [q]; return; } const a = pts[0]; pts = []; return placeRegion(tool, [[a[0], a[1]], [q[0], a[1]], [q[0], q[1]], [a[0], q[1]]]); }
        if (pts.length >= 3 && G.dist(q, pts[0]) < pane.px(10)) return placeRegion(tool, pts.slice());
        pts.push(q); return;
      }
      case "detailcomp": {
        const type = typeOf("detail"); if (!type) { notify(t("ui.a.needDetailFamily"), "error"); return; }
        const fam = M.familyOf(p, M.type(p, type));
        if (fam.template === "detail.line") { if (!pts.length) { pts = [q]; return; } const a = pts[0]; pts = []; attempt(r => A.addDetail(r, { view: view(), type, a, b: q }), (out) => ({ select: [out[1]] })); return; }
        attempt(r => A.addDetail(r, { view: view(), type, at: q, rotation: o.rotation || 0 }), (out) => ({ select: [out[1]] }));
        return;
      }
      case "insulation": {
        if (!pts.length) { pts = [q]; return; }
        const a = pts[0]; pts = [];
        attempt(r => A.addInsulation(r, { view: view(), a, b: q, width: o.insWidth, bulge: o.bulge }), (out) => ({ select: [out[1]] }));
        return;
      }
      case "modeltext": attempt(r => A.addModelText(r, { type: typeOf("modeltext"), level: S.level, at: q, text: o.mtext || t("ui.a.textDefault") }), (out) => ({ select: [out[1]] })); return;
    }
  }
  function placeRegion(tool, loop) {
    pts = [];
    if (tool === "revcloud") {
      const where = S.sheet && !S.active ? { sheet: S.sheet } : { view: view() };
      attempt(r => RV.addCloud(r, { ...where, loops: [loop], flip: !!S.cloudFlip }), (out) => ({ select: [out[1]] }));
      S.cloudFlip = false; return;
    }
    const type = tool === "region" ? typeOf("region") : undefined;
    attempt(r => A.addRegion(r, { view: view(), type, loops: [loop], masking: tool === "masking" }), (out) => ({ select: [out[1]] }));
  }
  function placeDim(mode, at) {
    const list = refs.slice(); refs = []; cand = []; ci = 0;
    attempt(r => A.addDimension(r, S.ev, { view: view(), kind: mode, refs: list, at: pt2(at), type: typeOf("dimension") }), (out) => ({ select: [out[1]] }));
  }
  function nearestWitness(d, q) {
    const R = A.measureDim(project(), S.ev, d); if (!R.ok || !R.feet) return null;
    let best = null; R.feet.forEach((f, i) => { const x = G.segDist(q, R.from[i], f); if (x < pane.px(10) && (!best || x < best.d)) best = { i, d: x }; });
    return best ? best.i : null;
  }
  function finish(tool, mode) {
    if (tool === "dim" && refs.length >= 2 && hooks.last && hooks.last()) return placeDim(mode, hooks.last());
    if ((tool === "region" || tool === "masking" || tool === "revcloud") && mode === "poly" && pts.length >= 3) return placeRegion(tool, pts.slice());
    cancel();
  }
  function tab(raw) {
    if (!raw) return false;
    const c = candidates(raw); if (c.length < 2) return false;
    ci = (ci + 1) % c.length; cand = c; return true;
  }
  // what the tool would do, drawn over the view (nodes in the pane's flipped space)
  function preview(tool, mode, hover) {
    const out = [], q = hover && hover.q, raw = hover && (hover.raw || hover.q);
    const dot = (x, c = "sketch-pt") => out.push(s("circle", { cx: x[0], cy: -x[1], r: pane.px(4), class: c }));
    if ((tool === "dim" || tool === "witness") && raw) {
      const c = candidates(raw); if (c.length) { const pick = c[ci % c.length], geo = A.resolveRef(project(), S.ev, S.view, pick); if (geo) out.push(geoNode(geo, "picked-line hover")); }
      for (const r of refs) { const geo = A.resolveRef(project(), S.ev, S.view, r); if (geo) out.push(geoNode(geo, "picked-line")); }
    }
    if (!q) return out;
    if (["dline", "insulation", "detailcomp"].includes(tool) && pts.length) {
      if (tool === "dline" && mode === "circle") out.push(s("circle", { cx: pts[0][0], cy: -pts[0][1], r: G.dist(pts[0], q), class: "sketch", fill: "none" }));
      else out.push(s("path", { d: line([pts.at(-1), q]), class: "sketch" }));
      pts.forEach(x => dot(x));
    }
    if ((tool === "region" || tool === "masking" || tool === "revcloud") && pts.length) {
      out.push(s("path", { d: mode === "rect" ? ring([[pts[0][0], pts[0][1]], [q[0], pts[0][1]], [q[0], q[1]], [pts[0][0], q[1]]]) : line([...pts, q, pts[0]]), class: "sketch" }));
      pts.forEach(x => dot(x));
    }
    if (tool === "text" || tool === "leader") { if (pts.length) out.push(s("path", { d: line([...pts, q]), class: "sketch" })); if (pts.box) out.push(s("path", { d: ring([[pts.box[0], pts.box[1]], [q[0], pts.box[1]], [q[0], q[1]], [pts.box[0], q[1]]]), class: "sketch" })); }
    return out;
  }
  const geoNode = (geo, cls) => (geo.line ? s("path", { d: line(geo.line), class: cls }) : geo.point ? s("circle", { cx: geo.point[0], cy: -geo.point[1], r: pane.px(5), class: cls, fill: "none" }) : s("circle", { cx: geo.arc.c[0], cy: -geo.arc.c[1], r: geo.arc.r, class: cls, fill: "none" }));
  const step = () => (busy() || (pts.box ? 1 : 0) ? "next" : "first");
  // ---- the options in the strip
  function options(p, tool) {
    const o = opts(), U = p.units.length, out = [];
    const seg = (k, list, word) => h("div", { class: "seg", title: word ? t(word) : null }, list.map(m => h("button", { type: "button", class: o[k] === m ? "on" : "", "data-annot-opt": k + "-" + m, onclick: () => { o[k] = m; emit("tool"); } }, t("ui.a.opt." + k + "." + m))));
    const txt = (k, word) => h("label", { class: "inline" }, h("span", { class: "quiet" }, t(word)), h("textarea", { rows: 1, class: "annot-text", "data-key": "annot-" + k, value: o[k], oninput: (e) => { o[k] = e.target.value; } }));
    const num = (k, word, len) => h("label", { class: "inline" }, h("span", { class: "quiet" }, t(word)), h("input", { type: "text", class: "short", "data-key": "annot-" + k, value: len ? show(o[k], U, lang()) : String(o[k]).replace(".", lang() === "tr" ? "," : "."),
      onchange: (e) => { const x = len ? parseLength(e.target.value, U) : Number(e.target.value.replace(",", ".")); if (Number.isFinite(x) && x > 0) o[k] = x; else notify(t("ui.badValue", { what: t(word) }), "error"); } }), len ? h("span", { class: "unit" }, U) : null);
    const box = (k, word) => h("label", { class: "inline" }, h("input", { type: "checkbox", "data-key": "annot-" + k, checked: !!o[k], onchange: (e) => { o[k] = e.target.checked; emit("tool"); } }), h("span", {}, t(word)));
    switch (tool) {
      case "text": out.push(txt("text", "ui.a.text"), seg("leader", ["none", "one", "two"], "ui.a.leader")); break;
      case "tag": out.push(seg("orientation", ["horizontal", "vertical"]), box("tagLeader", "ui.a.tagLeader")); if (o.tagLeader) out.push(seg("leaderEnd", ["attached", "free"])); break;
      case "detailcomp": out.push(num("rotation", "param.rotation")); break;
      case "insulation": out.push(num("insWidth", "param.width", true), num("bulge", "ui.a.bulge")); break;
      case "modeltext": out.push(txt("mtext", "ui.a.text")); break;
      case "dim": if (refs.length) out.push(h("span", { class: "quiet", "data-dim-refs": refs.length }, t("ui.a.refsSoFar", { n: refs.length }))); break;
    }
    return out;
  }
  // ---- the selected annotation's handles (select tool): [{q, ref?, shape(q)}] for model.js reshape
  function handles(el) {
    const g = el.geom || {}, c = el.category, p = project();
    if (c === "text") {
      const v = S.ev.values(el.id) || {}, L = layout(v.text, { size: v.size || 2.5, width: g.width || 0, widthFactor: v.widthFactor || 1, bold: !!v.bold });
      const rot = readable(v.rotation || 0, v.keepReadable !== false), box = corners(g.at, L, { hAlign: v.hAlign, vAlign: v.vAlign, rotation: rot }, mmToCm);
      const r = rot * Math.PI / 180, ux = [Math.cos(r), Math.sin(r)], uy = G.left(ux), right = G.lerp(box[1], box[2], 0.5), left = G.lerp(box[0], box[3], 0.5), top = G.lerp(box[2], box[3], 0.5);
      const k = 10 / eff().scale;
      return [
        { q: g.at, shape: (q) => ({ at: q }) },
        { q: right, mid: true, shape: (q) => ({ width: Math.max(1, Math.round(G.dot(G.sub(q, left), ux) * k * 10) / 10) }) },
        { q: G.add(top, G.mul(uy, mmToCm(4))), mid: true, shape: (q) => ({ rotation: Math.round((Math.atan2(q[1] - g.at[1], q[0] - g.at[0]) * 180 / Math.PI - 90) / 5) * 5 }) },
      ];
    }
    // (a tag's handle at its box's lower left corner, so that the tag itself can still be clicked and double clicked)
    if (c === "tag") {
      const v = S.ev.values(el.id) || {}, L = layout(A.tagText(p, S.ev, el.id, lang()), { size: v.size || 2.5 }), vert = v.orientation === "vertical";
      const off = vert ? [mmToCm(L.h) / 2 + mmToCm(1), -mmToCm(L.w) / 2 - mmToCm(1)] : [-mmToCm(L.w) / 2 - mmToCm(1), -mmToCm(L.h) / 2 - mmToCm(1)];
      return [{ q: G.add(g.at, off), shape: (q) => ({ at: G.sub(q, off) }) }];
    }
    if (c === "dimension") {
      // the dimension line's place; (O-T, behaviour-map §34) a control in the middle of each witness line: a click
      // steps a wall reference centre → interior face → exterior face, a drag takes it to the reference it is dropped
      // on; a handle under each segment's text drags the text away (Reset puts it back, properties)
      const out = [{ q: g.at, shape: (q) => ({ at: q }) }], r = A.measureDim(p, S.ev, el);
      if (!r.ok) return out;
      if (r.kind === "aligned" || r.kind === "linear") {
        r.feet.forEach((f, i) => out.push({ q: G.lerp(r.from[i], f, 0.5), mid: true, witness: i,
          click: () => attempt(q => A.cycleWitness(q, S.ev, el.id, i), { select: [el.id] }),
          drop: (q) => { const c = candidates(q); if (!c.length) { notify(t("ui.hint.needRef"), "error"); return; } attempt(x => A.moveWitness(x, S.ev, el.id, i, c[0]), { select: [el.id] }); } }));
      }
      if (r.kind !== "angular") {
        const n = r.kind === "aligned" || r.kind === "linear" ? r.feet.length - 1 : 1, offs = g.textOff || [];
        for (let i = 0; i < n; i++) {
          const base = A.dimTextPlace(r, i, mmToCm), cur = offs[i] ? G.add(base, offs[i]) : base, below = [0, -mmToCm(1.2)];
          out.push({ q: G.add(cur, below), text: i, shape: (q) => ({ textOff: { i, off: G.sub(G.sub(q, below), base) } }) });
        }
      }
      return out;
    }
    if (c === "modeltext") return [{ q: g.at, shape: (q) => ({ at: q }) }];
    if (c === "detailline" && g.c) return [{ q: g.c, shape: (q) => ({ c: q }) }, { q: [g.c[0] + g.r, g.c[1]], mid: true, shape: (q) => ({ r: Math.max(0.5, G.dist(q, g.c)) }) }];
    if (["detailline", "insulation", "detail"].includes(c) && g.a) return [{ q: g.a, ref: g.b, shape: (q) => ({ a: q }) }, { q: g.b, ref: g.a, shape: (q) => ({ b: q }) }];
    if (c === "detail" && g.at) return [{ q: g.at, shape: (q) => ({ at: q }) }];
    if (c === "region") { const L = g.loops[0]; return L.map((q, i) => ({ q, ref: L[(i + L.length - 1) % L.length], shape: (nq) => ({ loop: L.map((x, j) => (j === i ? nq : x)) }) })); }
    void p;
    return null;
  }
  const hint = (tool, mode) => t(`hint.${tool}${mode ? "." + mode : ""}.${step()}`);
  return { owns, activate, click, finish, cancel, busy, tab, preview, options, handles, hint, state: () => ({ pts: pts.length, refs: refs.length, wi }) };
}
