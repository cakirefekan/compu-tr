---
title: Parametrik tasarım nedir
summary: Şekli değil, şekli üreten ölçüleri ve aralarındaki ilişkileri modellemek.
---
Bir duvarı serbest bir kutu olarak modellediğinizde elinizde yalnızca bir şekil vardır: sekiz köşe, altı yüz. Onu 20 cm kalınlaştırmak için yüzlerini tek tek itersiniz. Aynı duvarı ölçülü bir nesne olarak modellediğinizde elinizde bir tarif vardır: bu yoldan geçen, 25 cm kalınlığında, 2,8 m yüksekliğinde bir duvar. Şekil bu tariften üretilir; kalınlığı değiştirmek, tarifteki bir sayıyı değiştirmektir.

Parametrik tasarım bu fikrin üstüne kurulur. Modeldeki nesneler sayılarla tarif edilir ve bazı sayılar başka sayılara bağlıdır. Bir pencerenin açıklığı, pencerenin ölçüsüne bağlıdır. Bir merdivenin rıhtı, katın yüksekliğine ve basamak sayısına bağlıdır. Üst katın kotu, alt katın kotuna ve yüksekliğine bağlıdır. Bir sayıyı değiştirdiğinizde ona bağlı olanlar da değişir.

## İlişkiler, yinelemeyi kaldırır

Parametrik bir modelde bir kararı bir kez verirsiniz. Altı pencerenin genişliğini altı kez değil, bir kez değiştirirsiniz: aynı tipteki pencereler o ölçüyü paylaşır. Zemin katı 20 cm yükselttiğinizde üst katın her parçasını tek tek kaldırmazsınız: kat, içindekileri taşır. Bu, hem zaman kazandırır hem de tutarsızlığı önler; bir pencereyi unutmak mümkün değildir.

## Ama her şey her şeye bağlı değildir

Bir ilişki, modeli yapanın ya da aracın kurduğu bir bağdır. 3d.compu.tr'de zemin katı yükselttiğinizde zemin kattaki duvarlar uzar, çünkü üstlerindeki döşemeye kadar uzanırlar; üst kattaki duvarlar uzamaz, çünkü onların katı değişmemiştir. Merdivenin çıkışı kat yüksekliğini izler ve rıht çok yükselecekse araç basamak sayısını artırır, ama kolun boyu aynı kalır; bu yüzden kat yükselince basamak sınırın altına düşebilir. Parametrik modellemenin bir yarısı ilişkileri kullanmaksa, öteki yarısı hangi ilişkinin var olduğunu bilmektir. Bu eğitimin başvuru bölümündeki [Neyi ne izler](~/basvuru/neyi-ne-izler) tablosu bunun içindir.

## Tipler

Mimari yazılımlarda ilişkilerin en yaygın biçimi tiptir: aynı tipteki nesneler bazı ölçüleri paylaşır. Revit gibi araçlar bunu tip ve örnek parametreleri diye ayırır. 3d.compu.tr'de de bir pencerenin genişliği tipine, bir duvarın yüksekliği ise o duvarın kendisine aittir. Ayrıntısı: [Tip ve örnek](~/aciklama/tip-ve-ornek).

## Kurallar

Bir model yalnızca ilişkilerden değil kurallardan da oluşur: bir rıht en çok şu kadar olabilir, bir binanın taban alanı parselin şu kadarını geçemez. Kurallar sayılara bakar; bu yüzden parametrik bir model, kuralları her değişiklikte yeniden denetleyebilir. Bunu nasıl yaptığını [Kurallar raporlar, düzeltmez](~/aciklama/kurallar-raporlar) anlatıyor.
