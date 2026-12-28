---
lesson: 09-views
kind: mirror-task
lang: tr
title: "Ayna görevi: aynı görünümler BimApp, sonra tek PDF ve bir öz denetim"
objectives: [2.2.a, 2.2.b, 2.2.c, 2.2.d, 2.2.e, 2.2.f, 2.2.g, 2.2.h]
minutes: 60
tool: BimApp
export: pdf
check: self
---

# Ayna görevi: aynı görünümler BimApp, sonra tek PDF ve bir öz denetim

Öğreticinin görünümlerini (1-ogretici.md) gerçek BimApp, ders 01'in ayna görevi modelinden yapın ve tek bir PDF
olarak dışa aktarın. Görünüm IFC dosyasında yoktur (ifc-map.md §8) ve BimApp PDF'inin yazıyı yazı olarak tutup
tutmadığı bir sayfada doğrulanmadı (behaviour-map.md §24); bu yüzden aracın denetleyicisi bu çıktıyı okuyamaz: sondaki
listeyle kendiniz denetlersiniz.

Her adım ne yapılacağını ve BimApp nasıl davrandığını Vendor yardım sayfasıyla söyler (BimApp 2026 yardımı, 28
Aralık 2026'da açıldı; sources.md). Bu ders Vendor bağımsızdır; BimApp, Vendor ticari markasıdır. BimApp
erişiminiz yoksa bu görevi atlayın: sorular (questions.json) yazılımsız cevaplanır.

## Adımlar

1. **Başlangıç.** Ders 01 ayna görevi modelinizi açın (8 × 6 m aks üzerinde duvarlar, bir kapı, bir pencere, etiketiyle
   bir mahal; mahal etiketsiz yerleştirildiyse adım 9 ve 10 için zemin planındaki herhangi bir açıklama olur). Project
   Browser'da planları, şablonun yaptığı görünüşleri ve 3B görünümü bulun.

2. **Planlar (2.2.a).** View sekmesi › Create › *Plan Views* › *Floor Plan*; *New Plan* iletişim kutusunda zemin
   katını seçin ve *Do not duplicate existing views*'ı kaldırın, OK: katın ikinci bir planı. Şablonda yoksa zemin kat
   için *Reflected Ceiling Plan*. "A reflected ceiling plan's view direction is up from the cut plane."
   Create a Plan View: https://example.invalid/removed-link
   About the View Range: https://example.invalid/removed-link

3. **Bir kesit (2.2.b).** Zemin planında View sekmesi › Create › *Section*; evin orta çizgisinde altına, sonra üstüne
   tıklayın. Kesit seçiliyken kırpma denetimlerini sürükleyin: "The depth of the section view changes accordingly."
   Project Browser'ın *Sections* grubundan açın. Adını `L09 Section` yapın.
   Create a Section View: https://example.invalid/removed-link
   About Section Views: https://example.invalid/removed-link

4. **Bir görünüş (2.2.b).** Zemin planında View sekmesi › Create › *Elevation*; kapılı duvarın dışında "Place the
   cursor near a wall, and click to place the elevation symbol." (imleci gezdirirken Tab ok başını çevirir). Yeni
   görünümün adını `L09 Elevation` yapın.
   Create an Elevation View: https://example.invalid/removed-link
   About Elevation Views: https://example.invalid/removed-link

5. **Bir ayrıntı çerçevesi (2.2.c).** `L09 Section`'da View sekmesi › Create › *Callout*; Type Selector'da "Detail
   View: Detail"; bir duvarın üst ucunun çevresine bir kutu sürükleyin. Yeni görünüm *Detail Views* altında listelenir;
   adını `L09 Detail` yapın.
   About Callout Views: https://example.invalid/removed-link
   About Callout Types: https://example.invalid/removed-link
   Create a Detail View: https://example.invalid/removed-link

6. **Bir çizim görünümü ve bir başvuru (2.2.d, 2.2.c).** View sekmesi › Create › *Drafting View*; "enter a value for
   Name, and select a value for Scale.": `L09 Drafting`, 1:10. İçine üç ayrıntı çizgisi çizin (Annotate sekmesi ›
   Detail Line). Sonra zemin planında yeniden *Callout*'u başlatın, Reference panelinde *Reference Other View*'ı seçin,
   `L09 Drafting`'i seçin ve bir kutu sürükleyin. Yeni görünüm yapılmaz.
   Drafting Views: https://example.invalid/removed-link
   Create a Drafting View: https://example.invalid/removed-link
   About Referencing a Callout View: https://example.invalid/removed-link

