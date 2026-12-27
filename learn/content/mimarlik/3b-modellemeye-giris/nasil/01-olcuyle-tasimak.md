---
title: Bir nesneyi ölçüyle taşımak
summary: Taşı aracıyla tam bir mesafe ya da x, y, z kadar taşımak, eksene kilitlemek.
---
Bu tarif, seçili bir nesneyi belli bir mesafe kadar taşımayı anlatır.

1. Nesneyi seçin ve **Taşı** aracını açın.
2. Başlangıç noktası olarak nesnenin bir köşesine tıklayın.
3. Fareyi gitmek istediğiniz yöne götürün. Eksene yakın giderseniz hareket o eksene oturur; **X**, **Y** ya da **Z** tuşu eksene kilitler.
4. Mesafeyi yazıp **Enter**'a basın: `3` o yönde 3 birim taşır.

Üç eksende birden taşımak için değerleri noktalı virgülle yazın: `3; 0; 1` x'te 3, y'de 0, z'de 1 birim taşır.

Aynı nesneden aralıklı kopyalar için taşıdıktan sonra `x5` yazın: beş kopya, eşit aralıklarla dizilir.

Deneyin:

:::compu3d data-ui="tr" data-title="Taşı" data-tools="move"
Kutuyu x yönünde 3 birim taşıyın.
```json
{"objects": [{"name": "Kutu", "box": [1, 1, 1]}]}
```
```check
position(Kutu) = 3, 0, 0
```
:::
