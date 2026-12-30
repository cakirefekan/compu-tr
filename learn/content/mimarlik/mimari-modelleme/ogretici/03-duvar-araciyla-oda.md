---
title: Duvar aracıyla bir oda
summary: Duvarları eksenlerinden çizin, mahali doldurun, duvarları yönlerine göre adlandırın ve net alanı okuyun.
time: 20 dk
---
Bu öğreticide aynı odayı bu kez **Duvar** aracıyla çizecek, **Mahal** aracıyla içini dolduracak ve duvarlara yönlerine göre ad vereceksiniz. Model artık duvarların duvar olduğunu bilir: kalınlıkları, uzunlukları ve yükseklikleri vardır. Sonraki iki öğretici bu odadan devam eder; pencere ve kapı da duvarları adlarıyla bulur.

Önceki öğreticiyi bitirdiyseniz sahne orada yaptığınız kütleyle başlar. Odayı onun yanına çizin: aynı ölçüde iki oda yan yana durunca, elle oyulmuş bir hacimle mimari bir duvarın farkı görünür. Bitirmediyseniz sahne boştur.

## Duvarları çizin

**Duvar** aracını seçin (W). Sağdaki panelde duvar tipi **Dış duvar** (0,25 m), **Çizilen çizgi** **Eksen** olsun: çizdiğiniz çizgi duvarın ortasından geçer.

1. Yerde duvarın başlayacağı noktaya tıklayın. Sahnede kütleniz varsa onun sağında, 2 m kadar açıkta bir yere tıklayın; kütleye yakın tıklarsanız nokta onun köşelerine yakalanır.
2. Fareyi sağa götürün, `6` yazıp **Enter**'a basın.
3. Fareyi yukarı götürün, `4` yazıp **Enter**.
4. Sola, `6` ve **Enter**.
5. İlk noktaya tıklayın: duvarlar kapalı bir halka olur.

Üstten bakmak çizmeyi kolaylaştırır: görünüm düğmelerinden **Üst**'e basın.

## Mahali doldurun

**Mahal** aracını seçin ve duvarların içine bir kez tıklayın. Mahal, duvarların kapattığı alanı doldurur; saydam görünür ve alanı panelde yazar. Mahali seçili tutup paneldeki **Ad** kutusuna `Salon` yazın ve **Enter**'a basın.

## Duvarları adlandırın

Halka tek parça bir duvar olarak çizildi. Pencere ve kapıyı belli bir duvara koyabilmek için her kenar ayrı bir duvar olmalı:

1. Duvarı seçin. Panelde **Köşelerinden ayır**'a basın: halka dört duvar olur, köşelerde bağlı kalırlar.
2. Sağ alttaki pusula kuzeyi gösterir. Çizime sağa giderek başladınız; bu ilk 6 m'lik duvar güneydedir.
3. Her duvarı seçip **Ad** kutusuna adını yazın: ilk çizdiğiniz uzun duvar **Güney Duvar**, sağdaki kısa duvar **Doğu Duvar**, karşıdaki uzun duvar **Kuzey Duvar**, soldaki **Batı Duvar**.

Son olarak sahnede kütleniz varsa **Ağaç**'ta **Kütle**'ye tıklayıp soldaki **Sil** düğmesine (ya da Delete tuşuna) basın. Karşılaştırmayı gördünüz; sonraki öğreticiler yalnız bu odayla devam eder.

:::compu3d data-title="Oda" data-height="700" data-tools="wall room select delete" data-from="~/ogretici/duvarlar-ve-aciklik"
Duvar aracıyla eksenleri 6 m × 4 m olan kapalı bir oda çizin (Dış duvar, 0,25 m); Mahal aracıyla doldurup adını Salon yapın. Duvarı köşelerinden ayırıp dört duvarı Güney, Doğu, Kuzey ve Batı Duvar diye adlandırın; kütle varsa silin.
```json
{"unit":"m","objects":[]}
```
```check
count(Duvar) = 4
thickness(Duvar "Güney Duvar") = 0.25
thickness(Duvar "Doğu Duvar") = 0.25
thickness(Duvar "Kuzey Duvar") = 0.25
thickness(Duvar "Batı Duvar") = 0.25
length(Duvar "Güney Duvar") > 5
length(Duvar "Doğu Duvar") < 5
area(Mahal "Salon") = 21.56 ± 0.05
count(Genel) = 0
```
:::

> **Dikkat:** bir noktayı yanlış koyarsanız **Esc** son noktayı geri alır; bütün çizimi geri almak için Ctrl+Z (Mac'te Cmd+Z).

## Alanı okuyun

Salon 21,56 m² yazar, 24 değil. Duvarları eksenlerinden 6 × 4 çizdiniz; her duvarın yarısı (12,5 cm) içeri taştı. İçeride kalan net ölçü 5,75 m × 3,75 m'dir: önceki öğreticide kütleyi oyduğunuzda kalan odanın aynısı. Bina dışından ölçülen alan ise 6,25 m × 4,25 m = 26,56 m²'dir; ilk öğreticide çizdiğiniz zemin. Bu farkın neden önemli olduğunu [Brüt ve net alan](~/aciklama/brut-ve-net-alan) anlatıyor.

## Ne öğrendiniz

- Duvar aracı bir yol çizer; duvar o yolun ekseninde (ya da sol veya sağ yüzünde) yükselir.
- İlk noktaya dönmek duvarları kapalı bir halka yapar; Mahal bu halkanın içini doldurur.
- Tek parça çizilen bir halka köşelerinden ayrılınca her kenar ayrı bir duvar olur; adlar, sonraki adımlarda duvarları bulmanın yoludur.
- Mahalin alanı net alandır: duvarların içinde kalan kullanılabilir alan.
