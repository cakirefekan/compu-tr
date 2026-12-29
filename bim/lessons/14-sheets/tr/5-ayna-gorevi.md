---
lesson: 14-sheets
kind: mirror-task
lang: tr
title: "Ayna görevi: BimApp iki pafta, metin olarak pafta listesi ve tek PDF olarak paftalar"
objectives: [3.6.a, 3.6.b]
minutes: 50
tool: BimApp
export: [txt, pdf]
check: [auto, auto]
checker: bim/public/app/check/checks-p2b.js (MIRROR_14; expect.json)
---

# Ayna görevi: BimApp iki pafta, metin olarak pafta listesi ve tek PDF olarak paftalar

Öğreticinin (1-ogretici.md) iki paftasını gerçek BimApp yapın, antetlerini doldurun, görünümleri yerleştirip ayarlayın,
bir revizyon ekleyin; sonra pafta listesini sınırlandırılmış metin, iki paftayı da tek PDF olarak verin. Aracın
denetleyicisi iki dosyayı da okur; gerisini sondaki listeyle PDF'e bakarak kendiniz denetlersiniz.

Her adım ne yapılacağını ve BimApp nasıl davrandığını, Vendor yardım sayfasıyla söyler (BimApp 2026 yardımı,
29 Aralık 2026'da açıldı; sources.md). Bu ders Vendor bağımsızdır; BimApp, Vendor ticari markasıdır. BimApp
yoksa bu görevi atlayın; sorular yazılımsız cevaplanır.

## Hedef

| | |
|---|---|
| Model | bir kat planı, bir kesiti ve birkaç kapısı olan küçük bir bina (öğreticinin evi olur) |
| Project Information | Client Name `Ege Yapı`, Project Number `2026-14`, Project Address `İzmir` |
| A101 paftası | Sheet Name `Zemin kat planı` (ya da `Ground floor plan`), Drawn By `L14-A`; zemin kat planı, kırpması küçültülmüş, Title on Sheet `ZEMİN KAT` |
| A102 paftası | Sheet Name `Kesit ve kapılar` (ya da `Section and doors`), Drawn By `L14-B`; uzatma çizgisiz bir viewport type'la kesit; kapı listesi |
| Revizyonlar | 1 `Ruhsat` (verilmiş; zemin kat planında, A101'in penceresinin içinde bir bulut ve etiketi); 2 `Uygulama` (A102 için Revisions on Sheets'te işaretli) |
| Antetler | pafta numarası, adı, Drawn By ve bir revizyon tablosu olan herhangi bir A3 antet |

## Adımlar

1. **Project information.** Manage sekmesi › Settings › Project Information: Client Name, Project Number, Project
   Address. "Project-specific information is data that remains the same on all sheets of a project." (A307, A308)
2. **Paftalar.** View sekmesi › Sheet Composition › Sheet; bir A3 antet seçin; numara A101 ve adı; A102 için yine.
   (A302) Drawn By iki yoldan da (A303, A309): A101'de "Click on the placeholder text for sheet-specific information
   in the title block", yani antetteki yer tutucu yazıya tıklayıp `L14-A` yazın; A102'de Drawn By'ı "On the Properties
   palette for the sheet", yani paftanın Properties paletinde `L14-B` yapın.
3. **Görünümler.** Zemin kat planını Project Browser'dan A101'e sürükleyin. Kesiti A102'ye öbür yoldan koyun: View
   sekmesi › Sheet Composition › Place View; "In the Views dialog, select a view, and click Add View to Sheet", sonra
   tıklayıp yerleştirin. Planı A102'ye de sürüklemeyi deneyin: "Each view can be placed on one sheet only." (A311) Kapı listesini A102'ye sürükleyin. (A312)
4. **Boy.** Planın penceresini seçin; kırpma bölgesinin tutamaklarını, görünüm yalnız evi gösterecek biçimde sürükleyin
   (A316) ya da Size Crop (A317).
5. **Başlık.** Plan görünümünün özelliklerinde Title on Sheet `ZEMİN KAT`; başlığı ve çizgisini sürükleyin. (A319)
   Kesit için Show Extension Line'ı kapalı bir viewport type (Type Properties'te birini çoğaltın). (A321)
