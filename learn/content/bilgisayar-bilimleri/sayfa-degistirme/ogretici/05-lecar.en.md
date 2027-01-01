---
title: LeCaR, learning from two experts
slug: lecar
summary: A cache that chooses between LRU and LFU at random and learns from the choices it regrets: see the weights turn with the workload.
time: 30 min
---
## Why no single rule always wins

In the previous tutorial, **ARC** balanced recency and frequency by splitting one cache into two compartments with hand-crafted rules. A different approach is to keep two separate fixed rules — **LRU** (evicts the least recently used) and **LFU** (*least frequently used* — evicts the least frequently used) — side by side. Which rule wins flips completely depending on the workload:

- **Frequent set + one-time noise:** With `10` frames, if `6` hot pages return every `12` steps (`12 > 10`), LRU evicts them before they return; **LFU** wins.
- **Window shift (new phase):** When a program switches to a fresh `8`-page working set, LFU clings to the old hot pages' high counts and leaves no room; **LRU** wins.

**LeCaR**, proposed by Vietri and colleagues in 2018, refuses to commit to one rule in advance. Instead it keeps both rules side by side like **two advisors (experts)** and learns online which one to trust.

## Two advisors and a regret notebook

Picture this in three small steps:

### 1. Two advisors and random choice

- **Trust weights (`w['lru']` and `w['lfu']`):** how much you trust each advisor. Both start at `50%` (`0.5 / 0.5`) and always add up to **`1`**.
- **Picking a victim:** When memory is full, you flip a weighted coin: `rng.random()` draws a random decimal between `0.0` and `1.0`, and compares it against `w['lru']` (`rng.random() < w['lru']`).

```text
0.0 ──────────────────── 0.70 ───────── 1.0
  pick LRU (70%)               LFU (30%)
```

If the draw falls below `0.70` (say `0.42 < 0.70`), **LRU** picks the victim; otherwise (say `0.85 ≥ 0.70`), **LFU** does.

:::check Quick check
q: When `w['lru'] = 0.70`, if `rng.random()` returns **`0.82`**, who picks the victim?
- LRU
* LFU
- Both equally
why: `0.82 < 0.70` is `False`, so the `else` branch runs and LFU picks the victim.
:::

### 2. Regret notebooks and forgetting factor

- **Regret notebooks (`hist['lru']`, `hist['lfu']`):** Whenever an advisor evicts a page, write its name and eviction time (`when`) in that advisor's notebook.
- Now the key moment: a requested page misses RAM, but its name is sitting in **`hist['lru']`**. That proves LRU evicted it too soon — a **regret**.

**Formula summary:**

- `r = d ** (t - when)` — the sooner the page returns after eviction, the larger `r` is (`d = 0.005 ** (1 / N)`, fading to `0.005` in `N` steps).
- `w[other] *= math.exp(lam * r)` — the **rival** advisor that did not slip gets boosted.
- Both weights are divided by their sum so they keep adding up to `1`.

### 3. The "Why?" behind the design

1. **Why choose *at random* instead of always picking the larger weight?**
   - **Proportional mixing (not all-or-nothing):** Real workloads are rarely pure LRU or pure LFU — they might need a 70% LRU / 30% LFU blend. Always picking the larger weight only ever runs 100% LRU or 100% LFU; it cannot express a blend. With weighted coin flips, `w['lru'] = 0.70` means ~7 of 10 evictions use LRU and ~3 use LFU.
   - **Avoiding the `0.51 / 0.49` cliff:** When the two weights are nearly tied, a tiny nudge makes a hard rule snap 100% to the other advisor; probabilistic selection shifts smoothly from 51% to 49%.
   - **The trade-off and `seed`:** Because evictions rely on random draws, different runs on the same trace yield different fault counts. In chart 2 below, click **`🎲 Re-roll`** to watch the fault count shift across seeds while the curve still swings toward LFU in Phase 1 and LRU in Phase 2. Passing `seed=1` simply keeps the experiment repeatable.
2. **Why `r = d ** (t - when)` and `d = 0.005 ** (1 / N)`?**
   If a page returns **`1` step** after eviction, that was an obvious blunder; if it returns **`N` steps** later (an entire cache-worth of time), it barely matters. `d` is a **forgetting factor** (`0 < d < 1`) that shrinks the score on every step away. To make the score drop to **`0.005`** (0.5% — practically zero) after `N` steps, we solve `d^N = 0.005` and get `d = 0.005 ** (1 / N)` (for `N = 10`, `d ≈ 0.59`: `1` step gives `0.59`, `2` steps `0.59² ≈ 0.35`, `10` steps `0.59¹⁰ = 0.005`).
