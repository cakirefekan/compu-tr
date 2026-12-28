---
lesson: 07-rooms-materials
kind: mirror-task
lang: tr
title: "Ayna görevi: iki mahal, bir ayırma çizgisi ve malzemeler BimApp, sonra IFC4"
objectives: [2.4.d, 1.7.d, 1.7.c, 2.4.b]
minutes: 45
tool: BimApp
checker: bim/public/app/check/checks-b.js (MIRROR_07; expect.json)
---

# Ayna görevi: iki mahal, bir ayırma çizgisi ve malzemeler BimApp, sonra IFC4

Öğreticideki (1-ogretici.md) kutuyu, iki mahali ve malzemeleri gerçek BimApp kurun ve IFC4 olarak dışa aktarın.

Her adım ne yapılacağını ve BimApp nasıl davrandığını söyler, Vendor yardım sayfasını verir (BimApp 2026
yardımı, 28 Aralık 2026'da açıldı; sources.md). Bu ders Vendor bağımsızdır; BimApp, Vendor ticari
markasıdır. BimApp yoksa bu görevi atlayın; sorular yazılımsız cevaplanır.

## Hedef model

| | |
|---|---|
| Kat seviyeleri | iki kat: ±0,00 ve +3,00 m |
| Malzemeler | iki yeni proje malzemesi, `L07-GYPSUM` ve `L07-WOOD` (her biri benzer bir malzemenin kopyası) |
| Duvar tipi | `L07-WALL`, dıştan içe: 2 cm sıva (Finish 1), 19 cm tuğla (Structure, çekirdek), 2 cm `L07-GYPSUM` (Finish 1): 23 cm |
| Duvarlar | bu tipte 4 duvar, 10 × 6 m'lik bir dikdörtgenin çevresinde, eksenlerinde, saat yönünde, ±0,00'dan +3,00'e |
| Ayırma | kutuyu kesen bir mahal ayırma çizgisi, sol duvarın ekseninden 6 m |
| Mahaller | numara 1 `Salon` (solda, yaklaşık 33,96 m²) ve numara 2 `Mutfak` (sağda, yaklaşık 22,42 m²) |
| Kapı | malzemesi `L07-WOOD` olan `L07-DOOR` tipi (tek kanatlı bir kapı tipinin kopyası), üst duvarda, salonda |

## Adımlar

1. **Proje ve seviyeler.** Metrik bir şablon; ±0,00 ve +3,00'te iki kat.

2. **İki malzeme.** Manage sekmesi › *Materials* *Material Browser*'ı açar. Bir alçı levha malzemesini (ya da benzer
   birini) çoğaltıp kopyayı `L07-GYPSUM` adlandırın; bir ahşap malzemesini çoğaltıp `L07-WOOD` adlandırın. Vendor
   yeni bir malzemeyi benzer birini çoğaltarak yapmayı önerir.
   Materials: https://example.invalid/removed-link
   Create a Material: https://example.invalid/removed-link

3. **Duvar tipi.** Bir temel duvar tipi seçin, *Edit Type*, *Duplicate*, `L07-WALL`. *Structure* › *Edit*: tablodaki
   üç katman; iç kaplama satırının *Material* sütununda `L07-GYPSUM`'u seçin. Bu, duvarın malzemesinin bir "physical
   parameter" olarak verilmesidir.
   Apply Materials to Elements: https://example.invalid/removed-link
   Apply a Material by Element Parameter: https://example.invalid/removed-link

