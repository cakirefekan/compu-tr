---
lesson: 07-rooms-materials
kind: explanation
lang: tr
title: "Malzeme neden tipte durur, mahal neden bir çizgide bitebilir"
objectives: [K12.d, K07.d, K12.b]
terms: [room, room-separation, area, material, layer]
minutes: 10
tool: bim.compu.tr
---

# Malzeme neden tipte durur, mahal neden bir çizgide bitebilir

## Malzeme boya değil bilgidir

Bir çizimde malzeme bir tarama ya da bir renktir. Bir modelde bilgidir: duvarın içindeki alçı levha duvarın
kuruluşu hakkında bir karardır, ve metraj, enerji modeli ya da yangın denetimi onu okur. Araç malzemeleri bu yüzden
kararın olduğu yerde tutar: duvar tipinin katmanında, kapı tipinde.

Malzeme birkaç yoldan verilebilir: bütün bir kategoriye, bir aileye, elemanın kendi
malzeme parametresiyle ve bir yüzü boyayarak. İlk ikisi bir ailenin ya da kategorinin nasıl göründüğüyle ilgilidir;
üçüncüsü bu dersin çalıştığıdır: elemanın kendi malzeme parametresi; bir örnek parametresi, bir tip parametresi, ya
da bir duvarda tipin katman tablosundaki bir katmanın malzeme sütunu. Yüz boyamak boyaya en yakın olanıdır ve bu
araçta bilerek yoktur.

## Bütün eleman ya da bir parçası

Hedef K12.d bir elemana ya da onun bir parçasına başka malzeme vermeyi ister (müfredatımız, objectives.json). Burada kapının kasa ve kanat için tek bir malzemesi vardır;
pencerenin iki (cam, kasa); katmanlı bir duvarın, döşemenin, tavanın ya da çatının her katman için bir. Bir duvarın iç
kaplamasını değiştirmek bu yüzden bir tipin bir katmanında, tip yoluyla da o tipin bütün duvarlarında bir
değişikliktir. Yalnız banyo duvarları fayans olacaksa bu yeni bir duvar tipidir, birkaç duvarda bir istisna değil.

Bir malzeme parametresinin örnek mi tip mi olacağına ailenin yazarı karar verir. Bu araçta bütün hazır malzemeler
ilk olarak tip değeridir, kural da basittir: başka malzeme, başka tip demektir. (Yüklenebilir bir ailede malzeme
**Aile parametreleri ve formüller** sekmesinde örnek parametresi yapılabilir; bir tipin elemanları gerçekten yalnız
malzemede ayrılıyorsa bunu kullanın.) Bedeli birkaç tip daha; kazancı, bir
tip listesinin binadaki her malzemeyi söylemesi.

## Mahal çevresindeki duvarlar değil bir alandır

Mahali, çevresinde ne durduğu değil insanların nerede olduğu tanımlar. Çoğunlukla o çizgiyi duvarlar çizer. Ama tek
bir açık alandaki salon ve mutfak yine iki mahaldir: adları, kullanımları, kaplamaları, belki gereksinimleri farklıdır.
Mahal sınırı bunun aracıdır: gövdesi olmayan bir sınır. Bir salonun içindeki yemek bölümü de bir örnektir.

Kalınlığı olmadığı için çizgi alanı tam böler: iki mahal öncekini tamamlar. Bir eleman olduğu için onu taşımak iki
mahali birden değiştirir ve mahaller adlarını ve numaralarını korur. Gövdesi olmadığı için de bu araçta IFC'ye
yazılacak bir şeyi yoktur: değiştirdiği, mahallerin alanlarındadır.

## Neden ince bir duvar değil de çizgi

Sıfır kalınlıkta bir "duvar" duvar olarak sayılırdı: metrajda, IFC'de, bir model denetleyicisinde. Mahal sınırı
bunların hiçbirini yapmaz. Mahalleri sınırlar, başka bir şey yapmaz; bu yüzden **Mahali sınırlar** anahtarı yoktur:
yaptığı tek şey mahalleri sınırlamaktır.
