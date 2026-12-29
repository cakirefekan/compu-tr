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
  formula.js              formül dili (compu.tr core'un core/formula.js'i; bu adres onu yeniden verir): ayrıştırıcı, birim denetimi, değerlendirme, bağımlılık ve döngü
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
  views/pane.js           2B pafta görünümü (P1'de plan.js idi; P2a'da views/pane.js ve views/render.js onun yerini aldı):
                          bir katın planı ve her 2B görünüm SVG olarak; 120 cm'de kesit, katmanlı duvarlar, kapı
                          açılımları, mahal etiketi, akslar, ayırma çizgileri, merdivenler, şaftlar
  view3d.js               three.js ile 3B: döndür (sol), kaydır (sağ/orta ya da Shift), yakınlaştır (tekerlek), tıkla-seç
  tools.js                araçlar: seç; duvar (çizgi zinciri, dikdörtgen); kapı, pencere, boşluk (duvara tıkla); döşeme,
                          asma tavan, çatı, şaft (dikdörtgen, çokgen, duvarlardan, mahalden); merdiven, rampa, korkuluk
                          (çizerek ya da merdivende); mahal, ayırma çizgisi; kolon, donatı, aks; taşı, kopyala, döndür.
                          Yakalama: duvar uçları ve ortaları, döşeme/tavan/çatı köşeleri, korkuluk noktaları, kolonlar,
                          aks uçları ve kesişimleri, aks çizgisinin üstü, çizimin noktaları, yatay/dikey, 5 cm;
                          çizerken yazılan uzunluk + Enter. p1b: "Yay" kutusu (başlangıç-bitiş-yarıçap yayı; düz
                          parçalarla), "Çizgi seç" kipi (aks, duvar, ayırma çizgisi, döşeme kenarı), rampa "Sınır çiz",
                          mahal "Yerleştirirken etiketle"; seçili elemanın tutamakları planda sürüklenir (uçlar,
                          köşeler, yol noktaları; kenar ortasındaki daire nokta ekler); Shift yatay/dikey, Tab zincir
                          ve yakalama noktaları, Boşluk çevirir; "Tuşlar" penceresi hepsini listeler
  sketch.js               çizim araçlarının saf parçaları: yay, çizgilerden sınır, Shift kısıtı (node'da sınanır)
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

Tarayıcı denetimleri (kendi Chrome'ları ve, adres verilmezse, kendi php sunucuları: smoke 8272, tools 8273,
editing 8281, objectives 8282):

```
node --experimental-websocket bim/tests/bench/smoke.mjs [http://localhost:PORT] [resim klasörü]
node --experimental-websocket bim/tests/bench/tools.mjs [http://localhost:PORT] [resim klasörü]
node --experimental-websocket bim/tests/bench/editing.mjs [http://localhost:PORT] [resim klasörü]
node --experimental-websocket bim/tests/bench/objectives.mjs [http://localhost:PORT] [resim klasörü]
node --experimental-websocket bim/tests/bench/lessons-b.mjs [http://localhost:PORT] [resim klasörü]
node --experimental-websocket bim/tests/bench/close.mjs [http://localhost:PORT] [resim klasörü]
```

`smoke.mjs` arayüzden iki katlı küçük bir model kurar, duvar tipinin kalınlığını değiştirip bütün örneklerin
değiştiğini, tek duvarda örnek parametresini, formülü (yanlışı reddedilir, yeri işaretli), duvarı kesen kapıyı,
mahalin alanını, dil değişince durumun korunduğunu, geri al/yineleyi, proje dosyasını ve IFC'yi (`tests/step.mjs`
STEP denetimi) sınar; konsolda hata olmamalı. `tools.mjs` her aracı bir kez kullanır. `editing.mjs` sürüklemeyi,
yayı, çizgi seçmeyi, Shift ve Tab'ı, sınırla rampayı, etiketsiz mahali, Boşluk ile çevirmeyi ve Tuşlar penceresini;
`objectives.mjs` öbürlerinin yapmadığı P1 hedeflerini (her denetim hedefin kimliğiyle başlar) arayüzden yapar.
`lessons-b.mjs` 05–07 derslerinin öğreticilerini adım adım izler; `close.mjs` gözden geçirmelerin ve derslerin
istediklerini (aşağıda) ve denetim sayfasının ders seçimini sınar.
`coverage.json` her P1 hedefini hem bir çekirdek testine hem bir tarayıcı denetimine bağlar
(`objectives.test.mjs` ikisini de ister).

