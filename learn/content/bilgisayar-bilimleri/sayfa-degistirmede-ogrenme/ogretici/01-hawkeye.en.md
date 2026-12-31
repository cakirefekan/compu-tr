---
title: Mimicking Belady, Hawkeye
slug: hawkeye
summary: A cache that works out what OPT would have done in the past and learns it per instruction: recognise the streaming pages and protect the hot set.
time: 30 min
---
OPT needs to know the future. Jain and Lin's Hawkeye builds it the other way round: what OPT would have done for a past reference can be worked out at the moment the page is used again. Hawkeye trains a predictor from these "past OPT decisions" and uses it to guess whether a new page is worth keeping.[1]

## Three parts

Hawkeye has three parts:

- **OPTgen:** keeps a history window 8 times the cache size. When a page is requested again, it looks at how many pages were "live" in the cache at every moment since the page's previous use. If the cache was never full, OPT would have kept the page: an **OPT hit**. If it was full at some moment, OPT could not have kept it: a **miss**.
- **The predictor:** a 3-bit counter per instruction that requested the page (in a processor, the address of the load instruction, the PC). On an OPT hit the last instruction is trained positively, on a miss negatively. If the counter's high bit is 1, that instruction's pages are **friendly**; otherwise **averse**.
- **Replacement (RRIP):** every line has an age from 0 to 7.
  - An averse page enters with age 7: among the first to go.
  - A friendly page enters with age 0, and the other friendly lines age by one.
  - The page to evict is one of age 7 first, otherwise the oldest friendly one.

According to the paper, loads from the same instruction largely behave the same under OPT: 90.4% on average on SPEC2006. That is why Hawkeye looks at the instruction.

## Trace OPTgen by hand

On a tiny `c = 2` cache, follow `1, 2, 9, 1, 2, 8, 9, 1` (instruction `1` requests `1, 2`; instruction `2` requests `9, 8`; counters start at `4`):

:::stepper hawkeye
refs: 1, 2, 9, 1, 2, 8, 9, 1
pcs: 1, 1, 2, 1, 1, 2, 2, 1
frames: 2
:::

| t | Page | Instruction (PC) | `occ` (after step) | Decision and counter |
|---|---|---|---|---|
| 0 | 1 | 1 | `[0]` | first seen |
| 1 | 2 | 1 | `[0, 0]` | first seen |
| 2 | 9 | 2 | `[0, 0, 0]` | first seen |
| 3 | 1 | 1 | `[1, 1, 1, 0]` | OPT hit (`t=0..2` all `< 2`) → PC 1: `5` |
| 4 | 2 | 1 | `[1, 2, 2, 1, 0]` | OPT hit (`t=1..3` all `< 2`) → PC 1: `6` |
| 5 | 8 | 2 | `[1, 2, 2, 1, 0, 0]` | first seen |
| 6 | 9 | 2 | `[1, 2, 2, 1, 0, 0, 0]` | OPT miss (full at `t=2`: `2`) → PC 2: `3` (averse) |
| 7 | 1 | 1 | `[1, 2, 2, 2, 1, 1, 1, 0]` | OPT hit (`t=3..6` all `< 2`) → PC 1: `7` |

Watch two moments:

- **`t = 3, 4`:** Every slot in `t0..t-1` is below `c = 2`; OPT could have kept the page, so `occ` is incremented across the interval and `pc0` is trained up.
- **`t = 6`:** Since `9`'s previous use, `occ[2] = 2` (and `occ[1]`) is already full; OPT could not have kept `9`, so `occ` stays put and `pc0 = 2`'s counter drops below `4` (`3`: averse).

## Write OPTgen and the training

In `hawkeye()`, the window and RRIP replacement are ready. Because the end of `occ` represents the current step `t`, stepping back `t - t0` locates `t0`'s index (`start`). Fill in the `if start >= 0:` block (`pc0` is the last instruction that requested the page; start from `4` if not yet in `counter`):

1. Check whether every `occ[j]` in `range(start, len(occ) - 1)` is strictly less than `c` (`all`).
2. **OPT hit (all `< c`):** increment each `occ[j]` in that range by `1`, and raise `pc0`'s counter by `1` (capped at `7`).
3. **OPT miss (at least one full):** leave `occ` unchanged, and lower `pc0`'s counter by `1` (floored at `0`).

The workload: instruction 1 reads a loop over six pages; after each read, instruction 2 brings two pages from a sixteen-page loop that does not fit in the cache. The cache has 8 frames.

:::terminal data-title="Hawkeye" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
In hawkeye(), write the OPTgen occupancy check and predictor training: if every occupancy in the interval is below c, increment occ and raise pc0's counter; otherwise lower it.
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


