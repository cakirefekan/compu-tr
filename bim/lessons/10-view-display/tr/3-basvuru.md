---
lesson: 10-view-display
kind: reference
lang: tr
title: "Başvuru: görünüm özellikleri, geçersiz kılmalar, şablonlar, altlık, görünüm aralığı"
objectives: [K11.a, K11.b, K11.c]
terms: [view-scale, detail-level, visual-style, visibility, temporary-hide, halftone, view-template, underlay, view-range, cut-plane]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: görünüm özellikleri, geçersiz kılmalar, şablonlar, altlık, görünüm aralığı

Aracın görünüm gösterimi (p2a-spec §2.1, §2.2, §3.3, §3.4). Her satır aracın kuralıdır.

## Görünüm özellikleri

| Özellik | Değerler | Varsayılan |
|---|---|---|
| **Ölçek** | 1:1'den 1:5000'e | 1:100 (ayrıntı çerçeveleri 1:20) |
| **Ayrıntı düzeyi** | kaba, orta, ince | ölçekten: 1:200 ve daha küçüğü kaba, 1:50–1:199 orta, daha büyüğü ince |
| **Çizim biçimi** | tel kafes, gizli çizgi, gölgeli, düz renk | gizli çizgi |
| Model gösterimi | olağan, yarım ton, yok | olağan |
| **Altlık** | taban kat (ya da yok), üst kat, yön aşağı bak / yukarı bak | yok |
| **Görünüm aralığı** | Üst, Kesme düzlemi, Alt, Görüş derinliği: her biri bir kat ve bir kaçıklık | üst = sonraki kat + 0, kesme 120 cm, alt 0, derinlik = alt |
| **Şablon** | bir şablon ya da yok | yok |

Ayrıntı düzeyi ve katmanlı elemanlar: kaba düzeyde duvarlar, döşemeler ve çatılar yalnız dış çizgilerini kaba
dolguyla çizer; orta ve ince düzeyde katmanlarını çizer, ikisinde aynı.

Altlık: taban katın planı (yukarı bakarken tavan planı), soluk ve notları olmadan, görünümün kendi katında çizerken
başvuru için çizilir.

## Geçersiz kılmalar (Görünürlük ve çizgiler…, Bu görünümde)

| Geçersiz kılma | Kime | Şablonda saklanır mı? |
|---|---|---|
| Görünür | bir kategoriye, bir elemana | kategoriler: Dahil işaretliyse evet; elemanlar: asla |
| Soluk (yarım ton) | bir kategoriye, bir elemana | yukarıdaki gibi |
| İzdüşüm çizgisi: renk, kalınlık 1–8, desen | bir kategoriye, bir elemana | yukarıdaki gibi |
| Kesit çizgisi | bir kategoriye, bir elemana | yukarıdaki gibi |
| Dolgu rengi, saydamlık 0–100 | bir kategoriye, bir elemana | yukarıdaki gibi |
| Ayrıntı düzeyi | bir model kategorisine | yukarıdaki gibi |

Hangisi kazanır: eleman geçersiz kılması > kategori geçersiz
kılması > varsayılanlar.

## Geçici durumlar (kaydedilmez, dışa aktarılmaz)

| Komut | Yaptığı |
|---|---|
| **Geçici gizle/ayır** › kategori ya da eleman gizle / ayır | görünümü onlarsız ya da yalnız onlarla, çerçeveli çizer |
| … › **Geçici durumu sıfırla** | bitirir |
| … › Kalıcı yap | gizleme geçersiz kılmalarına çevirir |
| **Gizlileri göster** | gizlenenler renkli, geri kalanı soluk |
| **Geçici özellikler** | şablonun denetlediği özellikler oturum için düzenlenebilir |

## Şablonlar

| Eylem | Etkisi |
|---|---|
| **Bu görünümden şablon yap** (ağaç menüsü; görünümün özelliklerinde **Bundan şablon yap**) | görünümün değerleriyle, her Dahil işaretli bir şablon |
| **Görünüm şablonu** › **Bir kez uygula** | dahil değerler bir kez kopyalanır; bağ yok |
| **Görünüm şablonu** › **Ata** | bağlı: dahil özellikler görünümde gri ve şablonu izler |
| Dahil (özellik başına) | kaldırılınca şablon onu belirlemez; görünüm kendininkini tutar |

Bir şablonun özellikleri (bizim): ölçek, ayrıntı düzeyi, model gösterimi, biçem, görünüm aralığı, altlık yönü, uzak
kırpma, kategori geçersiz kılmaları. Eleman geçersiz kılmaları asla şablonda olmaz.

## Görünüm aralığı kuralları

- Planda: üst ≥ kesme ≥ alt ≥ görünüm derinliği. Tavan planında aralık yukarı bakar: görünüm derinliği ≥ üst ≥
  kesme ≥ alt (sıra p2a-spec §3.2'den).
- Kesik: kesme düzleminin içinden geçtiği eleman, kesit çizgileriyle çizilir; izdüşüm: alt ile kesme arası; öte: görünüm
  derinliği ile alt arası.
- 200 cm'den alçak duvarlar kesme düzlemi içlerinden geçse de kesilmez.
- Altın altında ama ona 122 cm'den yakın döşemeler, merdivenler ve rampalar izdüşüm olarak çizilir (düzeltilmiş aralık).
