---
lesson: 11-text-tags
kind: tutorial
lang: tr
title: "Bir planda notlar, kapı numaraları ve mahal etiketleri"
objectives: [K13.a, K13.b, K13.c, K13.d, K13.e, K14.a, K14.b, K14.c, K14.d]
terms: [text-note, text-type, leader, model-text, tag, tag-all, room-tag, mark]
minutes: 45
tool: bim.compu.tr
---

# Bir planda notlar, kapı numaraları ve mahal etiketleri

Bu derste bir çizime yazı (*text note*) koyuyorsunuz. İki mahalli, üç kapılı küçük bir ofis kuruyor; sonra bir kutu içinde genel
bir not, bir kapıyı gösteren oklu kısa bir not ve duvarda modelin parçası olan bir tabela yazıyorsunuz. Kendi yazı
tipinizi yapıyorsunuz. Ardından kapıları ve mahalleri etiketliyor (*tag*), bir kapının ve bir mahallin numarasını etiketine
yazarak değiştiriyorsunuz.

Adlara ve numaralara uyun: adım 9 kapı ve mahal numaralarını denetler.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık 45 dakika.

## 1. Ofis

1. **Dosya menüsü** › **Yeni proje**; sonra **Dosya menüsü** › **Proje bilgileri…**: **Proje adı** `L11 Ofis`, **Uzunluk birimi** **cm**, **Tamam**. **Kat 0** planını gösterin.
2. **Duvar**'ı, **Dikdörtgen** kipini, **Duvar: Tuğla 19 + sıva 2+2** tipini seçin. (0, 0)'a, sonra
   (1000, 600)'e tıklayın.
3. Hâlâ **Duvar**'da, **Çizgi** kipi: (600, 0)'a, sonra (600, 600)'e tıklayın. Bir iç duvar kutuyu böler.
4. **Kapı**'yı, **Tek kanatlı kapı: 90 × 210 cm** tipini seçin. Alt duvarda x = 300 dolayına, iç duvarda y = 300
   dolayına ve alt duvarda x = 800 dolayına tıklayın. Üç kapı.
5. Kapıları sırayla seçip özelliklerdeki **İşaret**'e (*mark*) bakın: **1**, **2**, **3**. Araç kapıları, tipleri ne olursa
   olsun, yerleştirildikleri sırayla numaralar.
6. **Mahal**'i seçin. **Yerleştirirken etiketle**'yi kaldırın. Sol bölüme tıklayın: **Ad** `Ofis`, **Numara** `1`.
   Sağ bölüme tıklayın: **Ad** `Depo`; **Numara**'sı kendiliğinden `2`.

Mahallerin planda şimdi etiketi yok: bir mahallin etiketi ayrı bir şeydir, 6. adımda koyduğunuz mahal etiketi (*room tag*).

## 2. Kutu içinde genel bir not

1. **Yazı ▸ kutu**'yu seçin (açıklama araçları, model araçlarının yanında). Araç seçeneklerindeki **Metin** kutusuna
   `Bütün ölçüler cm. Kapıları sipariş etmeden önce yerinde ölçün.` yazın.
2. (50, 750)'ye, sonra (450, 700)'e tıklayın: iki tıklamanın arasındaki kutu notun genişliğini verir. Sözcükler
   kutunun sağ kenarında alt satıra geçer.
3. Notu seçin (**Seç**, sonra nota tıklayın). Sağ kenarındaki yuvarlak tutamağı sola sürükleyin: satırlar yeni genişlikte yeniden kırılır (özellikler onu
   **Kutu genişliği (0: sarmaz)** olarak gösterir).

Tek tıkla (**Yazı ▸ tıkla**) konan bir notun genişliği yoktur: yazdığınız her satır bir satırdır. Kenarını sürüklemek ona bir genişlik
verir ve o andan sonra not satır kırar.

## 3. Kendi yazı tipiniz

1. Not seçiliyken **Tipi düzenle…**'ye basın. **Tip düzenleyici** **Yazı** ailesinin tipini **Yazı boyu (mm)**'yu
   (2,5), **Yazı tipi** (*text type*), **Kalın**, **Eğik**, **Altı çizili**, **Genişlik katsayısı**, **Arka plan** ve **Çerçeve**
   ile gösterir.
2. **Çoğalt**, ad `L11-NOTE 3.5`, **Tamam**. **Yeni tipi seçili elemanlara ver** işaretli gelir: işareti kaldırın. **Yazı boyu (mm)**'yu `3,5`,
   **Yazı tipi**'ni **tırnaklı** yapın. **Uygula**.
