---
lesson: 03-roofs-attach
kind: mirror-task
lang: tr
title: "Ayna görevi: aynı beşik çatılı ev BimApp, sonra IFC4"
objectives: [1.3.c, 1.1.c, 1.3.d]
minutes: 50
tool: BimApp
checker: bim/public/app/check/ifccheck.js (checkLesson, ../expect.json ile)
---

# Ayna görevi: aynı beşik çatılı ev BimApp, sonra IFC4

Öğreticideki (1-ogretici.md) evi gerçek BimApp kurun ve IFC4 olarak dışa aktarın. Denetleyici neyin uyduğunu,
neyin uymadığını ve olası nedenini söyler.

Her adım ne yapılacağını ve BimApp nasıl davrandığını söyler, ayrıntı için Vendor yardım sayfasını verir (BimApp
2026 yardımı, 28 Aralık 2026'da açıldı; sources.md). Başka bir sürümde o sürümün yardımında aynı başlıklı sayfayı açın.

Bu ders Vendor bağımsızdır; BimApp, Vendor ticari markasıdır. BimApp erişiminiz yoksa bu görevi atlayın;
sorular (questions.json) yazılımsız cevaplanır.

## Hedef model

| | |
|---|---|
| Seviyeler | iki kat: ±0,00 ve +3,00 m |
| Duvarlar | 8 × 6 m'lik bir dikdörtgenin çevresinde (orta çizgileriyle) dört temel duvar, ±0,00'dan +3,00'e |
| Döşeme | ±0,00'da, duvarlardan |
| Çatı | +3,00'te, duvarlar seçilerek yapılan bir izdüşüm çatısı; saçak dış bitmiş yüzden 50 cm; eğim 30°; iki uzun (8 m) kenar eğim verir, iki kısa (6 m) kenar vermez: beşik çatı |
| Bağlı duvarlar | iki kısa duvarın üstü çatıya bağlı; iki uzun duvar +3,00'te kalır |

## Adımlar

1. **Proje, seviyeler, duvarlar, döşeme.** Ders 02'nin ayna görevindeki gibi: metrik bir şablon, ±0,00 ve +3,00'te
   seviyeler, dikdörtgen aracıyla ±0,00'dan +3,00'e çizilen dört temel duvar, ±0,00'da duvarlar seçilerek bir döşeme.
   Döşemede, seçmeden önce Options Bar'da *Extend into wall (to core)*'u seçin: "select Extend into wall (to core)
   to measure the offset from the wall\'s core." (Bizim okumamız, sayfada
   yok: kaçıklık 0 iken döşemenin kenarları duvarların çekirdek yüzlerine oturmalıdır.) Denetleyici yalnız döşemeyi
   sayar, iki kenar da kabul edilir.
   Place a Wall: https://example.invalid/removed-link
   Create a Floor: https://example.invalid/removed-link

