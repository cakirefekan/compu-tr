---
lesson: 11-text-tags
kind: tutorial
lang: tr
title: "Bir planda notlar, kapı numaraları ve mahal etiketleri"
objectives: [3.1.a, 3.1.b, 3.1.c, 3.1.d, 3.1.e, 3.2.a, 3.2.b, 3.2.c, 3.2.d]
minutes: 45
tool: bim.compu.tr
---

# Bir planda notlar, kapı numaraları ve mahal etiketleri

Bu derste bir çizime yazı koyuyorsunuz. İki mahalli, üç kapılı küçük bir ofis kuruyor; sonra bir kutu içinde genel
bir not, bir kapıyı gösteren oklu kısa bir not ve duvarda modelin parçası olan bir tabela yazıyorsunuz. Kendi yazı
tipinizi yapıyorsunuz. Ardından kapıları ve mahalleri etiketliyor, bir kapının ve bir mahallin numarasını etiketine
yazarak değiştiriyorsunuz.

Adlara ve numaralara uyun: ayna görevi (5-ayna-gorevi.md) kapı ve mahal numaralarını denetler.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık 45 dakika.


## 1. Ofis

1. **Yeni**. **Proje adı** `L11 Ofis`, **Uzunluk birimi** **cm**. **Kat 0** planını gösterin.
2. **Duvar**'ı, **Dikdörtgen** kipini, **Duvar: Tuğla 19 + sıva 2+2** tipini seçin. (0, 0)'a, sonra
   (1000, 600)'e tıklayın.
3. Hâlâ **Duvar**'da, **Çizgi** kipi: (600, 0)'a, sonra (600, 600)'e tıklayın. Bir iç duvar kutuyu böler.
4. **Kapı**'yı, **Tek kanatlı kapı: 90 × 210 cm** tipini seçin. Alt duvarda x = 300 dolayına, iç duvarda y = 300
   dolayına ve alt duvarda x = 800 dolayına tıklayın. Üç kapı.
5. Kapıları sırayla seçip özelliklerdeki **İşaret**'e bakın: **1**, **2**, **3**. Araç kapıları, tipleri ne olursa
   olsun, yerleştirildikleri sırayla numaralar.
6. **Mahal**'i seçin. **Yerleştirirken etiketle**'yi kaldırın. Sol bölüme tıklayın: **Ad** `Ofis`, **Numara** `1`.
   Sağ bölüme tıklayın: **Ad** `Depo`; **Numara**'sı kendiliğinden `2`.

Mahallerin planda şimdi etiketi yok: bir mahallin etiketi ayrı bir şeydir, 6. adımda koyduğunuz mahal etiketi.

## 2. Kutu içinde genel bir not

1. **Yazı ▸ kutu**'yu seçin (açıklama araçları, model araçlarının yanında). Şeritteki **Metin** kutusuna
   `Bütün ölçüler cm. Kapıları sipariş etmeden önce yerinde ölçün.` yazın.
2. (50, 750)'ye, sonra (450, 700)'e tıklayın: iki tıklamanın arasındaki kutu notun genişliğini verir. Sözcükler
   kutunun sağ kenarında alt satıra geçer.
3. Notu seçin (**Seç**, sonra nota tıklayın). Sağ kenarındaki yuvarlak tutamağı sola sürükleyin: satırlar yeni genişlikte yeniden kırılır (özellikler onu
   **Kutu genişliği (0: sarmaz)** olarak gösterir).

Tek tıkla (**Yazı ▸ tıkla**) konan bir notun genişliği yoktur: yazdığınız her satır bir satırdır. Kenarını sürüklemek ona bir genişlik
verir ve o andan sonra not satır kırar.

> **BimApp bunun adı…** *text note* (Annotate sekmesi › *Text*). Satır kırmayan yazı için "Click once to place the
> note"; kutu için tıklayıp sürüklenir: "The text box specifies the width of the text note". Satır kırmayan bir notun
> kutusu sonradan sürüklenirse not satır kıran nota döner.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 3. Kendi yazı tipiniz

1. Not seçiliyken **Tipi düzenle**'ye basın. **Tip düzenleyici** **Yazı** ailesinin tipini **Yazı boyu (mm)**'yu
   (2,5), **Yazı tipi**, **Kalın**, **Eğik**, **Altı çizili**, **Genişlik katsayısı**, **Arka plan** ve **Çerçeve**
   ile gösterir.
2. **Çoğalt**, ad `L11-NOTE 3.5`, **Tamam**. **Yeni tipi seçili elemanlara ver** işaretli gelir: işareti kaldırın. **Yazı boyu (mm)**'yu `3,5`,
   **Yazı tipi**'ni **tırnaklı** yapın. **Uygula**.
