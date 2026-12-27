// learn.compu.tr's build: node --test learn/tests/
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { markdown, parseFrontMatter, slugify } from "../scripts/markdown.mjs";
import { build, load } from "../scripts/build.mjs";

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
    for (const c of model.courses.values()) assert.ok(pages.has(c.url), c.url);
    // a lesson with an exercise loads the embed of its tool, and only that one
    const cekit = readFileSync(join(out, "mimarlik/3b-modellemeye-giris/ogretici/cek-it/index.html"), "utf8");
    assert.match(cekit, /3d\.compu\.tr\/embed\.js/);
    assert.doesNotMatch(cekit, /ide\.compu\.tr\/embed\.js/);
    // the pages are isolated, so that the embedded terminals run in every browser
    assert.match(readFileSync(join(out, "_headers"), "utf8"), /Cross-Origin-Embedder-Policy: require-corp/);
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

test("pages are ordered by their number, slugs drop it", () => {
  const content = fixture({ "a/_alan.md": "", "a/b/_egitim.md": "", "a/b/ogretici/02-iki.md": "", "a/b/ogretici/01-bir.md": "", "a/b/ogretici/10-on.md": "" });
  try {
    const c = load(content).courses.get("a/b");
    assert.deepEqual(c.kinds.ogretici.map((p) => p.slug), ["bir", "iki", "on"]);
  } finally { rmSync(content, { recursive: true, force: true }); }
});
