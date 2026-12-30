// The portfolio as one HTML file (lesson 25): self-contained and offline. Its style is written in the page, every
// picture is a data: address (the sheets and views as SVG, a 3D view's picture as JPEG or PNG), the open files are
// data: links to download; there is no script, no font or style sheet from elsewhere, no address of another site, so
// opening it asks nothing of the network (bim/tests/bench/portfolio.mjs counts). The look is the tool's: warm paper,
// ink, one green accent. Pure: html(doc) -> string, the same text for the same doc.
import { t } from "../i18n.js";
import { esc, dataUri, svgUri, sizeText, shows, mark, evidenceText, evidenceMark } from "./text.js";
// (the mark of a page this tool made: the lesson 18 checker looks for it, with at least one project's section)
export const GENERATOR = "bim.compu.tr portfolio";

const CSS = `:root{--bg:#f6f5f2;--panel:#fbfaf8;--line:#e1ded7;--line2:#cfcac0;--text:#24272a;--muted:#5d6166;--muted2:#8b8f94;--accent:#2f7d6d;--accent-soft:#e3efeb;--accent-ink:#24695b;--warn:#a86a12;--bad:#b23b30}
*{box-sizing:border-box}html{background:var(--bg);color:var(--text);font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
body{max-width:980px;margin:0 auto;padding:32px 24px 64px}
h1{font-size:28px;margin:0 0 4px;color:var(--accent-ink)}h2{font-size:20px;margin:40px 0 8px;padding-bottom:6px;border-bottom:2px solid var(--accent)}
h3{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:28px 0 8px}
p{margin:6px 0}a{color:var(--accent-ink)}.quiet{color:var(--muted)}.small{font-size:13px}
.made{background:var(--accent-soft);border-left:4px solid var(--accent);border-radius:8px;padding:12px 16px;margin:20px 0}
.made b{color:var(--accent-ink)}
figure{margin:12px 0 20px;background:#fff;border:1px solid var(--line);border-radius:10px;padding:10px;break-inside:avoid}
figure img{display:block;width:100%;height:auto}figcaption{font-size:13px;color:var(--muted);margin-top:6px}
table{border-collapse:collapse;width:100%;margin:8px 0 16px;font-size:13px;background:#fff}
th,td{border-bottom:1px solid var(--line);padding:4px 8px;text-align:left;vertical-align:top}th{border-bottom:2px solid var(--line2);font-weight:600}
td.num{text-align:right;font-variant-numeric:tabular-nums}tr.header td,tr.total td,tr.footer td{font-weight:600;background:var(--panel)}
ul.checks{list-style:none;padding:0}ul.checks li{padding:3px 0}.ok{color:var(--accent-ink)}.error{color:var(--bad)}.warning{color:var(--warn)}
a.dl{display:inline-block;border:1px solid var(--line2);background:var(--panel);border-radius:7px;padding:3px 10px;margin:2px 6px 2px 0;color:var(--accent-ink);text-decoration:none;font-size:13px}
.reflection{white-space:pre-wrap;background:#fff;border:1px solid var(--line);border-radius:10px;padding:12px 16px}
nav ol{padding-left:20px}footer{margin-top:48px;padding-top:12px;border-top:1px solid var(--line);color:var(--muted);font-size:13px}
@media print{html{background:#fff}body{max-width:none;padding:0}section.project{break-before:page}a.dl{display:none}}`;

const table = (head, rows, cls = []) => `<table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r, i) => `<tr${cls[i] ? ` class="${cls[i]}"` : ""}>${r.map(c => (typeof c === "number" ? `<td class="num">${c}</td>` : `<td>${esc(c)}</td>`)).join("")}</tr>`).join("")}</tbody></table>`;
// (src in single quotes: an SVG picture's address keeps its double quotes, svgUri)
const figure = (src, caption, alt = caption) => `<figure><img src='${src}' alt="${esc(alt)}"><figcaption>${esc(caption)}</figcaption></figure>`;
const link = (name, type, bytes, label) => `<a class="dl" download="${esc(name)}" href="${dataUri(type, bytes)}">${esc(label)}</a>`;

// a file of the project: a data: link in the page, or, when the zip is made, its place in the zip (not carried twice)
const fileLink = (zip, P, name, type, bytes, label, T) => (zip ? `<span class="small quiet">${esc(label)} · ${esc(T("pf.doc.inZip", { file: P.dir + name }))}</span>` : link(name, type, bytes, label));

