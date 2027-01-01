---
title: Mimicking Belady, Hawkeye
slug: hawkeye
summary: A cache that works out what OPT would have done in the past and learns it per instruction: recognise the streaming pages and protect the hot set.
time: 30 min
---
## We cannot see the future, but we can grade the past

In the first course, every rule from FIFO to ARC and LeCaR looked only at the past; OPT was ideal, but it had one catch: it needs to *see the future*. **Hawkeye** (Jain and Lin, 2016) flips the problem around:

> The moment a page is **requested again**, we can compute *for sure* whether OPT would have kept it between its last visit and now!

Instead of trying to see into the future, Hawkeye builds a **hindsight answer key** (training labels) from the past. Then it learns: *"Does this line of code (instruction) usually bring pages worth keeping, or one-time junk?"*

## Mental model first: three simple parts

### 1. OPTgen and `occ` (occupancy timeline)

For a `c`-frame cache, Hawkeye keeps a history timeline `8` times the cache size: **`occ`**. Picture it as a **cinema seat-reservation log**:

- `occ[j]` counts how many pages OPT has already committed to keeping at past step **`j`** (between `0` and `c`). **Note:** `0` does *not* mean "RAM was empty" — it means "no returning page has claimed a seat there yet."
- Each new time step appends `0` to `occ` (if the window exceeds `W = 8 * c`, the oldest entry drops off the left; `8×c` is a practical hardware choice giving ~99% OPTgen accuracy, not a hard math limit).
- When page `x` **returns** (previous visit `t0`, current step `t`), we inspect every moment from `t0` to `t - 1`:
  - **If the cache was never full** (every slot `< c`): OPT could have kept `x` the whole time! That is an **OPT hit**. We add `1` to every `occ[j]` in `t0..t-1` (reserving that seat for `x`).
  - **If at least one moment was already full** (`occ[j] == c`): OPT could not have kept `x`! That is an **OPT miss**; we leave `occ` untouched.

*(Because faster-returning pages reach `t` earlier and claim seats first, latecomers automatically miss — reproducing the exact Optimal rule.)*

**What is `start = len(occ) - 1 - (t - t0)`?** Because old entries drop off the left, past step `t0` is no longer at `occ[t0]`; we count backward from the rightmost slot (now). Suppose it is **`t = 10`** and `occ` holds the last **`5`** steps (`len(occ) = 5`):

```text
index:  0     1     2     3     4
time : t=6   t=7   t=8   t=9   t=10 (now)
```

- If the page last arrived at **`t0 = 8`** (2 steps ago): `4 - 2 = 2` → `occ[2]` (`t=8`).
- If it last arrived at **`t0 = 3`** (7 steps ago): `4 - 7 = -3 < 0` → already evicted from the window!

:::check Quick check
q: With `c = 2` frames, if the occupancies in `[t0, t - 1]` are `[1, 2, 1]`, is that an OPT hit?
- Yes, the average occupancy is below 2
* No — at least one step hit `c = 2`, so it is an OPT miss
- It depends on the first slot only
why: If the cache was full at even a single moment (`occ[j] == c`), OPT could not keep the page continuously, so `occ` is left unchanged.
:::

### 2. The predictor (`0..7` confidence counter per instruction)

**First, let's demystify it:** "Training the counter" does *not* mean running a neural network. Each line of code (`pc`) simply carries a **`0..7` trust score** starting at **`4`** ("friendly for now").

Every line of code that reads memory has an ID (*program counter*):

```text
pc = 1:  table[i % 6]   → keeps hitting the same 6 pages (reusable)
pc = 2:  log[i]         → reads a fresh page every time (one-time)
```

When **`log[999]`** arrives for the first time, we have never seen that page address — yet we *do* know instruction **`pc = 2`** fetched it. That is why Hawkeye learns **the habit of the code line, not the page address** (on SPEC2006, loads from the same instruction agree with OPT **90.4%** of the time on average).

```text
  0   1   2   3  |  4   5   6   7
  ─── averse ─── | ─── friendly ──
  (evict first)     (4: start)
```

**How training steers future decisions (3-step loop):**

```text
1. First load:   pc = 2 fetches log[0]                  → score 4 (≥ 4, friendly for now)
2. Past verdict: log[0] returns, doesn't fit (OPT miss) → score 4 → 3 (now averse!)
3. Next load:    pc = 2 fetches unseen log[1]           → score 3 (< 4) → enters at age 7 (evict first)!
```

