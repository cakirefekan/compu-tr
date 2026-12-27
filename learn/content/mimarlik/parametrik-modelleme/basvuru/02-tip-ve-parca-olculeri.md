---
title: Tip ve parça ölçüleri
summary: Her nesne türünde hangi ölçünün tipe, hangisinin nesnenin kendisine ait olduğu; dizi sözdizimi.
---
Tipe ait ölçüler, değiştirildiğinde araç kapsam sorar (**Yalnız bu** ya da **Aynı tipteki**). Nesnenin kendisine ait ölçüler için sormaz.

| Nesne | Tipe ait | Nesnenin kendisine ait |
|---|---|---|
| Duvar | Kalınlık | Uzunluk (düz duvarda), yükseklik, çizilen çizgi (eksen, sol yüz, sağ yüz) |
| Döşeme | Kalınlık | Taslak (çizerek) |
| Mahal | | Yükseklik, taslak |
| Kolon | Genişlik, derinlik | Yükseklik |
| Pencere | Genişlik, yükseklik, parapet yüksekliği, kasa genişliği, derinlik, bölme sayısı | Duvardaki yeri (sol ve sağ uca uzaklık) |
| Kapı | Genişlik, yükseklik | Duvardaki yeri |
| Merdiven | | Biçim (düz, L, U), basamak sayısı, genişlik, sahanlık |
| Çatı | | Biçim (düz, tek eğimli, beşik, kırma), eğim, saçak, kalınlık, parapet |
| Kat | | Kattan kata yükseklik, kat kotu |

## Eşler

| İşlem | Sonuç |
|---|---|
| **Çoğalt** | Seçilenin bir eşi yanına gelir |
| **Katı üste kopyala** | Katın içindekilerin eşleri üst kata gelir |
| **Eş yap** | Sonradan seçilenler ilk seçilenin biçimini ve tipini alır |
| Tipe ait ölçüyü **Yalnız bu** ile değiştirmek | Nesne kendi tipine ayrılır |

## Dizi

Bir kopyayı taşıdıktan sonra **Değer** kutusuna:

| Yazılan | Sonuç |
|---|---|
| `x4` | Taşınan kopya dahil dört kopya, aynı adımla; orijinalle beş nesne |