7. **Bir kesit kutusu (2.2.e).** Varsayılan 3B görünümü açın. "On the Properties palette, under Extents, select the
   Section Box option." Kutuyu seçin ve üst denetimini zemin katın yaklaşık 1,5 m üstüne indirin.
   Change the Extents of a 3D View: https://example.invalid/removed-link

8. **Bir kamera (2.2.f).** Zemin planında View sekmesi › Create › 3D View açılır listesi › *Camera*. Bir köşenin
   dışında "Click in the drawing area to place the camera.", sonra evin içinde hedefe tıklayın. BimApp ona 3D View1
   der; adını `L09 Camera` yapın.
   Create a Perspective 3D View: https://example.invalid/removed-link
   Create an Orthographic 3D View: https://example.invalid/removed-link

9. **Kırpma (2.2.g).** Adım 2'deki ikinci zemin planını açın. Özelliklerinde *Crop View* ve *Crop Region Visible*'ı
   işaretleyin; kırpmayı evin yalnız yarısı görünecek biçimde sürükleyin. *Annotation Crop*'u işaretleyip mahal
   etiketine bakın: açıklama kırpması ona değerse bütünüyle kaybolur.
   About the Crop Region: https://example.invalid/removed-link
   View Properties: https://example.invalid/removed-link

10. **Kopyalar (2.2.h).** Project Browser'da ilk zemin planına sağ tıklayın, *Duplicate View* › *Duplicate*: kopyada
    etiket yok ("without the annotation and detailing items."). Yeniden › *Duplicate with Detailing*: etiket
    kopyalanır. Yeniden › *Duplicate as Dependent*: ana görünümün ölçeğini değiştirip bağlının izlediğini görün.
    Üçünün adını `L09 Plain`, `L09 Detailing`, `L09 Dependent` yapın.
    Duplicate Views: https://example.invalid/removed-link
    Dependent Views: https://example.invalid/removed-link

11. **Tek PDF dışa aktarın.** File sekmesi › Export › PDF; *Selected views/sheets*; zemin planını, tavan planını,
    `L09 Section`, `L09 Elevation`, `L09 Detail`, `L09 Drafting`, kırpılmış planı, kesit kutulu 3B görünümü,
    `L09 Camera`, `L09 Plain`, `L09 Detailing` ve `L09 Dependent`'i seçin; File Name altında "Combine selected views
    and sheets into a single PDF file"'ı seçin; adı `L09-<adınız>.pdf`.
    Export a PDF File: https://example.invalid/removed-link

## Öz denetim (PDF'i açın ve her satırı işaretleyin)

- [ ] Her görünüm için bir sayfa var: on iki sayfa.
- [ ] Kat planında duvarlar kesik (kalın) ve kapının açılışı görünüyor; tavan planında kapı yalnız bir boşluk.
- [ ] `L09 Section` çizginin kestiği iki duvarı kesik, döşemeleri ve kat çizgilerini adlarıyla gösteriyor.
- [ ] `L09 Elevation` kapılı duvarı karşıdan, hiçbir şey kesilmeden gösteriyor.
- [ ] `L09 Detail` kesitten büyük ölçekte ve duvarın katmanlarını gösteriyor.
- [ ] `L09 Drafting` yalnız üç çizginizi gösteriyor: duvar yok.
- [ ] Başvuru çerçeveli zemin planı kutusunu gösteriyor; onun için yeni görünüm yapılmadı (Project Browser'da adım
      6'dan kalma yeni bir ayrıntı görünümü yok).
- [ ] 3B sayfası kesit kutusuyla yaklaşık 1,5 m'de açılmış.
- [ ] `L09 Camera` köşenin dışından bir perspektif.
- [ ] Kırpılmış plan evin yalnız yarısını gösteriyor ve hiçbir etiket ortadan bölünmemiş.
- [ ] `L09 Plain`'de mahal etiketi yok; `L09 Detailing`'de var.
- [ ] `L09 Dependent`, adım 10'da ana görünümüne verdiğiniz ölçekte.

İşaretlenmeyen bir satır varsa, adı geçen adım yeniden bakılacak yerdir.
