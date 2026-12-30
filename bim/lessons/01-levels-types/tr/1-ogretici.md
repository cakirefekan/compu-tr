---
lesson: 01-levels-types
kind: tutorial
lang: tr
title: "Kotlar, akslar ve tipler: iki seviyeli küçük bir ev kabuğu"
objectives: [K09.a, K09.b, K05.a, K05.b, K01.a, K01.b, K12.c, K03.a, K03.d, K02.a, K02.b, K07.a, K07.b, K07.c]
terms: [level, level-elevation, grid, project-information, family, type, instance, type-parameter, instance-parameter, wall, wall-type, layer, location-line, floor, door, window, room, formula, material, duplicate-type]
minutes: 60
tool: bim.compu.tr
---

# Kotlar, akslar ve tipler: iki seviyeli küçük bir ev kabuğu

Bu derste bim.compu.tr'de 8 × 6 metrelik, tek odalı küçük bir ev kabuğu kuracaksınız: iki kat seviyesi (*level*), dört aks (*grid line*),
katmanlı (*layer*) bir dış duvar tipi (*wall type*), dört duvar (*wall*), bir döşeme (*floor*), bir kapı (*door*), bir pencere (*window*) ve bir oda. Sonra **bir tipi** (*type*) değiştirip
dört duvarın birden değiştiğini, **bir örneği** (*instance*) değiştirip yalnız bir duvarın değiştiğini göreceksiniz. En sonda bir
formül (*formula*) yazacaksınız.

Ders boyunca aynı ölçüleri kullanın: en sonda modeli dışa aktaracaksınız ve ders dosyası denetimi dosyayı bu
ölçülerle karşılaştırır.

Gereken: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık bir saat.

## 1. Yeni proje ve birimler

1. **Dosya menüsü**'nde (üstte proje adına tıklayın) **Yeni proje** ile yeni bir proje açın. Aynı menüde
   **Proje bilgileri…** (*project information*): **Proje adı**'nı `L01 Ev` yapın.
2. **Uzunluk birimi**'ni **cm** yapın. Birim yalnız gösterimi ve giriş biçimini değiştirir; araç ölçüleri içeride hep
   aynı biçimde saklar.

Yeni bir projede iki seviye hazır gelir: **Kat 0** (±0) ve **Kat 1** (+300 cm).

## 2. Seviyeler: bir tane daha, planı olmadan

