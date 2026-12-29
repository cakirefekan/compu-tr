---
lesson: 06-stairs-ramps-railings
kind: mirror-task
lang: tr
title: "Ayna görevi: aynı merdiven, rampa ve korkuluklar BimApp, sonra IFC4"
objectives: [1.6.a, 1.6.b, 1.6.c]
minutes: 50
tool: BimApp
checker: bim/public/app/check/checks-b.js (MIRROR_06; expect.json)
---

# Ayna görevi: aynı merdiven, rampa ve korkuluklar BimApp, sonra IFC4

Öğreticideki (1-ogretici.md) merdiveni, rampayı ve beş korkuluğu gerçek BimApp kurun ve IFC4 olarak dışa aktarın.

Her adım ne yapılacağını ve BimApp nasıl davrandığını söyler, Vendor yardım sayfasını verir (BimApp 2026
yardımı, 28 Aralık 2026'da açıldı; sources.md). Bu ders Vendor bağımsızdır; BimApp, Vendor ticari
markasıdır. BimApp yoksa bu görevi atlayın; sorular yazılımsız cevaplanır.

## Hedef model

| | |
|---|---|
| Kat seviyeleri | iki kat: ±0,00 ve +3,00 m |
| Merdiven | ±0,00'dan +3,00'e tek düz kol; 17 rıht (17,65 cm), basamak 28 cm, kol genişliği 120 cm; sahanlık yok |
| Rampa | tek düz kol, 120 cm genişliğinde, 600 cm uzunluğunda, ±0,00'dan 50 cm yükselen (üst seviye ±0,00, üst kaçıklık 50 cm); eğim 1/12 |
| Korkuluk tipi | `L06-RAIL` adlı, korkuluk yüksekliği 100 cm |
| Korkuluklar | merdivenin iki yanında birer, rampanın iki yanında birer, +3,00'te merdivenin üst ucunu çeviren çizilmiş bir tane |

## Adımlar

1. **Proje ve seviyeler.** Metrik bir şablon; ±0,00 ve +3,00'te iki kat (ders 01'in ayna görevindeki gibi).

2. **Merdiven tipi.** *Stair* aracını seçin; tip seçicide bir merdiven tipi seçin, *Edit Type*, *Maximum Riser
   Height*'ı 18 cm, *Minimum Tread Depth*'i 28 cm yapın (aslını korumak isterseniz önce tipi çoğaltın).
   Stair Component Type Properties: https://example.invalid/removed-link

3. **Kol.** ±0,00 planında: *Run* bileşeni, *Straight* aracı; seçenek çubuğunda *Location Line* `Run: Center`,
   *Actual Run Width* 120 cm. *Tools* paletinde *Railing*'i açıp **None** seçin: korkulukları 6. adımda kendiniz
   koyacaksınız. Özellikler paletinde *Desired Number of Risers*'ı 17, *Actual Tread Depth*'i 28 cm yapın. Başlangıç
   noktasına tıklayın, bütün rıhtlar oluşana kadar kol boyunca gidin, sona tıklayın; *Finish Edit Mode*. *Actual
   Riser Height*'ın 17,65 cm okuduğuna bakın (yalnız okunur).
   Select the Run Component Tool and Specify Options: https://example.invalid/removed-link
   Create a Straight Run: https://example.invalid/removed-link
   Stair Component Instance Properties: https://example.invalid/removed-link
   Specify the Railing for a New Stair: https://example.invalid/removed-link

