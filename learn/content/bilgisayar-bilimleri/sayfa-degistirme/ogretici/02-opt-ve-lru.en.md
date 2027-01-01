---
title: The best rule, OPT, and LRU
slug: opt-and-lru
summary: Take OPT, which knows the future, as the yardstick; write LRU, which looks at the past, and see how close it gets.
time: 20 min
---
In the previous tutorial we saw why FIFO fails: even if a page was just used, FIFO threw it out simply because it arrived first. In an ideal world, if we had a **crystal ball**, which page would we evict?

The intuitive answer: the page that **will be used furthest in the future** (or never again). This rule is called **OPT** (or Belady's **MIN**). A real operating system cannot see the future, so OPT is never deployed — it serves as a **yardstick (lower bound)**: no algorithm can make fewer faults than OPT on the same string.

## Looking at the past: LRU

If we cannot see the future, our best clue is the past: *a page used a moment ago will probably be used again soon.* **LRU** (*least recently used*) applies that idea directly:

- On a **hit**, move the page to the "most recently used" end (the back of the order).
- On a **fault** when frames are full, evict the page that has gone unused the longest (the front of the order).

### Symbols and variables

- **`OPT` (`MIN`):** ideal rule that evicts the page needed furthest in the future (or never again); impossible to build online, so it serves as the lower-bound yardstick.
- **`LRU`:** *Least Recently Used* — evicts the page that has gone unused for the longest time, betting that recent history mirrors the near future.
- **`refs`:** list of page numbers requested in order (the reference string).
- **`frames`:** number of memory frames — the maximum number of pages held in RAM at once.
- **`p`:** the page number requested at the current step of the loop.
- **`cache`:** `OrderedDict` storing loaded pages by recency: the left end (`last=False`) is oldest and evicted first, while the right end (`move_to_end`) is freshest.
- **`faults`:** total page faults (misses); lower is better.
- **`OrderedDict`:** Python dictionary that preserves insertion and move order; `move_to_end(p)` and `popitem(last=False)` both run in `O(1)` time.
- **`last=False`:** option in `cache.popitem(last=False)` that pops from the front (oldest / least recently used) instead of the back (newest).
- **`O(1)`:** constant time — lookup, moving to the newest end, and evicting the oldest page each take a single step regardless of `cache` size.

## Trace by hand

Follow LRU and OPT side by side on the Belady string (`1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5`) with `3` frames. Watch steps 4 and 10 closely to see how OPT uses the future to decide who stays:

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

## LRU's blind spot: scans

LRU also has an important weakness. Suppose you hold hot pages `1, 2, 3` in a `4`-frame cache and a one-time scan `10, 11, 12, 13` streams past: every scan page looks "newest" and pushes the hot pages out of memory. The `Scan` line in the test below measures exactly that (and the ARC tutorial will solve it).

## Write LRU

> **Note:** Python's `OrderedDict` keeps keys in insertion order with `O(1)` operations. Here the **front is oldest** and the **back is newest**:
> - `cache.move_to_end(p)` moves `p` to the **newest** end (the back).
> - `cache.popitem(last=False)` removes the **front** (oldest) entry — `last=False` means "not the back".
> - `cache[p] = True` inserts a new page at the back (the value `True` is just a placeholder; we only care about key order).

Complete the loop inside `lru()` (the comparison helper `opt()` lives in hidden `yardimcilar.py`):

1. If the requested page is already in memory, move it to the **most recently used** end without counting a fault.
2. Otherwise increment the fault count; if memory is full, evict the **least recently used** (oldest) page.
3. Add the new page at the newest end.

:::terminal data-title="LRU" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
Write lru() in sayfa.py: on a hit make the page the newest; on a miss count a fault and, when the frames are full, evict the least recently used.
```python sayfa.py
from collections import OrderedDict


def lru(refs, frames):
    cache = OrderedDict()   # ordered dict: front is oldest, back is newest
    faults = 0              # total page faults
    # TODO: for each p: on a hit make it the newest; on a miss count a fault, evict the least recently used if full, add the new one
    pass
    return faults
```
```python yardimcilar.py hidden
import math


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
```python kontrol.py hidden
from sayfa import lru

tests = [
    ("Cold load [1,2,3], 3 frames", [1, 2, 3], 3, 3, "Every new page is a fault."),
    ("Hit refresh [1,2,1,3,1], 2 frames", [1, 2, 1, 3, 1], 2, 3, "Page 1 must move to the newest end on a hit; getting 4 means FIFO-like behavior."),
    ("Eviction order [1,2,3,2,4,1], 3 frames", [1, 2, 3, 2, 4, 1], 3, 5, "Pop the oldest (front) entry, not the newest (back)."),
    ("Belady 3 frames", [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], 3, 10, "Verify the least recently used page is evicted."),
    ("Belady 4 frames", [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], 4, 8, "In LRU, 4 frames must beat 3 frames."),
]
ok = True
for name, refs, frames, exp, hint in tests:
    got = lru(refs, frames)
    if got == exp:
        print(f"✓ {name}: {got}")
    else:
        print(f"✗ {name}: expected {exp}, got {got} — {hint}")
        ok = False
if ok:
    print("\nAll tiny-trace tests passed! Now click 'Run' for the full benchmark.")
```
```step Test tiny trace
python3 kontrol.py
```
```python ornekler.py
from sayfa import lru
from yardimcilar import opt

# 1. Belady string (3 and 4 frames): does LRU suffer the anomaly?
belady = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
for frames in (3, 4):
    print(f"Belady ({frames} frames): OPT {opt(belady, frames)}, LRU {lru(belady, frames)}")

# 2. Scan: one-time pages 10..13 interrupt hot pages 1, 2, 3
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
If `p in cache`, it is a hit: refresh its position with `cache.move_to_end(p)` and `continue` to the next reference.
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

LRU has a cost too: **on every reference, even a hit**, the order has to be updated. In the next tutorial you will write the approximation that makes this cheap (Clock).

## Try it

With `4` frames, construct a `10`-reference sequence where **LRU faults 100% (`10/10`)** while **OPT faults at most `5`** times, and verify it in `ornekler.py`.

## What you learned

- OPT evicts the page used furthest in the future; it cannot be built, but it is the yardstick.
- LRU takes the past as a guess of the future and evicts the page unused the longest.
- LRU updates its order on every hit (expensive) and loses hot pages during one-time scans.
