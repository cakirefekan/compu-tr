---
lesson: 01-levels-types
kind: tutorial
lang: tr
title: "Kotlar, akslar ve tipler: iki seviyeli küçük bir ev kabuğu"
objectives: [2.1.a, 2.1.b, 1.5.a, 1.5.b, 1.1.a, 1.1.b, 2.4.c, 1.3.a, 1.3.d, 1.2.a, 1.2.b, 1.7.a, 1.7.b, 1.7.c]
minutes: 60
tool: bim.compu.tr
---

# Kotlar, akslar ve tipler: iki seviyeli küçük bir ev kabuğu

Bu derste bim.compu.tr'de 8 × 6 metrelik, tek odalı küçük bir ev kabuğu kuracaksınız: iki kat seviyesi, dört aks,
katmanlı bir dış duvar tipi, dört duvar, bir döşeme, bir kapı, bir pencere ve bir oda. Sonra **bir tipi** değiştirip
dört duvarın birden değiştiğini, **bir örneği** değiştirip yalnız bir duvarın değiştiğini göreceksiniz. En sonda bir
formül yazacaksınız.

Ders boyunca aynı ölçüleri kullanın: ayna görevi (5-ayna-gorevi.md) aynı modeli başka bir BIM programında kurdurur ve
dosyayı bu ölçülere göre denetler.

Gereken: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık bir saat.

## 1. Yeni proje ve birimler

1. Üst çubukta **Yeni** ile yeni bir proje açın. Hiçbir şey seçili değilken sağdaki özellikler paneli projeyi
   gösterir: **Proje adı**'nı `L01 Ev` yapın.
2. **Uzunluk birimi**'ni **cm** yapın. Birim yalnız gösterimi ve giriş biçimini değiştirir; araç ölçüleri içeride hep
   aynı biçimde saklar.

Yeni bir projede iki seviye hazır gelir: **Kat 0** (±0) ve **Kat 1** (+300 cm).

> **BimApp bunun adı…** *Project Units* (Manage sekmesi). Birim ayarı BimApp de gösterimi değiştirir.
> https://example.invalid/removed-link

## 2. Seviyeler: bir tane daha, planı olmadan

1. Üst çubukta **Katlar ve akslar**'ı açın (ya da soldaki proje ağacında **Kat planları**'nın yanındaki
   **Düzenle**'yi).
2. **Kat 0** ve **Kat 1**'in **Kot**'larını okuyun: 0 ve 300.
3. **Kat seviyesi ekle**. Yeni bir satır çıkar; onda **Ad**'ı `Parapet`, **Kot**'u `360` yapın, **Bina katı** ve
   **Planı var** kutularını **kapatın**. Bu bir referans seviyesidir: elemanlar ona bağlanabilir, ama kendi kat planı
   yoktur ve IFC'ye kat olarak yazılmaz. **Kapat**.
4. Proje ağacında **Parapet**'in **Kat planları** listesinde görünmediğine bakın.

> **BimApp bunun adı…** *Level*. Seviyeler BimApp bir kesit ya da görünüş görünümünde çizilir; yeni bir seviyenin
> planı varsayılan olarak yapılır (*Make Plan View*) ve bu kutu kapatılırsa seviye "non-story" ya da referans
> seviyesi sayılır. Kotu, seviyenin *Elevation* özelliğidir; *Building Story* işareti işlevsel bir katı belirtir.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 3. Akslar

