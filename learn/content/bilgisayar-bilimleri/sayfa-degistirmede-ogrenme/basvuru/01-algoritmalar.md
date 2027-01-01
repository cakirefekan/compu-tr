---
title: Algoritmalar bir bakışta
summary: Bu eğitimdeki algoritmaların karar kuralı, tuttuğu bilgi, kaynakları ve temel terimler.
---
Klasik algoritmalar (FIFO, OPT, LRU, LFU, Saat, ARC, LeCaR) ve temel terimler için: [Sayfa değiştirme algoritmaları, Algoritmalar bir bakışta](/bilgisayar-bilimleri/sayfa-degistirme/basvuru/algoritmalar).

## Algoritmalar

| Algoritma | Çıkardığı sayfa | Tuttuğu bilgi | İsabette yaptığı | Kaynak |
|---|---|---|---|---|
| **Hawkeye** | Önce düşman (RRIP 7) satırı, yoksa en yaşlı dostu | Geçmiş OPT kararları (OPTgen), komut başına 3 bitlik sayaç, satır başına RRIP | Dosta 0, düşmana 7 yaşı verir | Jain ve Lin 2016, §3, Tablo 1 |
| **Blind Oracle** | Tahmini en uzak olanı | Her sayfa için bir sonraki geliş tahmini | Tahmini günceller | Lykouris ve Vassilvitskii 2018, §3.1 |
| **Predictive Marker** | İşaretsizlerden tahmini en uzak olanı; zincir H_k'yi geçince rastgele bir işaretsizi | Evre, işaretler, zincirler, tahminler | Sayfayı işaretler | Lykouris ve Vassilvitskii 2018, Algoritma 1 |
| **SIEVE** | İbrenin önüne gelen ilk biti 0 sayfayı; ibre en eskiden (soldan) en yeniye (sağa) yürür, çıkarmadan sonra yerinde kalır | Tek FIFO kuyruğu, sayfa başına ziyaret biti, ibre | Biti 1 yapar; sayfa yerinden oynamaz | Zhang vd. 2024, Algoritma 1 |
| **Linux iki liste** | Etkin olmayan listenin sonundakini | Etkin ve etkin olmayan liste, gölge girdiler, sayaç | Etkin olmayanda ikinci erişimde etkin listeye taşır | `mm/workingset.c` başlık yorumu |

## sayfa.py'deki işlevler

`sieve(refs, c)` ve `linux2q(refs, c)` öteki kurallar gibi sayfa hatası sayısını döndürür. `hawkeye(refs, pcs, c)` her başvurunun komutunu da alır. `marker(refs, k, predictions, mode)` `random`, `blind` ve `predictive` kiplerinde çalışır; `next_arrivals(refs)` doğru tahminleri verir.

## Terimler

| Terim | Anlamı |
|---|---|
| **OPTgen** | Hawkeye'da, geçmiş başvurular için OPT'nin "isabet mi ıska mı?" kararını geriye dönük hesaplayan bileşen. |
| **Rekabet oranı** | En kötü başvuru dizisinde algoritmanın hata sayısının OPT'ninkine oranı. |
| **Tutarlılık** | Öğrenme destekli bir algoritmanın tahminler kusursuzken verdiği rekabet oranı. |
| **Sağlamlık** | Tahminler ne kadar kötü olursa olsun algoritmanın aşmadığı en kötü rekabet oranı (Lykouris ve Vassilvitskii bu kavramları farklı adlandırır). |
| **Gölge girdi** | Linux'ta çıkan sayfanın yerine yazılan sayaç değeri. |
| **Geri dönüş mesafesi** | Sayfanın çıkışı ile geri gelişi arasındaki çıkarma ve etkinleştirme sayısı (R − E). |
| **KV önbelleği** | Bir dil modelinin önceki tokenlar için sakladığı anahtar-değer çiftleri. |
