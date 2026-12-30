---
lesson: 16-openbim-ifc
kind: tutorial
lang: tr
title: "Kendi IFC'nizin içine bakmak, sonra başka bir kaynaktan gelen bir IFC'ye"
objectives: [K19.a, K19.b, K19.c]
terms: [ifc, spatial-structure, type, material, property-set, quantity-set]
minutes: 45
tool: bim.compu.tr
---

# Kendi IFC'nizin içine bakmak, sonra başka bir kaynaktan gelen bir IFC'ye

Bu derste küçük bir modeli IFC (*Industry Foundation Classes*) olarak verir ve aracın **IFC inceleyici**siyle içini
okursunuz: dosyanın şeması, projeden elemanlara uzanan ağaç, yani mekânsal yapı (*spatial structure*), her varlıktan
kaç tane olduğu, bir duvarın GlobalId'si, tipi (*type*), malzemesi (*material*), özellik setleri (*property set*) ve
miktar setleri (*quantity set*). Sonra modeli değiştirip yeniden verir, aynı duvarın GlobalId'sinin değişmediğini
görürsünüz. En sonda buildingSMART'ın yayımladığı açık lisanslı bir örnek dosyayı (IFC 4.3) açar ve kendi dosyanızla
karşılaştırırsınız.

İnceleyici salt okunurdur: açtığınız dosya projeye bir şey eklemez, geri alma geçmişine adım yazmaz. Dosya
bilgisayarınızdan çıkmaz.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi; adım 6 için internet bağlantısı. Süre: yaklaşık 45 dakika.

## 1. Küçük bir model

1. **Dosya menüsü** › **Yeni proje**.
2. **Kat 0** planında **Duvar ▸ Dikdörtgen**: (0, 0), sonra (800, 500) noktasına tıklayın.
3. **Kapı**: alt duvara, x ≈ 300'e tıklayın. **Pencere**: sağ duvarın ortasına tıklayın.
4. **Mahal**: dört duvarın içine tıklayın. Esc.

## 2. IFC'yi verin ve inceleyicide açın

1. **Dosya menüsü** › **IFC indir**. Tarayıcı bir `.ifc` dosyası indirir.
2. **Dosya menüsü** › **IFC dosyası aç ve incele…**. İnceleyici açılır ve dosya seçme penceresi gelir; indirdiğiniz
   dosyayı seçin. (Ctrl K ile komut aramasına `IFC incele` yazmak da aynı yere götürür. Dosyayı inceleyicinin
   üstüne sürükleyip bırakabilirsiniz.)
3. İnceleyicinin üst satırında dosyanın adı ve şeması yazar: `IFC4`. Aracımız bugün IFC4 yazar.

## 3. Dosyanın başlığı ve ağacı

1. Sol sütunda **Dosya** sekmesine geçin. **Şema (FILE_SCHEMA)** `IFC4`'tür; **Birimler** metre, metrekare,
   metreküptür. Bunlar dosyanın başındaki başlıktan ve projenin birim atamasından okunur.
2. **Yapı** sekmesine dönün. Ağaç şöyle iner: `IfcProject` (projenizin adı) › `IfcSite` (Arazi) › `IfcBuilding` (Bina)
   › `IfcBuildingStorey` (Kat 0 ve Kat 1). Kat 0'ın altında dört `IfcWall`, bir `IfcDoor`, bir `IfcWindow` ve bir
   `IfcSpace` (mahaliniz) vardır.
3. **Sayılar** sekmesine geçin. GlobalId'si olan her varlık türü sayısıyla listelenir: 4 `IfcWall`, 1 `IfcDoor`,
   1 `IfcWindow`, 2 `IfcOpeningElement`. İlişkiler de (`IfcRelAggregates`, `IfcRelContainedInSpatialStructure`) birer
   varlıktır ve sayılır. Bir satıra tıklarsanız yalnız o türdekiler listelenir; **Ağaca dön** ile geri gelin.

## 4. Bir duvarın verisi

1. **Yapı** sekmesinde dört duvardan birine tıklayın. 3B'de yeşil olur; sağ sütun onun verisini gösterir.
2. Başlığın altındaki 22 karakterlik kod duvarın GlobalId'sidir. İlk altı karakterini bir kenara yazın.
3. **Tip**: duvarın tip nesnesi (`IfcWallType`), aracın "Aile: Tip" adıyla. **Malzeme**: katmanları ve kalınlıkları.
   **Bulunduğu yer**: Kat 0. **Boşlukları**: kapının ya da pencerenin oyduğu boşluk (alt ya da sağ duvarsa).
4. **Özellik setleri**: `Pset_WallCommon` ve aracın kendi parametreleri (`compu_Parameters`). Bir setin yanında
   "tipten" yazıyorsa o set tipe aittir ve bu tipteki bütün duvarlar onu paylaşır. Burada `Pset_WallCommon` tiptendir;
   `compu_Parameters` hem duvarın kendisinde hem tipte vardır.
