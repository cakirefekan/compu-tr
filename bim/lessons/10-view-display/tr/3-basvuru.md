---
lesson: 10-view-display
kind: reference
lang: tr
title: "Başvuru: görünüm özellikleri, geçersiz kılmalar, şablonlar, altlık, görünüm aralığı"
objectives: [2.3.a, 2.3.b, 2.3.c]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: görünüm özellikleri, geçersiz kılmalar, şablonlar, altlık, görünüm aralığı

Aracın görünüm gösterimi (p2a-spec §2.1, §2.2, §3.3, §3.4). "Bizim kuralımız": hiçbir BimApp sayfasının
yapmadığı, bu aracın seçimi. Son sütun BimApp 2026 yardım satırıdır (sources.md).

## Görünüm özellikleri

| Özellik | Değerler | Varsayılan | BimApp |
|---|---|---|---|
| **Ölçek** | 1:1'den 1:5000'e | 1:100 (ayrıntı çerçeveleri 1:20) | View Scale, A132, A133 |
| **Ayrıntı düzeyi** | kaba, orta, ince | ölçekten: 1:200 ve daha küçüğü kaba, 1:50–1:199 orta, daha büyüğü ince (bizim kuralımız) | Detail Level, A134 |
| **Biçem** | tel kafes, gizli çizgi, gölgeli, tutarlı renkler | gizli çizgi | Visual Style, A135 (BimApp Textures ve Realistic de var) |
| Model gösterimi | olağan, yarım ton, yok | olağan | Display Model, A132 |
| **Altlık** | taban kat (ya da yok), üst kat, yön aşağı bak / yukarı bak | yok | Underlay, A145 |
| **Görünüm aralığı** | Üst, Kesme düzlemi, Alt, Görüş derinliği: her biri bir kat ve bir kaçıklık | üst = sonraki kat + 0, kesme 120 cm, alt 0, derinlik = alt (kaçıklıklar bizim; derinlik = alt A114'teki gibi) | View Range, A114 |
| **Şablon** | bir şablon ya da yok | yok | View Template, A132, A142 |

Ayrıntı düzeyi ve katmanlı elemanlar: kaba düzeyde duvarlar, döşemeler ve çatılar yalnız dış çizgilerini kaba
dolguyla çizer; orta ve ince düzeyde katmanlarını çizer, ikisinde aynı. BimApp de öyle: Medium ya da Fine düzeyde "the layers of the compound element are represented." ve "At Coarse detail level, only the
boundaries of the compound element display." (A160).

Altlık ve seçim: BimApp bunun için bir seçenek vardır: *Select Underlay Elements* açıkken "able to select elements contained in an underlay." (altlıktaki elemanlar seçilebilir) (A161); bu araçta böyle bir seçenek yok.

## Geçersiz kılmalar (Görünürlük ve grafik…, Bu görünümde)

| Geçersiz kılma | Kime | Şablonda saklanır mı? |
|---|---|---|
| Görünür | bir kategoriye, bir elemana | kategoriler: Dahil işaretliyse evet; elemanlar: asla (A137) |
| Soluk (yarım ton) | bir kategoriye, bir elemana | yukarıdaki gibi |
| İzdüşüm çizgisi: renk, kalınlık 1–8, desen | bir kategoriye, bir elemana | yukarıdaki gibi |
| Kesit çizgisi | bir kategoriye, bir elemana | yukarıdaki gibi |
| Dolgu rengi, saydamlık 0–100 | bir kategoriye, bir elemana | yukarıdaki gibi |
| Ayrıntı düzeyi | bir model kategorisine | yukarıdaki gibi |

Hangisi kazanır (BimApp on adımlık listesinin bizim alt kümemiz): eleman geçersiz kılması > kategori geçersiz
kılması > varsayılanlar.

## Geçici durumlar (kaydedilmez, dışa aktarılmaz)

| Komut | Yaptığı |
|---|---|
| **Geçici gizle/ayır** › kategori ya da eleman gizle / ayır | görünümü onlarsız ya da yalnız onlarla, çerçeveli çizer |
| … › **Geçici durumu sıfırla** | bitirir |
| … › Kalıcı yap | gizleme geçersiz kılmalarına çevirir (BimApp: Apply Hide/Isolate to View, A139) |
| **Gizlileri göster** | gizlenenler renkli, geri kalanı soluk (A140) |
| **Geçici özellikler** | şablonun denetlediği özellikler oturum için düzenlenebilir (A141) |

## Şablonlar

| Eylem | Etkisi | BimApp |
|---|---|---|
| **Bu görünümden şablon yap** (ağaç menüsü; görünümün özelliklerinde **Bundan şablon yap**) | görünümün değerleriyle, her Dahil işaretli bir şablon (bizim kuralımız) | Create Template from Current View, A144 |
| **Görünüm şablonu** › **Bir kez uygula** | dahil değerler bir kez kopyalanır; bağ yok | apply, A142 |
| **Görünüm şablonu** › **Ata** | bağlı: dahil özellikler görünümde gri ve şablonu izler | assign, A143 |
| Dahil (özellik başına) | kaldırılınca şablon onu belirlemez; görünüm kendininkini tutar | A144, A162 ("These view properties will not be overridden when you apply the view template.") |

Bir şablonun özellikleri (bizim): ölçek, ayrıntı düzeyi, model gösterimi, biçem, görünüm aralığı, altlık yönü, uzak
kırpma, kategori geçersiz kılmaları. Eleman geçersiz kılmaları asla şablonda olmaz (A137).

## Görünüm aralığı kuralları (A114, alıntılandığı gibi kuruldu)

- Planda: üst ≥ kesme ≥ alt ≥ görünüm derinliği. Tavan planında aralık yukarı bakar (A114): görünüm derinliği ≥ üst ≥
  kesme ≥ alt (sıra p2a-spec §3.2'den).
- Kesik: kesme düzleminin içinden geçtiği eleman, kesit çizgileriyle çizilir; izdüşüm: alt ile kesme arası; öte: görünüm
  derinliği ile alt arası.
- 200 cm'den alçak duvarlar kesme düzlemi içlerinden geçse de kesilmez.
- Altın altında ama ona 122 cm'den yakın döşemeler, merdivenler ve rampalar izdüşüm olarak çizilir (düzeltilmiş aralık).
