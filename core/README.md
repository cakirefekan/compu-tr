# compu.tr core

compu.tr'nin birden çok aracının kullandığı, yalnızca **tarafsız** modüller: sayfaya (DOM), görünüme (three.js
sahnesi, kamera), bir aracın arayüzüne, saklama yerine ya da sahne biçimine bağlı değildirler. Sürüm: `VERSION`.
Lisans: Apache-2.0 (deponun `LICENSE`'ı).

Bir şeyi buraya almanın ölçüsü: başka bir araç onu olduğu gibi, aracın sözcükleri ve sahnesi olmadan kullanabilir mi?
Plan paftası (`plansvg.js`), antet (`sheetframe.js`), editör, arayüz, oturum ve proje saklama bu yüzden 3d.compu.tr'de
kalır; BIM aracının görünüm hattı kendisinin olacaktır.

## Nasıl kullanılır

Derleme adımı yoktur. Her site yalnız kendi `public/` klasöründen yayımlandığı için (bir Worker kendi assets klasörü
dışındaki dosyayı veremez) her site bir kopya taşır:

```
node scripts/sync-core.mjs            # core/ -> 3d/public/core/ (ve varsa bim/public/core/), bayt bayt
node scripts/sync-core.mjs --check    # hiçbir şey yazmaz; fark varsa söyler, çıkış 1
```

`README.md` kopyalanmaz. Kopyalar elle değiştirilmez: `3d/tests/core-sync.test.mjs` ve `bim/tests/core-sync.test.mjs`
kopya `core/`'dan farklıysa düşer. Bir sitenin modülü `./core/<ad>.js` (ya da `app/` içinden `../core/<ad>.js`) yükler.
core modülleri birbirini `./<ad>.js` ile, vendor dosyalarını `import.meta.url`'den `../vendor/` ile bulur: sitenin
`public/core/` ve `public/vendor/` klasörleri yan yana durur. Node'da da çalışırlar (testler sitenin kopyasını yükler;
`core/` kendi başına çalışmaz, yanında `vendor/` yoktur).

