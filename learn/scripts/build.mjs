// learn.compu.tr: builds the site (learn/public/) from the lessons in learn/content/ and the files of
// learn/site/, in Turkish (/) and in English (/en/). No dependency but Node.
//
//   node learn/scripts/build.mjs            the site, with the embeds of ide.compu.tr and 3d.compu.tr
//   node learn/scripts/build.mjs --dev      the embeds of the local servers (IDE :8092, 3D :8095)
//   node learn/scripts/build.mjs --watch    again on every change (with --dev for local work)
//   --out <dir>, --content <dir>            somewhere else than learn/public, learn/content (the tests)
//
// The content (learn/README.md tells authors more):
//   content/<alan>/_alan.md                      a field (bilgisayar-bilimleri, mimarlik, ...)
//   content/<alan>/<egitim>/_egitim.md           a course in it: level, prerequisites (any field)
//   content/<alan>/<egitim>/<tur>/NN-<ad>.md     a page; <tur> is one of Diátaxis' four kinds:
//       ogretici (tutorials), nasil (how-to guides), basvuru (reference), aciklama (explanation)
//   content/_yollar/<yol>.md                     a path: courses, of any fields, in an order
// Each file may have an English twin beside it, <name>.en.md (its own title, summary, text and, with
// slug:, its own address). A page with no twin is shown on the English site in Turkish, with a note.
// Links are written to the Turkish pages (~/aciklama/borular, /bilgisayar-bilimleri/...): on an English
// page they lead to the English ones. The build stops on a broken link, an unknown prerequisite or
// level, a page outside the four kinds, or two pages at one address.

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
export const LANGS = ["tr", "en"];
const PREFIX = { tr: "", en: "/en" };

// Diátaxis: what each kind of page is for (tutorials and how-to guides are for doing, reference and
// explanation for knowing; tutorials and explanation serve study, how-to guides and reference work)
export const KINDS = [
  { key: "ogretici", seg: { tr: "ogretici", en: "tutorials" },
    tr: { label: "Öğreticiler", one: "Öğretici", axis: "Öğrenirken · yaparak", desc: "Adım adım, yaparak öğrenin. Baştan sona sırayla izlenir; her adımda ne olacağını görürsünüz." },
    en: { label: "Tutorials", one: "Tutorial", axis: "Studying · doing", desc: "Learn by doing, step by step. Followed in order from start to end; at every step you see what will happen." } },
  { key: "nasil", seg: { tr: "nasil", en: "how-to" },
    tr: { label: "Nasıl yapılır", one: "Nasıl yapılır", axis: "Çalışırken · yaparak", desc: "Belli bir işi bitirmek için kısa tarifler. Temelleri bildiğinizi varsayar." },
    en: { label: "How-to guides", one: "How-to guide", axis: "Working · doing", desc: "Short recipes that get one job done. They assume you know the basics." } },
  { key: "basvuru", seg: { tr: "basvuru", en: "reference" },
    tr: { label: "Başvuru", one: "Başvuru", axis: "Çalışırken · bilgi", desc: "Komutların, söz diziminin, ölçülerin ve kuralların eksiksiz ve kuru tarifi. Bakıp dönmek için." },
    en: { label: "Reference", one: "Reference", axis: "Working · knowing", desc: "Commands, syntax, sizes and rules, complete and plain. To look something up and go back." } },
  { key: "aciklama", seg: { tr: "aciklama", en: "explanation" },
    tr: { label: "Açıklamalar", one: "Açıklama", axis: "Öğrenirken · kavrayış", desc: "Kavramların arkasındaki neden ve nasıl. Okuyup anlamak, bağlamı görmek için." },
    en: { label: "Explanation", one: "Explanation", axis: "Studying · understanding", desc: "The why and how behind the ideas. To read, understand and see the context." } },
];
export const LEVELS = { baslangic: { tr: "Başlangıç", en: "Beginner" }, orta: { tr: "Orta", en: "Intermediate" }, ileri: { tr: "İleri", en: "Advanced" }, uzman: { tr: "Uzman", en: "Expert" } };
const TOOLS = { ide: { tr: "Java/C editörü", en: "Java/C editor" }, terminal: { tr: "Terminal", en: "Terminal" }, "3d": { tr: "3B modelleme", en: "3D modelling" } };