## P1'in durumu

P1'in "bitti" çizgisi aşıldı: her P1 hedefi araçta yapılır (`tests/objectives.test.mjs`, `tests/coverage.json`: her
hedef bir çekirdek testine ve bir tarayıcı denetimine bağlı) ve her birinin bir öğreticisi, bir ayna görevi ve en az
dört sorusu var (`tests/lesson-coverage.test.mjs`). Dersler: `lessons/` (01, 02, 03, 05, 06, 07; 04 yok, nedeni ve
bütün kapsama tablosu `lessons/README.md`'de). 3–5 öğrenciyle pilot başlayabilir; BimApp gelen gerçek bir IFC
dosyası henüz denetlenmedi (BimApp IFC yazışına bağlı denetimler uyarıdır).

Önceki turlardan (çekirdek, arayüz, ilk ders, p1b'nin sürükleme, yay, çizgi seçme, Shift/Tab/Esc/Boşluk, sınırla
rampa, etiketsiz mahal) sonra, iki gözden geçirme ve derslerin bulduğu araç eksikleri için yapılanlar:

- Kendiliğinden asma tavan mahal ayırma çizgilerini yok sayar (yalnız duvarlar; `evaluate.js` `wallBoundaryAt`).
- Çizerken Backspace ve Delete seçimi silmez; imleç planın üstünde değilken Tab sayfanındır (araç çubuğu ve panel
  klavyeyle gezilir).
- Bağlantı bloğu birkaç duvarı birden bağlar; listeler "Kategori: Aile: Tip (Kat)" der.
- Döşeme ve çatının "Duvarlardan" kipinde alt katın bu kata ulaşan duvarları soluk görünür ve seçilir.
- Kapı, pencere ve duvar boşluğunun duvar boyunca yeri Biçim bloğunda yazılır (`reshape {t}`).
- Döndür'de merkezden sonra açı yazılıp Enter'a basılır (saat yönünün tersine).
- Kolonda **Akslarla taşınır** (başlangıçta açık): oturduğu akslar taşınınca, döndürülünce ya da uçları sürüklenince
  kolon onlarla kalır.
- Malzemeler proje ağacında çoğaltılır, yeniden adlandırılır, rengi değişir; yüklenebilir bir ailenin malzeme
  parametresi tip editöründe örnek parametresi yapılabilir (geometri ve IFC örneğin malzemesini kullanır).
- Aynı kapalı alandaki iki mahal uyarı verir.
- Denetim sayfası (`public/app/check/`) bütün dersleri sunar (`?lesson=NN`); beklentileri `app/check/lessons.js`'de,
  derslerin `expect.json`'larıyla aynıdır (`tests/lesson-checkpage.test.mjs`). Duvar boşluğu denetimi artık uyarıdır
  (BimApp yazışı doğrulanmadı).

Bilerek yapılmayanlar ve eksikler:

- Yay döşeme, tavan, çatı sınırlarında ve korkuluk yolunda düz parçalarla tutulur (en çok 15°); duvar ise O-T'den
  beri gerçek bir yaydır (aşağıda, "Araç boşlukları"). Sürüklenen duvar ucu, ona bağlı seçilmemiş duvarı bırakır
  (BimApp de böyle, `docs/p2b-spec.md` §16); ortak ucu birlikte sürüklemek için birden çok seçili duvarın ucu
  sürüklenmez. Rampa sınırı yalnız düz bir dikdörtgendir; rampa sahanlığı yok. Alt ve PageUp'ın BimApp işi
  birincil bir sayfada bulunamadı (UNVERIFIED, `docs/behaviour-map.md` §10); araçta işleri yok. Kat seviyeleri
  yalnız "Katlar ve akslar" penceresinde düzenlenir (kesit ve görünüşte düzenleme P2 ile).
- Döndür'ün yazılan açısının yönü ve Akslarla taşınır'ın başlangıç değeri aracın kendi kuralıdır (BimApp sayfası
  söylemiyor).
- Ders numaralarında 04 yok; yeniden numaralama pilottan sonraya bırakıldı (`lessons/README.md`).
- Tam liste: `docs/p1-spec.md` §12.

Bütün denetimler (kendi sunucularınızla; 8095'i kullanmayın):

```
for t in bim/tests/*.test.mjs; do node $t; done          # çekirdek, dersler, kapsama, denetleyici, marka, lisans, i18n
for t in 3d/tests/*.test.mjs; do node $t; done
node scripts/sync-core.mjs --check
php -S localhost:8274 -t bim/public &                    # bim tarayıcı denetimleri
for b in smoke tools editing objectives lessons-b close; do node --experimental-websocket bim/tests/bench/$b.mjs http://localhost:8274; done
node bim/lessons/02-openings-ceilings-components/check.mjs dosya.ifc en   # ya da tarayıcıda app/check/?lesson=02
```

## P2a: görünümler, notlar, ölçüler, listeler (yayımlanmadı)

Ayrıntı ve uygulamada şartnameden ayrılan noktalar: `docs/p2a-spec.md` (§15 görünümler ve düzenleme araçları, §16
notlar ve listeler). Sınav hedeflerinden 35'i P2a'dadır (`docs/objectives.json`, `inP2a`); her biri bir çekirdek
testine ve bir tarayıcı denetimine bağlıdır (`tests/coverage.json`, `tests/objectives.test.mjs`).

- **Görünümler** (`public/app/views/`): kat ve tavan planları (görünüm aralığı), kesit, görünüş (cephe), ayrıntı
  çerçeveleri, çizim görünümleri, 3B görünümler (sayılarla kurulan kesit kutusu; perspektifli ya da perspektifsiz,
  koşut izdüşümlü kamera), planda tıklanan kesit çizgisinin uçları ve derinliği için tutamaklar, kırpma ve not kırpması, üç türlü çoğaltma, görünüm
  şablonları, kategori ve öğe geçersiz kılmaları, geçici gizle/ayır, altlık; görünümlerin PDF'i (`views/export.js`).
  Yeni projenin dört cephe görünüşü, hiç değiştirilmedikçe, model onların dışına taşınca modelin çevresine yeniden
  konur (`VM.growElevations`, her değişiklikle aynı geri alma adımında). Proje dosyası sürüm 2 (`project-file.js`,
  sürüm 1'den taşıma; taşınan dosya kapı, pencere ve mahal etiketlerini de yükler). Türkçede *view* "görünüm",
  *elevation* "görünüş"tür.
- **Düzenleme araçları** (`public/app/modify.js`): kırp/uzat (bir duvarın kapı ve pencereleri planda yerinde kalır),
  hizala (Kilitle seçeneğiyle), ötele, aynala, böl (aralıkla), dizi (dairesel dizide merkez tıklanır, açı yazılıp
  Enter; "sonuncuya" ile tam tur bütün üyelere paylaşılır, bir kopyayı aslın üstüne koyan açı reddedilir), ölçekle,
  sabitle, hizalı yapıştır (yapıştırılan kapı ve pencere sıradaki işareti alır; kopyalanan ölçü kilit ya da EQ
  taşımaz). Kutuyla birden çok kırpma yalnız çekirdekte vardır.
- **Notlar** (`public/app/annot/`, araçlar `annot-tools.js`): yazı notları (tek tıkla ya da kutuyla; genişlik, döndürme,
  hizalama, bir ya da iki parçalı gösterge çizgisi; yazı tipleri tip editöründe), model yazısı (planda ve 3B'de),
  kategoriye göre etiket, hepsini etiketle, mahal etiketi, etikette kapı ve mahal numarasının yazılması; hizalı,
  yatay-dikey, açı, yarıçap ve çap ölçüleri, ölçü tipleri, uzatma çizgileri, kilit ve eşitlik (EQ) bağları
  (`annot/constraints.js`: her taşımadan sonra çalışan küçük bir çözücü); çizgiler, taralı ve örtü alanları, ayrıntı
  bileşenleri, yalıtım. Notlar görünümlerine aittir; boyları kağıtta mm'dir, ayrıntı bileşenleri model boyundadır.
- **Listeler** (`public/app/schedule.js`, arayüz `ui/schedule.js`): kapı, pencere, mahal ve öbür kategorilerin
  listeleri; alanlar, süzgeçler (en çok 8), sıralama ve gruplama (başlık, alt satır, boş satır), her örneği ayrı
  satırda gösterme, genel toplamlar; hücrede değer yazınca öğe değişir (tip değeri tipin bütün öğelerine gider);
  sekmeyle ayrılmış TXT ve CSV olarak verme. Bir kapının duvarına sığmayacağı bir tip değeri (listeden ya da tip
  editöründen) reddedilir.
- Bir katın kotu (katlar penceresinde, özelliklerde ya da kesitte sürüklenerek) bir taşımadır: kilitli ölçüler
  çözücüden geçer (`M.setParamMoving`).
- **Dersler 08–13** (`lessons/`, durum tablosu `lessons/README.md`, "P2a's done bar"): her P2a hedefinin bir dersi,
  bir ayna görevi (08 ve 12 IFC4, 11 ve 13 liste TXT'si denetleyiciyle; 09, 10 ve 11'in PDF'i öz-denetim listesiyle)
  ve en az dört sorusu var; denetleyiciler `public/app/check/checks-p2a-a.js`, `checks-p2a-b.js`, denetim sayfasında.
  Derslerin kalın sözcükleri aracın sözcükleridir (`tests/lesson-p2a-words.test.mjs`); `tests/bench/lessons-p2a-tutorials.mjs`
  öğreticilerin ana adımlarını arayüzden izler (08'in IFC'si denetleyiciden geçer); `tests/lesson-p2a-b-tool.test.mjs`
  aracın kendi liste dosyalarını 11 ve 13'ün denetleyicisinden geçirir.

P2a tarayıcı denetimleri (yukarıdaki P1 denetimlerine ek):

```
for b in views display modify annot schedules lessons-p2a-a lessons-p2a-b lessons-p2a-tutorials; do node --experimental-websocket bim/tests/bench/$b.mjs http://localhost:PORT; done
node bim/tests/gen-widths.mjs                   # yalnız vendor/liberation değişince: annot/widths.js yeniden yazılır
```

## P2b: paftalar, antetler, görünüm pencereleri, revizyonlar, PDF (yayımlanmadı)

Ayrıntı: `docs/p2b-spec.md` (§15 uygulamada şartnameden ayrılan noktalar); davranış eşlemesi `docs/behaviour-map.md`
§25–§33; IFC'ye yazılmayanlar `docs/ifc-map.md` §9. Sınav hedeflerinden 3.6.a ve 3.6.b P2b'dedir (`inP2b`); bununla
**65 hedefin hepsi** araçta yapılır, hepsinin bir dersi, ayna görevi ve en az dört sorusu vardır ("CERTU-ready").
Bunu **tek bir test** söyler: `tests/objectives.test.mjs`'in CERTU-ready bölümü her hedef için bir çekirdek testi ve bir
tarayıcı denetimi (`tests/coverage.json`), bir öğretici, bir ayna görevi ve en az dört soru ister (ders yanı
`tests/lesson-bar.mjs`'te; `tests/lesson-coverage.test.mjs` de onu kullanır; 04 klasörü sayılmaz).

```
public/app/sheets/
  model.js       paftalar (numara, ad, pafta değerleri, pafta listesinde görünür, paftadaki revizyonlar), antet
                 yerleştirme ve değiştirme, görünüm pencereleri (bir görünüm tek paftada; listeler birçok paftada),
                 kırpma ve ölçekle boy, görünüm başlığı, ayrıntı numarası, pafta takımları
  frame.js       görünüm penceresinin dönüşümü: görünümün cm'si <-> kağıdın mm'si
  render.js      sheetDrawing: kağıt mm'sinde pafta (her görünüm kendi çizimi, kutusuyla kırpılmış; görünüm başlıkları;
                 paftadaki listeler, bulutlar, etiketler); sheetUnderlay: etkin görünümün altında soluk pafta
  titleblock.js  bizim antet tasarımımız (veri olarak yerleşim), alan altındaki etiket, antetin çizimi, revizyon tablosu
  info.js        proje bilgileri; antet alanlarının değerleri (pafta ya da proje alanı; Ölçek ve Son revizyon hesaplanır)
  revisions.js   revizyonlar (sıra, numaralama, verilmiş kilidi), revizyon bulutları ve etiketleri
  clouds.js      bulutun yayları
  list.js        pafta listesi (schedule.js'in "sheet" kaynağı)
  export.js      paftaların PDF'i: tek dosya ya da her paftaya bir dosya (numara-ad.pdf), gerçek ölçek
public/app/ui/sheets.js        sekmedeki pafta, şerit, özellikler, tutamaklar, yerinde etiket, etkinleştirme
public/app/ui/sheetdialogs.js  Yeni pafta, Görünüm koy, Liste koy, Proje bilgileri, Revizyonlar, paftaların PDF'i
public/app/check/checks-p2b.js ders 14'ün ve 15'in denetleyicisi (pafta listesi metni; PDF'in sayfaları: sayfa
                               ağacı, kalıtılan MediaBox, /Rotate, sıkıştırılmış nesne akışları, artımlı güncellemeler;
                               bitirme projesinin IFC'si ve listesi); denetim sayfasında 14 ve 15
```

- Proje dosyası sürüm 3 (`project-file.js`, sürüm 2'den ve 1'den taşıma: paftasız, boş proje bilgileri, tek revizyon).
- `core/` değişmedi (PDF `core/pdf.js sheetsPdf` ile; sayfa boyu SVG'nin mm genişlik ve yüksekliğinden), dolayısıyla
  `3d/` de değişmedi.
- Ders 14 (`lessons/14-sheets/`): öğretici, nasıl yapılır, başvuru, açıklama, ayna görevi (pafta listesi TXT ve tek PDF
  denetleyiciyle; görünüm penceresinin ayrıntıları öz-denetim listesiyle), 22 soru (11'i 3.6.a, 5'i 3.6.b; 6'sı P2b
  satırının konularında, `topic` işaretli, hedefe sayılmaz). Ders 15 (`lessons/15-capstone/`): BimApp baştan sona bir
  ev, üç dosya (IFC4, kapı listesi, PDF) denetleyiciyle.
- Deneme sınavı (`lessons/exam/`, `lessons/build-exam.mjs` bütün soru dosyalarından üretir): kısa 33, tam 65, uzun 130
  soru, süreli ya da süresiz; her turda seçenekler karışık sırada. Soruları BimApp andığı için ders malzemesidir ve
  `public/`'te değildir (marka kuralı; `tests/brand.test.mjs` artık hiçbir klasörü dışarıda bırakmaz).
- Kod incelemesinin düzeltmeleri (`tests/sheets-review.test.mjs`): paftaya konmuş bir liste silinince paftadaki kopyası
  da gider; görünüm pencereleri, antetler ve paftadaki listeler kopyalanmaz (`SHEET_PART_COPY`); yeni projenin sayacı
  P2a'daki gibidir (varsayılan revizyon `r0`); verilmiş bir revizyonun numarası değişmez (sıra, silme ya da numaralama
  onu değiştirecekse reddedilir); verilmiş bir revizyonun bulutunu götürecek pafta ya da görünüm silme reddedilir
  (Delete tuşu gibi); sıradaki pafta numarası en büyük numaradan gelir. Arayüz okunamayan saklı projeyi silmez
  (`compu-bim:autosave:unreadable` olarak ayırır ve söyler) ve dosya kurallarını tutmayan bir projeyi son iyi kaydın
  üstüne yazmaz.

## Araç boşlukları (O-T; 29 Aralık 2026 doğrulamasından sonra, yayımlanmadı)

Doğrulama tablosundaki (`docs/verify-2026-12-29.md`, o-verify dalı) araç değişiklikleri; kaynaklar, alıntılar ve
yapılmayanlar `docs/p2b-spec.md` §16'da. Çekirdek testleri `tests/tool-gaps.test.mjs`, tarayıcı denetimi
`tests/bench/tool-gaps.mjs` (kendi sunucusu 8505).

- **Gerçek yay duvar**: "Yay" kutusuyla çizilen duvar tek bir duvardır, konum çizgisi yaydır (`geom.bulge`: kirişin
  ortasından yayın ortasına işaretli uzaklık, a → b'nin solu artı; `geom/arc.js`). Uzunluk yayın uzunluğudur;
  yüzler eksene paraleldir; gövde 3°'lik parçalardan, plan çizgisi yay boyunca noktalardan; birleşimler ucun
  teğetiyle kesilir; kapı ve pencere yay boyunca yerleşir; yüzleri yarıçap ve çap ölçüsüne başvurudur; böl yayı
  ikiye böler; taşı, döndür, aynala, ölçekle yayı korur; özelliklerde "Yay (sehim)" alanı (0: düz), planda yayın
  ortasındaki tutamak. IFC'de ekseni bir IfcCircle üstünde IfcTrimmedCurve'dür. Kırp/uzat, ötele, hizala yay duvarı
  reddeder (ARC_WALL); duvarlardan çatı da. Eski dosyalar olduğu gibi açılır (yaylar düz parça zinciri kalır);
  "Tek yay duvar yap" (birden çok duvar seçiliyken özelliklerde) bir çember üstündeki zinciri tek yay duvar yapar.
- **Bağlı duvarı sürükleme**: seçili duvarın ortasındaki baklava duvarı taşır; ucu seçilmemiş bir duvara bağlıysa
  yalnız kendine dik yönde gider, bağlı uçlar onu izler; Shift kısıtı kaldırır. Taşı aracında "Ayır" (kapalıyken
  bağlı duvarlar izler, açıkken yerinde kalır).
- **Kırp/uzat çoklu, kutuyla**: sınırdan sonra boş bir yerden kutu çekilir; soldan sağa yalnız içindekiler, sağdan
  sola değdikleri; kutunun başladığı taraf kalır.
- **Ölçü**: uzatma çizgisinin ortasındaki daireye tıklamak duvar başvurusunu eksen → iç yüz → dış yüz çevirir;
  daireyi sürüklemek başka bir başvuruya taşır; yazının altındaki kare yazıyı taşır, özelliklerde "Ölçü yazılarını
  yerine koy".
- **3B kesit kutusu**: altı yüzünde tutamak; sürüklenen yüz kendi ekseninde gider.
- **Duvarın üstü birden çok ögeye bağlı**: "Üstü bir ögeye daha bağla", tek tek ayır, "Hepsini ayır"; her ögenin
  altında kalan parça ona, örtüştükleri yerde en alçağa (bizim kuralımız), hiçbiri yoksa kendi üst sınırına.
- **Fazla mahal**: aynı kapalı alandaki ikinci mahalin alanı, çevresi, hacmi 0'dır; etiketi ve listedeki alan
  hücresi "Fazla mahal" der; liste toplamı alanı bir kez sayar; IFC'ye alan miktarları yazılmaz.
- **Çoğalt** (tip düzenleyici): yeni tip seçili elemanlara verilir (kutu işaretli gelir; kaldırılabilir).

Yapılmayanlar: pencere etiketi Mark gösterir (BimApp Type Mark ile başlar; ders 11 bunu bizim kuralımız olarak
söyler); kat seviyesi 3B'de düzenlenmez (kesit ve görünüşte sürüklenir); ölçü yazısı taşınınca gösterge çizgisi
çizilmez; duvar tabanı tek döşemeye bağlanır; yay duvarı kırpma/uzatma, öteleme, hizalama yok; doğrulanmamış
davranışlar (Alt/PageUp, Döndür açısının yönü, rampa sahanlığının çizimi vb.) yapılmadı.

P2b tarayıcı denetimleri (kendi php sunucuları; ya da bir adres verin). Deneme sınavının denetimi `lessons/`'ı sunan
bir sunucu ister:

```
for b in sheets titleblocks lessons-p2b checkpage-p2b; do node --experimental-websocket bim/tests/bench/$b.mjs http://localhost:PORT; done
php -S localhost:PORT2 -t bim/lessons &          # deneme sınavı
node --experimental-websocket bim/tests/bench/exam.mjs http://localhost:PORT2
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
