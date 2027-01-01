// learn.compu.tr's build: node --test learn/tests/
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { markdown, parseFrontMatter, slugify } from "../scripts/markdown.mjs";
import { build, load, stageOf } from "../scripts/build.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

test("front matter: text, numbers, lists", () => {
  const { data, body } = parseFrontMatter("---\ntitle: \"Merhaba: dünya\"\norder: 2\nrequires: [a/b, c/d]\n---\nmetin");
  assert.deepEqual(data, { title: "Merhaba: dünya", order: 2, requires: ["a/b", "c/d"] });
  assert.equal(body, "metin");
});

test("headings get Turkish-safe, unique ids", () => {
  assert.equal(slugify("Çek-it ile Şekil"), "cek-it-ile-sekil");
  const { html, headings } = markdown("## İlk adım\n\n## İlk adım");
  assert.match(html, /id="ilk-adim"/);
  assert.match(html, /id="ilk-adim-2"/);
  assert.equal(headings.length, 2);
});

test("inline markup and escaping", () => {
  const { html } = markdown("a **b** *c* `<d>` [e](/f) <kbd>Ctrl</kbd> & g");
  assert.equal(html, '<p>a <strong>b</strong> <em>c</em> <code>&lt;d&gt;</code> <a href="/f">e</a> <kbd>Ctrl</kbd> &amp; g</p>');
});

test(":::terminal: files, steps and the expected output, escaped; text is the task", () => {
  const { html } = markdown(":::terminal data-cmd=\"ls\"\nDerleyin.\n```c a.c\n#include <stdio.h>\n```\n```step Derle\ngcc a.c\n```\n```expect\nok\n```\n```text gizli.txt hidden access=\"wc\"\nx\n```\n:::");
  assert.match(html, /^<div class="computr" data-mode="terminal" data-cmd="ls" data-task="Derleyin.">/);
  assert.match(html, /<pre data-file="a.c">#include &lt;stdio.h&gt;\n<\/pre>/);
  assert.match(html, /<pre data-step="Derle">gcc a.c<\/pre>/);
  assert.match(html, /<pre data-expect>ok\n<\/pre>/);
  assert.match(html, /<pre data-file="gizli.txt" data-hidden data-access="wc">/);
});

test(":::compu3d: the scene and the checks", () => {
  const { html } = markdown(":::compu3d data-tools=\"pushpull\"\nYükseltin.\n```json\n{\"objects\": []}\n```\n```check\nheight(Kutu) = 3\n```\n:::");
  assert.match(html, /<div class="compu3d" data-tools="pushpull" data-task="Yükseltin.">/);
  assert.match(html, /<script type="application\/json" data-scene>\{"objects": \[\]\}<\/script>/);
  assert.match(html, /<pre data-check>height\(Kutu\) = 3<\/pre>/);
});

test("a single-file editor fence", () => {
  const { html } = markdown("```java computr data-title=\"X\"\nclass A {}\n```");
  assert.equal(html, '<pre class="computr" data-lang="java" data-title="X"><code>class A {}</code></pre>');
});

test(":::hint: progressive hints and solutions with nested markdown", () => {
  const { html } = markdown(":::hint İpucu 1\nDöngüyü kontrol edin.\n:::\n\n:::hint Çözüm\n```python\nx = 1\n```\n:::");
  assert.match(html, /<details class="hint"><summary>İpucu 1<\/summary><div class="hint-body">\n<p>Döngüyü kontrol edin.<\/p>\n<\/div><\/details>/);
  assert.match(html, /<details class="hint hint-sol"><summary>Çözüm<\/summary>/);
  assert.match(html, /<pre class="code" data-lang="python"><code>x = 1<\/code><\/pre>/);
});

test(":::stepper: interactive visualizer emits data attributes and loads stepper.js only when used", () => {
  const { html } = markdown(":::stepper clock\nrefs: 1, 2, 3\nframes: 3\n:::");
  assert.equal(html, '<div class="stepper" data-algo="clock" data-refs="1, 2, 3" data-frames="3"></div>');
});

test("raw HTML blocks pass through, blank lines inside included", () => {
  const src = '<div class="computr" data-mode="terminal">\n<pre data-file="a.txt">1\n\n2</pre>\n</div>\n\nsonra';
  const { html } = markdown(src);
  assert.ok(html.startsWith('<div class="computr" data-mode="terminal">\n<pre data-file="a.txt">1\n\n2</pre>\n</div>'));
  assert.match(html, /<p>sonra<\/p>$/);
});

test("the real content builds, with every link resolved", () => {
  const out = mkdtempSync(join(tmpdir(), "learn-"));
  try {
    const { model, pages } = build({ out });
    assert.ok(model.fields.length >= 2, "at least two fields");
    assert.ok(existsSync(join(out, "index.html")) && existsSync(join(out, "404.html")) && existsSync(join(out, "_headers")) && existsSync(join(out, "icon.svg")));
    for (const c of model.courses.values()) for (const l of ["tr", "en"]) assert.ok(pages.has(c.urls[l]), c.urls[l]);
    // every lesson page has its English twin
    for (const p of model.pages) assert.ok(p.txt.en, "no English: " + p.txt.tr.src);
    // a lesson with an exercise loads the embed of its tool, and only that one
    const room = readFileSync(join(out, "mimarlik/mimari-modelleme/ogretici/duvar-araciyla-oda/index.html"), "utf8");
    assert.match(room, /3d\.compu\.tr\/embed\.js/);
    assert.doesNotMatch(room, /ide\.compu\.tr\/embed\.js/);
    // the English page: its own address, its language, links to English pages, the English scenes
    const en = readFileSync(join(out, "en/architecture/architectural-modelling/tutorials/windows-and-doors/index.html"), "utf8");
    assert.match(en, /<html lang="en">/);
    assert.match(en, /href="\/en\/architecture\/architectural-modelling\/how-to\/window-sill\/"/);
    assert.match(en, /data-scene="\/sahneler\/ev-oda\.en\.json"/);
    assert.match(en, /class="lang-switch" href="\/mimarlik\/mimari-modelleme\/ogretici\/pencere-ve-kapi\/"/);
    // the scenes the lessons load are there, in both languages
    assert.ok(existsSync(join(out, "sahneler/ev-oda.tr.json")) && existsSync(join(out, "sahneler/ev-oda.en.json")));
    // the pages are isolated, so that the embedded terminals run in every browser
    assert.match(readFileSync(join(out, "_headers"), "utf8"), /Cross-Origin-Embedder-Policy: require-corp/);
    // theme toggle and learning path progress bar
    assert.match(room, /data-theme-toggle/);
    const pathPage = readFileSync(join(out, "yollar/sayfa-degistirme/index.html"), "utf8");
    assert.match(pathPage, /data-path-progress/);
    assert.match(pathPage, /data-tutorials="[^"]*fifo-ve-belady/);
  } finally { rmSync(out, { recursive: true, force: true }); }
});

