---
lesson: 02-openings-ceilings-components
kind: explanation
lang: tr
title: "Neden bir delik duvarın, öteki binanın?"
objectives: [1.2.c, 1.3.b, 1.4]
minutes: 15
tool: bim.compu.tr
---

# Neden bir delik duvarın, öteki binanın?

## İki tür delik

Duvardaki bir servis penceresi de borular için bir şaft da deliktir, ama başka başka yaşarlar.

Servis penceresi **bir duvarındır**. O duvar olmadan anlamı yoktur: duvar taşınırsa onunla taşınır, duvar silinirse o
da gider. *Barındırılmak* budur, ders 01'deki kapılar ve pencereler gibi. Yeri duvar boyunca, denizliği duvarın alt
seviyesinden ölçülür.

Şaft **binanındır**. Birkaç katı geçen dikey bir boşluktur. Onu tek bir döşeme sahiplenmez: ±0'daki döşeme, +300'deki
döşeme ve aralarındaki asma tavan, yolunun üstünde oldukları için kesilir. Bu yüzden şaftın kendi altı ve üstü vardır
(bir duvarınki gibi iki seviye ve iki kaçıklık) ve hangi elemanları keseceğine yüksekliğe bakarak karar verir.
Öğreticide üstünü +270'e indirdiniz ve üst döşeme yeniden bütün oldu; başka hiçbir şey değişmedi.

Kesmeden önce sorulacak soru: "Bu eleman taşınsa delik onunla gitmeli mi?" Evet ise o elemanın boşluğudur; döşemelere
ne olursa olsun delik yerinde kalmalıysa şafttır.

## Asma tavan neden mahallere değil duvarlara bakar?

Asma tavan duvarlar arasında asılıdır: duvardan duvara yapılır. Kendiliğinden bulunan asma tavan bu yüzden
tıkladığınız noktanın çevresindeki kapalı duvar halkasını arar, başka bir şeyi değil. Mahal ayırma çizgisi, alan
listeleri için bir alanı iki mahale bölen, kâğıt üstündeki bir çizgidir; orada asma tavanı asacak bir duvar yoktur, bu
yüzden asma tavan onu yok sayar. BimApp yardımı kendi kendiliğinden tavanı için aynısını söyler: "It ignores room
separator lines."

Asma tavan duvardan duvara değilse (bir sarkma, odanın yarısını örten bir tavan) onu çizersiniz.

Asma tavanın yüksekliği **alt yüzüne** ölçülür: altında duran kişinin gördüğü ve yansıtılmış tavan planının gösterdiği
yüz. Döşeme aynı nedenle, yukarıdan bakılarak, üst yüzüne ölçülür.

## Mobilya neden bir donatıdır?

Masa getirilen bütün bir şeydir, yerinde yapılmaz. Barındırılmaz (bir duvarı kesmez, izlemez) ve katmanlardan yapılan
bir sistem ailesi değildir: kapılar ve pencereler gibi yüklenebilir bir ailedir, boyutu tipindedir. Yeri kendinedir:
bir seviye, üstünde bir kaçıklık, bir dönüş. Aynı tipte iki masa iki örnektir; tipin **Genişlik**'ini değiştirmek
ikisini de değiştirir.

## IFC4'te

| Burada | IFC4 | Neden önemli |
|---|---|---|
| Duvar boşluğu | duvarı bir IfcRelVoidsElement ile oyan bir IfcOpeningElement; IfcRelFillsElement yok | IFC sayfası: boşluk "has to be inserted into an IfcElement by using the IfcRelVoidsElement relationship" |
| Şaft | kestiği her eleman için bir IfcOpeningElement | IfcRelVoidsElement "is a one-to-one relationship": bir boşluk bir elemanı oyar |
| Asma tavan | IfcCovering, PredefinedType CEILING | kaplama "covers some part of another element" (başka bir elemanın bir bölümünü örter) |
| Masa, kutu | seviyesinin katında IfcFurniture | IFC sayfası mobilyayı bütün eşyalar olarak tanımlar, örneğin bir masa ya da sandalye |

Bu araçtaki tek şaft dosyada bu yüzden üç boşluk olur: iki döşeme ve asma tavan. Bizim şaftımızı bilmeyen bir okuyucu
da her biri kendi elemanında üç delik görür.

BimApp kategorilerini bir tabloyla IFC sınıflarına eşler: varsayılan olarak tavanlar IfcCovering'e, mobilyalar
IfcFurniture'a, döşemeler IfcSlab'a (FLOOR) gider. BimApp bir şaftı nasıl yazdığı (boşluk olarak mı, döşemelerin
gövdesinden çıkararak mı) açtığımız bir sayfada yazmıyor; bu yüzden ayna görevinin denetleyicisi şaft için yalnız
uyarır.

> **BimApp bunun adı…** *Wall Opening*, *Shaft*, *Automatic Ceiling*, *Component*; IFC sınıfları varsayılan eşleme
> tablosundan (2027 yardımında açıldı).
> https://example.invalid/removed-link
> https://example.invalid/removed-link