function project(P, L, zip) {
  const T = (k, a) => t(k, a, L), out = [`<section class="project" id="p${P.n}"><h2>${esc(T("pf.doc.project", { n: P.n, name: P.name }))}</h2>`, `<p class="quiet">${esc(T("pf.doc.shows", { list: shows(P, L) }))}</p>`];
  if (P.sheets.length) {
    out.push(`<h3>${esc(T("pf.sheets"))}</h3>`);
    for (const s of P.sheets) out.push(figure(svgUri(s.svg), `${s.number} - ${s.name}`));
    if (P.sheetPdf) out.push(`<p>${fileLink(zip, P, P.sheetPdf.name, "application/pdf", P.sheetPdf.bytes, T("pf.doc.sheetPdf", { size: sizeText(P.sheetPdf.bytes.length, L) }), T)}</p>`);
  }
  if (P.views.length || P.snapshots.length) {
    out.push(`<h3>${esc(T("pf.views"))}</h3>`);
    for (const v of P.views) out.push(figure(svgUri(v.svg), v.name));
    for (const s of P.snapshots) out.push(figure(s.dataUrl, s.name + " · " + T("pf.doc.view3d")));
  }
  for (const s of P.schedules) {
    out.push(`<h3>${esc(T("pf.schedules"))}: ${esc(s.name)}</h3>`, table(s.head, s.rows.filter(r => r.kind !== "blank").map(r => r.cells), s.rows.filter(r => r.kind !== "blank").map(r => (r.kind === "item" ? "" : r.kind))));
  }
  if (P.ifc) {
    const S = P.ifc.summary;
    out.push(`<h3>IFC</h3>`, `<p>${esc(T("pf.doc.ifc", { schema: S.schema, entities: S.entities }))}</p>`);
    out.push(`<p class="small quiet">${esc(T("pf.doc.storeys"))}</p>`, table([T("pf.doc.storey"), T("pf.doc.elevation")], S.storeys.map(s => [s.name, s.elevation == null ? "" : s.elevation])));
    out.push(`<p class="small quiet">${esc(T("pf.doc.counts"))}</p>`, table([T("pf.doc.entity"), T("pf.doc.count")], S.counts.map(([e, n]) => [e, n])));
    out.push(`<p>${fileLink(zip, P, P.files.ifc, "application/x-step", P.ifc.text, T("pf.doc.ifcFile", { size: sizeText(new TextEncoder().encode(P.ifc.text).length, L) }), T)}</p>`);
  }
  if (P.check) {
    const bad = P.check.results.filter(r => r.severity !== "ok").length;
    out.push(`<h3>${esc(T("pf.doc.check", { brief: P.check.name }))}</h3>`, `<p class="small quiet">${esc(T("pf.doc.requirements"))}</p><ul>${P.check.requirements.map(r => `<li>${esc(r)}</li>`).join("")}</ul>`,
      `<ul class="checks">${P.check.results.map(r => `<li class="${esc(r.severity)}">${mark(r)} ${esc(r.text)}</li>`).join("")}</ul>`,
      `<p><b>${esc(P.check.ok && !bad ? T("pf.doc.checkOk") : T("pf.doc.checkNot", { n: bad }))}</b></p>`);
    if (P.check.evidence) out.push(`<p class="small quiet">${esc(T("pf.cap.evidence"))}</p><ul class="checks">${P.check.evidence.criteria.map(c => `<li class="${c.checks ? (c.ok ? "ok" : "error") : "warning"}">${evidenceMark(c)} ${esc(c.name)}: ${esc(evidenceText(c, T))}</li>`).join("")}</ul>`);
    for (const n of P.check.notes || []) out.push(`<p class="small">${esc(n)}</p>`);
    if (P.check.kept) out.push(`<p class="small">${esc(T("pf.cap.keptNote"))}</p>`);
    out.push(`<p class="small quiet">${esc(T("pf.briefNote"))}</p>`);
  }
  if (P.history) {
    const H = P.history;
    out.push(`<h3>${esc(T("pf.doc.history"))}</h3>`, `<p>${esc(H.undo ? T("pf.doc.undo", { n: H.undo.steps, from: H.undo.from, to: H.undo.to }) : T("pf.doc.undoNone"))}</p>`);
    out.push(`<p class="small quiet">${esc(T("pf.doc.revisions"))}</p>`, H.revisions.length ? table([T("pf.doc.no"), T("pf.doc.rdate"), T("pf.doc.desc"), T("pf.doc.issued")], H.revisions.map(r => [r.no, r.date, r.description, r.issued ? T("yes") : T("no")])) : `<p>${esc(T("pf.doc.revNone"))}</p>`);
    out.push(`<p class="small quiet">${esc(T("pf.doc.journal"))}</p>`, H.journal.length ? table([T("pf.doc.no"), T("pf.doc.rdate"), T("pf.doc.sheet"), T("pf.doc.move"), T("pf.doc.note")], H.journal.map(j => [j.seq, j.date, j.number + " - " + j.name, T("st." + j.from) + " → " + T("st." + j.to), j.note])) : `<p>${esc(T("pf.doc.journalNone"))}</p>`);
  }
  if (P.reflection) out.push(`<h3>${esc(T("pf.doc.reflection"))}</h3>`, `<div class="reflection">${esc(P.reflection)}</div>`);
  for (const x of P.problems) out.push(`<p class="small warning">${esc(x)}</p>`);
  out.push(`</section>`);
  return out.join("\n");
}

export function html(doc) {
  const L = doc.lang, T = (k, a) => t(k, a, L), who = ["name", "school", "contact"].filter(k => doc.personal[k]);
  return `<!doctype html>
<html lang="${L}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta name="generator" content="${GENERATOR}">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<title>${esc(T("pf.doc.title"))}</title>
<style>${CSS}</style>
</head>
<body>
<header class="cover">
<h1>${esc(T("pf.doc.title"))}</h1>
${who.map(k => `<p class="who" data-personal="${k}">${esc(doc.personal[k])}</p>`).join("\n")}
<p class="quiet">${esc(T("pf.doc.date", { date: doc.date }))}${doc.hours ? " · " + esc(T("pf.doc.hours", { hours: doc.hours })) : ""}</p>
<div class="made"><b>${esc(T("pf.doc.made"))}</b><p>${esc(T("pf.doc.madeText"))}</p></div>
<nav><h3>${esc(T("pf.doc.contents"))}</h3><ol>${doc.projects.map(P => `<li><a href="#p${P.n}">${esc(P.name)}</a></li>`).join("")}</ol></nav>
</header>
${doc.projects.map(P => project(P, L, doc.zip)).join("\n")}
<footer><p>${esc(T("pf.doc.made"))}. ${esc(T("pf.doc.filesNote"))}</p></footer>
</body>
</html>
`;
}