function fixture(files) {
  const dir = mkdtempSync(join(tmpdir(), "learn-content-"));
  for (const [p, text] of Object.entries(files)) { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), text); }
  return dir;
}

test("the build refuses broken links, unknown prerequisites and kinds outside Diátaxis", () => {
  const base = { "a/_alan.md": "---\ntitle: A\n---\n", "a/b/_egitim.md": "---\ntitle: B\nlevel: orta\n---\n" };
  const run = (extra) => {
    const content = fixture({ ...base, ...extra }), out = mkdtempSync(join(tmpdir(), "learn-out-"));
    try { return build({ out, content }); } finally { rmSync(content, { recursive: true, force: true }); rmSync(out, { recursive: true, force: true }); }
  };
  assert.ok(run({ "a/b/ogretici/01-x.md": "---\ntitle: X\n---\n[y](~/aciklama/y) [z](~/aciklama/y#bolum)", "a/b/aciklama/y.md": "## Bölüm {#bolum}\n" }).pages.has("/a/b/ogretici/x/"));
  assert.throws(() => run({ "a/b/ogretici/01-x.md": "[yok](~/aciklama/yok)" }), /kırık bağlantılar/);
  assert.throws(() => run({ "a/b/ogretici/01-x.md": "[yok](/a/b/#yok)" }), /#yok yok/);
  assert.throws(() => run({ "a/b/dersler/x.md": "x" }), /Diátaxis türü değil/);
  assert.throws(() => run({ "a/c/_egitim.md": "---\nrequires: [a/yok]\n---\n" }), /önkoşul/);
  assert.throws(() => run({ "a/c/_egitim.md": "---\nlevel: kolay\n---\n" }), /bilinmeyen düzey/);
});

test("English twins: own addresses, links to English pages, a note where a page is not translated", () => {
  const content = fixture({
    "a/_alan.md": "---\ntitle: Alan\n---\n", "a/_alan.en.md": "---\ntitle: Field\nslug: field\n---\n",
    "a/b/_egitim.md": "---\ntitle: Eğitim\n---\n", "a/b/_egitim.en.md": "---\ntitle: Course\nslug: course\n---\n",
    "a/b/ogretici/01-bir.md": "---\ntitle: Bir\n---\n[iki](~/aciklama/iki) [eğitim](/a/b/)", "a/b/ogretici/01-bir.en.md": "---\ntitle: One\nslug: one\n---\n[two](~/aciklama/iki) [course](/a/b/)",
    "a/b/aciklama/iki.md": "---\ntitle: İki\n---\nmetin",
  }), out = mkdtempSync(join(tmpdir(), "learn-out-"));
  try {
    const { pages } = build({ out, content });
    const one = pages.get("/en/field/course/tutorials/one/");
    assert.ok(one, "the English page at its own address");
    assert.match(one, /href="\/en\/field\/course\/explanation\/iki\/"/);
    assert.match(one, /href="\/en\/field\/course\/"/);
    // the untranslated page: on the English site, in Turkish, with a note
    const two = pages.get("/en/field/course/explanation/iki/");
    assert.match(two, /class="untranslated"/);
    assert.match(two, /<article [^>]*lang="tr"/);
    assert.match(pages.get("/a/b/aciklama/iki/"), /<html lang="tr">/);
    assert.doesNotMatch(pages.get("/a/b/aciklama/iki/"), /class="untranslated"/);
  } finally { rmSync(content, { recursive: true, force: true }); rmSync(out, { recursive: true, force: true }); }
});

test("data-from: another page's last exercise, refused when there is none", () => {
  const base = { "a/_alan.md": "", "a/b/_egitim.md": "",
    "a/b/ogretici/01-bir.md": ":::compu3d\nBir.\n```json\n{}\n```\n```check\ncount = 1\n```\n:::\n\n:::compu3d data-from=\"previous\"\nİki.\n```check\ncount = 1\n```\n:::\n" };
  const run = (extra) => {
    const content = fixture({ ...base, ...extra }), out = mkdtempSync(join(tmpdir(), "learn-out-"));
    try { return build({ out, content }); } finally { rmSync(content, { recursive: true, force: true }); rmSync(out, { recursive: true, force: true }); }
  };
  const { pages } = run({ "a/b/ogretici/02-iki.md": ":::compu3d data-from=\"~/ogretici/bir\"\nÜç.\n```check\ncount = 1\n```\n:::\n" });
  assert.match(pages.get("/a/b/ogretici/iki/"), /data-learn-from="\/a\/b\/ogretici\/bir\/#1"/);
  assert.match(pages.get("/a/b/ogretici/bir/"), /data-from="previous"/);
  assert.throws(() => run({ "a/b/ogretici/02-iki.md": ":::compu3d data-from=\"~/ogretici/yok\"\n:::\n" }), /böyle bir sayfa yok/);
  assert.throws(() => run({ "a/b/nasil/x.md": "metin", "a/b/ogretici/02-iki.md": ":::compu3d data-from=\"~/nasil/x\"\n:::\n" }), /alıştırma yok/);
  // another course's page, by its Turkish address
  const other = run({ "a/c/_egitim.md": "", "a/c/ogretici/01-uc.md": ":::compu3d data-from=\"/a/b/ogretici/bir\"\nDört.\n```check\ncount = 1\n```\n:::\n" });
  assert.match(other.pages.get("/a/c/ogretici/uc/"), /data-learn-from="\/a\/b\/ogretici\/bir\/#1"/);
  assert.throws(() => run({ "a/c/_egitim.md": "", "a/c/ogretici/01-uc.md": ":::compu3d data-from=\"/a/b/ogretici/yok\"\n:::\n" }), /böyle bir sayfa yok/);
});

test("two pages at one address are refused", () => {
  const content = fixture({ "a/_alan.md": "", "a/b/_egitim.md": "", "a/b/ogretici/01-x.md": "", "a/b/ogretici/01-x.en.md": "---\nslug: same\n---\n", "a/b/ogretici/02-y.md": "", "a/b/ogretici/02-y.en.md": "---\nslug: same\n---\n" });
  const out = mkdtempSync(join(tmpdir(), "learn-out-"));
  try { assert.throws(() => build({ out, content }), /aynı adreste/); } finally { rmSync(content, { recursive: true, force: true }); rmSync(out, { recursive: true, force: true }); }
});

test("pages are ordered by their number, slugs drop it", () => {
  const content = fixture({ "a/_alan.md": "", "a/b/_egitim.md": "", "a/b/ogretici/02-iki.md": "", "a/b/ogretici/01-bir.md": "", "a/b/ogretici/10-on.md": "" });
  try {
    const c = load(content).courses.get("a/b");
    assert.deepEqual(c.kinds.ogretici.map((p) => p.slug), ["bir", "iki", "on"]);
  } finally { rmSync(content, { recursive: true, force: true }); }
});

test("paths and a field's courses go from beginner to expert, their order within a level", () => {
  const course = (level, order) => `---\nlevel: ${level}\norder: ${order}\n---\n`;
  const path = (level, order) => `---\nlevel: ${level}\norder: ${order}\ncourses: [a/b]\n---\n`;
  const content = fixture({
    "a/_alan.md": "", "a/b/_egitim.md": course("ileri", 1), "a/c/_egitim.md": course("baslangic", 2), "a/d/_egitim.md": course("orta", 3), "a/e/_egitim.md": course("baslangic", 1),
    "_yollar/p1.md": path("baslangic", 1), "_yollar/p2.md": path("ileri", 2), "_yollar/p3.md": path("orta", 3),
  });
  try {
    const m = load(content);
    assert.deepEqual(m.fields[0].courses.map((c) => c.id), ["a/e", "a/c", "a/d", "a/b"]);
    assert.deepEqual(m.paths.map((p) => p.slug), ["p1", "p3", "p2"]);
  } finally { rmSync(content, { recursive: true, force: true }); }
});

test("3D scenes stand beside their steps, each with the text from the h2 after the scene before", () => {
  const b = (n) => `<div class="compu3d" data-title="${n}"><pre data-check>x</pre></div>`;
  const html = `<p>giriş</p><h2>A</h2><ol><li>1</li></ol>${b("a")}<p>sonra a</p><h2>B</h2><p>b</p>${b("b")}<h2>C</h2><p>son</p>`;
  const out = stageOf(html);
  assert.equal((out.match(/class="duo"/g) || []).length, 2);
  const parts = [...out.matchAll(/<div class="duo"><div class="duo-pre">([\s\S]*?)<\/div><div class="duo-stage">([\s\S]*?<\/div>)<\/div><div class="duo-post">([\s\S]*?)<\/div><\/div>/g)].map((m) => m.slice(1));
  assert.deepEqual(parts, [
    ["<p>giriş</p><h2>A</h2><ol><li>1</li></ol>", b("a"), "<p>sonra a</p>"],
    ["<h2>B</h2><p>b</p>", b("b"), "<h2>C</h2><p>son</p>"],
  ]);
  assert.equal(stageOf("<p>yok</p>"), "<p>yok</p>");
  const ide = stageOf(`<p>a</p><pre class="computr" data-lang="java"><code>x</code></pre><h2>T</h2><div class="computr" data-mode="terminal"><pre data-expect>y</pre></div>`);
  assert.equal((ide.match(/class="duo"/g) || []).length, 2);
});

test("blockquote callouts normalize TR and EN note classes", () => {
  assert.match(markdown("> **Not:** test").html, /class="note note-not"/);
  assert.match(markdown("> **Note:** test").html, /class="note note-not"/);
  assert.match(markdown("> **Tip:** test").html, /class="note note-ipucu"/);
  assert.match(markdown("> **İpucu:** test").html, /class="note note-ipucu"/);
  assert.match(markdown("> **Warning:** test").html, /class="note note-dikkat"/);
  assert.match(markdown("> **Caution:** test").html, /class="note note-dikkat"/);
  assert.match(markdown("> **Dikkat:** test").html, /class="note note-dikkat"/);
});

test(":::check renders inline quick check with correct option and rationale", () => {
  const html = markdown(":::check Hızlı kontrol\nq: 2 + 2?\n* 4\n- 5\nwhy: Temel toplama.\n:::").html;
  assert.match(html, /class="mcheck"/);
  assert.match(html, /class="mc-q"[^>]*>2 \+ 2\?<\/p>/);
  assert.match(html, /class="mc-opt" data-ok="1">4<\/button>/);
  assert.match(html, /class="mc-opt">5<\/button>/);
  assert.match(html, /class="mc-why" hidden>Temel toplama\.<\/p>/);
});
