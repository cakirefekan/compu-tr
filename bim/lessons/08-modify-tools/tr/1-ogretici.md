---
lesson: 08-modify-tools
kind: tutorial
lang: tr
title: "Düzenleme araçları: kırp, hizala, ötele, aynala, böl, dizi, ölçekle, sabitle, hizalı yapıştır"
objectives: [1.8.b, 1.8.c, 1.8.d, 1.8.e, 1.8.f, 1.8.g, 1.8.h]
minutes: 60
tool: bim.compu.tr
---

# Düzenleme araçları: kırp, hizala, ötele, aynala, böl, dizi, ölçekle, sabitle, hizalı yapıştır

Bu derste kabaca çizilmiş duvarlardan başlıyor ve onları düzenleme araçlarıyla bitiriyorsunuz: köşelerine kırpılan
duvarlar, bir aksa hizalanıp belli bir uzaklığa kopyalanan bir duvar, aynalanan bir kanat, bölünen duvarlar, bir
doğru ve bir çember üzerine dizilen kolonlar, ölçeklenen bir duvar, sabitlenen bir duvar ve üst kata yapıştırılan iki
duvar. Önce ders 05 (taşı, kopyala, döndür) gelir.

Ölçülere uyun: ayna görevi (5-ayna-gorevi.md) aynı modeli BimApp ister ve denetleyicisi onu ölçer.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık 60 dakika.


## 1. Proje, akslar, bir duvar tipi

1. **Yeni**. Hiçbir şey seçili değilken **Proje adı**'nı `L08 Duzenleme`, **Uzunluk birimi**'ni **cm** yapın.
2. **Kat 0** planında **Aks**'ı seçin; x = 0, 500 ve 1000'de üç düşey aks (y = −100'den y = 700'e) ve y = 0 ile
   y = 600'de iki yatay aks (x = −100'den x = 1100'e) çizin. Yatayların adını `A` ve `B` yapın (ders 05, adım 1).
3. Proje ağacında **Aileler ve tipler**, **Duvar** altında duvar tipinin yanındaki **…**'ye basın: **Tip
   düzenleyici**, **Çoğalt**, ad `L08-WALL`, **Tamam**, **Uygula**.
4. Bu dersin bütün duvarları için **Duvar**'ı ve **Duvar: L08-WALL** tipini seçin. **Konum çizgisi** duvar
   ortasıdır; aşağıdaki konumlar orta çizgilerdir.

## 2. Köşeye kırp/uzat (1.8.b)

1. Köşelere varmayan dört duvarı tek tek çizin: (50, 0) → (950, 0); (1000, 50) → (1000, 550); (950, 600) → (50, 600);
   (0, 550) → (0, 50). Her birinden sonra Esc.
2. **Kırp/Uzat ▸ köşe**'yi seçin. Alt duvarın ortasına yakın, sonra sağ duvarın ortasına yakın tıklayın: iki uç
   çizgilerinin kesiştiği noktaya gider, köşe kapanır.
3. Öteki üç köşe için de aynısını yapın. Her duvarın kalmasını istediğiniz parçasına tıklayın: kesişen duvarlarda
   köşenin öbür yanındaki parça kesilir.

> **BimApp bunun adı…** *Trim/Extend to Corner* (Modify sekmesi). BimApp sayfası her kırp/uzat kipi için "make
> sure you click the part of the element to be retained." der. Üç kip vardır: köşeye, tek elemanı bir sınıra, birçok
> elemanı bir sınıra.
> https://example.invalid/removed-link

## 3. Bir duvarı aksa hizalayın (1.8.c)

1. (480, 150)'den (480, 450)'ye bir iç duvar çizin. 2 aksından 20 cm uzakta.
2. **Hizala**'yı seçin. Önce 2 aksına tıklayın: o başvurudur, ötekilerin hizalandığı çizgi. Sonra iç duvarın orta
   çizgisine tıklayın: duvar, orta çizgisi 2 aksına (x = 500) oturuncaya kadar yana kayar.
3. İkinci tıklamadan önce araç seçeneklerinde **Kilitle**'yi deneyin (Geri alıp yeniden hizalayın): kilit ikisini
   hizalı tutar; 2 aksı sonra taşınırsa duvar da onunla gider. Kilidi kaldırın ya da bırakın: ayna görevi onu
   denetlemez.

> **BimApp bunun adı…** *Align*. Önce "Select the reference element (the element to align other elements to)",
> sonra hizalanacak eleman. "Select Lock to apply a constraint between the elements as they are aligned." Duvar
> uçlarını bir başvuruya hizalamak duvarları uzatır; ortalarını hizalamak onları taşır.
> https://example.invalid/removed-link

## 4. Ötelenmiş bir kopya, sonra iki duvarı uzatın (1.8.c, 1.8.b)

