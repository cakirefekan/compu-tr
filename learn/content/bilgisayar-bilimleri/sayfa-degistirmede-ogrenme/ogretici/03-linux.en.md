---
title: Two lists and the refault distance in Linux
slug: linux
summary: Trace and build the active and inactive lists Linux keeps for file pages, the evicted page's shadow entry and the refault distance.
time: 25 min
---
A real kernel uses none of the previous course's algorithms as they are. The comment at the top of Linux's `mm/workingset.c` describes how it decides for file pages. In this tutorial you will trace a simplified model of it by hand, then build it.[1]

## Two lists

The Linux kernel manages file pages with these rules:

- Per node, two clock lists are kept for file pages: the **inactive** and the **active** list.
- A new page enters at the newest end of the inactive list; reclaim scans from its oldest end.
- A page accessed multiple times on the inactive list is promoted to the active list.
- When the active list grows too big, pages at its tail are demoted to the inactive list.

Pages read once and left stay in the inactive list and leave from there; frequently used ones are protected in the active list. This gives a scan resistance like ARC's two lists.

## Shadow entry and refault distance

The two lists have a problem: if a new working set does not fit in the inactive list, its pages leave before their second access and never reach the active list. Linux solves this so:

- Every eviction and every activation raises a counter by one (`nonresident_age`).
- In the evicted page's empty slot, the counter's current value (E) is stored: a **shadow entry**.
- When the page comes back and the counter is R, the difference is the **refault distance**: R − E.
- If this distance is no more than the active list's size, the page could have stayed in the cache had all the room been given to it. Linux activates it at once. The activation condition for file pages (without the anon terms): R − E ≤ the active list.

## Trace by hand

On a tiny `c = 4`, `active_max = 2` cache, follow `1, 2, 1, 2, 3, 4, 5, 3, 4, 5`:

:::stepper linux
refs: 1, 2, 1, 2, 3, 4, 5, 3, 4, 5
frames: 4
active: 2
:::

| Step | Reference | `inactive` | `active` | `shadow` (`page:E`) | `age` | What happened |
|---|---|---|---|---|---|---|
| 1–2 | 1, 2 | `1 2` | – | – | 0 | cold load |
| 3–4 | 1, 2 | – | `1 2` | – | 2 | 2nd access → `active` |
| 5–6 | 3, 4 | `3 4` | `1 2` | – | 2 | new set in `inactive` |
| 7 | 5 | `4 5` | `1 2` | `3:2` | 3 | evicted `3` (`E=2`) |
| 8 | 3 | `5 1` | `2 3` | `4:3` | 5 | evicted `4` (`E=3`); `3` has `R−E = 4−2 = 2 ≤ 2` → `active`! `1` demoted |
| 9 | 4 | `1 4` | `2 3` | `5:5` | 6 | evicted `5` (`E=5`); `4` has `R−E = 6−3 = 3 > 2` → `inactive` |
| 10 | 5 | `4 2` | `3 5` | `1:6` | 8 | evicted `1` (`E=6`); `5` has `R−E = 7−5 = 2 ≤ 2` → `active`! `2` demoted |

At step 8 (`3`) and step 10 (`5`), the distance is `2 ≤ len(active)`, so both jump straight into `active` and push old `1, 2` down. At step 9, `4`'s distance is `3 > 2`, so it waits in `inactive`.

## Write the miss branch and rebalancing

In `linux2q()`, the `active` and `inactive` hit paths are ready (in `OrderedDict`, the end is newest and the front is oldest). Fill in the miss (`else:`) branch and the active-list rebalancing:

1. **If full (`len(inactive) + len(active) == c`):** evict the oldest from `inactive` if non-empty, otherwise from `active` (`popitem(last=False)`); record `shadow[victim] = age` and increment `age` by `1`.
2. **Shadow check:** if `p` is in `shadow`, read and remove `E` with `.pop(p)`. If `age - E <= len(active)`, place `p` straight into `active` and increment `age` by `1`; otherwise place it in `inactive`.
3. **Rebalance:** while `len(active) > active_max`, pop the oldest from `active` and append it to `inactive`.