3. **Why `w[other] *= math.exp(lam * r)` (boost the *other* advisor)?**
   Because the two weights must sum to `1`, **raising the rival's weight is the same as lowering the mistaken advisor's weight**. `exp(λ·r)` is a smooth multiplier that is always `≥ 1`: at `r = 0` it is `1` (no change), and for larger `r` it gives a stronger boost.
4. **Why divide both weights by their sum?**
   After multiplying `w[other]`, `w['lru'] + w['lfu']` exceeds `1` (say `0.50 + 0.65 = 1.15`). Dividing both by `1.15` (**normalization**) brings them back to valid probabilities: `0.50 / 1.15 ≈ 0.43` and `0.65 / 1.15 ≈ 0.57`.

:::check Quick check
q: When a requested page is found in `hist['lru']`, which weight gets multiplied by `math.exp(lam * r)`?
* `w['lfu']` (the rival advisor)
- `w['lru']` (the advisor that slipped)
- Both by the same factor
why: Since the weights always sum to `1`, boosting the rival (`other = 'lfu'`) lowers the mistaken advisor's (`name = 'lru'`) share.
:::

### Symbols and variables

- **`w`:** dict holding trust probabilities for the two advisors (`w['lru']` and `w['lfu']`); both start at `0.5` and always sum to `1`.
- **`w['lru']` (`w_lru`):** trust weight placed on the LRU advisor (`0..1`; starts at `0.5`). As it rises, the cache consults LRU more often (`w['lru'] + w['lfu'] = 1`).
- **`w['lfu']`:** trust weight placed on the LFU advisor (`0..1`; starts at `0.5`). Grows on small hot working sets, shifting evictions toward LFU.
- **`hist`:** regret notebooks (`hist['lru']`, `hist['lfu']`) recording pages each advisor evicted together with `(when, freq)`.
- **`hist['lru']`:** regret notebook of pages evicted by LRU. Finding a requested page here reveals LRU evicted it too early and boosts `w['lfu']`.
- **`hist['lfu']`:** regret notebook of pages evicted by LFU. Finding a requested page here reveals LFU evicted it too early and boosts `w['lru']`.
- **`t`:** current step number in the reference string (`0, 1, 2, ...`).
- **`when`:** past step number at which an advisor evicted the returning page.
- **`Δt`:** how many steps the page spent outside RAM after eviction (`t - when`); smaller means a much costlier mistake.
- **`N` (`n`):** cache capacity in frames; determines both the forgetting factor `d` (tuned to fade regret to near zero over `N` steps) and each regret notebook's size (`N // 2`).
- **`d`:** forgetting factor (a number between `0` and `1`; e.g., `≈ 0.59` for `N = 10`). Each step a page stays outside RAM multiplies its regret score by `d` (`1` step: `0.59`, `2` steps: `0.35`, `10` steps: `0.005` — practically zero). Solving `d^N = 0.005` (0.5% left after `N` steps) gives `d = 0.005 ** (1 / N)`.
- **`r`:** regret score (`0` to `1`, `r = d ** (t - when)`). Returning `1` step after eviction scores high (`≈ 0.59` → major mistake); returning `N` steps later scores near zero (`0.005` → negligible).
- **`lam` (`λ`):** learning rate (default `0.45`): controls how sharply weights shift on a single regret — small means cautious and steady, large means fast but noisier.
- **`name`:** the advisor whose regret notebook caught the returning page (`'lru'` or `'lfu'`), i.e., the one that slipped.
- **`other`:** the rival advisor that did not slip (`'lfu'` if `name == 'lru'`, else `'lru'`); the update boosts `w[other]`.
- **`cap`:** maximum number of entries held in each regret notebook (`max(1, n // 2)`).
- **`rng`:** random number generator seeded with `seed` (`random.Random(seed)`); on each eviction `rng.random()` draws a number in `0..1`, picking LRU if it is below `w['lru']`, otherwise LFU.
- **`seed`:** initial seed for the random number generator (default `1`). Because choices are random, results vary from run to run; a fixed `seed` reproduces the exact same trace so the experiment stays repeatable.
- **`math.exp(x)`:** exponential function `e^x` (`e ≈ 2.718`). Because `x = λ·r ≥ 0`, the result is always `≥ 1`: `1` when `r = 0` (no change), and a smoothly larger multiplier as `r` grows.

## One regret step by hand

With `N = 10` frames, `d = 0.005^(1/10) ≈ 0.589` and `λ = 0.45`. Drag the slider to change `Δt` (how many steps after eviction the page came back) and watch how sharply the weights shift. In panel 2, click **`🎲 Re-roll`** to see how different random seeds shift the curve and fault count on the exact same workload:

:::stepper lecar
frames: 10
lam: 0.45
:::

