---
title: Merdiven ve 2R+G
summary: Zemin kattan üst kata bir merdiven koyun; basamak sayısını değiştirip merdiven kuralını okuyun.
time: 15 dk
---
Bu öğreticide eve, zemin kattan üst kata çıkan bir merdiven koyacaksınız. Merdiven, parametrik bir nesnenin iyi bir örneğidir: siz yalnızca ilk basamağın yerini ve basamak sayısını verirsiniz; rıhtın yüksekliği, basamağın derinliği ve kolun boyu kat yüksekliğinden hesaplanır. Araç, sonuçları merdiven kuralına göre de denetler.

Önceki öğreticiyi bitirdiyseniz sahne sizin evinizle başlar; bitirmediyseniz aynısıyla.

## Merdiveni koyun

1. Görünüm düğmelerinden **Plan**'a basın.
2. **Merdiven** aracını seçin. Fareyi plana getirin: kesik çizgiler merdivenin izini gösterir. Merdiven önce kuzeye çıkar; oda o yönde yalnızca 3,75 m derinliğindedir ve merdiven sığmaz. **Sağ ok** tuşuna bir kez basın: iz doğuya döner.
3. İlk basamağı odanın güneybatı köşesine, batı duvarının iç yüzüne yakın tıklayın; merdiven güney duvarı boyunca doğuya çıksın.

Araç merdiveni Zemin Kat'a koyar ve üstteki döşemede boşluğunu açar. Merdiven bir duvarın içinden geçerse araç bunu söyler: geri alıp (Ctrl+Z) biraz içeriye tıklayın.

## Basamak sayısını değiştirin

**Esc**'e basın, **Seç** aracıyla merdivene tıklayın. Panelde **Basamak sayısı** 19'dur ve altında her değer sınırıyla birlikte yazar: rıht 15,8 cm (en çok 18), basamak 30 cm (en az 27), 2R+G 61,6 cm (60 ile 64 arası).

1. **Basamak sayısı**'na `16` yazıp **Enter**'a basın. Araç kabul etmez: bu kat yüksekliğinde 17 ile 21 arası basamak olabileceğini söyler. 16 basamakla her rıht 18,75 cm olurdu.
2. `17` yazıp **Enter**'a basın. Rıht 17,6 cm, basamak 28,5 cm, 2R+G 63,8 cm olur; üçü de sınırların içinde. Kol kısalır.

:::compu3d data-title="Merdiven" data-height="700" data-tools="stairs select" data-from="~/ogretici/tipler-ve-esler" data-scene="/sahneler/p-ev-2.tr.json"
Zemin Kat'a, güney duvarı boyunca doğuya çıkan düz bir merdiven koyun ve basamak sayısını 17 yapın.
```check
count(Merdiven, kat = "Zemin Kat") = 1
area(Merdiven) = 4.56 ± 0.02
```
:::

2R+G, iki rıht yüksekliği ile bir basamak derinliğinin toplamıdır; rahat bir merdivende bir adımın boyuna yakındır. Neden bu sınırların olduğunu [Kurallar raporlar, düzeltmez](~/aciklama/kurallar-raporlar) anlatıyor.

## Ne öğrendiniz

- Merdivende siz yeri ve basamak sayısını verirsiniz; rıht, basamak ve kol boyu kat yüksekliğinden hesaplanır.
- Araç bir kuralı aşan değeri ya reddeder ya da sınırıyla birlikte gösterir.
- Bir merdiven, üstündeki döşemede kendi boşluğunu açar.
