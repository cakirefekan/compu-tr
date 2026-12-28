// The STEP reference check of an IFC4 file written by app/ifc.js, shared by ifc.test.mjs and the browser checks
// (bench/smoke.mjs): parseStep(text) -> Map(n -> {ent, args: [top-level argument texts], raw}) (throws on a line
// that is not "#n=ENTITY(...);" or a number used twice); stepProblems(text) -> [what is wrong], empty when the file
// has the IFC4 Design Transfer View header, is numbered from 1 without gaps, every reference resolves and no
// GlobalId is used twice.
export function parseStep(t) {
  const out = new Map(), data = t.slice(t.indexOf("DATA;") + 5, t.lastIndexOf("ENDSEC;"));
  for (const line of data.split("\r\n").filter(Boolean)) {
    const m = /^#(\d+)=([A-Z0-9]+)\((.*)\);$/.exec(line); if (!m) throw new Error("a line: " + line);
    if (out.has(+m[1])) throw new Error("#" + m[1] + " twice");
    out.set(+m[1], { ent: m[2], args: splitArgs(m[3]), raw: m[3] });
  }
  return out;
}
export function splitArgs(s) { const out = []; let depth = 0, q = false, cur = ""; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { cur += c; if (c === "'") { if (s[i + 1] === "'") { cur += "'"; i++; } else q = false; } continue; } if (c === "'") { q = true; cur += c; continue; } if (c === "(") depth++; if (c === ")") depth--; if (c === "," && depth === 0) { out.push(cur); cur = ""; } else cur += c; } out.push(cur); return out; }
export const refsOf = (s) => [...String(s).matchAll(/#(\d+)/g)].map(m => +m[1]);
export function stepProblems(text) {
  const bad = [];
  if (!/^ISO-10303-21;\r\nHEADER;\r\nFILE_DESCRIPTION\(\('ViewDefinition \[DesignTransferView_V1\.0\]'\),'2;1'\);/.test(text)) bad.push("header");
  if (!/FILE_SCHEMA\(\('IFC4'\)\);/.test(text)) bad.push("schema");
  if (!text.endsWith("END-ISO-10303-21;\r\n")) bad.push("end");
  let E;
  try { E = parseStep(text); } catch (e) { return [...bad, e.message]; }
  const n = Math.max(...E.keys()); if (E.size !== n) bad.push("numbering has gaps");
  for (const [k, x] of E) for (const r of refsOf(x.raw)) if (!E.has(r)) bad.push(`#${k} ${x.ent} refers to #${r}`);
  const gids = [...E.values()].filter(x => /^'[0-9A-Za-z_$]{22}'$/.test(x.args[0])).map(x => x.args[0]);
  if (new Set(gids).size !== gids.length) bad.push("a GlobalId twice");
  return bad;
}
