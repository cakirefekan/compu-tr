---
lesson: 06-stairs-ramps-railings
kind: tutorial
lang: tr
title: "Bir merdiven, bir rampa ve korkulukları"
objectives: [1.6.a, 1.6.b, 1.6.c]
minutes: 50
tool: bim.compu.tr
---

# Bir merdiven, bir rampa ve korkulukları

Bu derste bir kattan ötekine düz bir merdiven yerleştiriyor, rıhtlarının nasıl hesaplandığına bakıyor, ona bir
sahanlık verip yeniden kaldırıyorsunuz; sonra yarım metre yükselen ve araç önce fazla dik diye reddettiği bir rampa;
sonra korkuluklar: ikisi merdivende, ikisi rampada, biri üst katta elle çizilip sonradan değiştirilen.

Ölçülere uyun: ayna görevi (5-ayna-gorevi.md) aynı merdiveni, rampayı ve korkulukları BimApp ister.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık 50 dakika.

## 1. Yeni proje

**Yeni**. **Proje adı**'nı `L06 Merdiven`, **Uzunluk birimi**'ni **cm** yapın. **Kat 0** ±0'da, **Kat 1** +300
cm'dedir. **Kat 0** planını gösterin.

## 2. Düz bir merdiven

1. **Merdiven**'i seçin; **Tip** seçici **Düz merdiven: Beton** gösterir.
2. Merdivenin alt ucuna, (0, 0)'a tıklayın. İmleci dümdüz yukarı götürün, `448` yazın, Enter. Merdiven bu çizgi
   boyunca, çizdiğiniz yöne çıkarak yerleşir.
3. Seçin ve **Örnek parametreleri**'ni okuyun: **Taban seviyesi** **Kat 0**, **Tavan seviyesi** **Kat 1**; bu yüzden
   **Yükseklik** 300 cm'dir (hesaplanır, yazılmaz). **Rıht sayısı** 17, **Rıht yüksekliği** 17,65 cm'dir:
   300 / 18 = 16,7; araç, hiçbir rıht tipin **En yüksek rıht** değerinden (18 cm) yüksek olmasın diye bir sonraki tam
   sayıyı alır. **Basamak genişliği** 28 cm, **Genişlik** 120 cm'dir.
