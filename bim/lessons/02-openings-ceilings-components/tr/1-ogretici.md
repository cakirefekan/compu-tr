---
lesson: 02-openings-ceilings-components
kind: tutorial
lang: tr
title: "Boşluklar, şaft, asma tavan ve mobilya: bir odayı donatmak"
objectives: [K02.c, K03.b, K04, K03.d]
terms: [opening, shaft, ceiling, component, base-constraint, top-constraint, offset, host, sill-height]
minutes: 50
tool: bim.compu.tr
---

# Boşluklar, şaft, asma tavan ve mobilya: bir odayı donatmak

Bu derste iki katlı, 8 × 6 m'lik yalın bir odayı donatacaksınız: duvarda bir boşluk (*opening*) (servis penceresi), iki döşemeyi
ve asma tavanı (*ceiling*) delip geçen bir şaft (*shaft opening*), duvarlardan kendiliğinden bulunan bir asma tavan ve iki mobilya. Yol boyunca
hangi elemanın neyi, nereye kadar kestiğini göreceksiniz.

Ölçülere uyun: en sonda odayı dışa aktaracaksınız ve ders dosyası denetimi IFC dosyasında bu elemanları arar.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Ders 01 işe yarar ama şart değil. Süre: yaklaşık 50 dakika.

## 1. Oda: tek dikdörtgenle dört duvar

1. **Dosya menüsü** › **Yeni proje**; sonra **Dosya menüsü** › **Proje bilgileri…**: **Proje adı** `L02 Oda`, **Uzunluk birimi** **cm**, **Tamam**.
2. **Kat 0** planında **Duvar**'ı, **Dikdörtgen** kipini ve **Duvar: Tuğla 19 + sıva 2+2** tipini (23 cm) seçin.
   (0, 0)'a, sonra karşı köşeye (800, 600) tıklayın. Alttaki durum çubuğu imlecin yerini gösterir; tıklamalar 5 cm'ye
   yakalanır.
3. Dört duvar birden çıkar. Araç onları saat yönünde çizer, böylece dış yüzleri dışa bakar; her biri **Üst seviye** (*top level*)
   olarak **Kat 1**'i alır.

Dikdörtgen çizim araçlarından biridir; kullanacağınız ötekiler çizgi zinciri (**Çizgi**) ve kapalı **Çokgen**'dir.
Yaylar 8. adımda (ve 3-basvuru.md'de).

## 2. İki döşeme, iki yol

1. Hâlâ **Kat 0**'da: **Döşeme**, **Duvarlardan** kipi, **Döşeme: Betonarme 15 + şap** tipi. Duvarlardan birine
   tıklayın: döşeme duvar halkasını izler. Seçin: **Alan**'ı yaklaşık 51,27 m²'dir, çünkü duvarlardan yapılan döşeme
   duvarların dış bitmiş yüzlerine kadar gider (823 × 623 cm).
2. **Kat planları** altında **Kat 1**'e tıklayın. Duvarlar bu planda görünmez: Kat 1'de biterler, planın kesit
   yüksekliğinin altında kalırlar. **Döşeme**'yi, **Dikdörtgen** kipini seçip (0, 0) ile (800, 600)'e tıklayın. Bu
   döşemenin **Alan**'ı 48,00 m²'dir.

Artık ±0'da ve +300'de birer döşeme var; ikisi de gelecek şaftın yolunda.

## 3. Duvarda bir boşluk

1. **Kat 0** planına dönün. **Tümü**'nde (sol rayın en altı) **Boşluk**'u seçip güney duvarının (y = 0 boyunca uzanan) üstüne gelin:
   boşluğun yerini bir çerçeve gösterir. (200, 0) dolayına tıklayın.
2. Boşluk seçili. **Bu elemanın değerleri**'nde **Genişlik**'i 100, **Yükseklik**'i 120, **Denizlik yüksekliği**'ni (*sill height*) 90
   yapın. **3B**'de bakın: 90 ile 210 cm arasında bir delik. Duvar boyunca yeri **Biçim** grubundadır:
   **Duvar boyunca**'yı (ortasının duvarın başlangıcından uzaklığı) `200` yapın.
3. Güney duvarını seçin: **Alan**'ı 24,00'ten **22,80 m²**'ye indi. Boşluğu duvar barındırır (*host*); boşluk duvarı keser ve
   içini hiçbir şey doldurmaz.

Bilerek bozun: boşluğun **Yükseklik**'ini 250 yapın. Uyarı "Boşluk duvarın dışına taşıyor" der (90 + 250 = 340 cm,
duvar 300 cm). 120'ye geri alın.

## 4. Döşemeleri delen bir şaft

1. **Kat 0** planında **Şaft**'ı, **Dikdörtgen** kipini seçip (500, 400) ile (600, 500)'e tıklayın: 1 × 1 m'lik bir
   şaft.
2. Şaft seçili. **Bu elemanın değerleri**'ni okuyun: **Alt seviye** (*base level*) **Kat 0**, **Alt kaçıklık** (*offset*) −50, **Üst seviye**
   **Kat 1**, **Üst kaçıklık** 0. Şaft ±0'ın 50 cm altından +300'e kadar uzanır.
3. İki döşemeyi sırayla seçin: alttakinin **Alan**'ı şimdi yaklaşık 50,27 m², üsttekinin 47,00 m². Tek şaft ikisini de
   kesti, çünkü ikisi de onun altıyla üstü arasında.

Sınırları bulun:

- Şaftın **Alt kaçıklık**'ını 0 yapın. Alttaki döşemenin alanı 51,27 m²'ye döner: tam döşemenin üst yüzünden başlayan
  şaft döşemenin içinden geçmez. Araç yeni şaftı bu yüzden alt seviyesinin 50 cm altından başlatır. −50'ye geri alın.
