---
lesson: 02-openings-ceilings-components
kind: mirror-task
lang: tr
title: "Ayna görevi: aynı oda BimApp, sonra IFC4"
objectives: [1.2.c, 1.3.b, 1.4, 1.3.d]
minutes: 60
tool: BimApp
checker: bim/public/app/check/ifccheck.js (checkLesson, ../expect.json ile)
---

# Ayna görevi: aynı oda BimApp, sonra IFC4

Öğreticideki (1-ogretici.md) odayı gerçek BimApp kurun ve IFC4 olarak dışa aktarın. Denetleyici neyin uyduğunu,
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
| Döşemeler | biri ±0,00'da (duvarlardan), biri +3,00'te (çizilen dikdörtgen) |
| Duvar boşluğu | güney duvarında: 100 geniş, 120 yüksek, denizlik 90 cm; içi boş |
| Şaft | 1 × 1 m, köşeleri odanın güneybatı köşesinden (5,00, 4,00) ve (6,00, 5,00) m'de; ±0,00'dan +3,00'ü geçecek kadar |
| Asma tavan | ±0,00'daki odada, kendiliğinden, alt yüzü seviyeden 260 cm yukarıda |
| Mobilya | ±0,00'da 90° döndürülmüş bir masa; +3,00'te başka bir mobilya |

## Adımlar

1. **Proje, seviyeler, duvarlar.** Metrik bir şablondan yeni proje başlatın ve ±0,00 ile +3,00'te iki seviye yapın
   (ders 01'in ayna görevindeki gibi). ±0,00 planında duvar aracını, bir temel duvar tipini, üst kısıt olarak +3,00
   seviyesini seçin ve dört duvarı *Draw* panelinin dikdörtgen aracıyla çizin.
   Place a Wall: https://example.invalid/removed-link
   About Sketching Elements: https://example.invalid/removed-link

2. **Döşemeler.** ±0,00'da duvarları seçerek bir döşeme yapın (*Pick Walls* varsayılandır). +3,00 planında, sınırını
   dikdörtgen aracıyla odanın üstüne çizdiğiniz ikinci bir döşeme yapın. İki sınır da kapalı döngü olmalıdır.
   Create a Floor: https://example.invalid/removed-link

3. **Duvar boşluğu.** Güney duvarının göründüğü güney görünüşünü (ya da bir kesiti) açın. *Wall Opening* (Architecture
   sekmesi, Opening paneli), duvarı seçin, bir dikdörtgen çizin; sonra boşluğu seçip sürükleme tutamaklarıyla 100 ×
   120 cm, alt kenarı ±0,00'ın 90 cm üstünde olacak biçime getirin. Sayfa yalnız sürükleme tutamaklarını (ve boşluğa
   ölçü eklemeyi) söylüyor; tam ölçü zordur: her yönde 5 cm içinde kalması yeter, denetleyici okuduğu ölçüyü söyler.
   3B'de bakın: bir delik, içi boş.
   Cut a Rectangular Opening in a Wall: https://example.invalid/removed-link

4. **Şaft.** ±0,00 planında *Shaft* (Architecture sekmesi, Opening paneli); 1 × 1 m'lik dikdörtgeni çizin ve *Finish
   Opening*. *Base Constraint* varsayılan olarak planın seviyesidir; Properties paletinde *Top Constraint*'i +3,00
   seviyesi yapın. Bir 3B görünüşe bakın: delik +3,00 döşemesinden (sonra da asma tavandan) geçmeli. Geçmiyorsa şaft
   yeterince uzanmıyordur: Properties paletinde üstünü yükseltin.
   Cut a Shaft Opening: https://example.invalid/removed-link

5. **Asma tavan.** ±0,00'ın yansıtılmış tavan planını açın. Tavan aracını seçin: kendiliğinden tavan varsayılandır;
   odanın içine tıklayın. Properties paletinde *Height Offset From Level*'ı 260 cm yapın. 3B'de bakın: şaft asma
   tavanı da keser.
   Sonra çizilerek (alıştırma, denetlenmez): +3,00'ın yansıtılmış tavan planını açın, tavan aracını seçin ve *Modify |
   Place Ceiling* sekmesinde *Sketch Ceiling*'e basın. *Draw* panelinin dikdörtgen aracıyla "sketch a closed loop that
   defines the ceiling boundary" (tavan sınırını veren kapalı bir döngü çizin), yaklaşık 2 × 2 m; *Finish Edit Mode*.
   Seçip *Area*'sını okuyun; sonra silin, dosyada tek asma tavan kalsın.
   Create a Ceiling: https://example.invalid/removed-link
   Ceiling Instance Properties: https://example.invalid/removed-link

