---
lesson: 06-stairs-ramps-railings
kind: tutorial
lang: tr
title: "Bir merdiven, bir rampa ve korkulukları"
objectives: [K06.a, K06.b, K06.c]
terms: [stair, stair-run, landing, riser, tread, ramp, railing, sketch]
minutes: 50
tool: bim.compu.tr
---

# Bir merdiven, bir rampa ve korkulukları

Bu derste bir kattan ötekine düz bir merdiven (*stair*) yerleştiriyor, rıhtlarının (*riser*) nasıl hesaplandığına bakıyor, ona bir
sahanlık (*landing*) verip yeniden kaldırıyorsunuz; sonra yarım metre yükselen ve araç önce fazla dik diye reddettiği bir rampa (*ramp*);
sonra korkuluklar (*railing*): ikisi merdivende, ikisi rampada, biri üst katta elle çizilip sonradan değiştirilen.

Ölçülere uyun: en sonda modeli dışa aktaracaksınız ve ders dosyası denetimi bu merdiveni, rampayı ve korkulukları
arar.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık 50 dakika.

## 1. Yeni proje

**Dosya menüsü** › **Yeni proje**; sonra **Dosya menüsü** › **Proje bilgileri…**: **Proje adı** `L06 Merdiven`, **Uzunluk birimi** **cm**, **Tamam**. **Kat 0** ±0'da, **Kat 1** +300
cm'dedir. **Kat 0** planını gösterin.

## 2. Düz bir merdiven

1. **Merdiven**'i seçin; **Tip** seçici **Düz merdiven: Beton** gösterir.
2. Merdivenin alt ucuna, (0, 0)'a tıklayın. İmleci dümdüz yukarı götürün, `448` yazın, Enter. Merdiven bu çizgi
   boyunca, çizdiğiniz yöne çıkarak yerleşir.
3. Seçin ve **Bu elemanın değerleri**'ni okuyun: **Taban seviyesi** **Kat 0**, **Tavan seviyesi** **Kat 1**; bu yüzden
   **Yükseklik** 300 cm'dir (hesaplanır, yazılmaz). **Rıht sayısı** 17, **Rıht yüksekliği** 17,65 cm'dir:
   300 / 18 = 16,7; araç, hiçbir rıht tipin **En yüksek rıht** değerinden (18 cm) yüksek olmasın diye bir sonraki tam
   sayıyı alır. **Basamak genişliği** (*tread*) 28 cm, **Genişlik** 120 cm'dir.
