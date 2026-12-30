# 3d.compu.tr

Tarayıcıda çalışan, öğretmek için yapılmış, fareyle kullanılan bir 3B modelleme aracı. Kurulum
yok, hesap yok, sunucu yok. compu.tr kodu sayfalara nasıl gömüyorsa 3d.compu.tr de sahneleri öyle
gömer: bir ders sayfası her adımda bir sahne, bir görev ve otomatik kontroller verir. Tam araçta bir bina
boş sayfadan teslim klasörüne kadar hazırlanır: kurulum, model, denetim, listeler, paftalar, DXF ve IFC.

## Yapı

```
3d/
  public/                 yayımlanan site (Cloudflare Workers static assets, kendi Worker'ı: compu-3d)
    index.html            tam ekran araç (projeler bu tarayıcıda saklanır; #x= bağlantısı sahne getirir)
    embed/index.html      başka sitelere gömülen çerçeve
    embed.js              sayfaların yüklediği betik (<div class="compu3d">)
    licenses/             Lisanslar sayfası ve lisans metinleri (https://3d.compu.tr/licenses/)
    core/                 compu.tr core'un kopyası (deponun kökündeki core/, elle değiştirilmez: node scripts/sync-core.mjs)
      mesh.js             düzlemsel çokgen yüzlü mesh ve işlemleri: çek-it, uzat, inset, üçgenlerden yüzlere
      boolean.js          birleştirme ve çıkarma (manifold-3d, WebAssembly; ilk kullanıldığında yüklenir)
      units.js, curve.js, shape.js       birimler; eğriler; süpürme, arazi, eğriden yüz
      plan2d.js, roofplan.js             2B plan geometrisi (çizgilerden duvar, ofset, kırp, uzat, köşe); eğimli çatının yüzeyi
      dxf.js, dxfout.js   AutoCAD çizimi (ASCII DXF) okuyucu; paftanın SVG'sinden DXF yazma
      formula.js          küçük formül dili (BIM aracıyla ortak): ayrıştırma, birim denetimi, hesap, döngü bulma
      pdf.js              PDF yazma, kütüphanesiz: paftalar (SVG'den) ve metin belgeleri (A4), gömülü yazı tipi
      ifcstep.js          IFC'nin sahneden bağımsız parçaları: GlobalId, STEP değerleri, düz parça (prism)
      zip.js, mp4.js      teslim klasörü (.zip); video dosyası (MP4)
    app/
      scene.js            sahne biçimi (sayfalarda ve bağlantılarda), nesneler, dönüşümler
      editor.js           görünüm, seçim, araçlar, yakalama, geri al (three.js)
      ui.js               araç çubuğu, panel, ipuçları, kısayollar, görev şeridi
      checks.js           görev kontrolleri
      strings.js          Türkçe ve İngilizce metinler, ipuçları, kısayol haritaları (yeni modüller sözcüklerini kendileri taşır)
      features.js         tam aracın büyük parçalarının listesi; dock.js panellerin yeri
      store.js, session.js, project.js   projeler (IndexedDB), sekmenin projesi, Proje paneli ve başlangıç kartı
      i18n-live.js        dilin sayfa yenilenmeden değişmesi: canlı tablolar, data-t işaretleri, sıralı geri çağrılar (docs/live-language.md)
      keep.js             sayfa yenilenirken okurun yeri (sekmenin sessionStorage'ında tek kayıt): yalnız 3B görünüm kaybında
      setup.js, bay.js, make.js          Yeni bina kur, Aks sistemi; bir aks aralığını değiştirmek; kat, kolon, parsel, aks yapımı
      outliner.js, views.js, palette.js  ağaç; görünümler ve süzgeç; komut arama
      tour.js, tour-words.js             ilk ziyaretin tanıtım turu; onun sözcükleri, her dil için bir tablo
      context.js          pano (Ctrl/Cmd+C, X, V) ve sağ tık menüsü
      classify.js, wallnet.js, wells.js  nesnenin kategorisi; duvar ağı; merdiven boşlukları
      rules.js, areas.js, audit.js       denetim kuralları, alan ve imar hesabı, Denetim paneli
      schedule.js, quantity.js, lists.js mahal, kapı ve pencere listeleri, metraj, Listeler paneli
      sheets.js, sheetframe.js           pafta takımı, kağıt ve antet
      exchange.js, ifc.js Teslim paneli; IFC yazma (sahnenin IFC'ye eşlenmesi; parçaları core/ifcstep.js)
      pdf.js              core/pdf.js'e bu aracın çizgi sınıflarını (katmanlar) ve adını veren ince katman
      export.js, link.js  STL / glTF / OBJ yazma; sahneyi bağlantıda taşıma
      film.js             yapım sürecinin videosu (WebCodecs; dosyayı core/mp4.js yazar)
      plansvg.js          vektör plan paftası (SVG): poşe, kapı açılışı, pencere işareti, ölçü zinciri, aks, kot
      elevsvg.js, sitesvg.js, tablesvg.js   cephe ve kesit; vaziyet ve çatı planı; liste paftası
      main.js             sayfa: tam araç ya da gömülü çerçeve
      attrs.js, attrpanel.js  bir grubun öznitelikleri ve hafif formüller (dil: core/formula.js); panelin "Öznitelikler" katı
      units.js, mesh.js, … core/'a taşınan modüllerin eski adresleri: yalnız `export * from "../core/…"` (eski bir
                          kopyayı çalıştıran açık bir sekme onları ister); aracın kendisi core/'dan yükler
    vendor/               three.js 0.188 (MIT), three-mesh-bvh 0.10.1 (MIT), manifold-3d 4.0.0 (Apache-2.0),
                          Liberation Sans 2.1.5 (SIL OFL 1.1; PDF'lerin yazısı)
  scripts/dev-router.php  yerel önizleme
  tests/                  birim testleri ve ders deneme sayfası
```

`public/core/`, deponun kökündeki `core/`'un (compu.tr core: birden çok aracın kullandığı, sayfaya ve sahneye bağlı
olmayan modüller; API'si `core/README.md`'de) bayt bayt kopyasıdır. Bir site yalnız kendi `public/` klasöründen
yayımlandığı için kopya gerekir; derleme adımı yoktur. `core/` değişince `node scripts/sync-core.mjs` çalıştırılır;
`tests/core-sync.test.mjs` kopya (3d/public/core/, varsa bim/public/core/ de) farklıysa bunu söyleyerek düşer. core modülleri vendor dosyalarını kendi yanlarındaki
`../vendor/`'dan bulur (`public/core/` ile `public/vendor/` yan yanadır).

Araç içinde uzunluklar santimetredir; sahnenin birimi (m, cm, mm) okurun gördüğü ve yazdığı birimdir.
Z yukarıdır. STL milimetre olarak, glTF metre ve Y yukarı olarak yazılır.

## Boş sayfadan teslime

Üst çubuk soldan sağa okunur: marka, geri al / yinele, proje adı ve onun yanındaki ▾ dosya menüsü (Yeni proje, Aç…,
Dosyaya indir (.json), Bağlantıyı kopyala; Çizim ya da görsel içe aktar, Üslup yönergesi, Projelerim), kayıt durumu,
numaralı adımlar (1 Proje › 2 Taşıyıcı › 3 Denetim › 4 Listeler › 5 Pafta › 6 Teslim; uyarı sayısı ya da ✓ rozetiyle),
"Komut ara ⌘K", "?" (Kısayollar, Komut ara, Örnek ev, Tanıtım turu, Dersler, Lisanslar) ve dişli (Ayarlar: birim, fare, kısayollar, tema, Yazı
boyutu Normal / Büyük, dil; Büyük çubukları, panelleri ve durum satırını %15 büyütür, çizimi değil). 1100 px altında adımlar tek bir
"Adımlar ▾" menüsüdür; çubuk hiçbir genişlikte yana kaymaz. Her adım araçların yanında bir panel açar. Hepsi
`app/features.js` listesindeki ayrı modüllerdir: `mount(ctx)`, kendi sözcükleri `WORDS = {tr, en}`, isterse `app/<ad>.css`.
Biri yüklenemezse araç çalışmayı sürdürür. `/embed/` içinde yüklenmezler; derslerde adımlar gizlidir. Tuşlar her yerde
tek biçimde yazılır (`palette.js` `keyLabel`, `ctx.keyLabel`): Mac'te ⌘ ⇧ ⌥, başka sistemlerde Ctrl+.

- Proje (`project.js`, Ctrl/Cmd+O): çizimler bu tarayıcıda proje proje saklanır; adres `?p=<id>`, değişiklikten 300 ms
  sonra kayıt, proje başına son 20 hal (on dakikada bir). Bir projeye tek sekme yazar; ikincisinde "Buraya al" ve
  "Kopyasını aç" çıkar. Yeni, örnek, dosya ve eski sürüm kendi projesi olur, hiçbir şeyin yerine geçmez; bağlantı ilk
  değişiklikte projeye döner. Ctrl/Cmd+S proje dosyasını indirir. Proje bilgileri paftanın antetine gider. Kayıt etiketi
  "Kaydedilmedi" ya da "Bu tarayıcıda kaydedildi 13:58" der.
