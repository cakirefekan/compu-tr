---
lesson: 12-dimensions-details
kind: mirror-task
lang: tr
title: "Ayna görevi: BimApp ölçülerin tuttuğu duvarlar, her türden ölçü ve bir duvar ayrıntısı; sonra IFC4 ve bir PDF"
objectives: [3.3.a, 3.3.b, 3.3.c, 3.3.d, 3.5]
minutes: 60
tool: BimApp
export: [ifc, pdf]
check: [auto, self]
checker: bim/public/app/check/checks-p2a-b.js (MIRROR_12; expect.json)
---

# Ayna görevi: BimApp ölçülerin tuttuğu duvarlar, her türden ölçü ve bir duvar ayrıntısı; sonra IFC4 ve bir PDF

Öğreticinin (1-ogretici.md) altı duvarını gerçek BimApp kurun ve onları ölçüler yerleştirsin: kilitli bir aralık,
yazılan bir aralık, eşit açıklıklar. Sonra öteki ölçü türlerini koyun, bir ölçü tipi yapın, uzatma çizgileri
düzenleyin ve bir duvar ayrıntısı çizin. IFC4 (aracın denetleyicisi duvarların yerlerini okur) ve planla ayrıntının
bir PDF'ini (aşağıdaki listeyle siz denetlersiniz) dışa aktarın.