- **Üst kaçıklık**'ı −30 yapın (üstü +270'te). +280 ile +300 arasındaki üst döşeme artık kesilmez. 0'a geri alın.

## 5. Duvarlardan bulunan asma tavan

1. **Kat 0** planında **Asma tavan**'ı, **Mahalden (tıkla)** kipini ve **Asma tavan: Asma 2** tipini seçin.
2. Odanın içinde herhangi bir yere tıklayın. Araç noktanın çevresindeki kapalı duvar halkasını bulur ve asma tavanı
   onun içine, duvarların iç yüzlerine kadar koyar.
3. Asma tavanı seçin: **Seviye** **Kat 0**, **Seviyeden yükseklik** 260 (alt yüzü), **Kalınlık** 2 cm. **Alan**'ı
   yaklaşık **43,83 m²**'dir: 777 × 577 cm 44,83 m² eder, şaftın kestiği 1,00 m² eksik, çünkü 260 şaftın altıyla
   üstü arasında.
4. Şaftın **Üst kaçıklık**'ını −50 yapın (üstü +250'de): asma tavan yeniden bütün (44,83 m²), üst döşeme de. 0'a geri
   alın: ikisi yine kesilir.

Kendiliğinden bulunan asma tavan yalnız duvarlara bakar. Deneyin: **Mahal sınırı**'nı seçip odayı (400, 0)'dan
(400, 600)'e bir çizgiyle bölün; sonra asma tavanı seçip **Sil**'in ve **Mahalden (tıkla)** ile, çizginin solunda bir
yere tıklayarak yeniden koyun. Asma tavan yine bütün odayı kaplar: mahal sınırı mahalleri böler, asma
tavanları değil. Mahal sınırını silin.

Öteki yol çizimdir: aynı **Asma tavan** aracı **Dikdörtgen** ya da **Çokgen** ile, odanın yalnız bir bölümünü örten
asma tavan için (3-basvuru.md).

## 6. Mobilya: iki bileşen

1. **Kat 0** planında **Bileşen**'i (*component*) seçin. İlk seferde araç **Masa** ailesini kitaplığından kendisi yükler; **Tip**
   seçicisi **Masa: 160 × 80 cm**'yi gösterir. (300, 300)'e tıklayın.
2. Masanın **Bu elemanın değerleri**'nde **Dönüş**'ü 90 yapın. **Seviye** **Kat 0**, **Kaçıklık** 0: masa seviyenin
   üstünde durur.
3. İkinci bir aile yükleyin: Proje panelinde **Aileler ve tipler** › **Kitaplıktan yükle…** altında **Bileşen: Kutu**'ya tıklayın. Aile yukarıya,
   **Aileler ve tipler**'e geçer.
4. **Kat planları** altında **Kat 1**'e tıklayın, **Bileşen**'i ve **Kutu: 60 × 60 cm** tipini seçip (200, 200)'e
   tıklayın. Kutu Kat 1'in üstünde durur (**Seviye** **Kat 1**).
5. **Kaçıklık**'ı deneyin: 40, kutuyu seviyesinin 40 cm üstüne kaldırır (**3B**'de bakın). 0'a geri alın.

Bileşen, bir seviyeye serbestçe yerleştirilen yüklenebilir bir ailedir; onu hiçbir şey barındırmaz. Boyutu tipindedir
(**Tipin değerleri**: **Genişlik**, **Derinlik**, **Yükseklik**), yeri örneğindedir (**Seviye**, **Kaçıklık**,
**Dönüş**).

## 7. Kaydet ve IFC4 dışa aktar

**Dosya menüsü** › **Dosyaya kaydet**, sonra **Dosya menüsü** › **IFC indir**. IFC4 dosyasında: boşluk, güney duvarını oyan ve içini hiçbir şeyin doldurmadığı bir
IfcOpeningElement; şaft, kestiği her eleman için bir IfcOpeningElement (iki döşeme ve asma tavan); asma tavan, türü
CEILING olan bir IfcCovering; masa ve kutu, her biri kendi katında birer IfcFurniture. Dosyayı ders
dosyası denetimi sayfasına bırakın (`app/check/?lesson=02`): tam bunlara bakar ve henüz uyuşmayanları listeler
(4-aciklama.md). Dosya bilgisayarınızdan çıkmaz.

## 8. Alıştırma: yaylar ve tuşlar (yeni bir proje, dışa aktarılmaz)

Önce bu odayı **Dosya menüsü** › **Dosyaya kaydet**. Sonra **Yeni proje**: alıştırma için boş bir proje.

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
7. **Yardım** › **Kısayollar**'a basıp aracın kullandığı bütün tuşları görün. Alt ve PageUp'ın bu araçta işi yoktur.

## Ne öğrendiniz

- Duvar boşluğunu bir duvar barındırır ve yalnız o duvarı keser; içini hiçbir şey doldurmaz.
- Şaftı hiçbir şey barındırmaz: altıyla üstü arasındaki her döşemeyi, asma tavanı ve çatıyı keser, yalnız onları.
- Kendiliğinden bulunan asma tavan sınırını bir noktanın çevresindeki duvarlardan alır; çizilen asma tavan çizdiğiniz
  çizgilerden.
- Bileşen bir seviyeye serbestçe yerleşir; tipi boyutunu, örneği seviyesini, kaçıklığını ve dönüşünü taşır.
- Dikdörtgen, çokgen, yay ve duvar seçme çizim araçlarıdır; Shift çizgiyi yatay ya da dikey tutar, Tab yakalama
  noktaları ve zincirler arasında gezer, Esc çizimi bırakır.

Sonra: tarifler (2-nasil-yapilir.md), bütün parametreler (3-basvuru.md) ve nedenleri (4-aciklama.md).
