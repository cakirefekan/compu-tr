---
title: Boolean işlemleri
summary: Birleştirme, çıkarma ve kesişim: katıları kümeler gibi düşünmek ve neden kapalı gövde gerektiği.
---
3B modellemede bir katıyı, kapladığı noktaların kümesi gibi düşünürsünüz; iki katıyla yapılabilecek üç temel işlem bu kümelerin birleşimi, farkı ve kesişimidir.

## Üç işlem

- **Birleştirme:** iki katıdan birinin ya da ötekinin içinde kalan her nokta. İki kutu tek bir gövde olur; çakıştıkları hacim bir kez sayılır. Bu yüzden birleşimin hacmi, hacimlerin toplamından çakışan kısım kadar azdır.
- **Çıkarma (fark):** birincinin içinde olup ikincinin içinde olmayan noktalar. Sıra önemlidir: A'dan B'yi çıkarmak, B'den A'yı çıkarmakla aynı değildir. Duvarda bir pencere boşluğu, bir kütlede bir avlu, bir parçada bir delik bu işlemle açılır.
- **Kesişim:** iki katının ikisinin de içinde kalan noktalar. Yalnız ortak kısım kalır: iki kütlenin üst üste bindiği yer, ya da iki yönden çizilmiş bir biçimin ortak hacmi.

## Mimaride

Kütle çalışmasında boolean işlemleri bir tasarım dili gibidir: bir bloğa bir kanat eklenir (birleştirme), bir avlu ya da bir geçit oyulur (çıkarma), bir yapı arsanın izin verdiği hacimle kesilir (kesişim). Mimari araçlar da aynı işlemi kendiliğinden yapar: bir duvara pencere konunca araç duvardan pencerenin boşluğunu çıkarır.

## Neden kapalı gövde

Bir işlemin *içeriyi* ve *dışarıyı* bilmesi gerekir. Bunu ancak **kapalı** bir gövdede bilebilir: her kenarını tam iki yüzün paylaştığı, delik ya da açık kenarı olmayan, su geçirmez bir katı. Açık bir yüzey (tek bir düzlem, bir yüzü silinmiş bir kutu) içi ve dışı olmadığı için birleştirilemez ve oyulamaz. 3d.compu.tr panelde gövdenin kapalı olup olmadığını yazar; kapalıysa onu "3B baskıya ve boolean'a uygun" diye niteler.

## Kesen gövdeyi taşırmak

Kesen gövdenin bir yüzünü delinen gövdenin bir yüzüyle tam çakıştırmak yerine onu biraz taşırmak (öğreticideki avlunun altından ve üstünden 1 m taşması gibi) iyi bir alışkanlıktır: iki yüzün sınırında hangi tarafın kalacağı sorusu hiç doğmaz.
