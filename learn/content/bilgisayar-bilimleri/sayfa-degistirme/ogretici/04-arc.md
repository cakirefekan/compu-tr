---
title: ARC, yakınlık ile sıklığı dengelemek
summary: Bir kez görülenler ve en az iki kez görülenler için iki liste, çıkarılanların adlarını tutan iki geçmiş: ARC'ın taramaya nasıl dayandığını görün.
time: 30 dk
---
LRU'nun bir zayıflığı var: bir kez okunup bir daha hiç kullanılmayacak sayfalar (bir dosyanın baştan sona taranması gibi) belleği doldurur ve sık kullanılan sayfaları çıkarır. Megiddo ve Modha'nın 2003'te önerdiği **ARC**, sayfaları yakınlığa ve sıklığa göre iki listeye ayırır ve aralarındaki dengeyi kendisi ayarlar.

## Dört liste ve bir hedef

ARC, c çerçeveli bir önbellekte dört liste ve bir hedef boy tutar:

- **T1:** yakın zamanda yalnız bir kez görülen sayfalar (önbellekte).
- **T2:** yakın zamanda en az iki kez görülen sayfalar (önbellekte).
- **B1, B2:** T1'den ve T2'den çıkarılmış sayfaların yalnız adları (önbellekte değil). Bunlar bir "hayalet" geçmiştir.
- **p:** T1'in hedef boyu. Hayalet listelerden birinde bulunan bir sayfa istenince ARC bunu "o listeyi kısa tuttum" diye okur ve p'yi o yöne kaydırır.

Her başvuruda dört durumdan biri olur:

1. **Durum I:** sayfa T1'de ya da T2'de: isabet. Sayfa T2'nin en yeni ucuna taşınır. İkinci kez görülen sayfa böylece "sık" listesine geçer.
2. **Durum II:** sayfa B1'de: T1 kısa kalmış, p büyür; sayfa T2'ye girer.
3. **Durum III:** sayfa B2'de: T2 kısa kalmış, p küçülür; sayfa T2'ye girer.
4. **Durum IV:** sayfa hiçbir yerde yok: yeni sayfa T1'e girer; gerekiyorsa listelerden biri kısaltılır.

## Elle takip

`c = 2` çerçeveli küçük bir önbellekte `1, 2, 1, 3, 2, 1, 4, 5, 1` dizisi dört durumun tamamını gösterir:

:::stepper arc
refs: 1, 2, 1, 3, 2, 1, 4, 5, 1
frames: 2
:::

| Adım | Başvuru | Durum | T1 | T2 | B1 | B2 | p |
|---|---|---|---|---|---|---|---|
| 1 | 1 | IV (yeni) | 1 | – | – | – | 0 |
| 2 | 2 | IV (yeni) | 1 2 | – | – | – | 0 |
| 3 | 1 | I (isabet) | 2 | 1 | – | – | 0 |
| 4 | 3 | IV (yeni) | 3 | 1 | 2 | – | 0 |
| 5 | 2 | II (B1) | 3 | 2 | – | 1 | 1 |
| 6 | 1 | III (B2) | – | 2 1 | 3 | – | 0 |
| 7 | 4 | IV (yeni) | 4 | 1 | 3 | 2 | 0 |
| 8 | 5 | IV (yeni) | 5 | 1 | 4 | 2 | 0 |
| 9 | 1 | I (isabet) | 5 | 1 | 4 | 2 | 0 |

Üç kritik ana dikkat edin:

- **Adım 3:** `1` ikinci kez görülünce `T1`'den `T2`'nin en yeni ucuna geçer.
- **Adım 5–6:** `B1`'de bulunan `2`, `p`'yi `0 → 1` büyütür; hemen ardından `B2`'de bulunan `1`, `p`'yi `1 → 0` küçültür.
- **Adım 7–9 (taramaya dayanıklılık):** Tek seferlik `4` ve `5` sayfaları `T1` içinde birbirini çıkarır; `T2`'deki sıcak `1` korunur ve 9. adımda isabet eder.

## Durum I, II ve III'ü yazın

`arc()` içinde `replace()` ve Durum IV hazır. `replace(x)`, `T1` boş değilse ve boyu `p`'yi aşıyorsa (ya da `x`, `B2`'den geldiğinde `len(T1) == p` ise) `T1`'in en eskisini `B1`'e, değilse `T2`'nin en eskisini `B2`'ye çıkarır. Eksik olan üç çekirdek kural:

- **Durum I (`x in T1 or x in T2`):** isabet eden sayfayı bulunduğu listeden çıkarıp `T2`'nin en yeni ucuna (`T2[x] = True`) koyun.
- **Durum II (`x in B1`):** T1 kısa kalmış, `p` büyür. Adım boyu `len(B1) >= len(B2)` ise `1`, değilse `len(B2) / len(B1)` olur; `p`'yi `c`'yi geçmeyecek şekilde (`min`) artırın.
- **Durum III (`x in B2`):** T2 kısa kalmış, `p` küçülür. Adım boyu `len(B2) >= len(B1)` ise `1`, değilse `len(B1) / len(B2)` olur; `p`'yi `0`'ın altına inmeyecek şekilde (`max`) azaltın.

