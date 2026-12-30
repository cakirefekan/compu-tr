---
title: "Tekrar: kolon dizisi"
summary: Bir kolonu tam yerine koyun, bir kopyasını taşıyın ve x4 ile eşit aralıklı bir dizi yapın.
time: 10 dk
---
Bu öğreticide evin güney cephesinin önüne, bir saçak ya da pergola taşıyacakmış gibi, beş kolonluk bir dizi yapacaksınız. Beş kolonu tek tek koymayacaksınız: birini koyup bir kopyasını taşıyacak, aracın bu adımı yinelemesini isteyeceksiniz. Kopyalar eştir; ölçülerini birlikte değiştirebilirsiniz.

Önceki öğreticiyi bitirdiyseniz sahne sizin evinizle başlar; bitirmediyseniz aynısıyla.

## İlk kolonu yerine koyun

1. **Plan**'a basın, **Kolon** aracını seçin ve evin güneyinde, cephenin yaklaşık 1 m önünde bir yere tıklayın. Kolon 30 × 30 cm'dir ve kat yüksekliğindedir.
2. **Esc**'e basın. Kolon seçili kalır. Panelde **Konum**'u `0` ve `-1` yapın (X ve Y; her birinden sonra **Enter**): kolon, Batı Duvar'ın ekseninin hizasında, güney duvarının ekseninden 1 m öndedir.

## Kopyalayın ve yineleyin

1. **Çoğalt**'a basın: kolonun bir eşi yanına gelir ve seçili olur.
2. Panelde kopyanın X'ini `1,5` yapın: iki kolon arasında 1,5 m vardır.
3. Pencerenin altındaki **Değer** kutusuna `x4` yazıp **Enter**'a basın.

Araç son adımı (kopyayı 1,5 m doğuya taşımayı) yineleyerek kopyaları dörde tamamlar: orijinalle birlikte beş kolon olur, sonuncusu X = 6'da, Doğu Duvar'ın ekseninin hizasında. `x5` yazsaydınız altı kolon olurdu: sayı, taşıdığınız kopya dahil kopyaların sayısıdır.

:::compu3d data-title="Kolon dizisi" data-height="700" data-tools="column duplicate move select" data-from="~/ogretici/merdiven-ve-2r-g" data-scene="/sahneler/p-ev-3.tr.json"
Evin güneyine, (0; −1) noktasından başlayan, 1,5 m aralıklı beş kolonluk bir dizi yapın.
```check
count(Kolon) = 5
twins(Kolon "Kolon") = 5
position(Kolon "Kolon") = 0, -1, 0
position(Kolon "Kolon 5") = 6, -1, 0
```
:::

Bir kolonu seçip panelde **Genişlik**'i değiştirirseniz araç değişikliğin yalnız ona mı, aynı tipteki beşine mi uygulanacağını sorar: dizideki kolonlar, pencereler gibi, eştir.

## Ne öğrendiniz

- Tam bir yer, fareyle değil panelden yazılarak verilir.
- Bir kopyayı taşıdıktan sonra `x4`, o adımı yineleyerek dört kopya yapar.
- Çoğaltılan nesneler eştir.
