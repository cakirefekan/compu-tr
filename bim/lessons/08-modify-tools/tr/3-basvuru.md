---
lesson: 08-modify-tools
kind: reference
lang: tr
title: "Başvuru: düzenleme araçları, seçenekleri ve kuralları"
objectives: [1.8.b, 1.8.c, 1.8.d, 1.8.e, 1.8.f, 1.8.g, 1.8.h]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: düzenleme araçları, seçenekleri ve kuralları

Aracın düzenleme grubu (p2a-spec §6, §11). "Bizim kuralımız", hiçbir BimApp sayfasının yapmadığı, bu aracın
kendi seçimidir. Son sütun BimApp 2026 yardım sayfasıdır (sources.md).

## Hangi araç hangi elemanları alır

Doğrusal elemanlar: duvarlar (konum çizgileri), mahal ayırma çizgileri, akslar, düz ayrıntı çizgileri, çizilmiş
korkuluklar (ilk ya da son parça), yalıtım.

| Araç | Alır | Reddeder | BimApp |
|---|---|---|---|
| Kırp/Uzat (köşe, tek, çok) | doğrusal elemanlar | paralel çizgiler (kesişme yok) | A101 |
| Hizala | bir başvuru, sonra bir hedef: akslar, duvar çizgileri ve yüzleri, duvar uçları, çizgiler | sabitlenmiş hedef | A102 |
| Ötele | doğrusal elemanlar; birleşik bir duvar zinciri | eksi uzaklık | A103 |
| Aynala (eksen seç, eksen çiz) | her model ya da açıklama seçimi | — | A104 |
| Böl | duvarlar, ayırma ve ayrıntı çizgileri, çizilmiş korkuluklar | bir kapı ya da pencerenin içindeki nokta | A105 |
| Aralıkla böl | aynısı | 0,16–30,48 cm dışında bir aralık | A106 |
| Dizi (doğrusal, dairesel) | her seçim | 2'den küçük sayı | A107, A108 |
| Ölçekle | duvarlar, ayırma ve ayrıntı çizgileri (bizim sınırımız) | ayrı taban katlarındaki duvarlar; sabitlenmiş elemanlar | A109, A110 |
| Sabitle / Çöz | her eleman | — | A111 |
| Hizalı yapıştır | pano | model elemanlarını görünümlere, açıklamaları katlara | A112 |

## Seçenekler

| Araç | Seçenek | Değerler | Varsayılan |
|---|---|---|---|
| Hizala | kilitle | açık, kapalı | kapalı |
| Ötele | kip | sayısal (yazılan uzaklık), grafik (iki tıklama) | sayısal |
| Ötele | kopyala | açık, kapalı | kapalı |
| Aynala | kopyala | açık, kapalı | açık (A104'ü bizim okuyuşumuz: sayfa taşımak için kaldırın der) |
| Aralıkla böl | aralık | 0,16–30,48 cm | 2 cm (bizim kuralımız) |
| Dizi | sayı | 2 ya da daha çok, ilk eleman dahil (bizim kuralımız) | 2 |
| Dizi | taşı | ikinci (bir adım), son (bütün açıklık) | ikinci |
| Ölçekle | kip | sayısal (çarpan), grafik (merkez, iki nokta) | sayısal |
| Hizalı yapıştır | hedef | seçili katlara, aynı yere, bu görünüme, seçili görünümlere, seçilen kata | — |

## Kurallar

- Kırp/uzat elemanların sonsuz çizgileri üzerinde çalışır: bir uç kesişme noktasına gider; tıklanan parça kalır
  (A101). BimApp birden çok elemanı bir kutuyla da kırpar ("Draw a selection box around the elements to trim or
  extend."): sağdan sola çizilen kutuda "the elements do not have to be contained in the box to be selected" (eleman
  kutunun içinde olmasa da seçilir); soldan sağa yalnız kutunun içindekiler alınır; "where you click to begin the
  selection, are retained" (kutuya başlanan yandaki parçalar kalır) (A146). Bu araç da **Kırp/Uzat ▸ çok** ile böyle yapar: sınırdan sonra ögelere tek tek tıklayın ya da boş bir
  yerden kutu çekin (soldan sağa: içindekiler; sağdan sola: değdikleri; kutunun başladığı taraf kalır). Yay duvarlar
  reddedilir. Kırpılan ya da uzatılan bir duvarın kapı ve pencereleri plandaki yerlerinde
  kalır (bizim kuralımız).
- Hizala: hedef, başvurunun dikmesi boyunca kayar; bir duvar ucu duvarı uzatır ya da kısaltır, bir duvar çizgisi onu
  taşır (A102).
- Aynala noktaları yansıtır; kapı ya da pencerenin eli değişir; r dönüşü 2·(eksen açısı) − r olur.
- Böl: her parça tipi ve örnek değerleri korur; kapılar ve pencereler onları tutan parçayla gider.
- Dizi kopyaları bağımsız elemanlardır, grup değil (bizim sınırımız; BimApp gruplayabilir, A107).
- Ölçekle: konumlar ve uzunluklar merkeze göre; kalınlıklar aynı kalır.
- Sabitlenmiş elemanlar taşıma, döndürme, kopyasız aynalama, kopyasız öteleme, hizalama, kırp/uzat, ölçekleme ve
  sürüklemeyi reddeder; silme önce sorar. Sabitlenmiş bir eleman katının kotu değişince yine taşınır; **Akslarla
  taşınır** işaretli bir kolon aksını yine izler (A111).
- Katlara hizalı yapıştırma: plan konumu aynı kalır; taban ve üst kısıtları aynı farktaki katlara kayar.