- Proje bilgileri: önce tapunun kimliği (il, ilçe, mahalle, pafta, ada, parsel), sonra İmar durumu: tapu alanı, çizilen
  parsel alanı (tapudan %1'den çok farklıysa söylenir), TAKS, KAKS, Hmax, kat adedi (en çok), ön / yan / arka çekme, kot
  alınan nokta, yola bakan kenar, asansör var. Değerler Parsel nesnesine yazılır (özellikleriyle ve Denetim'in tablosuyla
  aynı yer; her değişiklik bir geri alma adımı). Geri kalan bilgiler "Diğer bilgiler · 4/14 dolu" altında katlıdır.
- Yeni bina kur (`setup.js`): önce "Parsel ve imar" (açık gelir; "Parsel yok" ile atlanır), sonra "Kat ve akslar": kat,
  aks aralıkları (`5; 5`), kolon ve "Her kata döşeme koy" (her katın kotunda, kolon yüzlerine kadar bir döşeme: kütle ve
  TAKS / KAKS hemen vardır). İsteğe bağlı "Ada · Parsel no" satırı proje bilgilerine yazılır. Tek adımda kurulur, tek geri almayla kalkar. Enter sonraki alana geçer; "Kur" paneli boyunca
  görünür kalır, kurunca panel kapanır ve bina planda görünür. Formda görülüp "Kur" ile kabul edilen çekmeler girilmiş sayılır.
- Aks sistemi: bir aralık değişince "Bina da aksla birlikte kaysın" seçiliyse o akstaki ve sonrasındaki kolon, kiriş, temel,
  duvar, döşeme, mahal ve çatı birlikte gelir; merdiven ve boşluğu bütün kalır (`bay.js`).
- Planda Kapı (O), Pencere (N), Merdiven: duvarın içine tıklayınca açıklık oturur, iki yanındaki uzaklık canlı görünür;
  sayı + Enter kenara uzaklığı sabitler, Tab öbür yandan ölçer, oklar menteşeyi ve açılışı değiştirir. Duvarına sığmayan ölçü
  geri çevrilir ve sığan söylenir. Merdiven taşınınca, dönünce ya da ölçüsü değişince boşluğu, kirişleri, kolonları ve
  korkuluğu yeniden yapılır. Aynı yere ikinci bir duvar, kolon ya da mahal konmaz.
- Sıva izler: duvar, kolon, mahal ya da açıklık değişince etkilenen katmanlar boşta kalan zamanda yeniden yapılır ve aynı
  geri alma adımına girer. Yapılamazsa eskisi kalır ve "Yenile" düğmeli bir uyarı çıkar.
- Beşik ve tek eğimli çatıda kalkan duvarı çatıyla birlikte yapılır; metrajda, cephede, kesitte ve IFC'de duvardır.
- Soldaki araç çubuğu (Mimari takımı) bir mimarın 13 düğmesidir ve kaydırmadan sığar: Seç, Taşı | Duvar, Kapı, Pencere,
  Döşeme, Çatı, Merdiven, Kolon, Mahal | Kesit, Ölç ve "Çizim ▸" (Döndür, Dikdörtgen, Çizgi, Ofset, Kırp, Çizgiye uzat, Köşe
  birleştir, Çek-it, Aks, Parsel, Kütüphane; adları ve tuşlarıyla). Bir şey seçiliyken görünümün üstünde seçim çubuğu çıkar:
  Çoğalt (D, Ctrl/Cmd+D), Eş yap, Grup yap / Grubu çöz, Başka kata ▾ (editör `copyToStorey` verdiğinde), Sil. Kütle, Arazi
  ve "Uzman: tüm araçlar" takımları her şeyi gösterir; her kısayol her takımda çalışır. Derslerde ve `/embed/` içinde eski
  araç çubuğu, eski menüler ve dosya düğmeleri kalır; yeni kabuk parçalarının hiçbiri çıkmaz.
- Planda görünüm çubuğunda kat düğmeleri (Zemin Kat | 1. Kat) vardır: tıklanan kata girilir, plan kesiti o kata iner ve
  görünüm o katı sığdırır; Plan'dan bir 3B görünüme geçince bu yolla girilen kattan çıkılır. Çubuk sığmayınca önce kat
  düğmeleri altına kendi satırına iner, sonra Göster, Görünümler ve Yapım süreci yazılarını bırakıp simge olur, en son çubuk
  ikinci satıra geçer; yana kaymaz, hiçbir düğme kesilmez. Kesit çubuğu ne olduğunu söyler ("Plan kesiti · 1. Kat + 1,20 m"), kaydırıcısı binanın
  çevresinde bir metre fazlasıyla gider; planda X, Y ve öbür yüz "Düşey kesit"in arkasındadır. "Kesiti kapat" Seç'e döner.
  Görünüm çubuğundaki "Yapım süreci" (Görünümler'de de "Yapım sürecini izle") binanın yapım sırasını oynatır (oynatıcıda "Video indir"; dar ekranda yalnız simgesi); Taşıyıcı paneli
  bir denetim listesidir: her aşama bir satır, sayısı, düğmeleri, ✓ ve "Neden?" altında açıklaması.
- Bildirimler: `toast(metin, {tone: "ok" | "warn" | "bad", action: {label, run}, actions: [{label, run}, {label, run}], ms})` (eski `toast(metin, true)` kırmızıdır).
  Sarı olan bir uyarıdır, başarısızlık değil (örneğin "Çatı kuruldu. Altında döşeme yok" ve onu düzelten düğme); düğmeli
  bildirim en az 6 saniye durur ve Tab ile ulaşılır. Bir araç açıkken ipucunun tamamı görünümün sol altında bir kartta durur.
- Sağ panel: üstte Ağaç (katlar kotu ve kat yüksekliğiyle, "+3,00 · 3,00 m"; "Arazi ve çevre", "Bina geneli"; göz, kilit,
  `/` ile arama, F2 ile ad), altta Özellikler; aradaki çizgi sürüklenir. Bir kat satırına tek tıklama o kata geçer: plan
  kesiti, özellikleri ve yeni nesneler o katındır; ok yalnız açar, kapar. Hiçbir şey seçili değilken Özellikler okunacak bir
  özettir: katlar (kot ve kattan kata yükseklik; tıklanınca o kata girilir), net ve brüt alan, Denetim durumu; kuzey ve akslar
  Proje adımındadır. Duvar aracı açıkken panel "Sonraki duvar" ayarlarını gösterir; araç sürerken çizilen duvar seçilmez, bir saniye
  parlar. Eşi
  olan bir şeyde değişiklik "Yalnız bu" ile başlar ("Aynı tipteki 5 pencere" seçilirse oturum boyunca öyle kalır, "5 pencere
  değişti · Geri al" der). Merdivende "Basamak sayısı" kol boyunu korur (basamak en az 27 cm ve 2R+G sınırda kaldıkça; kol uzunsa
  basamaklar sığan en geniş ölçüye iner); kola sığmayan sayıda hiçbir şey değişmez, "Merdiveni uzat (…)" ya da kolun
  aldığı en çok rıht sorulur. Uzayan merdiven bir duvarın ya da kolonun içinden geçecekse bildirim bunu önceden adlarıyla
  söyler ve düğme "Yine de uzat (…)" olur (editör `stairHits(id, params)`; Denetim'deki "Kolu uzat" da aynı). Rıht / Basamak / 2R+G / Genişlik tablosu alanın hemen altındadır. Göster
  süzgeci ve H, Shift+H, Alt+H yalnız bakışı değiştirir. Olağan dışı her durum (aşama, kesit, süzgeç, gizli öğe) görünümün
  altında bir etikettir; gizli öğeninki neyin gizli olduğunu söyler ("Gizli: Çatı") ve "Göster" ile geri getirir.
  Görünümler kamera, kesit, aşama ve süzgeci saklar (en çok 40).
- Geri al / yinele neyi geri aldığını söyler ("Geri alındı: Duvar", "Yinelendi: …"; editörün `undone` / `redone`
  olayı `{what}` ile; adı olmayan adımda "Son işlem geri alındı."). Düğmelerin ipucu sıradaki adımı ve tuşunu söyler
  ("Geri al: Pencere ⌘Z"; editörün `undoWhat` / `redoWhat`). "Takımı baştan kur" bildiriminde "Geri al" düğmesi vardır. Kat ekle, alttaki katta duvar varsa "Alttaki katın kopyası
  olsun" sorar: boş kat geri alınır, alttaki kat üste kopyalanır.
- Pano ve sağ tık (`context.js`): Ctrl/Cmd+C seçimi panoya alır (yazı olarak sistem panosuna da: bu sayfada bir şey kopyalanmamışsa
  Ctrl/Cmd+V başka sekmeden kopyalananı yapıştırır), Ctrl/Cmd+V içinde bulunulan kata aynı XY'de ve kendi katının
  döşemesine göre aynı yükseklikte yapıştırır (ArchiCAD alışkanlığı; Shift ile imlecin yerine), Ctrl/Cmd+X keser. Yazı
  alanında ya da sayfada seçili bir yazı varken tuşlar tarayıcınındır. Sağ tık (ya da Menü tuşu, Shift+F10): bir nesnede
  Kopyala, Kes, Yapıştır, Çoğalt, Başka kata kopyala ▸, Başka kata taşı ▸, Gizle, Sil, Özellikler; boş yerde (arazi ve
  parsel de boş sayılır) Buraya yapıştır, Hepsini sığdır, Kata geç ▸. Derslerde ve `/embed/` içinde yoktur. Her biri tek geri
  alma adımıdır. "Katı üste kopyala" üstteki kat boşsa (yalnız kurulumun döşemesi, kolonu varsa) onu doldurur, yoksa en üste
  yeni kat ekler; `ed.copyStoreyTarget(id)` nereye gideceğini, `ed.copyToStorey(ids, storeyId, {move})` seçimi başka kata
  kopyalamayı ya da taşımayı verir.
- Tanıtım turu (`tour.js`, `tour.css`): ilk ziyarette bir kez açılır (localStorage `compu3d:tour`), yedi kart, her biri tek bir
  fikir ve gerçek düğmeyi bir ışıkla gösterir: araç ne yapar, başlangıç kartı (yoksa dosya menüsü; "Yeni bina kur"un kat
  sayısını soran bir form açtığı), araç sütunu, Plan ve 3B ile kat düğmeleri (ekranda kat düğmesi yoksa nasıl çıktıkları),
  sağ panel, Proje'den Teslim'e adımlar (Denetim; planların PDF'i Pafta'da "Takımı oluştur"dan sonra; Teslim DXF, IFC,
  klasör, video), yardımın yeri. Düğme adları kalın yazılır. Karşılama kartı başlangıç kartının yanına konur, sığmazsa ortaya. Son kart bir sonraki işi
  önerir ("Örnek evi aç", "Yeni bina kur"), zorlamaz. Her adımda Esc, ✕ ve "Atla" kapatır (kendiliğinden açılmış bir tur
  atlanınca durum satırı turun "?" menüsünde olduğunu söyler; dil listesindeyken Esc önce karta döner); Geri / İleri, oklar ve Enter
  dolaşır; noktalar ve "3 / 7" nerede olunduğunu söyler. "?" menüsünden ve komut aramadan ("tur", "tutorial", "tanıtım")
  yeniden açılır. `/embed/` içinde (modüller yüklenmez) ve derslerde (`ctx.lesson`) yoktur; `?p=` ya da `#x=` bağlantısıyla
  gelen kişiyi durdurmaz, görünümün köşesinde küçük bir "Tanıtım turu" önerisi çıkar (süresi yoktur; ✕ ile bir daha çıkmaz). Hedefler
  `data-tour="..."` ile bulunur (start, file, tools, views, storeys, panel, route, route-menu, help; telefonda alt sekmeler
  nb-tools, nb-props, nb-steps), yazıyla ya da yerle değil: o genişlikte görünmeyen düğmenin dar ekrandaki karşılığı
  gösterilir (1100 px altında "Adımlar ▾", telefonda alt sekmeler), o da yoksa adım atlanır. Kart hedefinin yanına konur,
  üstüne binmez, pencereden taşmaz; telefonda tam genişlikte alta (hedef alttaysa onun hemen üstüne) yerleşir. Pencere
  boyu, tema ve kartın kendi boyu değişince yeniden yerleşir. Hiçbir paneli açmaz, kapatınca odak açıldığı yere döner
  ("?" menüsünden açıldıysa "?" düğmesine). Açıkken tuşlar araca gitmez (W duvar başlatmaz); karartılmış sayfaya ya da
  ışıktaki düğmeye basmak bir şey değiştirmez, kart hafifçe sallanır ve İleri düğmesi belirginleşir. `role="dialog"`,
  `aria-modal`, adım "Adım 3 / 7" olarak okunur (oklarla geçilen adım bir `aria-live` satırıyla da okunur); hareketi azalt tercihinde ışık kaymaz. İlk kartta dil seçilir: sayfa
  yenilenmez, tur aynı adımda yeni dilde sürer. Açıkken sayfa yenilenirse aynı adıma döner (sessionStorage
  `compu3d:tour-resume`, yalnız turun anahtarı), başka bir adrese gidilip gelinirse dönmez.
  - Turun dili: bütün yazılar `app/tour-words.js` içinde, dil koduyla (sayfanın `<html lang>`'ı) anahtarlanmış tek
    bir tablodadır; her dilde aynı anahtarlar (`tests/tour.test.mjs` denetler). Tur yalnız aracın konuştuğu bir dilde
    gösterilir: `<html lang>`'ı `main.js` seçer (bugün `tr` ya da `en`), ilk karttaki dil listesi `strings.js`'in
    dilleridir. Bu yüzden yeni bir dil önce aracın kendisine gelir (`strings.js` `S`, `main.js`'in dil seçimi, ayarlardaki
    dil listesi, modüllerin `WORDS`'ü); turun payı bu dosyaya bir tablo eklemektir: kodu, `_meta: {name, dir}` (dir `"rtl"`
    ise kart sağdan sola dizilir: düğmeler, kapatma, noktalar CSS mantıksal özellikleriyle aynalanır; "5 / 7" sayacı soldan
    sağa kalır) ve bütün anahtarlar. Test turun dilleriyle `strings.js`'in dillerinin aynı olduğunu da denetler. Eksik
    anahtar çalışırken önce `en`, sonra `tr` tablosundan gelir (kendi `lang`'ıyla). `{x}` yer tutucudur (sayılar o dilin
    `Intl.NumberFormat`'ıyla), `{one, other}` çoğuldur (o dilin `Intl.PluralRules`'ıyla seçilir; `few`, `many`
    eklenebilir), `**x**` bir düğmenin adıdır, kalın yazılır. Başka dilde yazılar %60 uzayabilir: kart sarar, gerekirse
    genişler; yine sığmazsa içinde kayar, düğmeleri görünür kalır.
- Komut arama Ctrl/Cmd+K (yardım, ders, "1. kat planı", video da bulunur); `?` kısayol sayfasını açar. 1100 px altında
  araçlar 64 px'lik tek sütundur, adları simgelerin altında; 1200 px altında bir panel açıkken ağaç katlanır, Özellikler yanında kalır (900 px altında
  bütün sağ panel); 620 px altında Araçlar, Ağaç, Özellikler ve "Adımlar" alttan açılan sayfalardır (Adımlar her adım için tek satır;
  760 px genişliğin altında adım panelleri çizim alanının %45'i kadardır (Listeler %56: tabloda birkaç satır görünsün) ve içinde kayar; araç sütunu görünüyorsa panel onun yanından başlar). Telefonda bir araç açıkken aracın
  satırı durum satırına, Değer kutusunun yanına geçer ve plan kesiti tek satıra katlanır. Dokunmatik
  ekranda durum satırı dokunma ipuçlarını söyler, Değer kutusu bir çizim aracı açılınca çıkar.
- Denetim: 57 kural (imar, mahal, merdiven, kapı ve pencere, korkuluk, taşıyıcı ön kontrolü, çizim eksikleri); her
  değişiklikten sonra yenilenir. Satırda eleman, ölçülen değer, sınır ve kaynak vardır; tıklayınca eleman seçilir. Bir kısmı
  tek düğmeyle düzelir. TAKS, KAKS, Hmax ve çekmeler (ön, yan, arka; tabloda yazılıp değiştirilir, Parsel'e yazılır) panelin başındaki tabloda ("Projede | İzin verilen"; kapalıyken
  "TAKS 0,11 / 0,30 · KAKS 0,22 / 0,90 · H 6,45 / 9,50 m") yazılır, her parsel kenarı ayrı ölçülür; sınır girilmemişse
  "uygun" denmez. İmar aykırılığı fazlasını söyler ("8 m² fazla taban alanı (80 / 72 m²)") ve gerekçeyle kabul edilmez:
  "İmar durumunu düzelt" Proje › İmar durumu'nu açar. "Madde metni kesinleşmedi: yalnız uyarı" yazan kuralların sayısı ya
  da ölçme biçimi kesinleşmemiştir. Düzeyler: Aykırılık, Uyarı, Veri eksik, Bilgi. Ön kontroldür, idarenin ve mühendisin
  incelemesinin yerine geçmez (PAİY, TBDY 2018).
- Listeler: mahaller (Z01, 101, B01), kapılar ve pencereler (K1, P1; verilen poz sonradan değişmez), metraj. Üst üste binen
  beton bir kez sayılır; yaklaşık satırlar ≈ ile gösterilir; donatı ve kalıp metrajı yoktur. CSV iner ya da paftaya konur.
  "Alan / Emsal" sekmesi (`lists.js` `areaTable`): kat kat brüt alan, emsale dahil, emsal harici (parsel kotunun altındaki
  bodrum), net; toplam; TAKS ve KAKS projede ve izin verilen, izin verilen taban ve emsal alanı (TAKS / KAKS x parsel) ve
  kalanı; "Genişlet" vardır ve tablo yana kayarken ilk sütun yerinde kalır. İngilizce arayüz TAKS, KAKS ve Hmax kısaltmalarını yazmaz: her yerde (Proje, kurulum, Denetim, Listeler,
  vaziyet paftası, CSV) "Site coverage", "Floor area ratio", "Maximum height" der; Türkçe aynı kalır, denetim işlevleri
  `taks()` / `kaks()` / `hmax()` ve veri anahtarları değişmez (`tests/zoning-en.test.mjs`). M-01'in ALAN HESABI kutusu da izin verilen alanları ve kat kat brüt alanı yazar.
- Pafta: "Takımı oluştur" vaziyet, kat planları, çatı planı, kesitler, dört cephe, saklı görünümler ve listeleri (alan hesabı dahil) M-01'den başlayarak numaralar ve
  hepsinin sığdığı ortak ölçeği seçer. Pafta modelle birlikte yenilenir. "Seçilenleri PDF indir" işaretli paftaları tarayıcının
  içinde tek bir PDF dosyası olarak yazar (yazdırma penceresi yok, sunucu yok); SVG ve PNG 150/300 dpi de vardır. Her satırda
  adın önündeki göz önizler, "PDF" yalnız o paftayı indirir, "⋯" ölçek, kağıt ve çıkarmayı açar. "Tek pafta…" takım yerine
  bir paftayı (bir kat planı 1/50 A2, vaziyet, kesit) ekler. Pafta açıkken kökte `c3-sheetview` sınıfı vardır. "Takımı baştan kur" tek geri alma adımıdır. Kesit
  çubuğundaki "Kesit olarak sakla" kesite harf ve pafta verir.
- PDF (`core/pdf.js`, `app/pdf.js` üzerinden; kütüphanesiz): her pafta kendi kağıdında bir sayfa, gerçek ölçüde (SVG'nin 1 mm'si = 72/25,4 pt; çizgi
  kalınlıkları mm olarak kalır). Taramalar kırpılmış çizgidir, resim değil. Yazılar gerçek yazıdır, seçilir ve aranır:
  Liberation Sans (SIL OFL 1.1, `vendor/liberation`, Arial / Helvetica ölçüleri) yalnız kullanılan harfleriyle gömülür ve
  ilk PDF'te indirilir. Her pafta bir yer imi ("M-02 ZEMİN KAT PLANI") ve sayfa adıdır; çizgiler sınıflarına göre katmanlara
  (Optional Content) ayrılır: ölçü, mobilya, tarama, aks, yazı, kot... PDF okuyucuda kapatılabilir. Örnek evin 17 paftası (1/50, A2)
  Chrome'da yaklaşık 0,1 saniyede yazılır (paftaları çizmek ayrıca 1,5 saniye kadar sürer), dosya 1,2 MB'tır (çoğu iki
  perspektif resmi). Denetim listesi, üslup yönergesi, kısayol sayfası ve çerçevedeki plan da aynı yolla A4 / pafta PDF'i
  olarak iner. Poppler (pdfinfo, pdffonts, pdftotext, pdftoppm) ve Ghostscript ile, sayfalar Chrome'un SVG çizimiyle piksel
  piksel karşılaştırılarak sınandı (`tests/bench/pdfcheck.mjs`); Acrobat'ta ve bir çiziciye (plotter) gönderilerek denenmedi.
  Harf aralığı düzeltmesi (kerning) yoktur.
- Teslim (`exchange.js`, adım 6): önce Teslim klasörü, sonra Yapım süreci videosu (kabuk `ctx.film` verdiyse), DXF, IFC, glTF, OBJ,
  STL ve proje dosyası "Diğer biçimler" altında. Hangi aşama ya da süzgeç açık olursa olsun bitmiş bina yazılır (ekranda bir aşama varsa panel söyler ve
  "Bitmiş binayı göster" ile oynatıcıyı kapatır, `ctx.film.finished`); yapım süreci oynarken ve video yapılırken seçim kalkar; her
  indirişten sonra "İndirildi: <dosya>" denir. İndirilen dosya adları ASCII'dir (`zip.js` `fileSlug`: Türkçe harfler
  karşılığına döner; "Örnek ev" > `ornek-ev.json`, `ornek-ev_M-02_zemin-kat-plani_1-50.pdf`, `ornek-ev_yapim-sureci_720p.mp4`). Teslim klasörü (.zip): `01_paftalar` (tek PDF ve SVG'ler), `02_dxf`,
  `03_listeler` (CSV ve `alan-hesabi.csv`), `04_model` (IFC, GLB), `05_denetim/denetim.pdf`, proje dosyası ve `OKU.txt`. DXF (AutoCAD R2000, 1 birim = 1 cm,
  KESIT-BETON, KESIT-DUVAR, OLCU, AKS gibi katmanlar) ve IFC4 (metre; katlar, türler, boşluklar, mekanlar, malzemeler) yalnız
  kendi okuyucularımızla sınandı; AutoCAD, ArchiCAD ya da başka bir CAD / BIM programında açılmadı.

Geliştirirken: nesnelerin ağları (mesh) değişmez sayılır, yerinde yazılmaz, yenisi atanır (geri alma adımları paylaşır; en çok
200 adım, yaklaşık 120 MB, gömülü çerçevede 24 MB: bkz. "Bellek"). Sahnede `doc` proje, görünüm, pafta, liste ve denetim bilgisini, nesnede `data` mahal numarası gibi
alanları taşır; uzunluklar santimetredir. `tests/words.test.mjs` iki dili denetler.

## Araçlar

- Seç (kutuyla seçim: soldan sağa içinde kalanlar, sağdan sola değenler). Bitmiş ve Sıvalı görünümde sıvaya, kaplamaya ya
  da subasmana tıklamak altındaki duvarı seçer (aynı sıvanın arkasındaki kiriş ya da su yalıtımı değil); Alt ile tıklamak
  katmanın kendisini. Seçili düz bir duvar sürüklenince kendine dik gider (SketchUp gibi): ona bağlı duvarlar dik
  kalır, sayı + Enter tam mesafedir. Planda Taşı da bir duvarı X ya da Y'ye basılmadıkça kendine dik taşır. Duvar
  taşınınca yanındaki mahaller yeniden dolar; açık planda (salona açık mutfak) duvar boyunca kenarları duvarla gider;
  dolamayan mahal söylenir (`notice` `{kind: "room_stale"}`, "Güncelle"). Hepsini sığdır (F) önce binayı, ikincide bütün
  araziyi, üçüncüde seçimi gösterir; Plan binayla açılır. Bir yüze tıklanarak başlayan kesit 30 cm içeriden geçer. Planda
  mahal adı mobilyadan uzak en boş yere yazılır, sığmazsa küçülür. Taşı, Döndür ve Ölçekle seçimin
  üstünde tutamak göstermez; modelden seçilen noktalarla ve sayılarla çalışır:
  - Taşı: başlangıç noktası (seçimin ya da modelin bir köşesi, kenarı, ortası, aks kesişimi) ve hedef;
    basıp bırakılır ya da tıklayıp tıklanır. Giderken mesafe ve Δx, Δy, Δz görünür; eksene 3°'den yakın
    gidiş eksene oturur; X, Y, Z kilitler; sayı yazıp Enter o kadar, "3; 0; 1" o kadar x, y, z. Yüz, kenar
    ve köşe seçimi de taşınır. "x5" dizi kopya.
  - Döndür: merkez, başlangıç yönü, sonra dönüş; iletki ve açı görünür, 15° adımla ya da bir köşeye
    oturarak döner; açı yazılır. Eksen X, Y, Z ile seçilir, yoksa bakılan yöne göredir (üstten dik eksen).
  - Ölçekle: sabit nokta (tepeden bakarken seçimin tabanına iner, yukarı doğru büyür), referans uzunluğun öbür ucu, sonra yeni uzunluk (bir köşeye ya da ızgara
    adımıyla; yazılır); X, Y, Z ile yalnız o eksende. Esc her birinde baştaki hale döndürür.
- Dikdörtgen, Daire, Çizgi: yere çizilen yüz bir nesne olur; bir yüzün üzerine çizilen şekil o yüzü
  böler (`boolean.js` `splitFace`, manifold-3d'nin 2B işlemleriyle). Bölünen yüz içeri itilip öbür
  tarafa ulaşınca açıklık açılır (`punchThrough`): kapı, pencere.
- Çek-it, Uzat, İçe kopyala; birleştirme, çıkarma, kesişim.
- Şerit metre: iki nokta arası mesafe; bir kenardan başlayınca ona paralel yardımcı çizgi bırakır
  (uzaklık yazılır). Yardımcı çizgiler ve kesişimleri yakalanır; Shift basılıyken hiza kilitlenir.
- Mimari: Duvar (tip ve kalınlık, sol yüz / eksen / sağ yüz hizası, L ve T birleşimleri; yazılan uzunluk + Enter'den
  sonra çizgi imleç 4 px'ten çok oynamadıkça son yönünde sürer, yeni uç görünümün dışındaysa görünüm kayar, çizgi
  sığmıyorsa gerektiği kadar uzaklaşır), Döşeme
  (üst yüzü kat kotunda), Mahal (duvarların içine tek tıkla net alanı doldurur), Kolon, Aks (1, 2... /
  A, B... adlı yardımcı çizgiler), Çatı (düz parapetli, tek eğimli, beşik, kırma), Merdiven (kat
  yüksekliğinden rıht ve basamak, 2R+G, sahanlık; üst döşemede merdiven boşluğu), Parsel (çekme
  mesafeleri, TAKS, KAKS, Hmax), Kütüphane (pencere ve kapı duvara konur; parapet kat kotundan).
- 2B'den 3B'ye: bir AutoCAD çizimi (.dxf) ya da altlık görsel (taranmış eskiz, kadastro, vaziyet; iki
  nokta ve bilinen bir uzunlukla ölçeklenir) İçe aktar ile gelir. Seçili çizgiler, düz bir çizim ya da
  çizilmiş bir dış çizgi "Çizimden yap" ile duvara (içe / eksen / dışa; çift çizgide aradaki mesafe
  kalınlık, çizgideki boşluk kapı ya da pencere), döşemeye ya da mahale döner; çizim gizlenir.
  Döşemenin ya da bir çizimin kenarı boyunca çizilen duvar içe kalınlaşır (döşemeden taşmaz). Kısa kalan
  duvar ucu yakındaki duvara uzanır.
- 2B çizim takımı: Ofset (paralel kopya, uzaklık yazılır), Kırp, Uzat (çizgiye ya da duvar yüzüne),
  Köşe birleştir (yarıçap yazılır). Plan görünümünde kesilen duvarlar koyu (poşe), kapıların açık kanadı ve
  açılım yayı (kanat duvarda kapalı çizilmez), merdivenin yürüme çizgisi, oku ve kırık çizgisi çizilir;
  kesitin üstünde kalan merdiven kolu ve sahanlık, üst döşemedeki merdiven boşluğu ve giriş saçağı kesik
  çizgiyle; üst kat planında aşağıdan gelen merdivenin bütün yürüme çizgisi (ilk basamaktan sahanlıkta dönüp
  varışa). Alttaki kat ve arazi görünmez olmaz.
  Arazi varken parsel düz bir levha olarak çizilmez: parsel sınırı ve çekme mesafesi çizgisi arazinin
  üstüne serilir, binanın arkasında kalan yeri gizlenir. Plan görünümü dönmez: sol sürükleme kutuyla seçer, orta ya da sağ
  tuş kaydırır; dokunmatik yüzeyde iki parmak kaydırır, kıstırma yaklaştırır, Option ile iki parmak döndürür.
- Duvarlar bir ağdır: taşınan duvarla köşede ya da T'de birleşen duvarların uçları birlikte gelir; tıkla
  yapılan mahaller yeni duvarlara göre yeniden dolar. Döşeme duvarların içine tıklanınca dış yüzlere kadar
  dolar; Kat ekle yeni kata alttakinin döşemesini koyar.
- Taşıyıcı (yapının yükseldiği sırayla; bir şantiye şefinin gözden geçirmesiyle): 1) akslar ve kolon yerleri;
  2) temel: tekil (aralarında 30/60 bağ kirişleri), aks boyunca sürekli ya da radye; üst yüzü -1,00, kolonlar
  temele iner, her kolonda filiz (en az %1 donatı: 30/30 için 6Ø16, 80 cm bindirme); "Filizleri göster"
  zemin kat kolonlarını gizler; zemin kat kirişleri (25/50, üstü ±0,00) ve 15 cm zemin döşemesi; 3) kat
  kirişleri (25/50, aynı akstaki komşu kolonlar arası, 2 m'den kısa kiriş yok); 4) döşeme (tabliye, 15 cm,
  kirişlerin dış yüzüne kadar); 5) dolgu duvarlar (kolon yüzünden kolon yüzüne, kiriş altına kadar).
  Üst katta "Taşıyıcı öner" alttaki kolonları sürdürür (kolon kolona oturur, döşemeden filiz çıkar);
  zemin katta duvarlara göre köşelere, T'lere (başka kolona 2 m'den yakın değilse) ve 6 m'den uzun
  açıklıklara kolon koyar, kolonları pencere ve kapıların dışına alır. Çatı taşıyıcıya oturur: en üst katın
  çatı döşemesine (yoksa kirişlerin üstüne kurulur), varsayılan 18° (%33) kırma, 50 cm saçak; taşıyıcı yoksa
  duvarlara konur ve uyarılır. Hiç duvar yokken (Yeni bina kur'dan hemen sonra) kolonu olan en üst katın üstüne, kolonların
  dış yüzlerine göre kurulur. Döşemesiz çatının bildiriminde ve Denetim'in "Çatı döşemesine oturmuyor" satırında "Çatı
  döşemesi koy" düğmesi katın üstüne 20 cm'lik bir çatı döşemesi döker ve çatıyı onun üstüne kaldırır (editör `slabUnder(ids)`,
  tek geri alma). Açıklık kural: kolona ya tam bitişik ya da en az 25 cm uzak; konurken kayar.
  "Taşıyıcıyı denetle": açıklık-kolon, kolonun kolona ve temele oturması, kiriş açıklığı ve derinliği
  (açıklık/12), temel, çatının oturduğu yer, en üst katta filiz.
