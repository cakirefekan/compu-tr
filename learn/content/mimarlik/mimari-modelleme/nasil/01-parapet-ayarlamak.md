---
title: Pencere parapetini ayarlamak
summary: Bir pencerenin alt kenarının yerden yüksekliğini (parapet) değiştirmek.
---
Bu tarif, duvara konmuş bir pencerenin parapet yüksekliğini değiştirmeyi anlatır. Pencere koymayı bilmiyorsanız önce [Pencere ve kapı yerleştirmek](~/ogretici/pencere-ve-kapi) öğreticisine bakın.

1. Pencereyi seçin (sahnede ya da ağaçta).
2. Sağdaki panelde **Ölçüler** altındaki **Parapet yüksekliği**'ne yeni değeri yazın ve **Enter**'a basın.
3. Pencere duvarda yukarı ya da aşağı kayar; açıklık onunla birlikte yeniden açılır.

Aynı pencerenin kopyaları birlikte değişir. Yalnız birini değiştirmek için panel sorduğunda **Yalnız bu**'yu seçin.

Deneyin:

:::compu3d data-title="Parapet" data-tools="library select" data-scene="/sahneler/ev-duvarlar.tr.json"
Güney Duvar'a bir pencere koyun ve parapet yüksekliğini 1,1 m yapın.
```check
count(Pencere, bağlı = "Güney Duvar") = 1
sill(Pencere) = 1.1
```
:::

Mutfak ve banyo pencerelerinde tezgah ya da duş üstünde kalmak için parapet çoğu zaman daha yüksektir. Yaygın değerler: [Yaygın mimari ölçüler](~/basvuru/yaygin-olculer#acikliklar).
