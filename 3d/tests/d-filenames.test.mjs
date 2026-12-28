// node 3d/tests/d-filenames.test.mjs: every downloaded file's name is plain ASCII, whatever the project is called
import assert from "node:assert/strict";
import { fileSlug } from "../public/core/zip.js";
import * as X from "../public/app/exchange.js";
import * as L from "../public/app/lists.js";
import * as SH from "../public/app/sheets.js";
import * as F from "../public/app/film.js";
import * as A from "../public/app/audit.js";
const P = "İki katlı ev", ok = /^[a-z0-9._-]+$/, okNo = /^[A-Za-z0-9._-]+$/;
assert.equal(fileSlug(P), "iki-katli-ev");
assert.equal(fileSlug("ÇAĞLAYAN Işık Köşkü — Ünye/Â"), "caglayan-isik-kosku-unye-a");
assert.equal(fileSlug("   "), "model"); assert.equal(fileSlug("", "proje"), "proje"); assert.equal(fileSlug("", ""), "");
assert.equal(fileSlug("x".repeat(80)).length, 60); assert.match(fileSlug("a".repeat(59) + " b"), ok);
assert.equal(fileSlug("M-02 Ğ", "", { keepCase: true }), "M-02-G");
for (const n of [X.slug(P), L.slug(P), SH.slug(P), F.fileName(P, "1080"), F.fileName(P, "sq", "tr"), F.fileName(P, "vert", "en"), A.listFile(P, "Denetim listesi"), A.listFile(P, "Check list"),
  L.slug(P) + "_" + L.AREA_FILE.tr.areas + ".csv"]) assert.match(n, ok, n);
assert.equal(F.fileName(P, "1080"), "iki-katli-ev_yapim-sureci_1080p.mp4");
assert.equal(A.listFile(P, "Denetim listesi"), "iki-katli-ev_denetim-listesi.pdf");
for (const n of [SH.fileName(P, { no: "M-02", title: "Zemin kat planı", scale: 50 }), X.sheetFile(X.slug(P), { no: "M-İ2", title: "Çatı planı", scale: 100 })]) assert.match(n, okNo, n);
assert.equal(SH.fileName(P, { no: "M-02", title: "Zemin kat planı", scale: 50 }), "iki-katli-ev_M-02_zemin-kat-plani_1-50");
console.log("d-filenames ok");