3. Çizime dönün: not hâlâ eski tipi kullanıyor. Notun **Tip** seçicisinde `L11-NOTE 3.5`'i seçin: not büyür, harfleri
   değişir. Tip atamak budur.
4. Görünümün özelliklerini açın (çizimin boş bir yerine tıklayın) ve **Ölçek**'i 1:100'den 1:50'ye çevirin. Duvarlar
   iki kat büyük çizilir; notun harfleri kâğıttaki boylarını korur. Ölçeği 1:100'e geri alın.

Bir yazı tipinin boyutu, görünümün ölçeği ne olursa olsun, harflerin kâğıttaki boyudur. Başka harfler için başka bir
tip yaparsınız; böylece bir türden bütün notlar birbirine benzer kalır.

## 4. Oklu, hizalı ve döndürülmüş bir not

1. **Yazı ▸ tıkla**'yı ve araç seçeneklerinde `L11-NOTE 3.5` tipini seçin. Araç seçeneklerindeki **Metin** kutusuna `Ana giriş` yazın ve
   (300, -150)'ye bir kez tıklayın.
2. Not seçiliyken **Oklu not ▸ tek parça**'yı seçin ve (300, 0)'daki kapıya tıklayın. Bir ok şimdi nottan kapıyı
   gösterir. Notun kapı hangi yandaysa o yanından, yazının ortasından çıkar; notun özellikleri onu
   **Ok çizgisi 1** (*leader*) olarak listeler.
3. İki parçalı oklu ikinci bir not, `Depo girişi`: **Yazı ▸ tıkla**'yı seçin, araç seçeneklerinde **Ok çizgisi**'ni
   **iki parça** yapın, yazıyı yazın, sonra okun ucuna (800, 0)'daki kapıda, dirseğe (750, -100)'de ve en son notun
   yerine (800, -150)'de tıklayın.
4. İlk notu seçin: **Yatay hizalama**'yı **orta**, sonra **Düşey hizalama**'yı **alt** yapın. Yazı kendi noktası
   çevresinde yer değiştirir: noktaya ortalı ve onun üstünde.
5. 2. adımdaki genel notu seçin, **Dönüş**'ünü `90` yapın. Yukarı doğru okunacak biçimde döner. `180` yazın: **Okunur
   tut** açıkken (varsayılan olarak açıktır) baş aşağı durmaz, soldan sağa okunur. Yeniden `0` yazın.

Araçta eğri ok yoktur (bim/docs/p2a-spec.md §14).

## 5. Duvarda bir tabela: model yazısı

1. **Model yazısı**'nı (*model text*) seçin (yalnız planlarda). Araç seçeneklerindeki **Metin** kutusuna `OFİS` yazın ve **Kat 0** planında alt
   duvarın hemen içinde (300, 20)'ye tıklayın: yazı o kat seviyesinde durur.
2. **3B**'ye bakın: harfler modelde küçük bir derinlikle durur. Bir yazı notu orada yoktur: notlar, yazıldıkları tek
   görünüme aittir.

## 6. Etiketler: bir kapı, bütün kapılar, mahaller

1. **Etiket**'i seçin. Araç seçeneklerinde: **yatay**, **Ok çizgisi** işaretli, **bağlı uç**. kapıya, notun ok çizgisinin ucunun yanında (320, 0)'da tıklayın:
   hemen üstünde, kapıya ok çizgisiyle, bir **Kapı etiketi: İşaret** **1** gösterir: kapının **İşaret**'ini gösterir.
2. **Hepsini etiketle**'yi (*tag all*) seçin. Penceresinde (**Etiketlenmemiş hepsini etiketle**) **Kategoriler** altında **Kapı** ve
   **Pencere**'yi işaretleyin, **Mahal**'i kaldırın, **Yalnız seçili ögeler**'i boş bırakın (görünümün hepsi),
   **Ok çizgisi** kapalı, **Tamam**. Öteki iki kapı etiket alır (**2**, **3**); ilki
   ikinci kez etiketlenmez.
3. **Mahal etiketi**'ni seçin; Ofis'e, sonra Depo'ya tıklayın. Her etiket mahallin adını ve numarasını gösterir.
4. Ofis'in mahal etiketini seçip **Tip**'ine bakın: **Mahal etiketi: Ad ve numara**. **Alanı göster** işaretlidir, bu yüzden
   etiket alanı da gösterir; **Tip düzenleyici**'de kaldırmak o tipteki bütün mahal etiketlerini değiştirir.

