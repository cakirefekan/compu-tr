---
title: Algoritmalar bir bakışta
summary: Bu eğitimdeki algoritmaların karar kuralı, tuttuğu bilgi ve kaynağı; terimler.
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
| **Hawkeye** | Önce düşman (RRIP 7) satırı, yoksa en yaşlı dostu | Geçmiş OPT kararları (OPTgen), komut başına 3 bitlik sayaç, satır başına RRIP | Dosta 0, düşmana 7 yaşı verir | Jain ve Lin 2016, §3, Tablo 1 |
| **Blind Oracle** | Tahmini en uzak olanı | Her sayfa için bir sonraki geliş tahmini | Tahmini günceller | Lykouris ve Vassilvitskii 2018, §3.1 |
| **Predictive Marker** | İşaretsizlerden tahmini en uzak olanı; zincir H_k'yi geçince rastgele bir işaretsizi | Evre, işaretler, zincirler, tahminler | Sayfayı işaretler | Lykouris ve Vassilvitskii 2018, Algoritma 1 |
| **SIEVE** | İbrenin önüne gelen ilk biti 0 sayfayı; ibre kuyruk ucundan başa yürür, çıkarmadan sonra yerinde kalır | Tek FIFO kuyruğu, sayfa başına ziyaret biti, ibre | Biti 1 yapar; sayfa yerinden oynamaz | Zhang vd. 2024, Algoritma 1 |
| **Linux iki liste** | Etkin olmayan listenin sonundakini | Etkin ve etkin olmayan liste, gölge girdiler, sayaç | Etkin olmayanda ikinci erişimde etkin listeye taşır | `mm/workingset.c` başlık yorumu |

## sayfa.py'deki işlevler

Hepsi `(refs, frames)` alır ve sayfa hatası sayısını döndürür: `fifo`, `lru`, `lfu`, `opt`, `clock`, `arc`, `sieve`, `linux2q`. `hawkeye(refs, pcs, c)` her başvurunun komutunu da alır. `marker(refs, k, predictions, mode)` `random`, `blind` ve `predictive` kiplerinde çalışır; `next_arrivals(refs)` doğru tahminleri verir. `lecar(refs, n, lam=0.45, seed=1, trace=None)` ayrıca öğrenme hızını, rastgelelik tohumunu ve her adımdaki `w_lru`'nun yazılacağı bir listeyi alır.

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
| **OPTgen** | Hawkeye'da, geçmiş başvurular için OPT'nin isabet ya da ıska kararını yeniden kuran parça. |
| **Rekabet oranı** | En kötü dizide algoritmanın hata sayısının OPT'ninkine oranı. |
| **Tutarlılık** | Öğrenme destekli bir algoritmanın tahminler kusursuzkenki oranı. |
| **Sağlamlık** | Tahminler ne kadar kötü olursa olsun algoritmanın aşmadığı oran. Lykouris ve Vassilvitskii bu kavramlar için başka adlar kullanır. |
| **Gölge girdi** | Linux'ta çıkan sayfanın yerine yazılan sayaç değeri. |
| **Geri dönüş mesafesi** | Sayfanın çıkışı ile geri gelişi arasındaki çıkarma ve etkinleştirme sayısı (R − E). |
| **KV önbelleği** | Bir dil modelinin önceki tokenlar için sakladığı anahtar-değer çiftleri. |