// the words of the pages around the lessons
const S = {
  tr: {
    siteTitle: "learn.compu.tr · tarayıcıda, kurulumsuz öğrenin", fields: "Alanlar", paths: "Yollar", howToUse: "Nasıl kullanılır", here: "Konum", site: "Site",
    foot: "learn.compu.tr: compu.tr'nin araçlarıyla, tarayıcıda öğrenin.", ide: "IDE", d3: "3B", otherLang: "English", otherShort: "EN", theme: "Temayı değiştir",
    heroTitle: "Tarayıcıda, kurulumsuz, yaparak öğrenin.",
    heroText: "Her ders gerçek bir araçla gelir: Java ve C editörü, Unix terminali, 3B modelleme. Kodu ve modeli sayfada yazar, kurarsınız; alıştırmalar kendi kendini denetler.",
    homeDesc: "Bilgisayar bilimlerinden mimarlığa: tarayıcıda çalışan editör, terminal ve 3B araçla, kurulumsuz ve kendi hızınızda öğrenin.",
    pathsLede: "Bir uzmanlığa giden, alanlar arası eğitim dizileri.", nCourses: (n) => `${n} eğitim`,
    nPages: (t, n) => `${t} öğretici · ${n} sayfa`, fourParts: "Her eğitimde dört bölüm", before: "Önce", after: "Bu eğitimden sonra",
    start: "Başla", noPages: "Henüz sayfa yok.", noPagesKind: "Bu bölümde henüz sayfa yok.", onPage: "Bu sayfada", hideNav: "Menüyü gizle", showNav: "Menüyü göster", prev: "Önceki", next: "Sonraki",
    backToCourse: "Eğitime dön", source: "Kaynak", markDone: "Tamamladım", pagers: "Sayfalar", backHome: "Alanlara dön",
    notFound: "Sayfa bulunamadı", notFoundText: "Aradığınız sayfa taşınmış ya da hiç olmamış olabilir.", untranslated: "",
    howTitle: "Nasıl kullanılır",
    howLede: `Her eğitim, ne yapmak istediğinize göre dört bölüme ayrılır (<a href="https://diataxis.fr">Diátaxis</a>). Aradığınızı doğru bölümde ararsanız daha çabuk bulursunuz.`,
    howBody: (o) => `<h2>İlerlemeniz</h2>
<p>Hesap yok. Bitirdiğiniz öğreticiler ve çözdüğünüz alıştırmalar yalnızca bu tarayıcıda saklanır. Bir alıştırmayı doğru çözünce işaretlenir; alıştırması olmayan bir öğreticiyi sayfanın sonundaki düğmeyle bitmiş sayabilirsiniz.</p>
<p><button class="btn ghost" type="button" data-reset-progress>Bu tarayıcıdaki ilerlemeyi sil</button></p>
<h2>Araçlar</h2>
<ul><li><strong>Java/C editörü</strong> ve <strong>terminal</strong>: <a href="${o.ide}">ide.compu.tr</a>. Sayfadaki kodu "compu.tr'de aç" ile tam IDE'ye taşıyabilirsiniz.</li>
<li><strong>3B modelleme</strong>: <a href="${o["3d"]}">3d.compu.tr</a>. Bir sahneyi "3d.compu.tr'de aç" ile tam ekranda sürdürebilirsiniz.</li></ul>
<p>Terminaller ve programın klavyeden girdi beklemesi (<code>Scanner</code>, <code>scanf</code>) sayfanın içinde, güncel bütün tarayıcılarda çalışır.</p>`,
  },
  en: {
    siteTitle: "learn.compu.tr · learn in the browser, nothing to install", fields: "Fields", paths: "Paths", howToUse: "How to use", here: "You are here", site: "Site",
    foot: "learn.compu.tr: learn in the browser, with compu.tr's tools.", ide: "IDE", d3: "3D", otherLang: "Türkçe", otherShort: "TR", theme: "Switch theme",
    heroTitle: "Learn by doing, in the browser, with nothing to install.",
    heroText: "Every lesson comes with a real tool: a Java and C editor, a Unix terminal, 3D modelling. You write the code and build the model on the page; the exercises check themselves.",
    homeDesc: "From computer science to architecture: learn at your own pace with an editor, a terminal and a 3D tool that run in the browser.",
    pathsLede: "Series of courses across fields that lead towards a speciality.", nCourses: (n) => `${n} course${n === 1 ? "" : "s"}`,
    nPages: (t, n) => `${t} tutorial${t === 1 ? "" : "s"} · ${n} page${n === 1 ? "" : "s"}`, fourParts: "Four parts in every course", before: "Before this", after: "After this course",
    start: "Start", noPages: "No pages yet.", noPagesKind: "No pages in this part yet.", onPage: "On this page", hideNav: "Hide the menu", showNav: "Show the menu", prev: "Previous", next: "Next",
    backToCourse: "Back to the course", source: "Source", markDone: "Mark as done", pagers: "Pages", backHome: "Back to the fields",
    notFound: "Page not found", notFoundText: "The page you are looking for may have moved, or never existed.",
    untranslated: "This page has not been translated into English yet; here it is in Turkish.",
    howTitle: "How to use",
    howLede: `Every course is split into four parts by what you want to do (<a href="https://diataxis.fr">Diátaxis</a>). Look in the right part and you find what you need sooner.`,
    howBody: (o) => `<h2>Your progress</h2>
<p>There is no account. The tutorials you finish and the exercises you solve are kept in this browser only. An exercise is marked when you solve it; a tutorial with no exercise can be marked as done with the button at its end.</p>
<p><button class="btn ghost" type="button" data-reset-progress>Delete the progress kept in this browser</button></p>
<h2>The tools</h2>
<ul><li>The <strong>Java/C editor</strong> and the <strong>terminal</strong>: <a href="${o.ide}">ide.compu.tr</a>. "Open in compu.tr" takes the code on the page to the full IDE.</li>
<li><strong>3D modelling</strong>: <a href="${o["3d"]}">3d.compu.tr</a>. "Open in 3d.compu.tr" goes on with a scene full screen.</li></ul>
<p>The terminals, and programs that wait for keyboard input (<code>Scanner</code>, <code>scanf</code>), run inside the page in every current browser.</p>`,
  },
};

