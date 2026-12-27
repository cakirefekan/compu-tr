---
title: Duvar aracıyla bir oda
summary: Duvarları eksenlerinden çizin, mekanı doldurun ve net alanını okuyun.
time: 15 dk
---
Bu öğreticide **Duvar** aracıyla 6 m × 4 m'lik kapalı bir oda çizecek, sonra **Mekan** aracıyla içini doldurup net alanını okuyacaksınız. Bu kez model duvarların duvar olduğunu bilir: kalınlıkları, uzunlukları ve yükseklikleri vardır.

Önceki öğreticiyi bitirdiyseniz sahne, orada yaptığınız kütleyle başlar. Odayı onun yanına çizin; ikisini yan yana görmek, elle oyulmuş bir hacimle mimari bir duvarın farkını gösterir. Bitirmediyseniz sahne boştur.

## Duvarları çizin

**Duvar** aracını seçin (W). Sağdaki panelde duvar tipi **Dış duvar (0,25 m)**, çizilen çizgi **Eksen** olsun: çizdiğiniz çizgi duvarın ortasından geçer.

1. Yerde duvarın başlayacağı noktaya tıklayın. Sahnede kütleniz varsa onun sağında, 2 m kadar açıkta bir yere tıklayın; kütleye yakın tıklarsanız nokta onun köşelerine yakalanır.
2. Fareyi sağa götürün, `6` yazıp **Enter**'a basın.
3. Fareyi yukarı götürün, `4` yazıp **Enter**.
4. Sola, `6` ve **Enter**.
5. İlk noktaya tıklayın: duvarlar kapalı bir halka olur.

Üstten bakmak çizmeyi kolaylaştırır: görünüm düğmelerinden **Üst**'e basın.

## Mekanı doldurun

**Mekan** aracını seçin ve duvarların içine bir kez tıklayın. Mekan, duvarların kapattığı alanı doldurur; saydam görünür ve alanı üzerinde yazar.

:::compu3d data-title="Oda" data-tools="wall room select" data-from="~/ogretici/duvarlar-ve-aciklik"
Duvar aracıyla, eksenleri 6 m × 4 m olan kapalı bir oda çizin (Dış duvar, 0,25 m). Sonra Mekan aracıyla içine tıklayıp mekanı doldurun.
```json
{"unit":"m","objects":[]}
```
```check
thickness(Duvar) = 0.25
area(Mekan) = 21.56 ± 0.05
```
:::

> **Dikkat:** bir noktayı yanlış koyarsanız **Esc** son noktayı geri alır; bütün çizimi geri almak için Ctrl+Z (Mac'te Cmd+Z).

## Alanı okuyun

Mekan 21,56 m² yazar, 24 değil. Duvarları eksenlerinden 6 × 4 çizdiniz; her duvarın yarısı (12,5 cm) içeri taştı. İçeride kalan net ölçü 5,75 m × 3,75 m'dir. Bina dışından ölçülen alan ise 6,25 m × 4,25 m = 26,56 m²'dir. Bu farkın neden önemli olduğunu [Brüt ve net alan](~/aciklama/brut-ve-net-alan) anlatıyor.

## Ne öğrendiniz

- Duvar aracı bir yol çizer; duvar o yolun ekseninde (ya da sol veya sağ yüzünde) yükselir.
- İlk noktaya dönmek duvarları kapalı bir halka yapar; Mekan bu halkanın içini doldurur.
- Mekanın alanı net alandır: duvarların içinde kalan kullanılabilir alan.