1. İç duvarı seçin, **Ötele**'yi seçin. Araç seçeneklerinde **Uzaklık**'ı `200` yapın, **Kopya**'yı işaretleyin.
   Duvara, orta çizgisinin hemen sağından tıklayın: tıkladığınız yan, kopyanın gideceği yandır. x = 700'de, y = 150'den
   y = 450'ye bir kopya durur.
2. **Kırp/Uzat ▸ çok**'u seçin. Üst duvara tıklayın: o sınırdır. Sonra iç duvara ve kopyaya, her birinin alt
   yarısına tıklayın: ikisi de üst duvara (y = 600) uzar.
3. **Kırp/Uzat ▸ tek**'i seçin. Alt duvara (sınır), sonra iç duvara tıklayın: y = 0'a uzar. Kopyanın alt ucu
   y = 150'de kalır.

> **BimApp bunun adı…** *Offset* aracı: Graphical ya da Numerical ("Enter a positive number in the Offset box."),
> Options Bar'da *Copy* ve imlecin durduğu yan. "single elements or to chains of elements belonging to the same family"
> üzerinde çalışır. *Trim/Extend Single Element* ve *Trim/Extend Multiple Elements* önce sınırı, sonra elemanları alır.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 5. Bir kanadı aynalayın (1.8.d)

1. Proje ağacında **Dikdörtgen kolon**'un bir tipini `L08-MIR` adıyla çoğaltın (ders 05, adım 3).
2. (1250, 150)'ye bir `L08-MIR` kolonu koyun ve **Dönüş**'ünü 30° yapın.
3. Binadan uzakta, kendi başına, (1100, 100)'den (1400, 100)'e bir kol duvarı çizin.
4. Kolonu ve kol duvarını seçin. **Aynala ▸ eksen çiz**'i seçin. Kopyala açık kalsın. (1100, 300)'e, sonra
   (1400, 300)'e tıklayın: eksen binanın orta çizgisidir, y = 300.
5. (1250, 450)'de aynalanmış bir kolon, y = 500'de aynalanmış bir kol durur. Yeni kolonun **Dönüş**'ünü okuyun: −30°
   (330° olarak gösterilir): ayna görüntüsü öbür yöne döner, kopya dönmezdi.

**Aynala ▸ eksen seç** aynısını zaten var olan bir çizgiyle yapar: bir aks, bir duvarın çizgisi, bir çizgi. Burada
y = 300'de çizgi yok; bu yüzden bir eksen çizdiniz.

> **BimApp bunun adı…** *Mirror - Pick Axis* ve *Mirror - Draw Axis*. Pick Axis'te "pick only a line or a
> reference plane that the cursor can snap to." Kopyalamak yerine taşımak için *Copy*'yi kaldırın.
> https://example.invalid/removed-link

## 6. Bölün: aralıklı ve aralıksız (1.8.e)

1. **Böl**'ü seçin ve sağ duvara (1000, 300)'de tıklayın. Artık iki duvardır, 0–300 ve 300–600, birbirine değen.
2. **Aralıkla böl**'ü seçin, boşluk olarak `2` yazın ve alt duvara (250, 0)'da tıklayın. Artık aralarında 2 cm olan
   iki duvardır.
3. Her parçayı seçin: her biri kendi örnek değerleri olan ayrı bir duvardır.

> **BimApp bunun adı…** *Split Element* ve *Split with Gap*. Split "Cuts an element (such as a wall or pipe) at a
> selected point"; aralıkla "The element splits into 2 independent elements." BimApp Joint Gap'i 1/16" ile 1' arası
> sınırlıdır; araç 0,16–30,48 cm alır, santimetreye çevrilmiş aynı aralık.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 7. Diziler: bir doğruda ve bir çemberde (1.8.f)

1. İki kolon tipi daha çoğaltın: `L08-LIN` ve `L08-RAD`.
2. (0, −200)'e bir `L08-LIN` kolonu koyun. Seçin, **Dizi ▸ doğrusal**'ı seçin. Araç seçeneklerinde **Sayı**'yı `5`
   yapın ve **ikinciye**'yi seçin. Kolonun ortasına tıklayın, sağa gidin, `300` yazın, Enter. Beş kolon 300 cm
   arayla, x = 0'dan x = 1200'e durur. Bu araçta sayı, ilk kolon da içinde olmak üzere bütün kolonların sayısıdır
   (bizim kuralımız): sayın.
3. (−300, 300)'e bir `L08-RAD` kolonu koyun. Seçin, **Dizi ▸ dairesel**, **Sayı** `6`, **ikinciye**. Dönme
   merkezine (−500, 300)'de tıklayın (bir tıklama daha onu taşır), sonra açıyı `60` yazıp Enter'a basın. Altı kolon 200 cm yarıçaplı bir çemberde, 60°
   arayla durur.