def hawkeye(refs, pcs, c, trace=None):
    W = 8 * c
    occ = deque()
    last = {}
    counter = {}
    cache = OrderedDict()
    faults = 0
    for t, (x, pc) in enumerate(zip(refs, pcs)):
        occ.append(0)
        if len(occ) > W:
            occ.popleft()
        if x in last:
            t0, pc0 = last[x]
            start = len(occ) - 1 - (t - t0)
            if start >= 0:
                # TODO: if every occ[j] in start..len(occ)-1 is < c, increment occ and raise pc0's counter;
                # otherwise lower pc0's counter (clamped to 0..7, starting at 4)
                pass
        last[x] = (t, pc)
        friendly = counter.get(pc, 4) >= 4
        if x in cache:
            cache[x] = [0 if friendly else 7, pc]
        else:
            faults += 1
            if len(cache) == c:
                victim = next((k for k, v in cache.items() if v[0] == 7), None)
                if victim is None:
                    victim = max(cache, key=lambda k: cache[k][0])
                    vpc = cache[victim][1]
                    counter[vpc] = max(0, counter.get(vpc, 4) - 1)
                del cache[victim]
            if friendly:
                for v in cache.values():
                    if v[0] < 6:
                        v[0] += 1
            cache[x] = [0 if friendly else 7, pc]
        if trace is not None:
            trace.append(dict(counter))
    return faults
```
```python ornekler.py
from sayfa import lru, opt, hawkeye

refs, pcs = [], []
for i in range(600):
    refs.append(i % 6 + 1)          # instruction 1: a loop over six pages
    pcs.append(1)
    for k in range(2):
        refs.append(100 + (2 * i + k) % 16)  # instruction 2: a sixteen-page loop that does not fit
        pcs.append(2)
print(f"LRU {lru(refs, 8)}, Hawkeye {hawkeye(refs, pcs, 8)}, OPT {opt(refs, 8)}")
```
```expect
LRU 1800, Hawkeye 1212, OPT 1127
```
:::
:::hint Hint 1
If `all(occ[j] < c for j in range(start, len(occ) - 1))` is true, the cache was never full in that interval: it is an OPT hit.
:::

:::hint Hint 2
In the hit branch, increment each `occ[j]` in that same `range(...)` by `1` and update `counter[pc0] = min(7, counter.get(pc0, 4) + 1)`. In `else:`, leave `occ` unchanged and set `max(0, counter.get(pc0, 4) - 1)`.
:::

:::hint Solution
```python
if all((occ[j] < c for j in range(start, len(occ) - 1))):
    for j in range(start, len(occ) - 1):
        occ[j] += 1
    counter[pc0] = min(7, counter.get(pc0, 4) + 1)
else:
    counter[pc0] = max(0, counter.get(pc0, 4) - 1)
```
:::

## What you saw

| Rule | Faults |
|---|---|
| LRU | 1800 |
| ARC | 1800 |
| Hawkeye (untrained) | 1793 |
| Hawkeye (OPT hit only) | 1332 |
| Hawkeye | 1212 |
| OPT | 1127 |

- Because the loop and the intervening pages do not fit together in 8 frames, LRU and ARC fault on every reference (1800).
- Without OPTgen training, only the eviction-time decrement runs; both instructions' counters drop to 0 (averse / RRIP 7), so Hawkeye cannot tell them apart (1793 faults).
- With only the OPT-hit branch written, instruction 2's oversized loop never receives miss training (1332 faults).
- With both branches written, instruction 1 gets OPT hits and stays friendly (counter 7), while instruction 2's pages get OPT misses and turn averse (counter 0); Hawkeye drops to 1212 faults. OPT keeps part of the second loop as well and makes 1127 faults.

The paper's own results are on SPEC2006: on a single core, misses fall by 17.0% against LRU, with an 8.4% speedup. OPTgen rebuilds OPT's past decisions with 99% accuracy; the predictor guesses OPT's future decisions with 81% accuracy.

## Limits of the simplification

This simulation follows the paper's mechanism but makes it small:

- There is a single set. In the paper each set has its own occupancy vector, and only 64 random sets are sampled.
- The counters' step and starting value are not in the paper. Here they move by one and start at 4.
- A reuse that falls outside the window is not trained.

## Mockingjay: "when" instead of yes or no

The same group's Mockingjay (2022) learns each line's **reuse distance** instead of a binary "friendly/averse" decision, and evicts the one predicted furthest. The paper shows two weaknesses of binary classification: a small error flips the class, and within a class it falls back to LRU. In its measurements, the single-core IPC (instructions per cycle) gain over LRU is 4.5% for Hawkeye, 5.7% for Mockingjay and 6.0% for Belady's MIN.[2]

## What you learned

- OPT's decision for a past reference can be worked out when the page is used again; it is a learning label.
- From these labels Hawkeye learns a counter per requesting instruction.
- The friendly or averse guess decides the age a line enters with; averse lines go first.

## Sources

- [1] Jain, A., Lin, C., "Back to the Future: Leveraging Belady's Algorithm for Improved Cache Replacement", ISCA 2016, §3.1–3.4, Table 1, §4.2–4.3.
- [2] Shah, I., Jain, A., Lin, C., "Effective Mimicry of Belady's MIN Policy", IEEE HPCA 2022, Table I, §I, §IV-B.
