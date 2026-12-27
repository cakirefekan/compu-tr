---
title: Pencere ve kapı yerleştirmek
summary: Kütüphaneden pencere ve kapı seçip duvarlara yerleştirin; duvar kendiliğinden açılır.
time: 15 dk
---
Bu öğreticide önceki öğreticide çizdiğiniz odanın duvarlarına kütüphaneden pencere ve kapı koyacaksınız. Bunlar duvara bağlanır: duvarda kendi açıklıklarını açarlar, taşınınca açıklık da taşınır, silinince duvar kapanır.

## Yönleri bulun

Önceki öğreticiyi bitirdiyseniz sahne sizin odanızla başlar; bitirmediyseniz aynısıyla: eksenleri 6 m × 4 m, 25 cm'lik dört duvar ve içinde Salon. Sağdaki ağaçta bir duvarın adına tıklayın: sahnede seçilir. Duvarlara verdiğiniz adlar burada işe yarar: **Güney Duvar** kuzeyin karşısındaki uzun kenardır.

## Pencereleri koyun

**Kütüphane**'yi açın, **Pencere**'yi seçin ve Güney Duvar'a tıklayın: pencere yerine oturur, duvar açılır. Aynı duvara ikinci bir pencere, Kuzey Duvar'a bir pencere daha koyun. Pencere koymayı bitirince **Esc**'e basın.

## Kapıyı koyun

Kütüphaneden **Kapı**'yı seçip **Doğu Duvar**'a tıklayın.

:::compu3d data-title="Pencere ve kapı" data-height="700" data-tools="library select move" data-from="~/ogretici/duvar-araciyla-oda" data-scene="/sahneler/ev-oda.tr.json"
Güney Duvar'a iki, Kuzey Duvar'a bir pencere; Doğu Duvar'a bir kapı koyun.
```check
count(Pencere, bağlı = "Güney Duvar") = 2
count(Pencere, bağlı = "Kuzey Duvar") = 1
count(Kapı, bağlı = "Doğu Duvar") = 1
sill(Pencere) = 0.9
```
:::

Bir pencereyi seçince panelde ölçüleri görünür: genişlik 1,2 m, yükseklik 1,2 m, **parapet yüksekliği** 0,9 m: ikinci öğreticide elle açtığınız pencerenin ölçüleri. Kapı da oradaki gibi 0,9 m × 2,1 m'dir. Pencereyi **Taşı** ile duvar boyunca kaydırabilirsiniz; açıklık onunla birlikte gider.

## Ne öğrendiniz

- Pencere ve kapı bir duvara bağlıdır; açıklık ayrıca çizilmez.
- Kütüphane öğelerinin ölçüleri panelden değişir. Bir pencerenin parapetini değiştirmek için: [Pencere parapetini ayarlamak](~/nasil/parapet-ayarlamak).