4. Kolu sayın: 17 rıht 16 basamak eder (Kat 1'in döşemesi son basamaktır), 16 × 28 = 448 cm. 448'i bu yüzden
   çizdiniz.

Şimdi bilerek bozun:

- **Rıht sayısı**'nı `15` yapın. Rıhtlar 20 cm olur ve **Uyarılar** bloğunda **Rıht en yüksek rıhttan yüksek**
  yazar. Yeniden `17` yapın.
- **Basamak genişliği**'ni `25` yapın: **Basamak en dar basamaktan dar** (tipin **En dar basamak** değeri 28 cm).
  Yeniden `28` yapın.

> **BimApp bunun adı…** *Stair* aracı (Architecture sekmesi › Circulation); bir *Run* bileşeni ve *Straight* kol
> aracıyla: kolun başlangıç ve bitiş noktasına tıklanır. Merdivenin *Base Level*, *Top Level* ve kaçıklıkları örnek
> özellikleridir; "The number of risers is calculated based on the height between levels." *Actual Riser Height*
> yalnız okunur ve tipin *Maximum Riser Height* değerine "equal to or less than"dır; *Actual Tread Depth* bir örnek,
> *Minimum Tread Depth* bir tip değeridir.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 3. Bir sahanlık, sonra geri

1. **Sahanlık şu basamaktan sonra**'yı `8` yapın. Merdivenin artık arasında bir sahanlık olan iki kolu var; sahanlık
   merdivenin genişliği kadar (120 cm) uzundur. **Uyarılar** bloğunda **Çizilen çizgi merdivenin kolundan kısa**
   yazar: kol artık 16 × 28 + 120 = 568 cm.
2. **Biçim** bloğunda **Bitiş** y'yi `568` yapın. Uyarı kalkar.
3. Ayna görevinin merdiveninde sahanlık yok: **Sahanlık şu basamaktan sonra**'yı yeniden `0`, **Bitiş** y'yi yeniden
   `448` yapın.

> **BimApp bunun adı…** sahanlık (*landing*) bileşeni. *Automatic Landing* açıkken (varsayılan), bir üst kata
> ulaşmak için çizilen iki kolun arasına sahanlık konur; "The default landing depth is the same as the run width."
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 4. Önce fazla dik bir rampa

1. **Rampa**'yı seçin (tip **Düz rampa: Beton**). (300, 0)'a tıklayın, dümdüz yukarı gidin, `600` yazın, Enter.
2. Seçin. **Tavan seviyesi** **Kat 1**: 6 m'de 300 cm yükselecekti. **Uyarılar** bloğunda **Rampa izin verilenden
   dik: 1/2 > 1/12** yazar (tipin **En dik eğim (1/x)** değeri 12'dir), bir de **Bu yükseltide sahanlık gerekir**
   (300 cm, tipin sahanlıksız izin verdiğinden fazla, 4. adım).
3. **Tavan seviyesi**'ni **Kat 0**, **Üst kaçıklık**'ı `50` yapın. Artık 600 cm'de 50 cm yükseliyor: 1/12, tam
   sınırda izinli; uyarı kalkar. **Uzunluk** 600 cm okur.
4. Tipin **Sahanlıksız en çok yükselti** değeri 75 cm'dir: bundan çok yükselen bir rampa sahanlık gerektiği
   uyarısını alır.
5. Aynı rampa, sınırıyla. **Rampa**'yı ve **Sınır çiz** kipini seçin. (600, 0) ve (720, 0)'a tıklayın: bu başlangıç
   kenarıdır, rampanın alt ucu, 120 cm genişlik. Sonra karşı kenara, y = 600'de herhangi bir yere tıklayın: ikinci bir
   rampa, 120 cm geniş ve 600 cm uzun, ilkinin biçiminde. Seçip **Genişlik** ve **Uzunluk** değerlerini karşılaştırın.
   Sonra **Geri al** (Ctrl+Z): ayna görevinde tek rampa var. (Aracın sınırı her zaman düz bir dikdörtgendir.)

> **BimApp bunun adı…** *Ramp* aracı: rampanın kolu *Line* ile çizilir ve düzenleme kipi bitirilir. Vendor
> kendi ipucu: "The default settings for the Top Level and Top Offset properties may make the ramp too long"; *Top
> Level*'ı geçerli seviye, *Top Offset*'i daha küçük bir değer yapın. Tipin *Ramp Max Slope (1/x)* değeri "Sets the
> value for the run (x) to define the maximum slope for the ramp"; *Maximum Incline Length* sahanlık gerekmeden
> önceki en çok yükseltidir.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

> **BimApp bunun adı…** sınırla çizmek: "For more control when designing ramps, sketch the run of the ramp using the
> Boundary and Riser tools"; ayrıca "After creating a ramp, you can edit its boundaries." Sayfa bu araçların adımlarını
> vermiyor; ders onları BimApp adımları diye öğretmez, yalnız adlarını söyler.
> https://example.invalid/removed-link

## 5. Bir korkuluk tipi

1. Proje ağacında **Korkuluk** altında **Çelik 100**'ün yanındaki **…** düğmesine basın. **Çoğalt**, ad `L06-RAIL`,
   **Tamam**.
2. **Tip parametreleri**'nde **Korkuluk yüksekliği** 100 cm, **Dikme aralığı** 12 cm, **Küpeşte kesiti** 5 cm'dir.
   Olduğu gibi bırakın; **Uygula**.

## 6. Merdivende ve rampada korkuluklar

1. **Korkuluk**'u, **Merdivende** kipini, **Korkuluk: L06-RAIL** tipini seçin.
2. Merdivenin sol yarısına tıklayın: sol yanı boyunca bir korkuluk uzanır ve onunla birlikte çıkar. Sağ yarısına
   tıklayın: ikinci korkuluk.
3. Rampada da aynısını yapın: her yarısına bir tıklama. (Kipin adı **Merdivende**, ama rampaları da alır.)
4. Birini seçin: **Örnek parametreleri**'nde düzenlenecek bir yol yok. Merdivendeki korkuluk merdivene aittir:
   merdiveni taşıyın, ardından gelir; merdiveni silin, o da gider.

> **BimApp bunun adı…** *Place on Stair/Ramp* (Railing açılır listesi): korkuluk tipini seçin, sonra "Select the
> host component in the drawing area." Korkuluk merdivenle birlikte de yapılabilir: varsayılan olarak "a railing is
> automatically created when you create a run" (merdivenin *Railing* aracında *None* seçilebilir).
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 7. Elle çizilen bir korkuluk, sonra değişiklik

1. **Kat 1** planını gösterin. **Korkuluk**'u, **Çizgi** kipini seçin.
2. (−60, 448), (−60, 600), (60, 600)'e tıklayın, sonra Enter: Kat 1'de merdivenin üst ucunu çeviren bir korkuluk.
3. Seçin. **Biçim** bloğu yolun üç noktasını listeler. 3. noktanın x'ini 60'tan `160`'a çıkarın: son parça uzar.
4. 1. satırda **+** düğmesine basın (**Bu noktadan sonra bir nokta ekle**): 1. ve 2. noktaların ortasında bir nokta
   belirir. **×** (**Noktayı sil**) ile yeniden kaldırın.

> **BimApp bunun adı…** *Sketch Path* (Railing açılır listesi): yol çizilir ve düzenleme kipi bitirilir. Sonradan
> değiştirmek için: korkuluğu seçin, *Edit Path*, ve Draw araçlarını kullanın. Tipin *Railing Height* değeri "The
> height of the top-most rail in the railing system."
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 8. Kaydedin ve IFC4 indirin

**Kaydet**, sonra **IFC indir**. Merdiven rıht sayısını, rıht yüksekliğini ve basamak genişliğini IFC'nin merdiven
özellik kümesinde taşır; beş korkuluk yüksekliklerini taşır.

## Ne öğrendiniz

- Merdiveni iki seviye belirler; rıht sayısı yükseklikten ve tipin en yüksek rıhtından, kol basamaklardan çıkar.
- Sahanlık kolu merdivenin genişliği kadar uzatır.
- Rampanın eğimi yükseltisinin uzunluğuna oranıdır; ne kadar dik olabileceğini tip söyler.
- Korkuluk ya bir merdivene ya da rampaya aittir ve onu izler, ya da bir seviyede kendi yolu vardır ve nokta nokta
  düzenlenir.

Sırada: tarifler (2-nasil-yapilir.md), parametreler (3-basvuru.md), neden (4-aciklama.md), ayna görevi
(5-ayna-gorevi.md).
