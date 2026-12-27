---
title: Komutları borularla birleştirmek
summary: Bir komutun çıktısını ötekine verin; sıralayın, tekrarları sayın.
time: 15 dk
---
Bu öğreticide `|` (boru) işaretiyle komutları zincirleyeceksiniz. Sonunda bir dosyada en sık geçen kelimeleri bulan bir komut yazmış olacaksınız.

## Sıralayın

Bir sınıf, en sevdiği meyveyi `notlar.txt` dosyasına yazmış. **Sıralayın** düğmesine basın.

:::terminal
notlar.txt dosyasında her meyvenin kaç kez geçtiğini, en çok geçen başta olacak şekilde yazdırın.
```text notlar.txt
elma
armut
elma
kiraz
elma
armut
```
```step Dosyaya bakın
cat notlar.txt
```
```step Sıralayın
sort notlar.txt
```
```step Tekrarları sayın
sort notlar.txt | uniq -c
```
```expect
      3 elma
      2 armut
      1 kiraz
```
:::

`sort` satırları alfabeye göre dizer; aynı meyveler alt alta gelir.

## Tekrarları sayın

**Tekrarları sayın** düğmesi `sort notlar.txt | uniq -c` komutunu çalıştırır. `|`, soldaki komutun çıktısını sağdakine girdi olarak verir. `uniq -c` alt alta gelen aynı satırları birleştirir ve kaç tane olduklarını önlerine yazar.

Çıktıda elma 3, armut 2, kiraz 1 görünür, ama sıra henüz istenen gibi değil.

## En çok geçeni başa alın

Zinciri bir halka daha uzatın: sayıya göre (`-n`), büyükten küçüğe (`-r`) sıralayın. Komutu kendiniz yazın:

```sh
sort notlar.txt | uniq -c | sort -nr
```

Doğru sıralamayı gördüğünüzde alıştırma tamamlanır.

## Ne öğrendiniz

- `|` komutları birleştirir: her biri tek bir işi iyi yapar, zincir bütün işi yapar.
- `sort`, `uniq -c` ve `sort -nr` birlikte "en sık geçenler" sorusunun cevabıdır.

Boruların arkasında ne olduğunu merak ediyorsanız: [Boru nedir?](~/aciklama/boru-nedir).