Her adım ne yapılacağını ve BimApp nasıl davrandığını Vendor yardım sayfasıyla söyler (BimApp 2026 yardımı, 28
Aralık 2026'da açıldı; sources.md). Bu ders Vendor bağımsızdır; BimApp, Vendor ticari markasıdır. BimApp
yoksa bu görevi atlayın; sorular yazılımsız cevaplanır.

## Hedef

| | |
|---|---|
| Duvar tipi | `L12-WALL` (bir temel duvar tipinin kopyası) |
| Duvarlar | bu tipte altı paralel duvar, 6 m uzunlukta; ilk duvarın ekseninden (nerede durursa dursun) ölçülerek: 3,5 m'lik dört eşit açıklık (toplam 14 m), sonra altıncıya 1 m; denetleyici yalnız bu göreli uzaklıkları okur |
| Oraya nasıl geldikleri | 0, 3, 6, 9, 12, 13 m'de çizildiler; 5–6 arası 1 m kilitli; 1–5 arası 14 m yazıldı (5. duvar seçiliyken) ve kilitlendi; 1–5 EQ ile eşitlendi |
| Ölçüler | yukarıdaki üçü; bir yatay-dikey ölçü; çizim görünümünde bir açı, bir yarıçap ve bir çap ölçüsü; `L12-DIM` tipinde biri; uzatma çizgilerini düzenlediğiniz biri |
| Çizim görünümü | `L12 Wall detail`, 1:10: çizgiler, taralı bir alan, bir örtü, bir ayrıntı bileşeni, yalıtım |
| Dışa aktarılanlar | `L12-<adınız>.ifc` (IFC4); `L12-<adınız>.pdf` (plan ve çizim görünümü) |

## Adımlar

1. **Proje ve duvar tipi.** Metrik bir şablon. Bir temel duvar tipini seçin, *Edit Type*, *Duplicate*, `L12-WALL`.
   Create a New Family Type in a Project: https://example.invalid/removed-link

2. **Altı duvar.** Level 1 planında `L12-WALL` tipinde altı ayrı duvarı eksenlerinde, y = 0'dan y = 6 m'ye, x = 0, 3,
   6, 9, 12 ve 13 m'de çizin. Soldan 1'den 6'ya numaralayın.

3. **1 m'yi kilitleyin (3.3.b).** Annotate sekmesi › Dimension › *Aligned*, başvurular *Wall centerlines*: 5. duvara,
   6. duvara, sonra çizginin yerine tıklayın. Ölçüyü seçip kilit denetimine tıklayın: the value is fixed,
   "preventing any change to the distance between its referenced components".
   Add an Aligned Dimension: https://example.invalid/removed-link
   About Locking Permanent Dimensions: https://example.invalid/removed-link

4. **14 m yazın (3.3.a).** 1. duvardan 5. duvara *Aligned*. Sonra "Select an element that the dimension references":
   **5. duvarı** seçin, ölçünün değerine tıklayın, projenizin uzunluk biriminde 14 m yazın (milimetreyse 14000), Enter.
   "The element moves to satisfy the new dimension requirement": 5. duvar 2 m kayar. 6. duvara bakın: bu aralık kilitli
   olduğundan hâlâ 5. duvardan 1 m uzakta olmalıdır (dersin akıl yürütmesi; denetleyici bunu sınar). 14 m ölçüsünü de
   kilitleyin.
   Change a Dimension Value: https://example.invalid/removed-link

5. **Eşit açıklıklar (3.3.b).** 1, 2, 3, 4 ve 5. duvarlara sırayla *Aligned*, sonra çizginin yeri: dört parçalı tek bir
   dizi. Seçin ve "Click the EQ symbol so that it no longer has a slash through it." Duvarlar eşitlenir: her biri 3,5 m.
   Apply an Equality Constraint: https://example.invalid/removed-link
   About Equality Constraints: https://example.invalid/removed-link

6. **Şimdi IFC4 dışa aktarın.** File sekmesi › Export › *IFC*, `L12-<adınız>.ifc`, yerleşik bir IFC4 ayarı. Duvarlar
   son yerlerindedir; görevin geri kalanı yalnız açıklamaları değiştirir.
   Export a Model to IFC: https://example.invalid/removed-link

7. **Bir yatay-dikey ölçü (3.3.a).** *Linear*: 1. duvarın üst ucuna, sonra 6. duvarın alt ucuna tıklayın; "press
   Spacebar to align the dimension to the vertical or horizontal axis"; yerleştirin. 15 m (yatay) ya da 6 m (düşey)
   okunur.
   Add a Linear Dimension: https://example.invalid/removed-link

8. **Bir ölçü tipi (3.3.c).** Yatay-dikey ölçüyü seçin, *Edit Type* (Type Properties), *Duplicate*, `L12-DIM`. *Tick
   Mark* ve *Text Size*'ı değiştirin. *OK*. Öteki ölçülerden birine *Type Selector* ile `L12-DIM` verin.
   Dimension Type Properties: https://example.invalid/removed-link
   Properties Palette: https://example.invalid/removed-link

9. **Uzatma çizgileri (3.3.d).** 2. duvardan 3. duvara, duvarların altına *Aligned* (kilitlemeyin). Seçin: Modify |
   Dimensions sekmesi › *Edit Witness Lines*, "Click the element for which you want to add a new witness line" (4.
   duvar), sonra çizim alanına tıklayın, Esc. 3. duvardaki uzatma çizgisinin ortasındaki denetime sağ tıklayın ›
   *Delete Witness Line*. 4. duvardakine sağ tıklayın › *Move Witness Line*, 5. duvara sürükleyin. 2. duvardaki denetime
   sol tıklayın: "toggles the reference point among the centerline, the interior face" ve dış yüz arasında.
   Add a Witness Line to a Dimension: https://example.invalid/removed-link
   Delete a Witness Line: https://example.invalid/removed-link
   Move the Witness Line for Permanent Dimensions: https://example.invalid/removed-link

10. **Bir çizim görünümü (3.5).** View sekmesi › Create › *Drafting View*, ad `L12 Wall detail`, ölçek 1:10.
    Create a Drafting View: https://example.invalid/removed-link

11. **Ayrıntı (3.5).** İçinde, Annotate sekmesinin Detail paneliyle:
    - *Detail Line*: 230 mm arayla, 1 m uzunlukta iki paralel çizgi (duvarın yüzleri).
      Draw Detail Lines: https://example.invalid/removed-link
    - *Region* › *Filled Region*: aralarında bir dikdörtgen; *Edit Type*, "for the Fill Pattern property" bir tarama
      seçin; *Finish Edit Mode*. Seçip *Area*'sını okuyun.
      Create a Filled Region: https://example.invalid/removed-link
      Work with Filled Regions: https://example.invalid/removed-link
    - *Insulation*: duvarın yanında bir çizgi, *Insulation Width* 100 mm; *Insulation Bulge to Width Ratio (1/x)*'i
      değiştirin.
      Work with Insulation: https://example.invalid/removed-link
    - *Component* › *Detail Component*: *Type Selector*'dan herhangi biri (liste boşsa önce bir ayrıntı bileşeni ailesi
      yükleyin: "load the desired detail component families into the project").
      Insert a Detail Component: https://example.invalid/removed-link
      About Detail Components: https://example.invalid/removed-link
    - *Region* › *Masking Region*: yalıtımın bir parçasının üstünde küçük, kapalı bir dikdörtgen, *Finish Edit Mode*.
      Add a Masking Region to a Project View: https://example.invalid/removed-link

