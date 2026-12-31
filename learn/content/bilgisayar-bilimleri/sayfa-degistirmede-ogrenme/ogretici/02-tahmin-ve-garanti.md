---
title: Tahmin ve garanti, Predictive Marker
summary: Tahmine körü körüne uyan önbellek tek bir yanlış tahminle çöker; Predictive Marker tahmini kullanır ama en kötü durumu sınırlar.
time: 30 dk
---
Bir öğrenilmiş model bir sayfanın ne zaman geri geleceğini tahmin edebiliyorsa, önbellek OPT gibi davranıp tahmini en uzak olanı çıkarabilir. Peki tahmin yanlışsa? Lykouris ve Vassilvitskii bu soruyu kuramsal olarak ele alır: tahmin iyiyken ondan yararlanan, kötüyken de bilinen en iyi garantiyi koruyan bir algoritma.[1]

## Kör tahmin neden çöker

Makaledeki örnek, iki çerçeveli bir önbellek: önbellekte a ve b var, c geliyor, sonra b ve c sırayla gelip gidiyor. Tahminler tek bir yer dışında doğru: a için "hemen geri gelecek" deniyor, oysa a hiç gelmeyecek.

Tahmini en uzak olanı çıkaran kural (makalenin deneylerinde **Blind Oracle**) a'yı hiç çıkarmaz; b ile c birbirini sonsuza kadar çıkarır. OPT ilk iki zorunlu hatadan sonra yalnız bir kez hata yapar; kör kural ise b ile c'nin her gelişinde. Makalenin deyişiyle ortalama hata küçük olduğu halde oran sınırsızdır.

Buradaki **oran**, rekabet oranıdır: en kötü dizide algoritmanın hata sayısının OPT'ninkine oranı (rastgele seçim yapan algoritmalarda beklenen hata sayısı). Oran 2 ise algoritma hiçbir dizide OPT'nin iki katından çok hata yapmaz.

## Marker ve Predictive Marker

Klasik **Marker** evrelerle çalışır:

- Evrenin başında bütün sayfalar işaretsizdir.
- İstenen sayfa işaretlenir.
- Iskada işaretsiz sayfalardan rastgele biri çıkar.
- Bütün sayfalar işaretliyken yeni bir ıska olursa yeni evre başlar ve işaretler silinir.

**Predictive Marker** rastgele seçimin yerine tahmini koyar, ama bir sınırla:

- Önceki evrede olmayan bir sayfa (**temiz** sayfa) gelince yeni bir zincir başlar; işaretsizlerden tahmini en uzak olan çıkar.
- Bu evrede çıkarılıp geri gelen bir sayfa (**bayat** sayfa) zincirini bir uzatır. Zincirin boyu H_k'yi geçmediyse yine tahmine göre, geçtiyse rastgele bir işaretsiz sayfa çıkar.
- H_k = 1 + 1/2 + … + 1/k; k çerçeve sayısı.

Tahminler bir zincirde art arda yanılınca algoritma rastgeleliğe döner. Böylece kötü tahminin zararı sınırlanır.

## Evre ve zinciri elle takip

`k = 3` çerçevede `H_3 = 1 + 1/2 + 1/3 ≈ 1,83`. Önce `0, 1, 2` yüklenir; tahminler `0 → 0` (tuzak: bir daha gelmeyecek ama hemen gelecek deniyor), `1 → 500`, `2 → 400`. Ardından `3, 1, 2` gelir:

:::stepper marker
refs: 0, 1, 2, 3, 1, 2
preds: 0, 500, 400, 0, 500, 400
frames: 3
:::

| Adım | Sayfa | Tür | İşaretsizler (`unmarked`) | Zincir ve seçim | Önbellek (sonrası) |
|---|---|---|---|---|---|
| 1–3 | 0, 1, 2 | soğuk | – | hepsi işaretlenir | `0, 1, 2` |
| 4 | 3 | temiz (yeni evre) | `0, 1, 2` | boy `1 ≤ 1,83` → tahmin en uzak `1`'i çıkarır | `0, 2, 3` |
| 5 | 1 | bayat (`3` zinciri) | `0, 2` | boy `2 > 1,83` → rastgele seçim `0`'ı çıkarır | `1, 2, 3` |
| 6 | 2 | isabet | – | `2` önbellekte kaldı; işaretlenir | `1, 2, 3` |

`H_3` sınırı olmasaydı 5. adımda yine kötü tahmine uyulacak, tuzak `0` tutulup `2` çıkarılacak ve 6. adımda bir hata daha çıkacaktı.

## Zincir takibini ve seçimi yazın

`marker()`'da evre sıfırlama ve işaretler hazır. `else:` (predictive) bloğunda hem zincir takibini hem kurban seçimini siz yazın (şimdilik Blind Oracle gibi bütün önbellekten seçiyor):

