---
title: Bir odanın net alanını ölçmek
summary: Mahal aracıyla duvarların içini doldurup net alanı ve mahal listesini okumak.
---
Bu tarif, duvarları çizilmiş bir odanın net alanını bulmayı anlatır.

1. **Mahal** aracını seçin.
2. Duvarların içine bir kez tıklayın: mahal, duvarların kapattığı alanı doldurur ve alanını üzerine yazar.
3. Mahali seçip panelde adını verin (Salon, Yatak odası...).
4. Hiçbir şey seçili değilken panelin altındaki **Mahal listesi** bütün mahalleri, net alanlarını ve toplamı gösterir; katların **brüt alanı** da oradadır.

Duvarlar kapalı bir halka oluşturmuyorsa mahal dolmaz. O zaman iki köşeye tıklayarak dikdörtgen bir mahal çizebilir ya da ölçüsünü yazabilirsiniz (`4x3`).

Deneyin:

:::compu3d data-title="Net alan" data-tools="room select" data-scene="/sahneler/ev-duvarlar.tr.json"
Mahal aracıyla duvarların içine tıklayıp odanın mahalini doldurun.
```check
count(Mahal) = 1
area(Mahal) = 21.56 ± 0.05
```
:::

Bu evin duvarları 25 cm ve eksenleri 6 m × 4 m: net alan 5,75 m × 3,75 m = 21,56 m². Neden 24 değil: [Brüt ve net alan](~/aciklama/brut-ve-net-alan).