5. **Miktarlar**: duvarda "Miktar seti yok." yazar; aracımız duvara miktar seti yazmaz. Ağaçta mahale tıklayın:
   onun `Qto_SpaceBaseQuantities` setinde alanı, çevresi, hacmi ve yüksekliği vardır.
6. **Öznitelikler** satırını açın: duvarın dosyadaki değerleri sırasıyla (1 GlobalId, 3 Name, 6 ObjectPlacement…).
   Adını bilmediğimiz bir sıranın yalnız numarası yazar.
7. 3B'de pencereye tıklayın: sağ sütun pencereye geçer, ağaçta da işaretlenir. **3B'de** satırı alt ve sağ duvar
   için "kısmen çizildi · Boşlukları oyulmadan çizildi" der: inceleyici boşlukları duvardan oymaz ve bunu söyler.

## 5. GlobalId bir dışa aktarımdan ötekine kalır

1. İnceleyiciyi kapatın (×). Üst duvara, x ≈ 500'e bir **Kapı** daha koyun.
2. **Dosya menüsü** › **IFC indir** ile yeni dosyayı indirin; **IFC dosyası aç ve incele…** ile onu açın.
3. Adım 4'te seçtiğiniz duvarı bulun: GlobalId'sinin ilk altı karakteri aynıdır. **Sayılar**'da artık 2 `IfcDoor`
   vardır; yeni kapının GlobalId'si kendinedir.
4. Sağ sütunda "Bu GlobalId açık projede de var." yazar. **Projede seç**: inceleyici kapanır ve o duvar planda seçili
   olur. Proje değişmedi: geri alma geçmişine yeni adım yazılmadı.

## 6. Başka bir kaynaktan gelen bir dosya

1. Tarayıcıda github.com/buildingSMART/Sample-Test-Files deposunu açın; `IFC 4.3.2.0 (IFC 4.3 ADD2)` › `Simple-Scene`
   klasöründen `Building-Architecture.ifc` dosyasını indirin. buildingSMART'ın örnek dosyasıdır; deponun lisansı
   CC BY 4.0'dır (atıf: © buildingSMART International Ltd.).
2. **IFC dosyası aç ve incele…** › dosyayı seçin. Üst satır `IFC 4.3 (IFC4X3_ADD2)` der.
3. Kendi dosyanızla karşılaştırın:
   - **Dosya** sekmesinde **Birimler** milimetredir (sizinki metre). Aynı duvar boyu iki dosyada farklı sayılarla
     yazılır; okuyucu birimi dosyadan okur.
   - **Sayılar**'da sizin dosyanızda olmayan türler vardır: `IfcSpatialZone`, `IfcEarthworksFill`. Bu ikincisi IFC 4.3
     belgelerinde olan bir varlıktır; aynı sahnenin IFC4 dosyasında aynı kum tabakası (aynı GlobalId'yle)
     `IfcBuildingElementProxy` olarak yazılmıştır.
   - Ağaçta `IfcSite` içinde bir `IfcSite` daha vardır: dosyayı yazan, araziyi iki parçaya ayırmış. Ağaç kurallarla
     kurulur; ne kadar derin olacağını dosyayı yazan seçer.
   - Bir duvara tıklayın: bu dosyada duvarın **Miktarlar**'ında `Qto_WallBaseQuantities` (uzunluk, genişlik, alan,
     hacim) vardır. Hangi setlerin yazılacağı yazan programa ve dışa aktarma ayarına bağlıdır.
4. Alt satırda "14 çizildi · 0 kısmen · 0 çizilmedi" yazar ve 3B'nin sağ üstünde "Her şekil çizildi" görünür. Modelin
   yanındaki küçük kutu, dosyanın kendi koordinat işaretidir (`IfcBuildingElementProxy`); uzaktaki ikinci işaret
   coğrafi konum içindir.

## 7. Kendinizi denetleyin

- [ ] Kendi dosyanızın şemasını ve birimini, örnek dosyanınkini söyleyebiliyorum (IFC4, metre; IFC 4.3, milimetre).
- [ ] Ağacın basamaklarını adlarıyla sayabiliyorum: proje, arazi, bina, kat, mahal ve elemanlar.
- [ ] Bir duvarın GlobalId'sini, tipini, malzemesini ve özellik setlerini buldum; tipten gelen seti ayırdım.
- [ ] Modeli değiştirip yeniden verdim; aynı duvarın GlobalId'si değişmedi, yeni kapının kendi GlobalId'si oldu.
- [ ] İnceleyicinin neyi çizemediğini nereden okuyacağımı biliyorum (alt satır, **Eksik çizilenler**, **3B'de** satırı).