1. **Temiz sayfa (`z not in stale`):** `z`'nin kendisiyle yeni bir zincir kimliği (`c_id`) başlatın ve `chain_len` sözlüğünde boyunu `1` yapın.
2. **Bayat sayfa (`z in stale`):** `chain_of` sözlüğünden bu sayfanın ait olduğu zinciri bulun (yoksa kendisini alın) ve `chain_len` içindeki boyunu `1` artırın (yoksa `0`'dan başlayarak).
3. **Seçim:** `chain_len[c_id] <= Hk` ise `unmarked` içinden tahmini (`pred[q]`) en büyük olanı (`max` + `key`), değilse `rng.choice(unmarked)` seçin.
4. Çıkarılan `e` sayfasını `chain_of` sözlüğünde bu zincirin yeni temsilcisi olarak kaydedin.

`ornekler.py` üç durumu birden sınar: tek yanlış tahminli klasik örnek (`k = 2`), kusursuz tahminli çalışma (`k = 5`, tutarlılık) ve düşmanca kötü tahminli çalışma (`k = 5`, `H_k` sınırıyla rastgeleliğe dönüş).

:::terminal data-title="Predictive Marker" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
marker() işlevinde Predictive Marker'ın zincir takibini ve kurban seçimini yazın: temiz sayfada yeni zincir başlatın, bayat sayfada zinciri uzatın; boy H_k'yi geçmediyse tahmine göre, geçtiyse rastgele işaretsiz bir sayfa çıkarın.
```python sayfa.py
from collections import OrderedDict, deque
import math, random


def opt(refs, frames):
    cache, faults = (set(), 0)
    for i, p in enumerate(refs):
        if p in cache:
            continue
        faults += 1
        if len(cache) == frames:

            def next_use(q):
                for j in range(i + 1, len(refs)):
                    if refs[j] == q:
                        return j
                return math.inf
            cache.discard(max(sorted(cache), key=next_use))
        cache.add(p)
    return faults


def marker(refs, k, predictions=None, mode='random', seed=1):
    rng = random.Random(seed)
    Hk = sum((1 / j for j in range(1, k + 1)))
    cache, marked, stale = (set(), set(), set())
    pred, chain_len, chain_of = ({}, {}, {})
    faults = 0
    for i, z in enumerate(refs):
        if predictions is not None:
            pred[z] = predictions[i]
        if z in cache:
            marked.add(z)
            continue
        faults += 1
        if len(cache) < k:
            cache.add(z)
            marked.add(z)
            continue
        if mode == 'blind':
            e = max(sorted(cache), key=lambda q: pred[q])
        else:
            if len(marked) == k:
                marked, stale, chain_len, chain_of = (set(), set(cache), {}, {})
            unmarked = sorted(cache - marked)
            if mode == 'random':
                e = rng.choice(unmarked)
            else:
                # TODO: temiz sayfada yeni zincir başlat, bayat sayfada zinciri uzat;
                # zincir boyu <= Hk ise unmarked'dan tahmini en uzak olanı, değilse rastgele birini çıkar;
                # chain_of[e] = c_id ile zincirin temsilcisini güncelle. Şimdilik Blind Oracle gibi davranıyor:
                e = max(sorted(cache), key=lambda q: pred[q])
        cache.discard(e)
        cache.add(z)
        marked.add(z)
    return faults


def next_arrivals(refs):
    n, nxt, out = (len(refs), {}, [0] * len(refs))
    for i in range(n - 1, -1, -1):
        out[i] = nxt.get(refs[i], n)
        nxt[refs[i]] = i
    return out
```
```python ornekler.py
from sayfa import opt, marker, next_arrivals

# 1. k = 2; tek bir yanlış tahmin: "a hemen geri gelecek"
refs1 = ["a", "b", "c"] + ["b", "c"] * 200
pred1 = next_arrivals(refs1)
pred1[0] = 1
print(f"Tek yanlış (k=2): OPT {opt(refs1, 2)}, Blind Oracle {marker(refs1, 2, pred1, 'blind')}, Predictive Marker {marker(refs1, 2, pred1, 'predictive')}")

# 2-3. k = 5; 40 evre: her evrede bir temiz sayfa ve 1..4
refs2, bad = [100, 1, 2, 3, 4], [0, 5000, 4000, 3000, 2000]
for r in range(1, 41):
    refs2.append(100 + r); bad.append(0)
    for p, pr in [(1, 5000), (2, 4000), (3, 3000), (4, 2000)]:
        refs2.append(p); bad.append(pr)
good = next_arrivals(refs2)
print(f"Doğru tahmin (k=5): OPT {opt(refs2, 5)}, Marker {marker(refs2, 5, mode='random')}, Predictive Marker {marker(refs2, 5, good, 'predictive')}")
print(f"Kötü tahmin (k=5): OPT {opt(refs2, 5)}, Blind Oracle {marker(refs2, 5, bad, 'blind')}, Predictive Marker {marker(refs2, 5, bad, 'predictive')}")
```
```expect
Tek yanlış (k=2): OPT 3, Blind Oracle 403, Predictive Marker 4
Doğru tahmin (k=5): OPT 45, Marker 93, Predictive Marker 45
Kötü tahmin (k=5): OPT 45, Blind Oracle 202, Predictive Marker 156
```
:::
:::hint İpucu 1
Temiz sayfada (`z not in stale`) yeni bir zincir başlar; bayat sayfada mevcut zincir `chain_of.get(z, z)` ile bulunup `chain_len` içinde `1` uzatılır.
:::

:::hint İpucu 2
Seçim **yalnız `unmarked`** listesinden yapılır (bütün `cache`'ten değil!): `chain_len[c_id] <= Hk` ise `max(unmarked, key=lambda q: pred[q])`, değilse `rng.choice(unmarked)`. En sonda çıkarılan `e` için `chain_of[e] = c_id`.
:::

:::hint Çözüm
```python
if z not in stale:
    c_id = z
    chain_len[c_id] = 1
else:
    c_id = chain_of.get(z, z)
    chain_len[c_id] = chain_len.get(c_id, 0) + 1
if chain_len[c_id] <= Hk:
    e = max(unmarked, key=lambda q: pred[q])
else:
    e = rng.choice(unmarked)
chain_of[e] = c_id
```
:::

## Ne gördünüz

- **Tek yanlış tahmin (`k = 2`):** Blind Oracle 403 hata yaparken OPT 3, Predictive Marker 4 hata yapar. İşaretli sayfanın o evrede çıkarılmaması a'nın sonsuza kadar kalmasını önler.
- **Doğru tahmin (`k = 5`):** Tahminler kusursuzken Predictive Marker OPT'yi yakalar (45 hata); rastgele seçen klasik Marker 93 hata yapar.
- **Kötü tahmin (`k = 5`):** `H_5 ≈ 2,28` sınırı konmadan hep işaretsizlerden tahmine göre seçilirse 205 hata çıkar. Zincir uzayınca rastgeleliğe geçmek hatayı 156'ya çeker.

## Kanıtlanan sınırlar

Makaleden (η tahminlerin toplam mutlak hatası, OPT en iyi hata sayısı, k çerçeve):

- Tahminler kusursuzsa Predictive Marker'ın oranı 2'dir.
- ℓ1 hatası için oran en çok min(2 + 2√(4·η/OPT + 1), 4H_k)'dir.
- Yani tahmin kötüleştikçe oran yavaşça artar ama hiçbir zaman 4H_k'yi geçmez. Klasik Marker'ın oranı 2H_k − 1'dir.

Yeni çalışmalar bu dengeyi iyileştirir. Örneğin Guard, kusursuz tahminde 1 oranını koruyup en kötü durumu 2H_(k−1) + 2'ye bağlayan bir çerçeve önerir.[2]

## Deneylerde

Makalenin deneyleri BrightKite ve CitiBike verileri üzerindedir. Tahmin modeli olarak yayımlanmış bir tekrar tüketim modeli (PLECO) kullanılır. BrightKite'ta oranlar: Blind Oracle 2,049; LRU 1,280; Marker 1,310; Predictive Marker 1,266. Makale bu deneylerde rastgeleliğe geçişi kapattığını ayrıca belirtir.

Rastgele gürültüyle yaptığımız bir deneme de bir şey gösterdi. Zipf'e benzer bir iş yükünde tahminlere bağımsız gürültü eklediğimizde Blind Oracle'ın ortalaması Predictive Marker'dan iyi kaldı: σ = 0'da 1,00'e karşı 1,44, σ = 10'da 1,34'e karşı 1,60. Predictive Marker'ın değeri ortalamada değil garantide: yukarıdaki örnek gibi bir dizide çökmez.

## Ne öğrendiniz

- Tahmine körü körüne uymak, tek bir yanlış tahminde sınırsız kötü olabilir.
- Predictive Marker tahmini yalnız işaretsiz sayfalar arasında ve sınırlı bir zincir boyunca kullanır.
- Öğrenme destekli algoritmalar iki ölçüyle değerlendirilir: tahmin kusursuzken oran (tutarlılık) ve tahmin ne kadar kötü olursa olsun oran (sağlamlık).

## Kaynaklar

- [1] Lykouris, T., Vassilvitskii, S., "Competitive Caching with Machine Learned Advice", ICML 2018 ([arXiv 1802.05399](https://arxiv.org/abs/1802.05399)), §3.1–3.3, Algoritma 1, Sonuç 1, §4 Tablo 2.
- [2] Chen, P. vd., "Robustifying Learning-Augmented Caching Efficiently without Compromising 1-Consistency" (Guard), NeurIPS 2025 ([arXiv 2507.16242](https://arxiv.org/abs/2507.16242)), özet.
