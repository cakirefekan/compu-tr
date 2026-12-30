---
title: Kurallar raporlar, düzeltmez
summary: Merdiven kuralı ve imar sınırları her değişiklikte denetlenir; düzeltmek tasarımcıya kalır.
---
Parametrik bir modelde kurallar sayılara bakar ve sayılar her değişiklikte yenilenir. Bu yüzden araç bir kuralı her değişiklikten sonra yeniden denetleyebilir. 3d.compu.tr'de kuralların iki davranışı vardır: bir değeri baştan reddetmek ya da kabul edip sınırını aştığını göstermek. Bir kuralı sağlamak için en çok o nesnenin kendi ölçülerini ayarlar (basamak sayısı değişince kolun boyu gibi); başka bir nesneye ya da sizin verdiğiniz bir karara dokunmaz.

## Merdiven kuralı

Bir merdivende her basamak bir rıht (yükseklik) ve bir basamak derinliğinden oluşur. Rahat bir merdivende iki rıht ile bir basamağın toplamı, yani **2R+G**, bir insanın adım boyuna yakındır. Araç bir merdiven için üç şeyi denetler ve panelde sınırlarıyla birlikte gösterir: rıht en çok 18 cm, basamak en az 27 cm, 2R+G 60 ile 64 cm arası.

Bu sınırların bir sonucu, bir kat yüksekliği için olabilecek basamak sayısının sınırlı olmasıdır. 3 m'lik bir katta araç 17 ile 21 arası basamağa izin verir; 16 yazarsanız reddeder, çünkü her rıht 18,75 cm olurdu. Bu bir reddetme örneğidir.

Kat yüksekliğini sonradan 3,2 m yaptığınızda ise merdivenin çıkışı yeni yüksekliği izler. 17 basamakla rıht 18,8 cm olacağından araç basamak sayısını 18'e çıkarır: bu, merdivenin kendi ölçüsüdür. Ama kolun boyuna dokunmaz; kol aynı kalınca her basamak 26,8 cm'ye düşer ve panel bunu en az 27 cm sınırının altında gösterir. Bu bir raporlama örneğidir: kat yüksekliğini değiştirme kararı geçerlidir; kolu uzatmak ise planda yer kaplayan ayrı bir karardır.

Bu sınırlar aracın kullandığı değerlerdir. Bir projede geçerli olan, o yerdeki yürürlükteki yönetmeliktir; yönetmelik konut içi ve ortak merdivenler için farklı değerler isteyebilir.

## İmar sınırları

Aynı yaklaşım parselde de vardır. Bir parsel çizip çekme mesafelerini ve taban alanı ile toplam inşaat alanı sınırlarını girdiğinizde araç, binanın bunları aşıp aşmadığını her değişiklikte hesaplar ve aşanı söyler. Bu kavramlar [TAKS ve KAKS](/mimarlik/mimari-modelleme/aciklama/taks-ve-kaks) açıklamasında.

## Neden düzeltmez

Bir kuralı sağlamanın birden çok yolu vardır. Rıhtı düşürmek için basamak sayısını artırabilir, kat yüksekliğini geri alabilir ya da merdiveni başka biçimde (L ya da U) kurabilirsiniz. Hangisinin doğru olduğu planın geri kalanına bağlıdır: kolun uzaması bir kapının önünü kapatabilir. Araç bu kararı tasarımcıya bırakır; onun işi, kuralın bozulduğunu kaçırmamanızı sağlamaktır.
