---
lesson: 05-columns-edit
kind: reference
lang: tr
title: "Başvuru: kolon parametreleri, aile türleri, taşı/kopyala/döndür kuralları"
objectives: [K05.c, K08.a, K12.a, K12.b]
terms: [column, loadable-family, library, grid, move, copy, rotate, type-editor, room-bounding]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: kolon parametreleri, aile türleri, taşı/kopyala/döndür kuralları

(T) tip, (Ö) örnek, (H) hesaplanır, yazılmaz. Uzunluklar cm.

## Aile türleri

| Tür | Bu araçta | Yüklenir mi? |
|---|---|---|
| Sistem ailesi | duvar, döşeme, asma tavan, çatı, merdiven, rampa, korkuluk, kat seviyesi, aks, mahal, mahal sınırı, boşluk | hayır: her projede vardır |
| Yüklenebilir aile | kapı, pencere, kolon, bileşen | **Kitaplıktan yükle…**'den, projeye bir kez |
| Yerinde aile | — (bu araçta yok) | — |

## Dikdörtgen kolon

| Parametre | Kapsam | Varsayılan | Anlamı |
|---|---|---|---|
| Taban seviyesi | Ö | planın seviyesi | kolonun oturduğu seviye |
| Alt kaçıklık | Ö | 0 | taban seviyesinden uzaklık |
| Tavan seviyesi | Ö | bir üstteki seviye | kolonun ulaştığı seviye |
| Üst kaçıklık | Ö | 0 | tavan seviyesinden uzaklık |
| Dönüş | Ö | 0° | merkezi çevresinde, doğudan saat yönünün tersine dönüş |
| Akslarla taşınır | Ö | evet | oturduğu akslar taşınınca onlarla kalır (bir kesişim ya da bir aks boyunca aynı yer) |
| Mahali sınırlar | Ö | evet | dış çizgisi çevresindeki mahalleri sınırlar |
| Genişlik, Derinlik | T | 30 ya da 40 | kesitin kenarları |
| Malzeme | T | Beton | gövdenin malzemesi, IFC'ye yazılır |
| İşaret, Notlar | Ö | boş | serbest metin |

Yükseklik = tavan seviyesinin kotu + üst kaçıklık − (taban seviyesinin kotu + alt kaçıklık).

## Taşı, kopyala, döndür

| | Taşı | Kopyala | Döndür |
|---|---|---|---|
| Girdi | başlangıç noktası, hedef nokta ya da yazılan uzaklık | başlangıç noktası, hedef nokta ya da yazılan uzaklık | merkez, sonra bir yön (doğudan 5° adımlarla) ya da yazılan açı ve Enter (saat yönünün tersine) |
| Değiştirir | yeri | yeni elemanlar yapar; kopyalar seçili olur | yeri; kolon ve bileşenlerde **Dönüş** |
| Korur | tipi, öteki bütün değerleri | tipi, değerleri (işaretler boşalır; mahallere yeni numara, akslara yeni ad) | tipi, öteki bütün değerleri |
| Barındırılan elemanlar (kapı, pencere) | duvarlarıyla gider; yalnız başına taşınınca duvar boyunca kayar | duvarlarıyla kopyalanır | duvarlarıyla döner |
| Kat seviyeleri | taşınmaz | kopyalanmaz | döndürülmez |

Nokta seçerken yakalananlar: aks kesişimleri ve uçları, duvar uçları ve ortaları, sonra 5 cm adımlar; son noktadan
yatay ve düşey.

Birleşik duvarlar: **Taşı**, taşınan duvarlara birleşik duvarların birleşimlerini korur (L birleşimli uç taşınan uçla
gider, T birleşimli uç kendi doğrultusunda uzar); planın üstündeki seçeneklerde **Ayır (bağlı duvarlar yerinde kalır)**'ı işaretlerseniz yerlerinde kalırlar.
Seçili duvarın ortasındaki baklava onu sürükler; bir ucu seçilmemiş bir duvara birleşikken yalnız kendine dik yönde
gider, birleşik uçlar onu izler; serbest sürüklemek için Shift'i basılı tutun. Duvarın ucunu sürüklemek, ona birleşik
seçilmemiş duvarları bırakır. Ayır kapalı başlar.

## IFC'de

| Araç | IFC4 |
|---|---|
| kolon | IfcColumn, PredefinedType COLUMN; tipi "Aile: Tip" adlı IfcColumnType |
| kolonun malzemesi | tipte IfcMaterial (IfcRelAssociatesMaterial) |
| akslar | IfcGrid ve IfcGridAxis, AxisTag = aksın adı |
