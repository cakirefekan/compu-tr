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
bu depoda değil). P0 ortak çekirdek ve iskeletti; P1 (aşağıda) model çekirdeği, arayüz ve ilk derstir.

## Yapı

```
bim/
  public/                 yayımlanacak site (Cloudflare Workers static assets, kendi Worker'ı: compu-bim)
    index.html            araç (P1 arayüzü); core/'un kopyasının yüklendiğine de bakar (<html data-core="ok 0.1.0">)
    _headers              3d.compu.tr'nin başlıkları, ayrıca noindex (henüz herkese açık değil)
    core/                 compu.tr core'un kopyası (deponun kökündeki core/; elle değiştirilmez: node scripts/sync-core.mjs)
  wrangler.jsonc          compu-bim, rotasız (YAYIMLANMAZ: bim.compu.tr/* rotası ilk sürümle eklenir)
  tests/core-sync.test.mjs  public/core/ core/ ile bayt bayt aynı mı; sayfanın çekirdek denetimi yalnız vendor istemeyen modülleri mi yüklüyor
  tests/*.test.mjs        çekirdeğin testleri (P1)
  docs/ifc-check.md       IFC'yi gerçek bir BimApp ve ücretsiz bir görüntüleyicide denetlemek için liste ve form
```

Ortak çekirdek (`core/`, API'si `core/README.md`'de) yalnız tarafsız modülleri taşır: geometri, birimler, mesh,
booleanlar, 2B plan geometrisi, DXF okuma ve yazma, PDF, IFC'nin sahneden bağımsız parçaları, zip, mp4. Görünüm hattı,
editör, arayüz, saklama ve sahne biçimi bu araçta yeniden yazılacaktır; 3d.compu.tr'ninkiler paylaşılmaz.

`public/vendor/` yalnız three.js'i taşır (P1: `core/mesh.js` onu ister; Lisanslar sayfası `public/licenses/`).
`boolean.js` manifold-3d'yi, `pdf.js` Liberation Sans'ı ister (`core/README.md`, Vendor gereksinimleri); P1 ikisini
de kullanmaz. Yer tutucu sayfa yalnız vendor istemeyen modülleri yükler.

## P1: model çekirdeği

`public/app/` altında, DOM'suz ve node'da çalışan çekirdek (ayrıntı: `docs/p1-spec.md`; davranış eşlemesi
`docs/behaviour-map.md`, IFC eşlemesi `docs/ifc-map.md`, sınav hedefleri `docs/objectives.json`):

> `objectives.json`'daki hedef metinleri bizim kısa açıklamalarımızdır, yayıncının sözcükleri değildir. Kaynak: CertBody
> CERTU sınav hedefleri PDF'i (©2022), her girişin `source` adresinde; 28 Aralık 2026'da iki kez, bağımsız olarak açılıp
> kimlikler, alanlar ve anlamlar karşılaştırıldı.

```
public/app/
  strings.js i18n.js      TR (varsayılan) ve EN; her arayüz sözü ve hazır parametre adı
  params.js               parametre türleri, değer okuma/yazma, şablonların hazır parametreleri
  formula.js              formül dili: ayrıştırıcı, birim denetimi, değerlendirme, bağımlılık ve döngü
  resolve.js              tip ve örnek değerleri (formüllerle, sırayla)
  library.js              sistem aileleri ve yüklenebilir aileler, malzemeler
  model.js                proje ve bütün düzenlemeler (değişmez veri; yeni proje döner)
  history.js              geri al / yinele (en çok 100 adım)
  evaluate.js geom/*.js   değerler -> geometri -> türetilen değerler (duvar, döşeme, tavan, çatı, kapı/pencere,
                          kolon, donatı, merdiven, rampa, korkuluk, mahal)
  project-file.js         proje dosyası (sürüm 1)
  ifc.js                  IFC4 (Design Transfer View) dışa aktarım
public/vendor/three/      three.js 0.188 (core/mesh.js üçgenleme için ister), lisansıyla; public/licenses/
```

Arayüz aşağıda (P1 arayüzü). Çekirdekte bilerek yapılmayanlar
ve P1 dışı olanlar `docs/p1-spec.md` §12'dedir; bu adımda verilen kararlar `docs/ifc-map.md` §7'de.

Testler: `for t in bim/tests/*.test.mjs; do node $t; done` (`lib.mjs` ortak yardımcı ve örnek projedir;
`coverage.json` her P1 hedefini onu sınayan testlere bağlar).

## P1 arayüzü

