---
lesson: 13-schedules
kind: mirror-task
lang: tr
title: "Ayna görevi: BimApp bir kapı listesi ve bir pencere listesi, metin olarak dışa aktarılmış"
objectives: [3.4.a, 3.4.b, 3.4.c]
minutes: 45
tool: BimApp
export: [txt]
check: [auto]
checker: bim/public/app/check/checks-p2a-b.js (MIRROR_13; expect.json)
---

# Ayna görevi: BimApp bir kapı listesi ve bir pencere listesi, metin olarak dışa aktarılmış

Öğreticinin (1-ogretici.md) evini gerçek BimApp kurun, iki listesini yapın, pencereleri pencere listesinde
numaralayın ve iki listeyi sınırlandırılmış metin olarak dışa aktarın. Aracın denetleyicisi iki dosyayı okur.

Her adım ne yapılacağını ve BimApp nasıl davrandığını Vendor yardım sayfasıyla söyler (BimApp 2026 yardımı, 28
Aralık 2026'da açıldı; sources.md). Bu ders Vendor bağımsızdır; BimApp, Vendor ticari markasıdır. BimApp
yoksa bu görevi atlayın; sorular yazılımsız cevaplanır.

## Hedef

| | |
|---|---|
| Katlar | iki: zemin kat ve bir üst kat |
| Kapı tipleri | `L13-D80` (Width 800 mm) ve `L13-D90` (Width 900 mm), bir tek kanatlı kapı tipinin kopyaları |
| Pencere tipleri | `L13-W120` ve `L13-W60`, bir sabit pencere tipinin kopyaları |
| Zemin kat | 2 kapı `L13-D80`, 3 kapı `L13-D90`, 2 pencere `L13-W120`, 2 pencere `L13-W60` |
| Üst kat | 1 kapı `L13-D80`, 1 kapı `L13-D90` (süzgeç onları dışarıda bırakmalı) |
| Kapı listesi `L13 Doors` | Family and Type, Width, Count (ve Level); yalnız zemin kat; Family and Type'a göre sıralı; ayrı satırsız: iki satır |
| Pencere listesi `L13 Windows` | Mark, Family and Type; her örnek ayrı satırda; Mark'a göre sıralı; işaretler listeye yazılır: `W-01`, `W-02` (W120'ler), `W-03`, `W-04` (W60'lar) |
| Dışa aktarılanlar | `L13-doors-<adınız>.txt`, `L13-windows-<adınız>.txt` |

## Adımlar

1. **Model.** İki katlı metrik bir şablon. İki katta da 10 × 6 m'lik bir kutunun çevresinde duvarlar. Bir tek kanatlı
   kapı tipini iki kez çoğaltın (`L13-D80`, `L13-D90`) ve *Width*'lerini (bir tip özelliği: "The width of the door")
   800 ve 900 mm yapın. Bir sabit pencere tipini iki kez çoğaltın (`L13-W120`, `L13-W60`). Hedefteki kapıları ve
   pencereleri yerleştirin.
   Create a New Family Type in a Project: https://example.invalid/removed-link
   Door Type Properties: https://example.invalid/removed-link

2. **Kapı listesi (3.4.a).** View sekmesi › Create › Schedules › *Schedule/Quantities*; "Select a component from the
   category list": kapılar; *Schedule building components*; ad `L13 Doors`; *OK*.
   Create a Schedule or Quantity: https://example.invalid/removed-link

3. **Alanlar (3.4.b).** *Fields* sekmesinde *Family and Type*, *Width*, *Count* ve *Level*'ı bu sırayla *Scheduled
   Fields*'a ekleyin (liste "shows the order in which they appear in the schedule").
   Select Fields for a Schedule: https://example.invalid/removed-link

4. **Süzgeç (3.4.b).** *Filter* sekmesinde: *Level*, zemin kata eşit. İki kapı düşer. (Süzgeçler "are case sensitive";
   "up to 8 filters, and all filters must be satisfied" olabilir.)
   Filter Data in a Schedule: https://example.invalid/removed-link

5. **Sıralı ve ayrı satırsız (3.4.b).** *Sorting/Grouping* sekmesinde: *Sort by* *Family and Type*, *Ascending*;
   *Itemize every instance*'ı kaldırın: "multiple instances collapse to the same row based on the sorting parameter".
   İki satır, adetler 2 ve 3. Dışa aktarma için *Header*, *Footer* ve *Grand totals* kapalı kalsın.
   Sort and Group Fields in a Schedule: https://example.invalid/removed-link

6. **Pencere listesi (3.4.a, 3.4.b).** İkinci bir liste, pencereler, `L13 Windows`: alanlar *Mark* ve *Family and Type*;
   *Mark*'a göre sıralı; *Itemize every instance* açık. Dört satır.

7. **İşaretleri yazın (3.4.c).** "To edit a cell, click in it": iki `L13-W120` satırının işaretine `W-01` ve `W-02`,
   `L13-W60` satırlarına `W-03` ve `W-04` yazın. Planda bir pencere seçip Properties paletinde *Mark*'ına bakın
   (hücrenin pencereye yazdığı, denetlediğiniz şeydir; sources.md D).
   Modify a Schedule: https://example.invalid/removed-link
   Window Instance Properties: https://example.invalid/removed-link

8. **İkisini de dışa aktarın (3.4).** Her listeyi açın: File sekmesi › Export › Reports › *Schedule*, hedefteki ad;
   *Export column headers*: *One row*; grup başlıkları, altlıklar ve boş satırlar kapalı; *Field delimiter*: tab; *Text
   qualifier*: çift tırnak. *OK*.
   Export a Schedule: https://example.invalid/removed-link

9. **Denetleyin.** Aracın denetim sayfası (bim.compu.tr'de `app/check/?lesson=13`): dosyaları sırayla bırakın; ya da
   depoda `node bim/lessons/13-schedules/check.mjs L13-doors-adiniz.txt tr` (ve pencere dosyası). Dosyalar
   bilgisayarınızdan çıkmaz. Uyarılar (!) görevi geçmenize engel değildir.

## Denetleyicinin baktıkları

| Denetim | Geçmek için | Geçmiyorsa büyük olasılıkla |
|---|---|---|
| Dosya | başlıklarından kapı ya da pencere listesi olarak ayırt edilir | başka bir liste dışa aktarılmış |
| Okuma | sekme, noktalı virgül, virgül ya da boşlukla ayrılmış bir başlık satırı ve satırlar | başka bir biçimde dışa aktarılmış |
| Sütunlar | kapılar: *Family and Type*, *Width*, *Count*; pencereler: *Mark*, *Family and Type* | bir alan eklenmemiş |
| Başlıklar (uyarı) | sözcüklerinden bulunur | başlıklar dışa aktarılmamış; başka dilde bir BimApp (sütunlar o zaman değerlerinden bulunur) |
| Satırlar | kapılar: `L13-D80` için bir, `L13-D90` için bir satır; pencereler: `W-01`…`W-04` | ayrı satırlı (beş satır); işaretler yazılmamış |
| Değerler | kapılar: genişlikler 80 ve 90 cm (mm, cm ya da m), adetler 2 ve 3; pencereler: W-01 ve W-02 `L13-W120`, W-03 ve W-04 `L13-W60` | süzgeç eksik (adetler 3 ve 4); işaretler yanlış pencerelere verilmiş |
| Sıra | kapılar Family and Type'a, pencereler Mark'a göre | sıralama eksik ya da azalan |
| Atlanan satırlar (uyarı) | yok | bir grup başlığı, altlığı ya da boş satır dışa aktarılmış |