12. **Açı, yarıçap, çap (3.3.a).** Yine çizim görünümünde: bir noktadan birbirine 30° iki çizgi; *Angular*: birine,
    sonra ötekine tıklayın ("a component not parallel to the first"), sürükleyin, tıklayın. Bir çizgi dairesi (yarıçap
    100 mm): *Radial* ("Place the cursor on the arc and click"), sonra *Diameter*. Bu ikisinin bir çizgi dairesini alıp
    almadığı bir sayfada doğrulanmadı (sources.md D): ne olduğunu öz denetiminize not edin.
    Add an Angular Dimension: https://example.invalid/removed-link
    Add a Radial Dimension: https://example.invalid/removed-link
    Add a Diameter Dimension: https://example.invalid/removed-link

13. **PDF.** File sekmesi › Export › *PDF Export*, *Selected views/sheets*: Level 1 planı ve `L12 Wall detail`, tek
    dosyada birleşik, `L12-<adınız>.pdf`.
    Export a PDF File: https://example.invalid/removed-link

14. **IFC'yi denetleyin.** Aracın denetim sayfası (bim.compu.tr'de `app/check/?lesson=12`) ya da depoda
    `node bim/lessons/12-dimensions-details/check.mjs L12-adiniz.ifc tr`. Dosya bilgisayarınızdan çıkmaz. Sonra PDF'i
    aşağıdaki listeyle denetleyin.

## PDF için öz denetim listesi

| # | Hedef | PDF'te |
|---|---|---|
| 1 | 3.3.a | 1–5 duvarları üstünde hizalı bir dizi; 15 m (ya da 6 m) bir yatay-dikey ölçü; 30° bir açı; bir yarıçap ve bir çap (ya da BimApp reddettiğine dair bir not) |
| 2 | 3.3.b | 1–5 dizisi EQ gösteriyor (dört değeri değil); 1 m ve 14 m ölçüleri orada |
| 3 | 3.3.c | `L12-DIM` ölçülerinin ötekilerden başka bir ok ucu ve daha büyük rakamları var |
| 4 | 3.3.d | 2. duvarın ölçüsü 5. duvarda bitiyor ve 3. duvarda uzatma çizgisi yok; 2. duvar ucu eksende değil bir yüzde |
| 5 | 3.5 | çizim görünümünde iki çizgi, aralarındaki tarama, yalıtımın ilmekleri, bir ayrıntı bileşeni ve örtünün yalıtımı gizlediği boş bir yama var |

## Denetleyicinin baktıkları (IFC dosyası)

| Denetim | Geçmek için | Geçmiyorsa büyük olasılıkla |
|---|---|---|
| Şema | IFC4 | başka bir IFC sürümü |
| Duvarlar | adında `L12-WALL` geçen bir tipte 6 duvar | tip çoğaltılmamış ya da adlandırılmamış; bir duvar iki kez çizilmiş |
| Paralel | altısı da bir yönde | bir duvar açılı çizilmiş |
| Açıklık | 1. duvardan 5. duvara, eksenden eksene: 1400 cm (± 1) | değer 1. duvar seçiliyken yazılmış ya da yazılmamış |
| Eşit | 1–5 duvarlarının dört aralığı eşit (± 1 cm) | EQ'ya tıklanmamış |
| Kilitli | 6. duvar 5. duvardan 100 cm uzakta (± 1) | 1 m ölçüsü 5. duvar kaymadan önce kilitlenmemiş |
| Eksen (uyarı) | her duvarın ekseni dosyada | dışa aktarma eksen yazmamış: yerler gövdelerden bulundu |

Ölçüler, ölçü tipi ve çizim görünümü IFC dosyasında yoktur; PDF onları gösterir.
