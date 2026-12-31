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

## Write Case I

`arc()` follows the paper's Figure 4 line by line. The two lines of Case I are missing: take the page out of the list it is in (`T1` or `T2`), then put it at the newest end of T2 with `T2[x] = True`. The lists are `OrderedDict`s; their ends are the newest.

The workload: a hot set of four pages (1, 2, 3, 4) is read three times, then 12 new pages are scanned once, then the hot set is read three times again. The cache has 6 frames.

:::terminal data-title="ARC" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
In arc(), write Case I: take the page that was hit out of its list and put it at the newest end of T2.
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
            # TODO: Case I (a hit): take the page out of its list and put it at the newest end of T2
            pass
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
```
```python ornekler.py
from sayfa import lru, opt, arc

hot = [1, 2, 3, 4]
refs = hot * 3 + list(range(100, 112)) + hot * 3
print(f"LRU {lru(refs, 6)}, ARC {arc(refs, 6)}, OPT {opt(refs, 6)}")
```
```expect
LRU 20, ARC 16, OPT 16
```
:::

## What you saw

With Case I missing, ARC's result is the same as LRU's, 20 faults: no page moves to T2, and the scan wipes the hot set out of T1. With Case I written, ARC comes down to 16 faults; on this workload OPT also makes 16.

The difference comes from the hot pages moving to T2 when they are read a second time. The scan's pages are read only once, so they stay in T1 and evict one another; the hot set in T2 stays where it is. LRU has a single order, and the scan renews it from end to end.

## What you learned

- ARC keeps pages seen once and pages seen twice in separate lists.
- The ghost lists, which keep the names of evicted pages, set the balance (p) between the two lists.
- Because pages read once cannot evict the frequently used ones, ARC resists scans.

## Sources

- N. Megiddo, D. S. Modha, "ARC: A Self-Tuning, Low Overhead Replacement Cache", USENIX FAST '03, Figure 4; [USENIX PDF](https://www.usenix.org/legacy/events/fast03/tech/full_papers/megiddo/megiddo.pdf).
