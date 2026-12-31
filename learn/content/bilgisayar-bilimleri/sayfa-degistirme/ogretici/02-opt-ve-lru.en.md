---
title: The best rule, OPT, and LRU
slug: opt-and-lru
summary: Take OPT, which knows the future, as the yardstick; write LRU, which looks at the past, and see how close it gets.
time: 20 min
---
Which page is best to evict? If we knew the future the answer would be easy: the one that **will be used furthest in the future** (or never). This rule is called **OPT**, or Belady's **MIN**. A real operating system does not know the future, so OPT is not used as a policy but as a yardstick: on a given string, no algorithm can make fewer faults than OPT.

## OPT is ready

`opt()` is written in `sayfa.py`. On a fault it looks for the next use of every page in the frames (`next_use`) and evicts the furthest one.

## Trace by hand

If we cannot know the future, we can look at the past: a page used recently will be used again. **LRU** (least recently used) evicts the page that has gone unused the longest. Follow LRU and OPT side by side on the Belady string (`1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5`) with 3 frames:

:::stepper opt-lru
refs: 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5
frames: 3
:::

| Step | Reference | LRU frames (oldest first) | LRU | OPT frames | OPT |
|---|---|---|---|---|---|
| 1 | 1 | 1 | **fault** | 1 | **fault** |
| 2 | 2 | 1 2 | **fault** | 1 2 | **fault** |
| 3 | 3 | 1 2 3 | **fault** | 1 2 3 | **fault** |
| 4 | 4 | 2 3 4 | **fault** (evicted: 1) | 1 2 4 | **fault** (evicted: 3) |
| 5 | 1 | 3 4 1 | **fault** (evicted: 2) | 1 2 4 | hit |
| 6 | 2 | 4 1 2 | **fault** (evicted: 3) | 1 2 4 | hit |
| 7 | 5 | 1 2 5 | **fault** (evicted: 4) | 1 2 5 | **fault** (evicted: 4) |
| 8 | 1 | 2 5 1 | hit | 1 2 5 | hit |
| 9 | 2 | 5 1 2 | hit | 1 2 5 | hit |
| 10 | 3 | 1 2 3 | **fault** (evicted: 5) | 2 3 5 | **fault** (evicted: 1) |
| 11 | 4 | 2 3 4 | **fault** (evicted: 1) | 3 4 5 | **fault** (evicted: 2) |
| 12 | 5 | 3 4 5 | **fault** (evicted: 2) | 3 4 5 | hit |

Two moments explain the gap:

- **Step 4:** OPT looks ahead, sees `3` will not be needed until step 10, and keeps `1` and `2`, saving two faults at steps 5 and 6.
- **Step 10:** OPT evicts `1` (never used again) and keeps `5` for step 12; LRU evicts `5` because it looks oldest.

## Write LRU

Python's `OrderedDict` keeps its entries in an order. Let the front be the oldest and the end the newest:

1. If the page is in the dictionary, it is a hit: move it to the newest end with `move_to_end` and continue.
2. If not, count the fault; if the dictionary already holds `frames` entries, evict the oldest with `popitem(last=False)`.
3. Insert the new page at the newest end.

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

belady = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
for frames in (3, 4):
    print(f"Belady ({frames} frames): OPT {opt(belady, frames)}, LRU {lru(belady, frames)}")

scan = [1, 2, 3] * 2 + [10, 11, 12, 13] + [1, 2, 3]
print(f"Scan (4 frames): OPT {opt(scan, 4)}, LRU {lru(scan, 4)}")
```
```expect
Belady (3 frames): OPT 7, LRU 10
Belady (4 frames): OPT 6, LRU 8
Scan (4 frames): OPT 7, LRU 10
```
:::
:::hint Hint 1
If `p in cache`, it is a hit: refresh its position with `move_to_end` and `continue` to the next reference.
:::

:::hint Hint 2
On a miss, increment `faults`. If `len(cache) == frames`, remove the oldest entry with `cache.popitem(last=False)`; then insert `cache[p] = True` at the newest end.
:::

:::hint Solution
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

## What you saw

| Workload | Frames | FIFO | LRU | OPT |
|---|---|---|---|---|
| Belady | 3 | 9 | 10 | 7 |
| Belady | 4 | 10 | 8 | 6 |
| Scan | 4 | 10 | 10 | 7 |

- On the Belady string, LRU is even worse than FIFO at 3 frames; at 4 frames its faults drop (`10 → 8`), with no anomaly.
- **Scan (4 frames):** The one-time pages `10, 11, 12, 13` wipe out the hot set `1, 2, 3`; LRU makes `10` faults against OPT's `7`. The ARC tutorial solves this weakness.
- OPT stays below every other rule: looking at the past can only approximate knowing the future.

LRU has a cost too: on every reference, even a hit, the order has to be updated. In the next tutorial you will write the approximation that makes this cheap.

## What you learned

- OPT evicts the page used furthest in the future; it cannot be built, but it is the yardstick.
- LRU takes the past as a guess of the future and evicts the page unused the longest.
- LRU updates the order on every reference, which means work on every hit.