1. **Kat planları** altında **Kat 0**'a tıklayıp planını açın. Araç şeridinden **Aks**'ı seçin. (Alttaki durum
   çubuğu imlecin yerini gösterir; tıklamalar 5 cm'ye yakalanır.)
2. Dikey bir aks çizin: (0, −100)'den (0, 700)'e. Araç ona **1** adını verir.
3. İkinci dikey aksı (800, −100)'den (800, 700)'e çizin: araç kendiliğinden **2** der.
4. Yatay bir aks çizin: (−100, 0)'dan (900, 0)'a. Araç **3** der. Aksı seçin, sağdaki özelliklerde **Ad**'ı `A`
   yapın.
5. Son aksı (−100, 600)'dan (900, 600)'e çizin: araç bu kez **B** der, çünkü bir sonraki ad son verilen adın
   devamıdır (1 → 2, A → B).

Akslar bütün planlarda görünür.

> **BimApp bunun adı…** *Grid*. BimApp de akslara kendiliğinden numara verir; numarayı değiştirmek için balondaki
> numaraya tıklanır.
> https://example.invalid/removed-link

## 4. Bir duvar tipi: çoğaltmak ve katmanlar

Duvar çizmeden önce tipini hazırlayın. Tip, bir ailenin adlandırılmış bir çeşididir; aynı tipteki bütün duvarlar
tipin değerlerini paylaşır.

1. Proje ağacında **Aileler ve tipler** altında **Duvar**'ı açın: **Duvar** ailesinin **Tuğla 19 + sıva 2+2** tipi
   vardır. Yanındaki **…** düğmesine basın: **Tip düzenleyici** açılır.
2. **Çoğalt**, **Yeni tipin adı** olarak `L01-EXT` yazın, **Tamam**. (Ad dile bağlı olmasın diye bir koddur; ayna
   görevi de aynı adı ister.)
3. **Katmanlar** sekmesinde katman tablosunu dıştan içe şöyle yapın (ilk sıva katmanını değiştirin, yalıtım için
   **Katman ekle** ve onu **Yukarı** / **Aşağı** ile yerine taşıyın):

   | # | İşlev | Malzeme | Kalınlık | Çekirdek |
   |---|---|---|---|---|
   | 1 | Kaplama 2 | Sıva | 3 cm | |
   | 2 | Isı / hava | Yalıtım | 5 cm | |
   | 3 | Taşıyıcı | Tuğla | 19 cm | ✓ |
   | 4 | Kaplama 1 | Sıva | 2 cm | |

4. Tablonun altında **Toplam kalınlık** 29 cm'dir; **Tip parametreleri** sekmesinde **Genişlik** 29 cm'dir ve
   yazılamaz: katmanların toplamıdır.
5. **Uygula**.

Bir şeyi bilerek bozun: yalıtımın kalınlığını `0,2` yapın. Düzenleyici kaydetmeyi reddeder: zar (membran) dışındaki
bir katman en az 0,4 cm olmalıdır. Taşıyıcı katmanı çekirdekten çıkarmayı da deneyin: çekirdek boş olamaz. Sonra
geri alın.

> **BimApp bunun adı…** Tip çoğaltmak: elemanı seçip *Edit Type*, *Type Properties* penceresinde *Duplicate*, ad.
> Katmanlar duvar tipinin *Structure* özelliğindedir (*Edit* ile *Edit Assembly* penceresi açılır); orada katman
> eklenir, yukarı aşağı taşınır, işlevi, malzemesi ve kalınlığı verilir. Çekirdek iki *Core Boundary* satırının
> arasındaki katmanlardır. BimApp kuralları: çekirdekteki bir katmanın kalınlığı sıfırdan büyük olmalı, zar katmanı
> kalınlık almaz, diğer katmanlar 4 mm'den ince olamaz. BimApp *Duplicate*'ten sonra "the new type is assigned to
> the selected element" (yeni tip seçili elemana verilir); bu araç da öyle yapar: ailenin elemanları seçiliyse **Yeni
> tipi seçili elemanlara ver** işaretli gelir; tiplerini korumak için işareti kaldırabilirsiniz.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 5. Duvarlar

1. **Kat 0** planında araç şeridinden **Duvar**'ı, **Çizgi** kipini ve planın üstündeki **Tip** seçicide **Duvar:
   L01-EXT**'i seçin. Yeni duvarın **Alt seviye**'si planın seviyesi, **Üst seviye**'si bir üstteki seviyedir (Kat 1);
   **Konum çizgisi** *Duvar ortası*'dır.
2. Aks kesişimlerine planda gördüğünüz gibi **saat yönünde** tıklayın: A/1 → B/1 → B/2 → A/2 → A/1. Her tıklama
   sonraki duvarı son noktadan başlatır; ilk noktaya yeniden tıklamak zinciri kapatır. Dört duvar olur; köşeler
   birleşir. Neden saat yönü: araç duvarın dış yüzünü çizdiğiniz yönün soluna koyar; saat yönünde çizilen duvarların
   dış katmanları (3 cm sıva ve yalıtım) dışarıda kalır.
3. Bir duvarı seçin. Özellikler panelinde iki ayrı blok görürsünüz: **Tip parametreleri** (burada değişmez; "Bu tipte
   eleman: 4" yazar) ve **Örnek parametreleri** (yalnız bu duvar). **Serbest yükseklik** 300 cm'dir ve yazılamaz,
   çünkü üst seviye verilmiştir: yükseklik Kat 1'in kotundan çıkar.

Konum çizgisini değiştirip görün: bir duvarı seçip **Konum çizgisi**'ni *Dış bitmiş yüz* yapın. Çizilen çizgi yerinde
kalır, duvar ona göre kayar. Sonra *Duvar ortası*'na geri alın.

> **BimApp bunun adı…** Duvar örnek özellikleri *Base Constraint*, *Base Offset*, *Top Constraint*, *Top Offset*,
> *Unconnected Height*; *Top Offset* yalnız üst kısıt bir seviyeyken açıktır. *Location Line*'ın altı seçeneği vardır,
> varsayılanı *Wall Centerline*'dır; duvar ters çevrilince konum çizgisi eksen olur. Çizerken *Options Bar*'da
> *Height*, *Location Line* ve *Chain* vardır. BimApp dış yüzü aynı biçimde koyar: "When you draw a wall from left to
> right, its exterior face (Finish Face: Exterior) is at the top by default." (soldan sağa çizilen duvarın dış yüzü
> varsayılan olarak üsttedir).
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 6. Döşeme

1. **Kat 0** planında **Döşeme**'yi, **Duvarlardan** kipini ve **Döşeme: Betonarme 15 + şap** tipini seçin.
2. Dört duvardan birine tıklayın: araç oradan kapalı duvar halkasını izler ve döşemeyi hemen yapar. (Duvarlar bir
   halka kapatmıyorsa "Çizim kapalı bir döngü değil" der; duvarlar tek tek de seçilip **Bitir** ile bitirilebilir.)

> **BimApp bunun adı…** *Floor*. BimApp sınır çizerken *Pick Walls* varsayılan olarak etkindir; sınır kapalı bir
> döngü olmalıdır; *Finish Edit Mode* ile biter. Döşemenin üst yüzü *Level* ve *Height Offset from Level* ile verilir.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 7. Kapı ve pencere

1. **Kapı**'yı seçin, tip **Tek kanatlı kapı: 90 × 210 cm**. A aksındaki duvarın üstüne gelin: kapının ana hattı
   duvarda görünür. Ortaya yakın tıklayın: kapı duvarda boşluk açar. Kanadın açılış yönünü **Yönü çevir** ve **Kanadı
   çevir** ile değiştirin.
2. Pencere için önce tip: proje ağacında **Pencere** altında, **Sabit pencere** ailesinin **120 × 150 cm** tipinin
   yanındaki **…**'ya basın. **Çoğalt**, ad `120 × 120`, **Tamam**; **Tip parametreleri**'nde **Yükseklik** 120 cm;
   **Uygula**.
3. **Pencere**'yi seçin, tip **Sabit pencere: 120 × 120**, 2 aksındaki duvara yerleştirin. Örnek parametrelerinde
   **Denizlik yüksekliği** 90 cm olsun. **Lento yüksekliği** yazılamaz: 90 + 120 = 210 cm, kapının üstüyle aynı.
4. Duvarı taşımayı deneyin: duvarı seçin, **Taşı**, bir başlangıç ve bir hedef noktasına tıklayın. Pencere duvarla
   birlikte gider. Sonra **Geri al** (Ctrl+Z).

> **BimApp bunun adı…** *Door*, *Window*. BimApp de kapı duvara yerleştirilince duvarda kendiliğinden bir boşluk
> açılır. Kapıyı yerleştirirken boşluk tuşu menteşe yönünü çevirir. Pencerenin *Sill Height* ve *Head Height*
> özellikleri yerleştirildiği seviyeye göredir ve örnek özellikleridir.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 8. Oda

1. Odayı yerleştirmek için araç şeridinden **Mahal**'i seçin, duvarların içine tıklayın. Mahal, çevresindeki onu
   sınırlayan elemanlardan (burada dört duvar) kendi sınırını bulur.
2. **Ad**'ı `Salon` yapın; **Numara** zaten `1`'dir.
3. **Alan**'ı okuyun: yaklaşık **44,02 m²**. Duvarlar akslara ortalarından oturduğu için iç bitmiş yüzleri arası
   (800 − 29) × (600 − 29) cm'dir. Alan yazılamaz.
4. Bir duvarı seçip **Mahali sınırlar** kutusunu kapatın: mahalin uyarısı "Mahal kapalı değil" der. Geri açın.

> **BimApp bunun adı…** *Room*. BimApp oda *Room* aracıyla bir planda tıklanarak yerleştirilir; *Options Bar*'da
> *Upper Limit* ve *Offset* vardır. Odanın *Area* değeri oda sınırlayan elemanlardan hesaplanır ve salt okunurdur.
> Duvarların *Room Bounding* özelliği seçiliyse duvar oda sınırının parçasıdır. BimApp de alanı varsayılan olarak
> duvarın bitmiş yüzünden ölçer: "By default, BimApp computes the room area using the wall finish as the boundary."
> (*Area and Volume Computations* ayarı sınırı duvar ortasına ya da çekirdeğe taşıyabilir.)
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 9. Bir tip parametresini değiştirin: dört duvar birden

1. Bir duvarı seçin, **Tipi düzenle** (**Tip parametreleri** bloğunun altında).
2. **Katmanlar**'da yalıtım katmanını **5 cm'den 8 cm'ye** çıkarın. Düzenleyicinin altında **Değişecek eleman: 4**
   yazar.
3. **Uygula**. Dört duvar birden kalınlaşır (Genişlik 32 cm), pencere ve kapı yerinde kalır.
4. Odanın alanına bakın: kendiliğinden **43,62 m²** oldu, çünkü duvarların iç yüzleri içeri kaydı
   ((800 − 32) × (600 − 32) cm).

Bir tipin değeri o tipteki **bütün** örnekleri değiştirir. Bu ders boyunca en önemli cümle budur.

> **BimApp bunun adı…** *Type Properties*. BimApp de tip özellikleri o tipin bütün örneklerine uygulanır; örnek
> özelliklerindeki bir değişiklik yalnız o örneği etkiler. *Edit Type* düğmesi tipin özelliklerini açar.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 10. Bir örneği değiştirin: yalnız bir duvar

1. B aksındaki duvarı seçin.
2. **Örnek parametreleri**'nde **Üst seviye**'yi **Parapet** yapın. Yalnız bu duvar 360 cm'ye yükselir; diğer üçü 300
   cm'de kalır. Tip değişmedi: dört duvar hâlâ **L01-EXT**.
3. Şimdi **Katlar ve akslar**'da **Parapet**'in **Kot**'unu 380 yapın: o duvar onunla birlikte yükselir. Kotu 360'a geri
   alın.

Burada iki fikir var: yükseklik bir **örnek** değeridir (her duvarın kendi kısıtı), ve bir eleman bir seviyeye
bağlıysa seviye değişince eleman da değişir.

## 11. Bir formül

Formüller bir ailenin parametrelerinde durur. Pencere ailesine pencerenin boşluk alanını hesaplayan bir parametre
ekleyin.

1. Proje ağacında **Pencere** altında **Sabit pencere**'nin bir tipinin yanındaki **…**'ya basın; **Tip
   düzenleyici**'de **Aile parametreleri ve formüller** sekmesini açın.
2. **Yeni aile parametresi** altında: **Parametre** `Boşluk Alanı`, **Tür** **Alan**, **Tip / örnek** **Tip**.
3. **Formül** olarak önce bilerek yanlış yazın: `Genişlik + Yükseklik`, **Ekle**'ye basın. Düzenleyici "Sonuç bu
   parametrenin türüne uymuyor" diyerek reddeder: iki uzunluğun toplamı bir uzunluktur, alana yazılamaz.
4. Bunu da deneyin: `Genişlik * Yükseklik + 10`. Yine olmaz ("Birimler uymuyor"): alana birimsiz bir sayı eklenemez. Bu araç birimsiz bir
   sayının birimini **tahmin etmez**; sabitlere birim yazın (`10 cm` gibi). Burada sabit hiç gerekmez.
5. Doğrusu: `Genişlik * Yükseklik`, **Ekle**, sonra **Uygula**.
6. Pencerenin **Tip parametreleri**'nde **Boşluk Alanı**'nın yanında ƒ işaretiyle **1,44 m²** görünür. **120 × 150 cm**
   tipine bakın: 1,80 m². Formül ailededir, bu yüzden ailenin her tipinde çalışır.

Formüllerde ondalık ayıracı noktadır (`1.5 m`), çünkü virgül fonksiyonların bağımsız değişkenlerini ayırır.

> **BimApp bunun adı…** *Family Types* penceresi (aile düzenleyicisinde): *Add* ile bir aile parametresi eklenir ve
> *Instance* ya da *Type* olduğu seçilir; formül *Formula* sütununa yazılır. BimApp parametre adları formüllerde
> büyük-küçük harfe duyarlıdır. Toplamada iki tarafın birim türü aynı olmalıdır; çarpımın birimi girdilerin birimlerinin
> çarpımıdır. BimApp birimsiz bir sayının birimini formül tutsun diye tahmin eder ve Vendor her sabite birim yazmayı
> önerir; bu araç tahmin etmez, birimsiz sayıyı reddeder.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 12. Kaydedin ve IFC4 olarak dışa aktarın

1. **Kaydet**: proje bir `.json` dosyası olarak iner.
2. **IFC indir**: model IFC4 olarak iner. Katlar (Kat 0, Kat 1), duvar tipi katmanlarıyla, dört duvar, kapı ve pencere
   boşluklarıyla, oda alanıyla dosyadadır.

## Ne öğrendiniz

- Seviyeler kotları taşır; elemanlar seviyelere bağlanır, seviye değişince onlar da değişir. Planı olmayan bir
  referans seviyesi de kısıt olabilir.
- Akslar adlarını sırayla alır; ad değiştirilebilir.
- Bir eleman **kategori › aile › tip › örnek** zincirinde durur. Tipin değeri bütün örnekleri değiştirir, örneğin
  değeri yalnız onu.
- Katmanlı bir tipin genişliği katmanlarından gelir; katmanların kuralları vardır.
- Kapı ve pencere duvara barınır ve onda boşluk açar; oda sınırını çevresindeki elemanlardan bulur.
- Formüller ailenin parametrelerinde durur ve birimleri denetlenir.

Sıradaki: kısa bir yol tarifi (2-nasil-yapilir.md), başvuru (3-basvuru.md), neden böyle olduğu (4-aciklama.md) ve aynı
modeli BimApp kurduğunuz ayna görevi (5-ayna-gorevi.md).
