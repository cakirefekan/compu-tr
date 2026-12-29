---
lesson: 02-openings-ceilings-components
kind: tutorial
lang: tr
title: "Boşluklar, şaft, asma tavan ve mobilya: bir odayı donatmak"
objectives: [1.2.c, 1.3.b, 1.4, 1.3.d]
minutes: 50
tool: bim.compu.tr
---

# Boşluklar, şaft, asma tavan ve mobilya: bir odayı donatmak

Bu derste iki katlı, 8 × 6 m'lik yalın bir odayı donatacaksınız: duvarda bir boşluk (servis penceresi), iki döşemeyi
ve asma tavanı delip geçen bir şaft, duvarlardan kendiliğinden bulunan bir asma tavan ve iki mobilya. Yol boyunca
hangi elemanın neyi, nereye kadar kestiğini göreceksiniz.

Ölçülere uyun: ayna görevi (5-ayna-gorevi.md) aynı odayı başka bir BIM programında kurdurur ve denetleyicisi IFC
dosyasında bu elemanları arar.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Ders 01 işe yarar ama şart değil. Süre: yaklaşık 50 dakika.

## 1. Oda: tek dikdörtgenle dört duvar

1. **Yeni**. Hiçbir şey seçili değilken **Proje adı**'nı `L02 Oda`, **Uzunluk birimi**'ni **cm** yapın.
2. **Kat 0** planında **Duvar**'ı, **Dikdörtgen** kipini ve **Duvar: Tuğla 19 + sıva 2+2** tipini (23 cm) seçin.
   (0, 0)'a, sonra karşı köşeye (800, 600) tıklayın. Alttaki durum çubuğu imlecin yerini gösterir; tıklamalar 5 cm'ye
   yakalanır.
3. Dört duvar birden çıkar. Araç onları saat yönünde çizer, böylece dış yüzleri dışa bakar; her biri **Üst seviye**
   olarak **Kat 1**'i alır.

Dikdörtgen çizim araçlarından biridir; kullanacağınız ötekiler çizgi zinciri (**Çizgi**) ve kapalı **Çokgen**'dir.
Yaylar 8. adımda (ve 3-basvuru.md'de).

> **BimApp bunun adı…** duvar aracının *Draw* paneli: çizginin yanında öteki araçları "sketch rectangular,
> polygonal, circular, elliptical or arced layouts" (dikdörtgen, çokgen, daire, elips ya da yay).
> https://example.invalid/removed-link

## 2. İki döşeme, iki yol

1. Hâlâ **Kat 0**'da: **Döşeme**, **Duvarlardan** kipi, **Döşeme: Betonarme 15 + şap** tipi. Duvarlardan birine
   tıklayın: döşeme duvar halkasını izler. Seçin: **Alan**'ı yaklaşık 51,27 m²'dir, çünkü duvarlardan yapılan döşeme
   duvarların dış bitmiş yüzlerine kadar gider (823 × 623 cm).
2. **Kat planları** altında **Kat 1**'e tıklayın. Duvarlar bu planda görünmez: Kat 1'de biterler, planın kesit
   yüksekliğinin altında kalırlar. **Döşeme**'yi, **Dikdörtgen** kipini seçip (0, 0) ile (800, 600)'e tıklayın. Bu
   döşemenin **Alan**'ı 48,00 m²'dir.

Artık ±0'da ve +300'de birer döşeme var; ikisi de gelecek şaftın yolunda.

> **BimApp bunun adı…** *Create a Floor*. "By default, Pick Walls is active" (duvar seçme varsayılandır). Yoksa
> *Draw* panelinden bir çizim aracı seçilir; sınır kapalı bir döngü olmalıdır.
> https://example.invalid/removed-link

## 3. Duvarda bir boşluk

1. **Kat 0** planına dönün. Araç şeridinde **Boşluk**'u seçip güney duvarının (y = 0 boyunca uzanan) üstüne gelin:
   boşluğun yerini bir çerçeve gösterir. (200, 0) dolayına tıklayın.
2. Boşluk seçili. **Örnek parametreleri**'nde **Genişlik**'i 100, **Yükseklik**'i 120, **Denizlik yüksekliği**'ni 90
   yapın. **3B**'de bakın: 90 ile 210 cm arasında bir delik. Duvar boyunca yeri **Biçim** bloğundadır:
   **Duvar boyunca**'yı (ortasının duvarın başlangıcından uzaklığı) `200` yapın.
3. Güney duvarını seçin: **Alan**'ı 24,00'ten **22,80 m²**'ye indi. Boşluğu duvar barındırır; boşluk duvarı keser ve
   içini hiçbir şey doldurmaz.

Bilerek bozun: boşluğun **Yükseklik**'ini 250 yapın. Uyarı "Boşluk duvarın dışına taşıyor" der (90 + 250 = 340 cm,
duvar 300 cm). 120'ye geri alın.

