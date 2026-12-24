# 3d.compu.tr

Tarayıcıda çalışan, öğretmek için yapılmış, fareyle kullanılan bir 3B modelleme aracı. Kurulum
yok, hesap yok, sunucu yok. compu.tr kodu sayfalara nasıl gömüyorsa 3d.compu.tr de sahneleri öyle
gömer: bir ders sayfası her adımda bir sahne, bir görev ve otomatik kontroller verir.

## Yapı

```
3d/
  public/                 yayımlanan site (Cloudflare Workers static assets, kendi Worker'ı: compu-3d)
    index.html            tam ekran araç (sahne bu tarayıcıda saklanır; #x= bağlantısı sahne getirir)
    embed/index.html      başka sitelere gömülen çerçeve
    embed.js              sayfaların yüklediği betik (<div class="compu3d">)
    app/
      mesh.js             düzlemsel çokgen yüzlü mesh ve işlemleri: çek-it, uzat, inset, üçgenlerden yüzlere
      boolean.js          birleştirme ve çıkarma (manifold-3d, WebAssembly; ilk kullanıldığında yüklenir)
      scene.js            sahne biçimi (sayfalarda ve bağlantılarda), nesneler, dönüşümler
      editor.js           görünüm, seçim, araçlar, yakalama, geri al (three.js)
      ui.js               araç çubuğu, panel, ipuçları, kısayollar, görev şeridi
      checks.js           görev kontrolleri
      strings.js          Türkçe ve İngilizce metinler, ipuçları, kısayol haritaları
      export.js, link.js  STL / glTF indirme; sahneyi bağlantıda taşıma
      plan2d.js           2B plan geometrisi: çizgilerden duvar (tek ya da çift çizgi), dış çizgi, ofset, kırp, uzat, köşe
      dxf.js              AutoCAD çizimi (ASCII DXF) okuyucu: katmanlar, birim, bloklar
      plansvg.js          vektör plan paftası (SVG): poşe, kapı açılışı, pencere işareti, ölçü zinciri, aks, kot
      main.js             sayfa: tam araç ya da gömülü çerçeve
    vendor/               three.js 0.188 (MIT), three-mesh-bvh 0.10.1 (MIT), manifold-3d 4.0.0 (Apache-2.0)
  scripts/dev-router.php  yerel önizleme
  tests/                  birim testleri ve ders deneme sayfası
```

Araç içinde uzunluklar santimetredir; sahnenin birimi (m, cm, mm) okurun gördüğü ve yazdığı birimdir.
Z yukarıdır. STL milimetre olarak, glTF metre ve Y yukarı olarak yazılır.

## Araçlar

- Seç (kutuyla seçim: soldan sağa içinde kalanlar, sağdan sola değenler), Taşı (köşe, kenar ve
  eksen yakalamalı; "x5" dizi kopya), Döndür, Ölçekle.
