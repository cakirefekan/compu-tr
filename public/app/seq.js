// Sequence diagram from a method, read from the code (no run): the calls it makes in the order
// they run, into the project's methods (followed down to a depth, not into recursion) and the
// library; loops, branches and try as loop / alt / opt / try frames; returns as dashed arrows;
// new as «create». Java: one lifeline per class (":Ogrenci"); C: one per function.
import * as Flow from "./flow.js";
import { callSites } from "./calls.js";

// ---------- model ----------
// {parts: [{id, label, kind: "project"|"lib", path, line}], items, start, truncated}
// items: {t: "msg", from, to, label, kind: "call"|"create", path, line, children?, ret?, note?} |
//        {t: "frag", kind: "loop"|"alt"|"opt"|"try", parts: [{guard, items}]}
export function sequence(A, startKey, { depth: maxDepth = 3, library = "one", labels = {}, max = 400 } = {}) {
  const { files, lang } = A;
  const start = A.methods.find(m => m.key === startKey);
  if (!start) return null;
  const names = new Set(A.methods.map(m => m.name));
  const parts = new Map();
  const part = (id, label, kind, extra = {}) => { if (!parts.has(id)) parts.set(id, { id, label, kind, ...extra }); return id; };
  const owner = (m) => (lang === "c" ? part(`fn:${m.name}`, `${m.name}()`, "project", { path: m.path, line: m.line }) : part(`cls:${m.cls}`, `:${m.cls}`, "project", { path: m.path, line: m.line }));
  const libPart = (r) => {
    if (library === "one") return part("lib", labels.library || (lang === "c" ? "C library" : "Java library"), "lib");
    return lang === "c" ? part(`lib:${r.name}`, `${r.name}()`, "lib") : part(`lib:${r.cls}`, `:${r.cls}`, "lib");
  };
  const lineAt = (path, i) => { const c = files[path]; let n = 1; for (let k = 0; k < i; k++) if (c.charCodeAt(k) === 10) n++; return n; };
  const short = (t, n) => { t = t.replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
  let count = 0, truncated = false;

  const calls = (m, me, stack, depth, at) => {
    if (!at) return [];
    const out = [];
    const code = files[m.path];
    for (const site of callSites(A.maskOf(m.path), at[0], at[1])) {
      if (count >= max) { truncated = true; break; }
      const r = A.resolve(m.path, site, m);
      if (!r) continue;
      const args = short(code.slice(site.open + 1, site.close), 26);
      const label = `${site.name}(${args})`;
      const line = lineAt(m.path, site.pos);
      if (r.kind === "lib") {
        if (library === "hide") continue;
        out.push({ t: "msg", from: me, to: libPart(r), label: site.isNew ? `«create» ${label}` : label, kind: site.isNew ? "create" : "call", path: m.path, line });
        count++;
        continue;
      }
      if (r.kind === "abstract") {
        // the declared type's method (which one runs depends on the object)
        out.push({ t: "msg", from: me, to: part(`cls:${r.cls}`, `:${r.cls}`, "project", { path: r.path, line: r.line }), label, kind: "call", path: m.path, line });
        count++;
        continue;
      }
      if (r.kind === "type") {
        out.push({ t: "msg", from: me, to: part(`cls:${r.name}`, `:${r.name}`, "project", { path: r.path, line: r.line }), label: `«create» ${label}`, kind: "create", path: m.path, line });
        count++;
        continue;
      }
      const T = r.m, to = owner(T);
      const msg = { t: "msg", from: me, to, label: site.isNew ? `«create» ${label}` : label, kind: site.isNew ? "create" : "call", path: m.path, line, target: T.key };
      count++;
      if (stack.includes(T.key)) msg.note = "↻";
      else if (depth >= maxDepth) msg.note = "…";
      else {
        msg.children = body(T, to, [...stack, T.key], depth + 1);
        msg.ret = T.kind !== "ctor" && T.ret && T.ret !== "void" ? T.ret.replace(/^.*\s/, "") : "";
      }
      out.push(msg);
    }
    return out;
  };
  const has = (items) => items.some(it => it.t === "msg" || it.parts?.some(p => has(p.items)));
  const frag = (kind, ps) => (ps.some(p => has(p.items)) ? [{ t: "frag", kind, parts: ps }] : []);
  const flat = (s) => (s ? (s.type === "block" ? s.body.flatMap(flat) : [s]) : []);
  function walk(list, m, me, stack, depth) {
    const out = [];
    for (const s of list.flatMap(flat)) {
      const C = (at) => calls(m, me, stack, depth, at);
      const W = (x) => walk(Array.isArray(x) ? x : x ? [x] : [], m, me, stack, depth);
      switch (s.type) {
        case "if": {
          out.push(...C(s.condAt));
          const ps = [{ guard: s.cond, items: W(s.then) }];
          let e = s.else;
          while (e && e.type === "if") { ps.push({ guard: e.cond, items: [...C(e.condAt), ...W(e.then)] }); e = e.else; }
          if (e) ps.push({ guard: labels.else || "else", items: W(e) });
          out.push(...frag(ps.length > 1 ? "alt" : "opt", ps));
          break;
        }
        case "while": case "foreach":
          out.push(...frag("loop", [{ guard: s.cond, items: [...C(s.condAt), ...W(s.body)] }]));
          break;
        case "for":
          out.push(...C(s.initAt));
          out.push(...frag("loop", [{ guard: s.cond, items: [...C(s.condAt), ...W(s.body), ...C(s.updAt)] }]));
          break;
        case "do":
          out.push(...frag("loop", [{ guard: s.cond, items: [...W(s.body), ...C(s.condAt)] }]));
          break;
        case "switch":
          out.push(...C(s.condAt));
          out.push(...frag("alt", s.cases.map(c => ({ guard: c.label, items: W(c.body) }))));
          break;
        case "try":
          out.push(...frag("try", [{ guard: "", items: W(s.body) }, ...s.catches.map(c => ({ guard: `catch (${c.label})`, items: W(c.body) }))]));
          if (s.fin) out.push(...frag("opt", [{ guard: "finally", items: W(s.fin) }]));
          break;
        case "break": case "continue": break;
        default: out.push(...C([s.start, s.end]));
      }
    }
    return out;
  }
  function body(m, me, stack, depth) {
    let tree = [];
    try { tree = Flow.parse(files[m.path], lang, m, names); } catch { tree = []; }
    return walk(tree, m, me, stack, depth);
  }
  const me = owner(start);
  const items = body(start, me, [start.key], 1);
  return { parts: [...parts.values()], items, start: me, startLabel: `${start.name}()`, truncated };
}

// ---------- layout and SVG ----------
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export function svg(S, { colors, font, charW = 7.2 }) {
  const ps = S.parts, idx = new Map(ps.map((p, i) => [p.id, i]));
  const headH = 32, M = 24, actW = 10;
  const bw = ps.map(p => Math.max(90, p.label.length * (charW + 0.4) + 24));
  // the space between neighbouring lifelines: enough for the labels of the messages between them
  const gap = ps.map(() => 40);
  const need = (items) => {
    for (const it of items) {
      if (it.t === "frag") { it.parts.forEach(p => need(p.items)); continue; }
      const a = idx.get(it.from), b = idx.get(it.to), w = it.label.length * charW * 0.92 + 30;
      if (a === b) gap[a] = Math.max(gap[a], w + 10);
      else { const lo = Math.min(a, b), hi = Math.max(a, b); const per = w / (hi - lo); for (let k = lo; k < hi; k++) gap[k] = Math.max(gap[k], per - (bw[k] + bw[k + 1]) / 2 + 20); }
      if (it.ret) { const lo = Math.min(a, b); gap[lo] = Math.max(gap[lo], it.ret.length * charW - (bw[lo] + (bw[lo + 1] || 0)) / 2 + 30); }
      if (it.children) need(it.children);
    }
  };
  need(S.items);
  const xs = [];
  let x = M + 70;   // room for the first message coming in from the left
  ps.forEach((p, i) => { xs.push(x + bw[i] / 2); x += bw[i] + gap[i]; });
  const out = [], body = [], heads = [];
  const level = new Map(ps.map(p => [p.id, 0]));
  const lx = (id) => xs[idx.get(id)];
  let y = M + headH + 26;
  const acts = [];
  const arrow = (x1, x2, yy, { dashed, open, label, line, path, note, create }) => {
    body.push(`<g class="msg"${line ? ` data-line="${line}" data-path="${esc(path)}"` : ""}><path class="m${dashed ? " ret" : ""}" d="M${x1.toFixed(1)},${yy} L${x2.toFixed(1)},${yy}" marker-end="url(#${open ? "sopen" : "sfill"})"/>`);
    if (label) body.push(`<text class="ml${create ? " create" : ""}" x="${((x1 + x2) / 2).toFixed(1)}" y="${yy - 5}" text-anchor="middle">${esc(label)}${note ? ` <tspan class="note">${esc(note)}</tspan>` : ""}</text>`);
    body.push("</g>");
  };
  // the start: a message from the left edge
  const s0 = lx(S.start);
  body.push(`<circle class="found" cx="${M + 10}" cy="${y}" r="4"/>`);
  arrow(M + 10, s0 - actW / 2, y, { label: S.startLabel });
  const startY = y;
  level.set(S.start, 1);
  const frames = [];
  function place(items, nest) {
    for (const it of items) {
      if (it.t === "frag") {
        const top = y + 6;
        y += 28;
        const cols = new Set();
        const collect = (list) => list.forEach(i => (i.t === "frag" ? i.parts.forEach(p => collect(p.items)) : (cols.add(idx.get(i.from)), cols.add(idx.get(i.to)), i.children && collect(i.children))));
        it.parts.forEach(p => collect(p.items));
        const lo = Math.min(...cols), hi = Math.max(...cols);
        const seps = [];
        it.parts.forEach((p, k) => {
          if (k) { y += 10; seps.push({ y, guard: p.guard }); y += 16; }
          else if (p.guard) seps.push({ y: null, guard: p.guard });
          place(p.items, nest + 1);
        });
        y += 14;
        frames.push({ kind: it.kind, top, bottom: y, x1: xs[lo] - bw[lo] / 2 + 4 - nest * 6 + 6, x2: xs[hi] + Math.max(bw[hi] / 2 - 4, 30) + nest * 6 - 6, seps, guard0: it.parts[0].guard });
        y += 8;
        continue;
      }
      y += 30;
      const fl = level.get(it.from), fx = lx(it.from) + (fl ? actW / 2 + (fl - 1) * 4 : 0);
      if (it.from === it.to) {
        // a message to oneself: out to the right and back, one bar deeper
        const lvl = level.get(it.to);
        body.push(`<g class="msg" data-line="${it.line}" data-path="${esc(it.path)}"><path class="m" d="M${fx},${y - 8} h28 v14 h${-28 + 4}" marker-end="url(#sfill)"/><text class="ml" x="${fx + 32}" y="${y - 11}">${esc(it.label)}${it.note ? ` <tspan class="note">${esc(it.note)}</tspan>` : ""}</text></g>`);
        if (it.children) {
          level.set(it.to, lvl + 1);
          const ay = y + 6;
          place(it.children, nest);
          y += 22;
          acts.push({ x: lx(it.to) + lvl * 4 - actW / 2 + 4, y1: ay, y2: y, id: it.to });
          level.set(it.to, lvl);
        }
        y += 6;
        continue;
      }
      const toLvl = level.get(it.to);
      const goingRight = lx(it.to) > lx(it.from);
      const tx = lx(it.to) + (goingRight ? -actW / 2 : actW / 2) + (toLvl && !goingRight ? (toLvl - 1) * 4 : 0);
      const sx = goingRight ? fx : lx(it.from) - (fl ? actW / 2 : 0);
      arrow(sx, tx, y, { label: it.label, line: it.line, path: it.path, note: it.note, open: it.kind === "create", create: it.kind === "create" });
      if (it.children) {
        const ay = y;
        level.set(it.to, toLvl + 1);
        place(it.children, nest);
        y += 26;
        arrow(tx, sx, y, { dashed: true, open: true, label: it.ret || "", line: it.line, path: it.path });
        acts.push({ x: lx(it.to) - actW / 2 + toLvl * 4, y1: ay, y2: y, id: it.to });
        level.set(it.to, toLvl);
      }
    }
  }
  place(S.items, 0);
  y += 28;
  acts.push({ x: s0 - actW / 2, y1: startY, y2: y - 14, id: S.start });
  if (S.truncated) { body.push(`<text class="note" x="${M}" y="${y + 4}">… (${esc(S.truncatedLabel || "")})</text>`); y += 18; }
  const W = Math.max(x - gap[gap.length - 1] + M, ...frames.map(f => f.x2 + M)), H = y + headH + M;
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" class="seq-svg" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" width="${W.toFixed(0)}" height="${H.toFixed(0)}" font-family="${esc(font)}" font-size="12" fill="none" stroke="none">`);
  out.push(`<style>
    .seq-svg text, .seq-svg .bgr{stroke:none}
    .seq-svg .head{fill:${colors.box};stroke:${colors.fg};stroke-width:1.2}
    .seq-svg .head.lib{fill:${colors.bg};stroke:${colors.muted};stroke-dasharray:4 3}
    .seq-svg .hl{fill:${colors.fg};font-weight:700}
    .seq-svg .lib .hl, .seq-svg .hl.lib{fill:${colors.muted};font-weight:400}
    .seq-svg .life{stroke:${colors.muted};stroke-width:1;stroke-dasharray:4 4}
    .seq-svg .act{fill:${colors.bg};stroke:${colors.fg};stroke-width:1}
    .seq-svg .m{fill:none;stroke:${colors.fg};stroke-width:1.1}
    .seq-svg .m.ret{stroke-dasharray:5 4}
    .seq-svg .ml{fill:${colors.fg};font-size:11.5px}
    .seq-svg .ml.create{fill:${colors.accent}}
    .seq-svg .note{fill:${colors.muted}}
    .seq-svg .found{fill:${colors.fg}}
    .seq-svg .frame{fill:none;stroke:${colors.muted};stroke-width:1}
    .seq-svg .ftab{fill:${colors.bg};stroke:${colors.muted}}
    .seq-svg .fk{fill:${colors.fg};font-weight:700;font-size:11px}
    .seq-svg .fg{fill:${colors.muted};font-size:11px}
    .seq-svg .fsep{stroke:${colors.muted};stroke-dasharray:4 3}
    .seq-svg .msg, .seq-svg .phead{cursor:pointer}
    .seq-svg .msg:hover .m{stroke:${colors.accent};stroke-width:2}
  </style>`);
  out.push(`<defs><marker id="sfill" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto" markerUnits="userSpaceOnUse"><path d="M1,1 L9,5 L1,9 Z" fill="${colors.fg}"/></marker>
    <marker id="sopen" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto" markerUnits="userSpaceOnUse"><path d="M1,1 L9,5 L1,9" fill="none" stroke="${colors.fg}"/></marker></defs>`);
  out.push(`<rect class="bgr" width="100%" height="100%" fill="${colors.bg}"/>`);
  // lifelines, heads (top and bottom)
  ps.forEach((p, i) => {
    const cx = xs[i], w = bw[i];
    out.push(`<line class="life" x1="${cx}" y1="${M + headH}" x2="${cx}" y2="${y}"/>`);
    for (const hy of [M, y]) {
      out.push(`<g class="phead${p.kind === "lib" ? " lib" : ""}"${p.path ? ` data-line="${p.line}" data-path="${esc(p.path)}"` : ""}><rect class="head${p.kind === "lib" ? " lib" : ""}" x="${cx - w / 2}" y="${hy}" width="${w}" height="${headH}"/><text class="hl${p.kind === "lib" ? " lib" : ""}" x="${cx}" y="${hy + 20}" text-anchor="middle">${esc(p.label)}</text></g>`);
    }
  });
  for (const a of acts) out.push(`<rect class="act" x="${a.x.toFixed(1)}" y="${a.y1}" width="${actW}" height="${Math.max(6, a.y2 - a.y1)}"/>`);
  for (const f of frames) {
    out.push(`<rect class="frame" x="${f.x1.toFixed(1)}" y="${f.top}" width="${(f.x2 - f.x1).toFixed(1)}" height="${f.bottom - f.top}"/>`);
    const tw = f.kind.length * 8 + 16;
    out.push(`<path class="ftab" d="M${f.x1.toFixed(1)},${f.top} h${tw} v12 l-6,6 h${-tw + 6} Z"/><text class="fk" x="${(f.x1 + 6).toFixed(1)}" y="${f.top + 13}">${esc(f.kind)}</text>`);
    if (f.guard0) out.push(`<text class="fg" x="${(f.x1 + tw + 8).toFixed(1)}" y="${f.top + 13}">[${esc(f.guard0)}]</text>`);
    for (const s of f.seps) if (s.y != null) {
      out.push(`<line class="fsep" x1="${f.x1.toFixed(1)}" y1="${s.y}" x2="${f.x2.toFixed(1)}" y2="${s.y}"/>`);
      if (s.guard) out.push(`<text class="fg" x="${(f.x1 + 8).toFixed(1)}" y="${s.y + 13}">[${esc(s.guard)}]</text>`);
    }
  }
  out.push(...body);
  out.push("</svg>");
  return { svg: out.join("\n"), W, H };
}

// ---------- Mermaid and PlantUML ----------
export function mermaid(S) {
  const id = new Map(S.parts.map((p, i) => [p.id, `P${i + 1}`]));
  const q = (t) => String(t).replace(/[;#]/g, " ").replace(/\n/g, " ");
  const out = ["sequenceDiagram"];
  for (const p of S.parts) out.push(`  participant ${id.get(p.id)} as ${q(p.label)}`);
  const put = (items, ind) => {
    for (const it of items) {
      if (it.t === "frag") {
        const kw = it.kind === "try" ? "critical" : it.kind;
        it.parts.forEach((p, k) => {
          out.push(`${ind}${k ? (it.kind === "try" ? "option" : "else") : kw}${p.guard ? " " + q(p.guard) : ""}`);
          put(p.items, ind + "  ");
        });
        out.push(`${ind}end`);
        continue;
      }
      const a = id.get(it.from), b = id.get(it.to);
      if (it.children) {
        out.push(`${ind}${a}->>+${b}: ${q(it.label)}`);
        put(it.children, ind + "  ");
        out.push(`${ind}${b}-->>-${a}: ${q(it.ret || " ")}`);
      } else out.push(`${ind}${a}${it.kind === "create" ? "-)" : "->>"}${b}: ${q(it.label)}${it.note ? " " + it.note : ""}`);
    }
  };
  put(S.items, "  ");
  return out.join("\n") + "\n";
}
export function plantuml(S) {
  const id = new Map(S.parts.map((p, i) => [p.id, `P${i + 1}`]));
  const out = ["@startuml"];
  for (const p of S.parts) out.push(`participant "${p.label.replace(/"/g, "'")}" as ${id.get(p.id)}${p.kind === "lib" ? " #lightgray" : ""}`);
  out.push(`[-> ${id.get(S.start)} : ${S.startLabel}`, `activate ${id.get(S.start)}`);
  const put = (items, ind) => {
    for (const it of items) {
      if (it.t === "frag") {
        const kw = it.kind === "try" ? "group try" : it.kind;
        it.parts.forEach((p, k) => {
          if (!k) out.push(`${ind}${kw}${p.guard ? " " + p.guard : ""}`);
          else out.push(`${ind}else ${p.guard}`);
          put(p.items, ind + "  ");
        });
        out.push(`${ind}end`);
        continue;
      }
      const a = id.get(it.from), b = id.get(it.to);
      out.push(`${ind}${a} ${it.kind === "create" ? "->>" : "->"} ${b} : ${it.label}${it.note ? " " + it.note : ""}`);
      if (it.children) {
        out.push(`${ind}activate ${b}`);
        put(it.children, ind + "  ");
        out.push(`${ind}${b} --> ${a}${it.ret ? " : " + it.ret : ""}`, `${ind}deactivate ${b}`);
      }
    }
  };
  put(S.items, "");
  out.push(`deactivate ${id.get(S.start)}`, "@enduml");
  return out.join("\n") + "\n";
}
