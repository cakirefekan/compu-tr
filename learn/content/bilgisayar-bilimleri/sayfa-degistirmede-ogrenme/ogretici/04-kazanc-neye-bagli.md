---
title: Kazanç neye bağlı? Bellek boyutu ve rakip
summary: Aynı algoritmaları üç farklı iş yükünde, birden çok bellek boyutunda ve öğrenme kullanmayan güçlü bir rakibe (SIEVE) karşı sınayın; tek bir sayının neden yanılttığını görün.
time: 30 dk
---
Bu iki eğitimin önceki öğreticilerindeki her deney tek bir iş yükünde ve tek bir bellek boyutundaydı. Üstelik iş yükleri, o öğreticinin algoritmasının parladığı durumu göstermek için seçilmişti. Hawkeye'ın `1800` yerine `1212` hatası ya da LeCaR'ın `810` hatası yalnız o koşulda geçerlidir. Bu öğreticide aynı algoritmaları üç iş yükünde, birkaç bellek boyutunda ve **öğrenme kullanmayan güçlü bir rakibe** karşı çalıştıracaksınız.

## Güçlü rakip: SIEVE

Rakip olarak öğrenme kullanmayan, şaşırtıcı derecede basit bir algoritma seçelim: Zhang ve arkadaşlarının **SIEVE**'i (2024).[1] Karışmaması için listeyi baştan soldan sağa sabit bir resimle kuralım:

```text
[ en eski: queue[0]  ...  en yeni: queue[-1] ]
   ← çıkış kapısı             giriş kapısı ←
```

- **Giriş:** Yeni sayfa hep **sağ uca** (`queue.append(x)`) girer, ziyaret biti **`0`** başlar.
- **İsabet:** Sayfanın yalnız ziyaret biti **`1`** yapılır; **yerinden hiç kıpırdamaz!**
- **Iska (kurban arama):** Bir **ibre (`hand`)** soldan (`0`) sağa doğru yürür.
  - Biti `1` olan sayfanın bitini `0` yapıp geçer (bir şans daha).
  - Biti `0` olan **ilk** sayfayı listeden çıkarır (`queue.pop(i)`). İbre sağ ucu geçerse tekrar en sola (`0`) döner.
- **Saat'ten asıl farkı:** Çıkarmadan sonra ibre **kaldığı yerde bekler**; yeni gelen sayfalar sağ tarafta olduğu için ibre onlara çabuk ulaşır ve tek seferlik sayfaları hemen eler (**hızlı düşürme**). Sevilen eski sayfalar ise hiç sağ uca (en yeniye) taşınmadan yerinde kalıp korunur (**tembel terfi**).

### Semboller ve değişkenler

