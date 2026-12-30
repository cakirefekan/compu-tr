---
title: İlk komutlar
summary: Bir klasörde ne olduğunu görün, bir dosyanın içine bakın, satırlarını sayın.
time: 10 dk
---
Bu öğreticide terminale ilk komutlarınızı yazacaksınız. Sonunda bir dosyanın kaç satır olduğunu tek bir komutla bulabileceksiniz.

## Klasöre bakın

Aşağıdaki terminalde istemde `ls` yazılı. **Enter**'a basın.

:::terminal data-cmd="ls"
Klasördeki dosyaları ls ile listeleyin.
```text alisveris.txt
ekmek
süt
yumurta
peynir
domates
```
```text notlar.txt
Cuma günü pazara gidilecek.
```
```expect
alisveris.txt  notlar.txt
```
:::

`ls`, bulunduğunuz klasördeki dosyaları listeler. İki dosya görmelisiniz: `alisveris.txt` ve `notlar.txt`. Terminal "✓ Doğru!" der.

## Bir dosyanın içine bakın

Şimdi aynı terminale şunu yazın ve Enter'a basın:

```sh
cat alisveris.txt
```

`cat` dosyanın içeriğini ekrana yazar. Beş satır görmelisiniz: ekmekten domatese.

## Satırları sayın

Son olarak alışveriş listesinde kaç kalem olduğunu terminale saydıralım. Aşağıdaki alıştırmada doğru komutu bulun.

:::terminal
alisveris.txt dosyasının kaç satır olduğunu yazdırın.
```text alisveris.txt
ekmek
süt
yumurta
peynir
domates
```
```step Dosyaya bakın
cat alisveris.txt
```
```expect
5 alisveris.txt
```
:::

> **İpucu:** satır saymanın komutu `wc` (word count), satırlar için `-l` seçeneğiyle: `wc -l alisveris.txt`.

Doğru çıktıyı gördüğünüzde terminal yine "✓ Doğru!" der. İki alıştırma da çözülünce bu öğretici tamamlanmış sayılır.

## Ne öğrendiniz

- `ls` klasördekileri listeler, `cat` bir dosyayı yazdırır, `wc -l` satırları sayar.
- Bir komut, adı ve ardından gelen seçenekler (`-l`) ile dosya adlarından oluşur.

Sonraki öğreticide bu küçük komutları birbirine bağlayacaksınız.
