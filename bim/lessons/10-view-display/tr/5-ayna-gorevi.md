---
lesson: 10-view-display
kind: mirror-task
lang: tr
title: "Ayna görevi: aynı görünüm gösterimi BimApp, sonra tek PDF ve bir öz denetim"
objectives: [2.3.a, 2.3.b, 2.3.c]
minutes: 45
tool: BimApp
export: pdf
check: self
---

# Ayna görevi: aynı görünüm gösterimi BimApp, sonra tek PDF ve bir öz denetim

Ders 01 ayna görevi modelinizden, gerçek BimApp beş planın gösterimini ayarlayın ve onları tek bir PDF olarak dışa
aktarın. Görünüm ayarları IFC dosyasında yoktur (ifc-map.md §8); bu yüzden PDF'i sondaki listeyle kendiniz
denetlersiniz (behaviour-map.md §24).

Her adım ne yapılacağını ve BimApp nasıl davrandığını Vendor yardım sayfasıyla söyler (BimApp 2026 yardımı, 28
Aralık 2026'da açıldı; sources.md). Bu ders Vendor bağımsızdır; BimApp, Vendor ticari markasıdır. BimApp
erişiminiz yoksa bu görevi atlayın: sorular (questions.json) yazılımsız cevaplanır.

## Adımlar

1. **Beş plan.** Zemin planından dört kopya yapın (*Duplicate View* › *Duplicate*, ders 09) ve beşinin adını
   `L10 Scale`, `L10 Hidden`, `L10 Template`, `L10 Underlay` ve `L10 Range` yapın. `L10 Underlay` için bunun yerine üst
   katın planını kullanın.

2. **Ölçek ve ayrıntı (2.3.a).** `L10 Scale`'de, hiçbir şey seçili değilken *View Scale*'i 1:50, *Detail Level*'ı Fine
   yapın (Properties paleti ya da View Control Bar). *Visual Style*'ı Hidden Line yapın.
   View Properties: https://example.invalid/removed-link
   Assign a View Scale: https://example.invalid/removed-link
   Specify the Detail Level for a View: https://example.invalid/removed-link
   Visual Styles: https://example.invalid/removed-link

3. **Bir kategoriyi gizleyin, bir elemanı yarım tona alın (2.3.a).** `L10 Hidden`'da Visibility/Graphics'i (VG) açın,
   model kategorileri sekmesinde Doors'u kaldırın. Pencereye sağ tıklayın › *Override Graphics in View* › *By Element*
   › Halftone.
   Override Graphic Display of Element Categories: https://example.invalid/removed-link
   Override Visibility and Graphic Display of Individual Elements: https://example.invalid/removed-link
   Hide Elements: https://example.invalid/removed-link

4. **Geçici gizle/ayır ve gizlileri göster (2.3.a; PDF'te yok).** `L10 Hidden`'da bir duvar seçin, View Control Bar ›
   Temporary Hide/Isolate › *Isolate Category*; çerçeveye bakın; *Reset Temporary Hide/Isolate*. Sonra *Reveal Hidden
   Elements*: gizli kapılar renkli, geri kalanı yarım tonda görünür; kapatın. "Temporary Hide/Isolate also does not
   affect printing."
   Temporarily Hide or Isolate Elements or Element Categories: https://example.invalid/removed-link
   Reveal and Unhide Hidden Elements: https://example.invalid/removed-link

5. **Atanmış bir şablon (2.3.a).** `L10 Scale`'den: *Create Template from Current View*, ad `L10 Plan 1:50`; şablonun
   özelliklerinde View Range için *Include*'u kaldırın. Project Browser'da `L10 Template`'i seçin ve Properties
   paletinde *View Template* için Value sütunundaki düğmeye tıklayıp `L10 Plan 1:50`'yi seçin. Ölçeği ve ayrıntı düzeyi
   artık "display in gray". Şablonun ölçeğini 1:100 yapıp `L10 Template`'in izlediğini görün; yeniden 1:50 yapın.
   `L10 Template`'de *Temporary View Properties* › *Enable Temporary View Properties*'i deneyin, ölçeği değiştirin, sonra
   *Restore View Properties*.
   About View Templates: https://example.invalid/removed-link
   Assign a View Template: https://example.invalid/removed-link
   Create a View Template: https://example.invalid/removed-link
   Select a Temporary View Template: https://example.invalid/removed-link

6. **Bir altlık (2.3.b).** `L10 Underlay`'de (üst plan), Properties paleti › *Range: Base Level*: zemin katı;
   *Underlay Orientation*: Look Down. "The underlay displays in halftone in the plan view."
   Create an Underlay: https://example.invalid/removed-link

7. **Görünüm aralığı (2.3.c).** `L10 Range`'de Properties paletinde *View Range*: Cut Plane kaçıklığını pencerenin
   denizliğinin altına, 800 mm'ye getirin (ders 01'in öğreticisinde 90 cm): pencere artık kesilmez. Odanın içinden 1,5
   m'lik bir bahçe duvarı çizin: "Walls shorter than 6 feet (or 2 meters) are not cut, even if they intersect the cut
   plane."
   About the View Range: https://example.invalid/removed-link

8. **Tek PDF dışa aktarın.** File sekmesi › Export › PDF; *Selected views/sheets*: beş `L10` görünümü; "Combine
   selected views and sheets into a single PDF file"; ad `L10-<adınız>.pdf`.
   Export a PDF File: https://example.invalid/removed-link

## Öz denetim (PDF'i açın ve her satırı işaretleyin)

- [ ] Beş sayfa, her `L10` görünümü için bir.
- [ ] `L10 Scale` 1:50'de çizili (kâğıtta `L10 Hidden`'ın iki katı) ve duvarları katmanlarını gösteriyor.
- [ ] `L10 Hidden`'da kapı yok; penceresi soluk; duvarlar olağan çizili.
- [ ] `L10 Template` şablonun ölçeğinde (1:50) ve ayrıntı düzeyinde.
- [ ] `L10 Underlay` üst katın altında zemin katın duvarlarını soluk gösteriyor.
- [ ] `L10 Range`: pencereli duvar bütün çizili (pencere kesilmemiş) ve 1,5 m'lik bahçe duvarı kesik duvar olarak değil,
      izdüşüm çizgileriyle çizili.
- [ ] Hiçbir sayfada geçici gizle/ayır çerçevesi ya da gizlileri göster renklendirmesi yok.

İşaretlenmeyen bir satır varsa, adı geçen adım yeniden bakılacak yerdir.