| Time spent in history (`Δt`) | Reward (`r = d^Δt`) | Factor (`e^(λ·r)`) | New weights (regretted / other) |
|---|---|---|---|
| 1 | 0.589 | 1.303 | 0.434 / 0.566 |
| 2 | 0.347 | 1.169 | 0.461 / 0.539 |
| 5 | 0.071 | 1.032 | 0.492 / 0.508 |
| 10 | 0.005 | 1.002 | 0.499 / 0.501 |

A page recalled right after eviction (`Δt = 1`) moves the weights sharply (`0.434 / 0.566`); one recalled `10` steps later barely moves them (`0.499 / 0.501`).

## Write the weight update

> **Note:** In Python, exponentiation is **`**`** (`d ** (t - when)`, not `^`!). Use `math.exp(x)` for `e^x`, and keep `t - when` in parentheses.

When a regret fires inside `lecar()`, `name` (the advisor that slipped), `other` (its rival), `when` (eviction step), and `t` (current step) are ready; comparison helpers (`lru()` and `lfu()`) live in hidden `yardimcilar.py`. Complete the three steps:

1. Compute the regret score `r` from the elapsed time (`t - when`) and forgetting factor `d`.
2. Boost the rival advisor's weight exponentially using `r` and learning rate `lam`.
3. Renormalize both weights so their sum returns to **`1`** (be careful: dividing on two separate lines mutates the sum before the second division!).

The workload has two phases (`n = 10` frames):

- **Phase 1 (good for LFU):** `6` frequent pages (`1..6`), each followed by a page read once. Each frequent page returns every `12` steps; since `12 > 10`, LRU evicts it before it returns while LFU keeps it.
- **Phase 2 (good for LRU):** an `8`-page window is read four times, then replaced by a new window. LFU holds onto the old frequent pages and leaves no room; LRU holds the window.

:::terminal data-title="LeCaR" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
In lecar(), write the regret update: compute the reward r, multiply the other policy's weight by exp(λ·r), and renormalize both weights to sum to 1.
```python sayfa.py
from collections import OrderedDict
import math
import random


def lecar(refs, n, lam=0.45, seed=1, trace=None):
    rng = random.Random(seed)                      # fixed seed for reproducible coin flips
    d = 0.005 ** (1 / n)                           # forgetting factor (fades to 0.005 over N steps)
    w = {'lru': 0.5, 'lfu': 0.5}                   # trust weights (always sum to 1)
    cache = OrderedDict()                          # cache: page -> access frequency
    hist = {'lru': OrderedDict(), 'lfu': OrderedDict()}  # regret notebook per advisor
    cap = max(1, n // 2)                           # max entries per notebook
    faults = 0                                     # total page faults

    for t, q in enumerate(refs):
        if q in cache:
            # Pre-written: hit — bump frequency and move to newest end
            cache[q] += 1
            cache.move_to_end(q)
        else:
            faults += 1
            freq = 0
            for name, other in (('lru', 'lfu'), ('lfu', 'lru')):
                if q in hist[name]:
                    when, freq = hist[name].pop(q)
                    # TODO: compute reward r, multiply w[other] by exp(λ·r) and renormalize weights to sum to 1
                    break
            # Pre-written: when full, pick an advisor by weight and record its victim
            if len(cache) == n:
                action = 'lru' if rng.random() < w['lru'] else 'lfu'
                if action == 'lru':
                    victim = next(iter(cache))
                else:
                    victim = min(cache, key=lambda k: cache[k])
                if len(hist[action]) >= cap:
                    hist[action].popitem(last=False)
                hist[action][victim] = (t, cache.pop(victim))
            cache[q] = freq + 1
        if trace is not None:
            trace.append(w['lru'])
    return faults
```
```python yardimcilar.py hidden
from collections import OrderedDict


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


def lfu(refs, frames):
    cache, faults = (OrderedDict(), 0)
    for p in refs:
        if p in cache:
            cache[p] += 1
            cache.move_to_end(p)
            continue
        faults += 1
        if len(cache) == frames:
            del cache[min(cache, key=lambda k: cache[k])]
        cache[p] = 1
    return faults
```
```python kontrol.py hidden
from sayfa import lecar

ok = True
tiny = [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 2]
tr = []
lecar(tiny, 4, seed=1, trace=tr)

if not tr:
    print("✗ trace came back empty — keep trace.append at the end of lecar().")
    ok = False
else:
    if any(not (0 < v < 1) for v in tr):
        print("✗ Weight invariant broken: w['lru'] left (0, 1) — check normalization.")
        ok = False
    elif abs(tr[5] - 0.5) < 1e-6:
        print(f"✗ First regret (t=5) did not shift weights (still {tr[5]:.4f}) — check r and w[other] update.")
        ok = False
    elif abs(tr[5] - 0.47012) > 0.002:
        print(f"✗ First regret (t=5) expected w_lru ≈ 0.4701, got {tr[5]:.4f} — check parentheses around (t - when) and simultaneous normalization.")
        ok = False
    else:
        print(f"✓ First regret (t=5): w_lru = {tr[5]:.4f}")

# Phase adaptation
hot = list(range(1, 7))
refs, new = hot * 3, 10000
for i in range(60 * 6):
    refs += [hot[i % 6], new]
    new += 1
p1 = len(refs)
for w in range(30):
    refs += [50000 + w * 8 + j for j in range(8)] * 4
full_tr = []
lecar(refs, 10, trace=full_tr)
if full_tr[p1 - 1] < 0.15:
    print(f"✓ Phase 1 (shifted to LFU): w_lru = {full_tr[p1 - 1]:.2f}")
else:
    print(f"✗ Expected w_lru < 0.15 after Phase 1, got {full_tr[p1 - 1]:.2f}")
    ok = False
if full_tr[-1] > 0.80:
    print(f"✓ Phase 2 (shifted to LRU): w_lru = {full_tr[-1]:.2f}")
else:
    print(f"✗ Expected w_lru > 0.80 after Phase 2, got {full_tr[-1]:.2f}")
    ok = False
if ok:
    print("\nAll tiny-trace tests passed! Now click 'Run' for the full benchmark.")
```
```step Test tiny trace
python3 kontrol.py
```
```python ornekler.py
from sayfa import lecar
from yardimcilar import lru, lfu

# Phase 1 (good for LFU): 6 frequent pages + one-time noise in between
hot = list(range(1, 7))
refs, new = hot * 3, 10000
for i in range(60 * 6):
    refs += [hot[i % 6], new]
    new += 1
phase1 = len(refs)

# Phase 2 (good for LRU): sliding 8-page windows (read 4 times each)
for w in range(30):
    refs += [50000 + w * 8 + j for j in range(8)] * 4

trace = []
total = lecar(refs, 10, trace=trace)
print(f"LRU {lru(refs, 10)}, LFU {lfu(refs, 10)}, LeCaR {total}")
print(f"w_lru at the end of phase 1 {trace[phase1 - 1]:.2f}, of phase 2 {trace[-1]:.2f}")
```
```expect
LRU 961, LFU 1326, LeCaR 810
w_lru at the end of phase 1 0.01, of phase 2 0.94
```
:::
:::hint Hint 1
With elapsed time `t - when`, the reward is `r = d ** (t - when)`. The rival advisor's key is already in `other`.
:::

