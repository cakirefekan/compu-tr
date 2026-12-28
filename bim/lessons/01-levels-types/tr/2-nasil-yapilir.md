---
lesson: 01-levels-types
kind: how-to
lang: tr
title: "Nasıl yapılır: tipler, seviyeler, akslar, formüller"
objectives: [2.4.c, 2.1.a, 2.1.b, 1.5.b, 1.1.b, 1.2.a]
minutes: 15
tool: bim.compu.tr
---

# Nasıl yapılır: tipler, seviyeler, akslar, formüller

Kısa tarifler. Neden böyle olduğu 4-aciklama.md'de, bütün parametreler 3-basvuru.md'de.

## Katmanlı yeni bir duvar tipi yapmak

1. Proje ağacında benzer bir duvar tipinin yanındaki **…**'ya basın (ya da bir duvarı seçip **Tipi düzenle**). **Tip
   düzenleyici**'de: **Çoğalt**, yeni bir ad, **Tamam** (aile içinde ad tektir).
2. **Katmanlar** sekmesi: **Katman ekle**, **Yukarı** / **Aşağı**, her satıra işlev, malzeme, kalınlık; çekirdek
   katmanları bitişik olsun.
3. **Uygula**. Çoğaltmak seçili elemanın tipini değiştirmez; değiştirmek istiyorsanız düzenleyicideki **Yeni tipi
   seçili elemanlara ver** kutusunu açın ya da elemanın **Tip** seçicisinden yeni tipi seçin.

Kaydedilmezse: zar dışındaki her katman en az 0,4 cm, zar tam 0 cm, çekirdek boş değil ve çekirdek katmanları 0'dan
kalın olmalı; işlev sırası çekirdekten yüzlere doğru yükselmemeli.

## Bir tipin bütün elemanlarını mı, yalnız birini mi değiştirmek

- **Hepsi:** elemanı seçin › **Tipi düzenle** › değeri değiştirin. Altta "Değişecek eleman: N" yazar.
- **Yalnız biri:** elemanı seçin › **Örnek parametreleri**'nde değiştirin.
- **Birkaçı, başka bir değerle:** tipi çoğaltın, değeri yeni tipte değiştirin, o elemanları seçip tiplerini yeni tipe
  çevirin.

Bir değer **Tip parametreleri** bloğundaysa örnek başına değiştirilemez; bu bilinçli bir sınırdır.

## Planı olmayan bir referans seviyesi eklemek

**Katlar ve akslar** › **Kat seviyesi ekle** › **Ad**, **Kot**; **Bina katı** ve **Planı var** kapalı. Elemanlar ona bağlanabilir;
IFC'de kat olarak yazılmaz.

## Bir seviyenin kotunu değiştirmek

**Katlar ve akslar**'da **Kot**'u değiştirin. O seviyeye bağlı duvarlar, döşemeler ve diğer elemanlar onunla gelir. Bir
seviyeye bağlı eleman varken seviye silinemez; araç o elemanların listesini gösterir.

## Bir aksın adını değiştirmek

Aksı seçin › **Ad**. Ad projede tektir. Bundan sonra çizilen aks bu adın devamını alır (A → B, A1 → A2).

## Duvarın üstünü seviyeye bağlamak ya da bağlamamak

- Seviyeye: **Üst seviye** bir seviye, istenirse **Üst kaçıklık**. **Serbest yükseklik** o zaman hesaplanır, yazılmaz.
- Bağlamadan: **Üst seviye** *—* (yok), **Serbest yükseklik** elle.

## Bir aileye formüllü bir parametre eklemek

Yüklenebilir bir ailede (kapı, pencere, kolon, donatı): **Tipi düzenle** › **Aile parametreleri ve formüller** ›
**Yeni aile parametresi**: **Parametre** (ad), **Tür**, **Tip / örnek**, **Formül**, **Ekle**; sonra **Uygula**. Tip formülü yalnız tip parametrelerini kullanabilir; örnek
formülü ikisini de. Sabitlere birim yazın (`10 cm`), ondalık için nokta kullanın.

> **BimApp bunun adı…** Tip çoğaltmak: *Edit Type* › *Duplicate*. Aile parametresi ve formül: aile düzenleyicisinde
> *Family Types* › *Add*, *Instance* ya da *Type*, *Formula* sütunu. Bir aileyi projeden düzenleyip geri yüklemek:
> *Edit Family*, sonra *Load into Project*.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