Clamping the score to **`0..7`** (`min(7, ...)` / `max(0, ...)`) keeps past success from building an insurmountable lead: if a line changes phase, just 4 misses (`7 → 6 → 5 → 4 → 3`) flip it to averse instead of needing hundreds.

**Why train `pc0` instead of `pc`?** If two different lines touch the same page, the decision being graded is "should we have kept it after its *previous* load?":

```text
t = 2:  line pc = 2 loads X into RAM     (the decision: "should we keep X?")
t = 10: line pc = 5 requests X again     (verdict arrives → score updates pc0 = 2!)
```

**The exact two places a counter changes** (so nothing moves mysteriously in the stepper):

1. **OPTgen (what you write):** When a page returns, update `pc0` by **`+1`** (max `7`) on an OPT hit or **`-1`** (min `0`) on an OPT miss.
2. **Forced eviction (pre-written in RRIP):** When full and no age-`7` averse page exists, a *friendly* page must be evicted; its instruction's counter drops **`-1`** (*"we treated it as friendly, yet ran out of room"*).

:::check Quick check
q: If page `x` was previously fetched by `pc0 = 2` and is now requested again by `pc = 1`, which counter does OPTgen train?
* `counter[pc0]` (instruction `2`)
- `counter[pc]` (instruction `1`)
- Both equally
why: OPTgen evaluates whether we should have kept the page after its *previous* load, so it trains `pc0`.
:::

### 3. Placement and eviction (RRIP, ages `0..7`)

Every cached page carries an age from `0` (young/protected) to `7` (ready to go):

```text
  0  1  2  3  4  5  6  |  7
  ── friendly (keep) ─ | averse (evict first)
```

- An **averse** page enters with age **`7`** → evicted first.
- A **friendly** page enters with age **`0`**, and other friendly pages age by `1` (capped at **`6`** so friendly pages never mix with averse `7`s).
- When full, evict an age-`7` page first; if none exists, evict the oldest friendly page and decrement its instruction's counter by `1` (*"our prediction was off"*). *(Already written in the code.)*

### Symbols and variables

- **`c`:** total number of frames in the cache; the ceiling OPTgen tests against when checking whether a page's interval fits in memory.
- **`W`:** length of OPTgen's lookback history window (`8 * c`); visits older than this have fallen off the timeline.
- **`t`:** current step number in the reference string; each new request appends a fresh `0` to `occ`.
- **`t0`:** step number of the same page's immediately preceding visit; OPTgen inspects the interval `[t0, t - 1]`.
- **`occ`:** OPTgen's occupancy timeline — `occ[j]` counts how many pages ideal `OPT` was already holding at past slot `j` (`≤ c`).
- **`start`:** current index of past step `t0` inside the sliding `occ` list (`len(occ) - 1 - (t - t0)`); if negative, `t0` has aged past `W`.
- **`j`:** loop index walking `range(start, len(occ) - 1)` to test every past step the page would have needed to stay resident.
- **`pc`:** address of the machine instruction requesting the page **now** (*program counter*); Hawkeye learns by instruction rather than page address.
- **`pc0`:** address of the instruction that requested the same page **last time** (at `t0`); this is the instruction trained in the predictor once OPTgen decides.
- **`counter`:** confidence score per instruction `pc`, clamped between `0` and `7` (never drops below `0` or rises above `7`), starting at `4`; `≥ 4` predicts cache-friendly (keep), `< 4` predicts cache-averse (evict soon).
- **`RRIP`:** *Re-Reference Interval Prediction* — each cache line's `0..7` age (`0` youngest/protected, `7` evicted first).

## Trace OPTgen by hand

On a tiny `c = 2` cache, follow `1, 2, 9, 1, 2, 8, 9, 1`. Instruction `1` requests hot pages `1, 2`; instruction `2` requests passing pages `9, 8`; all counters start at **`4`**. As you step through, watch the `occ` bars grow at `t = 3, 4` and refuse to grow at `t = 6`:

:::stepper hawkeye
refs: 1, 2, 9, 1, 2, 8, 9, 1
pcs: 1, 1, 2, 1, 1, 2, 2, 1
frames: 2
:::

