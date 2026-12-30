# bim.compu.tr (çalışma adı; yayımlanmadı)

Tarayıcıda çalışan, öğretmek için yapılmış ayrı bir BIM aracının iskeleti. 3d.compu.tr (`3d/`) olduğu gibi kalır:
serbest modelleme aracıdır. Bu araç ise BIM ile çalışmayı baştan sona öğretmek için yapılır: kat seviyeleri, aileler
ve tipler, tip ve örnek özellikleri, barındırılan elemanlar, görünümler ve görünüm şablonları, listeler, paftalar,
aşamalar ve IFC ile alışveriş, BIM'in genel kavramları olarak çalışır.

## Ne olduğu, ne olmadığı

- **Özgün bir arayüzdür.** Hiçbir programın ekranı, simgeleri, menü düzeni, renkleri ya da yerleşimi kopyalanmaz.
- **Başka bir programı anmaz:** aracın kendisi, dersler, belgeler ve testler başka bir programın, üreticisinin ya da bir
  sertifika kurumunun adını, işaretini ya da dosya biçimini kullanmaz (`tests/brand.test.mjs`, sözcük listesi
  `tests/brand-words.mjs`). Dersler yalnız bu aracı ve BIM'in genel kavramlarını öğretir. Arayüzün sözcükleri genel
  mimarlık ve BIM sözcükleridir (IFC'nin ve meslek dilinin).
- Bir üreticiye özgü kapalı dosya biçimlerini okumaz, yazmaz. Alışveriş açık biçimlerledir: IFC (asıl), DXF, PDF.
- 3d.compu.tr'nin yerine geçmez, onun bir modu da değildir; iki araç ayrı yayımlanır.

Kararların ayrıntısı kullanıcının çalışma kopyasındaki plan dosyasındadır (bu depoda değil). P0 ortak çekirdek ve iskeletti; P1 (aşağıda) model çekirdeği, arayüz ve ilk derstir.

## Yapı

```
bim/
  public/                 yayımlanacak site (Cloudflare Workers static assets, kendi Worker'ı: compu-bim)
    index.html            araç (Arayüz bölümü); core/'un kopyasının yüklendiğine de bakar (<html data-core="ok 0.1.0">)
    _headers              3d.compu.tr'nin başlıkları, ayrıca noindex (henüz herkese açık değil)
    core/                 compu.tr core'un kopyası (deponun kökündeki core/; elle değiştirilmez: node scripts/sync-core.mjs)
  wrangler.jsonc          compu-bim, rotasız (YAYIMLANMAZ: bim.compu.tr/* rotası ilk sürümle eklenir)
  tests/core-sync.test.mjs  public/core/ core/ ile bayt bayt aynı mı; sayfanın çekirdek denetimi yalnız vendor istemeyen modülleri mi yüklüyor
  tests/*.test.mjs        çekirdeğin testleri (P1)
  docs/ifc-check.md       aracın IFC'sini ücretsiz bir görüntüleyicide denetlemek için liste ve form
```

Ortak çekirdek (`core/`, API'si `core/README.md`'de) yalnız tarafsız modülleri taşır: geometri, birimler, mesh,
booleanlar, 2B plan geometrisi, DXF okuma ve yazma, PDF, IFC'nin sahneden bağımsız parçaları, zip, mp4. Görünüm hattı,
editör, arayüz, saklama ve sahne biçimi bu araçta yeniden yazılacaktır; 3d.compu.tr'ninkiler paylaşılmaz.

`public/vendor/` yalnız three.js'i taşır (P1: `core/mesh.js` onu ister; Lisanslar sayfası `public/licenses/`).
`boolean.js` manifold-3d'yi, `pdf.js` Liberation Sans'ı ister (`core/README.md`, Vendor gereksinimleri); P1 ikisini
de kullanmaz. Yer tutucu sayfa yalnız vendor istemeyen modülleri yükler.

## P1: model çekirdeği

`public/app/` altında, DOM'suz ve node'da çalışan çekirdek (ayrıntı: `docs/p1-spec.md`; davranış eşlemesi
`docs/behaviour-map.md`, IFC eşlemesi `docs/ifc-map.md`, öğretim programı `docs/objectives.json`):

> `objectives.json` bizim öğretim programımızdır: 68 hedef (P1, P2a, P2b'nin 65'i ve düzey 1'in ders 16'yla gelen 3'ü,
> `inL1`), kendi kimliklerimizle ve kendi sözlerimizle (TR ve EN).
> Kimlik düzeni: `K` + iki haneli konu (K01–K19) + bir konunun birden çok hedefi varsa `.` ve bir harf (`K01.a`); tek
> hedefli konu harfsizdir (`K04`, `K17`). Her hedefin konusu (`topic`, `topicTr`), alanı (`domain`: Modeling, Display,
> Documentation) ve hangi aşamada yapıldığı (`inP1`, `inP2a`, `inP2b`) yazılıdır.
> Düzey 1'in tamamlanması (ders 16–17) için hedefler `inL1` taşır (K20.a–c, ders 17); yalnız bilgi olan hedefler
> (`concept`: araç yapmaz) dersin metninin testine bağlanır, tarayıcı denetimi yoktur. Gizli deneme sınavı 65 hedefte kalır.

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

Arayüz aşağıda (Arayüz bölümü). Çekirdekte bilerek yapılmayanlar
ve P1 dışı olanlar `docs/p1-spec.md` §12'dedir; bu adımda verilen kararlar `docs/ifc-map.md` §7'de.

Testler: `for t in bim/tests/*.test.mjs; do node $t; done` (`lib.mjs` ortak yardımcı ve örnek projedir;
`coverage.json` her P1 hedefini onu sınayan testlere bağlar).

## Arayüz

`public/index.html` aracın kendisidir (yer tutucunun çekirdek denetimi `<html data-core>` yerinde kaldı). Düzen özgündür
ve onaylı tasarıma göre kuruldu (bim yeşili; renk ve ölçüler `ui/style.css` başındaki jetonlarda). Simge az, sözcük çok:

- **Üst çubuk**: proje adı (tıklayınca **Dosya menüsü**: yeni, aç, kaydet, PDF'ler, IFC, Proje bilgileri…, Katlar ve
  akslar…, Revizyonlar…), saklama durumu, geri al/yinele; ortada **iş seçici** (1 Model · 2 Not ve ölçü · 3 Pafta ve
  liste); sağda **Komut ara** (Ctrl K), **?** Yardım, TR/EN, panel düğmesi. Arama kutusu dar pencerede daralır, 760 px
  altında simgeye döner, dil Yardım'a geçer.
- **Sol ray**: işin araçları rakamlarıyla (1–9), en altta **Tümü** (0): her komut, gruplu, bir satır açıklamayla,
  değiştir araçlarının harfleri ve eski adlarıyla (karartılmış arka planın üstünde). 620 px altında ray yerine alt çubuk.
- **Sekmeler** açık görünümler (plan, kesit, 3B, pafta) ve **＋ Görünüm**; çizimin sol üstünde **görünüm çipi** (ad ·
  ölçek ▾): kutusu "Bu görünüm" başlığıyla etiketli satırlar (Ölçek, Ayrıntı düzeyi, Çizim biçimi), Gizlileri göster,
  Geçici gizle/ayır; **İleri**: Görünürlük ve çizgiler…, Görünüm aralığı…, Altlık, Kırpma (Kırp, Çerçeve), Görünüm
  şablonu…, Tüm görünüm ayarları…, her biri bir satır açıklamayla. Yanında **Sığdır** (F); paftadaki görünüm yerinde
  düzenlenirken adı ve **Düzenlemeyi bitir** çipin yanında durur. Sağ üstte **3B penceresi**.
- **Alt yuva** (çizimin altında, yüzer): araç açıkken **araç seçenekleri** (adı, konacak tip, çizim biçimi, sık
  değerler; **Diğer ▾**: konum çizgisi, yay, çekirdeğe; "Enter bitir · Esc bırak"), seçim varken **seçim çubuğu**.
  İkisi de kutusuna sığmazsa kendini ölçer ve sığmayanları Diğer'e taşır (`ui/shell.js foldBar`; her dil ve genişlikte).
- **Sağ panel**: Özellikler | Proje; 1100 px altında çekmece (pencere bu eşiği geçince kendini ayarlar), 620 px altında
  alttan yaprak.
- **Durum satırı**: sıradaki adım (Ders 01'den başlayınca dersin adımı), bildirim, uzunluk kutusu, imlecin yeri (dilin
  sayı biçimiyle).
- **Yol gösterme**: ilk açılışta başlangıç kartı (odak "Ders 01 ile başla"da), rehberli tur, kısayollar. Klavye: menüler
  ok tuşlarıyla gezilir, Esc menüyü kapatıp odağı açan düğmeye verir; alanlarda ve çizimde odak yeşil çerçeveyle görünür.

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
  ui/main.js              kabuk: parçaları bağlar; kısayollar (Ctrl+Z, Ctrl+Shift+Z, Delete, Esc, 1–9, 0, Ctrl K, ?, F),
                          tarayıcıda saklama; tek 3B görünüm: 3B sekmesinde çizim alanını doldurur, 3B penceresinde
                          planın yanında durur, görünmezken çizilmez
  ui/shell.js             üst çubuk (proje adı › Dosya menüsü, Saklandı, işler: Model · Not ve ölçü · Pafta ve liste,
                          Komut ara, Yardım), sol ray (rakamlı 9 araç, Tümü), dar ekranda alt çubuk, menüler, Tümü
                          yaprağı, komut arama, başlangıç kartı, tur; seçim çubuğu ve denetçi için onRender, onKey,
                          updateSlot, setPanel
  ui/commands.js          her komutun tek listesi (ray, Tümü ve arama okur): register, provide, search, RAIL
  ui/sample.js            Örnek ev: çekirdekle kurulan iki katlı küçük ev, kesiti ve A101 paftası
                          (localStorage "compu-bim:autosave", değişiklikten 1 sn sonra), dil ("compu-bim:lang", ?lang=en)
  ui/selbar.js            seçim çubuğu (çizimin altında, seçim varken): ne seçili, Tip, Taşı T · Kopyala K · Döndür D ·
                          Aynala A · Hizala H · Kırp/Uzat U · Böl B (EN kendi baş harfleri), Diğer (seyrek araçlar,
                          geçici gizle/ayır, etiketle, tipi düzenle), Özellikler, Sil; sığmayan araçlar sondan başlayarak
                          (Böl, Kırp/Uzat, Hizala, Aynala, Döndür, ad, Kopyala, Taşı) ölçülerek Diğer'e iner
  ui/properties.js        özellikler: kategori, tip ve kat; tip seçici; "Bu elemanın değerleri" (burada değişir): en çok
                          5 temel alan açık, gerisi ne tuttuğunu söyleyen kapalı gruplar (duvarın bağlantıları ve biçim
                          de); "Tipin değerleri" (yalnız gösterilir, kaç elemanın paylaştığı) "Tüm alanlar (N)" altında,
                          Tipi düzenle; formül değerinde ƒ; uyarılar; çoklu seçimde ortak değerler, farklı değer "—"
  ui/viewprops.js         seçim yokken: ne yapılacağını söyleyen satır, görünümün ölçeği ve ayrıntısı, kapalı "Tüm görünüm
                          ayarları" (proje adı ve birim Dosya › Proje bilgileri'nde); 3B görünümün grubu yalnız 3B
                          görünürken (sekmesinde ya da 3B penceresinde)
  ui/views.js             sekmeler ve görünüm çipinin kutusu (renderStrip); plan ilk açılışta görünüş işaretleri
                          dışarıda bırakılarak modele sığdırılır (en az 12 × 8 m; boş planda oda boyu bir alan)
  ui/typeeditor.js        tip düzenleyici (taslak üzerinde; Uygula tek geri alma adımı): Çoğalt, Yeniden adlandır, Sil;
                          tip değerleri; katmanlar (canlı denetim, kesit çizimi); yüklenebilir ailelerde aile
                          parametreleri ve formüller, hatanın yeri işaretli
  ui/levels.js            kat seviyeleri ve akslar
  ui/browser.js           Proje paneli: kat planları, kesitler, 3B açık; Diğer görünümler, Paftalar, Listeler, Görünüm
                          şablonları; kapalı ve "ileri": Aileler ve tipler (kategori › aile › tip, sayılarıyla; kitaplık),
                          Malzemeler; altta Katlar ve akslar…, Proje bilgileri…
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
node --experimental-websocket bim/tests/bench/privacy.mjs [http://localhost:PORT] [resim klasörü]   # şartlar ve gizlilik (public/sartlar), Kayıtlı çalışmayı sil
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
hedef bir çekirdek testine ve bir tarayıcı denetimine bağlı) ve her birinin bir öğreticisi ve en az dört sorusu var
(`tests/lesson-coverage.test.mjs`). Dersler: `lessons/` (01, 02, 03, 05, 06, 07; 04 yok, nedeni ve bütün kapsama
tablosu `lessons/README.md`'de). 3–5 öğrenciyle pilot başlayabilir. IFC yazıcıları dosyaya yazdıklarında ayrıldığı
için, böyle bir seçime bağlı denetimler uyarıdır.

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
- Denetim sayfası (`public/app/check/`) bütün dersleri sunar (`?lesson=NN`); beklentileri yalnız `app/check/lessons.js`.dedir
  (her dersin `check.mjs`.i de onları kullanır; `tests/lesson-checkpage.test.mjs`). Duvar boşluğu denetimi artık uyarıdır
  (IFC yazıcıları duvar boşluğunu farklı yazar).

Bilerek yapılmayanlar ve eksikler:

- Yay döşeme, tavan, çatı sınırlarında ve korkuluk yolunda düz parçalarla tutulur (en çok 15°); duvar ise O-T'den
  beri gerçek bir yaydır (aşağıda, "Araç boşlukları"). Sürüklenen duvar ucu, ona bağlı seçilmemiş duvarı bırakır
  (aracın kuralı, `docs/p2b-spec.md` §16); ortak ucu birlikte sürüklemek için birden çok seçili duvarın ucu
  sürüklenmez. Rampa sınırı yalnız düz bir dikdörtgendir; rampa sahanlığı yok. Alt ve PageUp'ın araçta işi yok
  (`docs/behaviour-map.md` §10). Kat seviyeleri
  yalnız "Katlar ve akslar" penceresinde düzenlenir (kesit ve görünüşte düzenleme P2 ile).
- Döndür'ün yazılan açısının yönü ve Akslarla taşınır'ın başlangıç değeri aracın kendi kuralıdır.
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
notlar ve listeler). Öğretim programının hedeflerinden 35'i P2a'dadır (`docs/objectives.json`, `inP2a`); her biri bir çekirdek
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
- **Dersler 08–13** (`lessons/`, durum tablosu `lessons/README.md`): her P2a hedefinin bir öğreticisi ve en az dört
  sorusu var; denetleyiciler (08 ve 12 IFC4, 11 ve 13 liste TXT'si) `public/app/check/checks-p2a-a.js`,
  `checks-p2a-b.js`, denetim sayfasında.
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
§25–§33; IFC'ye yazılmayanlar `docs/ifc-map.md` §9. Öğretim programının K18.a ve K18.b hedefleri P2b'dedir
(`inP2b`); bununla **65 hedefin hepsi** araçta yapılır, hepsinin bir öğreticisi ve en az dört sorusu vardır.
Bunu **tek bir test** söyler: `tests/objectives.test.mjs`'in "done bar" bölümü her hedef için bir çekirdek testi ve
bir tarayıcı denetimi (`tests/coverage.json`), bir öğretici ve en az dört soru ister (ders yanı `tests/lesson-bar.mjs`'te;
`tests/lesson-coverage.test.mjs` de onu kullanır; 04 klasörü sayılmaz).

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
public/app/ui/sheetdialogs.js  Yeni pafta (antet tek satırda kâğıt boyuyla; "İçine konacak görünüm"), Görünüm koy, Liste koy,
                               Proje bilgileri (proje adı ve uzunluk birimi de), Revizyonlar, paftaların PDF'i
public/app/check/checks-p2b.js ders 14'ün ve 15'in denetleyicisi (pafta listesi metni; PDF'in sayfaları: sayfa
                               ağacı, kalıtılan MediaBox, /Rotate, sıkıştırılmış nesne akışları, artımlı güncellemeler;
                               bitirme projesinin IFC'si ve listesi); denetim sayfasında 14 ve 15
```

- Proje dosyası sürüm 3 (`project-file.js`, sürüm 2'den ve 1'den taşıma: paftasız, boş proje bilgileri, tek revizyon).
- `core/` değişmedi (PDF `core/pdf.js sheetsPdf` ile; sayfa boyu SVG'nin mm genişlik ve yüksekliğinden), dolayısıyla
  `3d/` de değişmedi.
- Ders 14 (`lessons/14-sheets/`): öğretici, nasıl yapılır, başvuru, açıklama (pafta listesi TXT ve tek PDF
  denetleyiciyle), 22 soru (11'i K18.a, 5'i K18.b; 6'sı P2b satırının konularında, `topic` işaretli, hedefe
  sayılmaz). Ders 15 (`lessons/15-capstone/`): baştan sona bir ev, üç dosya (IFC4, kapı listesi, PDF) denetleyiciyle.
- Deneme sınavı (`lessons/exam/`, `lessons/build-exam.mjs` bütün soru dosyalarından üretir) **kullanıcının kararıyla
  gizlidir**: dosyaları ve testleri durur, hiçbir yerden bağlantı verilmez, `public/`'te değildir ve hiçbir yayım onu
  sunmaz. Sınav P1, P2a ve P2b'nin 65 hedefini kapsar (düzey 1'in `inL1` hedefleri çekilmez). Kısa 33, tam 65, uzun 130 soru, süreli ya da süresiz; her turda seçenekler karışık sırada.
- Kod incelemesinin düzeltmeleri (`tests/sheets-review.test.mjs`): paftaya konmuş bir liste silinince paftadaki kopyası
  da gider; görünüm pencereleri, antetler ve paftadaki listeler kopyalanmaz (`SHEET_PART_COPY`); yeni projenin sayacı
  P2a'daki gibidir (varsayılan revizyon `r0`); verilmiş bir revizyonun numarası değişmez (sıra, silme ya da numaralama
  onu değiştirecekse reddedilir); verilmiş bir revizyonun bulutunu götürecek pafta ya da görünüm silme reddedilir
  (Delete tuşu gibi); sıradaki pafta numarası en büyük numaradan gelir. Arayüz okunamayan saklı projeyi silmez
  (`compu-bim:autosave:unreadable` olarak ayırır ve söyler) ve dosya kurallarını tutmayan bir projeyi son iyi kaydın
  üstüne yazmaz.

## Ders 17: paftaların durumu ve kayıt (yayımlanmadı)

ISO 19650'ye giriş dersinin (bim/lessons/17-iso-19650) araçtaki hafif alıştırması; standardın kendisi değil.
`sheets/states.js`: her paftanın bilgi kabı durumu (devam eden çalışma, paylaşıldı, yayımlandı) ve projenin geçiş kaydı
(arşiv); geçişler, tarih ve not kuralı `docs/behaviour-map.md` §35'te. Arayüz: paftanın özelliklerinde "Bilgi kabı
durumu" ve "Durum ve kayıt…", Tümü › Pafta ve revizyon › "Paftaların durumu" (`ui/statesdialog.js`). İki parça da
3. sürüm dosyada isteğe bağlıdır. Çekirdek testleri `tests/lesson17-states.test.mjs`, tarayıcı denetimi
`tests/bench/states.mjs` (kendi sunucusu 8287). Adlandırma kuralı eklenmedi: kaynak rehberde ulusal ekten gelir.
Dosya açılırken kayıt, `moveSheet`'in yazdığı kadar sıkı denetlenir (gözden geçirmeden sonra): gerçek bir tarih
(`isDate`), kuralların izin verdiği bir geçiş, 1–200 karakterlik (`NOTE_MAX`) bir not. Yardım › Dersler 16 ve 17'yi
de listeler.

## Ders 18: bitirme projeleri (düzey 3, yayımlanmadı)

Bitirme projeleri dersi (bim/lessons/18-capstone-projects): zorluğu artan dört brif (tek katlı ev; merdivenli iki katlı
ev ve pafta takımı; bilgi gereksinimleri tablosuyla üç katlı küçük ofis bloğu; serbest brif), rubrik (`rubric.json`:
sekiz ölçüt, dört düzey, çapalar, otomatik kanıt ve değerlendiricinin payı, üç değerlendirme yolu, kısa savunma).
`app/check/checks-capstone.js`: brifler (`BRIEFS`) ve denetim; açık proje (`checkProject`), kaydedilmiş proje dosyası,
IFC4, paftaların PDF'i, listelerin metinleri, ara kayıtlar (aynı proje kimliği, daha az adım), portfolyo sayfası
(ağdan bir şey yüklemiyor) ve bütün paket (`checkDeliverables`); `evidence` rubriğin otomatik kanıtıdır, not değil.
Arayüz: Yardım › "Bitirme projesi denetimi" (`ui/capstone.js`, sözcükleri `strings-capstone.js`); paket ders dosyası
denetimi sayfasında birlikte denetlenir (`app/check/?lesson=18.1` … `18.4`, birden çok dosya). Hiçbir şey gönderilmez.
Hedefler K21.a, K21.b ve K21.c (yalnız bilgi), `inL3`. Çekirdek testleri `tests/lesson18-capstone.test.mjs` (her brifin
çekirdekle kurulan örnek çözümü, `tests/capstone-ref.mjs`, geçer; bozulmuş türevleri doğru yerden kalır),
`tests/lesson18-text.test.mjs`, `tests/lesson18-tool.test.mjs`; tarayıcı denetimi `tests/bench/capstone.mjs` (kendi
sunucusu 9104). IDS denetimi düzey 2'dedir ve henüz yok. Ders 15'in adı "Düzey 1 son görevi" oldu (klasörü ve
kimlikleri aynı). Deneme sınavı düzey 3'ün hedeflerini de çekmez. Denetimin raporu portfolyoda da gösterilir (aşağıda,
Düzey 3: Portfolyo ve ders 25).

## Araç boşlukları (O-T; 29 Aralık 2026 doğrulamasından sonra, yayımlanmadı)

Doğrulama turundaki araç değişiklikleri; aracın kuralları ve yapılmayanlar `docs/p2b-spec.md` §16'da. Çekirdek testleri `tests/tool-gaps.test.mjs`, tarayıcı denetimi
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

Yapılmayanlar: pencere etiketi Mark gösterir (bizim kuralımız; ders 11 böyle söyler); kat seviyesi 3B'de düzenlenmez (kesit ve görünüşte sürüklenir); ölçü yazısı taşınınca ok çizgisi
çizilmez; duvar tabanı tek döşemeye bağlanır; yay duvarı kırpma/uzatma, öteleme, hizalama yok; doğrulanmamış
davranışlar (Alt/PageUp, Döndür açısının yönü, rampa sahanlığının çizimi vb.) yapılmadı.

Arayüzün denetimleri (tasarim.md): `tests/bench/shell.mjs` kabuğu (başlangıç kartı, rakamlar, Tümü, arama, menüler,
işler, 3B penceresi, beş genişlikte düzen), `tests/bench/context.mjs` seçime bağlı parçaları (seçim çubuğu ve harf
tuşları, altı genişlikte ve iki dilde çubuk sığar, sığmayan araçlar Diğer'de, çizim yerinde kalır; gruplu özellikler; seçim yokken görünüm; Proje bilgileri'nde ad ve
birim; Proje paneli; Yeni pafta'da İçine konacak görünüm; PDF listesi; mahal etiketinin boyu) sınar.
`tests/bench/terms.mjs` meslekteki İngilizce terimleri (Türkçe arayüzde aracın ipucunda ve özellik başlıklarının
açıklamasında; `public/app/terms.js`, `lessons/terms.json`'dan) sınar; terms.json değişince
`node bim/tests/gen-terms.mjs` `public/app/terms-data.js`'i yeniden yazar (`tests/terms.test.mjs` aynı olduğunu denetler).

P2b tarayıcı denetimleri (kendi php sunucuları; ya da bir adres verin). Gizli deneme sınavının denetimi `lessons/`'ı
sunan bir sunucu ister:

```
for b in sheets titleblocks lessons-p2b checkpage-p2b; do node --experimental-websocket bim/tests/bench/$b.mjs http://localhost:PORT; done
php -S localhost:PORT2 -t bim/lessons &          # deneme sınavı
node --experimental-websocket bim/tests/bench/exam.mjs http://localhost:PORT2
```

## Düzey 1: IFC inceleyici ve ders 16 (yayımlanmadı)

Bir IFC dosyasını (IFC2X3, IFC4, IFC4X3; FILE_SCHEMA'ya göre) **salt okunur** açan inceleyici: **Dosya menüsü** ›
**IFC dosyası aç ve incele…**, komut **IFC incele** (Tümü'nde ve aramada), dosyayı araca bırakmak; inceleyicide **Bu
projenin IFC'si** projeyi indirmeden açar. Proje değişmez (geri alma adımı yazılmaz); seçim **Projede seç** ile değişir.

```
public/app/ifcview/read.js   inspect(text): şema ve başlık, GlobalId'li varlıkların sayıları, mekânsal ağaç (birleşme,
                             yuvalama, içerme), bir varlığın öznitelikleri (adı bilinmeyen sıra numarayla), tipi,
                             malzemeleri, özellik ve miktar setleri (kendi ve tipin), bulunduğu yer, boşluk ve dolgular;
                             STEP okuyucusu check/ifccheck.js readStep
public/app/ifcview/geom.js   shapes(file): Body gösterimleri üçgen olarak (metre): yerleştirme zinciri, çekilmiş katı
                             (dikdörtgen, daire, serbest profil; çoklu çizgi ve indeksli eğri, üç noktalı yay), üçgen ve
                             çokgen yüz setleri (PnIndex), yüzlü katı, eşlenmiş öğe; boolean sonucunda ilk işlenen çizilir
                             ve kesmenin yapılmadığı söylenir, boşluklar oyulmaz (söylenir); okunamayan her şey adıyla
                             "çizilmedi"; renkler yüzey stilinden. Okunamayan ya da kendine dönen bir yerleştirme
                             ürünü tahmin edilen bir yere (başlangıç noktasına) koymaz: ürün "çizilmedi" olur, nedeni
                             paylaşan her üründe söylenir. Kendini tutan eşlenmiş öğe izlenmez ("döngü"); dosya başına
                             öğe ve üçgen bütçesi var ("sınır"), küçük bir dosya okuyucuyu donduramaz. Dönüşüm işlecinin
                             Axis2'si okunur (aynalayabilir); eksen varsayılanları IFC'nin IfcFirstProjAxis ve
                             IfcSecondProjAxis'i gibi. main: ilk sığdırma, modelden uzakta duran işaret nesneleri
                             (vekil, açıklama, coğrafi öğe) olmadan; "Tümünü göster" hepsini sığdırır
public/app/ui/ifcview.js     diyalog: Yapı | Sayılar | Dosya, kendi 3B görünümü (seçim, Sığdır, Tümünü göster,
                             Seçilene git, Eksik çizilenler), sağda seçilenin verisi; kendi IFC'mizde GlobalId'si
                             projede olan eleman; UTF-8 okunamayan bayt ham 8 bitlik Latin metni olarak okunur
public/app/strings-ifcview.js  sözleri (TR, EN)
tests/ifcview.test.mjs       örnek dosyalarda: hepsi okunur, sayılar sabit, ağaç, ayrıntılar, geometri, tur (GlobalId'ler
                             dışa aktarımdan dışa aktarıma), IFC2X3 ve IDS testlerinin bütün IFC'leri, bozuk dosya, 2 MB < 5 sn
tests/bench/ifcview.mjs      K19.a–c arayüzden (kendi sunucusu 9003)
tests/fixtures/openbim/      açık örnek dosyalar (buildingSMART; CC BY 4.0, CC BY-SA 4.0, CC BY-ND 4.0; README orada)
```

Ölçülen: 2 MB'lık bir IFC (1200 duvar) node'da okunup çizilmeye hazır hâle ~0,2 sn'de, tarayıcıda ~0,1 sn'de gelir.
Öğretim programının K19.a–c hedefleri (`inL1`) ders 16'dadır (`lessons/16-openbim-ifc/`): öğretici, nasıl yapılır,
başvuru, açıklama, 15 soru. Yapılmayanlar: boşlukların oyulması, boolean kesmeler, süpürülmüş ve eğri yüzeyli
katılar, IfcCompositeCurve ve IfcTrimmedCurve profilleri, IfcLinearPlacement (hepsi "çizilmedi"/"kısmen" diye
listelenir); IFC 4.3 yazma (araç IFC4 yazar).

```
node --experimental-websocket bim/tests/bench/ifcview.mjs http://localhost:PORT
```

## Düzey 3: Portfolyo ve ders 25 (yayımlanmadı)

**Dosya menüsü** › **Portfolyo** (Tümü'nde ve aramada da): bu tarayıcıdaki proje ve dosyadan eklenen projeler; her
birinde paftalar (görüntü ve PDF), görünümler (plan, kesit; 3B görünümün bir görüntüsü), listeler, özetiyle IFC
(sayılar, katlar), bir bitirme görevinin denetimi, değişiklik geçmişinin özeti (bu oturumun geri alma adımları,
revizyonlar, paftaların durum kaydı) ve kısa bir değerlendirme seçilir. Çıktı: çevrimdışı tek bir HTML (stil içinde,
görüntüler data: adresi, betik ve başka sitenin adresi yok), aynı içerikte bir PDF (`core/pdf.js` sheetsPdf) ve
isteğe bağlı bir zip (`core/zip.js`: IFC, paftaların PDF'i, listelerin metni). Kapakta dürüst not: "Bir eğitim aracında
yapıldı". Paftalar ve görünümler base64 değil, metin olarak data: adresidir (dörtte bir küçük); zip yapılınca IFC ve
paftaların PDF'i sayfada ikinci kez taşınmaz, sayfa onların zip'teki yerini söyler. 25 MB'ın üstünde uyarı, çizilenlerin
toplamı 50 MB'ı geçince portfolyo hiç yapılmaz (HTML, PDF ve zip birleştirilmeden durur; ikisi de bizim kuralımız).
Sayfada ve PDF'te yön denetim karakterleri (U+202A-U+202E, U+2066-U+2069) kaldırılır. Sayfanın başında
`<meta name="generator" content="bim.compu.tr portfolio">` vardır: ders 18'in denetimi aracın sayfasını bundan tanır.

**Gizlilik varsayılandır:** hiçbir şey yüklenmez, hiçbir şey sayılmaz; ad, okul, iletişim boş başlar, yalnız sayfa
açıkken tutulur (tarayıcı deposuna yazılmaz), **Kişisel alanları temizle** üçünü birden boşaltır, kutuyu yeniden
işaretler ve onlarla yapılmış dosyaları da bırakır (indirme düğmeleri gider); antetlerin kişi
alanları (çizen, kontrol eden, tasarlayan, onaylayan, yazar, müşteri, adres, kurum, revizyonu veren ve alan) öğrenci
işareti kaldırmadıkça boşaltılır; PDF'in yazarı boştur. Bitirme görevinin denetimi aracın kendi denetimleriyle ve düz
bir gereksinim listesiyle yapılır (ders 15'in görevi ve ders 18'in dört brifi; `registerBrief` ile yenisi eklenir); IDS
ile denetim sonra gelecek.

**Bitirme denetimi portfolyoda:** bir proje için bir brif seçilince portfolyo o brifin denetim raporunu gösterir (HTML
ve PDF): düz sözcüklerle gereksinim listesi (denetçinin kendi brifinden yazılır), denetim başına bir satır, rubriğin
ölçüte göre otomatik kanıtı (model, bilgi, belgeler, değişim, geçmiş, paket) ve ara kayıtlarla portfolyo sayfasının
kendisinin ders dosyası denetimi sayfasında denetlendiğini söyleyen not; not verilmez. Ders 18'in denetimi önce
Yardım › Bitirme projesi denetimi'nde çalıştırılmışsa portfolyo o projeyi aynı brifle başlatır. Denetim, kişi alanları
boşaltılmadan önceki projeye bakar (brif onların dolu olmasını ister), ama rapor bir alanın dolu olup olmadığını söyler,
içeriğini yazmaz: portfolyoya ad girmez; rapor bunu da bir satırla söyler (paftalar, IFC ve PDF o alanları boş
gösterir). Seçimler projeye aittir: başka bir proje açılınca (başka GUID) varsayılanlarına döner, önceki projenin
değerlendirmesi taşınmaz. Portfolyonun yaptığı HTML, paketin portfolyo sayfası olarak ders dosyası
denetiminden geçer (`tests/bench/portfolio-capstone.mjs`).

```
public/app/portfolio/collect.js  bir projenin portfolyodaki payı; PEOPLE, peopleIn, withoutPeople; ifcSummary
public/app/portfolio/briefs.js   bitirme görevleri (gereksinim listesi + aracın denetimleri); ders 15, ders 18'in brifleri
public/app/portfolio/html.js     tek, kendi içinde HTML      portfolio/pages.js  PDF'in sayfaları (SVG, mm)
public/app/portfolio/index.js    buildPortfolio(...) -> {html, pdf, zip, files, over}; aynı girdi ve tarih aynı baytlar
public/app/ui/portfolio.js       pencere; 3B görüntü ekran dışında çizilir (JPEG)
tests/portfolio.test.mjs         çekirdek (K21.p, K21.q)   tests/bench/portfolio.mjs  arayüz; HTML açılırken 0 ağ isteği
tests/lesson25-text.test.mjs     K21.r (yalnız bilgi)      lessons/25-portfolio       ders 25
tests/portfolio-capstone.test.mjs  portfolyoda bitirme raporu (K21.a, K21.q)   tests/bench/portfolio-capstone.mjs  arayüz
```

Amaçlar K21.p, K21.q, K21.r (`inL3`); bitirme projesi (ders 18) K21.a, K21.b, K21.c. Düzey 3'te altı amaç var, ikisi
yalnız bilgi (K21.c, K21.r); bitiş çubuğu 77 amacın hepsini kapsar. Gizli deneme sınavı düzey 1'in ve düzey 3'ün
amaçlarını çekmez (65 amaç, 354 soru; `lessons/build-exam.mjs` yeniden üretir, değişmedi).

## Pilot (yayımlanmadı)

Beş kişiye kadar, yalnızca 18 yaş ve üstü öğrencilerle, yalnızca bu araçla yapılan bir deneme: derslerin gerçek
süresi, takılınan yerler, ders dosyası denetiminin doğru karar verip vermediği. Hukuki metinler taslaktır; bir avukat
okumadan pilot başlamaz (sorular `pilot/aydinlatma-ve-riza.md` sonunda).

- **Form** (`public/pilot/`): araçtan bağlantı yok, adresi eğitmen rehberindedir. Önce 18 yaş sorusu, sonra
  aydınlatma metni ("okudum, bilgi edindim"), ayrı ve isteğe bağlı alıntı rızası; sonra her ders için saatler,
  takılınan yerler, denetim sonucu, zorluk, soru puanı. Hiçbir istek yapmaz (içerik politikası her bağlantıyı
  yasaklar); taslak tek bir localStorage kaydındadır, açılışta "Sizin mi?" diye sorar. Tek çıktısı öğrencinin
  kaydettiği zip'tir; aracın dosyalarının kişi alanlarını ve proje adını temizler. Yerel bir sunucu ister
  (`file://` ile boş kalır).
- **Öğrenciye:** `pilot/ogrenci-yonergesi.md`, `pilot/student-brief.en.md`. **Eğitmene:** `pilot/egitmen-rehberi.md`
  (oturumlar, sunma, elden teslim, silme, rapor şablonu). **Metinler:** `pilot/aydinlatma-ve-riza.md`,
  `pilot/notice-and-consent.en.md`; maddeler `pilot/legal-requirements.json`.
- **Eğitmenin bilgisayarında:** `node scripts/pilot-form-copy.mjs --out <depo dışı> --set "[…]=…" [--core-consent]`
  yer tutucuları yalnızca kopyada doldurur; `node scripts/pilot-import.mjs --out <depo dışı> <zip'ler>` zip'leri okur,
  dosyaları yeniden temizler, kişisel görünen dosyayı bekletir, ders denetimlerini çalıştırır ve `ozet.md` yazar;
  `--delete Ö3` bir kodu siler ve özeti onsuz yeniden yazar. İkisi de depo içine ve bir git çalışma ağacına yazmayı
  reddeder: öğrenci dosyası depoya hiç girmez. Gizli deneme sınavı pilotta kullanılmaz.

```
for t in bim/tests/pilot-*.test.mjs; do node $t; done
node --experimental-websocket bim/tests/bench/pilot.mjs http://localhost:PORT     # php -S localhost:PORT -t bim/public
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
