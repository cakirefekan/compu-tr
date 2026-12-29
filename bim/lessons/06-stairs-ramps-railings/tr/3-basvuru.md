---
lesson: 06-stairs-ramps-railings
kind: reference
lang: tr
title: "Başvuru: merdiven, rampa ve korkuluk parametreleri ve kuralları"
objectives: [1.6.a, 1.6.b, 1.6.c]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: merdiven, rampa ve korkuluk parametreleri ve kuralları

(T) tip, (Ö) örnek, (H) hesaplanır. Uzunluklar cm. Son sütun BimApp 2026 yardımındaki adıdır (sources.md A43–A52);
doğrulanmayanlar boş.

## Düz merdiven

| Parametre | Kapsam | Varsayılan | Anlamı | BimApp |
|---|---|---|---|---|
| Taban seviyesi, Alt kaçıklık | Ö | planın seviyesi, 0 | nereden başlar | Base Level, Base Offset |
| Tavan seviyesi, Üst kaçıklık | Ö | bir üstteki seviye, 0 | nereye varır | Top Level, Top Offset |
| Yükseklik | Ö, H | | üst − alt | (Desired Stair Height, yalnız bağlantısızken) |
| Rıht sayısı | Ö | yükseklikten | kaç rıht | Desired Number of Risers |
| Rıht yüksekliği | Ö, H | | yükseklik / rıht sayısı | Actual Riser Height |
| Basamak genişliği | Ö | 28 | her basamak, kol boyunca | Actual Tread Depth |
| Genişlik | Ö | 120 | kola dik | (Actual Run Width, çizerken seçenek çubuğunda) |
| Sahanlık şu basamaktan sonra | Ö | 0 | bu basamaktan sonra sahanlık; 0 = yok | (bir sahanlık bileşeni) |
| En yüksek rıht | T | 18 | üstünde uyarı | Maximum Riser Height |
| En dar basamak | T | 28 | altında uyarı | Minimum Tread Depth |
| Malzeme | T | Beton | | |

Kurallar: varsayılan rıht sayısı = yükseklik / rıht ≤ en yüksek rıht olan en küçük tam sayı; basamaklar = rıhtlar −
1; kol = basamaklar × basamak genişliği (sahanlık varsa + genişlik). Çizilen çizgi yönü verir; koldan kısaysa uyarı.

Uyarılar: **Rıht en yüksek rıhttan yüksek**, **Basamak en dar basamaktan dar**, **Çizilen çizgi merdivenin kolundan
kısa**, **Merdivenin yüksekliği yok**.

## Düz rampa

| Parametre | Kapsam | Varsayılan | Anlamı | BimApp |
|---|---|---|---|---|
| Taban seviyesi, Alt kaçıklık | Ö | planın seviyesi, 0 | | Base Level, Base Offset |
| Tavan seviyesi, Üst kaçıklık | Ö | bir üstteki seviye, 0 | | Top Level, Top Offset |
| Genişlik | Ö | 120 | | Width |
| Eğim | Ö, H | | yükselti / uzunluk | |
| Uzunluk | Ö, H | | kolun uzunluğu (çizilen çizgi ya da sınırla çizildiyse başlangıç kenarından karşı kenara) | |
| En dik eğim (1/x) | T | 12 | eğim 1/x'i geçemez | Ramp Max Slope (1/x) |
| Sahanlıksız en çok yükselti | T | 75 | üstünde uyarı | Maximum Incline Length |
| Kalınlık | T | 15 | yürüme yüzeyinin altındaki plak | Thickness |
| Malzeme | T | Beton | | (Ramp Material) |

İletiler: **Rampa izin verilenden dik: {slope} > {max}** (hata), **Bu yükseltide sahanlık gerekir** (uyarı),
**Rampanın yüksekliği yok**. Rampa kol olarak (iki tık) ya da sınırıyla (başlangıç kenarının iki köşesi, sonra karşı kenar: düz bir dikdörtgen) çizilir. Rampa sahanlıkları bu araçta yapılmadı.

> **BimApp bunun adı…** BimApp rampalarında sahanlık olabilir: *Run* aracı "straight runs, straight runs with
> landings, and spiral ramps" yapar; tipin *Maximum Incline Length* değeri "the maximum amount of
> consecutive rise in a ramp before a landing is required." (sahanlık gerekmeden önceki en çok kesintisiz yükseliş).
> Burada bu sınır yalnız uyarır (**Bu yükseltide sahanlık gerekir**). Daha çok denetim için BimApp "sketch the run of
> the ramp using the Boundary and Riser tools" der; sayfaları bu araçların adımlarını vermez, dersler de öğretmez.
> BimApp iki kol arasındaki merdiven sahanlığı *Landing* › *Pick Two Runs* ile yapılır; bu araçta tek kolda **Sahanlık şu
> basamaktan sonra**'dır.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## Korkuluk

| Parametre | Kapsam | Varsayılan | Anlamı | BimApp |
|---|---|---|---|---|
| Seviye, Kaçıklık | Ö | planın seviyesi, 0 | çizilen korkuluğun seviyesi (barındırılan, barındıranınkini alır) | |
| Korkuluk yüksekliği | T | 100 | küpeştenin üstü, yürüme çizgisinin üstünde | Railing Height |
| Dikme aralığı | T | 12 | yol boyunca dikmeler | (Baluster Placement) |
| Küpeşte kesiti | T | 5 | küpeştenin kare kesiti | |
| Malzeme | T | Çelik | | |

| Tür | Nasıl yapılır | Yolu | Barındıran değişince |
|---|---|---|---|
| merdivende ya da rampada | **Merdivende**, bir yana tıklama | barındıranın yanı, 5 cm içeride, eğimini izleyerek | izler; barındıranla silinir |
| çizilen | **Çizgi**, bir seviyede noktalar | kendi noktaları, **Biçim**'de düzenlenir | — |

## IFC'de

| Araç | IFC4 (sources.md C) |
|---|---|
| merdiven | IfcStair (STRAIGHT_RUN_STAIR), Pset_StairCommon: NumberOfRiser, NumberOfTreads, RiserHeight, TreadLength |
| rampa | IfcRamp (STRAIGHT_RUN_RAMP), Pset_RampCommon |
| korkuluk | IfcRailing (GUARDRAIL), Pset_RailingCommon: Height, Diameter |

IFC bir merdiveni ya tek bir eleman ya da kollar ve sahanlıklardan bir bütün (IfcRelAggregates) olarak kabul eder;
denetleyici ikisini de okur.
