---
title: Belli bir kelimeyi içeren satırları bulmak
summary: grep ile süzmek, büyük-küçük harfi yok saymak, eşleşmeleri saymak.
---
Bu tarif, bir dosyada belli bir kelimeyi içeren satırları bulmayı anlatır. Komut yazmayı bildiğinizi varsayar; bilmiyorsanız önce [İlk komutlar](~/ogretici/ilk-komutlar) öğreticisini bitirin.

## Satırları bulun

```sh
grep hata kayit.log
```

## Büyük-küçük harfi yok sayın

```sh
grep -i hata kayit.log
```

## Yalnızca kaç tane olduğunu öğrenin

```sh
grep -c hata kayit.log
```

## Kelimeyi içermeyenleri bulun

```sh
grep -v hata kayit.log
```

Deneyin:

:::terminal data-cmd="grep -i hata kayit.log"
```text kayit.log
10:02 basladi
10:03 HATA: disk dolu
10:04 devam ediyor
10:05 hata: baglanti koptu
10:06 bitti
```
:::

Bütün seçenekler için: [Temel komutlar](~/basvuru/temel-komutlar#grep).