`public/index.html` aracın kendisidir (yer tutucunun çekirdek denetimi `<html data-core>` yerinde kaldı). Düzen özgündür:
üstte proje, geri al/yinele, yeni/aç/kaydet, IFC indir, katlar ve akslar, görünüm (plan, ikisi, 3B), TR/EN, lisanslar;
solda proje ağacı; ortada araç şeridi, plan ve 3B görünüm yan yana; sağda özellikler. Simge yok, sözcükler var.

```
public/app/
  plan.js                 bir katın planı (SVG): 120 cm'de kesit, katmanlı duvarlar, kapı açılımları, mahal etiketi (ad,
                          numara, alan), akslar balonlarıyla, ayırma çizgileri, merdiven basamakları ve yönü, şaftlar
  view3d.js               three.js ile 3B: döndür (sol), kaydır (sağ/orta ya da Shift), yakınlaştır (tekerlek), tıkla-seç
  tools.js                araçlar: seç; duvar (çizgi zinciri, dikdörtgen); kapı, pencere, boşluk (duvara tıkla); döşeme,
                          asma tavan, çatı, şaft (dikdörtgen, çokgen, duvarlardan, mahalden); merdiven, rampa, korkuluk
                          (çizerek ya da merdivende); mahal, ayırma çizgisi; kolon, donatı, aks; taşı, kopyala, döndür.
                          Yakalama: duvar uçları ve ortaları, aks kesişimleri, çizimin noktaları, yatay/dikey, 5 cm;
                          çizerken yazılan uzunluk + Enter
  ui/state.js             geçmiş (değişmez projeler), değerlendirme, kat, seçim, araç; çekirdeğin hatalarını dile çevirir
  ui/main.js              kabuk: üst çubuk, kısayollar (Ctrl+Z, Ctrl+Shift+Z, Delete, Esc), tarayıcıda saklama
                          (localStorage "compu-bim:autosave", değişiklikten 1 sn sonra), dil ("compu-bim:lang", ?lang=en)
  ui/properties.js        özellikler: tip seçici; "Tip parametreleri" (yalnız gösterilir, kaç elemanın paylaştığı) ve
                          "Örnek parametreleri" (burada değişir) ayrı bloklar; formül değerinde ƒ; uyarılar; duvarın
                          üstünü/altını bağlama; çoklu seçimde ortak örnek parametreleri, farklı değer "—"
  ui/typeeditor.js        tip düzenleyici (taslak üzerinde; Uygula tek geri alma adımı): Çoğalt, Yeniden adlandır, Sil;
                          tip değerleri; katmanlar (canlı denetim, kesit çizimi); yüklenebilir ailelerde aile
                          parametreleri ve formüller, hatanın yeri işaretli
  ui/levels.js            kat seviyeleri ve akslar
  ui/browser.js           proje ağacı: kat planları, kategori › aile › tip (sayılarıyla), kitaplık, malzemeler
  ui/fields.js ui/dom.js  alanlar (birim ve dil), küçük DOM yardımcıları
```

Arayüzün kendi kararları: dikdörtgenle çizilen duvarlar saat yönünde gider (dış yüzleri dışa baksın, çekirdekte dış yüz
a→b'nin solundadır); yeni duvarın üstü bir üst kata bağlanır (varsa); şaft taban katının 50 cm altından başlar (o katın
döşemesini de kessin); "duvarlardan" çatı duvarların üst seviyesine oturur. Sistem ailelerine formül girilmez (çekirdek
kuralı); formüller yüklenebilir ailelerin tip düzenleyicisinde, "Aile parametreleri ve formüller" sekmesindedir.

Tarayıcı denetimleri (kendi Chrome'ları ve, adres verilmezse, kendi php sunucuları: smoke 8272, tools 8273):

```
node --experimental-websocket bim/tests/bench/smoke.mjs [http://localhost:PORT] [resim klasörü]
node --experimental-websocket bim/tests/bench/tools.mjs [http://localhost:PORT] [resim klasörü]
```

`smoke.mjs` arayüzden iki katlı küçük bir model kurar, duvar tipinin kalınlığını değiştirip bütün örneklerin
değiştiğini, tek duvarda örnek parametresini, formülü (yanlışı reddedilir, yeri işaretli), duvarı kesen kapıyı,
mahalin alanını, dil değişince durumun korunduğunu, geri al/yineleyi, proje dosyasını ve IFC'yi (`tests/step.mjs`
STEP denetimi) sınar; konsolda hata olmamalı. `tools.mjs` her aracı bir kez kullanır.

## P1'in durumu (gözden geçirmelerden sonra)

