// learn.compu.tr: builds the site (learn/public/) from the lessons in learn/content/ and the files of
// learn/site/. No dependency but Node.
//
//   node learn/scripts/build.mjs            the site, with the embeds of ide.compu.tr and 3d.compu.tr
//   node learn/scripts/build.mjs --dev      the embeds of the local servers (IDE :8092, 3D :8095)
//   node learn/scripts/build.mjs --watch    again on every change (with --dev for local work)
//   --out <dir>                             somewhere else than learn/public (the tests)
//
// The content (learn/README.md tells authors more):
//   content/<alan>/_alan.md                      a field (bilgisayar-bilimleri, mimarlik, ...)
//   content/<alan>/<egitim>/_egitim.md           a course in it: level, prerequisites (any field)
//   content/<alan>/<egitim>/<tur>/NN-<ad>.md     a page; <tur> is one of Diátaxis' four kinds:
//       ogretici (tutorials), nasil (how-to guides), basvuru (reference), aciklama (explanation)
//   content/_yollar/<yol>.md                     a path: courses, of any fields, in an order
// The build stops on a broken link between pages, an unknown prerequisite or a page outside the four kinds.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync, rmSync, cpSync, watch } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { markdown, parseFrontMatter, escapeHTML as esc } from "./markdown.mjs";
import { markSVG } from "../../brand/mark.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const args = process.argv.slice(2);
const opt = (name) => { const k = args.indexOf(name); return k >= 0 ? args[k + 1] : null; };
const DEV = args.includes("--dev");
const OUT = opt("--out") || join(ROOT, "public");
const CONTENT = opt("--content") || join(ROOT, "content");
export const ORIGINS = DEV ? { ide: "http://localhost:8092", "3d": "http://localhost:8095" } : { ide: "https://ide.compu.tr", "3d": "https://3d.compu.tr" };
const SITE = "https://learn.compu.tr";

// Diátaxis: what each kind of page is for (tutorials and how-to guides are for doing, reference and
// explanation for knowing; tutorials and explanation serve study, how-to guides and reference work)
export const KINDS = [
  { key: "ogretici", label: "Öğreticiler", one: "Öğretici", axis: "Öğrenirken · yaparak",
    desc: "Adım adım, yaparak öğrenin. Baştan sona sırayla izlenir; her adımda ne olacağını görürsünüz." },
  { key: "nasil", label: "Nasıl yapılır", one: "Nasıl yapılır", axis: "Çalışırken · yaparak",
    desc: "Belli bir işi bitirmek için kısa tarifler. Temelleri bildiğinizi varsayar." },
  { key: "basvuru", label: "Başvuru", one: "Başvuru", axis: "Çalışırken · bilgi",
    desc: "Komutların, söz diziminin ve kuralların eksiksiz ve kuru tarifi. Bakıp dönmek için." },
  { key: "aciklama", label: "Açıklamalar", one: "Açıklama", axis: "Öğrenirken · kavrayış",
    desc: "Kavramların arkasındaki neden ve nasıl. Okuyup anlamak, bağlamı görmek için." },
];
export const LEVELS = { baslangic: "Başlangıç", orta: "Orta", ileri: "İleri", uzman: "Uzman" };
const TOOLS = { ide: "Java/C editörü", terminal: "Terminal", "3d": "3B modelleme" };

const read = (p) => readFileSync(p, "utf8");
const dirs = (p) => (existsSync(p) ? readdirSync(p).filter((n) => !n.startsWith(".") && !n.startsWith("_") && statSync(join(p, n)).isDirectory()).sort() : []);
const ordered = (list) => list.sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.title.localeCompare(b.title, "tr"));
const fail = (msg) => { throw new Error(msg); };

