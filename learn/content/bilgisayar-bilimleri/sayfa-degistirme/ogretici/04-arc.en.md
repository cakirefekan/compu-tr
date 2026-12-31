---
title: ARC, balancing recency and frequency
slug: arc
summary: Two lists for pages seen once and pages seen at least twice, two histories of evicted names: see how ARC resists a scan.
time: 30 min
---
LRU has a weakness: pages read once and never again (a file read from start to end, say) fill memory and evict the pages used often. **ARC**, proposed by Megiddo and Modha in 2003, splits pages into two lists by recency and by frequency, and sets the balance between them by itself.

## Four lists and a target

For a cache of c frames, ARC uses the scheme of the paper's Figure 4:

- **T1:** pages seen only once recently (in the cache).
- **T2:** pages seen at least twice recently (in the cache).
- **B1, B2:** only the names of pages evicted from T1 and from T2 (not in the cache). They are a "ghost" history.
- **p:** the target size of T1. When a page found in one of the ghost lists is requested, ARC reads it as "I kept that list too short" and moves p that way.

On every reference one of four cases happens:

1. **Case I:** the page is in T1 or T2: a hit. The page moves to the newest end of T2. A page seen a second time thus moves to the "frequent" list.
2. **Case II:** the page is in B1: T1 was too short, p grows; the page goes into T2.
3. **Case III:** the page is in B2: T2 was too short, p shrinks; the page goes into T2.
4. **Case IV:** the page is nowhere: the new page goes into T1; if needed, one of the lists is shortened.

## Write the adaptation of p

`arc()` follows the paper's Figure 4; Case I (moving a hit to the newest end of T2) is already written. What is missing is updating the target size `p` on hits in the two ghost lists:

- **Case II (`x in B1`):** T1 was too short, so `p` grows. The step is `1` if `len(B1) >= len(B2)`, otherwise `len(B2) / len(B1)`. Raise `p` by that step, capped at `c` (`min`).
- **Case III (`x in B2`):** T2 was too short, so `p` shrinks. The step is `1` if `len(B2) >= len(B1)`, otherwise `len(B1) / len(B2)`. Lower `p` by that step, floored at `0` (`max`).

The workload has three parts (cache of 6 frames):

1. A hot set of four pages (1–4) is read three times (settles in `T2`).
2. Then two different six-page loops (20–25 and 30–35) are read three times each; they hit `B1` and push `p` up.
3. Finally a new four-page hot set (40–43) alternates with five scans of ten new pages each; during the scans, `B2` hits pull `p` back down to protect the hot set.

:::terminal data-title="ARC" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
In arc(), write the p updates in Case II and Case III: raise p up to c on a B1 hit, lower p down to 0 on a B2 hit.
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
            (T1 if x in T1 else T2).pop(x)
            T2[x] = True
            continue
        faults += 1
        if x in B1:
            # TODO: Case II (B1 hit): raise p up to c
            replace(x)
            B1.pop(x)
            T2[x] = True
        elif x in B2:
            # TODO: Case III (B2 hit): lower p down to 0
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

## What you saw

| Rule | Faults |
|---|---|
| LRU | 90 |
| ARC (`p` never adapted) | 86 |
| ARC (only Case II written) | 135 |
| ARC (Case II and III written) | 80 |
| OPT | 70 |

- With both updates missing, `p` stays at `0` from start to end: 86 faults.
- With only Case II written, `B1` hits push `p` up to `6`, and because `B2` hits never pull it back down, the scans wipe the hot set out of `T2`: 135 faults, worse than LRU.
- With both rules in place, `p` rises to `6` for the six-page loops and drops back to `1` during the scans; the hot set `40..43` survives in `T2`, bringing ARC down to 80 faults (LRU 90, OPT 70).

## What you learned

- ARC keeps pages seen once and pages seen twice in separate lists.
- The ghost lists, which keep the names of evicted pages, set the balance (p) between the two lists.
- Because pages read once cannot evict the frequently used ones, ARC resists scans.

## Sources

- N. Megiddo, D. S. Modha, "ARC: A Self-Tuning, Low Overhead Replacement Cache", USENIX FAST '03, Figure 4; [USENIX PDF](https://www.usenix.org/legacy/events/fast03/tech/full_papers/megiddo/megiddo.pdf).