- Duvar malzemesi ve katmanları (`materials.js`): çekirdek gazbeton (60x25 blok), yatay delikli tuğla,
  dolu tuğla, bims, briket ya da betonarme perde; her yüzde katmanlar: mantolama, kaba sıva, alçı, saten,
  ince sıva, boya (renk seçilir), seramik. Hazır diziler: dış cephe, yalıtımlı dış cephe, iç mekan, ıslak
  hacim, çıplak. Dış duvarın dış yüzü kendiliğinden bilinir. Panelde katmanlar kalınlıklarıyla kesit
  şeması olarak görünür. Görünüm çubuğundaki "Duvar görünümü": Kaba inşaat (bloklar ve brüt beton çerçeve;
  bitmiş modelde duvarların örüldüğü an: çerçeve tamam, alt katların duvarları bitmiş, en üst katın duvarlarının
  bir kısmı yarıda (bir sıra 25 cm'de kesilmiş, ulaşmadığı lento yok), cephe iskelesi, çatı döşemesinin ve
  merdiven boşluğunun geçici korkuluğu duruyor; çatı, kasalar, ince işler ve mobilya yok; aşama kaydırıcısının
  duvar aşaması da böyle),
  Sıvalı, Bitmiş (boya, fayans; kolon ve kirişler de sıvalı ve boyalı). Katmanlar duvar tarifinde dizgi
  olarak saklanır (`finishIn`, `finishOut`, `paintIn`, `paintOut`, `outSide`, `material`).
- Kütüphane: pencere; kapı (tek ya da çift kanatlı ya da sürgülü; menteşe solda ya da sağda; içeri ya da
  dışarı açılan, panelde seçilir); masa, sandalye, koltuk, yatak, dolap, kitaplık, tezgah; ıslak hacim ve
  mutfak: klozet, lavabo, duş teknesi, küvet, eviye dolabı, ocak ve fırın, davlumbaz, üst dolap, buzdolabı;
  orta sehpa, TV ünitesi, komodin, çalışma masası, ayakkabılık ve vestiyer; ayna, çamaşır makinesi,
  radyatör (panel ya da havlupan), tavan lambası, sarkıt lamba, bulaşık makinesi, halı; merdiven, saksı bitki,
  ağaç, çalı ve budanmış çit. Kapı kasası duvar
  ve iki yüzündeki sıva kadar derindir, iki yüzde pervaz; eviyenin gözleri tezgaha gömülüdür.
- Bitkiler ölçülerinden üretilir: ağacın gövdesi incelerek tacın içine kadar çıkar, ana dallar farklı
  yüksekliklerde ayrılır, her dalın ucunda taç kütleleri; taç yuvarlak, yayvan (çınar, ceviz), sütun (servi,
  kavak) ya da konik (iğne yapraklı: koyu mavi-yeşil, yere kadar inen katlar) biçiminde; aynı ölçülerde
  başka bir ağaç için "Çeşit" numarası değişir. Saksı bitkisi topraktan çıkan saplar ve uzun yapraklarla.
  Kesitte ağaçlar kesilmez: kaldırılan taraftakiler gizlenir, kalanlar bütün görünür; planda tepeden
  bütün taç görünür; yükseklik, taç çapı, gövde çapı panelden değişir. Yapraklar yumuşak gölgelenir, üstünde çizgi
  yoktur. Saksı bitkide yapraklar saksının toprağından çıkar.
- Lento ve hatıl: dolgu duvar örülünce ve kapı ya da pencere konunca kendiliğinden. Her açıklığın üstüne
  iki yanda 20 cm oturan, duvar kalınlığında 20 cm lento; kolon yüzüne 25 cm'den az duvar kalırsa lento
  kolon yüzüne kadar, üstünde kirişe 25 cm'den az duvar kalırsa kiriş altına kadar uzanır (örülemeyecek
  parça kalmaz); lentoları birbirine değen açıklıklar (aynı üst kotta) tek lentoyu paylaşır; açıklığı
  olmayan duvarda lento yok. Lentonun üstünde kirişe 25 cm'den az duvar kalırsa ve duvarın üstünde kiriş
  varsa ayrı lento yerine kirişin sarkıtı olur: kirişle birlikte, aynı dökümde, açıklık genişliğinde ve
  açıklığın üstüne kadar (kesitte kirişle tek parça; yanındaki duvar kirişe kadar örülür). Üstünde kiriş
  değil döşeme olan duvarda lento duvarla örülür ve döşemeye kadar çıkar. Lento ve
  sarkıt duvarın ekseninde durur (kapı bir yüze yaslı olsa da). Döşeme serilince kapının kaba boşluğu döşeme kalınlığı kadar yükselir (kanat
  bitmiş döşemeden yine 2 m). Boydan boya
  hatıl yalnız 3 m'den yüksek duvarda, kapı üst kotunda (+2,10). Sıva altında kalırlar, Kaba inşaat
  görünüşünde görünürler.
