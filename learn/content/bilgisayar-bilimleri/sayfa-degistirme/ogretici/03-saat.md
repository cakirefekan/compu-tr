---
title: Saat, LRU'ya ucuz bir yaklaşım
summary: Her sayfaya bir kullanım biti, çerçevelerin etrafında dönen bir ibre: Multics'in ikinci şans algoritmasını yazın.
time: 20 dk
---
LRU her başvuruda sırayı günceller. Corbató, Multics için geliştirilen algoritmayı "FIFO'nun uygulama kolaylığı ve düşük maliyetinde, LRU'nun bir yaklaşığı" diye anlatır. Bugün **Saat** (clock) ya da **ikinci şans** diye bilinen bu algoritmayı yazacaksınız.

## Nasıl çalışır

Corbató'nun anlattığı düzen:

- Her sayfanın sayfa tablosunda bir **kullanım biti** vardır; sayfaya her başvuruda donanım bu biti 1 yapar.
- Çerçeveler dairesel bir listededir; bir **ibre** sırayla bunları gezer.
- Yeni bir sayfaya yer gerekince ibre baktığı sayfanın bitine bakar: 1 ise sayfayı tutar, 0 ise onu çıkarır. Her iki durumda bit sıfırlanır ve ibre ilerler.

İsabet hiçbir listeyi değiştirmez, yalnız bir biti 1 yapar; LRU'nun her başvurudaki işinden kurtulmanın yolu budur. Biti 1 olan sayfa bir tur daha kalır: ikinci şansını almış olur.

## Saat'i yazın

`clock()`'ta `slots` çerçeveleri, `bits` kullanım bitlerini, `hand` ibrenin yerini tutar. Boş çerçeve varken ibreyi beklemeye gerek yok; eksik olan, çerçeveler doluyken ibrenin biti 1 olanları geçtiği döngü:

```python
while bits[hand]:
    ...
```

Döngünün içinde biti sıfırlayın ve ibreyi bir ilerletin (`(hand + 1) % frames`). Döngü bitince ibre biti 0 olan sayfanın üstündedir; kodun geri kalanı onu çıkarır.

:::terminal data-title="Saat" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
clock() işlevinde ibrenin döngüsünü yazın: ibre biti 1 olan sayfanın üstündeyken bitini sıfırlasın ve ilerlesin.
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
            # TODO: ibre biti 1 olan sayfayı geçerken bitini sıfırlasın ve ilerlesin
            i = hand
            del where[slots[i]]
            hand = (hand + 1) % frames
        slots[i], bits[i], where[p] = (p, 1, i)
    return faults
```
```python ornekler.py
from sayfa import fifo, lru, clock

refs = [1, 1, 2, 3, 4, 2, 1, 2]
print(f"FIFO {fifo(refs, 3)}, Saat {clock(refs, 3)}, LRU {lru(refs, 3)}")
```
```expect
FIFO 6, Saat 5, LRU 5
```
:::

## Ne gördünüz

Bu kısa dizide Saat, FIFO'dan bir hata az yaptı ve LRU kadar iyi oldu. Fark, 2'nin yeniden kullanılmasında: FIFO 2'yi giriş sırasına göre çıkarır, Saat ise biti 1 olduğu için ona ikinci şans verir.

Corbató aynı ailede k = 0'ın FIFO olduğunu, k büyüdükçe algoritmanın LRU'ya yaklaştığını, Multics'in k = 1 kullandığını yazar. Bu öğreticide yazdığınız k = 1'dir.

## Ne öğrendiniz

- Saat, her sayfaya bir kullanım biti ve dairesel listede dönen bir ibreyle LRU'ya yaklaşır.
- İsabette yalnız bit değişir; liste değişmez.
- Biti 1 olan sayfa ibre geçerken bir tur daha kalır.

## Kaynaklar

- F. J. Corbató, "A Paging Experiment with the Multics System", "The Multics Paging Algorithm" bölümü; [Multicians kopyası](https://multicians.org/paging-experiment.pdf).