> **BimApp bunun adı…** *Wall Opening*. BimApp bu araç "rectangular openings in a straight or curved wall" keser
> (düz ya da eğri duvarda dikdörtgen boşluk) ve barındıran duvarın göründüğü bir görünüşte ya da kesitte çizilir:
> önce duvar seçilir, sonra dikdörtgen çizilir. Yuvarlak ya da başka biçimler için duvarın profili düzenlenir.
> https://example.invalid/removed-link

## 4. Döşemeleri delen bir şaft

1. **Kat 0** planında **Şaft**'ı, **Dikdörtgen** kipini seçip (500, 400) ile (600, 500)'e tıklayın: 1 × 1 m'lik bir
   şaft.
2. Şaft seçili. **Örnek parametreleri**'ni okuyun: **Alt seviye** **Kat 0**, **Alt kaçıklık** −50, **Üst seviye**
   **Kat 1**, **Üst kaçıklık** 0. Şaft ±0'ın 50 cm altından +300'e kadar uzanır.
3. İki döşemeyi sırayla seçin: alttakinin **Alan**'ı şimdi yaklaşık 50,27 m², üsttekinin 47,00 m². Tek şaft ikisini de
   kesti, çünkü ikisi de onun altıyla üstü arasında.

Sınırları bulun:

- Şaftın **Alt kaçıklık**'ını 0 yapın. Alttaki döşemenin alanı 51,27 m²'ye döner: tam döşemenin üst yüzünden başlayan
  şaft döşemenin içinden geçmez. Araç yeni şaftı bu yüzden alt seviyesinin 50 cm altından başlatır. −50'ye geri alın.
- **Üst kaçıklık**'ı −30 yapın (üstü +270'te). +280 ile +300 arasındaki üst döşeme artık kesilmez. 0'a geri alın.

> **BimApp bunun adı…** *Shaft* (Architecture sekmesi, Opening paneli). Şaft *Base Constraint* ile *Top
> Constraint* arasında "through the faces of roofs, floors, ceilings, or toposolids simultaneously" keser (çatıları,
> döşemeleri, tavanları aynı anda); alt kısıt varsayılan olarak "the level of the current activated plan view"dır
> (etkin plan görünümünün seviyesi). "If you move the shaft on any level, it moves on all levels."
> https://example.invalid/removed-link

## 5. Duvarlardan bulunan asma tavan

1. **Kat 0** planında **Asma tavan**'ı, **Mahalden (tıkla)** kipini ve **Asma tavan: Asma 2** tipini seçin.
2. Odanın içinde herhangi bir yere tıklayın. Araç noktanın çevresindeki kapalı duvar halkasını bulur ve asma tavanı
   onun içine, duvarların iç yüzlerine kadar koyar.
3. Asma tavanı seçin: **Seviye** **Kat 0**, **Seviyeden yükseklik** 260 (alt yüzü), **Kalınlık** 2 cm. **Alan**'ı
   yaklaşık **43,83 m²**'dir: 777 × 577 cm 44,83 m² eder, şaftın kestiği 1,00 m² eksik, çünkü 260 şaftın altıyla
   üstü arasında.