- Yapım sürecini izle (Taşıyıcı menüsünde, aşama kaydırıcısının altında): aşamalar video gibi sırayla
  oynar, kamera binanın çevresinde yavaşça döner; görünümün altındaki çubukta oynat ve duraklat, önceki ve
  sonraki aşama, her aşama için bir nokta (tıklayınca o aşamaya gider), hız (0.5×, 1×, 2×), kameranın dönüşü
  ve kapat; altyazıda "3 / 11", aşamanın adı ve neden yapıldığını anlatan bir cümle. O aşamada eklenen parçalar
  bir an turuncu çizgiyle belirir; oynarken iskele yarı saydamdır (arkasında yükselen duvarlar görünsün).
  Görünüme dokununca durur; sonda oynat düğmesi baştan oynatır. Son aşama (kaydırıcıda da) bitmiş binadır,
  bitmiş görünümde.
- Video indir (çubuktaki düğme; Taşıyıcı panelinde "Video olarak indir"; komut aramada "Yapım sürecini video
  olarak indir"): aynı film bir MP4 dosyası olarak, ekran kaydı olmadan. Boyut (720p, 1080p, kodlayıcı alıyorsa
  4K, kare 1080 x 1080, dikey 1080 x 1920), aşama başına süre (1,5 / 2,5 / 4 sn), kameranın dönüşü ve altyazılar
  seçilir. Film kare kare, her karenin kendi zamanından çizilir: 30 kare/sn, önce proje adı, "Yapım süreci" ve
  tarihle bir açılış kartı, sonra her aşama (yarım saniyelik geçişte önceki aşama aynı kameradan altta solar, yeni
  eklenen parçaların turuncu çizgisi zamanlayıcıyla değil karenin zamanıyla söner), kamera saniyede 5° döner
  ve son aşamada yavaşlayıp kullanıcının o anki bakış yönünde durur (plan ya da tepeden bakışta güneydoğudan
  üç çeyrek görünüş), altta "3 / 11", aşamanın adı ve nedeni (arayüz dilinde), sonda bitmiş binada bekler.
  Kamera uzaklığı binanın (iskelesiyle) dönüşün her açısında kadraja sığdığı en küçük uzaklıktır; altyazının
  ve dikey videoda Reels / Story / TikTok düğmelerinin kapladığı bantlar (altta yüksekliğin beşte biri, sağda bir
  şerit, üstte bir pay) bunun dışında tutulur, bina kalan alanın ortasına mercek kaydırmasıyla oturur. Kamerayla
  bina arasında kalan ağaçlar binayı ne kadar kapatıyorsa o kadar saydamlaşır. Açılış kartına isteğe bağlı bir
  alt satır (ad, ders, stüdyo) yazılabilir; seçimler bu tarayıcıda hatırlanır, telefonda ilk seçim dikeydir. Görüntü ekrana değil
  videonun boyutundaki bir hedefe çizilir (editor.js filmBegin / filmFrame / filmEnd); ekran bu sırada son
  resmini tutar, görünümün durumu (kamera, aşama, kat, süzgeç, kesit, seçim) sonunda, iptal ya da hata olsa da,
  olduğu gibi geri gelir. Altyazı 2B tuvalde bindirilir, VideoEncoder kodlar (H.264 High, Main, Baseline; olmazsa
  VP9, sonra AV1; 1080p'de yaklaşık 8 Mbit/s, 2 sn'de bir anahtar kare), mp4.js dosyayı yazar (moov önde: dosya
  yüklenirken oynar). Hiçbir şey requestAnimationFrame ya da zamanlayıcı beklemez: sekme arkada kalsa da sürer;
  kareler arasında sayfa MessageChannel ile nefes alır, ilerleme ve İptal çalışır. Dosya
  `<proje>_yapim-sureci_1080p.mp4` (`_720p`, `_4k`, `_kare`, `_dikey`; İngilizcede `_construction_square` gibi).
  Renk etiketi: Chrome tuvalden gelen kareyi sRGB aktarımıyla (iec61966-2-1) işaretler, tuvalin pikselleri de
  odur; BT.709 yazdırmak için her kareyi okuyup yeniden vermek gerekirdi, yapılmadı. WebCodecs olmayan tarayıcıda pencere bunu söyler. Denenen: başsız Chrome (macOS,
  Apple M3 Pro): örnek evin 1080p, aşama başına 2,5 sn, 32,2 sn'lik filmi yaklaşık 19 sn'de (H.264 High,
  VideoToolbox donanım kodlayıcısı), sekme başka bir sekmenin arkasındayken yaklaşık üçte bir daha yavaş;
  ffprobe ve ffmpeg dosyayı hatasız çözer (tests/bench/filmcheck.mjs). Safari, Firefox, Windows ve telefonda
  denenmedi.
