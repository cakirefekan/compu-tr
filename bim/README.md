# bim.compu.tr (çalışma adı; yayımlanmadı)

Tarayıcıda çalışan, öğretmek için yapılmış ayrı bir BIM aracının iskeleti. 3d.compu.tr (`3d/`) olduğu gibi kalır:
Modeller alışkanlığıyla modelleyen öğrencinin aracıdır. Bu araç ise öğrenciyi bir BIM programıyla çalışmaya **tam**
hazırlamak için yapılır: kavramları (kat seviyeleri, aileler ve tipler, tip ve örnek özellikleri, barındırılan
elemanlar, görünümler ve görünüm şablonları, listeler, paftalar, aşamalar, IFC ile alışveriş) bir BIM programındaki
gibi çalışır.

## Ne olduğu, ne olmadığı

- **Özgün bir arayüzdür.** Hiçbir programın ekranı, simgeleri, menü düzeni, renkleri ya da yerleşimi kopyalanmaz.
- **Vendor işaretleri yoktur:** aracın kendisinde (arayüz, simgeler, dosya adları, sayfa başlıkları, alan adı,
  tanıtım metni) Vendor ya da BimApp adı, logosu, ticari markası kullanılmaz. Araç bir Vendor ürünü değildir,
  Vendor ile bağlantısı yoktur.
- **BimApp terimleri yalnız öğrenme malzemesindedir** (dersler, kavram eşlemeleri, "BimApp bunun adı ..." notları):
  öğrenci bu araçta öğrendiğini BimApp nerede bulacağını bilsin diye, betimleyici ve doğru biçimde, Vendor kendi
  yardım sayfalarına bağlantıyla. Arayüzün sözcükleri genel mimarlık ve BIM sözcükleridir (IFC'nin ve meslek dilinin).
- BimApp dosyası (.rvt, .rfa) okumaz, yazmaz. Alışveriş açık biçimlerledir: IFC (asıl), DXF, PDF.
- 3d.compu.tr'nin yerine geçmez, onun bir modu da değildir; iki araç ayrı yayımlanır.

Kararların ayrıntısı kullanıcının çalışma kopyasındaki plan dosyasındadır (`.claude/plans/bimapp-hazirlik-plani.md`,
bu depoda değil). Bu iskelet onun P0 adımıdır: ortak çekirdek ve iskelet; görünür bir araç yok.

## Yapı

```
bim/
  public/                 yayımlanacak site (Cloudflare Workers static assets, kendi Worker'ı: compu-bim)
    index.html            yer tutucu: core/'un kopyasının yüklendiğine bakar (<html data-core="ok 0.1.0">), başka bir şey göstermez
    _headers              3d.compu.tr'nin başlıkları, ayrıca noindex (henüz herkese açık değil)
    core/                 compu.tr core'un kopyası (deponun kökündeki core/; elle değiştirilmez: node scripts/sync-core.mjs)
  wrangler.jsonc          compu-bim, rotasız (YAYIMLANMAZ: bim.compu.tr/* rotası ilk sürümle eklenir)
  tests/core-sync.test.mjs  public/core/ core/ ile bayt bayt aynı mı; yer tutucu yalnız vendor istemeyen modülleri mi yüklüyor
  docs/ifc-check.md       IFC'yi gerçek bir BimApp ve ücretsiz bir görüntüleyicide denetlemek için liste ve form
```

Ortak çekirdek (`core/`, API'si `core/README.md`'de) yalnız tarafsız modülleri taşır: geometri, birimler, mesh,
booleanlar, 2B plan geometrisi, DXF okuma ve yazma, PDF, IFC'nin sahneden bağımsız parçaları, zip, mp4. Görünüm hattı,
editör, arayüz, saklama ve sahne biçimi bu araçta yeniden yazılacaktır; 3d.compu.tr'ninkiler paylaşılmaz.

`public/vendor/` henüz yok. core'un `mesh.js` (ve onu yükleyenler) three.js'i, `boolean.js` manifold-3d'yi, `pdf.js`
Liberation Sans'ı ister (`core/README.md`, Vendor gereksinimleri); bunlar aracın ilk sürümüyle ve Lisanslar sayfasıyla
birlikte gelir. O zamana kadar yer tutucu yalnız vendor istemeyen modülleri yükler.

## Yerelde

```
node scripts/sync-core.mjs                      # core/ değişince (kökten)
node bim/tests/core-sync.test.mjs
php -S localhost:8098 -t bim/public             # yer tutucu (başlıksız önizleme)
```

## Yayın

Henüz yok. `wrangler.jsonc`'de bilerek rota yoktur: elle çalıştırılan bir deploy yer tutucuyu bim.compu.tr'ye koyamaz.
İlk sürümde: bölgeye bim.compu.tr DNS kaydı (AAAA 100::, proxied), `wrangler.jsonc`'ye yorumdaki rota,
`node scripts/sync-core.mjs`, testler, sonra `bim/` klasöründen `npx --yes wrangler@4 deploy`. Ad (bim.compu.tr) çalışma adıdır.
