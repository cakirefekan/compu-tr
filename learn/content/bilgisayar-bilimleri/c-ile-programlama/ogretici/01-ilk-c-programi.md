---
title: İlk C programınız
summary: Ekrana bir selam yazan programı derleyip çalıştırın, sonra değiştirin.
time: 15 dk
---
Bu öğreticide bir C programını derleyip çalıştıracak, sonra onu değiştirip kendi adınızı yazdıracaksınız.

## Programı çalıştırın

Terminalin üstündeki düzenleyicide `merhaba.c` açık. **Çalıştır** düğmesine (ya da Ctrl+Enter) basın.

:::terminal
Programı değiştirip ekrana tam olarak Merhaba, compu! yazdırın.
```c merhaba.c
#include <stdio.h>

int main(void) {
    printf("Merhaba, dünya!\n");
    return 0;
}
```
```expect
Merhaba, compu!
```
:::

Terminalde iki şey olur: önce `gcc merhaba.c -o merhaba` programı derler, sonra `./merhaba` onu çalıştırır. Ekranda `Merhaba, dünya!` görmelisiniz.

## Değiştirin

Düzenleyicide `dünya` yerine `compu` yazın ve yeniden **Çalıştır**'a basın. `Merhaba, compu!` yazınca alıştırma tamamlanır.

> **Dikkat:** satırın sonundaki `\n`'yi silmeyin. O, "yeni satıra geç" demektir; silerseniz bir sonraki istem aynı satıra yazılır.

## Bir hata yapın

Şimdi bilerek bir hata yapın: `printf(...)` satırının sonundaki `;`'yi silip çalıştırın. Derleyici programı çalıştırmaz; hatanın satır numarasını ve ne beklediğini söyler. Noktalı virgülü geri koyun.

## Ne öğrendiniz

- Bir C programı `main` fonksiyonundan başlar.
- `printf` ekrana yazar; `\n` satırı bitirir.
- Kod önce derlenir (`gcc`), sonra çalıştırılır (`./merhaba`). Derleyicinin ne yaptığını [Derleyici ne yapar?](~/aciklama/derleyici-ne-yapar) anlatıyor.
