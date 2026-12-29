---
lesson: 15-capstone
kind: mirror-task
lang: tr
title: "Bitirme projesi: BimApp kotlardan pafta takımına küçük bir ev, IFC4, bir liste ve bir PDF olarak denetlenmiş"
objectives: [2.1.a, 1.5.a, 1.5.b, 2.4.c, 1.1.a, 1.1.b, 1.3.a, 1.3.d, 2.4.a, 1.2.a, 1.2.b, 1.7.a, 1.3.b, 1.4, 1.3.c, 1.1.c, 2.2.b, 2.2.g, 2.3.a, 3.1.a, 3.2.a, 3.2.c, 3.2.d, 3.3.a, 3.4.a, 3.4.b, 3.6.a, 3.6.b]
minutes: 180
tool: BimApp
export: [ifc, txt, pdf]
check: [auto, auto, auto]
checker: bim/public/app/check/checks-p2b.js (MIRROR_15; expect.json)
---

# Bitirme projesi: BimApp kotlardan pafta takımına küçük bir ev, IFC4, bir liste ve bir PDF olarak denetlenmiş

Tek bir ev, gerçek BimApp baştan sona bir kez: kotlar ve akslar, duvarlar, bir döşeme, kapılar ve bir pencere, bir
mahal, bir asma tavan, mobilya, duvarları bağlanmış bir beşik çatı (modelleme); bir kesit, bir kırpma ve bir ölçek
(gösterim); bir not, etiketler ve numaralar, bir ölçü, bir kapı listesi, antedi doldurulmuş iki pafta (belgeleme).
Sonunda üç dosya dışa verirsiniz; aracın denetleyicisi üçünü de okur.

Her adım, daha önceki bir dersin ayna görevinde yaptığınız bir adımdır; adım o dersi ve adımını söyler, onun Vendor
yardım sayfası o dersin dosyasında ve sources.md'sindedir (BimApp 2026 yardımı, 28 Aralık 2026'da açıldı). Burada yeni
bir davranış yoktur: bir adım açık değilse adını verdiği dersi açın. Bu ders Vendor bağımsızdır; BimApp,
Vendor ticari markasıdır. BimApp yoksa aynı evi bim.compu.tr'de 01, 02, 03, 09–14. derslerin öğreticileriyle
çalışın.

## Hedef

| | |
|---|---|
| Kotlar | ±0.00 ve +3.00 m |
| Akslar | 1 ve 2, aralarında 8 m; A ve B, aralarında 6 m |
| Duvar tipi | `L15-EXT`, bir temel duvar tipinin kopyası |
| Duvarlar | aks çizgileri üzerinde (eksenleri) dört `L15-EXT` duvar, ±0.00'dan +3.00'a |
| Döşeme | ±0.00'da, duvarlar seçilerek |
| Kapılar | güney duvarında `L15-D90` tipi (900 × 2100 mm), kuzey duvarında `L15-D80` (800 × 2100 mm), ikisi de tek kanatlı bir kapı tipinin kopyası; işaretleri etiketlerine yazılmış: `D-01` (L15-D90) ve `D-02` (L15-D80) |
| Pencere | doğu duvarında 1200 × 1200 mm |
| Mahal | `Living`, mahal etiketiyle |
| Asma tavan | kendiliğinden, mahalde, alt yüzü ±0.00'ın 260 cm üstünde |
| Mobilya | ±0.00'da bir masa, +3.00'da başka bir mobilya |
| Çatı | +3.00'da izdüşümden, saçak 50 cm, eğim 30°, eğimi 8 m'lik iki kenar verir (beşik çatı); iki kısa duvarın üstü ona bağlı |
| Görünümler | zemin planı 1 : 100'de, eve kırpılmış; evin içinden bir kesit; planda `L15 NOTE` yazısı ve güney duvarının hizalı bir ölçüsü |
| Liste | `L15 Doors`: *Mark*, *Family and Type*; her örnek ayrı satırda, *Mark*'a göre sıralı |
| Paftalar | `A101` "Ground floor" (plan ve kapı listesi) ve `A102` "Section" (kesit), A3 antet; Client Name `L15 Client`, Project Number `L15-001`; ikisinde de Drawn By baş harfleriniz |
| Dışa aktarılanlar | `L15-<adınız>.ifc` (IFC4), `L15-doors-<adınız>.txt`, `L15-sheets-<adınız>.pdf` (iki pafta tek dosyada) |

