---
lesson: 03-roofs-attach
kind: tutorial
lang: tr
title: "Beşik çatı ve ona kadar yükselen duvarlar"
objectives: [1.3.c, 1.1.c, 1.3.d]
minutes: 50
tool: bim.compu.tr
---

# Beşik çatı ve ona kadar yükselen duvarlar

Bu derste 8 × 6 m'lik küçük bir eve çatı koyacaksınız: önce duvarlardan yapılan kırma bir çatı, sonra iki kenarına
eğim vermemesini söyleyerek onu beşik çatıya çevireceksiniz. Alınlıkların altındaki duvarlar 300 cm'de durur ve bir
üçgen açık kalır; üstlerini çatıya bağlarsınız, çatıya kadar yükselirler ve eğim değişince onu izlerler. Sonunda bir
duvarın altını bir döşemeye bağlarsınız.

Ölçülere uyun: ayna görevi (5-ayna-gorevi.md) aynı evi başka bir BIM programında kurdurur ve IFC dosyasını bunlarla
denetler.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık 50 dakika.

## 1. Ev

1. **Yeni**. **Proje adı**'nı `L03 Beşik`, **Uzunluk birimi**'ni **cm** yapın.
2. **Kat 0** planında **Duvar**'ı, **Dikdörtgen**'i, **Duvar: Tuğla 19 + sıva 2+2** tipini (23 cm) seçip (0, 0) ile
   (800, 600)'e tıklayın. **Kat 0**'dan **Kat 1**'e (300 cm) dört duvar.
3. **Döşeme**, **Duvarlardan**, **Döşeme: Betonarme 15 + şap** tipi; bir duvara tıklayın.

## 2. Duvarlardan bir çatı

1. **Kat 0** planında kalın: çatı duvarlar seçilerek yapılır ve duvarlar üstünde durdukları seviyenin planında
   görünür. **Çatı**'yı, **Duvarlardan** kipini ve **Çatı: Ahşap 20** tipini seçin.
2. Planın üstünde **Eğim**'i 30, **Saçak**'ı 50 yapın; **Duvarın çekirdeğine kadar uzat** kutusunu boş bırakın.
3. Duvarlardan birine tıklayın. Araç kapalı duvar halkasını izler ve çatıyı duvarların üstüne oturtur: çatıyı seçip
   okuyun: **Taban seviyesi** **Kat 1**, **Alt kaçıklık** 0, **Eğim** 30°.
4. **3B**'de bakın: dört eğimli yüz, kırma bir çatı. **Alan**'ı yaklaşık 77,06 m²'dir, eğimli alan: çatının planı
   923 × 723 cm (duvarların dış yüzleri, 823 × 623, artı her yanda 50 cm), ve 66,73 m² ÷ cos 30° = 77,06 m².

Saçağın nereden ölçüldüğünü deneyin: çatıyı **Geri al** (Ctrl+Z), **Duvarın çekirdeğine kadar uzat**'ı işaretleyin ve
yine bir duvara tıklayın. Çatının **Biçim** bloğunda köşeler artık 811,5 ve −11,5 yerine 809,5 ve −9,5'te: kenarlar
duvarların çekirdeğinden (tuğla), 2 cm'lik sıvanın içinden başlar ve 50 cm'lik saçak oradan ölçülür. **Geri al**,
kutuyu boşaltın ve bir duvara bir kez daha tıklayın.

> **BimApp bunun adı…** *Roof by Footprint*. İzdüşüm kapalı bir döngü olarak çizilir ya da seçilir; "When using
> Pick Walls, you can specify the overhang before you sketch the roof" (duvar seçerken saçak önceden verilir), ve
> *Extend to wall core* saçağı duvarın çekirdeğinden ölçer (varsayılan olarak dış bitmiş yüzden ölçülür). Çatının
> yerini *Base Level* ve *Base Offset From Level* verir; en alt seviyede BimApp çatıyı yukarı taşımayı önerir.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 3. Kırmadan beşiğe: eğim vermeyen kenarlar

1. Çatıyı seçip **Biçim** bloğunu açın. Her satır bir köşedir; altında oradan başlayan kenar vardır: **Eğim verir**,
   **Eğim**, **Saçak**.
2. İki kısa kenarı, doğudaki ve batıdaki 6 m'lik kenarları bulun: (811,5, −11,5) köşesinden başlayan ve (−11,5, 611,5)
   köşesinden başlayan kenar. İkisinde de **Eğim verir**'i kaldırın.
3. **3B**'de bakın: uzun kenar boyunca bir mahyada buluşan iki eğimli yüz, ve her uçta doğu ve batı duvarlarının üstünde
   düşey bir üçgen. Çatı artık beşik çatıdır. **Alan**'ı değişmedi (77,06 m²): her yüz yine aynı planın üstünde 30°
   eğimli.

