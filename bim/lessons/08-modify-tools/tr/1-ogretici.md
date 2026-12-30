---
lesson: 08-modify-tools
kind: tutorial
lang: tr
title: "Düzenleme araçları: kırp, hizala, ötele, aynala, böl, dizi, ölçekle, sabitle, hizalı yapıştır"
objectives: [K08.b, K08.c, K08.d, K08.e, K08.f, K08.g, K08.h]
terms: [trim-extend, align, offset-tool, mirror, split, array, scale-tool, pin, paste-in-place]
minutes: 60
tool: bim.compu.tr
---

# Düzenleme araçları: kırp, hizala, ötele, aynala, böl, dizi, ölçekle, sabitle, hizalı yapıştır

Bu derste kabaca çizilmiş duvarlardan başlıyor ve onları düzenleme araçlarıyla bitiriyorsunuz: köşelerine kırpılan
duvarlar, bir aksa hizalanıp (*align*) belli bir uzaklığa kopyalanan bir duvar, aynalanan (*mirror*) bir kanat, bölünen (*split*) duvarlar, bir
doğru ve bir çember üzerine dizilen (*array*) kolonlar, ölçeklenen (*scale*) bir duvar, sabitlenen (*pin*) bir duvar ve üst kata yapıştırılan (*paste in place*) iki
duvar. Önce ders 05 (taşı, kopyala, döndür) gelir.

Ölçülere uyun: sonunda modeli dışa aktarırsınız ve ders dosyası denetimi (adım 11) onu ölçer.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık 60 dakika.

## 1. Proje, akslar, bir duvar tipi

1. **Dosya menüsü** › **Yeni proje**; sonra **Dosya menüsü** › **Proje bilgileri…**: **Proje adı** `L08 Duzenleme`, **Uzunluk birimi** **cm**, **Tamam**.
2. **Kat 0** planında **Aks**'ı seçin; x = 0, 500 ve 1000'de üç düşey aks (y = −100'den y = 700'e) ve y = 0 ile
   y = 600'de iki yatay aks (x = −100'den x = 1100'e) çizin. Yatayların adını `A` ve `B` yapın (ders 05, adım 1).
3. Proje panelinde **Aileler ve tipler** › **Duvar** altında duvar tipinin yanındaki **…**'ye basın: **Tip
   düzenleyici**, **Çoğalt**, ad `L08-WALL`, **Tamam**, **Uygula**.
4. Bu dersin bütün duvarları için **Duvar**'ı ve **Duvar: L08-WALL** tipini seçin. **Konum çizgisi** duvar
   ortasıdır; aşağıdaki konumlar orta çizgilerdir.

Bu dersin düzenleme araçları nerede: bir şey seçiliyken çizimin altındaki seçim çubuğunda (**Taşı**, **Kopyala**,
**Döndür**, **Aynala**, **Hizala**, **Kırp/Uzat** (*trim/extend*), **Böl**; seyrek olanlar ve çubuğa sığmayanlar onun **Diğer**
menüsünde). Hiçbir şey seçili değilken hepsi **Tümü** › **Değiştir**'dedir (0 tuşu); **Komut ara** (Ctrl K) adıyla bulur.

## 2. Köşeye kırp/uzat (K08.b)

1. Köşelere varmayan dört duvarı tek tek çizin: (50, 0) → (950, 0); (1000, 50) → (1000, 550); (950, 600) → (50, 600);
   (0, 550) → (0, 50). Her birinden sonra Esc.
2. **Kırp/Uzat ▸ köşe**'yi seçin. Alt duvarın ortasına yakın, sonra sağ duvarın ortasına yakın tıklayın: iki uç
   çizgilerinin kesiştiği noktaya gider, köşe kapanır.
3. Öteki üç köşe için de aynısını yapın. Her duvarın kalmasını istediğiniz parçasına tıklayın: kesişen duvarlarda
   köşenin öbür yanındaki parça kesilir.