Bir etiket elemanın kendisi değildir. Depo'nun etiketini silin: mahal adı ve numarasıyla yerinde durur (seçin).
Geri alın.

Bu araçta pencere etiketi, kapı etiketi gibi, pencerenin kendi numarası olan **İşaret**'ini gösterir (bim/docs/behaviour-map.md §19).

## 7. Etiketlere yazılan numaralar

1. (300, 0)'daki kapının etiketine çift tıklayın: **Etiketteki değerler** açılır. **İşaret**'i `D-01` yapın,
   **Tamam**. (Aynı kutu etiketin özelliklerinde de vardır.)
2. Kapının kendisini seçin: **İşaret**'i artık **D-01**. Numarayı etiket tutmuyordu; kapıya yazdı.
3. Öteki iki etiket için de aynısını yapın: `D-02` (iç kapı), `D-03`.
4. Üçüncü etikete yanlışlıkla `D-01` yazın: araç kabul eder ve işaretin kullanıldığını söyleyen bir uyarı gösterir.
   Yeniden `D-03` yazın.
5. Ofis'in mahal etiketine çift tıklayıp **Numara**'sını `101` yapın, **Tamam**. Depo'nunkine: `102`. Mahalleri seçin:
   **Numara**'ları 101 ve 102.
6. Depo'nun etiketine `101` yazmayı deneyin: reddedilir, çünkü bu araçta iki mahal bir numarayı paylaşamaz. Mahal
   numaraları tektir; kapı işaretleri yalnız uyarır.

Kullanılmış bir mahal numarasını reddetmek bu aracın kendi kuralıdır: bir mahal listesinde aynı numaralı iki satır
olmaz. Kapı işareti insanların seçtiği bir addır; bu yüzden yinelenen bir işaret yalnız uyarır.

## 8. Kaydedin ve bir PDF yapın

**Dosya menüsü** › **Dosyaya kaydet**. **Kat 0** planı etkinken **Dosya menüsü** › **Görünümleri PDF indir…**, **Kat 0** işaretli kalsın, **PDF indir**: notları,
etiketleri ve oklarıyla plan bir PDF dosyasına yazılır.
IFC dosyası (**Dosya menüsü** › **IFC indir**) notları ve etiketleri taşımaz: onlar yapıya değil çizime aittir (bim/docs/ifc-map.md §8).
Kapı işaretleri ve mahal numaraları IFC'dedir, çünkü elemanların kendi değerleridir.

## 9. Numaraları denetleyin (isteğe bağlı)

Kapı işaretleri ve mahal numaraları iki listeden denetlenebilir (listeleri ders 13 bütünüyle öğretir):

1. Proje panelinde **Listeler** › **Yeni liste…**, **Kategori** **Kapı**, **Ad** `L11 Kapılar`, **Tamam**.
   **Listeyi düzenle…**'de **Alanlar** altında **İşaret** dışındaki bütün alanları çıkarın (×). **TXT olarak ver**'e basın.
2. Mahaller için de aynısı: **Kategori** **Mahal**, **Ad** `L11 Mahaller`, yalnız **Numara** ve **Ad** alanları, **TXT
   olarak ver**.
3. Ders dosyası denetimini (`app/check/?lesson=11`) açın ve her dosyayı üzerine bırakın. D-01, D-02, D-03'ü ve 101 Ofis,
   102 Depo mahallerini okur; kırmızı bir satır hangi numarayı yeniden yazacağınızı söyler. Dosyalar bilgisayarınızdan
   çıkmaz.

## Ne öğrendiniz

- Bir notun genişliği sürüklediğiniz kutudan gelir; tek tık satır kırmayan bir not verir.
- Bir yazı tipi boyutu (kâğıtta) ve yazı tipini sabitler; bazı notlar için değiştirmek isterseniz tipi çoğaltıp atarsınız.
- Oklar bir notu konusuna bağlar; hizalama ve dönme yazıyı kendi noktası çevresine yerleştirir.
- Bir etiket bir elemanın değerini gösterir, elemanın kendisi değildir; etiketin yazısını düzenlemek elemanı düzenler.
- Kapı işaretleri yerleştirme sırasıyla numaralanır ve yineleme yalnız uyarır; mahal numaraları burada tektir.

Sonra: tarifler (2-nasil-yapilir.md), parametreler (3-basvuru.md), neden (4-aciklama.md).
