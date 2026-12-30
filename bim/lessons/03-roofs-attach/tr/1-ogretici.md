---
lesson: 03-roofs-attach
kind: tutorial
lang: tr
title: "Beşik çatı ve ona kadar yükselen duvarlar"
objectives: [K03.c, K01.c, K03.d]
terms: [roof, slope, overhang, attach, core, constraints]
minutes: 50
tool: bim.compu.tr
---

# Beşik çatı ve ona kadar yükselen duvarlar

Bu derste 8 × 6 m'lik küçük bir eve çatı (*roof*) koyacaksınız: önce duvarlardan yapılan kırma bir çatı, sonra iki kenarına
eğim (*slope*) vermemesini söyleyerek onu beşik çatıya çevireceksiniz. Alınlıkların altındaki duvarlar 300 cm'de durur ve bir
üçgen açık kalır; üstlerini çatıya bağlarsınız (*attach*), çatıya kadar yükselirler ve eğim değişince onu izlerler. Sonunda bir
duvarın altını bir döşemeye bağlarsınız.

Ölçülere uyun: en sonda evi dışa aktaracaksınız ve ders dosyası denetimi IFC dosyasını bu ölçülerle karşılaştırır.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık 50 dakika.

## 1. Ev

1. **Dosya menüsü** › **Yeni proje**; sonra **Dosya menüsü** › **Proje bilgileri…**: **Proje adı** `L03 Beşik`, **Uzunluk birimi** **cm**, **Tamam**.
2. **Kat 0** planında **Duvar**'ı, **Dikdörtgen**'i, **Duvar: Tuğla 19 + sıva 2+2** tipini (23 cm) seçip (0, 0) ile
   (800, 600)'e tıklayın. **Kat 0**'dan **Kat 1**'e (300 cm) dört duvar.
3. **Döşeme**, **Duvarlardan**, **Döşeme: Betonarme 15 + şap** tipi; bir duvara tıklayın.

## 2. Duvarlardan bir çatı

1. **Kat 0** planında kalın: çatı duvarlar seçilerek yapılır ve duvarlar üstünde durdukları seviyenin planında
   görünür. **Çatı**'yı, **Duvarlardan** kipini ve **Çatı: Ahşap 20** tipini seçin.
2. Planın üstünde **Eğim**'i 30, **Saçak**'ı (*overhang*) 50 yapın; **Duvarın çekirdeğine kadar uzat** kutusunu boş bırakın.
3. Duvarlardan birine tıklayın. Araç kapalı duvar halkasını izler ve çatıyı duvarların üstüne oturtur: çatıyı seçip
   okuyun: **Taban seviyesi** **Kat 1**, **Alt kaçıklık** 0, **Eğim** 30°.
4. **3B**'de bakın: dört eğimli yüz, kırma bir çatı. **Alan**'ı yaklaşık 77,06 m²'dir, eğimli alan: çatının planı
   923 × 723 cm (duvarların dış yüzleri, 823 × 623, artı her yanda 50 cm), ve 66,73 m² ÷ cos 30° = 77,06 m².

Saçağın nereden ölçüldüğünü deneyin: çatıyı **Geri al** (Ctrl+Z), **Duvarın çekirdeğine kadar uzat**'ı işaretleyin ve
yine bir duvara tıklayın. Çatının **Biçim** grubunda köşeler artık 811,5 ve −11,5 yerine 809,5 ve −9,5'te: kenarlar
duvarların çekirdeğinden (tuğla), 2 cm'lik sıvanın içinden başlar ve 50 cm'lik saçak oradan ölçülür. **Geri al**,
kutuyu boşaltın ve bir duvara bir kez daha tıklayın.

## 3. Kırmadan beşiğe: eğim vermeyen kenarlar

1. Çatıyı seçip **Biçim** grubunu açın. Her satır bir köşedir; altında oradan başlayan kenar vardır: **Eğim verir**,
   **Eğim**, **Saçak**.
2. İki kısa kenarı, doğudaki ve batıdaki 6 m'lik kenarları bulun: (811,5, −11,5) köşesinden başlayan ve (−11,5, 611,5)
   köşesinden başlayan kenar. İkisinde de **Eğim verir**'i kaldırın.
3. **3B**'de bakın: uzun kenar boyunca bir mahyada buluşan iki eğimli yüz, ve her uçta doğu ve batı duvarlarının üstünde
   düşey bir üçgen. Çatı artık beşik çatıdır. **Alan**'ı değişmedi (77,06 m²): her yüz yine aynı planın üstünde 30°
   eğimli.