## 3. Bir duvarı aksa hizalayın (K08.c)

1. (480, 150)'den (480, 450)'ye bir iç duvar çizin. 2 aksından 20 cm uzakta.
2. **Hizala**'yı seçin. Önce 2 aksına tıklayın: o başvurudur, ötekilerin hizalandığı çizgi. Sonra iç duvarın orta
   çizgisine tıklayın: duvar, orta çizgisi 2 aksına (x = 500) oturuncaya kadar yana kayar.
3. İkinci tıklamadan önce araç seçeneklerinde **Kilitle**'yi deneyin (Geri alıp yeniden hizalayın): kilit ikisini
   hizalı tutar; 2 aksı sonra taşınırsa duvar da onunla gider. Kilidi kaldırın ya da bırakın: dosya denetimi ona
   bakmaz (IFC dosyası kilidi taşımaz).

## 4. Ötelenmiş bir kopya, sonra iki duvarı uzatın (K08.c, K08.b)

1. İç duvarı seçin, **Ötele**'yi (*offset*) seçin. Araç seçeneklerinde **Uzaklık**'ı `200` yapın, **Kopya**'yı işaretleyin.
   Duvara, orta çizgisinin hemen sağından tıklayın: tıkladığınız yan, kopyanın gideceği yandır. x = 700'de, y = 150'den
   y = 450'ye bir kopya durur.
2. **Kırp/Uzat ▸ çok**'u seçin. Üst duvara tıklayın: o sınırdır. Sonra iç duvara ve kopyaya, her birinin alt
   yarısına tıklayın: ikisi de üst duvara (y = 600) uzar.
3. **Kırp/Uzat ▸ tek**'i seçin. Alt duvara (sınır), sonra iç duvara tıklayın: y = 0'a uzar. Kopyanın alt ucu
   y = 150'de kalır.

## 5. Bir kanadı aynalayın (K08.d)

1. Proje panelinde **Aileler ve tipler** › **Kolon** altında **Dikdörtgen kolon**'un bir tipini `L08-MIR` adıyla çoğaltın (ders 05, adım 3).
2. (1250, 150)'ye bir `L08-MIR` kolonu koyun ve **Dönüş**'ünü 30° yapın.
3. Binadan uzakta, kendi başına, (1100, 100)'den (1400, 100)'e bir kol duvarı çizin.
4. Kolonu ve kol duvarını seçin. **Aynala ▸ eksen çiz**'i seçin. Kopyala açık kalsın. (1100, 300)'e, sonra
   (1400, 300)'e tıklayın: eksen binanın orta çizgisidir, y = 300.
5. (1250, 450)'de aynalanmış bir kolon, y = 500'de aynalanmış bir kol durur. Yeni kolonun **Dönüş**'ünü okuyun: −30°
   (330° olarak gösterilir): ayna görüntüsü öbür yöne döner, kopya dönmezdi.

**Aynala ▸ eksen seç** aynısını zaten var olan bir çizgiyle yapar: bir aks, bir duvarın çizgisi, bir çizgi. Burada
y = 300'de çizgi yok; bu yüzden bir eksen çizdiniz.

## 6. Bölün: aralıklı ve aralıksız (K08.e)

1. **Böl**'ü seçin ve sağ duvara (1000, 300)'de tıklayın. Artık iki duvardır, 0–300 ve 300–600, birbirine değen.
2. **Aralıkla böl**'ü seçin, boşluk olarak `2` yazın ve alt duvara (250, 0)'da tıklayın. Artık aralarında 2 cm olan
   iki duvardır.
3. Her parçayı seçin: her biri kendi örnek değerleri olan ayrı bir duvardır.

## 7. Diziler: bir doğruda ve bir çemberde (K08.f)

