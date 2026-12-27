---
title: Zeminden hacme
summary: Ölçüsüyle bir zemin çizin ve onu kat yüksekliğine çekin.
time: 10 dk
---
Bir mimari model çoğu zaman bir planla başlar. Bu öğreticide 6,25 m × 4,25 m'lik bir zemin çizecek ve onu 2,8 m yüksekliğinde bir hacme dönüştüreceksiniz.

Bu ölçüler bütün eğitim boyunca aynı odanındır: duvar eksenlerinden 6 m × 4 m, 25 cm'lik dış duvarlı bir oda. Eksenden dışa yarım duvar (12,5 cm) eklenince dış ölçü 6,25 m × 4,25 m olur. Sonraki öğreticiler bu odaya duvar, kapı, pencere, ikinci bir kat ve çatı ekleyecek.

## Zemini çizin

**Dikdörtgen** aracını seçin (kısayolu R). Yerde ilk köşeye tıklayın, sonra `6,25x4,25` yazıp **Enter**'a basın.

:::compu3d data-title="Zemin" data-tools="rect"
Dikdörtgen aracıyla yere 6,25 m × 4,25 m'lik bir zemin çizin: ilk köşeye tıklayın, 6,25x4,25 yazıp Enter'a basın.
```json
{"unit":"m","objects":[]}
```
```check
count = 1
width(*) = 6.25
depth(*) = 4.25
faces(*) = 1
```
:::

Çizerken pencerenin altındaki **Değer** kutusu ölçüleri gösterir. Yazdığınız her sayı bu sahnede metredir; isterseniz birimiyle de yazabilirsiniz: `450 cm`.

## Hacme çekin

Şimdi aynı zemini **Çek-it** aracıyla (P) yukarı çekin. Zemine tıklayın, `2,8` yazıp **Enter**'a basın.

:::compu3d data-title="Hacim" data-tools="pushpull" data-from="previous" data-scene="/sahneler/hacim.tr.json"
Zemini Çek-it ile 2,8 m yukarı çekin: zemine tıklayın, 2,8 yazıp Enter'a basın.
```check
height(*) = 2.8
faces(*) = 6
closed(*) = yes
```
:::

Tek başına duran bir yüz çekilince altı da kapanır: sonuç altı yüzlü, kapalı bir gövdedir. Mimarlar buna **kütle** der: henüz duvarı, döşemesi olmayan, yalnızca boyutları olan bir hacim.

## Ne öğrendiniz

- Ölçüyü fareyle değil, yazarak verirsiniz: `6,25x4,25`, `2,8`.
- Bir yüz çekilince kapalı bir hacim olur. Kapalı olmanın neden önemli olduğunu [Yüzler, kenarlar ve katılar](~/aciklama/yuzler-ve-katilar) anlatıyor.
