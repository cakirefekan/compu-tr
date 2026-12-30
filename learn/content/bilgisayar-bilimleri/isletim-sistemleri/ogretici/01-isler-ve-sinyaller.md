---
title: İşler ve sinyaller
summary: Bir programı arka planda çalıştırın, listeleyin, durdurun.
time: 15 dk
---
Bu öğreticide bir programı arka plana atacak, çalışan işleri listeleyecek ve birini bir sinyalle durduracaksınız.

## Arka planda çalıştırın

Komutun sonuna `&` koymak, kabuğa "bitmesini bekleme" der. **Başlatın** düğmesine basın.

:::terminal data-editor="false" data-files="false"
```step Başlatın
sleep 300 &
```
```step İşleri listeleyin
jobs
```
```step Durdurun
kill %1
```
:::

Kabuk işin numarasını (`[1]`) ve sürecin numarasını yazar, sonra hemen yeni komut bekler. `sleep 300` beş dakika boyunca arkada uyumaya devam eder.

## Listeleyin

**İşleri listeleyin**: `jobs`, bu kabuğun arka plandaki işlerini gösterir. `sleep 300` "Running" olarak görünür.

## Durdurun

**Durdurun**: `kill %1`, 1 numaralı işe bir **sinyal** gönderir (varsayılanı `TERM`, "sonlan"). Bir kez daha **İşleri listeleyin**'e basın: kabuk işin sonlandığını (`Terminated`) bir kez bildirir; bundan sonra iş listede görünmez.

## Ne öğrendiniz

- `&` bir komutu arka planda başlatır; `jobs` arka plandaki işleri listeler.
- `kill` bir sürece sinyal gönderir. Program sinyali yakalayabilir ya da varsayılan davranışla sonlanır.

Süreçlerin ve sinyallerin ne olduğunun anlatımı: [Süreç nedir?](~/aciklama/surec-nedir).