İş yükü üç bölümden oluşur (önbellek 6 çerçeve):

1. Dört sayfalık bir sıcak küme (1–4) üç kez okunur (`T2`'ye yerleşir).
2. Ardından iki farklı altı sayfalık döngü (20–25 ve 30–35) üçer kez okunur; bunlar `B1`'de isabet edip `p`'yi büyütür.
3. Son olarak yeni bir dört sayfalık sıcak küme (40–43) ile her biri on yeni sayfadan oluşan beş tarama arka arkaya gelir; taramalarda `B2` isabetleri `p`'yi küçültüp sıcak kümeyi korur.

:::terminal data-title="ARC" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
arc() işlevinde Durum I (isabette T2'ye taşıma), Durum II (B1 isabetinde p artışı) ve Durum III'ü (B2 isabetinde p azalışı) yazın.
```python sayfa.py
from collections import OrderedDict, deque
import math, random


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
        nonlocal T1, T2
        if T1 and (len(T1) > p or (x in B2 and len(T1) == p)):
            y, _ = T1.popitem(last=False)
            B1[y] = True
        else:
            y, _ = T2.popitem(last=False)
            B2[y] = True
    for x in refs:
        if x in T1 or x in T2:
            # TODO: Durum I (isabet): sayfayı bulunduğu listeden çıkarıp T2'nin en yeni ucuna koy
            pass
            continue
        faults += 1
        if x in B1:
            # TODO: Durum II (B1 isabeti): p'yi c'yi geçmeyecek şekilde artır
            replace(x)
            B1.pop(x)
            T2[x] = True
        elif x in B2:
            # TODO: Durum III (B2 isabeti): p'yi 0'ın altına inmeyecek şekilde azalt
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
```
```python ornekler.py
from sayfa import lru, opt, arc

hot = [40, 41, 42, 43]
refs = [1, 2, 3, 4] * 3 + list(range(20, 26)) * 3 + list(range(30, 36)) * 3 + hot * 3
for s in range(1, 6):
    refs += list(range(s * 100, s * 100 + 10)) + hot * 3
print(f"LRU {lru(refs, 6)}, ARC {arc(refs, 6)}, OPT {opt(refs, 6)}")
```
```expect
LRU 90, ARC 80, OPT 70
```
:::
:::hint İpucu 1
Durum I'de sayfa `T1` veya `T2`'dedir: bulunduğu listeden `.pop(x)` ile çıkarıp `T2[x] = True` ile `T2`'nin en yeni ucuna ekleyin.
:::

:::hint İpucu 2
Durum II (`x in B1`): `p`'yi `min(p + step, c)` ile büyütün (`step`: `len(B1) >= len(B2)` ise `1`, değilse `len(B2) / len(B1)`). Durum III (`x in B2`): simetrik olarak `max(p - step, 0)` ile küçültün.
:::

:::hint Çözüm
```python
# Durum I:
(T1 if x in T1 else T2).pop(x)
T2[x] = True

# Durum II (if x in B1:):
p = min(p + (1 if len(B1) >= len(B2) else len(B2) / len(B1)), c)

# Durum III (elif x in B2:):
p = max(p - (1 if len(B2) >= len(B1) else len(B1) / len(B2)), 0)
```
:::

## Ne gördünüz

| Durum | Hata |
|---|---|
| LRU | 90 |
| ARC (Durum I eksik) | 90 |
| ARC (`p` hiç uyarlanmıyor) | 86 |
| ARC (yalnız Durum II yazılı) | 135 |
| ARC (Durum I, II ve III yazılı) | 80 |
| OPT | 70 |

- Durum I eksikken hiçbir sayfa `T2`'ye geçmez; ARC LRU'ya düşer (90 hata).
- Durum II ve III eksikken `p` baştan sona `0`'da kalır: 86 hata.
- Yalnız Durum II yazılırsa `B1` isabetleri `p`'yi `6`'ya çıkarır ama `B2` isabetleri geri indirmeyince taramalar `T2`'deki sıcak kümeyi siler: 135 hata, LRU'dan bile kötü.
- Üçü birlikte yazılınca `p`, altı sayfalık döngülerde `6`'ya çıkar, taramalarda `1`'e iner; `40..43` sıcak kümesi `T2`'de korunur ve ARC 80 hataya düşer (LRU 90, OPT 70).

## Ne öğrendiniz

- ARC bir kez ve iki kez görülen sayfaları ayrı listelerde tutar.
- Çıkarılan sayfaların adlarını tutan hayalet listeler, iki listenin dengesini (p) ayarlamaya yarar.
- Bir kez okunan sayfalar sık kullanılanları çıkaramadığı için ARC taramaya dayanır.

## Kaynaklar

- N. Megiddo, D. S. Modha, "ARC: A Self-Tuning, Low Overhead Replacement Cache", USENIX FAST '03, Şekil 4; [USENIX PDF](https://www.usenix.org/legacy/events/fast03/tech/full_papers/megiddo/megiddo.pdf).