P1 tamam sayılır: çekirdek, arayüz ve ilk ders (`lessons/01-levels-types/`, TR ve EN; ayna görevi ve IFC4 denetleyicisi
`public/app/check/`). İki bağımsız gözden geçirmenin bulduklarından düzeltilenler:

- Yerleştirilen biçim sonradan değişir: özelliklerde **Biçim** bloğu (`model.js` `reshape`): duvar, merdiven, rampa,
  aks, ayırma çizgisi uçları; döşeme, tavan, şaft sınırının ve elle çizilen korkuluk yolunun noktaları (değiştir,
  araya ekle, sil); kolon, donatı, mahal noktası. Çatının her kenarı ayrı ayrı eğim verir / vermez, eğimi ve saçağı
  ayrıdır (`setRoofEdge`): beşik ve tek eğimli çatı arayüzden yapılır. Döşeme ve çatı "duvarlardan" kipinde
  "çekirdeğe kadar uzat" seçeneği vardır.
- Formül hesaplanan bir değeri (lento yüksekliği gibi) kullanamaz (`DERIVED`); sayılar üslü yazılmaz (`1e-7` değil
  `0.0000001`); okunamayan formül sessizce atlanmaz, uyarı verir, ve proje dosyası açılırken her formül modelin
  kuralıyla denetlenir; uzunluklar ve açılar aralık denetiminden geçer (boyutlar > 0, çatı eğimi 0° ile 90° arası;
  formülün verdiği aralık dışı değer varsayılana döner ve hata verir); `m`, `cm`, `mm`, `deg` parametre adı olamaz;
  IFC'deki `compu_Parameters` adları dışa aktarma dilinden bağımsızdır (İngilizce etiketler).
- Ders arayüzün gerçek sözcüklerini kullanır (`tests/lesson-contract.test.mjs` her kalın sözcüğü `strings.js` ile
  karşılaştırır), duvarlar saat yönünde çizilir (dış katmanlar dışarıda), BimApp varsayılan oda alanı sınırı
  (duvar bitmiş yüzü) birincil sayfadan doğrulandı; denetleyici örnek farkını (B aksındaki duvar +3,60'a çıkar),
  mahal numarası ve adını da denetler, yalnız NetFloorArea'yı okur.

Bilerek yapılmayanlar ve eksikler:

- Biçim düzenleme planda sürükleyerek değil, yazılan koordinatlarla yapılır. Yay (arc), kavisli duvar ve klavye
  değiştiricileri (Tab, Shift, Alt) yok. Kat seviyeleri yalnız "Katlar ve akslar" penceresinde düzenlenir (3B'de
  seviye listesi yok; kesit ve görünüşte düzenleme P2 ile).
- Ders sayısı bir: P1'deki hedeflerin çoğunun (1.1.c, 1.2.c, 1.3.b, 1.3.c, 1.4, 1.5.c, 1.6, 1.7.d, 1.8.a, 2.4.d)
  dersi, ayna görevi ve sorusu henüz yok (`lessons/01-levels-types/README.md`). Sınava tam hazırlık için yol uzun.
- Tam liste: `docs/p1-spec.md` §12.

Bütün denetimler (kendi sunucularınızla; 8095'i kullanmayın):

```
for t in bim/tests/*.test.mjs; do node $t; done          # çekirdek, ders, denetleyici, marka, lisans, i18n
for t in 3d/tests/*.test.mjs; do node $t; done           # 3d.compu.tr değişmedi
php -S localhost:8274 -t bim/public &                    # bim tarayıcı denetimleri
node --experimental-websocket bim/tests/bench/smoke.mjs http://localhost:8274
node --experimental-websocket bim/tests/bench/tools.mjs http://localhost:8274
node bim/lessons/01-levels-types/check.mjs dosya.ifc en  # bir ayna görevi dosyasını denetler
```

## Yerelde

```
node scripts/sync-core.mjs                      # core/ değişince (kökten)
node bim/tests/core-sync.test.mjs
php -S localhost:8270 -t bim/public             # araç (başlıksız önizleme)
```

## Yayın

Henüz yok. `wrangler.jsonc`'de bilerek rota yoktur: elle çalıştırılan bir deploy aracı bim.compu.tr'ye koyamaz.
İlk sürümde: bölgeye bim.compu.tr DNS kaydı (AAAA 100::, proxied), `wrangler.jsonc`'ye yorumdaki rota,
`node scripts/sync-core.mjs`, testler, sonra `bim/` klasöründen `npx --yes wrangler@4 deploy`. Ad (bim.compu.tr) çalışma adıdır.