4. **sonuncuya** seçilirse verdiğiniz uzaklık ya da açı bütün açıklıktır; ilk ile son arasındaki adımlara bölünür;
   tam bir tur (360°) altısına paylaştırılır, son kolon ilkinin üstüne düşmez (bizim kuralımız). Bir kopyayı aslın
   üstüne koyacak açı (**ikinciye** ile 360°) reddedilir.

> **BimApp bunun adı…** *Array*, linear ya da radial. Number "Specifies the total number of copies (of the
> selected elements) in the array."; *Move To 2nd* üyeler arasındaki aralığı, *Last* "the entire span of the array"
> verir. BimApp üyeleri gruplayabilir (*Group And Associate*); bu araç gruplamaz. BimApp Number'ının ilk elemanı
> sayıp saymadığı sayfada belli değil: BimApp üyeleri sayın.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 8. Bir duvarı ölçekleyin (1.8.g)

1. (200, 900)'den (500, 900)'e bir duvar çizin: 300 cm.
2. Seçin, **Ölçekle**, **Katsayı**'yı `2` yapın. Başlangıcına (200, 900) tıklayın: o, yerinde kalan nokta, merkezdir.
   Duvar artık (800, 900)'e uzanır: 600 cm. Kalınlığı değişmedi: ölçekleme konumları ve uzunlukları değiştirir, duvar
   tipini değil.

> **BimApp bunun adı…** *Scale*. "lines, walls, images, links, DWG and DXF imports, reference planes" üzerinde
> çalışır; sayısal olarak 2 çarpanıyla "the element increases to be twice its original size." "All walls in the
> selection must have the same base level." Sabitlenmiş elemanlar yeniden boyutlandırılamaz.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 9. Bir duvarı sabitleyin (1.8.h)

1. Sol duvarı seçin ve **Sabitle / Çöz**'ü seçin: duvar sabitlenir. **Taşı**'yı deneyin: araç reddeder, duvar sabitlenmiştir.
   **Ölçekle**'yi ya da kopyasız **Ötele**'yi deneyin: onlar da reddedilir.
2. Silin: araç sabitlemeyi çözüp silmeyi isteyip istemediğinizi sorar. Hayır deyin.
3. Yeniden düzenlemek istediğinizde **Sabitle / Çöz** onu çözer. (Şimdi sabit bırakın: sabitleme IFC dosyasında yoktur.)

> **BimApp bunun adı…** pin (*Pin*, Modify sekmesi). "When you pin a modeling element, it cannot be moved."
> Silerken: "BimApp warns you that the element is pinned." Sabitlenmiş bir eleman, üzerinde durduğu kat taşınınca yine
> taşınır.
> https://example.invalid/removed-link

## 10. Kopyalayın ve başka bir kata hizalı yapıştırın (1.8.h)

1. İki iç duvarı (x = 500 ve x = 700) seçin. **Panoya al**'ı seçin.
2. **Hizalı yapıştır ▸ seçili katlara**'yı seçin, araç seçeneklerinde **Kat 1**'i işaretleyip **Yapıştır**'a basın. **Kat 1** planını açın: iki duvar aynı
   plan konumunda, Kat 1'de, aynı yükseklikte durur.
3. Öteki seçenekler: aynı yere (aynı kat ve konum: aslın üstünde bir kopya), bu görünüme ve seçili görünümlere (yalnız
   açıklama elemanları, P2a ders 11), seçilen kata (bir görünüş görünümünde, ders 09).

> **BimApp bunun adı…** *Paste* › *Aligned to Selected Levels*: "you can paste them into one or more levels."
> Ötekiler *Aligned to Selected Views*, *Aligned to Current View*, *Aligned to Same Place* ve *Aligned to Picked
> Level*'dır (bir görünüş görünümünde).
> https://example.invalid/removed-link

## 11. Kaydedin ve IFC4 indirin

**Kaydet**, sonra **IFC indir**. Kendi dosyanızı denetim sayfasına (`app/check/?lesson=08`) bırakabilirsiniz: aracın
modeli ile ayna görevininki aynıdır.

## Ne öğrendiniz

- Kırp/uzat duvarların çizgileri üzerinde çalışır: köşeye, biri bir sınıra, birçoğu bir sınıra; tıkladığınız parça
  kalır.
- Hizala bir elemanı önce tıkladığınız başvuruya taşır; ötele onu yazılan uzaklık kadar imlecin olduğu yana taşır ya
  da kopyalar.
- Ayna görüntüsü kopya değildir: dönüşü öbür yöne çevrilir.
- Bölme, birbirine değen ya da aralıklı iki bağımsız eleman yapar.
- Dizi bir elemanı bir adımla (ikinci üye) ya da bir açıklık boyunca (son üye) yineler.
- Ölçekleme bir merkeze göre uzunlukları ve konumları değiştirir, kalınlıkları değil.
- Sabitleme düzenlemeyi durdurur; hizalı yapıştırma başka bir katta plan konumunu korur.