3. Çizime dönün: not hâlâ eski tipi kullanıyor. Notun **Tip** seçicisinde `L11-NOTE 3.5`'i seçin: not büyür, harfleri
   değişir. Tip atamak budur.
4. Görünümün özelliklerini açın (çizimin boş bir yerine tıklayın) ve **Ölçek**'i 1:100'den 1:50'ye çevirin. Duvarlar
   iki kat büyük çizilir; notun harfleri kâğıttaki boylarını korur. Ölçeği 1:100'e geri alın.

Bir yazı tipinin boyutu, görünümün ölçeği ne olursa olsun, harflerin kâğıttaki boyudur. Başka harfler için başka bir
tip yaparsınız; böylece bir türden bütün notlar birbirine benzer kalır.

> **BimApp bunun adı…** *Text Note Type Properties*: *Text Font* ("The default font is Arial."), *Text Size*,
> *Bold*, *Italic*, *Underline*, *Width Factor*, *Background*, *Show Border*. "The printed size of the text is defined
> in the Type Properties"; Text aracıyla konan yazının boyunu değiştirmek için Vendor videosu "create a duplicate
> family, and make the necessary change" der (sayfanın dediği gibi BimApp 2018 ile kaydedilmiş).
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 4. Oklu, hizalı ve döndürülmüş bir not

1. **Yazı ▸ tıkla**'yı ve şeritte `L11-NOTE 3.5` tipini seçin. Şeritteki **Metin** kutusuna `Ana giriş` yazın ve
   (300, -150)'ye bir kez tıklayın.
2. Not seçiliyken **Gösterge ▸ tek parça**'yı seçin ve (300, 0)'daki kapıya tıklayın. Bir ok şimdi nottan kapıyı
   gösterir. Notun kapı hangi yandaysa o yanından, yazının ortasından çıkar (bizim kuralımız); notun özellikleri onu
   **Gösterge 1** olarak listeler.
3. İki parçalı oklu ikinci bir not, `Depo girişi`: **Yazı ▸ tıkla**'yı seçin, şeritte **Gösterge çizgisi**'ni
   **iki parça** yapın, yazıyı yazın, sonra okun ucuna (800, 0)'daki kapıda, dirseğe (750, -100)'de ve en son notun
   yerine (800, -150)'de tıklayın.
4. İlk notu seçin: **Yatay hizalama**'yı **orta**, sonra **Düşey hizalama**'yı **alt** yapın. Yazı kendi noktası
   çevresinde yer değiştirir: noktaya ortalı ve onun üstünde.
5. 2. adımdaki genel notu seçin, **Dönüş**'ünü `90` yapın. Yukarı doğru okunacak biçimde döner. `180` yazın: **Okunur
   tut** açıkken (varsayılan olarak açıktır) baş aşağı durmaz, soldan sağa okunur. Yeniden `0` yazın.

> **BimApp bunun adı…** *Leader* panelinden oklar: *No Leader*, *One Segment*, *Two Segments*, *Curved*; sol ve sağ
> *attachment* noktaları (üst, orta, alt); hizalama *Paragraph* panelinden ya da *Horizontal Align* (Left, Center,
> Right) ve *Vertical Align* (Top, Middle, Bottom) özelliklerinden. *Keep Readable*: yazı "never displays
> upside-down". Not, döndürme tutamağıyla döndürülür.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

Araçta eğri ok yoktur (bim/docs/p2a-spec.md §14).

## 5. Duvarda bir tabela: model yazısı

1. **Model yazısı**'nı seçin (yalnız planlarda). Şeritteki **Metin** kutusuna `OFİS` yazın ve **Kat 0** planında alt
   duvarın hemen içinde (300, 20)'ye tıklayın: yazı o kat seviyesinde durur.
2. **3B**'ye bakın: harfler modelde küçük bir derinlikle durur. Bir yazı notu orada yoktur: notlar, yazıldıkları tek
   görünüme aittir.

> **BimApp bunun adı…** *Model Text* (Architecture sekmesi › Model paneli): "Model text is a work plane-based 3D
> element"; bir yapının üstündeki tabelalar ve yazılar içindir. Tipi, o tipteki bütün model yazılarının yazı tipini ve
> boyunu belirler.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 6. Etiketler: bir kapı, bütün kapılar, mahaller

1. **Etiket**'i seçin. Şeritte: **yatay**, **Gösterge çizgisi** işaretli, **bağlı uç**. kapıya, notun göstergesinin ucunun yanında (320, 0)'da tıklayın:
   hemen üstünde, kapıya göstergesiyle, bir **Kapı etiketi: İşaret** **1** gösterir: kapının **İşaret**'ini gösterir.
