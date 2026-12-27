---
title: Temel komutlar
summary: Bu eğitimde geçen komutlar ve en çok kullanılan seçenekleri.
---
Komutlar adlarına göre sıralıdır. Her biri yalnızca sık kullanılan seçenekleriyle verilmiştir; bütününü terminalde `komut --help` gösterir.

## cat

`cat [dosya...]`: dosyaları sırayla yazdırır. Dosya verilmezse girdiyi yazdırır.

## grep

`grep [seçenekler] desen [dosya...]`: desene uyan satırları yazdırır.

| Seçenek | Anlamı |
|---|---|
| `-i` | Büyük-küçük harfi yok say |
| `-v` | Desene uymayan satırları yazdır |
| `-c` | Satırlar yerine kaç satır olduğunu yazdır |
| `-n` | Satır numaralarını da yazdır |

## ls

`ls [seçenekler] [klasör]`: klasördekileri listeler. `-l` ayrıntılı, `-a` gizli dosyalarla birlikte.

## sort

`sort [seçenekler] [dosya...]`: satırları sıralar.

| Seçenek | Anlamı |
|---|---|
| `-n` | Sayı olarak sırala |
| `-r` | Tersten sırala |
| `-u` | Tekrarları at |

## uniq

`uniq [seçenekler] [dosya]`: alt alta gelen aynı satırları teke indirir. `-c` her satırın önüne kaç tane olduğunu yazar. Yalnızca komşu satırlara bakar; bu yüzden çoğunlukla `sort`'tan sonra kullanılır.

## wc

`wc [seçenekler] [dosya...]`: sayar. `-l` satır, `-w` kelime, `-c` bayt.

## Operatörler

| Yazılış | Anlamı |
|---|---|
| `a \| b` | `a`'nın çıktısı `b`'nin girdisi olur |
| `a > dosya` | Çıktıyı dosyaya yazar (dosyayı baştan yazar) |
| `a >> dosya` | Çıktıyı dosyanın sonuna ekler |
| `a < dosya` | Girdiyi dosyadan alır |
