---
title: Bir odanın net alanını ölçmek
summary: Mekan aracıyla duvarların içini doldurup net alanı ve mahal listesini okumak.
---
Bu tarif, duvarları çizilmiş bir odanın net alanını bulmayı anlatır.

1. **Mekan** aracını seçin.
2. Duvarların içine bir kez tıklayın: mekan, duvarların kapattığı alanı doldurur ve alanını üzerine yazar.
3. Mekanı seçip panelde adını verin (Salon, Yatak odası...).
4. Hiçbir şey seçili değilken panelin altındaki **Mahal listesi** bütün mekanları, net alanlarını ve toplamı gösterir; katların **brüt alanı** da oradadır.

Duvarlar kapalı bir halka oluşturmuyorsa mekan dolmaz. O zaman iki köşeye tıklayarak dikdörtgen bir mekan çizebilir ya da ölçüsünü yazabilirsiniz (`4x3`).

Deneyin:

:::compu3d data-title="Net alan" data-tools="room select" data-scene="/sahneler/ev-duvarlar.tr.json"
Mekan aracıyla duvarların içine tıklayıp odanın mekanını doldurun.
```check
count(Mekan) = 1
area(Mekan) = 22.04 ± 0.05
```
:::

Bu evin duvarları 20 cm ve eksenleri 6 m × 4 m: net alan 5,8 m × 3,8 m = 22,04 m². Neden 24 değil: [Brüt ve net alan](~/aciklama/brut-ve-net-alan).
