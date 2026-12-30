---
lesson: 08-modify-tools
kind: reference
lang: tr
title: "Başvuru: düzenleme araçları, seçenekleri ve kuralları"
objectives: [K08.b, K08.c, K08.d, K08.e, K08.f, K08.g, K08.h]
terms: [trim-extend, align, offset-tool, mirror, split, array, scale-tool, pin, paste-in-place]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: düzenleme araçları, seçenekleri ve kuralları

Aracın düzenleme grubu (p2a-spec §6, §11). Her satır aracın kuralıdır.

## Hangi araç hangi elemanları alır

Doğrusal elemanlar: duvarlar (konum çizgileri), mahal sınırları, akslar, düz ayrıntı çizgileri, çizilmiş
korkuluklar (ilk ya da son parça), yalıtım.

| Araç | Alır | Reddeder |
|---|---|---|
| Kırp/Uzat (köşe, tek, çok) | doğrusal elemanlar | paralel çizgiler (kesişme yok) |
| Hizala | bir başvuru, sonra bir hedef: akslar, duvar çizgileri ve yüzleri, duvar uçları, çizgiler | sabitlenmiş hedef |
| Ötele | doğrusal elemanlar; birleşik bir duvar zinciri | eksi uzaklık |
| Aynala (eksen seç, eksen çiz) | her model ya da açıklama seçimi | — |
| Böl | duvarlar, ayırma ve ayrıntı çizgileri, çizilmiş korkuluklar | bir kapı ya da pencerenin içindeki nokta |
| Aralıkla böl | aynısı | 0,16–30,48 cm dışında bir aralık |
| Dizi (doğrusal, dairesel) | her seçim | 2'den küçük sayı |
| Ölçekle | duvarlar, ayırma ve ayrıntı çizgileri (bizim sınırımız) | ayrı taban katlarındaki duvarlar; sabitlenmiş elemanlar |
| Sabitle / Çöz | her eleman | — |
| Hizalı yapıştır | pano | model elemanlarını görünümlere, açıklamaları katlara |

## Seçenekler

| Araç | Seçenek | Değerler | Varsayılan |
|---|---|---|---|
| Hizala | kilitle | açık, kapalı | kapalı |
| Ötele | kip | sayısal (yazılan uzaklık), grafik (iki tıklama) | sayısal |
| Ötele | kopyala | açık, kapalı | kapalı |
| Aynala | kopyala | açık, kapalı | açık (kopyalamak yerine taşımak için kaldırın) |
| Aralıkla böl | aralık | 0,16–30,48 cm | 2 cm |
| Dizi | sayı | 2 ya da daha çok, ilk eleman dahil | 2 |
| Dizi | taşı | ikinci (bir adım), son (bütün açıklık) | ikinci |
| Ölçekle | kip | sayısal (çarpan), grafik (merkez, iki nokta) | sayısal |
| Hizalı yapıştır | hedef | seçili katlara, aynı yere, bu görünüme, seçili görünümlere, seçilen kata |

## Kurallar

- Kırp/uzat elemanların sonsuz çizgileri üzerinde çalışır: bir uç kesişme noktasına gider; tıklanan parça kalır.
  **Kırp/Uzat ▸ çok** ile birden çok eleman birden alınabilir: sınırdan sonra ögelere tek tek tıklayın ya da boş bir
  yerden kutu çekin (soldan sağa: içindekiler; sağdan sola: değdikleri; kutunun başladığı taraf kalır). Yay duvarlar
  reddedilir. Kırpılan ya da uzatılan bir duvarın kapı ve pencereleri plandaki yerlerinde
  kalır.
- Hizala: hedef, başvurunun dikmesi boyunca kayar; bir duvar ucu duvarı uzatır ya da kısaltır, bir duvar çizgisi onu
  taşır.
- Aynala noktaları yansıtır; kapı ya da pencerenin eli değişir; r dönüşü 2·(eksen açısı) − r olur.
- Böl: her parça tipi ve örnek değerleri korur; kapılar ve pencereler onları tutan parçayla gider.
- Dizi kopyaları bağımsız elemanlardır, grup değil.
- Ölçekle: konumlar ve uzunluklar merkeze göre; kalınlıklar aynı kalır.
- Sabitlenmiş elemanlar taşıma, döndürme, kopyasız aynalama, kopyasız öteleme, hizalama, kırp/uzat, ölçekleme ve
  sürüklemeyi reddeder; silme önce sorar. Sabitlenmiş bir eleman katının kotu değişince yine taşınır; **Akslarla
  taşınır** işaretli bir kolon aksını yine izler.
- Katlara hizalı yapıştırma: plan konumu aynı kalır; taban ve üst kısıtları aynı farktaki katlara kayar.