// ---------------------------------------------------------------------------------------------- model
export function load(content = CONTENT) {
  const fields = [], courses = new Map(), pages = [];
  for (const f of dirs(content)) {
    const fp = join(content, f, "_alan.md");
    if (!existsSync(fp)) fail(`${relative(ROOT, join(content, f))}: _alan.md yok`);
    const { data, body } = parseFrontMatter(read(fp));
    const field = { ...data, slug: f, title: data.title || f, url: `/${f}/`, body, courses: [] };
    fields.push(field);
    for (const c of dirs(join(content, f))) {
      const cp = join(content, f, c, "_egitim.md");
      if (!existsSync(cp)) fail(`${relative(ROOT, join(content, f, c))}: _egitim.md yok`);
      const { data: cd, body: cb } = parseFrontMatter(read(cp));
      if (cd.level && !LEVELS[cd.level]) fail(`${relative(ROOT, cp)}: bilinmeyen düzey "${cd.level}" (${Object.keys(LEVELS).join(", ")})`);
      const course = { ...cd, id: `${f}/${c}`, slug: c, field, title: cd.title || c, url: `/${f}/${c}/`, body: cb,
        requires: [].concat(cd.requires || []), tools: [].concat(cd.tools || []), kinds: {} };
      for (const k of KINDS) course.kinds[k.key] = [];
      for (const k of dirs(join(content, f, c))) {
        const kind = KINDS.find((x) => x.key === k);
        if (!kind) fail(`${relative(ROOT, join(content, f, c, k))}: Diátaxis türü değil (${KINDS.map((x) => x.key).join(", ")})`);
        for (const file of readdirSync(join(content, f, c, k)).filter((n) => n.endsWith(".md")).sort()) {
          const m = /^(?:(\d+)-)?(.+)\.md$/.exec(file);
          const { data: pd, body: pb } = parseFrontMatter(read(join(content, f, c, k, file)));
          const page = { ...pd, kind, course, slug: m[2], order: pd.order ?? (m[1] ? Number(m[1]) : 999), title: pd.title || m[2],
            url: `/${f}/${c}/${k}/${m[2]}/`, src: relative(ROOT, join(content, f, c, k, file)), body: pb };
          course.kinds[k].push(page);
          pages.push(page);
        }
        ordered(course.kinds[k]);
      }
      field.courses.push(course);
      courses.set(course.id, course);
    }
    ordered(field.courses);
  }
  ordered(fields);
  for (const c of courses.values()) for (const r of c.requires) if (!courses.has(r)) fail(`${c.id}: önkoşul "${r}" diye bir eğitim yok`);
  const paths = [];
  const pdir = join(content, "_yollar");
  if (existsSync(pdir)) for (const file of readdirSync(pdir).filter((n) => n.endsWith(".md")).sort()) {
    const { data, body } = parseFrontMatter(read(join(pdir, file)));
    const slug = file.replace(/\.md$/, "");
    const list = [].concat(data.courses || []).map((id) => courses.get(id) || fail(`_yollar/${file}: "${id}" diye bir eğitim yok`));
    paths.push({ ...data, slug, title: data.title || slug, url: `/yollar/${slug}/`, body, courses: list });
  }
  ordered(paths);
  return { fields, courses, pages, paths };
}

// ------------------------------------------------------------------------------------------- template
const mark = markSVG("learn", { size: 26 });
let hasPaths = true; // the menu links to the paths only when there are some (render sets it)
const levelTag = (l) => (l ? `<span class="level level-${l}">${LEVELS[l]}</span>` : "");
const kindTag = (k) => `<span class="kind kind-${k.key}">${k.one}</span>`;

function layout({ title, description = "", url, crumbs = [], body, aside = "", toc = "", embeds = {}, cls = "" }) {
  const full = title ? `${title} · learn.compu.tr` : "learn.compu.tr · tarayıcıda, kurulumsuz öğrenin";
  const crumb = crumbs.length ? `<nav class="crumbs" aria-label="Konum">${crumbs.map(([t, u]) => (u ? `<a href="${u}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`)).join('<span class="sep">/</span>')}</nav>` : "";
  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(full)}</title>
