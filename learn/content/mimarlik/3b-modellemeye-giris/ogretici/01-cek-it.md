---
title: Çek-it ile yükseklik vermek
summary: Bir kutunun üst yüzünü çekerek onu tam istenen yüksekliğe getirin.
time: 10 dk
---
Bu öğreticide bir kutunun üst yüzünü çekip iterek yüksekliğini değiştireceksiniz. Sonunda bir yüzü fareyle ya da yazdığınız bir ölçüyle istediğiniz kadar taşıyabileceksiniz.

## Yüzü çekin

Sahnede 2 birim yüksekliğinde bir kutu var. **Çek-it** aracını seçin, kutunun üst yüzüne tıklayın ve fareyi yukarı götürün. Kutu sizinle birlikte uzar.

:::compu3d data-ui="tr" data-title="Çek-it" data-tools="pushpull"
Kutunun üst yüzünü çekerek yüksekliğini tam 3 yapın.
```json
{"objects": [{"name": "Kutu", "box": [2, 2, 2]}]}
```
```check
height(Kutu) = 3
faces(Kutu) = 6
```
:::

## Ölçüyle bitirin

Fareyle tam 3'ü tutturmak zordur. Yüzü çekmeye başladıktan sonra `1` yazıp **Enter**'a basın: yüz tam 1 birim yükselir. Görev şeridi yeşile döndüğünde öğretici tamamlanır.

> **İpucu:** bir şeyi yanlış yaptıysanız Ctrl+Z (Mac'te Cmd+Z) geri alır.

## Ne öğrendiniz

- Çek-it bir yüzü kendi doğrultusunda taşır; kutu yüzlerini kaybetmeden uzar ya da kısalır.
- Hareket sırasında yazılan sayı, hareketin tam ölçüsüdür. Modellemenin büyük kısmı böyle, ölçüyle yapılır.