4. **İki koldan bir sahanlık (isteğe bağlı, denetlenmez).** Birinciden uzakta ikinci bir merdivende alıştırma yapın
   ve bitince onu silin: 3. adımın merdiveni olduğu gibi kalır. *Stair* aracını yeniden seçin ve planın boş bir
   yerinde kolu aynı doğrultuda iki kol olarak çizin: *Automatic Landing* açıkken ("Automatic Landing is selected by
   default", başlangıçta açıktır) BimApp aralarına bir sahanlık koyar. *Finish Edit Mode*, 3B'de bakın, sonra bu
   alıştırma merdivenini seçip silin. *Stair* aracını bir kez daha seçin, *Automatic Landing*'in işaretini kaldırın ve
   iki kolu aynı merdiven düzenleme oturumunda yeniden çizin. Sonra sahanlığı kendiniz yapın: *Components* panelinde
   *Landing*, *Draw* galerisinde "click (Pick Two Runs)", önce ilk kolu, sonra ikincisini seçin: "The landing is
   created automatically to connect the 2 runs." Kollar "created in the same stair assembly editing session" olmalıdır
   (aynı düzenleme oturumunda çizilmiş). *Finish Edit Mode*, 3B'de bakın, sonra bu ikinci alıştırma merdivenini de
   silin: denetlenen modelde tek merdiven vardır, 3. adımınki, sahanlıksız.
   Create a Landing Component by Picking Two Runs: https://example.invalid/removed-link

5. **Rampa.** *Ramp* aracı; rampanın tipinde *Ramp Max Slope (1/x)*'i 12 yapın (isterseniz tipi çoğaltın);
   özelliklerinde *Width* 120 cm, *Top Level* ±0,00 seviyesi, *Top Offset* 50 cm (Vendor ipucu: varsayılan üst
   rampayı fazla uzun yapabilir). Kolu *Line* ile, merdivenin yanında, 600 cm çizin; *Finish Edit Mode*.
   Sonra öbür yola bakın (isteğe bağlı, denetlenmez): sayfa "For more control when designing ramps, sketch the run of
   the ramp using the Boundary and Riser tools" ve "After creating a ramp, you can edit its boundaries" der. Rampayı
   seçip sınırının nerede düzenlendiğini bulun; sayfa bu araçların adımlarını vermiyor, bir şey değiştirmeyin.
   Add a Ramp: https://example.invalid/removed-link
   Ramp Instance Properties: https://example.invalid/removed-link
   Ramp Type Properties: https://example.invalid/removed-link

6. **Korkuluk tipi ve barındırılan korkuluklar.** Railing açılır listesi › *Place on Stair/Ramp*. Tip seçicide bir
   korkuluk tipi seçin, *Edit Type*, *Duplicate*, ad `L06-RAIL`, *Railing Height* 100 cm. Merdiven için *Position*
   panelinde *Treads*'i seçin. Barındıran olarak merdiveni seçin; sonra rampayı. 3B'de bakın: her birinin iki yanında
   birer korkuluk olmalı. (BimApp barındıran başına kaç korkuluk nesnesi yaptığı bir sayfada doğrulanmadı;
   denetleyici sayı farklıysa uyarıyla kabul eder.)
   Railings: https://example.invalid/removed-link
   Place a Railing on a Stair/Ramp: https://example.invalid/removed-link
   Railing System Type Properties: https://example.invalid/removed-link

7. **Çizilen korkuluk, sonra yolu.** +3,00 planında: Railing açılır listesi › *Sketch Path*, tip `L06-RAIL`.
   Merdivenin üst ucunun çevresine üç çizgi çizin (öğreticinin 7. adımındaki gibi) ve *Finish Edit Mode*. Sonra
   seçin, *Edit Path*, son çizgiyi 1 m uzatın, bitirin.
   Create a Railing by Sketching: https://example.invalid/removed-link
   Modify a Railing: https://example.invalid/removed-link

8. **IFC4 dışa aktarın.** *File › Export › IFC*, `L06-<adınız>.ifc`, **IFC4 Design Transfer View**, *Export IFC common
   property sets* açık, düz *IFC*.
   Export a Model to IFC: https://example.invalid/removed-link
   IFC Export Setup Options: https://example.invalid/removed-link

9. **Denetleyin.** Aracın denetim sayfasını açın (bim.compu.tr'de `app/check/?lesson=06`), 06. dersin seçili
   olduğuna bakın ve dosyanızı seçin ya da bırakın; ya da depoda `node bim/lessons/06-stairs-ramps-railings/check.mjs L06-adiniz.ifc`.
   Dosya bilgisayarınızdan çıkmaz. Uyarılar (!) görevi geçmenize engel değildir.

## Denetleyici neye bakar

| Denetim | Geçmek için | Geçmiyorsa olası neden |
|---|---|---|
| Şema | IFC4 | başka bir IFC sürümü |
| Merdiven | tam 1 IfcStair (kolları ve sahanlıklarıyla ya da onlarsız) | ikinci bir merdiven; merdiven dışa aktarılmadı |
| Rıhtlar | NumberOfRiser = 17 (Pset_StairCommon, merdivende ya da kolunda); küme yoksa uyarı | istenen rıht sayısı ya da en yüksek rıht ayarlanmadı |
| Merdivenin yükselişi (uyarı) | gövde 300 cm'ye (ya da son basamağa kadar, bir rıht eksiğine) uzanır | üst seviye +3,00 değil |
| Rampa | tam 1 IfcRamp | hiç yok ya da iki tane |
| Rampanın yükselişi (uyarı) | rampanın üstü ±0,00'ın 50 cm üstünde (±3 cm) | üst seviye ya da üst kaçıklık değiştirilmedi |
| Korkuluklar | adında `L06-RAIL` geçen tipte 5 IfcRailing (3'ün altında hata, 3 ya da 4'te uyarı) | tip çoğaltılmadı ya da adı verilmedi; bir yan eksik |
| Korkuluk yüksekliği (uyarı) | Pset_RailingCommon Height = 100 cm | tipin korkuluk yüksekliği değişti |
