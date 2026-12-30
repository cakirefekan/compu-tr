---
title: Kütle araçları
summary: Bu eğitimin sahnelerindeki araçlar, kutunun paneli ve görevlerin denetimleri.
---
## Araçlar

| Araç | Kısayol | Ne yapar |
|---|---|---|
| **Seç** | Boşluk | Nesneyi seçer; Shift ile seçime ekler. Ağaçta da Shift ile birden çok nesne seçilir. |
| **Kutu** | | Sahneye 1 m'lik bir kutu koyar (birim metre olan bir sahnede) ve seçer. |
| **Birleştir** | | Seçili gövdeleri tek gövde yapar; sonuç ilk seçilenin adını alır. |
| **Çıkar** | | İlk seçilen gövdeden ötekileri oyar; ötekiler kaybolur. |
| **Kesişim** | | Seçili gövdelerin yalnız ortak kısmını bırakır. |
| **Kesit** | X | Modeli bir düzlemle keser; modeli değil yalnız görünüşü değiştirir, ama denetimler kesitin yönünü ve yerini okuyabilir. Ayrıntı: [Modeli kesitle görmek](~/nasil/kesit-almak). |
| **Sil** | Delete | Seçili nesneyi siler. |

Birleştir, Çıkar ve Kesişim en az iki seçili nesne ister ve **kapalı gövdelerle** çalışır: her kenarı iki yüzün paylaştığı, su geçirmez katılar. Kutular her zaman kapalıdır.

## Kutunun paneli

| Alan | Anlamı |
|---|---|
| **Ad** | Nesnenin adı; denetimler nesneyi adıyla bulur. Bir sahnede iki nesne aynı adı taşıyamaz. |
| **Konum** | Kutunun tabanının ortası, x, y, z olarak. |
| **Dönme** | Eksenler çevresinde dönme, derece. |
| **Boyut** | X, Y, Z yönündeki ölçüler. Boolean işleminden sonra gövdenin dış ölçüleri. |

Panelin altında yüz sayısı, hacim, son boolean işlemi (Birleştirme ya da Çıkarma) ve gövdenin kapalı olup olmadığı yazar.

## Denetimler

Bu eğitimin görevleri şu denetimleri kullanır:

| Denetim | Neye bakar |
|---|---|
| `count = 1` | Sahnedeki nesne sayısı. |
| `closed(Blok) = evet` | Gövde kapalı mı. |
| `made(Blok) = difference` | Gövdeyi yapan son boolean işlemi: `union` ya da `difference`. |
| `volume(Blok) = 540 ± 1` | Hacim, sahnenin biriminin küpüyle. |
| `size(Blok) = 17 x 8 x 6` | Dış ölçüler, x × y × z. |
| `section = y` | Açık kesitin yönü: `x`, `y`, `plan` ya da `none` (kesit yok). |
| `section(y) = 1 ± 0,05` | Kesitin yeri: kesit çubuğunun gösterdiği koordinat. |