1. **Dosya menüsü**'nde (üstte proje adına tıklayın) **Katlar ve akslar…**'ı açın (ya da Proje panelinin altındaki
   **Katlar ve akslar…**'ı).
2. **Kat 0** ve **Kat 1**'in **Kot**'larını (*elevation*) okuyun: 0 ve 300.
3. **Kat seviyesi ekle**. Yeni bir satır çıkar; onda **Ad**'ı `Parapet`, **Kot**'u `360` yapın, **Bina katı** ve
   **Planı var** kutularını **kapatın**. Bu bir referans seviyesidir: elemanlar ona bağlanabilir, ama kendi kat planı
   yoktur ve IFC'ye kat olarak yazılmaz. **Kapat**.
4. Proje panelinde **Parapet**'in **Kat planları** listesinde görünmediğine bakın.

## 3. Akslar

1. **Kat planları** altında **Kat 0**'a tıklayıp planını açın. **Aks**'ı seçin: sol rayın en altındaki **Tümü**'nde (ya da 0 tuşu), **Model** grubunda. (Alttaki durum
   çubuğu imlecin yerini gösterir; tıklamalar 5 cm'ye yakalanır.)
2. Dikey bir aks çizin: (0, −100)'den (0, 700)'e. Araç ona **1** adını verir.
3. İkinci dikey aksı (800, −100)'den (800, 700)'e çizin: araç kendiliğinden **2** der.
4. Yatay bir aks çizin: (−100, 0)'dan (900, 0)'a. Araç **3** der. Aksı seçin, sağdaki özelliklerde **Ad**'ı `A`
   yapın.
5. Son aksı (−100, 600)'dan (900, 600)'e çizin: araç bu kez **B** der, çünkü bir sonraki ad son verilen adın
   devamıdır (1 → 2, A → B).

Akslar bütün planlarda görünür.

## 4. Bir duvar tipi: çoğaltmak ve katmanlar

Duvar çizmeden önce tipini hazırlayın. Tip, bir ailenin (*family*) adlandırılmış bir çeşididir; aynı tipteki bütün duvarlar
tipin değerlerini (*type parameter*) paylaşır.

1. Proje panelinde **Aileler ve tipler** altında **Duvar**'ı açın: **Duvar** ailesinin **Tuğla 19 + sıva 2+2** tipi
   vardır. Yanındaki **…** düğmesine basın: **Tip düzenleyici** açılır.
2. **Çoğalt** (*duplicate type*), **Yeni tipin adı** olarak `L01-EXT` yazın, **Tamam**. (Ad dile bağlı olmasın diye bir koddur; dosya
   denetimi bu adı arar.)
3. **Katmanlar** sekmesinde katman tablosunu dıştan içe şöyle yapın (ilk sıva katmanını değiştirin, yalıtım için
   **Katman ekle** ve onu **Yukarı** / **Aşağı** ile yerine taşıyın):

   | # | İşlev | Malzeme (*material*) | Kalınlık | Çekirdek |
   |---|---|---|---|---|
   | 1 | Kaplama 2 | Sıva | 3 cm | |
   | 2 | Isı / hava | Yalıtım | 5 cm | |
   | 3 | Taşıyıcı | Tuğla | 19 cm | ✓ |
   | 4 | Kaplama 1 | Sıva | 2 cm | |

4. Tablonun altında **Toplam kalınlık** 29 cm'dir; **Tipin değerleri** sekmesinde **Genişlik** 29 cm'dir ve
   yazılamaz: katmanların toplamıdır.
5. **Uygula**.

Ailenin elemanları seçiliyse **Çoğalt**'tan sonra **Yeni tipi seçili elemanlara ver** işaretli gelir; tiplerini
korumak için işareti kaldırın. Burada henüz duvar çizilmedi, bu yüzden bir şey değişmez.

Bir şeyi bilerek bozun: yalıtımın kalınlığını `0,2` yapın. Düzenleyici kaydetmeyi reddeder: zar (membran) dışındaki
bir katman en az 0,4 cm olmalıdır. Taşıyıcı katmanı çekirdekten çıkarmayı da deneyin: çekirdek boş olamaz. Sonra
geri alın.

## 5. Duvarlar

1. **Kat 0** planında sol raydan **Duvar**'ı, **Çizgi** kipini ve çizimin altındaki araç seçeneklerinde **Tip** seçicide **Duvar:
   L01-EXT**'i seçin. Yeni duvarın **Alt seviye**'si planın seviyesi, **Üst seviye**'si bir üstteki seviyedir (Kat 1);
   **Konum çizgisi** (*location line*) *Duvar ortası*'dır.
2. Aks kesişimlerine planda gördüğünüz gibi **saat yönünde** tıklayın: A/1 → B/1 → B/2 → A/2 → A/1. Her tıklama
   sonraki duvarı son noktadan başlatır; ilk noktaya yeniden tıklamak zinciri kapatır. Dört duvar olur; köşeler
   birleşir. Neden saat yönü: araç duvarın dış yüzünü çizdiğiniz yönün soluna koyar; saat yönünde çizilen duvarların
   dış katmanları (3 cm sıva ve yalıtım) dışarıda kalır.
3. Bir duvarı seçin. Özellikler panelinde iki ayrı blok görürsünüz: **Tipin değerleri** (burada değişmez; "Bu tipte
   eleman: 4" yazar) ve **Bu elemanın değerleri** (*instance parameter*) (yalnız bu duvar). **Serbest yükseklik** 300 cm'dir ve yazılamaz,
   çünkü üst seviye verilmiştir: yükseklik Kat 1'in kotundan çıkar.

Konum çizgisini değiştirip görün: bir duvarı seçip **Konum çizgisi**'ni *Dış bitmiş yüz* yapın. Çizilen çizgi yerinde
kalır, duvar ona göre kayar. Sonra *Duvar ortası*'na geri alın.

## 6. Döşeme

1. **Kat 0** planında **Döşeme**'yi, **Duvarlardan** kipini ve **Döşeme: Betonarme 15 + şap** tipini seçin.
2. Dört duvardan birine tıklayın: araç oradan kapalı duvar halkasını izler ve döşemeyi hemen yapar. (Duvarlar bir
   halka kapatmıyorsa "Çizim kapalı bir döngü değil" der; duvarlar tek tek de seçilip **Bitir** ile bitirilebilir.)

## 7. Kapı ve pencere

1. **Kapı**'yı seçin, tip **Tek kanatlı kapı: 90 × 210 cm**. A aksındaki duvarın üstüne gelin: kapının ana hattı
   duvarda görünür. Ortaya yakın tıklayın: kapı duvarda boşluk açar. Kanadın açılış yönünü **Yönü çevir** ve **Kanadı
   çevir** ile değiştirin.
2. Pencere için önce tip: Proje panelinde **Aileler ve tipler** › **Pencere** altında, **Sabit pencere** ailesinin **120 × 150 cm** tipinin
   yanındaki **…**'ya basın. **Çoğalt**, ad `120 × 120`, **Tamam**; **Tipin değerleri**'nde **Yükseklik** 120 cm;
   **Uygula**.
3. **Pencere**'yi seçin, tip **Sabit pencere: 120 × 120**, 2 aksındaki duvara yerleştirin. Bu elemanın değerlerinde
   **Denizlik yüksekliği** 90 cm olsun. **Lento yüksekliği** yazılamaz: 90 + 120 = 210 cm, kapının üstüyle aynı.
4. Duvarı taşımayı deneyin: duvarı seçin, **Taşı**, bir başlangıç ve bir hedef noktasına tıklayın. Pencere duvarla
   birlikte gider. Sonra **Geri al** (Ctrl+Z).

## 8. Oda

1. Odayı yerleştirmek için sol raydan **Mahal**'i (*room*) seçin, duvarların içine tıklayın. Mahal, çevresindeki onu
   sınırlayan elemanlardan (burada dört duvar) kendi sınırını bulur.
2. **Ad**'ı `Salon` yapın; **Numara** zaten `1`'dir.
3. **Alan**'ı okuyun: yaklaşık **44,02 m²**. Duvarlar akslara ortalarından oturduğu için iç bitmiş yüzleri arası
   (800 − 29) × (600 − 29) cm'dir. Alan yazılamaz.
4. Bir duvarı seçip **Mahali sınırlar** kutusunu kapatın: mahalin uyarısı "Mahal kapalı değil" der. Geri açın.

## 9. Bir tip parametresini değiştirin: dört duvar birden

1. Bir duvarı seçin, **Tipi düzenle…** (**Tipin değerleri** bloğunun altında).
2. **Katmanlar**'da yalıtım katmanını **5 cm'den 8 cm'ye** çıkarın. Düzenleyicinin altında **Değişecek eleman: 4**
   yazar.
3. **Uygula**. Dört duvar birden kalınlaşır (Genişlik 32 cm), pencere ve kapı yerinde kalır.
4. Odanın alanına bakın: kendiliğinden **43,62 m²** oldu, çünkü duvarların iç yüzleri içeri kaydı
   ((800 − 32) × (600 − 32) cm).

Bir tipin değeri o tipteki **bütün** örnekleri değiştirir. Bu ders boyunca en önemli cümle budur.

## 10. Bir örneği değiştirin: yalnız bir duvar

1. B aksındaki duvarı seçin.
2. **Bu elemanın değerleri**'nde **Üst seviye**'yi **Parapet** yapın. Yalnız bu duvar 360 cm'ye yükselir; diğer üçü 300
   cm'de kalır. Tip değişmedi: dört duvar hâlâ **L01-EXT**.
3. Şimdi **Katlar ve akslar**'da **Parapet**'in **Kot**'unu 380 yapın: o duvar onunla birlikte yükselir. Kotu 360'a geri
   alın.

Burada iki fikir var: yükseklik bir **örnek** değeridir (her duvarın kendi kısıtı), ve bir eleman bir seviyeye
bağlıysa seviye değişince eleman da değişir.

## 11. Bir formül

Formüller bir ailenin parametrelerinde durur. Pencere ailesine pencerenin boşluk alanını hesaplayan bir parametre
ekleyin.

1. Proje panelinde **Aileler ve tipler** › **Pencere** altında **Sabit pencere**'nin bir tipinin yanındaki **…**'ya basın; **Tip
   düzenleyici**'de **Aile parametreleri ve formüller** sekmesini açın.
2. **Yeni aile parametresi** altında: **Parametre** `Boşluk Alanı`, **Tür** **Alan**, **Tip / örnek** **Tip**.
3. **Formül** olarak önce bilerek yanlış yazın: `Genişlik + Yükseklik`, **Ekle**'ye basın. Düzenleyici "Sonuç bu
   parametrenin türüne uymuyor" diyerek reddeder: iki uzunluğun toplamı bir uzunluktur, alana yazılamaz.
4. Bunu da deneyin: `Genişlik * Yükseklik + 10`. Yine olmaz ("Birimler uymuyor"): alana birimsiz bir sayı eklenemez. Bu araç birimsiz bir
   sayının birimini **tahmin etmez**; sabitlere birim yazın (`10 cm` gibi). Burada sabit hiç gerekmez.
5. Doğrusu: `Genişlik * Yükseklik`, **Ekle**, sonra **Uygula**.
6. Pencerenin **Tipin değerleri**'nde **Boşluk Alanı**'nın yanında ƒ işaretiyle **1,44 m²** görünür. **120 × 150 cm**
   tipine bakın: 1,80 m². Formül ailededir, bu yüzden ailenin her tipinde çalışır.

Formüllerde ondalık ayıracı noktadır (`1.5 m`), çünkü virgül fonksiyonların bağımsız değişkenlerini ayırır.

## 12. Kaydedin ve IFC4 olarak dışa aktarın

1. **Dosya menüsü** › **Dosyaya kaydet**: proje bir `.json` dosyası olarak iner.
2. **Dosya menüsü** › **IFC indir**: model IFC4 olarak iner. Katlar (Kat 0, Kat 1), duvar tipi katmanlarıyla, dört duvar, kapı ve pencere
   boşluklarıyla, oda alanıyla dosyadadır.
3. Dosyayı denetleyin: ders dosyası denetimi sayfasını açın (bim.compu.tr'de `app/check/?lesson=01`) ve `.ifc`
   dosyasını üstüne bırakın. Sayfa katları, L01-EXT duvar tipini ve katmanlarını (3, 8, 19, 2 cm), dört duvarı ve
   yüksekliklerini (biri 360 cm), kapıyı, pencereyi ve odayı okur; henüz uyuşmayanları listeler. Dosya bilgisayarınızdan
   çıkmaz.

## Ne öğrendiniz

- Seviyeler kotları taşır; elemanlar seviyelere bağlanır, seviye değişince onlar da değişir. Planı olmayan bir
  referans seviyesi de kısıt olabilir.
- Akslar adlarını sırayla alır; ad değiştirilebilir.
- Bir eleman **kategori › aile › tip › örnek** zincirinde durur. Tipin değeri bütün örnekleri değiştirir, örneğin
  değeri yalnız onu.
- Katmanlı bir tipin genişliği katmanlarından gelir; katmanların kuralları vardır.
- Kapı ve pencere duvara barınır ve onda boşluk açar; oda sınırını çevresindeki elemanlardan bulur.
- Formüller ailenin parametrelerinde durur ve birimleri denetlenir.

Sıradaki: kısa bir yol tarifi (2-nasil-yapilir.md), başvuru (3-basvuru.md) ve neden böyle olduğu (4-aciklama.md).
