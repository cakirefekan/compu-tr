---
lesson: 12-dimensions-details
kind: explanation
lang: tr
title: "Bir ölçü neden bir kural olabilir, bir ayrıntı neden modellenmez de çizilir"
objectives: [K15.a, K15.b, K15.d, K17]
terms: [dimension, dimension-type, witness-line, equality, dimension-lock, detail-line, filled-region, masking-region, detail-component, insulation]
minutes: 10
tool: bim.compu.tr
---

# Bir ölçü neden bir kural olabilir, bir ayrıntı neden modellenmez de çizilir

## Bir ölçü modeli okur

Kâğıtta bir ölçü birinin yazdığı bir sayıdır. Bir modelde başvurular arasında bir ölçümdür: bir duvarın ekseni,
yüzlerinden biri, bir aks, bir nokta. Modeli değiştirin, sayı değişir; çünkü yazılmaz, okunur. Bir görünüme ait olması
da bundandır: aynı iki duvar 1:100'lük bir planda ve yeniden 1:20'lik bir ayrıntıda, başka başvurularla ve başka boyda
rakamlarla ölçülebilir: ölçüler görünüme özgüdür.

Hangi başvuruyu seçtiğiniz önemlidir. Duvarları aplikasyon yapan bir yapımcı eksenleri ya da çekirdek yüzlerini
ister; kapı takan bir doğramacı bitmiş yüzleri. Uzatma çizgileri bu seçimlerin görünür hâlidir; onları düzenlemek
(birini eklemek, silmek, başka bir yüze taşımak) ölçünün neyi ölçtüğünü değiştirmektir.

## Bir ölçüm ne zaman kurala döner

Bazı uzaklıklar karardır: bir tekerlekli sandalye dönebilsin diye köşeden 100 cm uzakta bir kapı, eşit aralıklı bir
kolon dizisi. Onları bir nota yazmak korumaz; bir duvarın bir sonraki taşınması onları sessizce bozar. Kilitli bir
ölçü ya da bir eşitlik dizisi modelin onları korumasını sağlar. Bunlara kısıt denir: bir tasarım niyetini modele koyarlar
ve yapıldıkları görünümün dışında da geçerlidirler.

İki sonucu vardır.

- **Yazılan bir değer bir şeyi kaydırmalıdır.** Yeni bir uzaklık yazdığınızda araç hangi ucun kayacağını
  bilmelidir. Araçta bunu ölçünün özelliklerinde, değerin yanında seçersiniz (varsayılan: ikinci başvurusu).
- **Kurallar çatışabilir.** Birbirinden uzaklaştırılan iki duvara kilitli bir duvar ikisini birden sağlayamaz. Araç
  değişikliği reddeder ve modeli olduğu gibi bırakır (bim/docs/p2a-spec.md §5.3).

Bir eşitlik tek bir aralığa değil bütün diziye dair bir kuraldır. Uçtaki bir duvar taşınınca öteki uç yerinde
kalır ve içteki duvarlar yeniden dağılır; aralıklar eşit kalır ama değişir. İçteki bir duvar taşınınca bütün dizi
onunla kayar. EQ ilk açıldığında araç ilk ve son başvuruyu yerinde tutar,
içtekileri aralarına eşit dağıtır; böylece verdiğiniz toplam uzunluk kalır.

Kilitlerle dolu bir model zor değişir: modeli gereğinden çok kısıtlamayın. Karar olanı kilitleyin; gerisini ölçün.

## Silinen bir ölçü neden sorar

Kilitli bir ölçüyü silmek kısıtını geride bıraksaydı, kural modelde onu gösteren hiçbir şey olmadan kalırdı. Göremediğiniz bir kural,
şaşırarak bozacağınız bir kuraldır; bu yüzden araç ikisini birlikte tutar: ölçüyü silmek sorar ve kabul ederseniz
kısıtı da kaldırır.

## Ayrıntılar neden çizilir

Bir model yapının neyden yapıldığını yapının ölçeğinde tutar. Bir pencere kasası ile duvar arasındaki derz, bir buhar
kesicinin bindirmesi, taş yününün kabarıklığı: bunlar modellenemeyecek kadar küçük ya da çoktur; çizmek daha hızlı ve
daha açıktır. Bu yüzden bir ayrıntı, modelin üstüne ya da yerine bir çizimdir: çizgiler,
taralı alanlar, modelin o ölçekte yanlış gösterdiğini gizleyen bir örtü, 2B bileşenler, yalıtım.

Ölçüler gibi görünümlerine aittirler. Yazıdan farklı olarak modelin boyunda çizilirler: 10 cm'lik bir yalıtım
şiltesi yapıda 10 cm'dir, bu yüzden görünümün ölçeği büyüyünce büyür: ayrıntılar paftayla değil modelle
ölçeklenir. Yazıyı bir göz okur; bu yüzden kâğıttaki boyunu korur.