## Adımlar

### Modelleme

1. **Proje, kotlar (2.1.a).** Metrik bir şablon; ±0.00 ve +3.00 m'de iki kot. 1. ders, 1–2. adımlar.
2. **Akslar (1.5.a, 1.5.b).** ±0.00 planında 1 ve 2 (8 m arayla) ile A ve B (6 m arayla) aksları, balonlarında
   yeniden adlandırılmış. 1. ders, 3. adım.
3. **Duvar tipi (2.4.c).** *Edit Type*, *Duplicate*, `L15-EXT` (katmanlarını koruyun ya da değiştirin). 1. ders, 4. adım.
4. **Duvarlar (1.1.a, 1.1.b).** Aks çizgileri üzerinde dört `L15-EXT` duvar, konum çizgisi duvarın ekseni, ±0.00'dan
   +3.00'a. 1. ders, 5. adım (ya da dikdörtgen aracı, 2. ders, 1. adım).
5. **Döşeme (1.3.a, 1.3.d).** ±0.00'da *Pick Walls* ile. 1. ders, 6. adım.
6. **Kapılar ve pencere (2.4.a, 1.2.a, 1.2.b).** Gerekirse tek kanatlı bir kapı ailesi yükleyin, iki tip kopyalayın,
   genişliklerini verin, `L15-D90`'ı güney, `L15-D80`'i kuzey duvarına koyun; doğu duvarına 1200 × 1200 mm bir pencere
   tipi. 1. ders, 7–8. adımlar; 13. ders, 1. adım (iki kapı tipi).
7. **Mahal (1.7.a).** Duvarların içinde bir mahal, adı `Living`. 1. ders, 9. adım.
8. **Asma tavan (1.3.b).** ±0.00'ın tavan planında, mahalde kendiliğinden bir asma tavan, *Height Offset From Level*
   260 cm. 2. ders, 5. adım.
9. **Mobilya (1.4).** ±0.00'da bir masa, +3.00'da başka bir mobilya ailesi (mobilya kategorisinden). 2. ders, 6. adım.
10. **Çatı (1.3.c, 1.3.d).** *Roof by Footprint*, *Pick Walls*, saçak 500 mm; iki kısa sınır çizgisi eğim vermez; eğim
    30°. 3. ders, 2–3. adımlar.
11. **Bağlamak (1.1.c).** İki kısa duvarın üstü çatıya bağlanır. 3. ders, 4. adım.

### Gösterim

12. **Bir kesit (2.2.b).** Evin içinden. 9. ders, 3. adım.
13. **Kırpma ve ölçek (2.2.g, 2.3.a).** Zemin planında: *Crop View* açık, kırpma bölgesi evin çevresinde; *View Scale*
    1 : 100. 9. ders, 9. adım; 10. ders, 2. adım.

### Belgeleme

14. **Bir not, etiketler, numaralar (3.1.a, 3.2.a, 3.2.c, 3.2.d).** Zemin planında: `L15 NOTE` yazısı; iki kapıya
    *Tag by Category*; mahale bir mahal etiketi; kapı etiketlerine `D-01` ve `D-02` yazın. 11. ders, 3., 8. ve 9.
    adımlar.
15. **Bir ölçü (3.3.a).** Güney duvarı boyunca akstan aksa hizalı bir ölçü (8000 mm). 12. ders, 4. adım (yeni bir değer
    yazmadan).
16. **Kapı listesi (3.4.a, 3.4.b).** `L15 Doors`: *Mark* ve *Family and Type* alanları, *Mark*'a göre sıralı,
    *Itemize every instance* açık. 13. ders, 2., 3. ve 6. adımlar.