Kurallar (`3d/tests/core-sync.test.mjs` bakar): bir core modülü yalnız başka core modüllerini, `../vendor/` altını ve
(yalnız node'da) `node:` modüllerini yükler; `document`, `window`, `localStorage`, `sessionStorage`, `indexedDB`
kullanmaz. Uzunluklar aksi yazılmadıkça santimetredir, Z yukarıdır.

## Vendor gereksinimleri

| modül | ister |
|---|---|
| `mesh.js` ve onu yükleyen her modül (`curve.js`, `shape.js`, `boolean.js`, `ifcstep.js`) | `vendor/three/three.module.js` (three.js; yalnız `ShapeUtils` ve `Vector2`) |
| `boolean.js` | `vendor/manifold/manifold.js` ve `manifold.wasm` (manifold-3d, Apache-2.0; ilk `load()`'da) |
| `pdf.js` | `vendor/liberation/LiberationSans-Regular.ttf`, `LiberationSans-Bold.ttf` (SIL OFL 1.1; ilk PDF'te; ya da `fonts` verilir) |
| `units.js`, `formula.js`, `zip.js`, `mp4.js`, `dxf.js`, `dxfout.js`, `plan2d.js`, `roofplan.js` | hiçbir şey |

Bir site bunları kendi `public/vendor/`'ına ve Lisanslar sayfasına koyar.

## API

### units.js
Araç içinde uzunluk santimetredir; okur sahnenin biriminde (m, cm, mm) görür ve yazar.
`UNITS` (birim -> cm), `unitOf(u)`, `STEPS`, `DEFAULT_STEP`, `show(cm, unit, ui, digits)` (okunacak sayı, Türkçede
virgüllü), `inUnit(cm, unit)`, `toCm(x, unit)`, `parseLength(text, unit)` ("4,5 m", "450cm" -> cm ya da null),
`splitValues`, `parseLengths`, `one`, `parseNumber`.

### mesh.js
Düzenlenebilir mesh: `{v: [[x, y, z]], f: [[dış, delik, ...]]}`, yüzler düzlemsel çokgen, köşeler paylaşılır; her işlem
yeni bir mesh verir, girdiyi değiştirmez.
Vektör: `sub add mul dot cross len norm`. Okuma: `clone faceNormal faceArea faceCenter minOf maxOf scaleOf bounds edges
isClosed basis triangulate volume openEdges gaps inPoly faceWarp farSide`. Yapım: `box plane cylinder sphere
fromTriangles fromJSON toJSON`. İşlemler: `pushPull extrude inset weldTJunctions mapVerts deleteFaces compact cleanup
orient fillGaps repair planarize mirrorFix dissolveEdge dissolveVertex`.

### curve.js
Eğri `{type: "poly" | "smooth" | "control", pts, closed, seg}`: `sample(c)`, `toMesh(c)` (yalnız kenarlı mesh),
`length`, `clone`, `fromJSON`, `toJSON`, `planeOf`.

### shape.js
Dünya koordinatlarında saf işlevler: `sweep` (profil bir yol boyunca), `delaunay`, `terrain` (eş yükselti
eğrilerinden ya da noktalardan arazi), `faceFrom` (kapalı düz eğriden yüz), `weld` (uç uca eğriler), `grid`,
`heightAt`, `drape`, `sculpt`, `offset2`, `stamp`, `subdivide`, `flipEdge`.

### boolean.js
manifold-3d ile birleştirme, çıkarma, kesişim. `load()` motoru yükler (Promise), `loaded()`; `boolean(op, meshes)`
(async; op: "union" | "difference" | "intersection"), `booleanNow(op, meshes)` (motor yüklüyken eşzamanlı),
`splitFace`, `splitFaceByLine`, `punchThrough`, `roundEdges`, `cancelOpposite`, `bandOutside`, `bandInside`, `roomFloor`.

### plan2d.js
Plan (x, y) geometrisi, cm: nokta `[x, y]`, çoklu çizgi `{pts, closed}`. `signedArea ccw perpFoot lineX segX
pointSegDist chains offset outlineOf frameOutline extendTo trimAt fillet labelSpot`; `wallsFromLines`,
`wallsFromDoubleLines` (çizgilerden duvar eksenleri). Saftır, atmaz; yapacak bir şey yoksa `[]` ya da `null`.

### roofplan.js
Dik köşeli bir dış çizginin (L, T, U, artı) üzerinde eğimli çatı yüzeyi: `squareTo(outline)`, `roofFits(outline, form)`,
`roofWings`, `surface`, `cells`.

### dxf.js
ASCII DXF (R12-2018) okuyucu: `readDXF(text)` -> `{unit, guessed, scale, layers, polylines, bounds, skipped}` (her eğri
cm'de `[x, y]` çoklu çizgisi, bloklar açılmış), `dxfSummary`. Atmaz.

### dxfout.js
Bir paftanın SVG'sinden ASCII DXF (R2000, 1 birim = 1 cm): `svgToDXF(svg, {lang, roles})`, `LAYERS`, `pathLines`,
`unite`. `roles` ({sınıf: rol}) aracın kendisinindir; verilmezse 3d.compu.tr'nin pafta sınıfları tanınır (BY_CLASS).
Kökteki `data-k`, `data-ox`, `data-oy` gerçek ölçüyü verir.

### pdf.js
Kütüphanesiz PDF. `sheetsPdf([{svg, paper, title, no}], {title, lang, author, date, onProgress, signal, fonts, roles,
creator, producer})` (her pafta kendi kağıdında bir sayfa, gerçek ölçüde; yazı yazı kalır, gömülü alt küme; `roles`
sınıflardan katman (OCG) yapar, verilmezse katman yoktur), `docPdf({title, lang, blocks}, {paper, date, footer, author,
fonts, creator, producer})` (A4 metin belgesi; blok: `{h}`, `{p}`, `{small}`, `{ul}`, `{ol}`, `{table}`).
`creator` / `producer` verilmezse "compu.tr" ve "compu.tr pdf.js" yazılır. Son yazılanın özeti `sheetsPdf.last`,
`docPdf.last`; yazı tipinde olmayan harfler `lostNote(lang)`. Parçaları: `PAPERS_PT pdfString pdfDate loadFonts readFont
textWidth subsetFont dataUrl parseXml parseTransform parseColor pathSegs`. Dosyanın `/ID`'si her seferinde rastgeledir.

### ifcstep.js
IFC dosyasının sahneden bağımsız parçaları (IFC4, STEP metni). `globalId(text)` (metinden 22 karakterlik GlobalId; aynı
metin aynı kimlik), `stepText(s)`, `stepOpt(s)` (en çok 255 harf, yoksa `$`), `stepNum(x)`, `stepList(list)`,
`ringArea(ring)` (işaretli alan), `prism(mesh)` (bir dış çizginin dik çekilmişi ise `{outer, holes, z, h, area}`).
Nesnelerin IFC varlıklarına eşlenmesi aracın kendisinindir (3d.compu.tr: `3d/public/app/ifc.js`).

### formula.js
Küçük bir formül dili (BIM aracının aile parametrelerinden; ayrıntısı `bim/docs/p1-spec.md` §3): `parse(text, {names})`,
`check(ast, {kindOf, ...})` (boyut: `L0`..`L3`, `angle`, `bool`, `text`), `evaluate(ast, scope)`, `deps`, `order(defs)`
(bağımlılık sırası ve döngüler), `canonical`, `display(ast, labelOf, lang)`, `compile(text, ctx)`, `toKind`, `valueOf`,
`fmtNum`, `FormulaError` (`code`, `pos`, `len`, `args`), `FUNCTIONS`, `RESERVED`, `DIM` (tür -> boyut: length, area,
volume, angle, number, integer, yesno, text). Uzunluk cm, açı derece; birimsiz sayı birimsizdir ("Genişlik + 10" UNITS
hatasıdır, "10 cm" önerilir). İki araç kullanır: BIM aracı (`bim/public/app/formula.js` onu yeniden verir) ve
3d.compu.tr'nin grup öznitelikleri (`3d/public/app/attrs.js`).

### zip.js
Sıkıştırmasız .zip, UTF-8 adlarla: `zip([{name, data}], {date})` -> Uint8Array, `crc32`, `safeName(s)` (her sistemin
aldığı dosya adı), `fileSlug(s)` (ASCII ad: "İki katlı ev" -> "iki-katli-ev").

### mp4.js
Tek görüntü izli MP4 (ISO BMFF, faststart): `mp4({codec, width, height, timescale, samples, description, colorSpace})`
-> `{parts, size, duration}`, `joinParts`, `readBoxes`.

## Sürüm

`VERSION` (MAJOR.MINOR.PATCH): bir işlevin adı ya da davranışı değişince MAJOR, eklenince MINOR, düzeltmede PATCH.
0.x boyunca API oturmamıştır. Bir değişiklik yapılınca: `core/`'da değiştir, `VERSION`'u artır, `node
scripts/sync-core.mjs`, iki sitenin testlerini çalıştır, hepsini aynı işlemde (commit) gönder.
