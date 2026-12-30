---
lesson: 08-modify-tools
kind: explanation
lang: tr
title: "Neden yeniden çizmek yerine düzenlemek?"
objectives: [K08.b, K08.c, K08.d, K08.e, K08.f, K08.g, K08.h]
terms: [trim-extend, align, offset-tool, mirror, split, array, scale-tool, pin, paste-in-place]
minutes: 10
tool: bim.compu.tr
---

# Neden yeniden çizmek yerine düzenlemek?

## Bir model iki kez çizilir: önce kabaca, sonra tam

Pek az duvar ilk seferde doğru olur. Onları hızla, gidecekleri yerin yakınına çizer, sonra tamlaştırırsınız: uçlar
köşelere, çizgiler akslara, kopyalar bilinen uzaklıklara. Düzenleme araçları bu ikinci geçiştir. Konumları ve
uzunlukları değiştirirler, tipleri asla: kırpılmış, hizalanmış ya da bölünmüş bir duvar yine bir `L08-WALL`'dur. Bu
yüzden birçok eleman üzerinde birden güvenlidirler ve denetleyici sonucu ölçebilir.

## Bir duvarın çizgisi

Kırp/uzat, hizala ve ötele bir çizgi üzerinde çalışır: duvarın konum çizgisi, bir aks, bir mahal sınırı. Köşeye
kırpmak iki çizgi hakkında bir sorudur: nerede kesişirler? Kalacak yandaki uç o noktaya gider. Tıkladığınız parçanın
önemi bundandır: kesişen iki duvar dört kol yapar ve araç hangi ikisini istediğinizi bilemez.

## Önce başvuru

Hizala önce başvuruyu, sonra taşınacak elemanı ister. Sıra, anlamdır: aks kalır, duvar gider. Kilitle,
hizalama modelin bir kuralı olur: aks sonra taşınınca duvar onu izler. Kilit, yaptığınızı unutabileceğiniz bir
kısıttır; onu tasarımın iki şeyi gerçekten birbirine bağladığı yerde kullanın.

## Ayna görüntüsü kopya değildir

Kopya aslın dönüşünü korur; ayna görüntüsü öbür yöne döner. 30° dönük bir kolon −30° dönük olur; sola açılan bir kapı
sağa açılır. Simetrik bir planda istenen tam budur; yalnız simetrik görünen bir planda değildir ve doğru araç
kopyadır.

## Bölme, aralık ve şeylerin ölçüsü

Bölme bir elemandan iki eleman yapar, her birinin kendi değerleri olur: bir yarı başka bir yükseklik, başka bir tip,
bir kapı alabilir. Aralıkla bölme bir derz bırakır: bir hareket derzi, bir panel boşluğu. Aralık sizin kararınız olan
bir ölçüdür, artakalan değil.

## Diziler: çok tıklama değil, bir kural

3 m arayla beş kolon tek bir karardır: "beş tane, her 3 m'de". Dizi bu kararı bir kez kaydeder. "İkinci üye" adımın
sabit olduğunu, açıklığın sayıdan çıktığını; "son üye" açıklığın sabit olduğunu, adımın ondan çıktığını söyler. Diziyi
yaptıktan sonra üyeleri sayın: bu araçta ilk eleman da onlardan biridir.

## Binalarda ölçekleme seyrektir

Binaların ölçüleri insanlardan, malzemelerden ve kurallardan gelir; bu yüzden bir duvarı ölçeklemek az görülür: yanlış
ölçekte aldığınız bir çizimi ya da bir taslağı ölçeklersiniz. Araç yalnız duvarları ve çizgileri ölçekler ve duvar
kalınlıklarını korur, çünkü 20 cm'lik bir duvar boyu iki katına çıkınca 40 cm olmaz.

## Sabitleme ve hizalı yapıştırma: korumak ve yeniden kullanmak

Sabitleme başkalarının güvendiği şeyi korur: akslar, bir ölçüm çizgisi, mevcut binadan bir duvar. Hizalı yapıştırma
katlar arasında yinelenen şeyi yeniden kullanır: aynı duvarlar, aynı plan konumunda, üst katta. İkisi de
hiçbir şeyi yeniden ölçmeden modeli tutarlı tutar.