4. Şaftın **Üst kaçıklık**'ını −50 yapın (üstü +250'de): asma tavan yeniden bütün (44,83 m²), üst döşeme de. 0'a geri
   alın: ikisi yine kesilir.

Kendiliğinden bulunan asma tavan yalnız duvarlara bakar. Deneyin: **Ayırma çizgisi**'ni seçip odayı (400, 0)'dan
(400, 600)'e bir çizgiyle bölün; sonra asma tavanı seçip **Sil**'in ve **Mahalden (tıkla)** ile, çizginin solunda bir
yere tıklayarak yeniden koyun. Asma tavan yine bütün odayı kaplar: mahal ayırma çizgisi mahalleri böler, asma
tavanları değil. Ayırma çizgisini silin.

Öteki yol çizimdir: aynı **Asma tavan** aracı **Dikdörtgen** ya da **Çokgen** ile, odanın yalnız bir bölümünü örten
asma tavan için (3-basvuru.md).

> **BimApp bunun adı…** *Ceiling*, yansıtılmış tavan planında (reflected ceiling plan) yerleştirilir. "By default,
> the Automatic Ceiling tool is active": kapalı döngü yapan duvarların içine tıklamak oraya bir tavan koyar ve "It
> ignores room separator lines" (mahal ayırma çizgilerini yok sayar). *Sketch Ceiling* sınırı çizdirir. Yükseklik
> *Height Offset From Level* örnek özelliğidir.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 6. Mobilya: iki donatı

1. **Kat 0** planında **Donatı**'yı seçin. İlk seferde araç **Masa** ailesini kitaplığından kendisi yükler; **Tip**
   seçicisi **Masa: 160 × 80 cm**'yi gösterir. (300, 300)'e tıklayın.
2. Masanın **Örnek parametreleri**'nde **Dönüş**'ü 90 yapın. **Seviye** **Kat 0**, **Kaçıklık** 0: masa seviyenin
   üstünde durur.
3. İkinci bir aile yükleyin: proje ağacında **Kitaplık (yükle)** altında **Donatı: Kutu**'ya tıklayın. Aile yukarıya,
   **Aileler ve tipler**'e geçer.
4. **Kat planları** altında **Kat 1**'e tıklayın, **Donatı**'yı ve **Kutu: 60 × 60 cm** tipini seçip (200, 200)'e
   tıklayın. Kutu Kat 1'in üstünde durur (**Seviye** **Kat 1**).
5. **Kaçıklık**'ı deneyin: 40, kutuyu seviyesinin 40 cm üstüne kaldırır (**3B**'de bakın). 0'a geri alın.

Donatı, bir seviyeye serbestçe yerleştirilen yüklenebilir bir ailedir; onu hiçbir şey barındırmaz. Boyutu tipindedir
(**Tip parametreleri**: **Genişlik**, **Derinlik**, **Yükseklik**), yeri örneğindedir (**Seviye**, **Kaçıklık**,
**Dönüş**).

> **BimApp bunun adı…** *Place a Component* (Architecture sekmesi, Build paneli, *Component*): Type Selector'da
> "select the desired component type" (istenen tipi seçin), aile projede yoksa önce yüklenir (*Load Family*), ve
> yerleştirirken "press the Spacebar to rotate the preview image" (Ara çubuğu önizlemeyi döndürür). Yerleştirilen
> donatı yakındaki bir duvar taşınınca onunla taşınacak biçimde ayarlanabilir; bu araçta öyle bir seçenek yok.
> https://example.invalid/removed-link

## 7. Kaydet ve IFC4 dışa aktar

**Kaydet**, sonra **IFC indir**. IFC4 dosyasında: boşluk, güney duvarını oyan ve içini hiçbir şeyin doldurmadığı bir
IfcOpeningElement; şaft, kestiği her eleman için bir IfcOpeningElement (iki döşeme ve asma tavan); asma tavan, türü
CEILING olan bir IfcCovering; masa ve kutu, her biri kendi katında birer IfcFurniture. Ayna görevinin denetleyicisi
tam bunlara bakar (4-aciklama.md).