2. **Hepsini etiketle**'yi seçin. Penceresinde (**Etiketlenmemiş hepsini etiketle**) **Kategoriler** altında **Kapı** ve
   **Pencere**'yi işaretleyin, **Mahal**'i kaldırın, **Yalnız seçili ögeler**'i boş bırakın (görünümün hepsi),
   **Gösterge çizgisi** kapalı, **Tamam**. Öteki iki kapı etiket alır (**2**, **3**); ilki
   ikinci kez etiketlenmez.
3. **Mahal etiketi**'ni seçin; Ofis'e, sonra Depo'ya tıklayın. Her etiket mahallin adını ve numarasını gösterir.
4. Ofis'in mahal etiketini seçip **Tip**'ine bakın: **Mahal etiketi: Ad ve numara**. **Alanı göster** işaretlidir, bu yüzden
   etiket alanı da gösterir; **Tip düzenleyici**'de kaldırmak o tipteki bütün mahal etiketlerini değiştirir.

Bir etiket elemanın kendisi değildir. Depo'nun etiketini silin: mahal adı ve numarasıyla yerinde durur (seçin).
Geri alın.

> **BimApp bunun adı…** *Tag by Category* (önce "load the necessary tags for elements that need a tag", sonra
> "Highlight the element to tag, and click to place the tag"), *Tag All Not Tagged* (geçerli görünümdeki bütün
> nesneler ya da yalnız seçilenler; bir ya da birkaç etiket kategorisi) ve *Tag Room* ("Click in a room to place the
> room tag"). "Rooms and room tags are separate but related BimApp components." Kapı etiketi "the value of the door’s
> Mark property" gösterir; pencere etiketi pencerenin *Type Mark*'ını gösterir.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

Bu araçta pencere etiketi pencerenin **İşaret**'ini gösterir (bizim kuralımız, bim/docs/behaviour-map.md §19);
BimApp *Type Mark*'ı gösterir (sources.md A216).

> **BimApp bunun adı…** Kapıları ve pencereleri tek tek numaralamak için BimApp sıralı etiket sayfası "The tags
> automatically number based on the Mark parameter for doors and windows." der ve yalnız pencereler için "On the
> Properties Palette, change the tag from Type Mark to Mark." Yani BimApp pencere etiketi *Type Mark* ile başlar ve
> *Mark*'a çevrilir; burada baştan **İşaret**'i gösterir.
> https://example.invalid/removed-link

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

> **BimApp bunun adı…** bir parametreyi etiketin etiket yazısından (label) düzenlemek: etiketteki parametre
> düzenlenebilirse "the tag becomes a control when selected. Click the selected tag" ve yazılır (birkaç parametreli bir
> label *Change Parameter Values*'u açar). Kapının Mark'ında yineleme olabilir: "BimApp warns you, but allows you to
> continue using it."
> https://example.invalid/removed-link
> https://example.invalid/removed-link

BimApp iki numarayı aynı biçimde ele alır: mahallin Number'ı "must be unique for each room in a project", ama "BimApp
warns you if the number is already used" ve sonra tutmanıza izin verir (ders 01'in A70'i, bu ders için yeniden açıldı).
Kullanılmış bir mahal numarasını reddetmek bu aracın P1'den kalan kendi kuralıdır.

## 8. Kaydedin ve bir PDF yapın

**Kaydet**. **Kat 0** planı etkinken **PDF**'ye basın, **Kat 0** işaretli kalsın, **PDF indir**: notları,
etiketleri ve oklarıyla plan bir PDF dosyasına yazılır.
IFC dosyası (**IFC indir**) notları ve etiketleri taşımaz: onlar yapıya değil çizime aittir (bim/docs/ifc-map.md §8).
Kapı işaretleri ve mahal numaraları IFC'dedir, çünkü elemanların kendi değerleridir.

## Ne öğrendiniz

- Bir notun genişliği sürüklediğiniz kutudan gelir; tek tık satır kırmayan bir not verir.
- Bir yazı tipi boyutu (kâğıtta) ve yazı tipini sabitler; bazı notlar için değiştirmek isterseniz tipi çoğaltıp atarsınız.
- Oklar bir notu konusuna bağlar; hizalama ve dönme yazıyı kendi noktası çevresine yerleştirir.
- Bir etiket bir elemanın değerini gösterir, elemanın kendisi değildir; etiketin yazısını düzenlemek elemanı düzenler.
- Kapı işaretleri yerleştirme sırasıyla numaralanır ve yineleme yalnız uyarır; mahal numaraları burada tektir.

Sonra: tarifler (2-nasil-yapilir.md), parametreler (3-basvuru.md), neden (4-aciklama.md), ayna görevi (5-ayna-gorevi.md).