${description ? `<meta name="description" content="${esc(description)}">\n` : ""}<meta name="color-scheme" content="light dark">
<link rel="canonical" href="${SITE}${url}">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css">
<script>try { var t = localStorage.getItem("computr:theme"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; } catch (e) { }</script>
</head>
<body class="${cls}">
<header class="top"><div class="wrap">
  <a class="brand" href="/" aria-label="learn.compu.tr">${mark}<span>learn<span class="tld">.compu.tr</span></span></a>
  <nav class="main-nav" aria-label="Site"><a href="/#alanlar">Alanlar</a>${hasPaths ? '<a href="/#yollar">Yollar</a>' : ""}<a href="/nasil-kullanilir/">Nasıl kullanılır</a></nav>
</div></header>
<div class="wrap page">
${crumb}
<div class="cols${aside ? " has-aside" : ""}${toc ? " has-toc" : ""}">
${aside ? `<aside class="side">${aside}</aside>\n` : ""}<main id="icerik">
${body}
</main>
${toc ? `<nav class="toc" aria-label="Bu sayfada">${toc}</nav>\n` : ""}</div>
</div>
<footer class="foot"><div class="wrap">
  <span>learn.compu.tr: compu.tr'nin araçlarıyla, tarayıcıda öğrenin.</span>
  <a href="https://compu.tr">compu.tr</a><a href="${ORIGINS.ide}">IDE</a><a href="${ORIGINS["3d"]}">3B</a><a href="https://diataxis.fr">Diátaxis</a>
</div></footer>
<script src="/learn.js"></script>
${embeds.ide ? `<script src="${ORIGINS.ide}/embed.js" async></script>\n` : ""}${embeds["3d"] ? `<script src="${ORIGINS["3d"]}/embed.js" async></script>\n` : ""}</body>
</html>
`;
}

// a course's menu: the four kinds and their pages (tutorials numbered, with the reader's progress)
function courseNav(course, current) {
  let h = `<a class="side-course" href="${course.url}">${esc(course.title)}</a>`;
  for (const k of KINDS) {
    const list = course.kinds[k.key];
    if (!list.length) continue;
    h += `<div class="side-kind"><a class="side-head kind-${k.key}" href="${course.url}${k.key}/">${k.label}</a><ol class="${k.key === "ogretici" ? "steps" : ""}">`
      + list.map((p) => `<li><a href="${p.url}" data-progress="${p.url}"${p === current ? ' aria-current="page"' : ""}>${esc(p.title)}</a></li>`).join("")
      + `</ol></div>`;
  }
  return h;
}

// how many of a course's tutorials the reader has done (learn.js fills it in)
const bar = (c, cls = "") => `<span class="bar${cls ? " " + cls : ""}" data-tutorials="${c.kinds.ogretici.map((p) => p.url).join(" ")}" hidden><i></i></span>`;

function pageList(list, { numbered = false } = {}) {
  return `<ol class="pages${numbered ? " numbered" : ""}">` + list.map((p) => `<li><a href="${p.url}" data-progress="${p.url}"><span class="t">${esc(p.title)}</span>`
    + `${p.summary ? `<span class="s">${esc(p.summary)}</span>` : ""}${p.time ? `<span class="time">${esc(p.time)}</span>` : ""}</a></li>`).join("") + `</ol>`;
}

function courseCard(c, { withField = false } = {}) {
  const n = KINDS.reduce((s, k) => s + c.kinds[k.key].length, 0);
  return `<a class="card course" href="${c.url}" data-course="${c.id}">
  <span class="meta">${withField ? `<span class="field-name">${esc(c.field.title)}</span>` : ""}${levelTag(c.level)}</span>
  <span class="t">${esc(c.title)}</span>
  ${c.summary ? `<span class="s">${esc(c.summary)}</span>` : ""}
  <span class="foot-meta">${c.kinds.ogretici.length} öğretici · ${n} sayfa${c.tools.length ? " · " + c.tools.map((t) => TOOLS[t] || t).join(", ") : ""}</span>
  ${bar(c)}
</a>`;
}

// ------------------------------------------------------------------------------------------- pages
// ~/x/y in a link: from the course's own root (~/aciklama/borular -> /alan/egitim/aciklama/borular/)
function md(text, course) {
  const r = markdown(text);
  if (course) r.html = r.html.replace(/href="~\/([^"#]*)(#[^"]*)?"/g, (_, p, h) => `href="${course.url}${p.replace(/\/?$/, p ? "/" : "")}${h || ""}"`);
  return r;
}
const embedsOf = (html) => ({ ide: /class="computr"/.test(html), "3d": /class="compu3d"/.test(html) });

export function render(model) {
  const out = new Map();
  const put = (url, html) => out.set(url, html);
  hasPaths = model.paths.length > 0;

  // the front page: the fields, the paths, how the pages are organised
  put("/", layout({ url: "/", cls: "home", description: "Bilgisayar bilimlerinden mimarlığa: tarayıcıda çalışan editör, terminal ve 3B araçla, kurulumsuz ve kendi hızınızda öğrenin.",
    body: `<section class="hero"><h1>Tarayıcıda, kurulumsuz, yaparak öğrenin.</h1>
<p>Her ders gerçek bir araçla gelir: Java ve C editörü, Unix terminali, 3B modelleme. Kodu sayfada yazar ve çalıştırırsınız; alıştırmalar kendi kendini denetler.</p></section>
<section id="alanlar"><h2 class="section">Alanlar</h2><div class="grid">`
      + model.fields.map((f) => `<a class="card field" href="${f.url}"><span class="t">${esc(f.title)}</span>${f.summary ? `<span class="s">${esc(f.summary)}</span>` : ""}`
        + `<span class="foot-meta">${f.courses.length} eğitim</span></a>`).join("")
      + `</div></section>`
      + (model.paths.length ? `<section id="yollar"><h2 class="section">Yollar</h2><p class="lede">Bir uzmanlığa giden, alanlar arası eğitim dizileri.</p><div class="grid">`
        + model.paths.map((p) => `<a class="card path" href="${p.url}"><span class="meta">${levelTag(p.level)}</span><span class="t">${esc(p.title)}</span>${p.summary ? `<span class="s">${esc(p.summary)}</span>` : ""}`
          + `<span class="foot-meta">${p.courses.length} eğitim · ${[...new Set(p.courses.map((c) => c.field.title))].join(", ")}</span></a>`).join("") + `</div></section>` : "")
      + kindsExplainer() }));

  put("/nasil-kullanilir/", layout({ url: "/nasil-kullanilir/", title: "Nasıl kullanılır", crumbs: [["learn", "/"], ["Nasıl kullanılır"]],
    body: `<h1>Nasıl kullanılır</h1>
<p class="lede">Her eğitim, ne yapmak istediğinize göre dört bölüme ayrılır (<a href="https://diataxis.fr">Diátaxis</a>). Aradığınızı doğru bölümde ararsanız daha çabuk bulursunuz.</p>
${kindsExplainer()}
<h2>İlerlemeniz</h2>
<p>Hesap yok. Bitirdiğiniz öğreticiler ve çözdüğünüz alıştırmalar yalnızca bu tarayıcıda saklanır. Bir alıştırmayı doğru çözünce işaretlenir; alıştırması olmayan bir öğreticiyi sayfanın sonundaki düğmeyle bitmiş sayabilirsiniz.</p>
<p><button class="btn ghost" type="button" data-reset-progress>Bu tarayıcıdaki ilerlemeyi sil</button></p>
<h2>Araçlar</h2>
<ul><li><strong>Java/C editörü</strong> ve <strong>terminal</strong>: <a href="${ORIGINS.ide}">ide.compu.tr</a>. Sayfadaki kodu "compu.tr'de aç" ile tam IDE'ye taşıyabilirsiniz.</li>
<li><strong>3B modelleme</strong>: <a href="${ORIGINS["3d"]}">3d.compu.tr</a>.</li></ul>
<p>Terminaller ve programın klavyeden girdi beklemesi (<code>Scanner</code>, <code>scanf</code>) sayfanın içinde, güncel bütün tarayıcılarda çalışır.</p>` }));

  for (const f of model.fields) {
    const r = md(f.body);
    const byLevel = Object.keys(LEVELS).map((l) => [l, f.courses.filter((c) => (c.level || "baslangic") === l)]).filter(([, l]) => l.length);
    put(f.url, layout({ url: f.url, title: f.title, description: f.summary, crumbs: [["learn", "/"], [f.title]], embeds: embedsOf(r.html),
      body: `<h1>${esc(f.title)}</h1>${f.summary ? `<p class="lede">${esc(f.summary)}</p>` : ""}<div class="prose">${r.html}</div>`
        + byLevel.map(([l, list]) => `<h2 class="section">${LEVELS[l]}</h2><div class="grid">${list.map((c) => courseCard(c)).join("")}</div>`).join("") }));

    for (const c of f.courses) {
      const r = md(c.body, c);
      const req = c.requires.map((id) => model.courses.get(id));
      const usedBy = [...model.courses.values()].filter((x) => x.requires.includes(c.id));
      const first = c.kinds.ogretici[0];
      const body = `<header class="course-head"><p class="meta">${levelTag(c.level)}${c.tools.map((t) => `<span class="tool">${TOOLS[t] || t}</span>`).join("")}</p>
<h1>${esc(c.title)}</h1>${c.summary ? `<p class="lede">${esc(c.summary)}</p>` : ""}
${first ? `<p class="actions"><a class="btn" href="${first.url}" data-start="${c.id}">Başla: ${esc(first.title)}</a>${bar(c, "wide")}</p>` : ""}</header>
${req.length ? `<p class="requires">Önce: ${req.map((x) => `<a href="${x.url}">${esc(x.title)}</a>${x.field !== c.field ? ` <span class="muted">(${esc(x.field.title)})</span>` : ""}`).join(", ")}</p>` : ""}
<div class="prose">${r.html}</div>
<div class="quadrants">${KINDS.map((k) => `<section class="quadrant kind-${k.key}"><h2><a href="${c.url}${k.key}/">${k.label}</a></h2><p class="axis">${k.axis}</p><p class="desc">${k.desc}</p>`
        + (c.kinds[k.key].length ? pageList(c.kinds[k.key], { numbered: k.key === "ogretici" }) : `<p class="empty">Henüz sayfa yok.</p>`) + `</section>`).join("")}</div>
${usedBy.length ? `<p class="requires">Bu eğitimden sonra: ${usedBy.map((x) => `<a href="${x.url}">${esc(x.title)}</a>`).join(", ")}</p>` : ""}`;
      put(c.url, layout({ url: c.url, title: c.title, description: c.summary, crumbs: [["learn", "/"], [f.title, f.url], [c.title]], body, embeds: embedsOf(r.html) }));

      for (const k of KINDS) {
        const list = c.kinds[k.key];
        put(`${c.url}${k.key}/`, layout({ url: `${c.url}${k.key}/`, title: `${k.label} · ${c.title}`, crumbs: [["learn", "/"], [f.title, f.url], [c.title, c.url], [k.label]],
          aside: courseNav(c, null),
          body: `<p class="meta">${kindTag(k)}</p><h1>${k.label}</h1><p class="lede">${k.desc}</p>` + (list.length ? pageList(list, { numbered: k.key === "ogretici" }) : `<p class="empty">Bu bölümde henüz sayfa yok.</p>`) }));
        list.forEach((p, i) => {
          const r = md(p.body, c);
          const prev = list[i - 1], next = list[i + 1];
          const toc = r.headings.filter((h) => h.level === 2);
          const tutorial = k.key === "ogretici";
          const body = `<article class="lesson kind-${k.key}" data-page="${p.url}"${tutorial ? ` data-tutorial` : ""}>
<header><p class="meta">${kindTag(k)}${p.time ? `<span class="time">${esc(p.time)}</span>` : ""}${tutorial ? `<span class="step">${i + 1} / ${list.length}</span>` : ""}</p>
<h1>${esc(p.title)}</h1>${p.summary ? `<p class="lede">${esc(p.summary)}</p>` : ""}</header>
<div class="prose">${r.html}</div>
${tutorial ? `<div class="done-box" data-done-box hidden><p data-done-text></p><button class="btn ghost" type="button" data-mark-done>Tamamladım</button></div>` : ""}
<nav class="pager" aria-label="Sayfalar">${prev ? `<a class="prev" href="${prev.url}"><span>Önceki</span>${esc(prev.title)}</a>` : "<span></span>"}${next ? `<a class="next" href="${next.url}"><span>Sonraki</span>${esc(next.title)}</a>` : `<a class="next" href="${c.url}"><span>Eğitime dön</span>${esc(c.title)}</a>`}</nav>
<p class="source">Kaynak: <code>${esc(p.src)}</code></p>
</article>`;
          put(p.url, layout({ url: p.url, title: `${p.title} · ${c.title}`, description: p.summary, crumbs: [["learn", "/"], [f.title, f.url], [c.title, c.url], [k.label, `${c.url}${k.key}/`]],
            aside: courseNav(c, p), toc: toc.length > 1 ? `<p>Bu sayfada</p><ul>${toc.map((h) => `<li><a href="#${h.id}">${esc(h.text)}</a></li>`).join("")}</ul>` : "", body, embeds: embedsOf(r.html) }));
        });
      }
    }
  }

  for (const p of model.paths) {
    const r = md(p.body);
    put(p.url, layout({ url: p.url, title: p.title, description: p.summary, crumbs: [["learn", "/"], ["Yollar", "/#yollar"], [p.title]], embeds: embedsOf(r.html),
      body: `<p class="meta">${levelTag(p.level)}</p><h1>${esc(p.title)}</h1>${p.summary ? `<p class="lede">${esc(p.summary)}</p>` : ""}<div class="prose">${r.html}</div>
<ol class="path-steps">${p.courses.map((c) => `<li>${courseCard(c, { withField: true })}</li>`).join("")}</ol>` }));
  }

  out.set("/404.html", layout({ url: "/404.html", title: "Sayfa bulunamadı", body: `<h1>Sayfa bulunamadı</h1><p class="lede">Aradığınız sayfa taşınmış ya da hiç olmamış olabilir.</p><p><a class="btn" href="/">Alanlara dön</a></p>` }));
  return out;
}

function kindsExplainer() {
  return `<section class="kinds-explainer"><h2 class="section">Her eğitimde dört bölüm</h2><div class="quadrants compact">`
    + KINDS.map((k) => `<div class="quadrant kind-${k.key}"><h3>${k.label}</h3><p class="axis">${k.axis}</p><p class="desc">${k.desc}</p></div>`).join("") + `</div></section>`;
}

// every link to a page of the site must reach one (and its #part, a heading or an element of it)
export function checkLinks(out) {
  const ids = new Map([...out].map(([u, h]) => [u, new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
  const bad = [];
  for (const [url, html] of out) {
    for (const m of html.matchAll(/<a\s[^>]*href="([^"]+)"/g)) {
      const href = m[1].replace(/&amp;/g, "&");
      if (/^(https?:|mailto:|data:)/.test(href)) continue;
      const u = new URL(href, SITE + url);
      if (u.origin !== SITE) continue;
      let path = u.pathname;
      if (!ids.has(path) && ids.has(path + "/")) path += "/";
      if (!ids.has(path)) { bad.push(`${url}: ${href} (sayfa yok)`); continue; }
      const hash = decodeURIComponent(u.hash.slice(1));
      if (hash && !ids.get(path).has(hash)) bad.push(`${url}: ${href} (#${hash} yok)`);
    }
  }
  return bad;
}