## 8. Alıştırma: yaylar ve tuşlar (yeni bir proje, dışa aktarılmaz)

Önce bu odayı **Kaydet**. Sonra **Yeni**: alıştırma için boş bir proje.

1. **Duvar**'ı, **Çizgi** kipini seçin ve **Yay**'ı işaretleyin. (0, 0)'a, sonra (400, 0)'a tıklayın: yayın başı ve
   sonu. İmleci yukarı götürün: önizleme ona doğru bükülür. (200, 100)'e tıklayın: yay o noktadan geçer. Duvar,
   konum çizgisi yay olan tek bir duvardır: sonra seçtiğinizde özelliklerinde **Yay (sehim)** görünür, planda yayın
   ortasında bir tutamak olur.
2. **Yay** işaretli kalır; sonraki parça da yaydır. Sonu olarak (400, 400)'e tıklayın, sonra `300` yazıp Enter'a
   basın: 300 cm yarıçaplı, imlece doğru bükülen bir yay. (Kirişin yarısından küçük yarıçap yay vermez; durum satırı
   bunu söyler.)
3. **Yay**'ın işaretini kaldırın. Shift'i basılı tutup imleci gezdirin: sonraki duvar yatay ya da dikey kalır.
   Tıklayıp yerleştirin. Birkaç noktanın yakın olduğu bir köşede Tab'a basın: yakalama bir sonraki noktaya geçer
   (Shift+Tab geri gider).
4. Esc'e basın: çizim bırakılır. Yeniden Esc: araç kapanır.
5. **Seç**'i seçin, eğri duvarlardan birinin üstüne gelip Tab'a basın: ona bağlı duvarlar bir zincir olarak
   vurgulanır. Tıklayın: hepsi seçilir. Esc'e basın.
6. Düz bir duvar seçip Boşluk tuşuna bir kez basın: duvar konum çizgisinin çevresinde döner.
7. **Tuşlar**'a basıp aracın kullandığı bütün tuşları görün. Alt ve PageUp'ın burada işi yoktur: bulduğumuz hiçbir
   yardım sayfası BimApp çizerken ne yaptıklarını söylemiyor (sources.md, D bölümü).

> **BimApp bunun adı…** *Draw* panelindeki *Start-End-Radius Arc*: başa tıklanır, "Move the cursor and click to
> specify the length of the chord", sonra yayı belirlemek için tıklanır ya da "Type a value for the radius and press
> Enter." Shift "Forces horizontal and vertical constraints"; Tab "Cycles through the available snap options", seçerken
> de "You can use Tab to toggle to available chains". Esc: "(Pressing Esc twice cancels an editor or tool.)"; Boşluk:
> "Flip a selected element, changing its orientation."
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## Ne öğrendiniz

- Duvar boşluğunu bir duvar barındırır ve yalnız o duvarı keser; içini hiçbir şey doldurmaz.
- Şaftı hiçbir şey barındırmaz: altıyla üstü arasındaki her döşemeyi, asma tavanı ve çatıyı keser, yalnız onları.
- Kendiliğinden bulunan asma tavan sınırını bir noktanın çevresindeki duvarlardan alır; çizilen asma tavan çizdiğiniz
  çizgilerden.
- Donatı bir seviyeye serbestçe yerleşir; tipi boyutunu, örneği seviyesini, kaçıklığını ve dönüşünü taşır.
- Dikdörtgen, çokgen, yay ve duvar seçme çizim araçlarıdır; Shift çizgiyi yatay ya da dikey tutar, Tab yakalama
  noktaları ve zincirler arasında gezer, Esc çizimi bırakır.

Sonra: tarifler (2-nasil-yapilir.md), bütün parametreler (3-basvuru.md), nedenleri (4-aciklama.md) ve aynı oda
BimApp (5-ayna-gorevi.md).
