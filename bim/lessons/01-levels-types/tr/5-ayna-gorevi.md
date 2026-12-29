---
lesson: 01-levels-types
kind: mirror-task
lang: tr
title: "Ayna görevi: aynı ev kabuğu BimApp, sonra IFC4"
objectives: [2.1.a, 2.1.b, 1.5.a, 1.5.b, 1.1.a, 1.1.b, 2.4.a, 2.4.c, 1.3.a, 1.2.a, 1.2.b, 1.7.a, 1.7.b, 1.3.d]
minutes: 75
tool: BimApp
checker: bim/public/app/check/ifccheck.js (MIRROR_01)
---

# Ayna görevi: aynı ev kabuğu BimApp, sonra IFC4

Öğreticide (1-ogretici.md) bim.compu.tr'de kurduğunuz modeli şimdi gerçek BimApp kurun ve IFC4 olarak dışa aktarın.
Dosyanızı denetleyiciye verdiğinizde ne tuttuğunu, ne tutmadığını ve neden olabileceğini söyler.

Bu sayfa BimApp düğmelerini tek tek anlatmaz. Her adım **ne yapacağınızı ve BimApp nasıl davrandığını** söyler,
ayrıntı için Vendor o konudaki yardım sayfasını verir. Sayfalar BimApp 2026 yardımıdır ve 28 Aralık 2026'da
açıldı (sources.md). Başka bir sürüm kullanıyorsanız aynı başlıklı sayfayı kendi sürümünüzün yardımında açın.

Bu ders Vendor bağımsızdır; BimApp, Vendor ticari markasıdır. BimApp erişiminiz yoksa bu görevi atlayın;
soru bankası (questions.json) yazılımsız çözülür.

## Hedef model

| | |
|---|---|
| Seviyeler | iki kat: ±0,00 ve +3,00 m; bir referans seviyesi: +3,60 m, planı yok, kat değil |
| Akslar | 1 ve 2 (dikey, 8 m arayla), A ve B (yatay, 6 m arayla) |
| Duvar tipi | adı `L01-EXT`; dıştan içe 3 cm sıva, 8 cm ısı yalıtımı, 19 cm tuğla (çekirdek), 2 cm sıva: 32 cm |
| Duvarlar | bu tipte 4 duvar, akslarda, duvar ortasından, saat yönünde çizilmiş; ±0,00 seviyesinden +3,00 seviyesine |
| Döşeme | ±0,00 seviyesinde, duvarlardan |
| Kapı | 90 × 210 cm, A aksındaki duvarda |
| Pencere | 120 × 120 cm, denizlik 90 cm, 2 aksındaki duvarda |
| Oda | ±0,00 seviyesinde, numara 1, ad Salon; alanı yaklaşık 43,6 m² (BimApp varsayılan alan ayarıyla) |
| Örnek farkı | B aksındaki duvarın üst kısıtı referans seviyesi (+3,60) |

Yalıtım önce 5 cm olacak, 10. adımda 8 cm'ye çıkacak: öğreticideki gibi.

## Adımlar

1. **Yeni bir proje açın** (metrik bir şablonla). İsterseniz uzunluk birimini santimetre yapın: birim yalnız
   gösterimi değiştirir.
   Set Project Units: https://example.invalid/removed-link

2. **Seviyeler.** Bir görünüş (elevation) görünümünü açın. Şablondan gelen seviyelerden ikisini seçip kotlarını
   (*Elevation*) 0 ve 300 cm yapın; başka seviyeler varsa silin ya da *Building Story* işaretlerini kaldırın. Sonra *Level*
   aracıyla bir seviye daha ekleyin, kotu 360 cm, *Make Plan View* kapalı: BimApp bunu kat olmayan, referans seviyesi
   sayar. Onun *Building Story* işaretini de kaldırın. Aşağıdaki adımlar seviyeleri, şablonunuz onlara hangi adı
   verirse versin, kotlarıyla anar (±0,00, +3,00, +3,60); isterseniz öğreticiye uysun diye yeniden adlandırın
   (örneğin `Kat 0`, `Kat 1`, `Parapet`).
   Add Levels: https://example.invalid/removed-link
   Level Instance Properties: https://example.invalid/removed-link

3. **Akslar.** ±0,00 seviyesinin planında *Grid* aracıyla iki dikey aksı 8 m arayla, iki yatay aksı 6 m arayla çizin. BimApp
   akslara kendiliğinden numara verir; yatay olanların numarasına tıklayıp `A` ve `B` yapın.
   Add Grids: https://example.invalid/removed-link