2. **İzdüşüm çatısı.** Bir kat planı açın (sayfa "a floor plan view or a reflected ceiling plan view" ister). *Roof by
   Footprint* (Architecture sekmesi, Build paneli, *Roof* açılır listesi). *Pick Walls* ile, seçmeden önce
   *Overhang*'i 500 mm yapın ve *Extend to wall core*'u boş bırakın; dört duvarı kapalı bir döngü oluşturacak biçimde
   seçin. (Vendor öğreticisi eğimi Options Bar'da da verir: "On the Options Bar, for Overhang, enter 600, and
   select Defines slope."; seçmeden önce orada işaretleyin, 3. adım kısa çizgilerde kaldırır.) ±0,00 duvarlarının +3,00 planında seçilebildiği sayfada yok: seçilemiyorsa ±0,00 planında çalışın; orada
   BimApp çatıyı daha yüksek bir seviyeye taşımayı önerir: +3,00'ü kabul edin.
   Create a Roof by Footprint: https://example.invalid/removed-link
   Part 5: Create a Roof: https://example.invalid/removed-link

3. **Beşik kenarları.** Hâlâ çizim kipinde sınır çizgilerini tek tek seçin. Properties paletinde *Defines Roof
   Slope* iki uzun çizgide seçili olsun; iki kısa (6 m'lik) çizgide işaretini kaldırın. Sonra *Finish Edit Mode* ve bir 3B görünüş
   açın: iki eğim ve iki alınlık. Çatıyı seçin: *Base Level* +3,00'tür; *Slope*'unu 30° yapın (eğim veren bütün
   çizgileri ayarlar).
   Roof Boundary Line Properties: https://example.invalid/removed-link
   Roof Instance Properties: https://example.invalid/removed-link

4. **Alınlık duvarlarını bağlayın.** İki kısa duvarı seçin, *Attach Top/Base* (Modify | Walls sekmesi), *Top*, sonra
   çatıyı seçin. Üstleri çatının alt yüzünü izler; özelliklerinde *Top is Attached* bunu gösterir. Birinde *Detach
   Top/Base*'i deneyip yeniden bağlayın.
   Attach Walls to Other Elements: https://example.invalid/removed-link
   Wall Instance Properties: https://example.invalid/removed-link

5. **IFC4 dışa aktar.** *File › Export › IFC*, dosya adı `L03-<adınız>.ifc`, **IFC4 Design Transfer View** ayarı
   (seçenekleri değiştirmek için çoğaltın), IFC ortak özellik kümeleri açık, dosya türü düz *IFC*.
   Export a Model to IFC: https://example.invalid/removed-link
   IFC Export Setup Options: https://example.invalid/removed-link

6. **Denetleyin.** Aracın denetim sayfasını açın (bim.compu.tr'de `app/check/?lesson=03`), 03. dersin seçili
   olduğuna bakın ve dosyanızı seçin ya da bırakın; ya da depoda `node bim/lessons/03-roofs-attach/check.mjs L03-adiniz.ifc`.
   Dosya bilgisayarınızdan çıkmaz. Uyarılar (!) görevi geçmenize engel değildir.

## Denetleyici neye bakar

| Denetim | Geçmek için | Geçmezse en olası neden |
|---|---|---|
| Şema | IFC4 | başka bir IFC sürümü seçilmiş |
| Katlar | 0,00 ve 3,00 m'de birer kat (±1 cm) | kot yanlış ya da seviye kat değil |
| Döşeme | çatının parçası olmayan en az bir IfcSlab | döşeme yok |
| Çatı | tam bir IfcRoof | çatı parça parça yapılmış ya da dışa aktarılmamış |
| Çatının biçimi (uyarı) | PredefinedType GABLE_ROOF | kısa kenarlar hâlâ eğim veriyor (kırma çatı); ya da dışa aktarma biçimi yazmıyor |
| Eğim (uyarı) | çatıda ya da parçalarında PitchAngle 30° (±0,5°) | başka bir eğim; ya da ortak özellik kümeleri kapalı |
| Çatının altındaki duvarlar | iki duvar 300 cm (±2 cm), iki duvar 400 ile 560 cm arası | alınlık duvarları bağlanmamış (dördü de 300 cm); ya da uzun duvarlar da bağlanmış |

Duvarların yüksekliği bir Height miktarından ya da duvarın gövdesinden (bir ekstrüzyon ya da bir sınır gösteriminin
noktaları) okunur. Alınlık duvarları için aralığın neden geniş olduğu: çatının alt yüzünün duvarların ne kadar
üstünde olduğu, programın çatının tabanını duvara göre nereye koyduğuna (oturma yeri) ve çatının kalınlığına bağlıdır;
bu aracın kendi dışa aktarımı 486 cm verir. Uzun duvarlar 300 cm'de kalmalıdır; bağlanırlarsa biraz yükselir (bu araç:
312 cm) ve geçmez.
