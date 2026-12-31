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

**Predictive Marker** rastgele seçimin yerine tahmini koyar, ama bir sınırla (Algoritma 1):

- Önceki evrede olmayan bir sayfa (**temiz** sayfa) gelince yeni bir zincir başlar; işaretsizlerden tahmini en uzak olan çıkar.
- Bu evrede çıkarılıp geri gelen bir sayfa (**bayat** sayfa) zincirini bir uzatır. Zincirin boyu H_k'yi geçmediyse yine tahmine göre, geçtiyse rastgele bir işaretsiz sayfa çıkar.
- H_k = 1 + 1/2 + … + 1/k; k çerçeve sayısı.

Tahminler bir zincirde art arda yanılınca algoritma rastgeleliğe döner. Böylece kötü tahminin zararı sınırlanır.

## Seçimi yazın

`marker()`'da evreler, işaretler ve zincirler hazır. Eksik olan çıkarılacak sayfanın seçimi. Şimdilik Blind Oracle gibi bütün önbellekten seçiyor. Şöyle yazın:

```python
if chain_len[c_id] <= Hk:
    e = max(unmarked, key=lambda q: pred[q])
else:
    e = rng.choice(unmarked)
```

:::terminal data-title="Predictive Marker" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
marker() işlevinde Predictive Marker'ın seçimini yazın: zincir boyu H_k'yi geçmediyse işaretsizlerden tahmini en uzak olanı, geçtiyse rastgele bir işaretsiz sayfayı çıkarın.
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
                if z not in stale:
                    c_id = z
                    chain_len[c_id] = 1
                else:
                    c_id = chain_of.get(z, z)
                    chain_len[c_id] = chain_len.get(c_id, 0) + 1
                # TODO: zincir boyu H_k'yi geçmediyse işaretsizlerden (unmarked) tahmini en uzak olanı,
                # geçtiyse rastgele bir işaretsiz sayfayı çıkar. Şimdilik Blind Oracle gibi davranıyor:
                e = max(sorted(cache), key=lambda q: pred[q])
                chain_of[e] = c_id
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

# k = 2; önbellekte a ve b var, c geliyor; sonra b ve c sırayla 200 kez.
refs = ["a", "b", "c"] + ["b", "c"] * 200
pred = next_arrivals(refs)          # doğru tahminler
pred[0] = 1                         # tek bir yanlış: "a hemen geri gelecek"
print(f"OPT {opt(refs, 2)}, Blind Oracle {marker(refs, 2, pred, 'blind')}, Predictive Marker {marker(refs, 2, pred, 'predictive')}")
```
```expect
OPT 3, Blind Oracle 403, Predictive Marker 4
```
:::

## Ne gördünüz

Tek bir yanlış tahmin Blind Oracle'a 403 hata yaptırır; OPT 3, Predictive Marker 4 hata yapar. İşaretli bir sayfa o evrede çıkarılmaz ve zincir uzayınca rastgeleliğe dönülür; ikisi birlikte a'nın sonsuza kadar kalmasını önler.

## Kanıtlanan sınırlar

Makaleden (η tahminlerin toplam mutlak hatası, OPT en iyi hata sayısı, k çerçeve):

- Tahminler kusursuzsa Predictive Marker'ın oranı 2'dir.
- ℓ1 hatası için oran en çok min(2 + 2√(4·η/OPT + 1), 4H_k)'dir (Sonuç 1).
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