Her kenarın kendi eğimi ve saçağı vardır. Birini deneyin: güney kenarına ((−11,5, −11,5)'ten başlayan) 45 **Eğim**
verip çatıya bakın, sonra 30'a geri alın. Çatının **Bu elemanın değerleri**'ndeki kendi **Eğim**'i, eğim veren bütün
kenarları birden ayarlar.

## 4. Çatıya kadar duvarlar: üstü bağlamak

Her alınlığın altında artık açık bir üçgen var: doğu ve batı duvarları 300 cm'de duruyor.

1. Doğu duvarını (x = 800 boyunca) seçin. **Bu elemanın değerleri**'nde **Bağlantılar** (*constraints*) grubunu açın: en altında **Bağlantı** satırları vardır.
2. **Üstü şuna bağlı**'da çatıyı seçin (**Çatı** ile başlayan tek seçenek). Duvar yükselir ve üstü çatının alt yüzünü
   izler: **3B**'de üçgen kapandı. **Bu elemanın değerleri**'nde **Üstü bağlı** evet der, **Alan** 18,00'den yaklaşık
   **23,94 m²**'ye çıktı.
3. Aynısını batı duvarıyla yapın. (Birkaç duvar bir kerede bağlanabilir: Shift ile seçip **Bağlantılar** grubunda çatıyı
   bir kez seçin.)
4. Kuzey ve güney duvarları 300 cm'de kalır (24,00 m²). Kuzey duvarının üstünü de çatıya bağlayıp bakın: yaklaşık
   312 cm'ye çıkar (24,99 m²). Çatı saçak ucunda, duvarın orta çizgisinin 61,5 cm dışında 300 cm'den başlar ve oradan
   yükselir; bu yüzden duvarın üstünde alt yüzü biraz daha yüksektir. Kuzey duvarının **Üstü şuna bağlı**'sını yeniden
   **—** yapın: bu evde saçak duvarları 300 cm'de durur.

Şimdi çatıyı değiştirip duvarların izlediğini görün: çatıyı seçip **Eğim**'ini 35 yapın. Alınlık duvarları onunla
büyür (her biri yaklaşık 25,42 m²). 30'a geri alın.

Çözüp yeniden bağlayın: doğu duvarını seçip **Üstü şuna bağlı**'yı **—** yapın. Duvar **Üst seviye**'sine iner (300
cm, 18,00 m²) ve **Üstü bağlı** hayır der. Çatıyı yeniden seçin.

## 5. Bir duvarın altı döşemede

1. Kuzey duvarını seçin. **Altı şuna bağlı**'da döşemeyi seçin (**Döşeme** ile başlayan seçenek).
2. Döşemeyi seçip **Seviyeden yükseklik**'ini 15 yapın. Kuzey duvarını yeniden seçin: altı döşemenin üst yüzüyle 15
   cm'ye çıktı (**Altı bağlı** evet, **Alan** 22,80 m²); öteki duvarlar hâlâ 0'dan başlıyor.
3. Döşemenin **Seviyeden yükseklik**'ini 0'a, kuzey duvarının **Altı şuna bağlı**'sını **—**'ye geri alın.

Duvarın üstü üstündeki bir döşemeye, asma tavana ya da çatıya bağlanır; altı altındaki bir döşemeye. Başka bir şey
reddedilir ("Duvar yalnız bir döşemeye, tavana ya da çatıya bağlanır").

## 6. Kaydet ve IFC4 dışa aktar

**Dosya menüsü** › **Dosyaya kaydet**, sonra **Dosya menüsü** › **IFC indir**. Dosyada: çatı, biçimi GABLE_ROOF olan bir IfcRoof, iki çatı parçasından (IfcSlab,
ROOF) oluşur, her birinin PitchAngle'ı 30°; alınlık duvarları saçak duvarlarından yüksek, gerçek biçimleriyle. Dosyayı
ders dosyası denetimi sayfasına bırakın (`app/check/?lesson=03`): bunları ve duvarların yüksekliklerini okur, henüz
uyuşmayanları listeler (4-aciklama.md). Dosya bilgisayarınızdan çıkmaz.

## Ne öğrendiniz

- İzdüşüm çatısı kapalı bir kenar döngüsüdür; her kenar eğim verip vermeyeceğine, hangi açıyla, hangi saçakla
  olacağına karar verir. Karşılıklı iki eğimli kenar beşik, biri tek eğimli, hepsi kırma çatı yapar.
- Duvarlardan yapılınca kenarlar duvarların dış yüzlerine, *çekirdeğe kadar uzat* ile çekirdek (*core*) yüzlerine oturur;
  saçak oradan ölçülür.
- Üstü bir çatıya bağlanan duvar çatının alt yüzünü izler ve izlemeyi sürdürür; çözülünce seviye kısıtına döner.
- Bir duvarın altı bir döşemeye bağlanabilir.

Sonra: tarifler (2-nasil-yapilir.md), kurallar (3-basvuru.md) ve nedenleri (4-aciklama.md).
