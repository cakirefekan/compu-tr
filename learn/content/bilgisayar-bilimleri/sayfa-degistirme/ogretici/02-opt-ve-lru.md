---
title: En iyi kural OPT, ve LRU
summary: Geleceği bilen OPT'yi ölçü alın; geçmişe bakan LRU'yu yazıp ona ne kadar yaklaştığını görün.
time: 20 dk
---
Hangi sayfayı çıkarmak en iyisidir? Geleceği bilseydik yanıt kolay olurdu: **gelecekte en geç kullanılacak** (ya da hiç kullanılmayacak) sayfayı. Bu kurala **OPT** ya da Belady'nin **MIN**'i denir. Gerçek bir işletim sistemi geleceği bilmez; OPT bu yüzden kullanılmaz, ölçü olarak kullanılır: hiçbir algoritma bir dizide OPT'den az hata yapamaz.

## OPT hazır

`sayfa.py`'de `opt()` yazılı. Hata olduğunda çerçevedeki her sayfanın bir sonraki kullanımını arar (`next_use`) ve en uzaktakini çıkarır.

## Elle takip

Geleceği bilemiyorsak geçmişe bakabiliriz: yakın zamanda kullanılan sayfa yine kullanılacaktır. **LRU** (least recently used), en uzun süredir kullanılmayan sayfayı çıkarır. Belady dizisinde (`1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5`) 3 çerçeveyle LRU ve OPT'yi yan yana izleyelim:

:::stepper opt-lru
refs: 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5
frames: 3
:::

| Adım | Başvuru | LRU çerçeveler (eskiden yeniye) | LRU | OPT çerçeveler | OPT |
|---|---|---|---|---|---|
| 1 | 1 | 1 | **hata** | 1 | **hata** |
| 2 | 2 | 1 2 | **hata** | 1 2 | **hata** |
| 3 | 3 | 1 2 3 | **hata** | 1 2 3 | **hata** |
| 4 | 4 | 2 3 4 | **hata** (çıkan: 1) | 1 2 4 | **hata** (çıkan: 3) |
| 5 | 1 | 3 4 1 | **hata** (çıkan: 2) | 1 2 4 | isabet |
| 6 | 2 | 4 1 2 | **hata** (çıkan: 3) | 1 2 4 | isabet |
| 7 | 5 | 1 2 5 | **hata** (çıkan: 4) | 1 2 5 | **hata** (çıkan: 4) |
| 8 | 1 | 2 5 1 | isabet | 1 2 5 | isabet |
| 9 | 2 | 5 1 2 | isabet | 1 2 5 | isabet |
| 10 | 3 | 1 2 3 | **hata** (çıkan: 5) | 2 3 5 | **hata** (çıkan: 1) |
| 11 | 4 | 2 3 4 | **hata** (çıkan: 1) | 3 4 5 | **hata** (çıkan: 2) |
| 12 | 5 | 3 4 5 | **hata** (çıkan: 2) | 3 4 5 | isabet |

İki kritik an farkı açıklıyor:

- **Adım 4:** OPT ileriye bakıp `3`'ün ancak 10. adımda gerekeceğini görür; `1` ve `2`'yi koruduğu için 5. ve 6. adımlarda iki hata kurtarır.
- **Adım 10:** OPT bir daha hiç gerekmeyecek `1`'i çıkarıp `5`'i saklar (12. adım isabet); LRU ise en eski gördüğü `5`'i çıkarır.

## LRU'yu yazın

Python'un `OrderedDict`'i girişleri bir sırayla tutar. Sıranın başı en eski, sonu en yeni olsun:

1. Sayfa sözlükteyse isabettir: `move_to_end` ile en yeni uca taşıyın ve geçin.
2. Değilse hatayı sayın; sözlük `frames` kadar doluysa `popitem(last=False)` ile en eski sayfayı çıkarın.
3. Yeni sayfayı sözlüğün sonuna ekleyin.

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

belady = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
for frames in (3, 4):
    print(f"Belady ({frames} çerçeve): OPT {opt(belady, frames)}, LRU {lru(belady, frames)}")

tarama = [1, 2, 3] * 2 + [10, 11, 12, 13] + [1, 2, 3]
print(f"Tarama (4 çerçeve): OPT {opt(tarama, 4)}, LRU {lru(tarama, 4)}")
```
```expect
Belady (3 çerçeve): OPT 7, LRU 10
Belady (4 çerçeve): OPT 6, LRU 8
Tarama (4 çerçeve): OPT 7, LRU 10
```
:::
:::hint İpucu 1
`p in cache` ise isabettir: `cache`'te sırayı yenileyip (`move_to_end`) `continue` ile sonraki başvuruya geçin.
:::

:::hint İpucu 2
Iska olduğunda `faults += 1`. `len(cache) == frames` ise `cache.popitem(last=False)` ile baştaki (en eski) sayfayı silin; ardından `cache[p] = True` ile yeni sayfayı sona ekleyin.
:::

:::hint Çözüm
```python
for p in refs:
    if p in cache:
        cache.move_to_end(p)
        continue
    faults += 1
    if len(cache) == frames:
        cache.popitem(last=False)
    cache[p] = True
```
:::

## Ne gördünüz

| İş yükü | Çerçeve | FIFO | LRU | OPT |
|---|---|---|---|---|
| Belady | 3 | 9 | 10 | 7 |
| Belady | 4 | 10 | 8 | 6 |
| Tarama | 4 | 10 | 10 | 7 |

- Belady dizisinde LRU, 3 çerçevede FIFO'dan bile kötü; 4 çerçevede hatası azaldı (`10 → 8`), FIFO'daki anomali burada yok.
- **Tarama (4 çerçeve):** Tek seferlik `10, 11, 12, 13` sayfaları sıcak `1, 2, 3`'ü önbellekten tamamen siler; LRU `10`, OPT `7` hata yapar. Bu zayıflık ARC öğreticisinde çözülecek.
- OPT bütün testlerde en alttadır: geçmişe bakan kural, geleceği bilen kuralın ancak yaklaşığıdır.

LRU'nun bir bedeli de var: her başvuruda, isabette bile, sırayı güncellemek gerekir. Sonraki öğreticide bunu ucuzlatan yaklaşımı yazacaksınız.

## Ne öğrendiniz

- OPT gelecekte en geç kullanılacak sayfayı çıkarır; gerçekleştirilemez, ama ölçüdür.
- LRU geçmişi geleceğin tahmini sayar ve en uzun süredir kullanılmayanı çıkarır.
- LRU her başvuruda sırayı günceller; bu her isabette iş demektir.
