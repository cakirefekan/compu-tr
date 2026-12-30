---
lesson: 06-stairs-ramps-railings
kind: reference
lang: tr
title: "Başvuru: merdiven, rampa ve korkuluk parametreleri ve kuralları"
objectives: [K06.a, K06.b, K06.c]
terms: [stair, stair-run, landing, riser, tread, ramp, railing, sketch]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: merdiven, rampa ve korkuluk parametreleri ve kuralları

(T) tip, (Ö) örnek, (H) hesaplanır. Uzunluklar cm.

## Düz merdiven

| Parametre | Kapsam | Varsayılan | Anlamı |
|---|---|---|---|
| Taban seviyesi, Alt kaçıklık | Ö | planın seviyesi, 0 | nereden başlar |
| Tavan seviyesi, Üst kaçıklık | Ö | bir üstteki seviye, 0 | nereye varır |
| Yükseklik | Ö, H | | üst − alt |
| Rıht sayısı | Ö | yükseklikten | kaç rıht |
| Rıht yüksekliği | Ö, H | | yükseklik / rıht sayısı |
| Basamak genişliği | Ö | 28 | her basamak, kol boyunca |
| Genişlik | Ö | 120 | kola dik |
| Sahanlık şu basamaktan sonra | Ö | 0 | bu basamaktan sonra sahanlık; 0 = yok |
| En yüksek rıht | T | 18 | üstünde uyarı |
| En dar basamak | T | 28 | altında uyarı |
| Malzeme | T | Beton | |

Kurallar: varsayılan rıht sayısı = yükseklik / rıht ≤ en yüksek rıht olan en küçük tam sayı; basamaklar = rıhtlar −
1; kol = basamaklar × basamak genişliği (sahanlık varsa + genişlik). Çizilen çizgi yönü verir; koldan kısaysa uyarı.

Uyarılar: **Rıht en yüksek rıhttan yüksek**, **Basamak en dar basamaktan dar**, **Çizilen çizgi merdivenin kolundan
kısa**, **Merdivenin yüksekliği yok**.

## Düz rampa

| Parametre | Kapsam | Varsayılan | Anlamı |
|---|---|---|---|
| Taban seviyesi, Alt kaçıklık | Ö | planın seviyesi, 0 | |
| Tavan seviyesi, Üst kaçıklık | Ö | bir üstteki seviye, 0 | |
| Genişlik | Ö | 120 | |
| Eğim | Ö, H | | yükselti / uzunluk |
| Uzunluk | Ö, H | | kolun uzunluğu (çizilen çizgi ya da sınırla çizildiyse başlangıç kenarından karşı kenara) |
| En dik eğim (1/x) | T | 12 | eğim 1/x'i geçemez |
| Sahanlıksız en çok yükselti | T | 75 | üstünde uyarı |
| Kalınlık | T | 15 | yürüme yüzeyinin altındaki plak |
| Malzeme | T | Beton | |

İletiler: **Rampa izin verilenden dik: {slope} > {max}** (hata), **Bu yükseltide sahanlık gerekir** (uyarı),
**Rampanın yüksekliği yok**. Rampa kol olarak (iki tık) ya da sınırıyla (başlangıç kenarının iki köşesi, sonra karşı kenar: düz bir dikdörtgen) çizilir. Rampa sahanlıkları bu araçta yapılmadı.

## Korkuluk

| Parametre | Kapsam | Varsayılan | Anlamı |
|---|---|---|---|
| Seviye, Kaçıklık | Ö | planın seviyesi, 0 | çizilen korkuluğun seviyesi (barındırılan, barındıranınkini alır) |
| Korkuluk yüksekliği | T | 100 | küpeştenin üstü, yürüme çizgisinin üstünde |
| Dikme aralığı | T | 12 | yol boyunca dikmeler |
| Küpeşte kesiti | T | 5 | küpeştenin kare kesiti |
| Malzeme | T | Çelik | |

| Tür | Nasıl yapılır | Yolu | Barındıran değişince |
|---|---|---|---|
| merdivende ya da rampada | **Merdivende**, bir yana tıklama | barındıranın yanı, 5 cm içeride, eğimini izleyerek | izler; barındıranla silinir |
| çizilen | **Çizgi**, bir seviyede noktalar | kendi noktaları, **Biçim**'de düzenlenir | — |

## IFC'de

| Araç | IFC4 |
|---|---|
| merdiven | IfcStair (STRAIGHT_RUN_STAIR), Pset_StairCommon: NumberOfRiser, NumberOfTreads, RiserHeight, TreadLength |
| rampa | IfcRamp (STRAIGHT_RUN_RAMP), Pset_RampCommon |
| korkuluk | IfcRailing (GUARDRAIL), Pset_RailingCommon: Height, Diameter |

IFC bir merdiveni ya tek bir eleman ya da kollar ve sahanlıklardan bir bütün (IfcRelAggregates) olarak kabul eder;
denetleyici ikisini de okur.
