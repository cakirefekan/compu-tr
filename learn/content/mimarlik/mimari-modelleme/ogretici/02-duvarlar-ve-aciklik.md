---
title: Kütleden duvarlara
summary: Hacmin içini boşaltarak duvar kalınlığı verin, kapı ve pencere açın.
time: 20 dk
---
Bu öğreticide bir önceki adımda yaptığınız hacmi 25 cm'lik duvarlara dönüştürecek, sonra bir kapı ve bir pencere açacaksınız. Bu, kütle modellemenin yoludur: önce dolu bir hacim, sonra ondan çıkarılanlar.

Önceki öğreticiyi bitirdiyseniz sahneler sizin hacminizle başlar ve her adım bir öncekinde yaptığınızın üstüne kurulur; bitirmediyseniz hazır bir hacimle.

## Duvar kalınlığı

**İçe kopyala** (I) bir yüzün içine, kenarlarından eşit uzaklıkta yeni bir yüz çizer. Üst yüze 0,25 m içe kopyala yapın; sonra ortada kalan yüzü **Çek-it** ile 2,8 m aşağı itin. Yüz zemine ulaşınca içi boşalır, geriye 25 cm'lik duvarlar kalır: aracın dış duvar kalınlığı. İçeride 5,75 m × 3,75 m'lik bir oda kalır.

:::compu3d data-title="Duvarlar" data-tools="inset pushpull" data-from="~/ogretici/zeminden-hacme" data-scene="/sahneler/duvarlar.tr.json"
Üst yüze 0,25 m içe kopyala yapın; ortadaki yüzü Çek-it ile 2,8 m aşağı itip duvarları açığa çıkarın.
```check
volume(*) = 14
closed(*) = yes
height(*) = 2.8
```
:::

Fareyle iterken yüz alttaki yüze yaklaşınca **Arka yüz: delip geç** yazısı çıkar ve oraya yakalanır.

## Kapı açın

Açıklıklar duvarın yüzüne çizilip içeri itilerek açılır. Ön duvara, alt kenarına değen 0,9 m × 2,1 m'lik bir dikdörtgen çizin ve onu 0,25 m içeri iterek duvardan geçirin.

:::compu3d data-title="Kapı" data-tools="rect pushpull measure" data-from="previous" data-scene="/sahneler/kapi.tr.json"
Ön duvara, yere değen 0,9 m × 2,1 m'lik bir kapı dikdörtgeni çizin ve 0,25 m içeri iterek duvardan geçirin.
```check
volume(*) = 13.528
closed(*) = yes
```
:::

Bir yüzün üzerine çizilen dikdörtgen o yüzü böler; bölünen parça öbür tarafa itilince orada bir delik açılır.

## Pencere açın

Pencere de aynı yolla açılır, yalnızca yerden yüksektedir. Sağ duvara 1,2 m × 1,2 m'lik bir pencere çizin; alt kenarı yerden 0,9 m yukarıda olsun. **Şerit metre** (T) ile yüksekliği kontrol edebilirsiniz.

:::compu3d data-title="Pencere" data-tools="rect pushpull measure" data-from="previous" data-scene="/sahneler/pencere.tr.json"
Sağ duvara, alt kenarı yerden 0,9 m yukarıda, 1,2 m × 1,2 m'lik bir pencere çizin ve duvardan geçirin.
```check
volume(*) = 13.168
closed(*) = yes
```
:::

> **İpucu:** pencerenin alt kenarını tam 0,9 m'ye koymak için önce Şerit metreyle duvarın alt kenarından 0,9 m yukarıda bir yardımcı çizgi bırakın; dikdörtgenin ilk köşesi o çizgiye yakalanır.

Pencerenin alt kenarının yerden yüksekliğine **parapet** (ya da denizlik yüksekliği) denir. 0,9 m bir konut için yaygın bir değerdir; başka değerler [Yaygın mimari ölçüler](~/basvuru/yaygin-olculer) sayfasında.

## Ne öğrendiniz

- Duvar kalınlığı bir hacmin içi boşaltılarak verilebilir: içe kopyala, sonra delip geçene kadar it.
- Açıklık, duvarın yüzüne çizilen bir şeklin duvardan geçirilmesidir.

Bu yol her biçim için çalışır ama yavaştır ve model "bunun bir duvar olduğunu" bilmez. Sonraki öğreticide aynı odayı mimari araçlarla yapacaksınız.