:::terminal data-title="Linux" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
In linux2q(), write the miss branch (eviction, shadow entry, refault distance rule) and the active_max rebalancing.
```python sayfa.py
from collections import OrderedDict, deque
import math, random


def lru(refs, frames):
    cache, faults = OrderedDict(), 0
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
    cache, faults = set(), 0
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
            cache.discard(max(sorted(cache), key=next_use))   # eşitlikte küçük numara: sonuç her seferinde aynı
        cache.add(p)
    return faults


def arc(refs, c):
    T1, T2, B1, B2 = OrderedDict(), OrderedDict(), OrderedDict(), OrderedDict()   # sonda MRU, başta LRU
    p, faults = 0.0, 0

    def replace(x):
        nonlocal T1, T2
        if T1 and (len(T1) > p or (x in B2 and len(T1) == p)):
            y, _ = T1.popitem(last=False); B1[y] = True
        else:
            y, _ = T2.popitem(last=False); B2[y] = True

    for x in refs:
        if x in T1 or x in T2:                                   # Durum I: isabet
            (T1 if x in T1 else T2).pop(x); T2[x] = True
            continue
        faults += 1
        if x in B1:                                              # Durum II
            p = min(p + (1 if len(B1) >= len(B2) else len(B2) / len(B1)), c)
            replace(x); B1.pop(x); T2[x] = True
        elif x in B2:                                            # Durum III
            p = max(p - (1 if len(B2) >= len(B1) else len(B1) / len(B2)), 0)
            replace(x); B2.pop(x); T2[x] = True
        else:                                                    # Durum IV
            if len(T1) + len(B1) == c:                           # A
                if len(T1) < c:
                    B1.popitem(last=False); replace(x)
                else:
                    T1.popitem(last=False)
            elif len(T1) + len(B1) < c:                          # B
                total = len(T1) + len(T2) + len(B1) + len(B2)
                if total >= c:
                    if total == 2 * c:
                        B2.popitem(last=False)
                    replace(x)
            T1[x] = True
    return faults


def linux2q(refs, c, active_max=None):
    if active_max is None:
        active_max = c // 2
    inactive, active, shadow = (OrderedDict(), OrderedDict(), {})
    age, faults = (0, 0)
    for p in refs:
        if p in active:
            active.move_to_end(p)
            continue
        if p in inactive:
            del inactive[p]
            active[p] = True
            age += 1
        else:
            faults += 1
            # TODO: if full evict and store shadow entry; if refault distance <= len(active) put p in active else inactive;
            # then while len(active) > active_max demote the oldest from active to inactive
            pass
    return faults
```
```python ornekler.py
from sayfa import lru, arc, opt, linux2q

# 1. Phase change: 1-5 settle in active, then seven new pages loop 30 times.
refs = list(range(1, 6)) * 4 + list(range(100, 107)) * 30
print(f"Phase change: LRU {lru(refs, 10)}, Linux {linux2q(refs, 10)}")

# 2. Scan: a six-page hot set read twice alternates with 15 one-time pages (30 rounds).
scan, nxt = [], 100
for _ in range(30):
    scan += list(range(1, 7)) * 2 + list(range(nxt, nxt + 15))
    nxt += 15
print(f"Scan: LRU {lru(scan, 10)}, Linux {linux2q(scan, 10)}, ARC {arc(scan, 10)}, OPT {opt(scan, 10)}")
```
```expect
Phase change: LRU 12, Linux 19
Scan: LRU 630, Linux 485, ARC 456, OPT 456
```
:::
:::hint Hint 1
If full, evict with `inactive.popitem(last=False)` if `inactive` is non-empty (else from `active`), store `shadow[victim] = age`, and increment `age`.
:::

:::hint Hint 2
If `p in shadow and age - shadow.pop(p) <= len(active):`, insert `active[p] = True` and increment `age`; otherwise insert `inactive[p] = True`. Finally demote from `active` to `inactive` while `len(active) > active_max`.
:::

:::hint Solution
```python
if len(inactive) + len(active) == c:
    victim, _ = inactive.popitem(last=False) if inactive else active.popitem(last=False)
    shadow[victim] = age
    age += 1
if p in shadow and age - shadow.pop(p) <= len(active):
    active[p] = True
    age += 1
else:
    inactive[p] = True
while len(active) > active_max:
    q, _ = active.popitem(last=False)
    inactive[q] = True
```
:::

## What you saw

- **Phase change:** Without the rule, the seven new pages do not fit in the inactive list's five slots (215 faults). With it, returning pages with a short distance move straight into `active` and push out old `1–5`: **19 faults**. LRU does better here (`12`), because seven pages fit in ten frames.
- **Scan:** Where the two lists shine is on scans. With a six-page hot set interrupted by 15 one-time pages, LRU makes **630** faults, Linux's two lists **485**, ARC and OPT **456**.

## Limits of the model

- Only file pages; the anon terms of the kernel's condition are left out.
- The comment gives no threshold for "too big"; here the active list holds at most 5 pages.
- Ordered lists stand in for clocks; shadow entries are never removed.

## Multi-generational LRU

Linux's newer Multi-Gen LRU splits pages into **generations** of similar recency.[2] Aging produces young generations; eviction consumes old ones. The document describes the two as a producer-consumer model. Pages accessed several times through file descriptors are split into tiers. A feedback loop modelled after a PID controller watches refaults in the tiers to decide whether anonymous or file pages are evicted.

## What you learned

- Linux keeps file pages in two lists, active and inactive; a second access moves a page to the active list.
- In the evicted page's place a counter value, the shadow entry, is stored.
- If the refault distance is no more than the active list, the page is activated at once; so a new working set does not get stuck, and scans cost far fewer faults than LRU.

## Sources

- [1] Linux, header comment of `mm/workingset.c` ([source](https://raw.githubusercontent.com/torvalds/linux/master/mm/workingset.c)): sections "Double CLOCK lists", "Refaulting inactive pages", "Implementation".
- [2] Linux, Multi-Gen LRU design document ([docs.kernel.org](https://docs.kernel.org/next/mm/multigen_lru.html)): "Workflow overview", "Aging", "Eviction".
