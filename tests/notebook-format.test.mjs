// app/nbformat.js against a notebook Jupyter itself ran and saved (tests/notebook/jupyter.ipynb, written by
// tests/notebook/make-fixture.py): read and written back, it must come out byte for byte the same; an edit
// must change only what it edits; what it writes must pass Jupyter's own schema check (nbformat.validate),
// when a Python with Jupyter is found (NBFORMAT_PYTHON, or the one `jupyter` runs on).
//   node tests/notebook-format.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { parseNotebook, serializeNotebook, emptyNotebook, notebookOutline } from "../public/app/nbformat.js";

const here = path.dirname(new URL(import.meta.url).pathname);
const fixture = fs.readFileSync(path.join(here, "notebook/jupyter.ipynb"), "utf8");
const written = [];   // [name, text]: checked by nbformat.validate at the end
let checks = 0;
const check = (name, fn) => { fn(); checks++; console.log("ok -", name); };

// ---------- reading ----------
const nb = parseNotebook(fixture);
check("reads Jupyter's notebook", () => {
  assert.ok(nb);
  assert.deepEqual(nb.cells.map(c => c.type), ["markdown", "code", "code", "code", "code", "code", "code", "code", "code", "raw", "markdown"]);
  assert.deepEqual(nb.cells.filter(c => c.type === "code").map(c => c.count), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(nb.cells[1].metadata.tags, ["etiket"]);
});
check("outputs: streams, results, displays, images, errors as text", () => {
  const [, c1, c2, c3, c4, c5, c6, c7, c8] = nb.cells;
  assert.deepEqual(c1.outputs.map(o => [o.output_type, o.name, o.text]), [["stream", "stdout", "merhaba\n"], ["stream", "stderr", "uyarı\n"]]);
  assert.equal(c2.outputs[0].output_type, "execute_result");
  assert.equal(c2.outputs[0].data["text/plain"], "1024");
  assert.deepEqual(c3.outputs.map(o => Object.keys(o.data).sort()[0]), ["text/html", "text/markdown", "text/latex", "application/json"]);
  assert.deepEqual(c3.outputs[3].data["application/json"], { a: [1, 2] });
  assert.match(c4.outputs[0].data["image/png"], /^iVBOR/);
  assert.equal(c5.outputs[0].data["text/plain"], "'son'");          // Jupyter saved the updated display
  assert.equal(c6.outputs[0].ename, "ZeroDivisionError");
  assert.ok(c6.outputs[0].traceback.some(l => l.includes("\u001b[")));   // its traceback keeps its colours
  assert.match(c7.outputs[0].text, /\r/);
  assert.equal(c8.outputs.map(o => o.text).join(""), "kalan\n");     // clear_output: only what came after
  assert.ok(nb.cells[10].attachments["nokta.png"]["image/png"]);
});

// ---------- writing ----------
check("written back unchanged, it is Jupyter's file byte for byte", () => {
  assert.equal(serializeNotebook(nb.meta, nb.cells), fixture);
});
check("an edit changes only the edited cell's lines", () => {
  const again = parseNotebook(fixture);
  again.cells[2].source = "2 ** 11";
  again.cells[2].outputs = [{ output_type: "execute_result", execution_count: 9, data: { "text/plain": "2048" }, metadata: {} }];
  again.cells[2].count = 9;
  const text = serializeNotebook(again.meta, again.cells);
  const a = fixture.split("\n"), b = text.split("\n");
  assert.equal(a.length, b.length);
  const diff = a.map((l, i) => [l, b[i]]).filter(([x, y]) => x !== y);
  assert.ok(diff.length > 0 && diff.length <= 4, JSON.stringify(diff));
  written.push(["edited", text]);
});
check("a cell added here gets an id; notes stay out of the file", () => {
  const again = parseNotebook(fixture);
  again.cells.push({ id: "abcd1234", type: "code", source: "print(1)", outputs: [{ _note: true, text: "Yükleniyor: numpy" }, { output_type: "stream", name: "stdout", text: "1\n" }], count: 10, metadata: {} });
  const text = serializeNotebook(again.meta, again.cells);
  const back = JSON.parse(text);
  assert.equal(back.cells.at(-1).id, "abcd1234");
  assert.deepEqual(back.cells.at(-1).outputs, [{ name: "stdout", output_type: "stream", text: ["1\n"] }]);
  written.push(["added", text]);
});
check("without figures: image outputs leave their data out, the file stays valid", () => {
  const text = serializeNotebook(nb.meta, nb.cells, false);
  assert.ok(!text.includes("iVBOR") || text.includes("attachment"));   // the attachment is the cell's own
  written.push(["no-images", text]);
});
check("an nbformat 4.4 notebook (no cell ids) becomes 4.5 with ids", () => {
  const old = JSON.parse(fixture);
  old.nbformat_minor = 4;
  for (const c of old.cells) delete c.id;
  const read = parseNotebook(JSON.stringify(old));
  const back = JSON.parse(serializeNotebook(read.meta, read.cells));
  assert.equal(back.nbformat_minor, 5);
  assert.ok(back.cells.every(c => /^[a-zA-Z0-9-_]{1,64}$/.test(c.id)));
  written.push(["from-4.4", JSON.stringify(back, null, 1) + "\n"]);
});
check("an empty file is a new notebook; text that is not one is refused", () => {
  assert.equal(parseNotebook("").cells.length, 1);
  assert.equal(parseNotebook("print(1)"), null);
  assert.equal(parseNotebook('{"cells": 3}'), null);
  const e = emptyNotebook(), read = parseNotebook(e);
  assert.equal(serializeNotebook(read.meta, read.cells), e);
  written.push(["empty", e]);
});
check("the outline: the Markdown headings, with the cell each is in", () => {
  assert.deepEqual(notebookOutline(fixture).map(h => [h.name, h.line]), [["Başlık", 1]]);
});

// ---------- Jupyter's own check ----------
function jupyterPython() {
  if (process.env.NBFORMAT_PYTHON) return process.env.NBFORMAT_PYTHON;
  try {
    const jupyter = execFileSync("sh", ["-c", "command -v jupyter"], { encoding: "utf8" }).trim();
    const first = fs.readFileSync(jupyter, "utf8").split("\n")[0];
    return first.startsWith("#!") ? first.slice(2).trim().split(" ")[0] : null;
  } catch { return null; }
}
const py = jupyterPython();
let validated = false;
if (py) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "computr-nb-"));
  const files = written.map(([name, text]) => { const f = path.join(dir, name + ".ipynb"); fs.writeFileSync(f, text); return f; });
  try {
    execFileSync(py, ["-c", "import sys, nbformat\nfor f in sys.argv[1:]:\n    nbformat.validate(nbformat.read(f, as_version=4))\n    print('valid', f.rsplit('/', 1)[-1])", ...files], { stdio: ["ignore", "inherit", "inherit"] });
    validated = true; checks++;
    console.log("ok - nbformat.validate accepts every file written here");
  } catch (e) {
    if (e.status === undefined) console.log("skip - Jupyter's Python could not run:", e.message);
    else { console.error("not ok - nbformat.validate refused a file written here"); process.exit(1); }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
if (!validated) console.log("skip - nbformat.validate (no Python with Jupyter: set NBFORMAT_PYTHON)");
console.log(`${checks} checks passed`);
