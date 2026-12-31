---
title: Algoritmalar bir bakışta
summary: Bu eğitimdeki yedi algoritmanın karar kuralı, tuttuğu bilgi ve kaynağı; terimler.
---
## Algoritmalar

| Algoritma | Çıkardığı sayfa | Tuttuğu bilgi | İsabette yaptığı | Kaynak |
|---|---|---|---|---|
| **FIFO** | En önce gireni | Giriş sırası | Hiçbir şey | Corbató (k = 0) |
| **OPT** (MIN) | Gelecekte en geç kullanılacağı | Gelecekteki başvurular (gerçek sistemde yok) | Hiçbir şey | Belady'nin MIN'i; ölçü olarak kullanılır |
| **LRU** | En uzun süredir kullanılmayanı | Kullanım sırası | Sayfayı en yeni yapar | |
| **LFU** | En az kullanılanı (eşitlikte en eski kullanılanı) | Kullanım sayısı | Sayacı artırır | |
| **Saat** | İbrenin önüne gelen ilk biti 0 sayfayı | Sayfa başına bir kullanım biti, ibre | Biti 1 yapar | Corbató, Multics (k = 1) |
| **ARC** | T1'in ya da T2'nin en eskisini; hangisi olduğuna p karar verir | T1, T2 (önbellek), B1, B2 (çıkarılanların adları), p | Sayfayı T2'nin en yeni ucuna taşır | Megiddo ve Modha 2003, Şekil 4 |
| **LeCaR** | Ağırlıklarına göre rastgele seçilen LRU'nun ya da LFU'nun kurbanını | İki ağırlık, iki geçmiş | Sayfayı en yeni yapar, sayacını artırır | Vietri vd. 2018, Algoritma 1–2 |

## sayfa.py'deki işlevler

Hepsi `(refs, frames)` alır ve sayfa hatası sayısını döndürür: `fifo`, `lru`, `lfu`, `opt`, `clock`, `arc`. `lecar(refs, n, lam=0.45, seed=1, trace=None)` ayrıca öğrenme hızını, rastgelelik tohumunu ve her adımdaki `w_lru`'nun yazılacağı bir listeyi alır.

## Terimler

| Terim | Anlamı |
|---|---|
| **Çerçeve** | Belleğin bir sayfa tutan parçası. |
| **Sayfa hatası** (ıska) | Başvurulan sayfanın hiçbir çerçevede olmaması. |
| **İsabet** | Başvurulan sayfanın bir çerçevede olması. |
| **Başvuru dizisi** | Bir programın sırayla başvurduğu sayfaların listesi. |
| **Belady anomalisi** | FIFO'da çerçeve sayısı artınca sayfa hatasının da artabilmesi. |
| **Tarama** | Çok sayıda sayfanın bir kez okunup bir daha kullanılmaması. |
| **Hayalet liste** | Önbellekten çıkarılmış sayfaların yalnız adlarını tutan liste (ARC'ta B1 ve B2, LeCaR'da geçmiş). |
| **Pişmanlık** | LeCaR'da, bir kuralın çıkardığı sayfanın geri istenmesi. |