4. **Duvar tipi.** Bir temel duvar tipini seçin, *Edit Type*, *Duplicate*, ad `L01-EXT`. Tipin *Structure*
   özelliğinde *Edit* ile katman düzenleyicisini açın; katmanları dıştan içe 3 cm sıva, **5 cm** yalıtım, 19 cm tuğla
   (çekirdek sınırlarının arasında), 2 cm sıva yapın; her birine işlev ve malzeme verin. Tipin *Width* değeri 29 cm
   olmalı. Bir katmanı 2 mm yapmayı deneyin: BimApp 4 mm'den ince bir katmanı (zar dışında) kabul etmez. *Duplicate*'ten
   sonra BimApp yeni tipi seçili elemana verir ("the new type is assigned to the selected element"): tip seçiciye bakın.
   Create a New Family Type in a Project: https://example.invalid/removed-link
   Wall Type Properties: https://example.invalid/removed-link
   Open the Edit Assembly Dialog for Compound Walls: https://example.invalid/removed-link
   Edit Layers in a Compound Structure: https://example.invalid/removed-link
   Rules for Assigning Layers for Compound Walls: https://example.invalid/removed-link

5. **Duvarlar.** ±0,00 seviyesinin planında duvar aracını seçin, tip `L01-EXT`. Çizmeden önce yüksekliği (üst kısıt)
   +3,00 seviyesine, konum çizgisini *Wall Centerline*'a ayarlayın, zinciri açın; aks kesişimlerine **saat yönünde**
   tıklayarak dört duvarı çizin: A/1 → B/1 → B/2 → A/2 → A/1. Vendor konum çizgisi sayfası: "When you draw a wall
   from left to right, its exterior face (Finish Face: Exterior) is at the top by default." (soldan sağa çizilen
   duvarın dış yüzü varsayılan olarak üsttedir). Bu yüzden saat yönünde çizilen duvarların dış katmanları dışarıda
   kalır; çizerken boşluk tuşu duvarın iç/dış yönünü çevirir. Bir
   duvarı seçip özelliklerine bakın: *Top Constraint* bir seviyeyken *Top Offset* açıktır.
   *Pick Lines* (isteğe bağlı, denetlenmez): *Grid* aracını seçin, *Draw* panelinde *Pick Lines*, "to snap the grid to an existing
   line, such as a wall." (aksı duvar gibi var olan bir çizgiye oturtur). Bir duvara
   tıklayın, aksın nereye düştüğüne bakın. Bu modelin duvarları aksların üstündedir, yeni aks eski bir aksın üstüne
   düşebilir: yakınlaştırın. Sayfa aksın duvarın hangi çizgisine oturduğunu söylemez; bunu siz görürsünüz, bu ders
   bunu öğretmez. Sonra geri alın: "use the keyboard shortcut Ctrl+Z to undo actions one at a
   time." Modelde dört aks kalır.
   Undo an Action: https://example.invalid/removed-link
   Place a Wall: https://example.invalid/removed-link
   Wall Instance Properties: https://example.invalid/removed-link
   About the Wall Location Line: https://example.invalid/removed-link

6. **Döşeme.** ±0,00 seviyesinde mimari döşeme aracıyla, duvarları seçerek (*Pick Walls* varsayılandır) kapalı bir sınır yapın
   ve düzenleme kipini bitirin. BimApp döşeme sınırı kapalı bir döngü olmalıdır.
   Create a Floor: https://example.invalid/removed-link

7. **Kapı.** Kapı aracını seçin. Tip seçicide uygun bir tek kanatlı kapı tipi yoksa bir aile yükleyin. Bir kapı
   tipini çoğaltıp genişliği 90, yüksekliği 210 cm yapın; bunların bu ailede tip mi örnek mi özelliği olduğunu *Type
   Properties* penceresinde görün (aileye göre değişebilir). Kapıyı A aksındaki duvara yerleştirin: duvarda boşluk
   kendiliğinden açılır.
   Load Families: https://example.invalid/removed-link
   Place a Door: https://example.invalid/removed-link
   Doors: https://example.invalid/removed-link

8. **Pencere.** Aynı yolla 120 × 120 cm'lik bir pencere tipi yapın, 2 aksındaki duvara yerleştirin, örnek özelliği
   *Sill Height* 90 cm. *Head Height*'ın 210 cm olduğuna bakın.
   Place a Window: https://example.invalid/removed-link
   Window Instance Properties: https://example.invalid/removed-link

9. **Oda.** ±0,00 seviyesinin planında oda aracını seçin; üst sınır +3,00 seviyesi, öteleme 0; duvarların içine tıklayın. Özelliklerde
   *Number* `1`, *Name* `Salon`. *Area* salt okunurdur ve oda sınırlayan elemanlardan hesaplanır.
   Create a Room: https://example.invalid/removed-link
   Room Instance Properties: https://example.invalid/removed-link
   About Room-Bounding Elements: https://example.invalid/removed-link

10. **Tipi değiştirin.** Bir duvarı seçin, *Edit Type*, katman düzenleyicisinde yalıtımı **8 cm** yapın. Dört duvar
    birden kalınlaşır (*Width* 32 cm). Odanın alanına yeniden bakın.
    Families - Essential Skill: https://example.invalid/removed-link

11. **Bir örneği değiştirin.** B aksındaki duvarı seçin, *Top Constraint*'i referans seviyesi (+3,60) yapın. Yalnız
    o duvar yükselir; tipi aynı kalır.
    Wall Instance Properties: https://example.invalid/removed-link

