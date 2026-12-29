---
lesson: 01-levels-types
kind: explanation
lang: tr
title: "Neden tipler ve örnekler? IFC'de nasıl görünürler?"
objectives: [2.4.b, 2.4.c, 2.1.a, 1.1.b]
minutes: 15
tool: bim.compu.tr
---

# Neden tipler ve örnekler? IFC'de nasıl görünürler?

## Bir kararı bir kez vermek

Bir binada aynı dış duvar onlarca kez geçer. Duvarın katmanları (sıva, yalıtım, tuğla, sıva) bir **karardır**:
tasarımcı onu bir kez verir. Duvarın nerede durduğu, ne kadar uzun olduğu, hangi seviyeler arasında yükseldiği ise her
duvarın kendi **durumudur**. Tip, kararı bir yerde toplar; örnek, durumu taşır.

Bunun iki sonucu vardır:

1. **Değişiklik ucuzdur.** Yalıtımı 5 cm'den 8 cm'ye çıkarmak tek bir değişikliktir ve tutarlıdır: hiçbir duvar
   unutulmaz. Öğreticinin 9. adımında oda alanının kendiliğinden küçüldüğünü gördünüz; çünkü oda da duvarların yeni
   yüzlerinden hesaplanır.
2. **Değişiklik geniştir.** Tek bir duvarın başka katmanları olacaksa tipi değiştirmek yanlıştır: o duvar için tipi
   çoğaltırsınız. "Bunu hepsi için mi, yalnız bunun için mi değiştiriyorum?" sorusu, BIM'de her değişiklikten önce
   sorulan sorudur.

Bu yüzden araç tip parametrelerini özellikler panelinde ayrı bir blokta gösterir ve orada değiştirtmez: tip
düzenleyicisi "Değişecek eleman: N" diye uyarır.

## Kategori, aile, tip, örnek

- **Kategori** elemanın ne olduğudur (duvar, kapı, oda). Sabittir.
- **Aile**, aynı geometri kuralıyla yapılan şeylerin grubudur: "temel duvar", "tek kanatlı kapı". Sistem aileleri
  (duvar, döşeme, seviye, oda) aracın içindedir; yüklenebilir aileler (kapı, pencere) kütüphaneden gelir.
- **Tip**, ailenin adlandırılmış bir değer takımıdır: "L01-EXT", "90 × 210".
- **Örnek**, modelde duran tek bir elemandır.

Formüller ailededir: öğreticideki `Boşluk Alanı = Genişlik * Yükseklik` ailenin her tipinde çalıştı. Bir kuralı bir
kez yazmak, bir kararı bir kez vermenin bir üst basamağıdır.

## Seviyeler neden ayrı bir şey?

Bir duvarın yüksekliğini "300 cm" diye yazmak yerine "Kat 0'dan Kat 1'e" demek, duvarı bir **ilişkiye** bağlar.
Katlar arası yükseklik değişince (öğreticide Parapet'i 380'e taşıdığınızda) bağlı her şey birlikte değişir. Planı
olmayan bir referans seviyesi de bu işe yarar: bir korkuluk ya da parapet kotu, kendi planı olmadan bir ölçüdür.

Bir seviyeyi silmenin neden büyük bir iş olduğunu da aynı bağ açıklar: ona bağlı her şey dayanağını yitirir. BimApp,
seviyeye bağlı elemanları ve seviyenin görünümlerini onunla birlikte siler; önce onları sayan, iptal edilebilen bir
uyarı gösterir. Bu araç ise seviyeye bağlı bir şey varken silmeyi reddeder ve neyin bağlı olduğunu söyler: önce o
elemanları başka bir seviyeye taşırsınız, böylece hiçbir şey habersiz kaybolmaz. İki yol da aynı fikri gösterir:
elemanlar seviyeye aittir.

> **BimApp bunun adı…** *About Deleting Levels*: "BimApp also deletes associated views and model elements that are
> hosted by the level".
> https://example.invalid/removed-link

## Birimler neden bu kadar katı?

İki uzunluğun toplamı bir uzunluktur, çarpımı bir alandır. Bir formül bu kurala uymuyorsa büyük olasılıkla bir şey
yanlış düşünülmüştür. Bu araç birimsiz bir sayıyı (`Genişlik + 10`) reddeder; "10 ne?" sorusunu size sorar. BimApp böyle
bir sayının birimini formül tutsun diye tahmin eder ve Vendor her sabite birim yazmayı önerir. Burada o öneri bir
kuraldır: alışkanlık olsun diye.

## IFC'de tip ve örnek

IFC, BIM programlarının ortak dilidir. Bu derste kurduğunuz ayrım IFC4'te de vardır:

| Bu araçta | IFC4'te |
|---|---|
| Duvar tipi L01-EXT | bir **IfcWallType** |
| Dört duvar | dört **IfcWall** |
| "Bu duvar bu tiptendir" | tek bir **IfcRelDefinesByType**: bir tip, birçok nesne ("a 1-to-N relationship") |
| Tipin katmanları | bir **IfcMaterialLayerSet** (her katman bir **IfcMaterialLayer**: malzeme ve kalınlık); tipe **IfcRelAssociatesMaterial** ile bağlı |
| Katmanların bir duvara nasıl oturduğu (konum çizgisi, yön) | her duvarda bir **IfcMaterialLayerSetUsage** |
| Kat seviyesi (Kat işaretli) | **IfcBuildingStorey**, `Elevation` ile |
| Kapı, pencere ve açtıkları boşluk | **IfcDoor** / **IfcWindow**, bir **IfcOpeningElement**; boşluğu duvara **IfcRelVoidsElement**, kapıyı boşluğa **IfcRelFillsElement** bağlar |
| Oda | **IfcSpace**, alanı **Qto_SpaceBaseQuantities** içinde `NetFloorArea` |
| Tip ve örnek değerleri | özellik kümeleri (ör. **Pset_WallCommon**): tip değerleri tipte, örnek değerleri örnekte |

IFC'nin belgesi katman takımının tipe, kullanımın ise her zaman tek tek örneklere bağlandığını söyler ("always assigned
to an individual occurrence object"). Özellikler için kural da bizimkiyle aynıdır: bir örnekte tipteki adla aynı bir
özellik varsa "the occurrence property value overrides the type property value". Yani tipin kararı geçerlidir, örnek
kendi durumunu yazar.

Ayna görevinin denetleyicisi tam olarak bunlara bakar: katlar ve kotları, adında L01-EXT geçen bir duvar tipi ve
katmanları, o tipte dört duvar, duvarlardaki boşlukları dolduran bir kapı ve bir pencere, alanı olan bir mekan ve
duvarlarda Pset_WallCommon.

> **BimApp bunun adı…** BimApp de her eleman bir ailedendir; tip özellikleri o tipin bütün örneklerine, örnek
> özellikleri yalnız o örneğe uygulanır. BimApp IFC4'ü dışa aktarabilir.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
