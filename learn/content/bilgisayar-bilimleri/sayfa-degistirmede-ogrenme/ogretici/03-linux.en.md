---
title: Two lists and the refault distance in Linux
slug: linux
summary: Build the active and inactive lists Linux keeps for file pages, the evicted page's shadow entry and the refault distance.
time: 25 min
---
A real kernel uses none of the previous course's algorithms as they are. The comment at the top of Linux's `mm/workingset.c` describes how it decides for file pages. In this tutorial you will build a simplified model of it.[1]

## Two lists

According to the comment:

- Per node, two clock lists are kept for file pages: the **inactive** and the **active** list.
- A new page enters at the head of the inactive list; reclaim scans from that list's tail.
- A page accessed multiple times on the inactive list is promoted to the active list.
- When the active list grows too big, pages at its tail are demoted to the inactive list.

Pages read once and left stay in the inactive list and leave from there; frequently used ones are protected in the active list. This gives a scan resistance like ARC's two lists.

## Shadow entry and refault distance

The two lists have a problem: if a new working set does not fit in the inactive list, its pages leave before their second access and never reach the active list. Linux solves this so:

- Every eviction and every activation raises a counter by one (`nonresident_age`).
- In the evicted page's empty slot, the counter's current value (E) is stored: a **shadow entry**.
- When the page comes back and the counter is R, the difference is the **refault distance**: R − E.
- If this distance is no more than the active list's size, the page could have stayed in the cache had all the room been given to it. Linux activates it at once. The condition the comment gives for file pages (without the anon terms): R − E ≤ the active list.

## Write the rule

In `linux2q()`, the lists, the counter and the shadow entries are ready. The activation condition is missing: if `p` is in `shadow`, read and remove its shadow value (`E`) with `.pop(p)` and subtract it from the current `age` (`R`). If that distance is no more than `len(active)` (`<=`), the page goes straight into the active list.

The workload: first 1–5 are read four times and settle in the active list; then seven new pages loop 30 times. The cache has 10 frames; the active list at most 5.

:::terminal data-title="Linux" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
In linux2q(), write the refault distance rule: if a page with a shadow entry has a distance no more than the active list's size, put it straight into the active list.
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
            if len(inactive) + len(active) == c:
                victim, _ = inactive.popitem(last=False) if inactive else active.popitem(last=False)
                shadow[victim] = age
                age += 1
            # TODO: if the page has a shadow entry and its refault distance (age - E) is no more than the active list, put it straight into the active list
            if False:
                active[p] = True
                age += 1
            else:
                inactive[p] = True
        while len(active) > active_max:
            q, _ = active.popitem(last=False)
            inactive[q] = True
    return faults
```
```python ornekler.py
from sayfa import lru, linux2q

# First 1-5 are read four times and settle in the active list; then seven new pages loop 30 times.
refs = list(range(1, 6)) * 4 + list(range(100, 107)) * 30
print(f"Phase change: LRU {lru(refs, 10)}, Linux {linux2q(refs, 10)}")
```
```expect
Phase change: LRU 12, Linux 19
```
:::

## What you saw

With the rule missing, the seven new pages do not fit in the inactive list's five slots: each leaves before it comes a second time, 215 faults. With the rule, returning pages have a short distance, move to the active list and push out the old 1–5: 19 faults.

On this workload LRU does better (12 faults), because seven pages fit in ten frames. The two lists win on scans. When a hot set of six pages is read twice with a 15-page scan in between, in this simulation LRU makes 630 faults, the two lists 485, ARC and OPT 456.

## Limits of the model

- Only file pages; the anon terms of the kernel's condition are left out.
- The comment gives no threshold for "too big"; here the active list holds at most 5 pages.
- Ordered lists stand in for clocks; shadow entries are never removed.

## Multi-generational LRU

Linux's newer Multi-Gen LRU splits pages into **generations** of similar recency.[2] Aging produces young generations; eviction consumes old ones. The document describes the two as a producer-consumer model. Pages accessed several times through file descriptors are split into tiers. A feedback loop modelled after a PID controller watches refaults in the tiers to decide whether anonymous or file pages are evicted.

## What you learned

- Linux keeps file pages in two lists, active and inactive; a second access moves a page to the active list.
- In the evicted page's place a counter value, the shadow entry, is stored.
- If the refault distance is no more than the active list, the page is activated at once; so a new working set does not get stuck.

## Sources

- [1] Linux, header comment of `mm/workingset.c` ([source](https://raw.githubusercontent.com/torvalds/linux/master/mm/workingset.c)): sections "Double CLOCK lists", "Refaulting inactive pages", "Implementation".
- [2] Linux, Multi-Gen LRU design document ([docs.kernel.org](https://docs.kernel.org/next/mm/multigen_lru.html)): "Workflow overview", "Aging", "Eviction".
