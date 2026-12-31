---
title: En iyi kural OPT, ve LRU
summary: Geleceği bilen OPT'yi ölçü alın; geçmişe bakan LRU'yu yazıp ona ne kadar yaklaştığını görün.
time: 20 dk
---
Hangi sayfayı çıkarmak en iyisidir? Geleceği bilseydik yanıt kolay olurdu: **gelecekte en geç kullanılacak** (ya da hiç kullanılmayacak) sayfayı. Bu kurala **OPT** ya da Belady'nin **MIN**'i denir. Gerçek bir işletim sistemi geleceği bilmez; OPT bu yüzden kullanılmaz, ölçü olarak kullanılır: hiçbir algoritma bir dizide OPT'den az hata yapamaz.

## OPT hazır

`sayfa.py`'de `opt()` yazılı. Hata olduğunda çerçevedeki her sayfanın bir sonraki kullanımını arar (`next_use`) ve en uzaktakini çıkarır.

## LRU'yu yazın

Geleceği bilemiyorsak geçmişe bakabiliriz: yakın zamanda kullanılan sayfa yine kullanılacaktır. **LRU** (least recently used), en uzun süredir kullanılmayan sayfayı çıkarır.

Python'un `OrderedDict`'i bunu kolaylaştırır: girişleri bir sırayla tutar. Sıranın başı en eski, sonu en yeni olsun:

1. Sayfa sözlükteyse isabettir: `cache.move_to_end(p)` ile en yeni yapın.
2. Değilse hatayı sayın; sözlük doluysa en eskiyi çıkarın: `cache.popitem(last=False)`.
3. Yeni sayfayı ekleyin: `cache[p] = True`.

:::terminal data-title="LRU" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
sayfa.py'deki lru() işlevini yazın: isabette sayfayı en yeni yapın; ıskada hata sayın ve çerçeveler doluysa en uzun süredir kullanılmayanı çıkarın.
```python sayfa.py
from collections import OrderedDict, deque
import math, random


def lru(refs, frames):
    cache, faults = (OrderedDict(), 0)
    # TODO: her p için: isabette en yeni yap; ıskada hata say, doluysa en eski kullanılanı çıkar, yeniyi ekle
    pass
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
```
```python ornekler.py
from sayfa import lru, opt

refs = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
for frames in (3, 4):
    print(f"{frames} çerçeve: OPT {opt(refs, frames)}, LRU {lru(refs, frames)}")
```
```expect
3 çerçeve: OPT 7, LRU 10
4 çerçeve: OPT 6, LRU 8
```
:::

## Ne gördünüz

| Çerçeve | FIFO | LRU | OPT |
|---|---|---|---|
| 3 | 9 | 10 | 7 |
| 4 | 10 | 8 | 6 |

- Bu dizide LRU, 3 çerçevede FIFO'dan bile kötü: dizi 1, 2, 3, 4'ü döngüyle dolaşıyor ve LRU tam gerekecek olanı çıkarıyor.
- 4 çerçevede LRU'nun hatası azaldı; FIFO'daki anomali burada yok.
- OPT ikisinin de altında: geçmişe bakan bir kural, geleceği bilen kuralın ancak yaklaşığıdır.

LRU'nun bir bedeli de var: her başvuruda, isabette bile, sırayı güncellemek gerekir. Sonraki öğreticide bunu ucuzlatan yaklaşımı yazacaksınız.

## Ne öğrendiniz

- OPT gelecekte en geç kullanılacak sayfayı çıkarır; gerçekleştirilemez, ama ölçüdür.
- LRU geçmişi geleceğin tahmini sayar ve en uzun süredir kullanılmayanı çıkarır.
- LRU her başvuruda sırayı günceller; bu her isabette iş demektir.