const read = (p) => readFileSync(p, "utf8");
const dirs = (p) => (existsSync(p) ? readdirSync(p).filter((n) => !n.startsWith(".") && !n.startsWith("_") && statSync(join(p, n)).isDirectory()).sort() : []);
const fail = (msg) => { throw new Error(msg); };
// the title (or anything else) of an entity in a language: its English text, else the Turkish one
const T = (e, lang) => e.txt[lang] || e.txt.tr;
const ordered = (list) => list.sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.txt.tr.title.localeCompare(b.txt.tr.title, "tr"));
// courses in a field and paths go from beginner to expert; their order sorts those of one level
const rank = (x) => { const i = Object.keys(LEVELS).indexOf(x.level); return i < 0 ? 99 : i; };
const byLevel = (list) => ordered(list).sort((a, b) => rank(a) - rank(b));

// a file and its English twin -> { meta (from the Turkish file), txt: { tr, en|null } }
function readPair(file) {
  const { data, body } = parseFrontMatter(read(file));
  const enFile = file.replace(/\.md$/, ".en.md");
  let en = null;
  if (existsSync(enFile)) { const e = parseFrontMatter(read(enFile)); en = { ...e.data, body: e.body, src: relative(ROOT, enFile) }; }
  return { data, txt: { tr: { ...data, body, src: relative(ROOT, file) }, en } };
}
const slugOf = (txt, lang, fallback) => (lang === "en" && txt.en && txt.en.slug) || fallback;

// ---------------------------------------------------------------------------------------------- model
export function load(content = CONTENT) {
  const fields = [], courses = new Map(), pages = [];
  for (const f of dirs(content)) {
    const fp = join(content, f, "_alan.md");
    if (!existsSync(fp)) fail(`${relative(ROOT, join(content, f))}: _alan.md yok`);
    const { data, txt } = readPair(fp);
    txt.tr.title = txt.tr.title || f;
    const field = { id: f, order: data.order, txt, courses: [], seg: { tr: f, en: slugOf(txt, "en", f) } };
    field.urls = Object.fromEntries(LANGS.map((l) => [l, `${PREFIX[l]}/${field.seg[l]}/`]));
    fields.push(field);
    for (const c of dirs(join(content, f))) {
      const cp = join(content, f, c, "_egitim.md");
      if (!existsSync(cp)) fail(`${relative(ROOT, join(content, f, c))}: _egitim.md yok`);
      const { data: cd, txt: ct } = readPair(cp);
      if (cd.level && !LEVELS[cd.level]) fail(`${relative(ROOT, cp)}: bilinmeyen düzey "${cd.level}" (${Object.keys(LEVELS).join(", ")})`);
      ct.tr.title = ct.tr.title || c;
      const course = { id: `${f}/${c}`, field, level: cd.level, order: cd.order, txt: ct,
        requires: [].concat(cd.requires || []), tools: [].concat(cd.tools || []), kinds: {} };
      course.urls = Object.fromEntries(LANGS.map((l) => [l, `${field.urls[l]}${slugOf(ct, l, c)}/`]));
      for (const k of KINDS) course.kinds[k.key] = [];
      for (const k of dirs(join(content, f, c))) {
        const kind = KINDS.find((x) => x.key === k);
        if (!kind) fail(`${relative(ROOT, join(content, f, c, k))}: Diátaxis türü değil (${KINDS.map((x) => x.key).join(", ")})`);
        for (const file of readdirSync(join(content, f, c, k)).filter((n) => n.endsWith(".md") && !n.endsWith(".en.md")).sort()) {
          const m = /^(?:(\d+)-)?(.+)\.md$/.exec(file);
          const { data: pd, txt: pt } = readPair(join(content, f, c, k, file));
          pt.tr.title = pt.tr.title || m[2];
          const page = { kind, course, slug: m[2], order: pd.order ?? (m[1] ? Number(m[1]) : 999), txt: pt };
          page.urls = Object.fromEntries(LANGS.map((l) => [l, `${course.urls[l]}${kind.seg[l]}/${slugOf(pt, l, m[2])}/`]));
          course.kinds[k].push(page);
          pages.push(page);
        }
        ordered(course.kinds[k]);
      }
      field.courses.push(course);
      courses.set(course.id, course);
    }
    byLevel(field.courses);
  }
  ordered(fields);
  for (const c of courses.values()) for (const r of c.requires) if (!courses.has(r)) fail(`${c.id}: önkoşul "${r}" diye bir eğitim yok`);
  const paths = [];
  const pdir = join(content, "_yollar");
  if (existsSync(pdir)) for (const file of readdirSync(pdir).filter((n) => n.endsWith(".md") && !n.endsWith(".en.md")).sort()) {
    const { data, txt } = readPair(join(pdir, file));
    const slug = file.replace(/\.md$/, "");
    txt.tr.title = txt.tr.title || slug;
    const list = [].concat(data.courses || []).map((id) => courses.get(id) || fail(`_yollar/${file}: "${id}" diye bir eğitim yok`));
    const path = { slug, level: data.level, order: data.order, txt, courses: list };
    path.urls = { tr: `/yollar/${slug}/`, en: `/en/paths/${slugOf(txt, "en", slug)}/` };
    paths.push(path);
  }
  byLevel(paths);
  return { fields, courses, pages, paths };
}