:::hint Hint 2
Multiply `w[other] *= math.exp(lam * r)`; then divide both `w['lru']` and `w['lfu']` by their sum `w['lru'] + w['lfu']` so they add up to `1`.
:::

:::hint Solution
```python
r = d ** (t - when)
w[other] *= math.exp(lam * r)
w['lru'], w['lfu'] = (w['lru'] / (w['lru'] + w['lfu']), w['lfu'] / (w['lru'] + w['lfu']))
```
:::

## What you saw

With the update missing, the weights stay at `0.50`: LeCaR tosses a coin between the two rules and makes `1063` faults. With the update:

- At the end of phase 1, `w_lru` is down to `0.01`: the frequent pages LRU evicted were asked for again at once, and LeCaR learned to trust LFU.
- At the end of phase 2, `w_lru` is up to `0.94`: this time the window pages LFU evicted were asked for again.
- In all, LeCaR makes `810` faults: fewer than both LRU (`961`) and LFU (`1326`).

## Try it

LeCaR chooses at random; add `seed=2` to the `lecar(refs, 10, trace=trace)` call in `ornekler.py` and run it again. The total changes: while this page was made, it varied between `768` and `1070` over five seeds. That is why comparing two algorithms on a single run can mislead.

## What the paper leaves open

`lecar()` on this page follows the paper's algorithm; where the paper does not say, these choices were made:

- The paper says the history holds as many entries as the cache; here each rule's history holds `N/2`.
- In LFU, an evicted page's frequency is kept in the history and goes on from where it was if the page comes back. If it were reset, a frequent page coming back would enter with the lowest frequency, LFU would evict it again at once, and learning in phase 1 would break.
- Among equal frequencies, the least recently used goes.

## What you learned

- LeCaR treats LRU and LFU as experts and lets the one it picks at random, by their trust weights, choose the victim.
- When a page an expert evicted is asked for again, the other expert's weight is multiplied by `exp(λ·d^(t-when))` and both weights are normalized back to sum `1`.
- The weights turn as the workload changes; because of the randomness, the result changes from run to run.

## Sources

- G. Vietri, L. V. Rodriguez, W. A. Martinez, S. Lyons, J. Liu, R. Rangaswami, M. Zhao, G. Narasimhan, "Driving Cache Replacement with ML-based LeCaR", USENIX HotStorage '18, Algorithms 1 and 2; [USENIX PDF](https://files.usenix.org/s3fs-public/cdn/hotstorage18-paper-vietri.pdf).