- Yapım aşamaları (Taşıyıcı menüsünde kaydırıcı), şantiyedeki sırayla: temel çukuru (grobeton, temeller,
  bağ kirişleri, filizler; arazide 60 cm çalışma payıyla, 2'ye 1 şevli kazılmış çukur, içine inen merdiven,
  kenarından 1 m geride uyarı şeridi, ağaçlardan uzak yanda hafriyat yığını); kolon ayakları (temelden zemin kirişlerinin altına);
  dolgu, zemin kirişleri ve zemin döşemesi (kolon başlarıyla birlikte); sonra her kat için kolonlar (kiriş
  altına kadar) ve üstlerindeki kirişler, döşeme ve merdiven (düğümlerle birlikte dökülür, üst katın filizleri
  döşemeden çıkar); dolgu duvarlar ile lentolar; çatı; pencere ve kapı kasaları; en sonda ince işler ve çevre
  (denizlik, kapı kanadı, pervaz, korkuluk, sıva, döşeme, mobilya, tretuvar, yol, bahçe duvarı, çalılar).
  Kolon modelde kattan kata tek parçadır; aşamalarda o ana kadar döküldüğü yüksekliğe kadar görünür. Merdiven
  boşluğunda ve çatı döşemesinin kenarında, döşemeleriyle birlikte geçici korkuluk (dikme, 50 ve 100 cm'de
  küpeşte, süpürgelik) durur; kat döşemelerinin kenarındaki duvarlar örülünce, çatı döşemesininki çatı
  kurulunca, merdiven boşluğundaki en sonda kalkar; döşeme kenarındaki korkuluk kenara kelepçeli, 4 cm dışarıda
  (kenardaki filizlere değmez). Her döşemenin altında dökümünden duvarlara kadar kalıp dikmeleri (yaklaşık
  120 cm arayla, taban ve başlık plakalı, üstlerinde 10 x 10 kereste; kirişlerin, kolonların ve merdivenin
  altında değil). Duvarlardan pencere kasalarına kadar saçağın 1 m üstüne çıkan cephe iskelesi: iki sıra
  dikme (içteki çerçeveden 30, dıştaki 73 daha dışarıda) 2 m arayla taban plakası ve kalas üstünde, her 2 m'de
  boyuna ve enine borular, tahta platform, dış yanda 100 ve 50 cm'de korkuluk ve topuk tahtası, uç açıklıklarda
  çapraz, iki dikmede bir ve iki katta bir duvara ankraj, bir yüzde kattan kata çıkış merdiveni; iç sıra saçağın
  altında biter, dış sıra çatının kenar korkuluğu olarak yükselir; zemin kattaki kapının önünde ilk iki kat açık
  bırakılır (dikmeler köprü borusundan başlar). Oluk ve iniş boruları çatıyla birlikte takılır. Aşama sayısı kat sayısına göredir. Islak hacimde şapın üstünde,
  duvarlara 15 cm dönen su yalıtımı; zemin kat duvarlarının altında yatay nem yalıtımı.
- Filizler: kolon kesitinin en az %1'i kadar Ø16, 30 x 30 ve üstünde en az 8 (köşeler ve kenar ortaları).
  Temelde her filiz temelin alt donatısına 25 cm L kancayla oturur, etriyelerle tutulur; döşemede alttaki
  kolonun içinden gelir ve döşemenin 90 cm üstüne bindirme payı kadar çıkar (her birleşimde 90 cm bindirme;
  temeldekiler zemin döşemesinin 90 cm üstüne kadar); en üst katın kolon donatısı çatı kirişine 25 cm kancayla
  girer; etriyeler kolonun her uç bölgesinde (temel, zemin kirişleri, döşeme ve kanca altında, en az 50 cm)
  10 cm arayla, aralarında 20. Sahanlık kolonlarının donatısı sahanlık kirişine kancayla girer. Sahanlık iki kenarından da sahanlık kirişine ve kendi sahanlık kolonlarına (30 x 30) oturur; dolgu
  duvara da, çerçeve kolonlarına kat ortasında giren bir kirişe de (kısa kolon) oturmaz. En alt katta
  sahanlık kolonları tek bir birleşik temele iner: ana temellerin seviyesinde ve kalınlığında, değdiği
  temellere ve bağ kirişlerine kadar uzanıp onlara bağlanır; filizleri üstünde.
- Merdiven korkuluğu dikmeli ya da cam (panelde seçilir): camda küpeştenin altında 1,2 cm sertleştirilmiş cam
  panel, üst kattaki boşluk korkuluğu da cam.
- Merdiven taşıyıcısı ve korkuluk (Taşıyıcı, adım 4): sahanlık kenarına sahanlık kirişi ve onu taşıyan kısa
  kolonlar, kolun vardığı yere merdiven boşluğu kirişi, kollara 90 cm küpeşte, üst kattaki boşluk kenarına
  110 cm korkuluk. U merdivenin iki kolu arasında 15 cm boşluk bırakılır.
- Mahal havadır: görünümde yalnız tabanında bir renk olarak çizilir (yan yüzleri, duvarsız bir geçişte ya
  da merdiven boşluğunun çevresinde cam gibi durmasın). Merdiven boşluğu mahalden çıkar: altında döşeme ya
  da kiriş üstü olmayan yer (döşemedeki girinti ya da delik) ve o kata çıkan merdivenin izi mahalin
  deliği olur; net alan, hacim, şap ve kaplama, iç sıva buna göre. Mahal yapılırken, Taşıyıcı menüsünde
  merdiven ve döşeme adımlarından sonra ve katmanlar yapılırken kendiliğinden uygulanır. İç sıva yalnız
  duvar ve kolon önünde durur, boşluğun açık kenarında değil.
- Denetim (`rules.js`, `audit.js`): merdivensiz kat, girişi, duvarı ya da üstü olmayan bina ve duvarın ya da kolonun
  içinden geçen merdiven ile mobilya (`clash.js`) satır olur. Engel yalnız gerekçe yazılınca kabul edilir; veri
  eksikken yeşil sonuç verilmez. Kuzeyin hiç girilmemesi ile 0 ayrı şeylerdir.
- Elle konan kapı, pencere ve merdiven aracın kendi kurallarından geçer: iç kapı 100 (net 90), dış duvarda 110
  (net 100), merdiven sınırın izin verdiği en az rıhtla. Parapet yüksekliği bitmiş döşemeden ölçülür; döşeme
  ilk serildiğinde pencereler de kapıların kasası gibi kaplama kalınlığı (7 cm) kadar yükselir.
