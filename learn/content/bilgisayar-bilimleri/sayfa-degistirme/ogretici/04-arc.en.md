---
title: ARC, balancing recency and frequency
slug: arc
summary: Two lists for pages seen once and pages seen at least twice, two histories of evicted names: see how ARC resists a scan.
time: 30 min
---
LRU has a weakness: pages read once and never again (a file read from start to end, say) fill memory and evict the pages used often. **ARC**, proposed by Megiddo and Modha in 2003, splits pages into two lists by recency and by frequency, and sets the balance between them by itself.

## Four lists and a target

For a cache of c frames, ARC keeps four lists and one target size:

- **T1:** pages seen only once recently (in the cache).
- **T2:** pages seen at least twice recently (in the cache).
- **B1, B2:** only the names of pages evicted from T1 and from T2 (not in the cache). They are a "ghost" history.
- **p:** the target size of T1. When a page found in one of the ghost lists is requested, ARC reads it as "I kept that list too short" and moves p that way.

On every reference one of four cases happens:

1. **Case I:** the page is in T1 or T2: a hit. The page moves to the newest end of T2. A page seen a second time thus moves to the "frequent" list.
2. **Case II:** the page is in B1: T1 was too short, p grows; the page goes into T2.
3. **Case III:** the page is in B2: T2 was too short, p shrinks; the page goes into T2.
4. **Case IV:** the page is nowhere: the new page goes into T1; if needed, one of the lists is shortened.

## Trace by hand

On a tiny `c = 2` cache, the string `1, 2, 1, 3, 2, 1, 4, 5, 1` hits all four cases:

:::stepper arc
refs: 1, 2, 1, 3, 2, 1, 4, 5, 1
frames: 2
:::

| Step | Reference | Case | T1 | T2 | B1 | B2 | p |
|---|---|---|---|---|---|---|---|
| 1 | 1 | IV (new) | 1 | – | – | – | 0 |
| 2 | 2 | IV (new) | 1 2 | – | – | – | 0 |
| 3 | 1 | I (hit) | 2 | 1 | – | – | 0 |
| 4 | 3 | IV (new) | 3 | 1 | 2 | – | 0 |
| 5 | 2 | II (B1) | 3 | 2 | – | 1 | 1 |
| 6 | 1 | III (B2) | – | 2 1 | 3 | – | 0 |
| 7 | 4 | IV (new) | 4 | 1 | 3 | 2 | 0 |
| 8 | 5 | IV (new) | 5 | 1 | 4 | 2 | 0 |
| 9 | 1 | I (hit) | 5 | 1 | 4 | 2 | 0 |

Watch three moments:

- **Step 3:** On its second access, `1` moves out of `T1` to the newest end of `T2`.
- **Steps 5–6:** `2` hits in `B1`, raising `p: 0 → 1`; right after, `1` hits in `B2`, pulling `p: 1 → 0`.
- **Steps 7–9 (scan resistance):** The one-time pages `4` and `5` cycle inside `T1` without touching hot `1` in `T2`, so step 9 hits.

## Write Cases I, II and III

In `arc()`, `replace()` and Case IV are already written. When `T1` is non-empty and exceeds `p` (or `len(T1) == p` if `x` came from `B2`), `replace(x)` evicts the oldest page from `T1` to `B1`; otherwise it evicts the oldest from `T2` to `B2`. Fill in the three core rules:

- **Case I (`x in T1 or x in T2`):** remove the page from the list it is in and place it at the newest end of `T2` (`T2[x] = True`).
- **Case II (`x in B1`):** T1 was too short, so `p` grows. The step is `1` if `len(B1) >= len(B2)`, otherwise `len(B2) / len(B1)`. Raise `p` by that step, capped at `c` (`min`).
- **Case III (`x in B2`):** T2 was too short, so `p` shrinks. The step is `1` if `len(B2) >= len(B1)`, otherwise `len(B1) / len(B2)`. Lower `p` by that step, floored at `0` (`max`).

The workload has three parts (cache of 6 frames):

1. A hot set of four pages (1–4) is read three times (settles in `T2`).
2. Then two different six-page loops (20–25 and 30–35) are read three times each; they hit `B1` and push `p` up.
3. Finally a new four-page hot set (40–43) alternates with five scans of ten new pages each; during the scans, `B2` hits pull `p` back down to protect the hot set.

:::terminal data-title="ARC" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
In arc(), write Case I (promote a hit to T2), Case II (raise p on a B1 hit) and Case III (lower p on a B2 hit).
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
            # TODO: Case I (hit): remove the page from its list and place it at the newest end of T2
            pass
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
:::hint Hint 1
In Case I the page is in either `T1` or `T2`: pop it from whichever list holds it and insert `T2[x] = True` at the newest end of `T2`.
:::

:::hint Hint 2
Case II (`x in B1`): raise `p` with `min(p + step, c)` where `step` is `1` if `len(B1) >= len(B2)` else `len(B2) / len(B1)`. Case III (`x in B2`): lower symmetrically with `max(p - step, 0)`.
:::

:::hint Solution
```python
# Case I:
(T1 if x in T1 else T2).pop(x)
T2[x] = True

# Case II (if x in B1:):
p = min(p + (1 if len(B1) >= len(B2) else len(B2) / len(B1)), c)

# Case III (elif x in B2:):
p = max(p - (1 if len(B2) >= len(B1) else len(B1) / len(B2)), 0)
```
:::

## What you saw

| Rule | Faults |
|---|---|
| LRU | 90 |
| ARC (Case I missing) | 90 |
| ARC (`p` never adapted) | 86 |
| ARC (only Case II written) | 135 |
| ARC (Cases I, II and III written) | 80 |
| OPT | 70 |

- With Case I missing, no page ever moves to `T2`; ARC falls back to LRU (90 faults).
- With Cases II and III missing, `p` stays at `0` from start to end: 86 faults.
- With only Case II written, `B1` hits push `p` up to `6`, and because `B2` hits never pull it back down, the scans wipe the hot set out of `T2`: 135 faults, worse than LRU.
- With all three rules in place, `p` rises to `6` for the six-page loops and drops back to `1` during the scans; the hot set `40..43` survives in `T2`, bringing ARC down to 80 faults (LRU 90, OPT 70).

## What you learned

- ARC keeps pages seen once and pages seen twice in separate lists.
- The ghost lists, which keep the names of evicted pages, set the balance (p) between the two lists.
- Because pages read once cannot evict the frequently used ones, ARC resists scans.

## Sources

- N. Megiddo, D. S. Modha, "ARC: A Self-Tuning, Low Overhead Replacement Cache", USENIX FAST '03, Figure 4; [USENIX PDF](https://www.usenix.org/legacy/events/fast03/tech/full_papers/megiddo/megiddo.pdf).
