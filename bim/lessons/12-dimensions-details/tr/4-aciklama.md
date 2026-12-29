---
lesson: 12-dimensions-details
kind: explanation
lang: tr
title: "Bir ölçü neden bir kural olabilir, bir ayrıntı neden modellenmez de çizilir"
objectives: [3.3.a, 3.3.b, 3.3.d, 3.5]
minutes: 10
tool: bim.compu.tr
---

# Bir ölçü neden bir kural olabilir, bir ayrıntı neden modellenmez de çizilir

## Bir ölçü modeli okur

Kâğıtta bir ölçü birinin yazdığı bir sayıdır. Bir modelde başvurular arasında bir ölçümdür: bir duvarın ekseni,
yüzlerinden biri, bir aks, bir nokta. Modeli değiştirin, sayı değişir; çünkü yazılmaz, okunur. Bir görünüme ait olması
da bundandır: aynı iki duvar 1:100'lük bir planda ve yeniden 1:20'lik bir ayrıntıda, başka başvurularla ve başka boyda
rakamlarla ölçülebilir (sources.md A221: ölçüler "are view-specific").

Hangi başvuruyu seçtiğiniz önemlidir. Duvarları aplikasyon yapan bir yapımcı eksenleri ya da çekirdek yüzlerini
ister; kapı takan bir doğramacı bitmiş yüzleri. Uzatma çizgileri bu seçimlerin görünür hâlidir; onları düzenlemek
(birini eklemek, silmek, başka bir yüze taşımak) ölçünün neyi ölçtüğünü değiştirmektir.

## Bir ölçüm ne zaman kurala döner

Bazı uzaklıklar karardır: bir tekerlekli sandalye dönebilsin diye köşeden 100 cm uzakta bir kapı, eşit aralıklı bir
kolon dizisi. Onları bir nota yazmak korumaz; bir duvarın bir sonraki taşınması onları sessizce bozar. Kilitli bir
ölçü ya da bir eşitlik dizisi modelin onları korumasını sağlar: Vendor bunlara kısıt der; kısıtlar "build
intelligence into the model" (A251) ve yapıldıkları görünümün dışında da kalır (A234: "non-view specific elements").

İki sonucu vardır.

- **Yazılan bir değer bir şeyi kaydırmalıdır.** Yeni bir uzaklık yazdığınızda program hangi ucun kayacağına karar
  vermelidir. BimApp cevabı seçtiğiniz elemandır (A228), aracınki de.
- **Kurallar çatışabilir.** Birbirinden uzaklaştırılan iki duvara kilitli bir duvar ikisini birden sağlayamaz. BimApp
  böyle çatışmaları çözülecek hatalar sayar (A234); araç değişikliği reddeder ve modeli olduğu gibi bırakır (bizim
  kuralımız, bim/docs/p2a-spec.md §5.3).

Bir eşitlik tek bir aralığa değil bütün diziye dair bir kuraldır: duvarlardan biri taşınınca
"all walls move together at a fixed distance." (A291). BimApp, ötekiler taşınırken bir başvurunun yerinde kalmasına izin
verir: "The element that is anchored remains stationary while you move other elements" (A292). EQ ilk
açıldığında hangi başvuruların kaydığı bu sayfalarda söylenmez; ayna görevi bu yüzden önce toplam ölçüyü kilitler.

Kilitlerle dolu bir model zor değişir; Vendor kısıt kaldırma sayfasının "Avoid over-constraining a model" diye
açılması bundandır (A233). Karar olanı kilitleyin; gerisini ölçün.

## Silinen bir ölçü neden sorar

BimApp kilitli bir ölçüyü silmek, *Unconstrain*'i seçmedikçe kısıtını silmez (A233). Göremediğiniz bir kural,
şaşırarak bozacağınız bir kuraldır; bu yüzden araç ikisini birlikte tutar: ölçüyü silmek sorar ve kabul ederseniz
kısıtı da kaldırır.

## Ayrıntılar neden çizilir

Bir model yapının neyden yapıldığını yapının ölçeğinde tutar. Bir pencere kasası ile duvar arasındaki derz, bir buhar
kesicinin bindirmesi, taş yününün kabarıklığı: bunlar modellenemeyecek kadar küçük ya da çoktur; çizmek daha hızlı ve
daha açıktır (A250: ayrıntı öğeleri "items typically too small or too numerous to model" gösterir; A246: ayrıntı
bileşenleri "line-based 2D elements"tir). Bu yüzden bir ayrıntı, modelin üstüne ya da yerine bir çizimdir: çizgiler,
taralı alanlar, modelin o ölçekte yanlış gösterdiğini gizleyen bir örtü, 2B bileşenler, yalıtım.

Ölçüler gibi görünümlerine aittirler. Yazıdan farklı olarak modelin boyunda çizilirler: 10 cm'lik bir yalıtım
şiltesi yapıda 10 cm'dir, bu yüzden görünümün ölçeği büyüyünce büyür (A246: "They scale with the model, rather than the
sheet."). Yazıyı bir göz okur; bu yüzden kâğıttaki boyunu korur.