- Döşeme katmanları (Taşıyıcı, adım 6): her mahale 5 cm şap ve 2 cm kaplama, üstteki döşemenin altına 2 cm
  tavan sıvası; zemin kat döşemesinin altına XPS, su yalıtımı, 10 cm grobeton, 20 cm blokaj; basamaklara
  döşemeyle aynı kalınlıkta kaplama (böylece ilk ve son rıht dahil bütün ince rıhtlar eşit). Küpeşte ilk ve son basamaktan 30 cm yatay devam eder, sahanlık dönüşünde iki kolun küpeştesi birleşir. Katın kotu kaba
  kottur; ince kot 7 cm yukarıdadır. Döşeme serilince kapıların eşiği ve kasası ince kota oturur (şap kapı
  boşluğundan geçer, eşiğin üstü bitmiş döşemeyle bir), mobilya ve saksılar ince kota çıkar, merdiven
  korkulukları bitmiş basamaktan ölçülür. Kaplama mahalin kullanımına göredir: ıslak hacim ve mutfakta
  seramik, diğerlerinde ahşap; sıvalı duvarların dibinde süpürgelik, mutfak tezgahının arkasında 60 cm
  tezgah arası seramik. Tekil temeller taşıdıkları alana göre boyutlanır (komşu kolonlara olan açıklıkların
  yarısı: kenar 100 + 18 √A, 5'e yuvarlanır, en az kolon + 2 × 60, en çok 250). Temellerin ve bağ kirişlerinin
  altına 10 cm grobeton (her yandan 10 cm geniş);
  zemin döşemesinin altındaki katmanlar zemin kirişlerinin arasında kalır.
- Sıva katmanları (aynı adımda): şantiyedeki gibi sıva en son, blok ve betonun üstüne tek kat olarak gelir.
  Dış cephe sıvası binanın çevresinde duvarların, kolonların, kirişlerin ve döşeme alınlarının üstünden
  tek parça geçer (katlar birleşik, pencere ve kapılar tek seferde boşaltılır); her mahalin içinde döşemeden
  tavan sıvasına kadar iç sıva, içinde klozet, duş, küvet ya da lavabo olan mahalde duvar seramiği. Kalınlık
  ve boya rengi duvarların kaplama listesinden gelir; şap ve kaplama sıvanın içinde kalır. Sıva varken
  duvarın kalınlığının tamamı bloktur. Sıva nesneleri tıklamayı geçirir (alttaki duvar, kolon seçilir) ve
  Kaba inşaat görünüşünde gizlenir; Sıvalı'da sıva, Bitmiş'te boya ya da fayans dokusuyla görünür. İç sıva
  odanın içine sarkan kirişleri de sarar (altı ve iki yanı), tavan sıvası da bir kat olarak çizilir;
  pencere ve kapı söveleri iki yandan, o yanın sıvasıyla (odanınki ya da cephenin) kasaya kadar kaplanır.
  Cephenin dibinde subasman: sıvadan 2 cm dışarıda taş kaplama, zeminin 60 cm altından döşemenin 30 cm
  üstüne kadar.
- Birleşim çizgileri: sıva katmanı yapılmamış sahnelerde de Sıvalı ve Bitmiş görünüşte aynı düzlemde
  buluşan duvar, kolon, kiriş ve döşeme alnı arasındaki çizgi çizilmez; açıklık çevresindeki yüzler de
  sıva dokusundadır. Aynı düzlemdeki parçalarda önce yapılan önde çizilir (taşıyıcı, döşeme, duvar,
  döşeme katmanı), kameranın yakın düzlemi uzaklığın 500'de biridir; yüzeyler birbirinin içinden titremez. Kesit
  dolgularında da sıra sabittir (betonarme, sonra blok, sıva ve yalıtım, şap, en arkada toprak): lento duvarın,
  temel toprağın içinde hep önde görünür.
- Eğimli çatı kabuk olarak yapılır (altı boş çatı arası, kiremit dokusu); altında yalıtım, taban, mahya
  aşığı, her çatı yüzünde yarı yükseklikte bir aşık (kırma çatıda mahyalarda birleşir), hepsinin altında
  dikmeler, mertekler, kiremidin altında çatı tahtası ve su yalıtım örtüsü, mahya ve kırma kiremidi, alın
  tahtası (yüzü kiremit ucundan 5 cm içeride), saçak altı kaplaması, alın tahtasına asılı, kiremit ucunun içine
  5 cm girdiği, köşelere doğru binde 3 eğimle akan, köşeleri dönen U kesitli oluk (ön dudağı arkadan 1 cm alçak)
  ve her köşede kaz boynuyla duvara gelen, iki cepheden pencereye uzak olanında köşeden 15 cm içeride, 150 cm'de
  bir kelepçeyle tutulan ve dibinde yağmur suyu süzgecine giren iniş borusu ayrı nesnelerdir ve çatının ölçüleri
  değişince yeniden yapılır. Pencerenin dış denizliği duvarın dış katmanlarının (mantolama, sıva) 4 cm dışına
  taşar. Merdivenin rıhtı 18 cm'yi geçmez.
- Plan kesitinde kesit yüksekliğinin üstünde kalan pencere (yüksek banyo penceresi), üst dolaplar, davlumbaz ve
  ayna kesik çizgiyle çizilir; kesitin ancak değdiği parçalar (sahanlık kirişi) kesik dolgu değil görünüş olur.
  Aynı malzemeden kesilen parçaların arasındaki çizgi (döşeme ile kirişi, temel ile bağ kirişi) çizilmez:
  birlikte dökülen tek kesit gibi okunur.
- Arazili (vaziyetli) modelde güneş gölgesi ve gökyüzü; arazinin yanları toprak rengindedir. Pafta planında
  ağaç, çalı ve saksı bitkisi taç dairesi ve merkez işaretiyle çizilir; kaplama katmanları paftada duvarların
  kaplama listesinden bir kez çizilir.
- Kesit çizimi: kesilen yüzey malzemesine göre doldurulur (betonarme koyu, gazbeton noktalı, tuğla taralı,
  sıva, yalıtım, toprak, blokaj, şap); duvarın çekirdeği ve iki yüzündeki katmanlar ayrı görünür; mobilya,
  kapı, pencere ve korkuluk doldurulmaz. Düz (ortografik) görünüşte kesit kendi notlarını yazar: kaba ve
  ince kotlar, sahanlık, saçak, mahya ve bina yanındaki zemin kotu, düşey ölçü zinciri, kesilen akslar,
  merdiven kuralı (17 × 17,6 / 28), net yükseklikli oda adları ve başlık.
- Taşıyıcı denetimi merdiveni de denetler: kolu ya da sahanlığı pencereden veya kapıdan geçen merdiven,
  basamak burnundan 2,10 m'den az baş yüksekliği, küpeştesiz merdiven, kirişsiz sahanlık.
- Üslup yönergesi (araç çubuğunda Üslup): 15 yaklaşım (Le Corbusier, modernizm, brütalizm, yüksek teknoloji,
  minimalizm, Gehry, Hadid, dekonstrüktivizm, ekspresyonizm, organik, gotik, klasik, postmodern, Osmanlı
  klasik, geleneksel Türk evi) için ilkeler, plan, taşıyıcı, kütle, cephe, malzeme, çatı, tipik ölçüler, bu
  araçta adım adım yapılış, öğretmenin baktıkları ve sık hatalar; PDF olarak iner. Veri `styles.js`,
  panel ilk açıldığında yüklenir.
- Kutuyla seçim yalnız görüneni alır: bir yüzün arkasında kalan, gizli ya da kesitle kesilmiş nokta, kenar,
  yüz ve nesne seçilmez.
- Örnek projeler (Aç düğmesinin menüsünde, Dosyadan aç'ın altında; gömülü çerçevede yok): `public/examples/<ad>.json` sahneleri, `ui.js`
  `EXAMPLES` listesinde. İlki "Örnek ev (iki katlı, arazisiyle)", gerçek yapım sırasıyla kurulmuş: tek aks düzeni, tekil temel ve bağ
  kirişleri, filizler, zemin kat kirişleri, kat kirişleri ve döşemeleri, çatı döşemesine oturan kırma çatı,
  bölmeli dolgu duvarlar, kolonlara çakışmayan kapı ve pencereler, cam korkuluklu U merdiven, eşya; eş yükselti çizgilerinden arazi, parsel ve imar değerleri, yol, kaldırım, giriş yolu, bahçe duvarı,
  ağaçlar. Planı sade ve açık: zemin katta mutfak, yemek ve oturma tek mahal (mutfakta ada), bahçeye bakan iki
  büyük alçak denizlikli pencere, girişin yanında misafir WC, içe açılan giriş kapısının önünde ferah bir hol;
  üst katta iki yatak odası, banyo ve genişçe koridor; yerden ısıtma (radyatör yok, banyoda havlupan). Yeni bir örnek yerel önizlemede araçla kurulur ve sayfadan `fetch("/__save/examples/<ad>.json",
  {method: "POST", body: JSON.stringify(SC.toJSON(scene))})` ile kaydedilir (yalnız `scripts/dev-router.php`
  ile; sitede bu uç yoktur).
- Betikle yerleştirme (ders sayfaları, örnekler): `placeItem(tür, ölçüler, nokta, dönüş)` pencere ve kapıyı
  noktaya en yakın duvar yüzüne, eşyayı kat zeminine koyar; `addRoomAt(nokta, ad)`, `addSlabAt(nokta)`.
- Araç takımları: Mimari (varsayılan), Kütle, Arazi, Hepsi; seçim kipleri yalnız Hepsi'de görünür.
- Katlar zincirdir: kat yüksekliği değişince üsttekiler kayar, üst döşemeye uzanan duvar, mahal,
  kolon ve merdivenler birlikte değişir; kat üste kopyalanır (tip kat), alta bodrum eklenir.
- Pafta: plan (kat kotundan 1,20 m'de kesit, kesilen duvarlar poşeli), dört cephe (kuzeye göre),
  güneş gölgeli beyaz maket. Paftalar vektördür: ölçü zincirleri, kapı açılışları, pencere işaretleri, mahal adı
  ve alanı, akslar, kot, kuzey, ölçek çubuğu. Kesitin içinden geçtiği sahanlık kirişi planda kesik çizgidir, onu
  taşıyan kolonlar doludur.
- Eşler: kopyalar aynı tipin eşidir (birini değiştirmek Hepsi ya da Yalnız bu); Eş yap ayrılmış
  kopyaları yeniden bağlar.
- Gövde denetimi (açık kenarlar kırmızı), Gövdeyi onar, Temizle (aynı düzlemdeki yüzleri birleştirir).
- Birimler (m/cm/mm, "4,5 m" gibi birimli giriş), ölçeğe göre büyüyen ızgara, iki fare düzeni
  (Kolay; CAD: orta tuş döndürür, sol tuş kutuyla seçer).

## Öznitelikler ve hafif formüller

Bir gruba ya da kütüphane öğesine (kitaplık, pencere, dolap...) okurun kendi adlı değerleri ve onları ve grubun kendi
ölçüsünü kullanan formüller verilir: raf sayısı yükseklikle, pencerenin bölme sayısı genişlikle gelir. Yeni başlayan
görmez: seçili grubun panelinde katlı "Öznitelikler" (EN "Attributes") açılınca görünür; derslerde ve `/embed/` içinde yoktur.

- Öznitelik: ad (bir harfle başlar; harf, rakam, boşluk, _), tür (Uzunluk, Sayı, Yazı, Evet / hayır), değer ya da formül.
  Formüller ölçüleri Türkçe ve İngilizce adlarıyla (Yükseklik / Height) ve anahtarıyla okur; anahtarla saklanır, okurun
  dilinde gösterilir, dil değişince aynı formül öbür dilde okunur. Uzunluğa birim yazılır (`35 cm`, `0.6 m`); birimsiz
  sayı birimsizdir (`Yükseklik + 10` geri çevrilir, "10 cm" önerilir). İşlevler: `round roundup rounddown if and or not
  sqrt abs sin cos tan asin acos atan pi`; karşılaştırma `< > =`.
- Kütüphane öğesinin ölçüleri (genişlik, derinlik, yükseklik, sayılar) formülle verilebilir: öğe her değiştiğinde (panel,
  Ortak ölçüler, Ölçekle aracı, öznitelik) formüller bağımlılık sırasıyla hesaplanır, parçalar yeni ölçülerden yeniden
  yapılır (ezilmez); formülün verdiği ölçü panelde salt okunurdur. Ölçeklenen öğenin yeni ölçüsü biçiminden okunur.
  Formülü olmayan öğe ölçeklenince eskisi gibi kalır. Pencerenin denizliği ve döşemesi formüle girmez.
- Düz bir grubun genişliği, derinliği ve yüksekliği parçalarından ölçülür, formülle verilmez; öznitelikleri onlardan
  hesaplanır (bir fiyat, bir etiket). Parçalarını formülle çoğaltmak (tekrar) bu aşamada yoktur.
- Hatalar okurun dilinde söylenir: birim uyuşmazlığı, bilinmeyen ad, döngü, sıfıra bölme, sıfır ve altı ölçü. Hatalı
  formül kabul edilmez; sonradan bozulan formül (örneğin eski bir dosyada) panelde kırmızıyla söylenir, ölçü olduğu gibi kalır.
- Sayılar öğenin kendi sınırında tutulur (`library.js` `LIMITS`: kitaplık 2–12 raf, pencere 1–6 bölme...): formül
  37 raf verirse 12 kullanılır, panel "Formül 37 veriyor; bu öğe 2 ile 12 arasını alır, 12 kullanıldı." der; panel,
  tip anahtarı ve parçalar aynı sayıyı gösterir.
- Adlar büyük-küçük harfe bakmadan okunur (`yükseklik` = `Yükseklik`); `m`, `cm`, `mm`, `deg` ad olamaz (`2 m` hep
  birimdir). Ondalık için nokta yazılır; formülde `0,35` yazana "virgül değil nokta" denir (virgül işlevlerde ayraçtır).
- Bir formülün okuduğu öznitelik silinmez: "Bu özniteliği şu formüller kullanıyor: …" denir, önce formül değiştirilir.
- Eşler (aynı tipteki kopyalar) öznitelikleri paylaşır; her değişiklik tek geri alma adımıdır.
- Sahne biçimi: nesnede `attrs: {list: [{key, name, kind, value, f}], drive: {ölçü: formül}}`; uzunluk değerleri sahnenin
  biriminde yazılır, formüller birimlerini kendileri taşır. Özniteliği olan sahne `v: 3` yazılır; olmayan sahne bayt bayt
  eskisi gibi `v: 2` yazılır (eski araç açar). Eski araç `v: 3`'ü "daha yeni" diyerek açar. Pafta, PDF ve IFC formülsüz
  sahnelerde değişmez (örnek evde JSON, IFC, pafta SVG'leri ve PDF karşılaştırıldı).
- Sınama: `tests/attrs.test.mjs`, `tests/bench/formulas.mjs` (gerçek tıklama ve tuşlarla; dil değişimi dahil).

Kapsam ve kaynaklar (help.sketchup.com sayfaları, kısa alıntılarla): [docs/formulas.md](docs/formulas.md).

## Nesne modeli

Grup, bileşen ve katman yok. Her şey bir nesnedir ve dört soruyu dört alanla cevaplar
(app/kinds.js, app/scene.js):

| Soru | Alan | Kullanıcının gördüğü |
|---|---|---|
| Nedir? | `kind` | panelde "Nedir?": Genel, Duvar, Döşeme, Kolon, Pencere, Mobilya, Mahal, Grup, Kat, Parsel... |
| Nereye ait? | `parent` | tek ağaç: Kat › Grup › parça; çift tıklama içine girer, Esc çıkar, dışarısı soluk |
| Neyle aynı? | `type` | kopya her zaman eştir; biçim değişince "Hepsi / Yalnız bu" (yerleştirilen şeylerde Hepsi önce seçili) |
| Neyin içinde? | `host` + `void` | pencere, kapı, boşluk duvara bağlıdır; açıklık türetilir: taşınınca taşınır, silinince duvar kapanır |

Katlar (`storey`) kotlu birer nesnedir; ilk kat eklenince var olan her şey Zemin Kat olur, yeni
çizimler içinde bulunulan katın döşemesine yapılır. Eski sahneler okunurken `comp` tipe, `group`
bir Gruba çevrilir. Eski adlar (Biçim, Takım, Boşluk, Kılavuz) kontrollerde hala tanınır.

Ölçülü biçimler (app/recipes.js): Duvar (yol, kalınlık, yükseklik), Döşeme (taslak, kalınlık),
Mahal (taslak, yükseklik; saydam hava hacmi, alanı ve hacmi panelde), Kolon (genişlik, derinlik,
yükseklik). Duvar, Döşeme ve Mahal araçları bunları katın döşemesine çizer; bir kutu "Nedir?"
ile duvara çevrilince ölçüleri tanınır (tanınmazsa serbest biçimli bir duvar olur). Çek-it ölçü
değiştirir: duvarın üstü yüksekliği, ucu uzunluğu, yanı kalınlığı. Ölçülerin söyleyemediği bir
değişiklik (inset, yuvarlama) onu serbest biçime çevirir; türü aynı kalır. Parçaya ait ölçüler
(yol, yükseklik) yalnız onu, tipe ait olanlar (kalınlık) seçime göre bütün eşlerini değiştirir.
Ölçülü bir duvarın açıklıkları her değişiklikte tariften yeniden kesilir. Sığmayan açıklık geri çevrilir.
Açıklıklar adımın içinde kesilir, adım duyurulmadan önce (app/hosts.js, editor.js `hostsNow`): kaydedilen proje,
indirilen dosya, dersin `compu3d:check` sahnesi, geri alma geçmişi ve dışa aktarılan dosyalar duvarı hep delikleriyle
alır. Geometri motoru daha yüklenmemişse kesim onu bekler; sahneyi dışarı verenler de bekler (`ed.cutReady()`).
Açılan bir sahnede konuğunun deliği olmayan bir duvar (kesim listesi konuğu atlıyor ya da ölçülü duvar hiç
açıklıksız) kendiliğinden yeniden kesilir; başka hiçbir şeye dokunulmaz, geri alınacak bir adım olmaz. Bu
tarayıcının projesiyse iyileşmiş hâli kayda yeniden yazılır (session.js `healed`); paylaşılan bağlantı ve başka
sekmenin projesi yalnız gösterilir. Sekme kapanırken anında yazılan yedek (`writePending`) beklemez: motor yüklenmeden
kapanan sekmenin duvarları bir sonraki açılışta iyileşir.

## Geri dönüş yolları

Öğrenen biri hiçbir adımda takılıp kalmamalı: her işin geri alınabilir ve araç içinden bir dönüşü var.
- Silinen yüzün boşluğu: üzerine şekil çizmek, kenarını çizgiyle yeniden çizmek ya da Yüz yap kapatır.
- Ölçülü duvar serbest biçime dönünce panelde "Ölçülere dön"; "Nedir?" aynı tür için ölçüleri yeniden okur.
- Ayrılmış kopyalar "Eş yap" ile yeniden eş olur; kütüphane öğesi parçalarına ayrılmadan önce sorulur.
- Katlar tıklamada seçilmez, içindekiler seçilir; kat, içindeyken panelden adlandırılır ve silinir.
- Kesit açıkken görünümün altında kesit çubuğu durur: X / Y / Plan yönü, kesitin yeri (X ve Y kesitinde
  koordinat, plan kesitinde kat kotundan yükseklik; yazılır, kaydırıcıyla ya da - / + ile ızgara adımı kadar
  taşınır), Çevir (aynı düzlemin öbür tarafı), Kesite bak (dik, düz görünüş, binaya sığdırılmış; kesit
  notlarıyla) ve kaldır. Kesit aracında kesik yüzler ve kesitin kesikli mavi çerçevesi sürüklenir (imleç el
  olur): düzlem kendi yönünde kayar, ızgara adımına oturur, Alt ile serbest; kesite dik bakarken yukarı
  sürüklemek binanın içine iter. Oklar bir, Page tuşları on adım taşır; yazılan sayı yeni yeri verir. Kesilen
  taraf tıklanmaz; Yeni ve yükleme kesiti kaldırır.
- Derslerde "Baştan al" görevin başındaki sahneyi getirir; çerçeve kaydırılıp dönünce geri alma geçmişi
  kalır; kontroller okuyucunun seçtiği birimden bağımsız olarak dersin biriminde okunur.
- Değer bekleyen her durumda (Ölçekle, Kesit, Arazi, Damga, Yuvarla) yazılan sayı değer kutusuna gider,
  kısayol olmaz; "son işlem" bilgisi bir sonraki adımda düşer, eski bir durum yeni işi silmez.
- Bir şey yapılamadığında araç nedenini söyler: dışarıdaki nesne, açık gövde, sığmayan yarıçap, 0 değeri.

## Dil değişince

Ayarlar'da ya da turun ilk kartında dil (TR / EN) değişince görünen her yazı hemen öbür dile geçer; sayfa yenilenmez
(`app/i18n-live.js`, `docs/live-language.md`). Sahne, seçim, açık panel, menü ve pencereler, kullanılan araç, kamera,
geri alma geçmişi, turun yeri ve sayfadaki çerçeveler olduğu gibi kalır; yazılmakta olan bir alan yazısını, imlecini
ve odağını korur. Sahnedeki adlar ve proje adı okurun verisidir, çevrilmez. Süren bir video, PDF ya da teslim
klasörü durmaz, sorulmaz ve başladığı dilde biter; ilerleme satırı yeni dilde görünür. Örnek evde değişim 10–50 ms
sürer; değişim dinleyici, eleman ya da bellek bırakmaz (`tests/bench/langcheck.mjs`, `tests/bench/memory.mjs`).

Sayfanın yenilendiği tek durum 3B görünümün kaybolmasıdır ("Görünümü yeniden yükle", aşağıda "Bellek"). O zaman
okurun yeri bu sekmenin sessionStorage'ına tek bir kayıt olarak yazılır (`keep.js`: sürüm numarası, projenin
kimliği, zamanı), yenilemeden sonra proje açılınca geri konur ve kayıt silinir. Geri gelenler: kamera ve görünüm
(Plan Plan olarak kalır), içinde olunan kat, kesit ve yazılan yeri, duvar görünüşü (Bitmiş / Sıvalı / Kaba), yapım
aşaması ve zaman çizelgesi, görünüm süzgeci, ızgara, seçim ve seçim kipi, etkin araç, açık panel (Listeler'in sekmesi
ve katı, Pafta'da açık pafta, Denetim'in süzgeçleri), ağaçta açılan dallar, panellerin kaydırma yerleri ve geri al /
yinele geçmişi (en çok 50'şer adım; adımlar açık sahneden farkıyla yazılır, kayıt 1,5 milyon harfi geçecekse sığan en
çok adım tutulur, hiç sığmazsa geçmişsiz yazılır). Geri konamayan bir parça (silinmiş bir kat, bir nesne) atlanır.
Önceden olandan az geri alma adımı geri geldiyse (sınır ya da sahne aynı değil) okura bir uyarıyla söylenir.
- Geçmiş, editörün kendi adımlarından yazılır, dosya biçimine çevrilip yeniden okunmaz: değişmemiş nesne açık
  sahnedeki kimliğiyle, bir biçim (mesh) ve bir resim bütün adımlar için bir kez yazılır, geri okunurken bir kez
  kurulur ve adımlar arasında paylaşılır (editörün kendi adımları da öyle paylaşır). Örnek evde 60 adımla (1576
  nesne) yazma yaklaşık 50 ms, okuma yaklaşık 20 ms ölçüldü; önceki yolla bu ikisi birkaç saniyeydi.
- Kayıt yalnız aynı projeye geri konur (boş sayfada ve paylaşılan bağlantıda türüne göre) ve 30 saniyeden eskiyse
  kullanılmaz; sahne yazıldığı andakiyle aynı değilse geçmiş geri konmaz. Gömülü çerçeve (/embed/) ve ders sayfaları
  dilini sayfadan alır: kaydı ne yazar ne okur.
- Yenilemeden önce proje kaydedilir (beklenir, en çok 4 saniye); kaydedilemeyen değişiklik kapanan bir sekmeninki gibi
  localStorage'a ayrılır ve açılışta üstüne konur. Kilit hemen bırakılır, yeni sayfa geri alır: "başka sekmede açık"
  uyarısı, "sayfadan çıkılsın mı?" sorusu çıkmaz. Hiçbir yere yazılamıyorsa sayfa yenilenmez, okura söylenir.
- Adres çubuğunda `?ui=en` varsa o, saklanan seçimi geçer. Ayarlar'dan başka dil seçilince adresteki `ui` de yeni
  dile çevrilir (kopyalanan adres görülen dili açar).
- Sınama: `tests/i18n-live.test.mjs`, `tests/keep.test.mjs`, `tests/bench/langcheck.mjs` (her panel, menü ve pencere
  açıkken değişim; eski dilden söz kalmaz, durum korunur, sayfa yenilenmez) ve `tests/bench/tourcheck.mjs`.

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
  `area(Mahal "Salon") >= 12`; `=`, `>=`, `<=`,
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
  `brut(kat = "1. Kat")`, `netarea(Mahal "Salon")`, `taban()`. `hmax()` binanın en yüksek noktasını (mahya) okur;
  derste ve çerçevede parselin panelindeki bina yüksekliği ve "uyuyor / aşıyor" da onu (tam araç ve denetim panelinde
  yönetmeliğin yüksekliği: son tavan döşemesinin üstü).
- Parselin paneline girilen sınırlar (`recipe.params`, girildiği gibi): `limit(taks) = 0,20`, `limit(kaks) = 0,30`,
  `limit(hmax) = 9,5` (dersin biriminde), `limit(front) = 5`, `limit(side) = 3`, `limit(rear) = 3`, `limit(kot) = 0,45`
  (`sınır(...)`, `ön` / `yan` / `arka`, `emsal`, `yükseklik` de olur); iki parselde `limit(taks, Parsel "Ada 12") = 0,20`.
  Girilmemiş sınır kuralı geçirmez ("girilmedi"); yeni parselin genel çekme değerleri de parselde bir çekme
  yazılana kadar girilmiş sayılmaz; parsel üç çekme için tek işaret tutar, biri yazılınca (ya da genel değerler
  onaylanınca) üçü de girilmiş sayılır. `taks() <= parsel` sınır yokken yine geçer ("parselde sınır yok").
- Kesit (Kesit aracı, kesit çubuğu): `section = y` yönü (`x` | `y` | `plan` yatay kesit | `oblique` eğik | `none` yok;
  `kesit = ...` de olur; yatay kesit `z`, `h`, `yatay` diye de yazılır), `section(y) = 1 ± 0,05` çubuğun gösterdiği
  konum (dersin biriminde; sınırın kendisi geçer). `section(plan) = 1,2` yatay kesitin kestiği katın döşemesinden
  yüksekliğidir (okur o kattayken çubuktaki `h`; kat yoksa z = 0'dan), okur nerede olursa olsun. Plan görünümünün kendi
  kesiti sayılmaz: plan açıkken arkasında tutulan kesit okunur. Kesit yoksa ya da başka yöndeyse geçmez; kesit taşınınca kendiliğinden yeniden
  bakılır, sonuç `compu3d:check` ile gider. Varsayılan tolerans: oranlarda 0,005, uzunluklarda 0,01; tolerans da
  virgülle yazılabilir (`tests/checks-section-limit.test.mjs`, `tests/bench/lessonrules.mjs`).
- "3d.compu.tr'de aç" sahneyi okurun bıraktığı haliyle, görevle birlikte bağlantının içinde taşır
  (`#x=`, deflate-raw + base64url); kendini yalıtan sayfalarda (COOP) da çalışır.
- Sayfada en fazla 2 çerçeve yüklü kalır, ekrandakiler de (tarayıcılar aynı anda az sayıda 3B görünüme izin verir;
  her biri ekran kartında onlarca MB tutar). Uzaklaşan çerçeve sahnesinin bir resmini bırakır, geri gelince okurun
  işiyle yüklenir. Kaldırılmadan önce 3B görünümünü bırakır (`compu3d:release`, WEBGL_lose_context): belleği hemen
  boşalır. Tarayıcı bir çerçevenin görünümünü alır ve geri vermezse (bellek azaldığında) çerçeve aynı biçimde kaldırılır;
  yerine resmi ve "Sahneyi yükle" düğmesi gelir, kaydırınca kendiliğinden yüklenmez (bkz. "Bellek").

- Çerçevenin yan paneli (learn.compu.tr'nin bildirdiği iki sorun, varsayılan yükseklikte, `tests/bench/embedpanel.mjs`):
  fare tekerleği paneli kaydırır, sonuna gelince ya da ağacın kaydıracak bir şeyi yokken ders sayfasını kaydırmaz
  (önce altındaki kutu, sonra özellikler, sonra panelin kendisi; hiç kaydırılacak şey yoksa tekerlek sayfanındır);
  yeni bir şey seçilince özellikler baştan gösterilir, "Ad" alanı aşağı kaydırılmış bir panelde görünmez kalmaz.

### learn.compu.tr'nin dayandıkları

learn.compu.tr'deki mimari modelleme dersleri (learn deposunda `learn/content/mimarlik/mimari-modelleme/ogretici/03-05`)
araçtaki şu kelimeleri ve davranışları kullanır; biri değişirse dersler de güncellenmeli. Kelimeleri
`tests/learn-contract.test.mjs` denetler. Davranışlar:

1. Duvar aracıyla çizilen kapalı halka tek duvardır; "Köşelerinden ayır" çizim sırasıyla her kenara bir duvar yapar.
2. Mahal aracı kapalı duvarların içine bir tıkla mahali doldurur (6×4 aks, 25 cm duvarla 21,56 m²).
3. Kat yokken "Kat ekle": her şey "Zemin Kat" olur, +3,00'te boş "1. Kat" ve alttaki duvarların üstüne döşeme gelir.
4. Zemin Kat'ta "Katı üste kopyala" boş 1. Kat'ı doldurur (üçüncü kat eklemez); kopyalanan mahal tek bir ad alır
   ("Salon" → "Salon 2").
5. Seçili mahalde çatı aracı 18°, 50 cm saçaklı kırma çatı kurar.
6. Derste Delete tuşu ve Sil düğmesi yalnızca data-tools "delete" içeriyorsa, "Kat ekle" yalnızca "addstorey" ile çalışır.
7. Ders sahneleri metredir; kat yokken çizilen duvarlar 2,8 m'dir.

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
| 16. Mimari üreticiler: merdiven, çatı, korkuluk | var: Merdiven, Çatı (düz, tek eğimli, beşik, kırma), korkuluk |
| 17. Kesit, poşe, dilimleme | Kesit düzlemi (yüze paralel, X / Y / plan), sürüklenir, yazılır, çevrilir, dik bakılır; poşe malzemeye göre; dilim sırada |
| 18. Açınım, lazer/CNC hazırlığı | sırada |
| 19. Bileşeni koruyan boolean | kısmen: birleştirme, çıkarma, kesişim; sonuç bağımsız nesne olur |
| 20. Seçim yardımcıları | kısmen: kutuyla seçim (pencere ve kesişen), bağlı yüzler (çift tıklama) |
| 21. Bileşen yönetimi | var: tip ve eşler (her kopya eş, Hepsi / Yalnız bu), kütüphane öğelerinin ölçüleri eşlerle birlikte |
| 22. Hassas dönüşümler, dizi | kısmen: değer girişi, eksen kilidi, "x5" ve "/5" dizi; ayna, hizala, dairesel dizi sırada |
| 23. Yüz bölme, 2B çizim | kısmen: yüze dikdörtgen, daire, çizgi çizerek bölme |
| 24. Malzeme ve doku | sırada (şimdilik nesne başına renk, cam saydamlığı) |
| 25. Ölçüm ve metraj | var: Şerit metre, hacim, alan; Listeler panelinde metraj |
| 26. Kenar görünümü (yumuşat/sertleştir) | var: nesne başına yumuşatma açısı, düz yerlerdeki kenarları gizleme |

Kütüphane (kendi ölçülü üreticilerimiz, model dosyası yok): pencere, kapı, masa, sandalye, koltuk,
yatak, dolap, kitaplık, mutfak tezgahı, merdiven, saksı bitki, ağaç. Öğeler grup olarak gelir, ölçüleri
panelden değişir; aynı öğenin kopyaları birlikte değişir (Hepsi / Yalnız bu; Eş yap ile yeniden bağlanır).

## SketchUp eleştirilerine cevaplarımız

| Eleştiri (2022-2026) | 3d.compu.tr |
|---|---|
| Yalnızca abonelik, her yıl zam | ücretsiz, hesap yok, kaynak açık (Apache-2.0) |
| Zayıf bırakılmış ücretsiz web sürümü | tek sürüm: tarayıcıdaki araç tam araçtır |
| Temel araçlar eklentide | yerleşik (yukarıdaki tablo) |
| Büyük modellerde yavaşlık | kısmen: talep üzerine çizim, BVH ile seçim; örnekleme ve Web Worker sırada |
| LayOut hantal | var: aynı araçta pafta takımı, PDF, SVG, DXF |
| Eğriler parçalı | eğriler saklanır, çizimde parçalanır; NURBS yok |
| Kırılgan geometri (küçük yüzler, ters yüzler) | sahne boyutuna göre tolerans, yüz yönü onarımı, kapalı gövde denetimi |
| Parametrik geçmiş yok | kısmen: kütüphane öğeleri ölçüden üretilir, yeniden düzenlenir |
| Zayıf BIM/IFC | kısmen: IFC4 yazılır (gerçek bir BIM programında henüz açılmadı); IFC okunmaz |
| Kapalı dosya biçimi | açık JSON sahne biçimi; DXF, IFC, STL, glTF, OBJ dışa aktarma |
| Hesap ve çevrimiçi zorunluluğu | hesap yok; çevrimdışı çalışma sırada |
| Grup, bileşen, katman karışıklığı | var: tek ağaç, "Nedir?", eşler, bağlı olduğu yer, katlar (yukarıda Nesne modeli) |

## Bellek

Mac'te Safari, bir ders sayfasını (tek 3B blok, `data-height="700"`) bilgisayarın belleği azaldığında dondurup kapattı:
yanında açık bir 3d.compu.tr sekmesi yaklaşık 2,2 GB tutuyordu. Ölçülenler ve yapılanlar:
- Çizim tamponu (drawing buffer) bir görünümün ekran kartındaki en büyük parçasıdır: MSAA ile cihaz pikseli başına
  yaklaşık 40 bayt, MSAA'sız 12. Gömülü çerçeve HiDPI ekranda (devicePixelRatio ≥ 1,5) MSAA'sız çizer (pikselleri
  yeterince küçük; düşük çözünürlüklü ekranda MSAA kalır); tam araç MSAA'yı tutar ama en çok 5 milyon cihaz pikseli
  çizer (dizüstünde 2 kat kalır, 5K ekranda büyük pencerede biraz altına iner). `editor.js` viewRatio, `framed`.
- Gölge haritası çerçevede 1024, araçta 2048; gölge kapanınca haritası (iki doku, 2048'de 16'şar MB) bırakılır.
- Geri alma geçmişi en çok 120 MB (çerçevede 24 MB; önce 300 MB). Kat yüksekliği her değiştiğinde filizler (starter
  bars) baştan kuruluyor ve her biri yeni bir ağ (mesh) oluyordu: ekranda yeniden kuruluyor, geçmişte yeniden
  tutuluyordu. Aynı kolon, kot ve bindirme için aynı ağ kullanılır (`barMeshes`): örnek evde bir adım 3,7 MB yerine
  yaklaşık 0,5 MB tutar (Chrome, 60 adımın JS yığınındaki payı 28 MB; sınır bunu temkinli sayar, adım başına 0,9 MB),
  60 değişikliğin adımlarının hepsi kalır (önce 55'te kesiliyordu). Bedeli: ağlarını öncekiyle paylaşamayan büyük
  adımlardan (birçok ağı baştan kuran bir değişiklik) 300 MB'ta kalanın yaklaşık 2,5'te biri kalır.
- Sayfada en çok 2 çerçeve yüklü kalır (önce 3); kaldırılan çerçeve önce 3B görünümünü bırakır (`compu3d:release`,
  WEBGL_lose_context; `pagehide`'da da).
- Çizim bağlamı (WebGL context) kaybolursa (bellek azalınca tarayıcı geri alır): three.js geri ister, gelince görünüm
  kendiliğinden yeniden çizilir (gölgeler de). 3 saniyede gelmezse araç "Görünümü yeniden yükle" düğmeli bir uyarı
  gösterir: sayfa okurun yeri ve geri alma adımlarıyla yenilenir ("Dil değişince" bölümündeki kayıtla). Çerçeve 2 saniyede
  gelmezse sayfasına söyler (`compu3d:lost`); embed.js onu okurun işiyle kaldırır, yerine resmi ve "Sahneyi yükle"
  düğmesi gelir, kaydırınca kendiliğinden yüklenmez. Sınama: `tests/bench/glloss.mjs` (Chrome); WKWebView'de de, aynı
  kökenden gömülen bir çerçeveyle: geri verilince yerinde kalıp çizer, hiç gelmezse kaldırılır, düğme okurun işiyle yükler.
- Ölçüm (yerelde, 1440x900, devicePixelRatio 2; önce → sonra). Headless Chrome (`tests/bench/memory.mjs`, çizim
  tamponu tahmindir: `glmeter.js`): ders çerçevesi tamponu 45,9 → 13,8 MB; altı çerçeveli sayfa kaydırılırken en çok
  3 → 2 çerçeve, ekran kartı tahmini en çok 139 → 28 MB; örnek evde 10 kat yüksekliği değişikliğinden sonra JS yığını
  122 → 89 MB (geçmişin payı 37 → 7 MB); bir değişikliğin ayırdığı bellek (çoğu çöp) yaklaşık 490 → 320 MB.
  WKWebView (Safari'nin motoru): sayfa sürecinin bellek izi (phys_footprint, `proc_pid_rusage`; `footprint` aynı değeri
  verir), görünüm çizerken, yani pencerenin örtülme denetimi kapalı (denemelerde pencere başka pencerelerin arkasındayken
  WKWebView hiç çizmedi: requestAnimationFrame saniyede 0 kez döndü, çizim tamponları hiç kullanılmaz; böyle ölçülen değerler
  çizimi içermez); iki bağımsız ölçüm, aralık olarak. Tam araç, örnek ev + 60 kat yüksekliği değişikliği: en yüksek
  1236–1395 → 1003–1080 MB, sonda 649–660 → 571–628 MB, yerleşik bellek (RSS) en çok 2648–2660 → 2066–2239 MB; ekran
  kartı süreci en çok 283–291 → 242–284 MB (fark gürültü içinde). Çizmeyen pencerede sonda 649–708 → 625–676 MB (yüzde
  5-10), en yüksek değerler gürültü içinde. Ders sayfası (tek 700 px çerçeve): sonda 179 → 145 MB, en yüksek 224 → 190
  MB. Altı çerçeveli sayfa iki kez kaydırılınca: en yüksek 600 → 484 MB, sonda 320 → 234 MB; ekran kartı süreci 240 → 226
  MB (fark küçük). Gerçek Safari'de, başka sekmelerle ölçülmedi. Pafta PDF'i, pafta resimleri ve video kareleri aynı
  kaldı (baytların özeti karşılaştırıldı).
- Yapılmayanlar: pafta resimleri hâlâ ana tuvali A3'e büyüterek çizilir (kısa süreli büyük bir tampon; çıktı aynı
  kalsın diye dokunulmadı); manifold (16 MB WASM) tam araçta açılışta yüklenir.

## Yerelde

```
php -S localhost:8095 3d/scripts/dev-router.php       # araç: http://localhost:8095/
php -S localhost:8096 3d/scripts/dev-router.php       # gömen bir site gibi: http://localhost:8096/__tests/dersler.html
for t in 3d/tests/*.test.mjs; do node $t; done           # brand.test.mjs: arayüzde (yorumlar dışında) başka programın adı yok
node --experimental-websocket 3d/tests/bench/bench.mjs http://localhost:8095 --edits=100   # süreler
node --experimental-websocket 3d/tests/bench/coats.mjs http://localhost:8095   # katmanları tam yapımla karşılaştırır
node --experimental-websocket 3d/tests/bench/recut.mjs http://localhost:8095   # açıklıklar: her değişiklikten hemen sonra ve gömülü çerçevelerde
node --experimental-websocket 3d/tests/bench/pdfcheck.mjs /tmp/pdfcheck   # örnek PDF: poppler, gs, Chrome ile piksel karşılaştırma
node --experimental-websocket 3d/tests/bench/tourcheck.mjs http://localhost:8095   # tanıtım turu: dört boy, TR/EN, açık/koyu, %60 uzun sözde dil, rtl
node --experimental-websocket 3d/tests/bench/langcheck.mjs http://localhost:8095 /tmp/langcheck   # dil değişince okurun yeri kalıyor mu
node --experimental-websocket 3d/tests/bench/lessonrules.mjs http://localhost:8095   # kesit ve parsel sınırı kuralları, compu3d:check yoluyla
node --experimental-websocket 3d/tests/bench/memory.mjs http://localhost:8095   # bellek: araç, ders çerçevesi, altı çerçeveli sayfa
node --experimental-websocket 3d/tests/bench/glloss.mjs http://localhost:8095   # çizim bağlamı kaybolunca: yeniden çizim, yenileme, çerçeve
node --experimental-websocket 3d/tests/bench/formulas.mjs http://localhost:8095   # öznitelikler ve formüller: panel, ölçekleme, geri al, dosya, dil
node --experimental-websocket 3d/tests/bench/embedpanel.mjs http://localhost:8095   # çerçevenin yan paneli: Ad alanı ve fare tekerleği
node 3d/tests/build-lessons.mjs                        # iki ders deneme sayfasını yeniden yazar: dersler.html, mimari.html
```

## Lisanslar

Sayfası `public/licenses/index.html` (https://3d.compu.tr/licenses/), lisans metinleri yanında; araçta "?" menüsünden
ve başlangıç kartının son satırından açılır. 3d.compu.tr kendi başına yayımlandığı için sayfa ve bağladığı her metin
`3d/public/` içindedir. `tests/licenses.test.mjs` her bağlantının bir dosyaya gittiğine ve `vendor/` altındaki her
bileşenin sürümüyle sayfada olduğuna bakar: bir bileşen eklenir ya da güncellenirse sayfa da güncellenir.

- 3d.compu.tr'nin kendi kodu (örnek ev, simge ve önizleme resmi dahil): Apache-2.0.
- three.js 0.188.0 ve kullanılan eklentileri (OrbitControls, TransformControls, LineSegments2, LineSegmentsGeometry,
  LineMaterial, STLExporter, GLTFExporter; OBJ'yi `app/export.js` kendisi yazar): MIT. three-mesh-bvh 0.10.1: MIT.
- manifold-3d 4.0.0 (WebAssembly): Apache-2.0. Paketinin içinde Emscripten'in çalışma zamanı ve C/C++ kütüphaneleri
  (Emscripten MIT ya da UIUC, musl MIT, libc++ ve libc++abi Apache-2.0 LLVM istisnasıyla; derlenmiş hâlde bildirim
  istemez). quickhull.cpp ve linalg.h manifold'un kendi Apache-2.0 dosyalarıdır (kamu malı QuickHull ve linalg.h'ye
  dayanır). manifold 4.0.0'ın bağımlılıkları (`cmake/manifoldDeps.cmake`) arasında Clipper2 yoktur; 2B işlemleri kendisi
  yapar. `licenses/Emscripten-LICENSE.txt` Emscripten deposundaki `LICENSE`'ın, `licenses/musl-COPYRIGHT.txt` aynı
  depodaki `system/lib/libc/musl/COPYRIGHT`'ın değiştirilmemiş kopyasıdır. manifold güncellenince bağımlılıkları ve üst
  kaynakta bir NOTICE dosyası olup olmadığı yeniden kontrol edilir.
- Liberation Sans 2.1.5 (PDF'lere gömülür): SIL OFL 1.1; belgelere gömülmesine izin verir, PDF'ler bu lisansa tabi olmaz.
- Araçla yapılan projeler yazarlarınındır.

## Yayın

`3d/` klasöründen `npx --yes wrangler@4 deploy`. Özel alan adı (3d.compu.tr) DNS kaydını ve
sertifikasını kendisi kurar; compu.tr bölgesi aynı Cloudflare hesabında olduğu için panelde bir şey
yapmak gerekmez.
