---
lesson: 06-stairs-ramps-railings
kind: explanation
lang: tr
title: "Merdiveni neden seviyeler belirler, korkuluğun neden bir barındıranı vardır"
objectives: [K06.a, K06.b, K06.c]
terms: [stair, stair-run, landing, riser, tread, ramp, railing, sketch]
minutes: 10
tool: bim.compu.tr
---

# Merdiveni neden seviyeler belirler, korkuluğun neden bir barındıranı vardır

## Yükseklik verilir, basamaklar ardından gelir

Merdivenin tek bir işi vardır: iki döşemeyi birleştirmek. Bu yüzden ilk bildiği biçimi değil iki seviyedir, ve
onlardan yüksekliği. Geri kalan her şey hesaplanır: hiçbiri fazla yüksek olmasın diye kaç rıht gerektiği, bunun kaç
basamak ettiği, kolun ne kadar uzun olduğu: rıht sayısı seviyeler arasındaki yükseklikten hesaplanır.

Bu sıra bina değişince önem kazanır. Kat 1'i 20 cm yükseltin, merdiven yine ona ulaşır: rıht sayısı yazmadıysanız
bir rıht daha alır ve kol uzar; yazdıysanız rıhtların artık fazla yüksek olduğunu bir uyarı söyler. İki durumda da
haber alırsınız; çizilen çizgi artık kısa kalıyorsa onu da bir uyarı söyler.

Tip kuralları tutar (en yüksek rıht, en dar basamak); örnek durumu tutar (hangi seviyeler, ne genişlikte, basamaklar
ne derinlikte). Ders 01'in düşüncesi yine: bir kez verilen karar, her elemanın kendi durumu.

## Basamaklar rıhtlardan bir eksiktir

Vardığınız döşeme son basamaktır. 17 rıht 300 cm çıkar; aralarında 16 basamak vardır; 16 × 28 cm koldur. IFC'nin
merdiven özellik kümesinde de aynı sayım geçerlidir (NumberOfRiser, NumberOfTreads).

## Sahanlık uzun bir basamaktır

Sahanlık, insanların dinlenmesi ya da dönmesi gereken yerde kolu böler. Bu düz merdivende merdivenin genişliği kadar
uzun bir basamaktır, bu yüzden kol genişlik kadar uzar: merdivenin genişliği kadar derin bir sahanlık olağan başlangıçtır.

## Rampa bir eğimdir, eğim de bir kuraldır

Rampanın sayılacak basamağı yoktur; bir eğimi vardır: yükseltinin uzunluğa oranı. Tip ne kadar dik olabileceğini
(burada 1/12) ve sahanlık gerekmeden ne kadar yükselebileceğini söyler. Araç fazla dik bir rampayı uyarı olarak değil
hata olarak reddeder, çünkü fazla dik bir rampa kimsenin kullanamayacağı bir rampadır. Öğreticide rampa önce bir üst
seviyeye bağlıydı (6 m'de 300 cm, 1/2): çözüm daha uzun bir rampa değil, doğru üst, Kat 0 + 50 cm'di. Yeni bir rampanın üstü bir üst
seviyedir; kısa bir rampada ilk bakılacak şey budur.

## Korkuluk bir şeye aittir

Merdivendeki korkuluk merdiven yüzünden oradadır: onun yanını ve eğimini izler. Merdiven taşınırsa, uzarsa ya da
sahanlık alırsa korkuluk da gelmelidir; merdiven silinirse korkuluğun kalması için bir neden yoktur. Bu yüzden bir
barındıranı vardır ve kendi yolu yoktur. Bir seviyede, bir boşluğun çevresine ya da bir balkon boyunca çizilen
korkuluk ise seviyeden başka hiçbir şeye ait değildir; kendi noktaları vardır ve tek tek düzenlenir.

İkisi arasında seçim bir modelleme kararıdır: korkuluğun var olma nedeni bir elemansa onu o elemana barındırın.

## IFC'de

IFC bir merdiveni ya tek bir eleman ya da IfcRelAggregates ile birleşen kollar ve sahanlıklardan bir bütün olarak
tanımlar; merdivene ait korkuluklar da o bütünde olabilir. Bu araç gövdesiyle tek bir IfcStair yazar; bir dosya bütünü de
taşıyabilir. Denetleyici ikisini de okur; korkulukları dosyada nerede durduklarına göre değil tiplerine
göre sayması bu yüzdendir.
