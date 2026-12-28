// node 3d/tests/tablesvg.test.mjs: a list on a sheet: its notes, no heading alone at a column's foot, the title block's words
import { tableSVG } from "../public/app/tablesvg.js";
import * as S from "../public/app/schedule.js";
import * as SC from "../public/app/scene.js";
import { load } from "../public/core/boolean.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
await load();
const cols = [{ key: "a", title: "A" }], row = (a, kind) => ({ cells: { a }, kind });
// the texts of the table by column (x), top to bottom
const columns = (svg) => { const by = new Map(); for (const m of svg.matchAll(/<text x="([\d.-]+)"[^>]*class="table-cell"[^>]*>([^<]*)</g)) by.set(m[1], [...(by.get(m[1]) || []), m[2]]); return [...by.values()]; };
for (let n = 1; n < 60; n++) {
  const rows = [...Array.from({ length: n }, (_, i) => row("r" + i)), row("HEAD", "group"), row("x1"), row("x2"), row("SUM", "sub"), ...Array.from({ length: 40 }, (_, i) => row("q" + i))], cs = columns(tableSVG({ title: "T", cols, rows }, { paper: "A3" }));
  assert.deepEqual(cs.flat(), rows.map(r => r.cells.a), "every row once, in order"); for (const c of cs) { assert.notEqual(c.at(-1), "HEAD"); if (cs.length > 1) assert.notEqual(c[0], "SUM"); }
}
const ex = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url))), {});
const [doors, q] = await S.tables(ex, "tr", { only: ["doors", "quantities"] }), sheet = (t) => tableSVG(t, { paper: "A3", project: { stage: "uygulama" } });
assert.match(sheet(q), /Donatı ve kalıp metrajı yok/); assert.match(sheet(q), /Miktarlar modelden ölçülmüştür/); assert.match(sheet(doors), /Kapı yüksekliği bitmiş döşemeden/);
// the stage is written as it is chosen, not as it is kept
assert.match(sheet(q), />Uygulama</); assert.match(tableSVG(q, { lang: "en", project: { stage: "uygulama" } }), />Construction</); assert.doesNotMatch(sheet(q), />uygulama</);
console.log("tablesvg ok");