export function build({ out = OUT, content = CONTENT } = {}) {
  const model = load(content);
  const pages = render(model);
  const bad = checkLinks(pages);
  if (bad.length) fail("kırık bağlantılar:\n  " + bad.join("\n  "));
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  cpSync(join(ROOT, "site"), out, { recursive: true });
  for (const [url, html] of pages) {
    const file = url.endsWith("/") ? join(out, url, "index.html") : join(out, url);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
  }
  return { model, pages };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const once = () => {
    const t = Date.now();
    try {
      const { model, pages } = build();
      console.log(`learn: ${pages.size} sayfa (${model.fields.length} alan, ${model.courses.size} eğitim, ${model.pages.length} ders sayfası) -> ${relative(process.cwd(), OUT) || "."} (${Date.now() - t} ms)${DEV ? " [yerel gömmeler]" : ""}`);
      return true;
    } catch (e) { console.error("learn: " + e.message); return false; }
  };
  const ok = once();
  if (args.includes("--watch")) {
    let timer = null;
    for (const d of [CONTENT, join(ROOT, "site")]) watch(d, { recursive: true }, () => { clearTimeout(timer); timer = setTimeout(once, 80); });
    console.log("learn: değişiklikler izleniyor (Ctrl+C)");
  } else if (!ok) process.exit(1);
}