4. Kolu (*run*) sayın: 17 rıht 16 basamak eder (Kat 1'in döşemesi son basamaktır), 16 × 28 = 448 cm. 448'i bu yüzden
   çizdiniz.

Şimdi bilerek bozun:

- **Rıht sayısı**'nı `15` yapın. Rıhtlar 20 cm olur ve **Uyarılar** bloğunda **Rıht en yüksek rıhttan yüksek**
  yazar. Yeniden `17` yapın.
- **Basamak genişliği**'ni `25` yapın: **Basamak en dar basamaktan dar** (tipin **En dar basamak** değeri 28 cm).
  Yeniden `28` yapın.

## 3. Bir sahanlık, sonra geri

1. **Sahanlık şu basamaktan sonra**'yı `8` yapın. Merdivenin artık arasında bir sahanlık olan iki kolu var; sahanlık
   merdivenin genişliği kadar (120 cm) uzundur. **Uyarılar** bloğunda **Çizilen çizgi merdivenin kolundan kısa**
   yazar: kol artık 16 × 28 + 120 = 568 cm.
2. **Biçim** grubunda **Bitiş** y'yi `568` yapın. Uyarı kalkar.
3. Dersin merdiveninde sahanlık yok: **Sahanlık şu basamaktan sonra**'yı yeniden `0`, **Bitiş** y'yi yeniden
   `448` yapın.

## 4. Önce fazla dik bir rampa

1. **Rampa**'yı seçin (tip **Düz rampa: Beton**). (300, 0)'a tıklayın, dümdüz yukarı gidin, `600` yazın, Enter.
2. Seçin. **Tavan seviyesi** **Kat 1**: 6 m'de 300 cm yükselecekti. **Uyarılar** bloğunda **Rampa izin verilenden
   dik: 1/2 > 1/12** yazar (tipin **En dik eğim (1/x)** değeri 12'dir), bir de **Bu yükseltide sahanlık gerekir**
   (300 cm, tipin sahanlıksız izin verdiğinden fazla, 4. adım).
3. **Tavan seviyesi**'ni **Kat 0**, **Üst kaçıklık**'ı `50` yapın. Artık 600 cm'de 50 cm yükseliyor: 1/12, tam
   sınırda izinli; uyarı kalkar. **Uzunluk** 600 cm okur.
4. Tipin **Sahanlıksız en çok yükselti** değeri 75 cm'dir: bundan çok yükselen bir rampa sahanlık gerektiği
   uyarısını alır.
5. Aynı rampa, sınırıyla. **Rampa**'yı ve **Sınır çiz** (*sketch*) kipini seçin. (600, 0) ve (720, 0)'a tıklayın: bu başlangıç
   kenarıdır, rampanın alt ucu, 120 cm genişlik. Sonra karşı kenara, y = 600'de herhangi bir yere tıklayın: ikinci bir
   rampa, 120 cm geniş ve 600 cm uzun, ilkinin biçiminde. Seçip **Genişlik** ve **Uzunluk** değerlerini karşılaştırın.
   Sonra **Geri al** (Ctrl+Z): dersin modelinde tek rampa var. (Aracın sınırı her zaman düz bir dikdörtgendir.)

## 5. Bir korkuluk tipi

1. Proje panelinde **Aileler ve tipler** › **Korkuluk** altında **Çelik 100**'ün yanındaki **…** düğmesine basın. **Çoğalt**, ad `L06-RAIL`,
   **Tamam**.
2. **Tipin değerleri**'nde **Korkuluk yüksekliği** 100 cm, **Dikme aralığı** 12 cm, **Küpeşte kesiti** 5 cm'dir.
   Olduğu gibi bırakın; **Uygula**.

## 6. Merdivende ve rampada korkuluklar

1. **Korkuluk**'u, **Merdivende** kipini, **Korkuluk: L06-RAIL** tipini seçin.
2. Merdivenin sol yarısına tıklayın: sol yanı boyunca bir korkuluk uzanır ve onunla birlikte çıkar. Sağ yarısına
   tıklayın: ikinci korkuluk.
3. Rampada da aynısını yapın: her yarısına bir tıklama. (Kipin adı **Merdivende**, ama rampaları da alır.)
4. Birini seçin: **Bu elemanın değerleri**'nde düzenlenecek bir yol yok. Merdivendeki korkuluk merdivene aittir:
   merdiveni taşıyın, ardından gelir; merdiveni silin, o da gider.

## 7. Elle çizilen bir korkuluk, sonra değişiklik

1. **Kat 1** planını gösterin. **Korkuluk**'u, **Çizgi** kipini seçin.
2. (−60, 448), (−60, 600), (60, 600)'e tıklayın, sonra Enter: Kat 1'de merdivenin üst ucunu çeviren bir korkuluk.
3. Seçin. **Biçim** grubu yolun üç noktasını listeler. 3. noktanın x'ini 60'tan `160`'a çıkarın: son parça uzar.
4. 1. satırda **+** düğmesine basın (**Bu noktadan sonra bir nokta ekle**): 1. ve 2. noktaların ortasında bir nokta
   belirir. **×** (**Noktayı sil**) ile yeniden kaldırın.

## 8. Kaydedin ve IFC4 indirin

**Dosya menüsü** › **Dosyaya kaydet**, sonra **Dosya menüsü** › **IFC indir**. Merdiven rıht sayısını, rıht yüksekliğini ve basamak genişliğini IFC'nin merdiven
özellik kümesinde taşır; beş korkuluk yüksekliklerini taşır. Dosyayı ders dosyası denetimi
sayfasına bırakın (`app/check/?lesson=06`): merdiveni (17 rıht, yükseltisi), rampanın yükseltisini ve L06-RAIL tipindeki
beş korkuluğu yükseklikleriyle okur, henüz uyuşmayanları listeler. Dosya bilgisayarınızdan çıkmaz.

## Ne öğrendiniz

- Merdiveni iki seviye belirler; rıht sayısı yükseklikten ve tipin en yüksek rıhtından, kol basamaklardan çıkar.
- Sahanlık kolu merdivenin genişliği kadar uzatır.
- Rampanın eğimi yükseltisinin uzunluğuna oranıdır; ne kadar dik olabileceğini tip söyler.
- Korkuluk ya bir merdivene ya da rampaya aittir ve onu izler, ya da bir seviyede kendi yolu vardır ve nokta nokta
  düzenlenir.

Sırada: tarifler (2-nasil-yapilir.md), parametreler (3-basvuru.md) ve neden (4-aciklama.md).
