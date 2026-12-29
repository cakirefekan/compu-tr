---
lesson: 05-columns-edit
kind: reference
lang: tr
title: "Başvuru: kolon parametreleri, aile türleri, taşı/kopyala/döndür kuralları"
objectives: [1.5.c, 1.8.a, 2.4.a, 2.4.b]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: kolon parametreleri, aile türleri, taşı/kopyala/döndür kuralları

(T) tip, (Ö) örnek, (H) hesaplanır, yazılmaz. Uzunluklar cm. Son sütun BimApp 2026 yardımındaki adıdır (sources.md
A40–A42); doğrulanmayanlar boş.

## Aile türleri

| Tür | Bu araçta | Yüklenir mi? | BimApp (A36) |
|---|---|---|---|
| Sistem ailesi | duvar, döşeme, asma tavan, çatı, merdiven, rampa, korkuluk, kat seviyesi, aks, mahal, mahal ayırma çizgisi, boşluk | hayır: her projede vardır | system family |
| Yüklenebilir aile | kapı, pencere, kolon, donatı | **Kitaplık (yükle)**'den, projeye bir kez | loadable family (RFA dosyaları) |
| Yerinde aile | — (bu araçta yok) | — | in-place family |

## Dikdörtgen kolon

| Parametre | Kapsam | Varsayılan | Anlamı | BimApp (A42) |
|---|---|---|---|---|
| Taban seviyesi | Ö | planın seviyesi | kolonun oturduğu seviye | Base Level |
| Alt kaçıklık | Ö | 0 | taban seviyesinden uzaklık | Base Offset |
| Tavan seviyesi | Ö | bir üstteki seviye | kolonun ulaştığı seviye | Top Level |
| Üst kaçıklık | Ö | 0 | tavan seviyesinden uzaklık | Top Offset |
| Dönüş | Ö | 0° | merkezi çevresinde, doğudan saat yönünün tersine dönüş | |
| Akslarla taşınır | Ö | evet | oturduğu akslar taşınınca onlarla kalır (bir kesişim ya da bir aks boyunca aynı yer) | Moves With Grids |
| Mahali sınırlar | Ö | evet | dış çizgisi çevresindeki mahalleri sınırlar | Room Bounding |
| Genişlik, Derinlik | T | 30 ya da 40 | kesitin kenarları | (aile parametreleri; adları değişir) |
| Malzeme | T | Beton | gövdenin malzemesi, IFC'ye yazılır | |
| İşaret, Notlar | Ö | boş | serbest metin | Mark, Comments |

Yükseklik = tavan seviyesinin kotu + üst kaçıklık − (taban seviyesinin kotu + alt kaçıklık).

## Taşı, kopyala, döndür

| | Taşı | Kopyala | Döndür |
|---|---|---|---|
| Girdi | başlangıç noktası, hedef nokta ya da yazılan uzaklık | başlangıç noktası, hedef nokta ya da yazılan uzaklık | merkez, sonra bir yön (doğudan 5° adımlarla) ya da yazılan açı ve Enter (saat yönünün tersine) |
| Değiştirir | yeri | yeni elemanlar yapar; kopyalar seçili olur | yeri; kolon ve donatılarda **Dönüş** |
| Korur | tipi, öteki bütün değerleri | tipi, değerleri (işaretler boşalır; mahallere yeni numara, akslara yeni ad) | tipi, öteki bütün değerleri |
| Barındırılan elemanlar (kapı, pencere) | duvarlarıyla gider; yalnız başına taşınınca duvar boyunca kayar | duvarlarıyla kopyalanır | duvarlarıyla döner |
| Kat seviyeleri | taşınmaz | kopyalanmaz | döndürülmez |

Nokta seçerken yakalananlar: aks kesişimleri ve uçları, duvar uçları ve ortaları, sonra 5 cm adımlar; son noktadan
yatay ve düşey.

Birleşik duvarlar: **Taşı**, taşınan duvarlara birleşik duvarların birleşimlerini korur (L birleşimli uç taşınan uçla
gider, T birleşimli uç kendi doğrultusunda uzar); seçenek çubuğunda **Ayır**'ı işaretlerseniz yerlerinde kalırlar.
Seçili duvarın ortasındaki baklava onu sürükler; bir ucu seçilmemiş bir duvara birleşikken yalnız kendine dik yönde
gider, birleşik uçlar onu izler; serbest sürüklemek için Shift'i basılı tutun. Duvarın ucunu sürüklemek, ona birleşik
seçilmemiş duvarları bırakır. Ayır kapalı başlar: sayfa söylemediği için bizim seçimimiz.

> **BimApp bunun adı…** *Move Elements by Dragging*: seçili bir duvarın ucu seçili olmayan bir duvara birleşikse
> hareket kısıtlanır, "to keep the joined end from extending or shrinking" (birleşik uç uzamasın, kısalmasın diye);
> serbest sürüklemek için "press and hold Shift while dragging the element." Ortak bir ucu sürüklerken (*Drag Wall
> End*): "Unselected elements that are part of a join detach from the join" (taşınınca). *Move*'da *Disjoin*
> seçeneği vardır: "Click Disjoin to break the association between the selection and other elements before moving."
> Geri alma: "the keyboard shortcut Ctrl+Z to undo actions one at a time." Bir eleman yerleştirilirken "Press the
> Spacebar to rotate the element clockwise in 90 degree increments." Araç sürükleme kurallarını, Shift'i, uç sürüklemeyi,
> Ayır'ı ve Ctrl+Z'yi yukarıdaki gibi izler; yerleştirirken Boşluk tuşuyla 90° döndürme yapılmadı
> (bir dokunuş seçili duvarı, kapıyı ya da pencereyi çevirir).
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## IFC'de

| Araç | IFC4 (sources.md C) |
|---|---|
| kolon | IfcColumn, PredefinedType COLUMN; tipi "Aile: Tip" adlı IfcColumnType |
| kolonun malzemesi | tipte IfcMaterial (IfcRelAssociatesMaterial) |
| akslar | IfcGrid ve IfcGridAxis, AxisTag = aksın adı |