- Dikdörtgen, Daire, Çizgi: yere çizilen yüz bir nesne olur; bir yüzün üzerine çizilen şekil o yüzü
  böler (`boolean.js` `splitFace`, manifold-3d'nin 2B işlemleriyle). Bölünen yüz içeri itilip öbür
  tarafa ulaşınca açıklık açılır (`punchThrough`): kapı, pencere.
- Çek-it, Uzat, İçe kopyala; birleştirme, çıkarma, kesişim.
- Şerit metre: iki nokta arası mesafe; bir kenardan başlayınca ona paralel yardımcı çizgi bırakır
  (uzaklık yazılır). Yardımcı çizgiler ve kesişimleri yakalanır; Shift basılıyken hiza kilitlenir.
- Mimari: Duvar (tip ve kalınlık, sol yüz / eksen / sağ yüz hizası, L ve T birleşimleri), Döşeme
  (üst yüzü kat kotunda), Mekan (duvarların içine tek tıkla net alanı doldurur), Kolon, Aks (1, 2... /
  A, B... adlı yardımcı çizgiler), Çatı (düz parapetli, tek eğimli, beşik, kırma), Merdiven (kat
  yüksekliğinden rıht ve basamak, 2R+G, sahanlık; üst döşemede merdiven boşluğu), Parsel (çekme
  mesafeleri, TAKS, KAKS, Hmax), Kütüphane (pencere ve kapı duvara konur; parapet kat kotundan).
- 2B'den 3B'ye: bir AutoCAD çizimi (.dxf) ya da altlık görsel (taranmış eskiz, kadastro, vaziyet; iki
  nokta ve bilinen bir uzunlukla ölçeklenir) İçe aktar ile gelir. Seçili çizgiler, düz bir çizim ya da
  çizilmiş bir dış çizgi "Çizimden yap" ile duvara (içe / eksen / dışa; çift çizgide aradaki mesafe
  kalınlık, çizgideki boşluk kapı ya da pencere), döşemeye ya da mekana döner; çizim gizlenir.
  Döşemenin ya da bir çizimin kenarı boyunca çizilen duvar içe kalınlaşır (döşemeden taşmaz). Kısa kalan
  duvar ucu yakındaki duvara uzanır.
- 2B çizim takımı: Ofset (paralel kopya, uzaklık yazılır), Kırp, Uzat (çizgiye ya da duvar yüzüne),
  Köşe birleştir (yarıçap yazılır). Plan görünümü dönmez: sol sürükleme kutuyla seçer, orta ya da sağ
  tuş kaydırır; dokunmatik yüzeyde iki parmak kaydırır, kıstırma yaklaştırır, Option ile iki parmak döndürür.
- Duvarlar bir ağdır: taşınan duvarla köşede ya da T'de birleşen duvarların uçları birlikte gelir; tıkla
  yapılan mekanlar yeni duvarlara göre yeniden dolar. Döşeme duvarların içine tıklanınca dış yüzlere kadar
  dolar; Kat ekle yeni kata alttakinin döşemesini koyar.
- Taşıyıcı (yapının yükseldiği sırayla): akslar ve kolonlar; Kirişleri koy (aynı akstaki komşu kolonlar
  arasına 25/50, üst yüzü döşeme üstünde); Döşemeyi koy (kirişlerin dış yüzüne kadar, üst katın kotunda);
  Duvarları ör (her kirişin altına, kolon yüzünden kolon yüzüne, kiriş altına kadar dolgu duvar); Temel
  (tekil, sürekli ya da radye; üst yüzü -1,00, kolonlar temele iner). Önce duvar çizenler için Taşıyıcı öner:
  köşelere, T birleşimlerine ve en çok 5 m arayla kolon, duvar boyunca kiriş; duvarlar kiriş altına iner.
  Duvarlar kolon yüzünde biter, kiriş altında durur.
- Örnek modeller (Kütüphane'de; gömülü çerçevede yok): `public/examples/<ad>.json` sahneleri, `ui.js`
  `EXAMPLES` listesinde. İlki "İki katlı ev, arazisiyle": taşıyıcılı, mekanları adlı, eşyalı, kırma çatılı bir
  ev; eş yükselti çizgilerinden arazi, parsel ve imar değerleri, yol, kaldırım, giriş yolu, bahçe duvarı,
  ağaçlar. Yeni bir örnek yerel önizlemede araçla kurulur ve sayfadan `fetch("/__save/examples/<ad>.json",
  {method: "POST", body: JSON.stringify(SC.toJSON(scene))})` ile kaydedilir (yalnız `scripts/dev-router.php`
  ile; sitede bu uç yoktur).
- Betikle yerleştirme (ders sayfaları, örnekler): `placeItem(tür, ölçüler, nokta, dönüş)` pencere ve kapıyı
  noktaya en yakın duvar yüzüne, eşyayı kat zeminine koyar; `addRoomAt(nokta, ad)`, `addSlabAt(nokta)`.
- Araç takımları: Mimari (varsayılan), Kütle, Arazi, Hepsi; seçim kipleri yalnız Hepsi'de görünür.
- Katlar zincirdir: kat yüksekliği değişince üsttekiler kayar, üst döşemeye uzanan duvar, mekan,
  kolon ve merdivenler birlikte değişir; kat üste kopyalanır (tip kat), alta bodrum eklenir.
- Pafta: plan (kat kotundan 1,20 m'de kesit, kesilen duvarlar poşeli), dört cephe (kuzeye göre),
  güneş gölgeli beyaz maket, A4-A1 1:50-1:500 ölçekte PNG; plan ayrıca vektör (SVG, yazdır / PDF):
  ölçü zincirleri, kapı açılışları, pencere işaretleri, mekan adı ve alanı, akslar, kot, kuzey, ölçek
  çubuğu. Mahal listesi, katların brüt alanı ve imar tablosu panelde.
- Eşler: kopyalar aynı tipin eşidir (birini değiştirmek Hepsi ya da Yalnız bu); Eş yap ayrılmış
  kopyaları yeniden bağlar.
- Gövde denetimi (açık kenarlar kırmızı), Gövdeyi onar, Temizle (aynı düzlemdeki yüzleri birleştirir).
- Birimler (m/cm/mm, "4,5 m" gibi birimli giriş), ölçeğe göre büyüyen ızgara, iki fare düzeni
  (Kolay; CAD: orta tuş döndürür, sol tuş kutuyla seçer).

## Nesne modeli

Grup, bileşen ve katman yok. Her şey bir nesnedir ve dört soruyu dört alanla cevaplar
(app/kinds.js, app/scene.js):

| Soru | Alan | Kullanıcının gördüğü |
|---|---|---|
| Nedir? | `kind` | panelde "Nedir?": Genel, Duvar, Döşeme, Kolon, Pencere, Mobilya, Mekan, Grup, Kat, Parsel... |
| Nereye ait? | `parent` | tek ağaç: Kat › Grup › parça; çift tıklama içine girer, Esc çıkar, dışarısı soluk |
| Neyle aynı? | `type` | kopya her zaman eştir; biçim değişince "Hepsi / Yalnız bu" (yerleştirilen şeylerde Hepsi önce seçili) |
| Neyin içinde? | `host` + `void` | pencere, kapı, boşluk duvara bağlıdır; açıklık türetilir: taşınınca taşınır, silinince duvar kapanır |

Katlar (`storey`) kotlu birer nesnedir; ilk kat eklenince var olan her şey Zemin Kat olur, yeni
çizimler içinde bulunulan katın döşemesine yapılır. Eski sahneler okunurken `comp` tipe, `group`
bir Gruba çevrilir. Eski adlar (Biçim, Takım, Boşluk, Kılavuz) kontrollerde hala tanınır.

Ölçülü biçimler (app/recipes.js): Duvar (yol, kalınlık, yükseklik), Döşeme (taslak, kalınlık),
Mekan (taslak, yükseklik; saydam hava hacmi, alanı ve hacmi panelde), Kolon (genişlik, derinlik,
yükseklik). Duvar, Döşeme ve Mekan araçları bunları katın döşemesine çizer; bir kutu "Nedir?"
ile duvara çevrilince ölçüleri tanınır (tanınmazsa serbest biçimli bir duvar olur). Çek-it ölçü
değiştirir: duvarın üstü yüksekliği, ucu uzunluğu, yanı kalınlığı. Ölçülerin söyleyemediği bir
değişiklik (inset, yuvarlama) onu serbest biçime çevirir; türü aynı kalır. Parçaya ait ölçüler
(yol, yükseklik) yalnız onu, tipe ait olanlar (kalınlık) seçime göre bütün eşlerini değiştirir.
Ölçülü bir duvarın açıklıkları her değişiklikte tariften yeniden kesilir. Henüz yapılmayan: kat
yüksekliğine bağlı duvar yüksekliği, duvar birleşimlerinin temizlenmesi, kayıtlı görünümler, tür
bazlı gizleme, pencerenin duvar boyunca kaydırılması ve "sığmıyor" durumu.

## Geri dönüş yolları

Öğrenen biri hiçbir adımda takılıp kalmamalı: her işin geri alınabilir ve araç içinden bir dönüşü var.
- Silinen yüzün boşluğu: üzerine şekil çizmek, kenarını çizgiyle yeniden çizmek ya da Yüz yap kapatır.
- Ölçülü duvar serbest biçime dönünce panelde "Ölçülere dön"; "Nedir?" aynı tür için ölçüleri yeniden okur.
- Ayrılmış kopyalar "Eş yap" ile yeniden eş olur; kütüphane öğesi parçalarına ayrılmadan önce sorulur.
- Katlar tıklamada seçilmez, içindekiler seçilir; kat, içindeyken panelden adlandırılır ve silinir.
- Kesit açıkken görünümde "Kesit açık ✕" yazar; kesilen taraf tıklanmaz; Yeni ve yükleme kesiti kaldırır.
- Derslerde "Baştan al" görevin başındaki sahneyi getirir; çerçeve kaydırılıp dönünce geri alma geçmişi
  kalır; kontroller okuyucunun seçtiği birimden bağımsız olarak dersin biriminde okunur.
- Değer bekleyen her durumda (Ölçekle, Kesit, Arazi, Damga, Yuvarla) yazılan sayı değer kutusuna gider,
  kısayol olmaz; "son işlem" bilgisi bir sonraki adımda düşer, eski bir durum yeni işi silmez.
- Bir şey yapılamadığında araç nedenini söyler: dışarıdaki nesne, açık gövde, sığmayan yarıçap, 0 değeri.

## Gömmek

```html
<script src="https://3d.compu.tr/embed.js" async></script>
<div class="compu3d" data-ui="tr" data-title="Çek-it" data-tools="pushpull"
     data-task="Kutunun üst yüzünü çekerek yüksekliğini 3 yapın.">
  <script type="application/json" data-scene>{"objects": [{"name": "Kutu", "box": [2, 2, 2]}]}</script>
  <pre data-check>height(Kutu) = 3
faces(Kutu) = 6</pre>
</div>
```

- Sahne: satır içi JSON ya da `data-scene="/sahneler/adim3.json"` gibi bir adres. Nesneler:
  `box: [g, d, y]`, `cylinder: [r, y]`, `sphere: r`, `plane: [g, d]` ya da `mesh: {v, f}`;
  `at`, `rot` (derece), `color`, `name`.
- Kontroller (`app/checks.js`): `height`, `width`, `depth`, `size`, `position`, `rotation`, `faces`,
  `volume`, `closed`, `made`, `count`, `selected`, `view`, `views`, `exported`, `twins` (`instances`),
  `items`, `length`, `thickness`, `area`, `sill`; türle: `count(Pencere, kat = "1. Kat")`,
  `count(Kapı, bağlı = "Kuzey Duvar")`, `height(Duvar "Kuzey Duvar")`, `height(Duvar)` (bütün duvarlar),
  `area(Mekan "Salon") >= 12`; `=`, `>=`, `<=`,
  `± tolerans`. Çerçeve her değişiklikten sonra kontrol eder; görev bitince şerit yeşile döner,
  "Kontrol et" eksik olanı kırmızıyla söyler. Sayfa `compu3d:check` olayını (`detail.ok`) dinleyebilir.
- `data-tools`: gösterilecek araçlar (`select move rotate scale wall slab room column axis parcel
  rect circle line spline pushpull extrude inset measure sculpt section library box cylinder sphere
  plane groundgrid roof union difference intersection face_from weld sweep terrain stamp drape detail
  flip round chamfer assembly breakapart duplicate twin repair cleanup delete addstorey`, kipler için
  `mode_face` gibi); verilmezse Mimari takımı görünür. `data-nav="cad"`: CAD fare düzeni.
- Birim: sahne JSON'unun `"unit"` alanı (`m`, `cm`, `mm`); sayılar, okurun yazdığı değerler ve
  kontroller dersin birimindedir (okur birimi değiştirse de). Eşler `"type"` ve paylaşılan mesh'ler
  için `"defs"`; kendi deliği olan bir eş kendi mesh'ini taşır. `"north"`: kuzey açısı, `"guides"`:
  yardımcı çizgiler ve akslar. İmar kontrolleri: `taks()`, `kaks()`, `hmax()`, `cekme()`,
  `brut(kat = "1. Kat")`, `netarea(Mekan "Salon")`, `taban()`.
- "3d.compu.tr'de aç" sahneyi okurun bıraktığı haliyle, görevle birlikte bağlantının içinde taşır
  (`#x=`, deflate-raw + base64url); kendini yalıtan sayfalarda (COOP) da çalışır.
- Sayfada en fazla 3 çerçeve yüklü kalır (tarayıcılar aynı anda az sayıda 3B görünüme izin verir).
  Uzaklaşan çerçeve sahnesinin bir resmini bırakır, geri gelince okurun işiyle yüklenir.

## Eklentisiz: eklentilerle kapatılan ihtiyaçlar yerleşik

SketchUp kullanıcılarının eklentiyle kapattığı ihtiyaçları amaçlarına bakarak, kendi yöntemlerimizle
ve kendi adlarımızla yerleşik yapıyoruz (hiçbir eklentinin kodu, arayüzü ya da simgesi alınmaz).
Ayrıntılı ihtiyaç kataloğu ve kaynaklar oturum notlarında: plugin-goals.md, sketchup-criticisms.md.

| İhtiyaç grubu | Durum |
|---|---|
| 1. Düzenlenebilir eğriler | var: Eğri aracı (noktalardan geçen / noktaların çektiği / düz), noktalar Nokta kipinde taşınır |
| 2. Eğri bakımı: kaynakla, sadeleştir, ters çevir | kısmen: Kaynakla; sadeleştirme ve yön çevirme sırada |
| 3. Kenarlardan yüz yapmak | kısmen: Yüz yap (kapalı düz eğriden); toplu döngü bulma sırada |
| 4. İçe aktarımda boşluk ve kusur onarımı | kısmen: Gövdeyi onar (nokta birleştirme, T-birleşim, delik kapatma) |
| 5. Temizlik | var: Temizle (aynı düzlemdeki yüzleri birleştirir, gereksiz noktaları siler) |
| 6. Kapalı gövde denetimi, yüz yönü | var: açık kenarlar kırmızı, Gövdeyi onar yüz yönünü de düzeltir, hacim panelde |
| 7. Çoklu yüz çek-it, kalınlaştırma | sırada |
| 8. Süpürme, döndürme (torna), boru | kısmen: Süpür (profil + yol, gönye köşeli); torna ve boru sırada |
| 9. Profiller arası geçiş (loft) | sırada |
| 10. Kenar yuvarlatma ve pah | var: Yuvarla, Pahla (dışbükey kenarlar; köşe birleşimleri sırada) |
| 11. Biçim bozma: sivriltme, burma, bükme | sırada |
| 12. Nokta düzenleme, yumuşak seçim, alt bölme | kısmen: Nokta kipi, Ayrıntı ekle; yumuşak seçim sırada |
| 13. Eş yükseltiden arazi, arazi analizi | var: Arazi, Izgara yüzey, Kabart, Damga, Döşe, Ayrıntı ekle, Kenarı çevir; eğim renklendirme sırada |
| 14. Eğri yüzey üzerine çizim, yüze izdüşüm | kısmen: Döşe (yukarıdan izdüşüm) |
| 15. Duvarda açıklık, pencereye bağlı | var: pencere, kapı ve itilerek açılan boşluk duvara bağlı; açıklık birlikte taşınır, silinince duvar kapanır |
| 16. Mimari üreticiler: merdiven, çatı, korkuluk | kısmen: Merdiven; çatı ve korkuluk sırada |
| 17. Kesit, poşe, dilimleme | kısmen: Kesit düzlemi (yüze paralel ya da yükseklikte plan); poşe ve dilim sırada |
| 18. Açınım, lazer/CNC hazırlığı | sırada |
| 19. Bileşeni koruyan boolean | kısmen: birleştirme, çıkarma, kesişim; sonuç bağımsız nesne olur |
| 20. Seçim yardımcıları | kısmen: kutuyla seçim (pencere ve kesişen), bağlı yüzler (çift tıklama) |
| 21. Bileşen yönetimi | var: tip ve eşler (her kopya eş, Hepsi / Yalnız bu), kütüphane öğelerinin ölçüleri eşlerle birlikte |
| 22. Hassas dönüşümler, dizi | kısmen: değer girişi, eksen kilidi, "x5" ve "/5" dizi; ayna, hizala, dairesel dizi sırada |
| 23. Yüz bölme, 2B çizim | kısmen: yüze dikdörtgen, daire, çizgi çizerek bölme |
| 24. Malzeme ve doku | sırada (şimdilik nesne başına renk, cam saydamlığı) |
| 25. Ölçüm ve metraj | kısmen: Ölç, hacim, yüz sayısı; alan ve açı sırada |
| 26. Kenar görünümü (yumuşat/sertleştir) | var: nesne başına yumuşatma açısı, düz yerlerdeki kenarları gizleme |

Kütüphane (kendi ölçülü üreticilerimiz, model dosyası yok): pencere, kapı, masa, sandalye, koltuk,
yatak, dolap, kitaplık, mutfak tezgahı, merdiven, saksı bitki. Öğeler grup olarak gelir, ölçüleri
panelden değişir; aynı öğenin kopyaları birlikte değişir (Hepsi / Yalnız bu; Eş yap ile yeniden bağlanır).

## SketchUp eleştirilerine cevaplarımız

| Eleştiri (2022-2026) | 3d.compu.tr |
|---|---|
| Yalnızca abonelik, her yıl zam | ücretsiz, hesap yok, kaynak açık (Apache-2.0) |
| Zayıf bırakılmış ücretsiz web sürümü | tek sürüm: tarayıcıdaki araç tam araçtır |
| Temel araçlar eklentide | yerleşik (yukarıdaki tablo) |
| Büyük modellerde yavaşlık | kısmen: talep üzerine çizim, BVH ile seçim; örnekleme ve Web Worker sırada |
| LayOut hantal | sırada: aynı araçta pafta; şimdilik kesit ve ortografik görünümler |
| Eğriler parçalı | eğriler saklanır, çizimde parçalanır; NURBS yok |
| Kırılgan geometri (küçük yüzler, ters yüzler) | sahne boyutuna göre tolerans, yüz yönü onarımı, kapalı gövde denetimi |
| Parametrik geçmiş yok | kısmen: kütüphane öğeleri ölçüden üretilir, yeniden düzenlenir |
| Zayıf BIM/IFC | sırada (nesne modeli kararından sonra) |
| Kapalı dosya biçimi | açık JSON sahne biçimi; STL, glTF, OBJ dışa aktarma |
| Hesap ve çevrimiçi zorunluluğu | hesap yok; çevrimdışı çalışma sırada |
| Grup, bileşen, katman karışıklığı | var: tek ağaç, "Nedir?", eşler, bağlı olduğu yer, katlar (yukarıda Nesne modeli) |

## Yerelde

```
php -S localhost:8095 3d/scripts/dev-router.php       # araç: http://localhost:8095/
php -S localhost:8096 3d/scripts/dev-router.php       # gömen bir site gibi: http://localhost:8096/__tests/dersler.html
for t in 3d/tests/*.test.mjs; do node $t; done
node 3d/tests/build-lessons.mjs                        # iki ders deneme sayfasını yeniden yazar: dersler.html, mimari.html
```

## Yayın

`3d/` klasöründen `npx --yes wrangler@4 deploy`. Özel alan adı (3d.compu.tr) DNS kaydını ve
sertifikasını kendisi kurar; compu.tr bölgesi aynı Cloudflare hesabında olduğu için panelde bir şey
yapmak gerekmez.
