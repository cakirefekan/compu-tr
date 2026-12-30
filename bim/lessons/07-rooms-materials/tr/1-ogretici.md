---
lesson: 07-rooms-materials
kind: tutorial
lang: tr
title: "Aralarında duvar olmayan iki mahal, ve malzemeler"
objectives: [K12.d, K07.d, K12.b]
terms: [room, room-separation, area, material, layer]
minutes: 40
tool: bim.compu.tr
---

# Aralarında duvar olmayan iki mahal, ve malzemeler

Bu derste duvarları dışta sıvalı, içte alçı levha kaplı 10 × 6 metrelik bir kutu kuruyorsunuz: duvar tipinin bir
katmanı (*layer*) başka bir malzeme (*material*) alıyor. İçinde, aralarında duvar değil yalnız bir mahal sınırı (*room boundary line*) olan bir salon ve
bir mutfak yapıyorsunuz. Son olarak kendi tipindeki bir kapı ahşap malzeme alıyor.

Ölçülere uyun: en sonda modeli dışa aktaracaksınız ve ders dosyası denetimi mahallerin (*room*) alanlarını (*area*) ve malzemeleri okur.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık 40 dakika.

## 1. Yeni proje

**Dosya menüsü** › **Yeni proje**; sonra **Dosya menüsü** › **Proje bilgileri…**: **Proje adı** `L07 Mahaller`, **Uzunluk birimi** **cm**, **Tamam**. **Kat 0** planını gösterin. Proje panelinin
altındaki **Malzemeler**'de projenin malzemelerini görürsünüz: **Beton**, **Tuğla**, **Sıva**, **Alçı levha**,
**Ahşap** ve ötekiler.

## 2. Bir katman, başka bir malzeme

1. Proje panelinde **Aileler ve tipler** › **Duvar** altında **Tuğla 19 + sıva 2+2**'nin yanındaki **…** düğmesine basın. **Tip
   düzenleyici**'de: **Çoğalt**, ad `L07-WALL`, **Tamam**.
2. **Katmanlar** sekmesinde satırlar dıştan içe doğru gider: **Kaplama 1** **Sıva** 2 cm, **Taşıyıcı** **Tuğla** 19
   cm (çekirdek), **Kaplama 1** **Sıva** 2 cm.
3. Son satırda (iç kaplama) **Malzeme**'yi **Alçı levha** yapın. Kalınlık 2 cm, toplam 23 cm kalır. **Uygula**.

Yalnız o katman değişti: duvarın dışı hâlâ sıva. Bir malzeme bütün bir elemanın ya da onun bir parçasının olabilir;
katmanlı bir duvarda her katman bir parçadır.

## 3. Duvarlar

1. **Duvar**'ı, **Dikdörtgen** kipini, **Duvar: L07-WALL** tipini seçin.
2. (0, 0)'a, sonra (1000, 600)'e tıklayın. Dört duvar saat yönünde döner; dış yanları dışa bakar, alçı levha içte
   kalır.
3. Bir duvar seçin: **Tipin değerleri** katman tablosunu gösterir, sonuncusu **Alçı levha**.

## 4. Bir mahal, sonra bir mahal sınırı

1. **Mahal**'i seçin ve içeride (300, 300)'e tıklayın. **Ad**'ı `Salon` yapın; **Numara** `1`'dir. **Alan** yaklaşık
   56,37 m² okur: (1000 − 23) × (600 − 23) cm.
2. **Mahal sınırı**'nı seçin. (600, 0)'a, sonra (600, 600)'e tıklayın. Kesik bir çizgi mahali duvardan duvara keser.
3. Mahali yeniden seçin: **Alan** artık yaklaşık **33,96 m²**: (600 − 11,5) × 577 cm. Mahal çizgiye kadar küçüldü,
   çünkü mahal sınırı bir duvar gibi mahalleri sınırlar; ama duvar değildir ve kalınlığı yoktur.
4. **Mahal**'i seçin ve (800, 300)'e tıklayın. Yeni mahalin **Numara**'sı kendiliğinden `2`'dir; **Ad**'ını `Mutfak`
   yapın. **Alan**'ı yaklaşık **22,42 m²**: (988,5 − 600) × 577 cm. İki mahal ilkini tamamlar.

## 5. Çizgiyi taşıyın ve geri alın

1. Mahal sınırını seçin ve çizimin altındaki seçim çubuğunda **Taşı**'yı seçin. (600, 300)'e tıklayın, sola gidin, `50` yazın, Enter.
2. İki mahal birden değişir: **Salon** yaklaşık 31,07 m², **Mutfak** yaklaşık 25,30 m². Numaraları ve adları kalır.
3. **Geri al** (Ctrl+Z): çizgi 6 m'ye döner, alanlar yeniden 33,96 ve 22,42 m² olur.

Çizginin anılacak bir tip parametresi yok, yalnız bir **Seviye**'si var: tek bir seviyedeki bir plan çizgisidir ve
yalnız o seviyenin mahallerini sınırlar. Uç noktaları, yazmayı isterseniz, **Biçim** grubundadır (**Başlangıç**,
**Bitiş**).

## 6. Ahşap bir kapı

1. **Kapı** altında **Tek kanatlı kapı**'nın **90 × 210 cm** tipinin yanındaki **…** düğmesine basın. **Çoğalt**, ad
   `L07-DOOR`, **Tamam**.
2. **Tipin değerleri**'nde **Malzeme**'yi **Ahşap** yapın. **Uygula**.
3. **Kapı**'yı, **Tek kanatlı kapı: L07-DOOR** tipini seçin ve üst duvara (y = 600), salonda x = 300 yakınına
   tıklayın. **3B**'de bakın: kasa ve kanat ahşaptır.

Kapının malzemesi bir tip değeridir: **L07-DOOR**'un bütün kapıları ahşaptır, **90 × 210 cm** kapıları değildir. Bu
araçta kapıların, pencerelerin, kolonların, merdivenlerin, rampaların ve korkulukların hazır malzemeleri hep tip
parametresidir; bir elemana başka malzeme vermek için ona başka bir tip verin.

## 7. Kaydedin ve IFC4 indirin

**Dosya menüsü** › **Dosyaya kaydet**, **Dosya menüsü** › **IFC indir**. IFC dosyasında duvar tipinin katman kümesi Sıva, Tuğla ve Alçı levhayı sayar; kapı tipi
Ahşabı taşır; iki mahal alanlarını taşır. Mahal sınırının kendisi yazılmaz: onun değiştirdiği, mahallerin
alanlarıdır. Dosyayı ders dosyası denetimi sayfasına bırakın (`app/check/?lesson=07`): iki mahalin alanlarını (çizgi
6 m'de), iç katmanın Alçı levhasını ve kapının Ahşabını okur, henüz uyuşmayanları listeler. Dosya bilgisayarınızdan
çıkmaz.

## Ne öğrendiniz

- Bir malzeme bütün elemanın (bir kapı) ya da bir parçasının (duvarın bir katmanı) olabilir.
- Burada ikisi de tip değeridir: değiştirmek o tipin bütün elemanlarını değiştirir.
- Mahal sınırı duvar olmayan yerde mahalleri sınırlar; taşımak iki mahali birden değiştirir.

Sırada: tarifler (2-nasil-yapilir.md), parametreler (3-basvuru.md) ve neden (4-aciklama.md).