// ------------------------------------------------------------------------------------------- template
const mark = markSVG("learn", { size: 26 });
let hasPaths = true; // the menu links to the paths only when there are some (render sets it)
const levelTag = (l, lang) => (l ? `<span class="level level-${l}">${LEVELS[l][lang]}</span>` : "");
const kindTag = (k, lang) => `<span class="kind kind-${k.key}">${k[lang].one}</span>`;
const home = (lang) => `${PREFIX[lang]}/`;
const howUrl = { tr: "/nasil-kullanilir/", en: "/en/how-to-use/" };

function layout({ lang, title, description = "", urls, crumbs = [], body, aside = "", toc = "", embeds = {}, cls = "", head = "" }) {
  const s = S[lang], other = lang === "tr" ? "en" : "tr", url = urls[lang];
  const full = title ? `${title} · learn.compu.tr` : s.siteTitle;
  const crumb = crumbs.length ? `<nav class="crumbs" aria-label="${s.here}">${crumbs.map(([t, u]) => (u ? `<a href="${u}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`)).join('<span class="sep">/</span>')}</nav>` : "";
  const alt = LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}${urls[l]}">`).join("\n");
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(full)}</title>
${description ? `<meta name="description" content="${esc(description)}">\n` : ""}<meta name="color-scheme" content="light dark">
<link rel="canonical" href="${SITE}${url}">
${alt}
<link rel="alternate" hreflang="x-default" href="${SITE}${urls.tr}">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css">
<script>try { var t = localStorage.getItem("computr:theme"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; if (localStorage.getItem("learn:nav") === "hidden") document.documentElement.classList.add("nav-hidden"); } catch (e) { }</script>
${head}</head>
<body class="${cls}">
<header class="top"><div class="wrap">
  <a class="brand" href="${home(lang)}" aria-label="learn.compu.tr">${mark}<span>learn<span class="tld">.compu.tr</span></span></a>
  <nav class="main-nav" aria-label="${s.site}"><a href="${home(lang)}#alanlar">${s.fields}</a>${hasPaths ? `<a href="${home(lang)}#yollar">${s.paths}</a>` : ""}<a href="${howUrl[lang]}">${s.howToUse}</a></nav>
  <button class="theme-toggle" type="button" data-theme-toggle aria-label="${s.theme}" title="${s.theme}">◐</button>
  <a class="lang-switch" href="${urls[other]}" hreflang="${other}" lang="${other}" data-set-lang="${other}" title="${s.otherLang}">${s.otherShort}</a>
</div></header>
<div class="wrap page">
${aside ? `<div class="crumb-row"><button class="nav-toggle" type="button" data-nav-toggle data-hide="${s.hideNav}" data-show="${s.showNav}" aria-label="${s.hideNav}" title="${s.hideNav}" aria-expanded="true"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="2.5" width="13" height="11" rx="2" fill="none" stroke="currentColor"/><path d="M6 3v10" stroke="currentColor"/></svg></button>${crumb}</div>` : crumb}
<div class="cols${aside ? " has-aside" : ""}${toc ? " has-toc" : ""}">
${aside ? `<aside class="side">${aside}</aside>\n` : ""}<main id="icerik">
${body}
</main>
${toc ? `<nav class="toc" aria-label="${s.onPage}">${toc}</nav>\n` : ""}</div>
</div>
<footer class="foot"><div class="wrap">
  <span>${s.foot}</span>
  <a href="https://compu.tr">compu.tr</a><a href="${ORIGINS.ide}">${s.ide}</a><a href="${ORIGINS["3d"]}">${s.d3}</a><a href="https://diataxis.fr">Diátaxis</a>
</div></footer>
<script src="/learn.js"></script>
${embeds.stepper ? `<script src="/stepper.js" defer></script>\n` : ""}${embeds.ide ? `<script src="${ORIGINS.ide}/embed.js" async></script>\n` : ""}${embeds["3d"] ? `<script src="${ORIGINS["3d"]}/embed.js" async></script>\n` : ""}</body>
</html>
`;
}

// a course's menu: the four kinds and their pages (tutorials numbered, with the reader's progress)
function courseNav(course, current, lang) {
  let h = `<a class="side-course" href="${course.urls[lang]}">${esc(T(course, lang).title)}</a>`;
  for (const k of KINDS) {
    const list = course.kinds[k.key];
    if (!list.length) continue;
    h += `<div class="side-kind"><a class="side-head kind-${k.key}" href="${course.urls[lang]}${k.seg[lang]}/">${k[lang].label}</a><ol class="${k.key === "ogretici" ? "steps" : ""}">`
      + list.map((p) => `<li><a href="${p.urls[lang]}" data-progress="${p.urls.tr}"${p === current ? ' aria-current="page"' : ""}>${esc(T(p, lang).title)}</a></li>`).join("")
      + `</ol></div>`;
  }
  return h;
}

// how many of a course's tutorials the reader has done (learn.js fills it in). Progress is kept by the
// Turkish address, so that it is one in both languages.
const bar = (c, cls = "") => `<span class="bar${cls ? " " + cls : ""}" data-tutorials="${c.kinds.ogretici.map((p) => p.urls.tr).join(" ")}" hidden><i></i></span>`;
const pathTutorials = (p) => p.courses.flatMap((c) => c.kinds.ogretici.map((pg) => pg.urls.tr)).join(" ");

function pageList(list, lang, { numbered = false } = {}) {
  return `<ol class="pages${numbered ? " numbered" : ""}">` + list.map((p) => { const t = T(p, lang); return `<li><a href="${p.urls[lang]}" data-progress="${p.urls.tr}"><span class="t">${esc(t.title)}</span>`
    + `${t.summary ? `<span class="s">${esc(t.summary)}</span>` : ""}${t.time ? `<span class="time">${esc(t.time)}</span>` : ""}</a></li>`; }).join("") + `</ol>`;
}

function courseCard(c, lang, { withField = false } = {}) {
  const n = KINDS.reduce((s, k) => s + c.kinds[k.key].length, 0), t = T(c, lang);
  return `<a class="card course" href="${c.urls[lang]}" data-course="${c.id}">
  <span class="meta">${withField ? `<span class="field-name">${esc(T(c.field, lang).title)}</span>` : ""}${levelTag(c.level, lang)}</span>
  <span class="t">${esc(t.title)}</span>
  ${t.summary ? `<span class="s">${esc(t.summary)}</span>` : ""}
  <span class="foot-meta">${S[lang].nPages(c.kinds.ogretici.length, n)}${c.tools.length ? " · " + c.tools.map((x) => (TOOLS[x] || { [lang]: x })[lang]).join(", ") : ""}</span>
  ${bar(c)}
</a>`;
}

// ------------------------------------------------------------------------------------------- pages
// A lesson with a tool on it (a 3D scene, an editor or a terminal) is laid out in two columns on a wide
// screen: the steps on the left, the tool beside them, kept in view while they scroll. Each scene takes the text from the first h2 after
// the scene before it (or the page's start) to the next one's; the text after it stays after it, so a
// narrow screen keeps the page's order.
export function stageOf(html) {
  const blocks = [...html.matchAll(/<div class="(?:compu3d|computr)"[\s\S]*?<\/div>|<pre class="computr"[\s\S]*?<\/pre>/g)];
  if (!blocks.length) return html;
  const starts = blocks.map((m, i) => {
    if (!i) return 0;
    const end = blocks[i - 1].index + blocks[i - 1][0].length, h = html.indexOf("<h2", end);
    return h >= 0 && h < m.index ? h : end;
  });
  return blocks.map((m, i) => {
    const end = i + 1 < blocks.length ? starts[i + 1] : html.length, b = m.index + m[0].length;
    return `<div class="duo"><div class="duo-pre">${html.slice(starts[i], m.index)}</div><div class="duo-stage">${m[0]}</div><div class="duo-post">${html.slice(b, end)}</div></div>`;
  }).join("");
}

// the exercises of a page's HTML, in order (learn.js counts them the same way): 3D blocks with checks,
// terminals with an expected output or file
export function exercisesOf(html) {
  const out = [];
  for (const m of html.matchAll(/<div class="(compu3d|computr)"[\s\S]*?<\/div>/g))
    if (m[1] === "compu3d" ? /data-check/.test(m[0]) : /data-expect/.test(m[0])) out.push(m[1]);
  return out;
}
// a page's Markdown in a language: ~/x/y (from the course's own root, to the Turkish page) and links to
// Turkish pages become links to the pages of this language. data-from="~/ogretici/x" on an exercise
// (start from the reader's work in that page's last exercise) becomes data-learn-from="<page>#<n>"
// (learn.js keeps the reader's work by page and exercise); data-from="previous" stays for the embeds.
function md(text, course, lang, toLang, lastExercise) {
  const r = markdown(text);
  // "~/ogretici/x" is a page of this course; "/alan/egitim/ogretici/x" (a Turkish address) one of another course
  if (course) r.html = r.html.replace(/data-from="(~\/|\/)([^"#]*)"/g, (_, at, p) => {
    const url = `${at === "/" ? "/" : course.urls.tr}${p.replace(/\/?$/, "/")}`, n = lastExercise ? lastExercise(url) : -1;
    if (n == null) fail(`data-from="${at}${p}": böyle bir sayfa yok`);
    if (n < 0) fail(`data-from="${at}${p}": o sayfada alıştırma yok`);
    return `data-learn-from="${url}#${n}"`;
  });
  if (course) r.html = r.html.replace(/href="~\/([^"#]*)(#[^"]*)?"/g, (_, p, h) => `href="${course.urls.tr}${p.replace(/\/?$/, p ? "/" : "")}${h || ""}"`);
  r.html = r.html.replace(/href="(\/[^"#]*)(#[^"]*)?"/g, (all, p, h) => { const u = toLang(p, lang); return u ? `href="${u}${h || ""}"` : all; });
  return r;
}
const embedsOf = (html) => ({ ide: /class="computr"/.test(html), "3d": /class="compu3d"/.test(html), stepper: /class="stepper"/.test(html) });

export function render(model) {
  const out = new Map();
  const put = (url, html) => { if (out.has(url)) fail(`iki sayfa aynı adreste: ${url} (slug:)`); out.set(url, html); };
  hasPaths = model.paths.length > 0;
  // every Turkish address -> its address in each language (for the links in the lessons)
  const map = new Map();
  const add = (urls) => map.set(urls.tr, urls);
  add({ tr: "/", en: "/en/" });
  add(howUrl);
  for (const f of model.fields) {
    add(f.urls);
    for (const c of f.courses) {
      add(c.urls);
      for (const k of KINDS) { add({ tr: `${c.urls.tr}${k.seg.tr}/`, en: `${c.urls.en}${k.seg.en}/` }); for (const p of c.kinds[k.key]) add(p.urls); }
    }
  }
  for (const p of model.paths) add(p.urls);
  const toLang = (p, lang) => { const u = map.get(p) || map.get(p + "/"); return u ? u[lang] : null; };
  // a lesson page's last exercise (by its Turkish text), or null for no such page
  const byUrl = new Map(model.pages.map((p) => [p.urls.tr, p]));
  const lastExercise = (url) => { const p = byUrl.get(url); return p ? exercisesOf(markdown(p.txt.tr.body).html).length - 1 : null; };

  for (const lang of LANGS) {
    const s = S[lang], root = ["learn", home(lang)];
    const kindsExplainer = `<section class="kinds-explainer"><h2 class="section">${s.fourParts}</h2><div class="quadrants compact">`
      + KINDS.map((k) => `<div class="quadrant kind-${k.key}"><h3>${k[lang].label}</h3><p class="axis">${k[lang].axis}</p><p class="desc">${k[lang].desc}</p></div>`).join("") + `</div></section>`;

    // the front page: the fields, the paths, how the pages are organised. The Turkish one sends a
    // reader who chose English (here or on compu.tr) to the English one.
    put(home(lang), layout({ lang, urls: { tr: "/", en: "/en/" }, cls: "home", description: s.homeDesc,
      head: lang === "tr" ? `<script>try { if (localStorage.getItem("computr:ui-lang") === "en" && !/[?&]lang=tr\\b/.test(location.search)) location.replace("/en/"); } catch (e) { }</script>\n` : "",
      body: `<section class="hero"><h1>${s.heroTitle}</h1><p>${s.heroText}</p></section>
<section id="alanlar"><h2 class="section">${s.fields}</h2><div class="grid">`
        + model.fields.map((f) => { const t = T(f, lang); return `<a class="card field" href="${f.urls[lang]}"><span class="t">${esc(t.title)}</span>${t.summary ? `<span class="s">${esc(t.summary)}</span>` : ""}`
          + `<span class="foot-meta">${s.nCourses(f.courses.length)}</span></a>`; }).join("")
        + `</div></section>`
        + (model.paths.length ? `<section id="yollar"><h2 class="section">${s.paths}</h2><p class="lede">${s.pathsLede}</p><div class="grid">`
          + model.paths.map((p) => { const t = T(p, lang); return `<a class="card path" href="${p.urls[lang]}"><span class="meta">${levelTag(p.level, lang)}</span><span class="t">${esc(t.title)}</span>${t.summary ? `<span class="s">${esc(t.summary)}</span>` : ""}`
            + `<span class="foot-meta">${s.nCourses(p.courses.length)} · ${[...new Set(p.courses.map((c) => T(c.field, lang).title))].join(", ")}</span>`
            + `<span class="bar" data-tutorials="${pathTutorials(p)}" hidden><i></i></span></a>`; }).join("") + `</div></section>` : "")
        + kindsExplainer }));

    put(howUrl[lang], layout({ lang, urls: howUrl, title: s.howTitle, crumbs: [root, [s.howTitle]],
      body: `<h1>${s.howTitle}</h1>\n<p class="lede">${s.howLede}</p>\n${kindsExplainer}\n${s.howBody(ORIGINS)}` }));

    // a page's text in this language, or the Turkish one with a note
    const note = (e) => (lang !== "tr" && !e.txt[lang] && s.untranslated ? `<p class="untranslated" lang="${lang}">${s.untranslated}</p>` : "");
    const langAttr = (e) => (lang !== "tr" && !e.txt[lang] ? ` lang="tr"` : "");

    for (const f of model.fields) {
      const ft = T(f, lang), r = md(ft.body, null, lang, toLang);
      const byLevel = Object.keys(LEVELS).map((l) => [l, f.courses.filter((c) => (c.level || "baslangic") === l)]).filter(([, l]) => l.length);
      put(f.urls[lang], layout({ lang, urls: f.urls, title: ft.title, description: ft.summary, crumbs: [root, [ft.title]], embeds: embedsOf(r.html),
        body: `${note(f)}<div${langAttr(f)}><h1>${esc(ft.title)}</h1>${ft.summary ? `<p class="lede">${esc(ft.summary)}</p>` : ""}<div class="prose">${r.html}</div></div>`
          + byLevel.map(([l, list]) => `<h2 class="section">${LEVELS[l][lang]}</h2><div class="grid">${list.map((c) => courseCard(c, lang)).join("")}</div>`).join("") }));

      for (const c of f.courses) {
        const ct = T(c, lang), r = md(ct.body, c, lang, toLang);
        const req = c.requires.map((id) => model.courses.get(id));
        const usedBy = [...model.courses.values()].filter((x) => x.requires.includes(c.id));
        const first = c.kinds.ogretici[0];
        const crumbsC = [root, [ft.title, f.urls[lang]]];
        const body = `${note(c)}<header class="course-head"${langAttr(c)}><p class="meta">${levelTag(c.level, lang)}${c.tools.map((t) => `<span class="tool">${(TOOLS[t] || { [lang]: t })[lang]}</span>`).join("")}</p>
<h1>${esc(ct.title)}</h1>${ct.summary ? `<p class="lede">${esc(ct.summary)}</p>` : ""}
${first ? `<p class="actions"><a class="btn" href="${first.urls[lang]}" data-start="${c.id}">${s.start}: ${esc(T(first, lang).title)}</a>${bar(c, "wide")}</p>` : ""}</header>
${req.length ? `<p class="requires">${s.before}: ${req.map((x) => `<a href="${x.urls[lang]}">${esc(T(x, lang).title)}</a>${x.field !== c.field ? ` <span class="muted">(${esc(T(x.field, lang).title)})</span>` : ""}`).join(", ")}</p>` : ""}
<div class="prose"${langAttr(c)}>${r.html}</div>
<div class="quadrants">${KINDS.map((k) => `<section class="quadrant kind-${k.key}"><h2><a href="${c.urls[lang]}${k.seg[lang]}/">${k[lang].label}</a></h2><p class="axis">${k[lang].axis}</p><p class="desc">${k[lang].desc}</p>`
          + (c.kinds[k.key].length ? pageList(c.kinds[k.key], lang, { numbered: k.key === "ogretici" }) : `<p class="empty">${s.noPages}</p>`) + `</section>`).join("")}</div>
${usedBy.length ? `<p class="requires">${s.after}: ${usedBy.map((x) => `<a href="${x.urls[lang]}">${esc(T(x, lang).title)}</a>`).join(", ")}</p>` : ""}`;
        put(c.urls[lang], layout({ lang, urls: c.urls, title: ct.title, description: ct.summary, crumbs: [...crumbsC, [ct.title]], body, embeds: embedsOf(r.html) }));

        for (const k of KINDS) {
          const list = c.kinds[k.key], kl = k[lang];
          const kurls = { tr: `${c.urls.tr}${k.seg.tr}/`, en: `${c.urls.en}${k.seg.en}/` };
          put(kurls[lang], layout({ lang, urls: kurls, title: `${kl.label} · ${ct.title}`, crumbs: [...crumbsC, [ct.title, c.urls[lang]], [kl.label]],
            aside: courseNav(c, null, lang),
            body: `<p class="meta">${kindTag(k, lang)}</p><h1>${kl.label}</h1><p class="lede">${kl.desc}</p>` + (list.length ? pageList(list, lang, { numbered: k.key === "ogretici" }) : `<p class="empty">${s.noPagesKind}</p>`) }));
          list.forEach((p, i) => {
            const pt = T(p, lang), r = md(pt.body, c, lang, toLang, lastExercise);
            const prev = list[i - 1], next = list[i + 1];
            const toc = r.headings.filter((h) => h.level === 2);
            const tutorial = k.key === "ogretici", staged = /class="(compu3d|computr)"/.test(r.html);
            const body = `${note(p)}<article class="lesson kind-${k.key}" data-page="${p.urls.tr}"${tutorial ? ` data-tutorial` : ""}${langAttr(p)}>
<header><p class="meta">${kindTag(k, lang)}${pt.time ? `<span class="time">${esc(pt.time)}</span>` : ""}${tutorial ? `<span class="step">${i + 1} / ${list.length}</span>` : ""}</p>
<h1>${esc(pt.title)}</h1>${pt.summary ? `<p class="lede">${esc(pt.summary)}</p>` : ""}</header>
<div class="prose">${staged ? stageOf(r.html) : r.html}</div>
${tutorial ? `<div class="done-box" data-done-box hidden><p data-done-text></p><button class="btn ghost" type="button" data-mark-done>${s.markDone}</button></div>` : ""}
<nav class="pager" aria-label="${s.pagers}">${prev ? `<a class="prev" href="${prev.urls[lang]}"><span>${s.prev}</span>${esc(T(prev, lang).title)}</a>` : "<span></span>"}${next ? `<a class="next" href="${next.urls[lang]}"><span>${s.next}</span>${esc(T(next, lang).title)}</a>` : `<a class="next" href="${c.urls[lang]}"><span>${s.backToCourse}</span>${esc(ct.title)}</a>`}</nav>
<p class="source">${s.source}: <code>${esc(pt.src)}</code></p>
</article>`;
            put(p.urls[lang], layout({ lang, urls: p.urls, title: `${pt.title} · ${ct.title}`, description: pt.summary, crumbs: [...crumbsC, [ct.title, c.urls[lang]], [kl.label, kurls[lang]]],
              aside: courseNav(c, p, lang), cls: staged ? "staged" : "", toc: !staged && toc.length > 1 ? `<p>${s.onPage}</p><ul>${toc.map((h) => `<li><a href="#${h.id}">${esc(h.text)}</a></li>`).join("")}</ul>` : "", body, embeds: embedsOf(r.html) }));
          });
        }
      }
    }

    for (const p of model.paths) {
      const t = T(p, lang), r = md(t.body, null, lang, toLang), pt = pathTutorials(p);
      put(p.urls[lang], layout({ lang, urls: p.urls, title: t.title, description: t.summary, crumbs: [root, [s.paths, `${home(lang)}#yollar`], [t.title]], embeds: embedsOf(r.html),
        body: `${note(p)}<div${langAttr(p)}><p class="meta">${levelTag(p.level, lang)}</p><h1>${esc(t.title)}</h1>${t.summary ? `<p class="lede">${esc(t.summary)}</p>` : ""}`
          + `<p class="path-progress" data-path-progress hidden><span class="bar wide" data-tutorials="${pt}"><i></i></span><span data-path-count></span></p>`
          + `<div class="prose">${r.html}</div></div>
<ol class="path-steps">${p.courses.map((c) => `<li>${courseCard(c, lang, { withField: true })}</li>`).join("")}</ol>` }));
    }
  }

  // one 404 page for both sites: the English text under /en/
  const nf = (l) => `<div data-l="${l}"><h1>${S[l].notFound}</h1><p class="lede">${S[l].notFoundText}</p><p><a class="btn" href="${home(l)}">${S[l].backHome}</a></p></div>`;
  out.set("/404.html", layout({ lang: "tr", urls: { tr: "/404.html", en: "/404.html" }, title: "404",
    head: `<script>if (location.pathname.indexOf("/en/") === 0) document.documentElement.lang = "en";</script>\n<style>html[lang="tr"] [data-l="en"], html[lang="en"] [data-l="tr"] { display: none; }</style>\n`,
    body: nf("tr") + nf("en") }));
  return out;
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

// a 3D scene a lesson loads (data-scene="/sahneler/x.tr.json") must be there
function checkScenes(out, site) {
  const bad = [];
  for (const [url, html] of out) for (const m of html.matchAll(/data-scene="(\/[^"]+)"/g)) if (!existsSync(join(site, m[1]))) bad.push(`${url}: ${m[1]} (sahne yok)`);
  return bad;
}

export function build({ out = OUT, content = CONTENT } = {}) {
  const model = load(content);
  const pages = render(model);
  const bad = [...checkLinks(pages), ...checkScenes(pages, join(ROOT, "site"))];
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
      const en = model.pages.filter((p) => p.txt.en).length;
      console.log(`learn: ${pages.size} sayfa (${model.fields.length} alan, ${model.courses.size} eğitim, ${model.pages.length} ders sayfası, ${en} İngilizce) -> ${relative(process.cwd(), OUT) || "."} (${Date.now() - t} ms)${DEV ? " [yerel gömmeler]" : ""}`);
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