- **`c`:** Önbellekteki toplam çerçeve sayısı; `len(queue) == c` olduğunda SIEVE kurban aramaya başlar.
- **`refs`:** Programın sırayla istediği sayfa numaralarının listesi (başvuru dizisi).
- **`queue`:** Bellekteki sayfaları giriş sırasına göre tutan liste — `queue[0]` sol uç (en eski), `queue[-1]` sağ uç (en yeni). SIEVE isabette sayfanın sırasını değiştirmez.
- **`queue[0]`:** Kuyruğun sol ucu — bellekteki en eski sayfa. İbre yeni tura başlarken (`hand is None`) kurban aramaya buradan başlar.
- **`queue[-1]`:** Kuyruğun sağ ucu — belleğe en son giren en yeni sayfa (`queue.append(x)` yeni sayfaları buraya ekler).
- **`visited`:** Her sayfanın ziyaret bitini (`0` veya `1`) tutan sözlük; isabette `1` yapılır, ibre üzerinden geçerken `1`'i `0`'a indirir, `0` bulursa çıkarır.
- **`hand`:** SIEVE ibresinin o an baktığı indeks (`0..len(queue) - 1`). `None` ise bir sonraki ıskada tarama en soldan (`0`'dan) başlar.
- **`i`:** Kurban aranırken ibrenin o an kontrol ettiği geçici konum indeksi; ziyaret biti `1` olanları geçip ilk `0` bulduğu yerde durur.
- **`x`:** O adımda programın istediği sayfa numarası.
- **`faults`:** Toplam sayfa hatası (ıska) sayısı; `faults / len(refs)` oranı ıska oranını verir.
- **`None`:** İbrenin liste ucunu aştığını veya henüz konumlanmadığını gösterir; bir sonraki çıkarma aramasını tekrar en eski uçtan (`0`) başlatır.

## SIEVE'i elle takip

`c = 3` çerçeveli bir önbellekte `1, 2, 3, 2, 4, 5, 2, 6` dizisini izleyelim (`queue[0]` sol/en eski, `queue[-1]` sağ/en yeni; `→` ibreyi gösterir). Adım 6 ve 8'de `2`'nin nasıl yerinde kalıp yeni `4`'ün hemen elendiğine bakın:

:::stepper sieve
refs: 1, 2, 3, 2, 4, 5, 2, 6
frames: 3
:::

| Adım | Başvuru | Kuyruk (sol/en eski → sağ/en yeni, `→` ibre) | Sonuç | Çıkan |
|---|---|---|---|---|
| 1 | 1 | `1:0` | **hata** |  |
| 2 | 2 | `1:0 2:0` | **hata** |  |
| 3 | 3 | `1:0 2:0 3:0` | **hata** |  |
| 4 | 2 | `1:0 2:1 3:0` | isabet |  |
| 5 | 4 | `→2:1 3:0 4:0` | **hata** | 1 |
| 6 | 5 | `2:0 →4:0 5:0` | **hata** | 3 |
| 7 | 2 | `2:1 →4:0 5:0` | isabet |  |
| 8 | 6 | `2:1 →5:0 6:0` | **hata** | 4 |

İki belirleyici ana dikkat edin:

- **Adım 6 ("tembel terfi"):** `2`'nin biti `1`'den `0`'a iner ama `2` sağ uca taşınmaz, **yerinde kalır**. `3` çıkarılır ve ibre indeks `1`'de (`4`'ün üstünde) bekler.
- **Adım 8 ("hızlı düşürme"):** İbre `4`'ün üstünde beklediği için yeni giren `4` hemen çıkarılır; soldaki popüler `2` ise hiç rahatsız edilmez.

## SIEVE'i yazın

> **Not:** `queue.pop(i)` listedeki `i`. elemanı siler ve sağındaki elemanları bir sola kaydırır (ör. `[2, 3, 4]` → `queue.pop(1)` `3`'ü siler → `[2, 4]`, yani indeks `1` artık otomatik olarak `4`'ü gösterir). Bu yüzden çıkarmadan sonra:
> - `i < len(queue)` ise ibre (`hand`) otomatik olarak bir sonraki sayfanın üstünde durur (`hand = i`).
> - `i == len(queue)` ise (sağ uçtaki son eleman silindiyse) ibre başa dönmelidir (`hand = None`, sonraki ıskada `0` olur).

Karşılaştırma yardımcıları (`lru`, `opt`, `arc`, `lecar` ve `hawkeye`) gizli `yardimcilar.py` dosyasındadır; `sayfa.py`'de yalnız `sieve()` duruyor. `for x in refs:` döngüsünün yapması gerekenler:

1. **İsabet:** Sayfa zaten bellekteyse yerini değiştirmeden yalnızca ziyaret bitini `1` yapıp devam edin.
2. **Iska ve tarama:** Hatayı artırın. Bellek doluysa ibreyi `hand` konumundan (`None` ise en soldan) başlatıp `visited = 1` olanları `0` yaparak ilerletin (sona gelince başa sarın); ilk `0` bitli sayfayı hem kuyruktan hem `visited`'tan silin ve `hand`'i yeni konuma (liste ucunu aştıysa `None`) güncelleyin.
3. **Yerleştirme:** Yeni sayfayı kuyruğun en yeni (sağ) ucuna ziyaret biti `0` ile ekleyin.

`ornekler.py` üç iş yükünü birkaç bellek boyutunda çalıştırır:

- **Döngü ve akış:** altı sayfalık döngü ve araya giren tek seferlik sayfalar, `200` tur.
- **İki evre:** [Sayfa değiştirme algoritmaları](/bilgisayar-bilimleri/sayfa-degistirme) eğitimindeki [LeCaR öğreticisinin](/bilgisayar-bilimleri/sayfa-degistirme/ogretici/lecar) yükü.
- **Zipf:** `500` sayfa; birkaç sayfa çok sık, çoğu seyrek istenir (web önbelleği yüklerine benzer, üs `0,8`).

:::terminal data-title="SIEVE" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
sieve() işlevinin döngüsünü tamamlayın: isabette ziyaret bitini 1 yapın; ıskada bellek doluysa ibreyi hand'den yürüterek 1 bitlileri sıfırlayıp geçin, ilk 0 bitli sayfayı çıkarıp hand'i güncelleyin ve yeni sayfayı sağ uca ekleyin.
```python sayfa.py
def sieve(refs, c):
    queue = []       # sol (0) en eski, sağ (-1) en yeni sayfa
    visited = {}     # sayfa -> ziyaret biti (0 veya 1)
    hand = None      # ibrenin indeksi (None ise 0'dan başlar)
    faults = 0       # toplam sayfa hatası

    for x in refs:
        # TODO: isabette visited[x]=1; ıskada hata say, doluysa ibreyi hand'den başlatıp 1'leri 0 yap ve geç,
        # ilk 0 bitliyi çıkar, hand'i güncelle; yeni sayfayı visited=0 ile sağ uca (sona) ekle
        pass
    return faults
```
```python yardimcilar.py hidden
from collections import OrderedDict, deque
import math
import random


def lru(refs, frames):
    cache, faults = (OrderedDict(), 0)
    for p in refs:
        if p in cache:
            cache.move_to_end(p)
            continue
        faults += 1
        if len(cache) == frames:
            cache.popitem(last=False)
        cache[p] = True
    return faults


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


def arc(refs, c):
    T1, T2, B1, B2 = (OrderedDict(), OrderedDict(), OrderedDict(), OrderedDict())
    p, faults = (0.0, 0)

    def replace(x):
        if T1 and (len(T1) > p or (x in B2 and len(T1) == p)):
            y, _ = T1.popitem(last=False)
            B1[y] = True
        else:
            y, _ = T2.popitem(last=False)
            B2[y] = True
    for x in refs:
        if x in T1 or x in T2:
            (T1 if x in T1 else T2).pop(x)
            T2[x] = True
            continue
        faults += 1
        if x in B1:
            p = min(p + (1 if len(B1) >= len(B2) else len(B2) / len(B1)), c)
            replace(x)
            B1.pop(x)
            T2[x] = True
        elif x in B2:
            p = max(p - (1 if len(B2) >= len(B1) else len(B1) / len(B2)), 0)
            replace(x)
            B2.pop(x)
            T2[x] = True
        else:
            if len(T1) + len(B1) == c:
                if len(T1) < c:
                    B1.popitem(last=False)
                    replace(x)
                else:
                    T1.popitem(last=False)
            elif len(T1) + len(B1) < c:
                total = len(T1) + len(T2) + len(B1) + len(B2)
                if total >= c:
                    if total == 2 * c:
                        B2.popitem(last=False)
                    replace(x)
            T1[x] = True
    return faults


def lecar(refs, n, lam=0.45, seed=1, trace=None):
    rng = random.Random(seed)
    d = 0.005 ** (1 / n)
    w = {'lru': 0.5, 'lfu': 0.5}
    cache = OrderedDict()
    hist = {'lru': OrderedDict(), 'lfu': OrderedDict()}
    cap, faults = (max(1, n // 2), 0)
    for t, q in enumerate(refs):
        if q in cache:
            cache[q] += 1
            cache.move_to_end(q)
        else:
            faults += 1
            freq = 0
            for name, other in (('lru', 'lfu'), ('lfu', 'lru')):
                if q in hist[name]:
                    when, freq = hist[name].pop(q)
                    r = d ** (t - when)
                    w[other] *= math.exp(lam * r)
                    w['lru'], w['lfu'] = (w['lru'] / (w['lru'] + w['lfu']), w['lfu'] / (w['lru'] + w['lfu']))
                    break
            if len(cache) == n:
                action = 'lru' if rng.random() < w['lru'] else 'lfu'
                if action == 'lru':
                    victim = next(iter(cache))
                else:
                    victim = min(cache, key=lambda k: cache[k])
                if len(hist[action]) >= cap:
                    hist[action].popitem(last=False)
                hist[action][victim] = (t, cache.pop(victim))
            cache[q] = freq + 1
        if trace is not None:
            trace.append(w['lru'])
    return faults


def hawkeye(refs, pcs, c, trace=None):
    W = 8 * c
    occ = deque()
    last = {}
    counter = {}
    cache = OrderedDict()
    faults = 0
    for t, (x, pc) in enumerate(zip(refs, pcs)):
        occ.append(0)
        if len(occ) > W:
            occ.popleft()
        if x in last:
            t0, pc0 = last[x]
            start = len(occ) - 1 - (t - t0)
            if start >= 0:
                if all((occ[j] < c for j in range(start, len(occ) - 1))):
                    for j in range(start, len(occ) - 1):
                        occ[j] += 1
                    counter[pc0] = min(7, counter.get(pc0, 4) + 1)
                else:
                    counter[pc0] = max(0, counter.get(pc0, 4) - 1)
        last[x] = (t, pc)
        friendly = counter.get(pc, 4) >= 4
        if x in cache:
            cache[x] = [0 if friendly else 7, pc]
        else:
            faults += 1
            if len(cache) == c:
                victim = next((k for k, v in cache.items() if v[0] == 7), None)
                if victim is None:
                    victim = max(cache, key=lambda k: cache[k][0])
                    vpc = cache[victim][1]
                    counter[vpc] = max(0, counter.get(vpc, 4) - 1)
                del cache[victim]
            if friendly:
                for v in cache.values():
                    if v[0] < 6:
                        v[0] += 1
            cache[x] = [0 if friendly else 7, pc]
        if trace is not None:
            trace.append(dict(counter))
    return faults
```
```python kontrol.py hidden
from sayfa import sieve

tests = [
    ("Soğuk yükleme [1,2,3], c=3", [1, 2, 3], 3, 3, "Her yeni sayfa sağ uca eklenip hata sayılmalı."),
    ("İsabet koruması [1,2,1,2], c=2", [1, 2, 1, 2], 2, 2, "x in visited ise hata saymadan yalnız visited[x] = 1 yapın."),
    ("Elle takip izi [1,2,3,2,4,5,2,6], c=3", [1, 2, 3, 2, 4, 5, 2, 6], 3, 6, "hand konumunu ve queue.pop(i) sonrası None dönüşünü kontrol edin."),
    ("Başa sarma [1,2,3,1,2,3,4,5,1], c=3", [1, 2, 3, 1, 2, 3, 4, 5, 1], 3, 6, "İbre liste sonuna ulaşınca 0'a sarmalı."),
]
ok = True
for name, refs, c, exp, hint in tests:
    got = sieve(refs, c)
    if got == exp:
        print(f"✓ {name}: {got}")
    else:
        print(f"✗ {name}: beklenen {exp}, gelen {got} — {hint}")
        ok = False
if ok:
    print("\nTüm küçük iz testleri geçti! Şimdi 'Çalıştır' ile tam deneyi sınayın.")
```
```step Küçük izi sına
python3 kontrol.py
```
```python ornekler.py
import bisect, random
from sayfa import sieve
from yardimcilar import lru, arc, lecar, hawkeye, opt


def tablo(ad, refs, boyutlar, kurallar):
    print(ad)
    for c in boyutlar:
        satir = ", ".join(f"{isim} {f(refs, c)}" for isim, f in kurallar)
        print(f"  {c:>3} çerçeve: {satir}")


# 1. Döngü ve akış (Hawkeye öğreticisindeki yük, 200 tur)
refs, pcs, new = [], [], 1000
for i in range(200):
    refs.append(i % 6 + 1); pcs.append(1)
    for _ in range(2):
        refs.append(new); pcs.append(2); new += 1
tablo("Döngü ve akış", refs, (4, 8, 16, 18),
      [("LRU", lru), ("SIEVE", sieve), ("Hawkeye", lambda r, c: hawkeye(r, pcs, c)), ("OPT", opt)])

# 2. İki evre (önceki eğitimdeki LeCaR öğreticisinin yükü)
hot = list(range(1, 7))
refs, new = hot * 3, 10000
for i in range(60 * 6):
    refs += [hot[i % 6], new]; new += 1
for w in range(30):
    refs += [50000 + w * 8 + j for j in range(8)] * 4
tablo("İki evre", refs, (10, 20, 40),
      [("LRU", lru), ("ARC", arc), ("SIEVE", sieve), ("LeCaR", lecar)])

# 3. Zipf: 500 sayfa, az sayıda sayfa çok sık istenir
rng = random.Random(1)
cum, s = [], 0.0
for i in range(1, 501):
    s += 1 / i ** 0.8
    cum.append(s)
refs = [bisect.bisect_left(cum, rng.random() * s) + 1 for _ in range(3000)]
tablo("Zipf", refs, (10, 50, 100),
      [("LRU", lru), ("ARC", arc), ("SIEVE", sieve), ("LeCaR", lecar)])
```
```expect
Döngü ve akış
    4 çerçeve: LRU 600, SIEVE 600, Hawkeye 554, OPT 502
    8 çerçeve: LRU 600, SIEVE 600, Hawkeye 410, OPT 406
   16 çerçeve: LRU 600, SIEVE 600, Hawkeye 408, OPT 406
   18 çerçeve: LRU 406, SIEVE 406, Hawkeye 406, OPT 406
İki evre
   10 çerçeve: LRU 961, ARC 613, SIEVE 1326, LeCaR 810
   20 çerçeve: LRU 606, ARC 613, SIEVE 1302, LeCaR 628
   40 çerçeve: LRU 606, ARC 613, SIEVE 1230, LeCaR 620
Zipf
   10 çerçeve: LRU 2647, ARC 2351, SIEVE 2330, LeCaR 2624
   50 çerçeve: LRU 1956, ARC 1741, SIEVE 1726, LeCaR 1860
  100 çerçeve: LRU 1556, ARC 1364, SIEVE 1369, LeCaR 1354
```
:::
:::hint İpucu 1
İsabette (`x in visited`) sadece `visited[x] = 1` yapıp `continue` edin; sayfa kuyrukta yerinden oynamaz.
:::

:::hint İpucu 2
Iskada `faults += 1`. `len(queue) == c` ise `i = 0 if hand is None else hand` ile başlayın; `while visited[queue[i]] == 1:` içinde biti sıfırlayıp `i = i + 1 if i + 1 < len(queue) else 0` yapın. Kurbanı `del visited[queue.pop(i)]` ile silip `hand = i if i < len(queue) else None` güncelleyin; sonda `queue.append(x)` ve `visited[x] = 0`.
:::

:::hint Çözüm
```python
if x in visited:
    visited[x] = 1
    continue
faults += 1
if len(queue) == c:
    i = 0 if hand is None else hand
    while visited[queue[i]] == 1:
        visited[queue[i]] = 0
        i = i + 1 if i + 1 < len(queue) else 0
    del visited[queue.pop(i)]
    hand = i if i < len(queue) else None
queue.append(x)
visited[x] = 0
```
:::

## Ne gördünüz

:::stepper mrc
:::

**Bellek boyutu.** Döngü ve akışta Hawkeye `8` ve `16` çerçevede OPT'ye birkaç hata kalacak kadar yaklaşır; LRU ve SIEVE `600`'de kalır. `18` çerçevede ise hepsi `406` hata yapar: döngü ile araya giren sayfalar birlikte sığar ve öğrenecek bir şey kalmaz. `4` çerçevede döngü bile sığmaz; Hawkeye'ın kazancı küçülür (`554`'e karşı `600`) ve OPT'den uzaklaşır.

**Rakip.** İki evrede `10` çerçevede LeCaR LRU'yu geçer (`810`'a karşı `961`). Ama öğrenme kullanmayan ARC ikisini de geçer: **`613`**. `20` ve `40` çerçevede LRU, LeCaR'dan iyidir. Önceki eğitimdeki LeCaR öğreticisinin "LRU'dan da LFU'dan da az" sonucu doğrudur. Yine de rakip ARC olunca ya da bellek büyüyünce sonuç tersine döner.

