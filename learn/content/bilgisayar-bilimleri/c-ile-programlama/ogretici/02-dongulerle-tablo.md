---
title: Döngülerle çarpım tablosu
summary: for döngüsü ve printf'in biçimleriyle düzgün hizalı bir tablo yazdırın.
time: 20 dk
---
Bu öğreticide bir `for` döngüsüyle 7'nin çarpım tablosunu yazdıracaksınız.

## Döngüyü tamamlayın

Program şu an yalnızca ilk satırı yazdırıyor. Döngünün koşulunu değiştirip tablonun 1'den 10'a kadar bütün satırlarını yazdırın.

:::terminal
7'nin çarpım tablosunu 1'den 10'a kadar yazdırın.
```c tablo.c
#include <stdio.h>

int main(void) {
    for (int i = 1; i <= 1; i++) {
        printf("7 x %2d = %2d\n", i, 7 * i);
    }
    return 0;
}
```
```expect
7 x  1 =  7
7 x  2 = 14
7 x  3 = 21
7 x  4 = 28
7 x  5 = 35
7 x  6 = 42
7 x  7 = 49
7 x  8 = 56
7 x  9 = 63
7 x 10 = 70
```
:::

## Döngü nasıl çalışıyor

`for (int i = 1; i <= 10; i++)` üç parçadan oluşur: başlangıç (`i = 1`), koşul (`i <= 10`) ve her turdan sonra yapılan (`i++`, yani i'yi bir artır). Koşul doğru olduğu sürece süslü parantezin içi tekrar tekrar çalışır.

## Hizalama

`%2d`, sayıyı en az iki karakter genişliğinde yazar; tek basamaklı sayıların önüne boşluk koyar. Bu sayede tablo düz bir sütun olur. Bütün biçimler: [printf biçimleri](~/basvuru/printf-bicimleri).
