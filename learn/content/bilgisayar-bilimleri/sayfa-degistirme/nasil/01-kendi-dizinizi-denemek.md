---
title: Kendi başvuru dizinizi denemek
summary: sayfa.py'deki algoritmaları terminalden kendi dizinizle ve çerçeve sayınızla çalıştırmak, bir ıska eğrisi çıkarmak.
---
Bu tarif, eğitimdeki algoritmaları kendi başvuru dizinizle karşılaştırmayı anlatır. Aşağıdaki terminalde `sayfa.py`'nin tamamı var; komutları oraya yazın ya da düğmelere basın.

1. Diziyi ve çerçeve sayısını verip bir algoritmayı çalıştırın:

   ```sh
   python3 -c "from sayfa import *; print(lru([7, 0, 1, 2, 0, 3, 0, 4], 3))"
   ```

2. Aynı diziyi birden çok algoritmayla çalıştırın; OPT'yi ölçü olarak yanına koyun:

   ```sh
   python3 -c "from sayfa import *; r = [7, 0, 1, 2, 0, 3, 0, 4]; print([f(r, 3) for f in (fifo, lru, clock, arc, opt)])"
   ```

3. Çerçeve sayısını değiştirerek bir **ıska eğrisi** çıkarın: her çerçeve sayısı için hata sayısı.

   ```sh
   python3 -c "from sayfa import *; r = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]; print([fifo(r, n) for n in range(1, 7)])"
   ```

   FIFO'nun eğrisinde bir yerde hata artıyorsa orada Belady anomalisi vardır.

Uzun bir dizi için diziyi bir dosyaya yazıp okuyabilirsiniz: her satırda bir sayfa numarası olan `dizi.txt` için `refs = [int(x) for x in open("dizi.txt")]`.

LeCaR'ın sonucu tohuma göre değişir; karşılaştırırken birkaç tohum deneyin: `lecar(r, 10, seed=s)`.

:::terminal data-title="Deneme" data-height="560"
```python sayfa.py
from collections import OrderedDict, deque
import math, random

def fifo(refs, frames):
    queue, inside, faults = (deque(), set(), 0)
    for p in refs:
        if p in inside:
            continue
        faults += 1
        if len(queue) == frames:
            inside.discard(queue.popleft())
        queue.append(p)
        inside.add(p)
    return faults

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

def lfu(refs, frames):
    cache, faults = (OrderedDict(), 0)
    for p in refs:
        if p in cache:
            cache[p] += 1
            cache.move_to_end(p)
            continue
        faults += 1
        if len(cache) == frames:
            del cache[min(cache, key=lambda k: cache[k])]
        cache[p] = 1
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

def clock(refs, frames):
    slots, bits, hand, where, faults = ([None] * frames, [0] * frames, 0, {}, 0)
    for p in refs:
        if p in where:
            bits[where[p]] = 1
            continue
        faults += 1
        if None in slots:
            i = slots.index(None)
        else:
            while bits[hand]:
                bits[hand] = 0
                hand = (hand + 1) % frames
            i = hand
            del where[slots[i]]
            hand = (hand + 1) % frames
        slots[i], bits[i], where[p] = (p, 1, i)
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
```
```step Bir algoritma
python3 -c "from sayfa import *; print(lru([7, 0, 1, 2, 0, 3, 0, 4], 3))"
```
```step Hepsi
python3 -c "from sayfa import *; r = [7, 0, 1, 2, 0, 3, 0, 4]; print([f(r, 3) for f in (fifo, lru, clock, arc, opt)])"
```
```step Iska eğrisi
python3 -c "from sayfa import *; r = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]; print([fifo(r, n) for n in range(1, 7)])"
```
:::
