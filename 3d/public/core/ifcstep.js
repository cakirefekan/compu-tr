// compu.tr core: the parts of an IFC file that know nothing of a tool's scene. A pure text writer's pieces (no DOM;
// runs in node). The mapping of a tool's objects to IFC entities is the tool's own (3d.compu.tr: app/ifc.js).
//   globalId(text)     -> a 22-character IFC GlobalId made from a text (the same text, the same id: name-based)
//   stepText(s)        -> a STEP string ('...'; text other than ASCII as \X2\....\X0\)
//   stepOpt(s)         -> stepText of at most 255 letters, or $ when there is none
//   stepNum(x)         -> a STEP real (6 decimals at most, always with its point: "3.", "0.25", "1.E-7")
//   stepList(list)     -> (a,b,c)
//   ringArea(ring)     -> the signed area of a plan ring [[x, y], ...] (positive: it turns left)
//   prism(mesh)        -> {outer, holes, z, h, area} when a mesh (mesh.js) is one outline pulled straight up, else null
import * as M from "./mesh.js";

// ---------- ids ----------
const B64 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$";
// 128 bits of a text (cyrb128, by bryc, public domain), as IFC writes a GUID: 22 characters, the first of 2 bits
export function globalId(text) {
  let a = 1779033703, b = 3144134277, c = 1013904242, d = 2773480762;
  for (let i = 0; i < text.length; i++) { const k = text.charCodeAt(i); a = b ^ Math.imul(a ^ k, 597399067); b = c ^ Math.imul(b ^ k, 2869860233); c = d ^ Math.imul(c ^ k, 951274213); d = a ^ Math.imul(d ^ k, 2716044179); }
  a = Math.imul(c ^ (a >>> 18), 597399067); b = Math.imul(d ^ (b >>> 22), 2869860233); c = Math.imul(a ^ (c >>> 17), 951274213); d = Math.imul(b ^ (d >>> 19), 2716044179);
  a ^= b ^ c ^ d; b ^= a; c ^= a; d ^= a;
  // marked as a name-based UUID (version 8, RFC 9562), so that it is a UUID to those who check
  b = (b & 0xffff0fff) | 0x8000; c = (c & 0x3fffffff) | 0x80000000;
  let n = [a, b, c, d].reduce((s, x) => (s << 32n) | BigInt(x >>> 0), 0n), out = "";
  for (let i = 0; i < 22; i++) { out = B64[Number(n & 63n)] + out; n >>= 6n; }
  return out;
}

// ---------- values as STEP writes them ----------
export function stepText(s) {
  let out = "", run = "";
  const shut = () => { if (run) { out += "\\X2\\" + run + "\\X0\\"; run = ""; } };
  // (a letter beyond 16 bits, a picture sign, is not for a drawing office: a question mark)
  for (const ch of String(s ?? "")) { const c = ch.codePointAt(0); if (c > 0xffff) { shut(); out += "?"; } else if (c > 126) run += c.toString(16).toUpperCase().padStart(4, "0"); else { shut(); out += c < 32 ? " " : ch === "'" ? "''" : ch === "\\" ? "\\\\" : ch; } }
  shut(); return "'" + out + "'";
}
export const stepOpt = (s) => (s == null || s === "" ? "$" : stepText(String(s).slice(0, 255)));
export const stepNum = (x) => { const r = Math.round(x * 1e6) / 1e6 || 0, s = String(r); return /e/.test(s) ? s.replace(/^(-?\d+)e/, "$1.E").replace("e", "E") : s.includes(".") ? s : s + "."; };
export const stepList = (list) => "(" + list.join(",") + ")";

// ---------- a straight piece: its outline and height ----------
export const ringArea = (l) => l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
// mesh (a thing's own coordinates) -> {outer, holes, z, h} (cm; outer turns left, holes right) or null when it is
// anything but one outline pulled straight up
export function prism(mesh) {
  if (!mesh.f.length || mesh.v.length > 400) return null;
  const b = M.bounds(mesh.v), z = b.lo[2], h = b.hi[2] - z, tol = 1e-3 * Math.max(1, h);
  if (h < 0.01 || mesh.v.some(p => Math.abs(p[2] - z) > tol && Math.abs(p[2] - b.hi[2]) > tol)) return null;
  // the faces it stands on; the edges two of them share fall out
  const next = new Map(), key = (i) => Math.round(mesh.v[i][0] * 1e3) + "," + Math.round(mesh.v[i][1] * 1e3), at = new Map();
  for (let i = 0; i < mesh.f.length; i++) {
    const n = M.faceNormal(mesh, i); if (Math.abs(n[2]) > 1e-3 && Math.abs(n[2]) < 0.999) return null;
    if (n[2] < -0.999) for (const l of mesh.f[i]) l.forEach((x, j) => { const a = key(x), c = key(l[(j + 1) % l.length]); at.set(a, mesh.v[x]); if (a === c) return; const back = next.get(c); if (back && back.has(a)) back.delete(a); else { if (!next.has(a)) next.set(a, new Set()); next.get(a).add(c); } });
  }
  const loops = [];
  for (const [s, set] of next) while (set.size) {
    const l = []; let p = s;
    do { l.push(p); const go = next.get(p); if (!go || go.size !== 1) return null; const q = [...go][0]; go.delete(q); p = q; } while (p !== s && l.length < 1000);
    loops.push(tidy(l.map(k => [at.get(k)[0], at.get(k)[1]]).reverse()));
  }
  const outer = loops.filter(l => ringArea(l) > 0), holes = loops.filter(l => ringArea(l) < 0);
  if (outer.length !== 1 || loops.some(l => l.length < 3)) return null;
  const A = loops.reduce((s, l) => s + ringArea(l), 0), V = M.volume(mesh);
  return Math.abs(A * h - V) < 1e-3 * Math.abs(V) ? { outer: outer[0], holes, z, h, area: A } : null;
}
function tidy(l) { const out = l.slice(); for (let i = 0; i < out.length && out.length > 3;) { const p = out[(i + out.length - 1) % out.length], q = out[(i + 1) % out.length], a = out[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; if (Math.abs((a[0] - p[0]) * (q[1] - p[1]) - (a[1] - p[1]) * (q[0] - p[0])) / d < 1e-3) out.splice(i, 1); else i++; } return out; }
