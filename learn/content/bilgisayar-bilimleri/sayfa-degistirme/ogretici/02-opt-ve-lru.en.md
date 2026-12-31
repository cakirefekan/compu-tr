---
title: The best rule, OPT, and LRU
slug: opt-and-lru
summary: Take OPT, which knows the future, as the yardstick; write LRU, which looks at the past, and see how close it gets.
time: 20 min
---
Which page is best to evict? If we knew the future the answer would be easy: the one that **will be used furthest in the future** (or never). This rule is called **OPT**, or Belady's **MIN**. A real operating system does not know the future, so OPT is not used as a policy but as a yardstick: on a given string, no algorithm can make fewer faults than OPT.

## OPT is ready

`opt()` is written in `sayfa.py`. On a fault it looks for the next use of every page in the frames (`next_use`) and evicts the furthest one.

## Write LRU

If we cannot know the future, we can look at the past: a page used recently will be used again. **LRU** (least recently used) evicts the page that has gone unused the longest.

Python's `OrderedDict` makes this easy: it keeps its entries in an order. Let the front be the oldest and the end the newest:

1. If the page is in the dictionary, it is a hit: make it the newest with `cache.move_to_end(p)`.
2. If not, count the fault; if the dictionary is full, evict the oldest: `cache.popitem(last=False)`.
3. Add the new page: `cache[p] = True`.

:::terminal data-title="LRU" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
Write lru() in sayfa.py: on a hit make the page the newest; on a miss count a fault and, when the frames are full, evict the least recently used.
```python sayfa.py
from collections import OrderedDict, deque
import math, random


def lru(refs, frames):
    cache, faults = (OrderedDict(), 0)
    # TODO: for each p: on a hit make it the newest; on a miss count a fault, evict the least recently used if full, add the new one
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
    print(f"{frames} frames: OPT {opt(refs, frames)}, LRU {lru(refs, frames)}")
```
```expect
3 frames: OPT 7, LRU 10
4 frames: OPT 6, LRU 8
```
:::

## What you saw

| Frames | FIFO | LRU | OPT |
|---|---|---|---|
| 3 | 9 | 10 | 7 |
| 4 | 10 | 8 | 6 |

- On this string, with 3 frames LRU is even worse than FIFO: the string loops over 1, 2, 3, 4, and LRU evicts exactly the one that will be needed.
- With 4 frames LRU makes fewer faults; FIFO's anomaly is not here.
- OPT is below both: a rule that looks at the past can only approximate the rule that knows the future.

LRU has a cost too: on every reference, even a hit, the order has to be updated. In the next tutorial you will write the approximation that makes this cheap.

## What you learned

- OPT evicts the page used furthest in the future; it cannot be built, but it is the yardstick.
- LRU takes the past as a guess of the future and evicts the page unused the longest.
- LRU updates the order on every reference, which means work on every hit.