| t | Page | Instruction (PC) | `occ` (after step) | Decision and counter |
|---|---|---|---|---|
| 0 | 1 | 1 | `[0]` | first seen (`PC1: 4, PC2: 4`) |
| 1 | 2 | 1 | `[0, 0]` | first seen (`PC1: 4, PC2: 4`) |
| 2 | 9 | 2 | `[0, 0, 0]` | first seen; friendly `1` evicted → `PC1: 4→3` |
| 3 | 1 | 1 | `[1, 1, 1, 0]` | OPT hit (`PC1: 3→4`); friendly `2` evicted → `PC1: 4→3` |
| 4 | 2 | 1 | `[1, 2, 2, 1, 0]` | OPT hit (`PC1: 3→4`); friendly `9` evicted → `PC2: 4→3` (averse!) |
| 5 | 8 | 2 | `[1, 2, 2, 1, 0, 0]` | first seen (`8` enters at age `7`); friendly `1` evicted → `PC1: 4→3` |
| 6 | 9 | 2 | `[1, 2, 2, 1, 0, 0, 0]` | OPT miss (`t=2` full) → `PC2: 3→2`; age-`7` `8` evicted (no penalty) |
| 7 | 1 | 1 | `[1, 2, 2, 2, 1, 1, 1, 0]` | OPT hit (`PC1: 3→4`, friendly!); age-`7` `9` evicted → **`PC1: 4, PC2: 2`** |

Watch two moments:

- **`t = 4 → 5`:** A forced eviction drops `PC 2` to **`3` (averse)**, so brand-new page `8` enters directly with age **`7`** (evict first).
- **`t = 6 → 7`:** Because `occ[2] = 2` (and `occ[1]`) is full, `9` records an OPT miss (`PC 2: 3→2`). Now that age-`7` victims (`8`, `9`) leave with zero penalty, `PC 1` recovers to **`4` (friendly)** — matching `kontrol.py` (`{1: 4, 2: 2}`).

## Write OPTgen and the training

> **Note:** Two handy Python bits used here:
> - **`all(occ[j] < c for j in range(start, len(occ) - 1))`** returns `True` if **every** slot in the range is `< c`, otherwise `False`.
> - **`counter.get(pc0, 4)`** returns `pc0`'s counter if present, or the starting default **`4`** if unseen.

Inside `hawkeye()`, RRIP placement/eviction is ready; comparison helpers (`lru()` and `opt()`) live in hidden `yardimcilar.py`. Complete the `if start >= 0:` block:

1. Check whether every `occ` slot from `start` up to (not including) the current step stays strictly below `c`.
2. **OPT hit (all `< c`):** increment each `occ` entry in that interval by `1` and train `pc0`'s confidence score up by `1` (without exceeding `7`).
3. **OPT miss (at least one full):** leave `occ` unchanged and train `pc0`'s confidence score down by `1` (without dropping below `0`).

The workload (`c = 8` frames): instruction `1` reads a `6`-page loop; after each read, instruction `2` brings two pages from a `16`-page loop that does not fit in cache.

:::terminal data-title="Hawkeye" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
In hawkeye(), write the OPTgen occupancy check and predictor training: if every occupancy in the interval is below c, increment occ and raise pc0's counter; otherwise lower it.
```python sayfa.py
from collections import OrderedDict, deque


def hawkeye(refs, pcs, c, trace=None):
    W = 8 * c                # history window length (8x cache size)
    occ = deque()            # occupancy timeline (seat-reservation log)
    last = {}                # page -> (last visit t0, last instruction pc0)
    counter = {}             # instruction (pc) -> 0..7 confidence (starts at 4)
    cache = OrderedDict()    # cache: page -> [RRIP age 0..7, pc]
    faults = 0               # total page faults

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

        # Pre-written: RRIP placement and eviction (averse -> age 7, friendly -> age 0)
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
```python yardimcilar.py hidden
from collections import OrderedDict
import math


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
```
```python kontrol.py hidden
from sayfa import hawkeye

ok = True
# 1. Hand-traced tiny sequence (c = 2)
tr_s = []
f_s = hawkeye([1, 2, 9, 1, 2, 8, 9, 1], [1, 1, 2, 1, 1, 2, 2, 1], 2, trace=tr_s)
if f_s == 8 and tr_s[-1] == {1: 4, 2: 2}:
    print(f"✓ Hand-traced sequence (c=2): faults={f_s}, counters={tr_s[-1]}")
else:
    print(f"✗ Hand-traced sequence (c=2): expected faults=8 and counters={{1: 4, 2: 2}}, got faults={f_s}, counters={tr_s[-1]} — check pc0 training and occ increments.")
    ok = False

