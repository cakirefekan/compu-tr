# 3d.compu.tr: öznitelikler ve hafif formüller

Ayrıntılı kapsam, kurallar ve kaynaklar. README'deki "Öznitelikler ve hafif formüller" bölümü kısa özetidir.

## Ne yapar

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

## Kaynaklar

Kapsam bir benzerine bakılarak çizildi, arayüzü, adları ve işlev listesi alınmadı. SketchUp'ın dinamik bileşenleri
(help.sketchup.com, sayfalar "Last updated: Sep 29, 2026", 2026-12-28'de okundu):

| Ne | Kaynak | Kısa alıntı |
|---|---|---|
| kendi öznitelikleri | https://help.sketchup.com/en/sketchup/making-dynamic-component | "You can choose from predefined attributes or create custom attributes." |
| yalnız ücretli sürümde yapılır | https://help.sketchup.com/en/sketchup/dynamic-component-predefined-attributes | "This is a Pro only feature." |
| boyutları okunur | aynı sayfa | "contain the length of the component in the X (red)" |
| kopya sayısı | aynı sayfa | "The Copies attribute contains the number of copies of the component" |
| formül = ile yazılır, uzunluk inç | https://help.sketchup.com/en/sketchup/defining-attribute-values | "All lengths are in inches and angles in degrees." |
| ölçekleyince parçanın davranışı | https://help.sketchup.com/en/sketchup/constraining-attributes-dynamic-component | "when scaled with the Scale tool, will not change size" |
| tekrarlanan alt parçalar | https://help.sketchup.com/en/sketchup/creating-common-types-dynamic-components | "Repeating Sub-Components (1 Dimension)" |

Bizimki kendi tasarımımızdır: formül ayrı bir alana yazılır (başına `=` yok), adlar iki dilde okunur, uzunluklar birimiyle
yazılır (cm, m), öğenin kendi ölçüleri sürülür ve parçaları aracın kendi yapıcısı yeniden yapar; kopya (tekrar), gizleme,
tıklama betiği ve malzeme öznitelikleri yoktur.