**İş yükü.** SIEVE, Zipf'te `10` ve `50` çerçevede en az hatayı yapar, öteki iki yükte ise en çok. `100` çerçevede LeCaR, ARC ve SIEVE arasındaki fark yaklaşık %1'dir (`1354`, `1364`, `1369`). Hiçbiri üç yükte birden en iyi değildir.

## Makalelerde de aynı tablo

SIEVE makalesi kendi sınırlarını açıkça yazar:[1]

- **Boyut:** Öğrenilmiş LRB ile karşılaştırıldığında, LRB küçük önbelleklerde (izin %1 ve %2'si) önde gelir; bellek büyüdükçe SIEVE öne geçer. Yazarlara göre büyük önbelleklerde nesnelerin çoğu çok az istek alır ve öğrenen modelin besleneceği yeterli özellik birikmez.
- **İş yükü:** SIEVE taramaya dayanıklı değildir. Taramaların sık görüldüğü blok önbelleği yüklerinde ıska oranı kimi zaman LRU'dan yüksektir. Yukarıdaki iki evre ve döngü yüklerinde gördüğünüz durum tam olarak budur.
- **Ortalama:** `7` kaynaktan `1559` izde, FIFO'ya göre ortalama ıska oranı azalması SIEVE için `0,1883`, ARC için `0,1798`, LIRS için `0,1774`'tür. Makalenin makine öğrenmesi kullanan algoritmalar arasında saydığı CACHEUS için `0,1718`, LHD için `0,1551`'dir.

Unutmayın: bu sayılar da SIEVE yazarlarının kendi ölçümleridir. Başka her makalede olduğu gibi hangi izlerde ve hangi bellek boyutlarında alındığıyla birlikte değerlendirilmelidir.

## Bir karşılaştırmayı okurken

- **Hangi bellek boyutları?** Tek bir boyut yetmez. Kazancın kapandığı boyut da gösterilmeli.
- **Rakip kim?** LRU'ya karşı kazanç tek başına yeterli değildir. ARC, LIRS ya da SIEVE gibi öğrenme kullanmayan güçlü rakipler de karşılaştırmada olmalı.
- **Hangi iş yükleri?** Taramalı ve döngülü blok yükleri ile Zipf'e benzer web yükleri farklı algoritmaları öne çıkarır.
- **Rastgelelik var mı?** LeCaR gibi rastgele seçen bir algoritmanın sonucu tohuma göre değişir; tek çalıştırma yetmez.
- **Bedeli ne?** Tahminin süresi ve belleği hata sayısında görünmez.

## Deneyin

- İki evre tablosunda LeCaR'ı başka bir tohumla çalıştırın: `("LeCaR", lecar)` yerine `("LeCaR", lambda r, c: lecar(r, c, seed=2))` yazın. `10` çerçevede sonuç ARC'a yaklaşıyor mu?
- Zipf'te `0.8` üssünü `1.0` yapın: az sayıda sayfa daha da sık istenir. Sıralama değişiyor mu?

## Ne öğrendiniz

- Bir algoritmanın kazancı bellek boyutuna bağlıdır; bellek yeterince büyüyünce kurallar arasındaki fark kapanır.
- LRU'ya karşı görülen kazanç, öğrenme kullanmayan güçlü bir rakip karşısında küçülebilir ya da tersine dönebilir.
- Hiçbir algoritma her iş yükünde en iyi değildir; bir karşılaştırma boyutlarıyla, rakipleriyle ve iş yükleriyle birlikte okunur.

## Kaynaklar

- [1] Zhang, Y., Yang, J., Yue, Y., Vigfusson, Y., Rashmi, K. V., "SIEVE is Simpler than LRU: an Efficient Turn-Key Eviction Algorithm for Web Caches", USENIX NSDI '24, §2, Algoritma 1, §3.1, Şekil 1, §7.1–7.2.
