---
title: Yüzler, kenarlar ve katılar
summary: Bir 3B modelin neden yüzlerden oluştuğu ve "kapalı" olmanın anlamı.
---
Ekranda gördüğünüz kutu aslında içi dolu bir nesne değildir: altı düz yüzden oluşan bir kabuktur. Bilgisayar bir modeli **köşeler** (noktalar), onları birleştiren **kenarlar** ve kenarların çevrelediği **yüzler** olarak tutar. Buna mesh denir.

## Kapalı kabuk, katı nesne

Kabukta hiç delik yoksa, her kenar tam iki yüzü birbirine bağlıyorsa, kabuk bir iç ile dışı ayırır. Böyle bir modelin hacmi hesaplanabilir, 3B yazıcıda basılabilir, başka bir katıyla birleştirilip çıkarılabilir. Bir yüzü silerseniz model açık kalır: ekranda yine kutu gibi görünür ama artık bir katı değildir.

## Neden düz yüzler?

Eğri yüzeyler de (bir silindirin yanı gibi) çok sayıda küçük düz yüzle yaklaşık olarak çizilir. Düz yüzlerle hesap yapmak kolaydır ve hızlıdır: bir yüzün nereye baktığı (normali), alanı, başka bir yüzle kesişimi kesin olarak bulunabilir. Çek-it aracı da bu yüzden çalışır: bir yüzü kendi normali boyunca taşır, yanındaki yüzleri onu takip edecek şekilde uzatır.

## Mimari modellerde

Bir duvar, bir döşeme ya da bir kolon da kapalı birer kabuktur. Bir kapı açmak, duvardan bir kutuyu çıkarmaktır (boolean çıkarma). Kabuklar kapalı olduğu sürece bu işlemler her zaman tutarlı bir sonuç verir.