1. İki kolon tipi daha çoğaltın: `L08-LIN` ve `L08-RAD`.
2. (0, −200)'e bir `L08-LIN` kolonu koyun. Seçin, **Dizi ▸ doğrusal**'ı seçin. Araç seçeneklerinde **Sayı**'yı `5`
   yapın ve **ikinciye**'yi seçin. Kolonun ortasına tıklayın, sağa gidin, `300` yazın, Enter. Beş kolon 300 cm
   arayla, x = 0'dan x = 1200'e durur. Bu araçta sayı, ilk kolon da içinde olmak üzere bütün kolonların sayısıdır: sayın.
3. (−300, 300)'e bir `L08-RAD` kolonu koyun. Seçin, **Dizi ▸ dairesel**, **Sayı** `6`, **ikinciye**. Dönme
   merkezine (−500, 300)'de tıklayın (bir tıklama daha onu taşır), sonra açıyı `60` yazıp Enter'a basın. Altı kolon 200 cm yarıçaplı bir çemberde, 60°
   arayla durur.
4. **sonuncuya** seçilirse verdiğiniz uzaklık ya da açı bütün açıklıktır; ilk ile son arasındaki adımlara bölünür;
   tam bir tur (360°) altısına paylaştırılır, son kolon ilkinin üstüne düşmez. Bir kopyayı aslın
   üstüne koyacak açı (**ikinciye** ile 360°) reddedilir.

## 8. Bir duvarı ölçekleyin (K08.g)

1. (200, 900)'den (500, 900)'e bir duvar çizin: 300 cm.
2. Seçin, **Ölçekle**, **Katsayı**'yı `2` yapın. Başlangıcına (200, 900) tıklayın: o, yerinde kalan nokta, merkezdir.
   Duvar artık (800, 900)'e uzanır: 600 cm. Kalınlığı değişmedi: ölçekleme konumları ve uzunlukları değiştirir, duvar
   tipini değil.

## 9. Bir duvarı sabitleyin (K08.h)

1. Sol duvarı seçin ve **Sabitle / Çöz**'ü seçin: duvar sabitlenir. **Taşı**'yı deneyin: araç reddeder, duvar sabitlenmiştir.
   **Ölçekle**'yi ya da kopyasız **Ötele**'yi deneyin: onlar da reddedilir.
2. Silin: araç sabitlemeyi çözüp silmeyi isteyip istemediğinizi sorar. Hayır deyin.
3. Yeniden düzenlemek istediğinizde **Sabitle / Çöz** onu çözer. (Şimdi sabit bırakın: sabitleme IFC dosyasında yoktur.)

## 10. Kopyalayın ve başka bir kata hizalı yapıştırın (K08.h)

1. İki iç duvarı (x = 500 ve x = 700) seçin. **Panoya al**'ı seçin.
2. **Hizalı yapıştır ▸ seçili katlara**'yı seçin, araç seçeneklerinde **Kat 1**'i işaretleyip **Yapıştır**'a basın. **Kat 1** planını açın: iki duvar aynı
   plan konumunda, Kat 1'de, aynı yükseklikte durur.
3. Öteki seçenekler: aynı yere (aynı kat ve konum: aslın üstünde bir kopya), bu görünüme ve seçili görünümlere (yalnız
   açıklama elemanları, P2a ders 11), seçilen kata (bir görünüş görünümünde, ders 09).

## 11. Kaydedin ve IFC4 indirin

**Dosya menüsü** › **Dosyaya kaydet**, sonra **Dosya menüsü** › **IFC indir**. Ders dosyası denetimini (`app/check/?lesson=08`) açın ve dosyayı üzerine bırakın: köşeleri,
iç duvarları, aynalanan kanadı, aralığı, dizileri, ölçeklenen duvarı ve Kat 1'deki duvarları ölçer. Her satır yeşil
olmalı; kırmızı bir satır yeniden yapılacak adımı söyler. Dosya bilgisayarınızdan çıkmaz.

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