4. **Duvarlar.** Dört duvarı eksenlerinde, saat yönünde, ±0,00'dan +3,00'e, 10 × 6 m'lik bir dikdörtgenin çevresine
   çizin (ders 01'in ayna görevinin 5. adımındaki gibi); alçı katman içte kalsın.

5. **İlk mahal, sonra çizgi.** Room aracı: sol bölüme tıklayın; *Number* `1`, *Name* `Salon`. Sonra Architecture
   sekmesi › Room & Area › Room açılır listesi › *Room Separation Line*; kutuyu sol duvarın ekseninden 6 m'de kesen
   bir çizgi çizin. Odanın sınırı çizgiye uyar.
   Add a Room Separation Line: https://example.invalid/removed-link
   About Room Separation Lines: https://example.invalid/removed-link
   About Room-Bounding Elements: https://example.invalid/removed-link

6. **İkinci mahal.** Room aracı: sağ bölüme tıklayın; *Number* `2`, *Name* `Mutfak`. Alanları hedefle karşılaştırın
   (BimApp varsayılan alan sınırı, ders 01'deki gibi, duvarın bitmiş yüzüdür).

7. **Kapı ve malzemesi.** `L07-DOOR` adlı bir kapı tipi yapın (*Edit Type*, *Duplicate*). Malzeme parametresini
   *Materials and Finishes* altında bulun: örnek parametresiyse Properties paletinde, tip parametresiyse *Type
   Properties*'te (aileye bağlıdır). `L07-WOOD`'u seçin. Kapıyı üst duvara, salona yerleştirin.
   Apply a Material by Family: https://example.invalid/removed-link

8. **IFC4 dışa aktarın.** *File › Export › IFC*, `L07-<adınız>.ifc`, **IFC4 Design Transfer View**, *Export IFC common
   property sets* ve *Export base quantities* açık, düz *IFC*.
   Export a Model to IFC: https://example.invalid/removed-link
   IFC Export Setup Options: https://example.invalid/removed-link

9. **Mahali sınırlamak (dışa aktardıktan sonra; denetlenmez).** Sağdaki duvarı seçin. Properties paletinde *Room
   Bounding*'i kaldırın: işaretliyken duvar bir mahal sınırının parçasıdır; artık değildir ve Mutfak sınırının o
   kenarını yitirir. Mutfağın sınırına ve alanına bakın (BimApp artık kapalı olmayan bir mahali nasıl bildirdiği bir
   sayfada doğrulanmadı). *Room Bounding*'i yeniden işaretleyin (ya da geri alın) ve alanın geri geldiğini görün.
   Wall Instance Properties: https://example.invalid/removed-link
   About Room-Bounding Elements: https://example.invalid/removed-link

10. **Denetleyin.** Aracın denetim sayfasını açın (bim.compu.tr'de `app/check/?lesson=07`), 07. dersin seçili
   olduğuna bakın ve dosyanızı seçin ya da bırakın; ya da depoda `node bim/lessons/07-rooms-materials/check.mjs L07-adiniz.ifc`.
   Dosya bilgisayarınızdan çıkmaz. Uyarılar (!) görevi geçmenize engel değildir.

## Denetleyici neye bakar

| Denetim | Geçmek için | Geçmiyorsa olası neden |
|---|---|---|
| Şema | IFC4 | başka bir IFC sürümü |
| Duvar tipi | adında `L07-WALL` geçen tipte 4 duvar | tip çoğaltılmadı ya da adı verilmedi; bir duvar iki kez çizildi |
| Katmanlar | 2 + 19 + 2 cm (iki sırada da) | bir katman eksik ya da kalın |
| Katman malzemesi | tam bir kaplama katmanının malzeme adında `L07-GYPSUM` (ya da gypsum) geçer | malzeme yanlış katmanda ya da ikisinde değişti |
| Mahaller | 2 mekan | ayırma çizgisi yok ya da duvarlara değmiyor (tek büyük oda) |
| Mahal 1, Mahal 2 | NetFloorArea 33,66–34,61 m² ve 22,12–22,99 m² (bitmiş yüzden çekirdek yüzüne, payıyla) | çizgi 6 m'de değil; temel miktarlar kapalı |
| Mahal adları (uyarı) | Salon (ya da Living), Mutfak (ya da Kitchen) | adlar verilmedi |
| Kapı | adında `L07-DOOR` geçen tipte bir kapı | tip çoğaltılmadı ya da adı verilmedi |
| Kapı malzemesi (uyarı) | kapıda ya da tipinde wood, timber ya da `L07-WOOD` geçen bir malzeme | malzeme parametresi verilmedi; dışa aktarma kapı malzemelerini yazmadı |

BimApp bir kapının malzemelerini IFC'ye nasıl yazdığı bir sayfada doğrulanmadı (sources.md D); bu yüzden o denetim
uyarıdır.