Her kenarın kendi eğimi ve saçağı vardır. Birini deneyin: güney kenarına ((−11,5, −11,5)'ten başlayan) 45 **Eğim**
verip çatıya bakın, sonra 30'a geri alın. Çatının **Örnek parametreleri**'ndeki kendi **Eğim**'i, eğim veren bütün
kenarları birden ayarlar.

> **BimApp bunun adı…** *Defines Roof Slope*, her sınır çizgisinin bir özelliği: "For footprint roofs, specifies a
> roof line to be a slope-defining line" (izdüşüm çatıda çizgiyi eğim veren çizgi yapar). Değiştirmek için çizim
> kipinde çizgiyi seçip Properties paletinde *Defines Roof Slope*'a tıklanır. Çatının *Slope*'u eğim veren bütün
> çizgileri "without the need to edit the sketch" (çizimi düzenlemeden) değiştirir.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 4. Çatıya kadar duvarlar: üstü bağlamak

Her alınlığın altında artık açık bir üçgen var: doğu ve batı duvarları 300 cm'de duruyor.

1. Doğu duvarını (x = 800 boyunca) seçin. Parametrelerinin altında bir **Bağlantı** bloğu vardır.
2. **Üstü şuna bağlı**'da çatıyı seçin (**Çatı** ile başlayan tek seçenek). Duvar yükselir ve üstü çatının alt yüzünü
   izler: **3B**'de üçgen kapandı. **Örnek parametreleri**'nde **Üstü bağlı** evet der, **Alan** 18,00'den yaklaşık
   **23,94 m²**'ye çıktı.
3. Aynısını batı duvarıyla yapın. (Birkaç duvar bir kerede bağlanabilir: Shift ile seçip **Bağlantı** bloğunda çatıyı
   bir kez seçin.)
4. Kuzey ve güney duvarları 300 cm'de kalır (24,00 m²). Kuzey duvarının üstünü de çatıya bağlayıp bakın: yaklaşık
   312 cm'ye çıkar (24,99 m²). Çatı saçak ucunda, duvarın orta çizgisinin 61,5 cm dışında 300 cm'den başlar ve oradan
   yükselir; bu yüzden duvarın üstünde alt yüzü biraz daha yüksektir. Kuzey duvarının **Üstü şuna bağlı**'sını yeniden
   **—** yapın: bu evde saçak duvarları 300 cm'de durur.

Şimdi çatıyı değiştirip duvarların izlediğini görün: çatıyı seçip **Eğim**'ini 35 yapın. Alınlık duvarları onunla
büyür (her biri yaklaşık 25,42 m²). 30'a geri alın.

Çözüp yeniden bağlayın: doğu duvarını seçip **Üstü şuna bağlı**'yı **—** yapın. Duvar **Üst seviye**'sine iner (300
cm, 18,00 m²) ve **Üstü bağlı** hayır der. Çatıyı yeniden seçin.

> **BimApp bunun adı…** *Attach Top/Base* (Modify | Walls sekmesi): duvarlar seçilir, *Top* ya da *Base* seçilir,
> sonra eleman seçilir. Bu "a floor, a roof, a ceiling, a reference plane, or another wall" olabilir (bir döşeme,
> çatı, tavan, referans düzlemi ya da üstteki/alttaki başka bir duvar). Duvarın yüksekliği sonra "increases or
> decreases as necessary". *Detach Top/Base* (ya da *Detach All*) çözer. Salt okunur *Top is Attached* ve *Base Is
> Attached* özellikleri durumu gösterir.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 5. Bir duvarın altı döşemede

1. Kuzey duvarını seçin. **Altı şuna bağlı**'da döşemeyi seçin (**Döşeme** ile başlayan seçenek).
2. Döşemeyi seçip **Seviyeden yükseklik**'ini 15 yapın. Kuzey duvarını yeniden seçin: altı döşemenin üst yüzüyle 15
   cm'ye çıktı (**Altı bağlı** evet, **Alan** 22,80 m²); öteki duvarlar hâlâ 0'dan başlıyor.
3. Döşemenin **Seviyeden yükseklik**'ini 0'a, kuzey duvarının **Altı şuna bağlı**'sını **—**'ye geri alın.

Duvarın üstü üstündeki bir döşemeye, asma tavana ya da çatıya bağlanır; altı altındaki bir döşemeye. Başka bir şey
reddedilir ("Duvar yalnız bir döşemeye, tavana ya da çatıya bağlanır").

## 6. Kaydet ve IFC4 dışa aktar

**Kaydet**, sonra **IFC indir**. Dosyada: çatı, biçimi GABLE_ROOF olan bir IfcRoof, iki çatı parçasından (IfcSlab,
ROOF) oluşur, her birinin PitchAngle'ı 30°; alınlık duvarları saçak duvarlarından yüksek, gerçek biçimleriyle. Ayna
görevinin denetleyicisi bunları okur (4-aciklama.md).

## Ne öğrendiniz

- İzdüşüm çatısı kapalı bir kenar döngüsüdür; her kenar eğim verip vermeyeceğine, hangi açıyla, hangi saçakla
  olacağına karar verir. Karşılıklı iki eğimli kenar beşik, biri tek eğimli, hepsi kırma çatı yapar.
- Duvarlardan yapılınca kenarlar duvarların dış yüzlerine, *çekirdeğe kadar uzat* ile çekirdek yüzlerine oturur;
  saçak oradan ölçülür.
- Üstü bir çatıya bağlanan duvar çatının alt yüzünü izler ve izlemeyi sürdürür; çözülünce seviye kısıtına döner.
- Bir duvarın altı bir döşemeye bağlanabilir.

Sonra: tarifler (2-nasil-yapilir.md), kurallar (3-basvuru.md), nedenleri (4-aciklama.md) ve aynı ev BimApp
(5-ayna-gorevi.md).