# 2. 60-round c = 8 mini benchmark + [0, 7] invariant check
refs, pcs = [], []
for i in range(60):
    refs.append(i % 6 + 1); pcs.append(1)
    for k in range(2):
        refs.append(100 + (2 * i + k) % 16); pcs.append(2)
tr = []
f = hawkeye(refs, pcs, 8, trace=tr)
out_of_bounds = any(v < 0 or v > 7 for step in tr for v in step.values())
if out_of_bounds:
    print("✗ Counter invariant broken: a counter left [0, 7] (clamp with min(7, ...) and max(0, ...)).")
    ok = False
elif f == 132:
    print(f"✓ 60-round benchmark (c=8): faults={f}, PC 1={tr[-1].get(1)}, PC 2={tr[-1].get(2)}")
else:
    print(f"✗ 60-round benchmark (c=8): expected 132, got {f} — final counters={tr[-1]} (around 180 means OPTgen training is not running).")
    ok = False
if ok:
    print("\nAll tiny-trace tests passed! Now click 'Run' for the full benchmark.")
```
```step Test tiny trace
python3 kontrol.py
```
```python ornekler.py
from sayfa import hawkeye
from yardimcilar import lru, opt

refs, pcs = [], []
for i in range(600):
    refs.append(i % 6 + 1)                     # instruction 1: 6-page hot loop
    pcs.append(1)
    for k in range(2):
        refs.append(100 + (2 * i + k) % 16)    # instruction 2: oversized 16-page loop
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
In the hit branch, increment each `occ[j]` in that same `range(...)` by `1` and update `counter[pc0] = min(7, counter.get(pc0, 4) + 1)`. In `else:`, leave `occ` unchanged and set `counter[pc0] = max(0, counter.get(pc0, 4) - 1)`.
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

- Because the loop and the intervening pages do not fit together in 8 frames, LRU and ARC fault on every reference (`1800`).
- Without OPTgen training, only the eviction-time decrement runs; both instructions' counters drop to `0` (averse / RRIP `7`), so Hawkeye cannot tell them apart (`1793` faults).
- With only the OPT-hit branch written, instruction `2`'s oversized loop never receives miss training (`1332` faults).
- With both branches written, instruction `1` gets OPT hits and stays friendly (counter `7`), while instruction `2`'s pages get OPT misses and turn averse (counter `0`); Hawkeye drops to `1212` faults. OPT keeps part of the second loop as well and makes `1127` faults.

The paper's own results are on SPEC2006: on a single core, misses fall by 17.0% against LRU, with an 8.4% speedup. OPTgen rebuilds OPT's past decisions with 99% accuracy; the predictor guesses OPT's future decisions with 81% accuracy.

## Limits of the simplification

This simulation follows the paper's mechanism but makes it small:

- There is a single set. In the paper each set has its own occupancy vector, and only 64 random sets are sampled.
- The counters' step and starting value are not in the paper. Here they move by one and start at 4.
- A reuse that falls outside the window is not trained.

## Mockingjay: "when" instead of yes or no

The same group's Mockingjay (2022) learns each line's **reuse distance** instead of a binary "friendly/averse" decision, and evicts the one predicted furthest. The paper shows two weaknesses of binary classification: a small error flips the class, and within a class it falls back to LRU. In its measurements, the single-core IPC (instructions per cycle) gain over LRU is 4.5% for Hawkeye, 5.7% for Mockingjay and 6.0% for Belady's MIN.[2]

## Try it

In `ornekler.py`, grow instruction `1`'s loop from `6` to **`9`** (`i % 9 + 1`), pass `trace = []`, and print the final counters: because the loop no longer fits in `8` frames, instruction `1` starts taking OPT misses and drops into the **averse (`< 4`)** side too!

## What you learned

- OPT's decision for a past reference can be worked out when the page is used again using `occ` (the occupancy timeline); that becomes a learning label.
- From these labels Hawkeye learns a `0..7` counter per requesting instruction (`pc`).
- The friendly (`≥ 4`) or averse (`< 4`) guess decides the age a line enters with; averse lines go first.

## Sources

- [1] Jain, A., Lin, C., "Back to the Future: Leveraging Belady's Algorithm for Improved Cache Replacement", ISCA 2016, §3.1–3.4, Table 1, §4.2–4.3.
- [2] Shah, I., Jain, A., Lin, C., "Effective Mimicry of Belady's MIN Policy", IEEE HPCA 2022, Table I, §I, §IV-B.