6. **Mobilya.** ±0,00 planında *Component* (Architecture sekmesi, Build paneli). Type Selector'da bir masa seçin; yoksa
   *Load Family* ile mobilya kategorisinden bir masa yükleyin. Tıklamadan önce Ara çubuğuyla döndürün; yerleştirin.
   Sonra +3,00 planında ikinci bir mobilya yerleştirin (mobilya kategorisinden herhangi bir aile: genel model gibi
   başka bir kategoriden bir aile IFC'ye başka bir sınıfla yazılır).
   Place a Component: https://example.invalid/removed-link
   Load Families: https://example.invalid/removed-link

7. **IFC4 dışa aktar.** *File › Export › IFC*, dosya adı `L02-<adınız>.ifc`, **IFC4 Design Transfer View** ayarı
   (seçenekleri değiştirmek için çoğaltın), IFC ortak özellik kümeleri açık, dosya türü düz *IFC*. Ders 01'in ayna
   görevi (13. adım) aynı dışa aktarmayı daha ayrıntılı anlatır.
   Export a Model to IFC: https://example.invalid/removed-link
   IFC Export Setup Options: https://example.invalid/removed-link

8. **Yaylar ve tuşlar (dışa aktardıktan sonra; denetlenmez).** +3,00 planında *Wall*, *Draw* panelinde *Start-End-Radius
   Arc*. Bir başlangıç noktasına tıklayın, "Move the cursor and click to specify the length of the chord", sonra
   yarıçap için `300` yazıp Enter'a basın. *Line*'ı seçin, Shift'i basılı tutun ("Forces horizontal and vertical
   constraints") ve düz bir duvar çizin. Bir köşenin yanında Tab'a basın: "Cycles through the available snap options".
   Esc'e iki kez basın: "(Pressing Esc twice cancels an editor or tool.)" Sonra bu duvarları silin; denetlediğiniz
   yukarıdaki dışa aktarımdır.
   Sketch a Start-End-Radius Arc: https://example.invalid/removed-link
   Snaps Dialog: https://example.invalid/removed-link
   About Sketching Elements: https://example.invalid/removed-link
   About Reserved Keys: https://example.invalid/removed-link

9. **Denetleyin.** Aracın denetim sayfasını açın (bim.compu.tr'de `app/check/?lesson=02`), 02. dersin seçili
   olduğuna bakın ve dosyanızı seçin ya da bırakın; ya da depoda `node bim/lessons/02-openings-ceilings-components/check.mjs L02-adiniz.ifc`.
   Dosya bilgisayarınızdan çıkmaz. Uyarılar (!) görevi geçmenize engel değildir.

## Denetleyici neye bakar

| Denetim | Geçmek için | Geçmezse en olası neden |
|---|---|---|
| Şema | IFC4 | başka bir IFC sürümü seçilmiş |
| Katlar | 0,00 ve 3,00 m'de birer kat (±1 cm) | kot yanlış ya da seviye kat değil |
| Duvar boşluğu (uyarı) | bir duvarı oyan ve içini hiçbir şeyin doldurmadığı tam bir boşluk | duvarın profili düzenlenerek açılmış; ya da içinde kapı ya da pencere var |
| Boşluğun ölçüsü (uyarı) | gövdesi dikdörtgen bir ekstrüzyonsa 100 × 120 cm (±5 cm) | tutamaklar başka bir ölçüde bırakmış |
| Şaft ve döşemeler (uyarı) | en az bir döşemeyi bir boşluk oyar | şaft döşemeyi geçmiyor; ya da dışa aktarma deliği boşluk yazmak yerine döşemenin gövdesinden çıkarıyor |
| Şaft ve asma tavan (uyarı) | asma tavanı bir boşluk oyar | asma tavan şaftın altıyla üstü arasında değil |
| Döşemeler | en az iki IfcSlab (çatı parçaları sayılmaz) | bir döşeme eksik |
| Asma tavan | tam bir IfcCovering | asma tavan yok ya da dışa aktarılan görünümde gizli |
| Asma tavanın türü (uyarı) | PredefinedType CEILING | tür kaplamanın tipine yazılmış ya da hiç yazılmamış |
| Asma tavanın yüksekliği (uyarı) | alt yüzü katından 260 cm yukarıda (±2 cm) | *Height Offset From Level* değiştirilmemiş |
| Mobilya | en az iki IfcFurniture, her katta en az biri | başka bir kategoriden aile; ya da ikisi aynı seviyede |

Bazı denetimler neden yalnız uyarı: bir programın geometrisini nasıl yazdığına bağlıdırlar ve ders bunu göremez.
BimApp varsayılan eşleme tablosu tavanları IfcCovering'e, mobilyaları IfcFurniture'a gönderir (sources.md A6); bir
şaftın ya da duvar boşluğunun nasıl yazıldığını söylemez, bu yüzden ikisi de uyarıdır. Duvarı oyan bir boşluk, IFC4'te
duvardaki deliği yazmanın yoludur (IfcOpeningElement ve IfcRelVoidsElement); dosyanızda yoksa denetleyici söyler ama
geçmenize engel olmaz: pilotun ilk dosyaları BimApp bunu nasıl yazdığını gösterecek.
