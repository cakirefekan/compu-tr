---
lesson: 07-rooms-materials
kind: reference
lang: tr
title: "Başvuru: malzeme parametreleri, katmanlar, mahal sınırları"
objectives: [K12.d, K07.d, K12.b]
terms: [room, room-separation, area, material, layer]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: malzeme parametreleri, katmanlar, mahal sınırları

(T) tip, (Ö) örnek.

## Malzemeler nerede durur

| Eleman | Malzeme parametre(ler)i | Kapsam |
|---|---|---|
| duvar, döşeme, asma tavan, çatı | tipin **Katmanlar**'ında her katmanın malzemesi | T |
| kapı | Malzeme (kasa ve kanat) | T |
| pencere | Cam malzemesi, Kasa malzemesi | T |
| kolon, bileşen | Malzeme | T |
| merdiven, rampa, korkuluk | Malzeme | T |

Hazır malzeme parametreleri ilk olarak tip parametresidir. Yüklenebilir bir ailede (kapı, pencere, kolon, bileşen)
malzeme parametresinin **Tip / örnek**'i **Aile parametreleri ve formüller** sekmesinde örneğe çevrilebilir: o zaman
her elemanın kendi malzemesi olur, gövde ve IFC onu kullanır. **Malzeme** türünde yeni bir aile parametresi ise yalnız
bir değer taşır (IFC'ye `compu_Parameters` içinde yazılır): gövdenin malzemesini ya da IFC malzemesini değiştirmez.

## Projenin malzemeleri

Beton, Tuğla, Sıva, Şap, Ahşap, Cam, Çelik, Yalıtım, Alçı levha (her biri bir renkle). Yüklenebilir bir aile
yüklenirken malzemelerini getirir; projede zaten olan bir malzeme yeniden kullanılır. Proje panelinin
**Malzemeler** bölümünde bir malzeme çoğaltılabilir (yeni, tek bir ad ve aynı renk), yeniden adlandırılabilir ve başka
bir renk alabilir.

## Mahal sınırı

| | |
|---|---|
| Nasıl yapılır | **Mahal sınırı**: iki tıklama |
| Parametreler | **Seviye** (Ö): planın seviyesi |
| Biçim | **Biçim** grubunda **Başlangıç**, **Bitiş** (x, y) |
| Sınırlar | kendi seviyesindeki mahalleri, her zaman (**Mahali sınırlar** anahtarı yoktur) |
| Plan | kesik bir çizgi |
| IFC | yazılmaz; etkisini mahallerin alanları taşır |

## Mahaller ve aldıkları alan

Mahalin sınırı, noktasının çevresindeki, mahali sınırlayan duvarların bitmiş yüzlerinden, mahali sınırlayan
kolonların dış çizgilerinden ve kendi seviyesindeki mahal sınırlarından oluşan en küçük kapalı döngüdür. Duvarlar
eksenlerinde, çizgi x = 600'de ve duvarlar 23 cm (her yana 11,5 cm) iken:

| Mahal | Genişlik | Derinlik | Alan |
|---|---|---|---|
| Salon | 600 − 11,5 = 588,5 cm | 600 − 23 = 577 cm | 33,96 m² |
| Mutfak | 1000 − 11,5 − 600 = 388,5 cm | 577 cm | 22,42 m² |

Bir kapalı alanda iki mahal: ikisi de "Bu kapalı alanda başka bir mahal de var" uyarısını taşır. Önce yerleştirilen
mahal alanı tutar; öteki fazla mahaldir: alanı, çevresi ve hacmi 0'dır, etiketi ve listedeki alan hücresi **Fazla
mahal** der; böylece liste toplamı alanı bir kez sayar, IFC de ona alan miktarı yazmaz. (Alanı hangi mahalin tuttuğu
aracın kuralıdır.)

## IFC'de

| Araç | IFC4 |
|---|---|
| bir katmanın malzemesi | tipin IfcMaterialLayerSet'inde IfcMaterialLayer.Material → IfcMaterial (Name) |
| bir elemanın malzemesi | tipe IfcRelAssociatesMaterial ile bağlı IfcMaterial |
| mahaller | IfcSpace, Name = numara, LongName = ad, Qto_SpaceBaseQuantities.NetFloorArea |