12. **Bir formül (isteğe bağlı, denetlenmez).** Pencerenin ailesini düzenlemek için açın. Aile düzenleyicisinde
    *Family Types* penceresinde *Add* ile bir aile parametresi ekleyin: ad `L01 Opening Area`, tür alan, *Type*.
    *Formula* sütununa pencerenin genişlik ve yükseklik parametrelerinin çarpımını yazın; adları o pencerede
    göründükleri gibi yazın, çünkü BimApp adlar büyük-küçük harfe duyarlıdır (`Width * Height` gibi). Toplama
    deneyin (`Width + Height`): uzunluk alana yazılamaz. Aileyi projeye geri yükleyin (*Load into Project*).
    Modify Families in a Project: https://example.invalid/removed-link
    Create Family Parameters: https://example.invalid/removed-link
    Use Formulas in the Family Editor: https://example.invalid/removed-link
    Valid Formula Syntax and Abbreviations: https://example.invalid/removed-link
    Troubleshooting: Formulas for Dimensions: https://example.invalid/removed-link
    Load the Current Family into a Project: https://example.invalid/removed-link

13. **IFC4 olarak dışa aktarın.** *File › Export › IFC*. Dosya adı `L01-<adınız>.ifc`. Kurulum (*setup*) olarak
    **IFC4 Design Transfer View**'u seçin. Hazır kurulumlar değiştirilemez; seçenekleri açmak için onu çoğaltın (ya da
    oturum kurulumunu kullanın) ve kurulum seçeneklerinde şunları açın: IFC'nin ortak özellik kümeleri (*Export IFC
    common property sets*) ve temel miktarlar (*Export base quantities*). Dosya türü düz *IFC* olsun (sıkıştırılmış ya
    da XML değil). Dışa aktarın: BimApp hedef klasöre IFC dosyasıyla birlikte bir log dosyası yazar.
    About BimApp and IFC: https://example.invalid/removed-link
    Export a Model to IFC: https://example.invalid/removed-link
    IFC Export Setup Options: https://example.invalid/removed-link

14. **Denetleyin.** Dosyayı denetleyiciye verin (bim.compu.tr'de `app/check/`; ya da depoda
    `node bim/lessons/01-levels-types/check.mjs L01-adiniz.ifc`). Dosya bilgisayarınızdan çıkmaz: denetim
    tarayıcıda ya da sizin makinenizde çalışır.

## Denetleyicinin baktıkları

| Denetim | Geçmek için | Geçmezse en olası neden |
|---|---|---|
| Şema | IFC4 | başka bir IFC sürümü seçildi |
| Katlar | 0,00 ve 3,00 m'de birer kat (±1 cm) | kot yanlış; ya da seviye kat olarak işaretli değil |
| Duvar tipi | adında `L01-EXT` geçen bir tip | tip çoğaltılmadı ya da başka ad verildi |
| Katmanlar | 3 + 8 + 19 + 2 cm (sıra iki yönde de kabul) | 10. adım atlandı (yalıtım 5 cm); katman sayısı farklı |
| Duvar sayısı | bu tipte 4 duvar | bir duvar ikiye bölünmüş, üst üste çizilmiş ya da başka tipte |
| Kapı, pencere | her biri bir boşluğu dolduruyor, boşluk bu tipte bir duvarı oyuyor | eleman duvara barındırılmadı; ya da IFC görünümü boşlukları ayrı yazmıyor |
| Boyutlar (uyarı) | 90 × 210 ve 120 × 120 cm (±1 cm) | tip çoğaltılmadı ya da değerler değişmedi |
| Oda | bir mekan, NetFloorArea 43,32 ile 44,46 m² arası (yalnız GrossFloorArea varsa alınmaz) | temel miktarlar kapalı; alan ayarı duvar ortasına alınmış (48,00 m²); duvarlar akslardan kaymış; bir duvar odayı sınırlamıyor |
| Oda numarası ve adı (uyarı) | numara 1, ad Salon (ya da Living) | ad ya da numara verilmemiş |
| Örnek farkı | tipin bir duvarı 360 cm, diğer üçü 300 cm (±2 cm); Height miktarından ya da duvarın gövdesinden okunur (ikisi de okunamazsa uyarı) | 11. adım atlanmış, ya da tek duvar yerine tip değiştirilmiş |
| Özellik kümesi | duvarlarda Pset_WallCommon | ortak özellik kümeleri kapalı |
| Döşeme (uyarı) | en az bir IfcSlab | döşeme yok ya da dışa aktarılmadı |

Alan bandı neden geniş: oda alanının duvarın hangi yüzünden ölçüldüğü bir ayardır. BimApp varsayılanı duvarın
bitmiş yüzüdür: "By default, BimApp computes the room area using the wall finish as the boundary." Bu, burada 43,62 m²
eder, bim.compu.tr'dekiyle aynı. Bant iç çekirdek yüzlerini de (44,16 m², *At wall core layer*) yuvarlama payıyla
kapsar; *At wall center* (48,00 m²) geçmez ve denetleyici bunu söyler.
Change the Room Area Boundary Location: https://example.invalid/removed-link