17. **Paftalar ve antet (3.6.a, 3.6.b).** A3 antetli iki pafta, `A101` "Ground floor" ve `A102` "Section"; Project
    Information'da Client Name `L15 Client`, Project Number `L15-001`; iki paftada Drawn By; zemin planı ve `L15
    Doors` A101'de, kesit A102'de; planın görünüm başlığını ayarlayın (Title on Sheet `L15 PLAN`). 14. ders, 1–3. ve 5.
    adımlar.

### Dışa aktarma ve denetim

18. **IFC4.** *File › Export › IFC*, bir IFC4 ayarı (1. ders, 13. adım): `L15-<adınız>.ifc`.
19. **Liste metin olarak.** `L15 Doors` açıkken: File › Export › Reports › *Schedule*, bir başlık satırı, sekme, çift
    tırnak (13. ders, 8. adım): `L15-doors-<adınız>.txt`.
20. **Paftalar tek PDF olarak.** File › Export › *PDF*, *Selected views/sheets* A101 ve A102, A3 yatay, tek dosyada
    birleşik (14. ders, 9. adım): `L15-sheets-<adınız>.pdf`.
21. **Denetim.** Aracın denetim sayfası (bim.compu.tr'de `app/check/?lesson=15`): üç dosyayı sırayla bırakın; ya da
    depoda `node bim/lessons/15-capstone/check.mjs <dosya> tr`. Dosyalar bilgisayarınızdan çıkmaz. Uyarılar (!) görevi
    geçmenize engel değildir. Sonra PDF açıkken öz denetim listesini gezin.

## PDF için öz denetim listesi

| # | Hedefler | PDF'te |
|---|---|---|
| 1 | 1.5.a, 1.5.b | planda 1, 2, A ve B aksları balonlarında bu adlarla görünür |
| 2 | 1.2.a, 3.2.a, 3.2.d | kapı etiketleri `D-01` (güney) ve `D-02` (kuzey) der |
| 3 | 1.7.a, 3.2.c | mahalin bir mahal etiketi vardır |
| 4 | 3.1.a, 3.3.a | `L15 NOTE` ve güney duvarı boyunca 8000 mm'lik bir ölçü |
| 5 | 2.2.g, 2.3.a | plan eve kırpılmıştır ve başlığı 1 : 100 der |
| 6 | 2.2.b, 1.3.c | A102 kesiti, içinde kesilen çatıyla gösterir |
| 7 | 3.4.a | A101'de iki satırlı (D-01 ve D-02) kapı listesi vardır |
| 8 | 3.6.a | planın başlığı `L15 PLAN` der |
| 9 | 3.6.b | iki antet de `L15 Client` ve `L15-001` (antetin gösterdiği yerde) ve Drawn By olarak baş harflerinizi gösterir |

## Denetleyicinin baktıkları

| Dosya | Denetim | Geçmek için | Geçmiyorsa büyük olasılıkla |
|---|---|---|---|
| IFC | şema, katlar | IFC4; 0 ve 3 m'de katlar | başka bir IFC sürümü; bir kot kat olarak dışa aktarılmamış |
| IFC | döşemeler | en az bir döşeme (çatı döşemeleri sayılmaz) | döşeme eksik |
| IFC | asma tavan | bir IfcCovering, alt yüzü katının 260 cm üstünde (türü ve yüksekliği: uyarı) | asma tavan yok; başka bir yükseklik |
| IFC | mobilya | en az iki IfcFurniture, her katta bir | başka kategoriden bir aile; ikisi bir katta |
| IFC | çatı | bir IfcRoof; GABLE_ROOF ve 30° (uyarı) | iki çatıdan yapılmış bir çatı; dört kenar da eğim veriyor |
| IFC | bağlı duvarlar | 300 cm'lik iki duvar, çatıya yükselen iki duvar (400–560 cm) | kısa duvarlar bağlanmamış; uzun duvarlar da bağlanmış |
| TXT | satırlar, değerler, sıra | `D-01` `L15-D90`, `D-02` `L15-D80`, bu sırada | işaretler yazılmamış; tipler karışmış; Mark'a göre sıralı değil |
| PDF | sayfalar, boyut | 2 sayfa (hata); her biri 420 × 297 mm (uyarı) | paftalar birleştirilmemiş; başka bir kağıt |