6. **Etkinleştirme.** Planın penceresini seçin, Modify | Viewports › Activate View, odaya `Salon` notunu ekleyin,
   sonra görünümün dışına çift tıklayın. (A315)
7. **Revizyonlar.** View sekmesi › Sheet Composition › Sheet Issues/Revisions: var olan satırı düzenleyin (`Ruhsat`),
   ikinciyi ekleyin (`Uygulama`). (A325) Planda Annotate sekmesi › Detail › Revision Cloud ile bir kapının çevresine
   bulut; Revision'ı 1 (A330, A331); üstüne Annotate sekmesi › Tag › Tag By Category (A332). Sonra 1. revizyonda Issued'ı
   işaretleyin. (A328) A102'de Revisions on Sheets › Edit: 2. revizyonu işaretleyin. (A334)
8. **Pafta listesi.** View sekmesi › Create › Schedules › Sheet List (A322); alanlar Sheet Number, Sheet Name, Drawn By,
   Current Revision. "A sheet list is a schedule of the sheets in a project." (A340); bu yüzden her liste gibi dışa
   aktarılır: açın, File sekmesi › Export › Reports › Schedule (A218): tek başlık satırı, sekme ayırıcı.
   `L14-sheets.txt` olarak kaydedin.
9. **PDF.** File sekmesi › Export › PDF; iki paftayı seçin; "Combine selected views and sheets into a single PDF file"
   (A335). Dışa aktarma ayarı "controls the Size, Orientation, Appearance, Output Processing, naming rules, and
   Options" (A335): A3, yatay. Yakınlaştırma yüzdesi PDF dışa aktarma sayfasında değil, Print Setup'ta (A337) anlatılır:
   ayarınız bir yakınlaştırma sunuyorsa %100 seçin. `L14-sheets.pdf` olarak kaydedin.

## Denetleyicinin baktıkları

Denetim sayfasını açın (bim.compu.tr/app/check/?lesson=14) ya da her dosya için `node bim/lessons/14-sheets/check.mjs
<dosya>` çalıştırın.

- **L14-sheets.txt** (hata): iki satır, numaralarıyla (A101, A102) bulunur; adları; Drawn By değerleri. Uyarı: Current
  Revision sütunu (A101 için 1, A102 için 2), başlıkların sözcükleriyle bulunması.
- **L14-sheets.pdf**: iki sayfa (yoksa hata); her sayfa A3 yatay, 420 × 297 mm ± 2 mm (uyarı: BimApp bir antet için
  yazdığı sayfa boyu DOĞRULANMADI, sources.md D). Basmada Zoom %100 görünümlerin ölçeklerini korur (A341: "print the
  views using the scales listed in the view properties.", BimApp 2017'de kaydedilmiş
  bir yardım videosundan); PDF dışa aktarma ayarında bir yakınlaştırma olup olmadığı doğrulanmadı.

## PDF'e bakarak öz denetim listesi

- [ ] Plan görünümü yalnız evi gösterir (kırpması küçültülmüş), 1:100.
- [ ] Planın başlığı ZEMİN KAT der; uzatma çizgisi başlıktan uzundur.
- [ ] Kesitin başlığında uzatma çizgisi yoktur.
- [ ] `Salon` notu A101'de odadadır.
- [ ] A101'in anteti Drawn By altında `L14-A` (paftada yazıldı), A102'ninki `L14-B` (özelliklerde yazıldı) der.
- [ ] İşveren, proje numarası ve adres iki paftada aynıdır.
- [ ] Planda bir bulut ve 1 yazan bir etiket var; A101'in revizyon tablosu `Ruhsat`'ı listeler.
- [ ] A102'nin revizyon tablosu `Uygulama`'yı listeler.
