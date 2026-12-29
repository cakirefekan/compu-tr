---
lesson: 07-rooms-materials
kind: reference
lang: tr
title: "Başvuru: malzeme parametreleri, katmanlar, mahal ayırma çizgileri"
objectives: [2.4.d, 1.7.d, 2.4.b]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: malzeme parametreleri, katmanlar, mahal ayırma çizgileri

(T) tip, (Ö) örnek. Son sütun BimApp 2026 yardımındaki ad ya da yöntemdir (sources.md A53–A60); doğrulanmayanlar boş.

## Malzemeler nerede durur

| Eleman | Malzeme parametre(ler)i | Kapsam | BimApp (A54) |
|---|---|---|---|
| duvar, döşeme, asma tavan, çatı | tipin **Katmanlar**'ında her katmanın malzemesi | T | duvarda fiziksel parametre: *Structure* › *Edit Assembly* › *Material* sütunu |
| kapı | Malzeme (kasa ve kanat) | T | aileye göre bir tip ya da örnek malzeme parametresi |
| pencere | Cam malzemesi, Kasa malzemesi | T | (kapılardaki gibi) |
| kolon, donatı | Malzeme | T | (kapılardaki gibi) |
| merdiven, rampa, korkuluk | Malzeme | T | (rampa: *Ramp Material*, A50) |

Bu araçta hiçbir hazır malzeme parametresi örnek parametresi değildir. Yüklenebilir bir aileye **Malzeme** türünde
bir aile parametresi eklenebilir (**Aile parametreleri ve formüller**), ama yalnız bir değer taşır (IFC'ye
`compu_Parameters` içinde yazılır): gövdenin malzemesini ya da IFC malzemesini değiştirmez.

## Projenin malzemeleri

Beton, Tuğla, Sıva, Şap, Ahşap, Cam, Çelik, Yalıtım, Alçı levha (her biri bir renkle). Yüklenebilir bir aile
yüklenirken malzemelerini getirir; projede zaten olan bir malzeme yeniden kullanılır. Arayüzde malzeme henüz
eklenemez, yeniden adlandırılamaz ya da çoğaltılamaz.

## Mahal ayırma çizgisi

| | |
|---|---|
| Nasıl yapılır | **Ayırma çizgisi**: iki tıklama |
| Parametreler | **Seviye** (Ö): planın seviyesi |
| Biçim | **Biçim** bloğunda **Başlangıç**, **Bitiş** (x, y) |
| Sınırlar | kendi seviyesindeki mahalleri, her zaman (**Mahali sınırlar** anahtarı yoktur) |
| Plan | kesik bir çizgi |
| IFC | yazılmaz; etkisini mahallerin alanları taşır |
| BimApp (A57–A59) | *Room Separation Line*; mahali sınırlar; plan ve 3B görünümlerde görünür |

## Mahaller ve aldıkları alan

Mahalin sınırı, noktasının çevresindeki, mahali sınırlayan duvarların bitmiş yüzlerinden, mahali sınırlayan
kolonların dış çizgilerinden ve kendi seviyesindeki ayırma çizgilerinden oluşan en küçük kapalı döngüdür. Duvarlar
eksenlerinde, çizgi x = 600'de ve duvarlar 23 cm (her yana 11,5 cm) iken:

| Mahal | Genişlik | Derinlik | Alan |
|---|---|---|---|
| Salon | 600 − 11,5 = 588,5 cm | 600 − 23 = 577 cm | 33,96 m² |
| Mutfak | 1000 − 11,5 − 600 = 388,5 cm | 577 cm | 22,42 m² |

Bir kapalı alanda iki mahal: ikisi de "Bu kapalı alanda başka bir mahal de var" uyarısını taşır. Önce yerleştirilen
mahal alanı tutar; öteki fazla mahaldir: alanı, çevresi ve hacmi 0'dır, etiketi ve listedeki alan hücresi **Fazla
mahal** der; böylece liste toplamı alanı bir kez sayar, IFC de ona alan miktarı yazmaz. (Alanı hangi mahalin tuttuğu
bizim kuralımız: sayfa yalnız "one room" der.)

> **BimApp bunun adı…** *Multiple Rooms Are in the Same Enclosed Region*: "The correct area and perimeter will be assigned to one room", and "the others will display “Redundant Room.”" (alan ve çevre bir mahale verilir, ötekiler
> "Redundant Room" gösterir). BimApp alanı bir kez sayar; bu araç da öyle.
> https://example.invalid/removed-link

## IFC'de

| Araç | IFC4 (sources.md C) |
|---|---|
| bir katmanın malzemesi | tipin IfcMaterialLayerSet'inde IfcMaterialLayer.Material → IfcMaterial (Name) |
| bir elemanın malzemesi | tipe IfcRelAssociatesMaterial ile bağlı IfcMaterial |
| mahaller | IfcSpace, Name = numara, LongName = ad, Qto_SpaceBaseQuantities.NetFloorArea |
