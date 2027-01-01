---
title: Prediction and guarantee, Predictive Marker
slug: prediction-and-guarantee
summary: A cache that follows predictions blindly breaks on a single wrong one; Predictive Marker uses predictions but bounds the worst case.
time: 30 min
---
## Why blind prediction breaks on a single error

In Hawkeye, we trained a predictor from the past to guess the future. If an ML model tells you "when will each page return?", acting like OPT and evicting the furthest-predicted page sounds ideal. But what if the model gets **just one prediction** badly wrong?

Picture a `2`-frame cache holding `a` and `b`. Now `c` arrives, and the program loops `b, c, b, c, b, c...` forever. Every prediction is **perfect** except one: `a` is predicted to "return immediately", when in reality it will never return.

A rule that obeys predictions blindly (**Blind Oracle**) clings to `a` forever; `b` and `c` keep evicting each other in the one remaining slot. For instance, if the pair `b, c` repeats `200` times, Blind Oracle makes **`403`** faults, while OPT drops `a` and makes only **`3`** faults.

> **What is the competitive ratio?** On the worst possible string, it is the algorithm's faults divided by OPT's. A ratio of `2` guarantees the algorithm never makes more than twice OPT's faults. For Blind Oracle, that ratio is **unbounded** (`403 / 3` grows forever).

Lykouris and Vassilvitskii (2018) ask: *"Can we win like OPT when predictions are good, yet never blow up when predictions are bad?"*

## First, the base game: Marker (phases and stickers)

Classic **Marker** runs in **phases** (rounds):

- At the start of a phase, no page has a sticker (**unmarked**).
- Whenever a page is used, it gets a sticker (**marked**) and cannot be evicted for the rest of the phase.
- On a miss, a victim is chosen at random **only from unmarked** pages.
- When every page is marked and a new miss arrives, a **new phase** starts: pages from the old phase are recorded as **`stale`**, and all stickers are wiped clean.

```
[0✓, 1✓, 2✓] (all marked) → new 3 arrives
→ stickers clear: [0, 1, 2],  stale = {0, 1, 2}
```

Even on its own, that rule stops the `a, b, c` trap: the moment `b` and `c` get stickers, decoy `a` is left unmarked and evicted!

## Domino-chain analogy: Predictive Marker

**Predictive Marker** replaces the random choice with the prediction — but only up to a **domino-chain** limit. Call the newly requested page **`z`**.

### 1. Clean and stale pages (the domino chain)

- **Clean page (`z not in stale`):** a brand new page that was not in the previous phase. A fresh domino chain starts (length **`1`**).
- **Stale page (`z in stale`):** a page evicted earlier in this phase just returned! The eviction chain grew one step longer (**`+1`**).

Why call it a "domino chain"? Each eviction knocks the next page out of place:

```
3 (clean) arrives, evicts 1  →  chain "3" starts (len = 1)
1 (stale) returns, evicts 2  →  same chain "3" grows (len = 2)
```

### 2. The safety valve: the `H_k` threshold

- **Why `H_k = 1 + 1/2 + … + 1/k`?** With `k` frames, a chain trusts the oracle only up to length `H_k` (`1.83` for `k = 3`, `2.28` for `k = 5`). Once a chain crosses `H_k`, it says *"predictions keep failing in this chain — switch to random!"* and evicts a **random** unmarked page.

> In math, the harmonic number `H_k` matches the expected cost of classic random Marker. Switching to random at that threshold caps the worst-case damage at `4H_k` no matter how adversarial the predictions are.

:::check Quick check
q: With `k = 3` (`H_3 ≈ 1.83`), if a domino chain reaches length **`2`**, how is the victim chosen?
- Evict the predicted-furthest page
* Pick a random unmarked page
- Evict the oldest marked page
why: Because `2 > 1.83` (`chain_len[c_id] > H_k`), Predictive Marker stops trusting the predictor for that chain and falls back to random eviction.
:::

### Symbols and variables

- **`k`:** number of frames in the cache; each phase lasts until at most `k` distinct pages have been marked.
- **`H_k` (`Hk`):** the `k`-th harmonic number (`1 + 1/2 + … + 1/k`; e.g., `1 + 0.5 + 0.33 ≈ 1.83` for `k = 3`). Once a domino chain passes this cutoff, trust in the predictor is dropped and eviction falls back to random.
- **`z`:** the page number requested by the program on the current step.
- **`e`:** the victim page chosen for eviction (picked from `unmarked` either as the predicted-furthest page or at random).
- **`marked`:** set of pages requested at least once in the current phase and protected from eviction for the rest of the phase.
- **`unmarked`:** list of resident pages not yet requested in the current phase; victim `e` is always drawn from this pool.
- **`stale`:** set of pages inherited from the previous phase. `z not in stale` means `z` is **clean** (fresh) and starts a new chain; `z in stale` means it is **stale**.
- **`pred[q]`:** predictor's estimated next arrival time for page `q` — larger means further in the future and more eligible for eviction.
- **`c_id`:** identifier of the currently active domino chain (named after the clean page that started it).
- **`chain_len`:** dict tracking how many steps each chain (`c_id`) has grown so far; follow the predictor while `≤ Hk`, fall back to random once past it.
- **`chain_of`:** dict recording which domino chain each evicted page `e` belongs to (`chain_of[e] = c_id`) so the chain resumes if `e` returns.
- **`σ`:** strength of the random noise added to predictions. `σ = 0` is an exact oracle; larger `σ` makes predicted arrival times drift further from reality.
- **`cache`:** set of up to `k` pages currently resident in RAM; when full, an `unmarked` victim is evicted from here.
- **`η`:** total prediction error accumulated over the reference string; `η = 0` is a perfect oracle, and as `η` grows the guarantee approaches the `4H_k` cap.

## Trace a phase and chain by hand

With `k = 3` frames, `H_3 = 1 + 1/2 + 1/3 ≈ 1.83`. First `0, 1, 2` are loaded with bad predictions `0 → 0` (decoy: never returns yet predicted immediate), `1 → 500`, `2 → 400`. Then `3, 1, 2` arrive. Watch the chain length grow `1 → 2` past `H_3 = 1.83` across steps 4–5:

:::stepper marker
refs: 0, 1, 2, 3, 1, 2
preds: 0, 500, 400, 0, 500, 400
frames: 3
:::

| Step | Page | Kind | Unmarked (`unmarked`) | Chain and choice | Cache (after) |
|---|---|---|---|---|---|
| 1–3 | 0, 1, 2 | cold | – | all marked | `0, 1, 2` |
| 4 | 3 | clean (new phase) | `0, 1, 2` | length `1 ≤ 1.83` → prediction evicts furthest `1` | `0, 2, 3` |
| 5 | 1 | stale (chain of `3`) | `0, 2` | length `2 > 1.83` → random choice evicts `0` | `1, 2, 3` |
| 6 | 2 | hit | – | `2` stayed in cache; marked | `1, 2, 3` |

Without the `H_3` cutoff, step 5 would have followed the bad prediction again, kept decoy `0`, evicted `2`, and caused another fault at step 6.

## Write chain tracking and choice

> **Note:** Two handy Python expressions used here:
> - **`max(unmarked, key=lambda q: pred[q])`** inspects `pred[q]` for every page `q` in `unmarked` and returns the page predicted **furthest away**.
> - **`chain_of.get(z, z)`** returns the chain ID (`c_id`) that `z` belongs to, or `z` itself if not recorded yet.

Inside `marker()`, phase resets and marking are ready; comparison helpers (`opt()` and `next_arrivals()`) live in hidden `yardimcilar.py`. Replace the single Blind Oracle line inside the predictive `else:` branch with these four behaviors:

1. **Clean page (`z not in stale`):** Start a brand-new domino chain named after the page (length `1`).
2. **Stale page (`z in stale`):** Look up the chain that evicted it and extend that chain's length by `1`.
3. **Victim choice (only among `unmarked`!):** While the chain length stays within `Hk`, evict the page predicted furthest away; once past `Hk`, pick a random unmarked page.
4. **Chain link:** Record the evicted victim (`e`) as belonging to this active chain so it resumes if `e` returns.

`ornekler.py` tests three cases at once: the classic single wrong prediction (`k = 2`), perfect predictions (`k = 5`, consistency), and adversarial predictions (`k = 5`, falling back to randomness once the chain passes `H_k`).

:::terminal data-title="Predictive Marker" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
In marker(), write Predictive Marker's chain tracking and victim choice: start a chain on a clean page, extend it on a stale page; while its length is at most H_k evict by prediction among unmarked pages, otherwise pick a random unmarked page.
```python sayfa.py
import random


def marker(refs, k, predictions=None, mode='random', seed=1):
    rng = random.Random(seed)
    Hk = sum(1 / j for j in range(1, k + 1))   # random-fallback cutoff (1 + 1/2 + ... + 1/k)
    cache = set()        # pages currently in cache
    marked = set()       # pages used (protected) in this phase
    stale = set()        # pages present at the end of the previous phase
    pred = {}            # page -> predicted next arrival time
    chain_len = {}       # chain id -> length of this eviction chain
    chain_of = {}        # evicted page -> chain id it belongs to
    faults = 0           # total page faults

    for i, z in enumerate(refs):
        if predictions is not None:
            pred[z] = predictions[i]
        if z in cache:
            marked.add(z)
            continue
        faults += 1
        if len(cache) < k:
            cache.add(z)
            marked.add(z)
            continue
        if mode == 'blind':
            e = max(sorted(cache), key=lambda q: pred[q])
        else:
            # Pre-written: start a new phase when every page is marked
            if len(marked) == k:
                marked, stale, chain_len, chain_of = (set(), set(cache), {}, {})
            unmarked = sorted(cache - marked)
            if mode == 'random':
                e = rng.choice(unmarked)
            else:
                # TODO: start a chain on a clean page, extend it on a stale page;
                # while length <= Hk evict the unmarked page predicted furthest, else a random unmarked one;
                # update chain_of[e] = c_id. For now it behaves like Blind Oracle:
                e = max(sorted(cache), key=lambda q: pred[q])
        cache.discard(e)
        cache.add(z)
        marked.add(z)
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


def next_arrivals(refs):
    n, nxt, out = (len(refs), {}, [0] * len(refs))
    for i in range(n - 1, -1, -1):
        out[i] = nxt.get(refs[i], n)
        nxt[refs[i]] = i
    return out
```
```python kontrol.py hidden
from sayfa import marker
from yardimcilar import next_arrivals

ok = True
# 1. Single wrong prediction (k = 2)
r1 = ["a", "b", "c"] + ["b", "c"] * 20
p1 = next_arrivals(r1); p1[0] = 1
g1 = marker(r1, 2, p1, "predictive")
if g1 == 4:
    print(f"✓ One wrong prediction (k=2): {g1}")
else:
    print(f"✗ One wrong prediction (k=2): expected 4, got {g1} — evict only from unmarked (43 means it still acts like Blind Oracle).")
    ok = False

# 2. Perfect predictions (k = 3)
rp = [1, 2, 3, 4] * 4
pp = next_arrivals(rp)
gp = marker(rp, 3, pp, "predictive")
if gp == 8:
    print(f"✓ Perfect predictions (k=3): {gp}")
else:
    print(f"✗ Perfect predictions (k=3): expected 8, got {gp} — when trusting advice, pick the unmarked page with largest pred[q].")
    ok = False

# 3. Adversarial predictions (k = 5, 10 phases)
r2, bad = [100, 1, 2, 3, 4], [0, 5000, 4000, 3000, 2000]
for rnd in range(1, 11):
    r2.append(100 + rnd); bad.append(0)
    for pg, pr in [(1, 5000), (2, 4000), (3, 3000), (4, 2000)]:
        r2.append(pg); bad.append(pr)
g2 = marker(r2, 5, bad, "predictive", seed=1)
if g2 == 44:
    print(f"✓ Bad predictions / H_k fallback (k=5): {g2}")
else:
    print(f"✗ Bad predictions (k=5): expected 44, got {g2} — check chain_len[c_id] <= Hk and chain_of[e] = c_id.")
    ok = False
if ok:
    print("\nAll tiny-trace tests passed! Now click 'Run' for the full benchmark.")
```
```step Test tiny trace
python3 kontrol.py
```
```python ornekler.py
from sayfa import marker
from yardimcilar import opt, next_arrivals

# 1. k = 2; a single wrong prediction: "a comes back at once"
refs1 = ["a", "b", "c"] + ["b", "c"] * 200
pred1 = next_arrivals(refs1)
pred1[0] = 1
print(f"One wrong (k=2): OPT {opt(refs1, 2)}, Blind Oracle {marker(refs1, 2, pred1, 'blind')}, Predictive Marker {marker(refs1, 2, pred1, 'predictive')}")

# 2-3. k = 5; 40 phases: one clean page and 1..4 in each phase
refs2, bad = [100, 1, 2, 3, 4], [0, 5000, 4000, 3000, 2000]
for r in range(1, 41):
    refs2.append(100 + r); bad.append(0)
    for p, pr in [(1, 5000), (2, 4000), (3, 3000), (4, 2000)]:
        refs2.append(p); bad.append(pr)
good = next_arrivals(refs2)
print(f"Good predictions (k=5): OPT {opt(refs2, 5)}, Marker {marker(refs2, 5, mode='random')}, Predictive Marker {marker(refs2, 5, good, 'predictive')}")
print(f"Bad predictions (k=5): OPT {opt(refs2, 5)}, Blind Oracle {marker(refs2, 5, bad, 'blind')}, Predictive Marker {marker(refs2, 5, bad, 'predictive')}")
```
```expect
One wrong (k=2): OPT 3, Blind Oracle 403, Predictive Marker 4
Good predictions (k=5): OPT 45, Marker 93, Predictive Marker 45
Bad predictions (k=5): OPT 45, Blind Oracle 202, Predictive Marker 156
```
:::
:::hint Hint 1
A clean page (`z not in stale`) starts a new chain; a stale page finds its chain via `chain_of.get(z, z)` and increments its count in `chain_len`.
:::

:::hint Hint 2
Evict **only from `unmarked`** (not the whole `cache`!): if `chain_len[c_id] <= Hk` pick `max(unmarked, key=lambda q: pred[q])`, else `rng.choice(unmarked)`. Finally record `chain_of[e] = c_id`.
:::

:::hint Solution
```python
if z not in stale:
    c_id = z
    chain_len[c_id] = 1
else:
    c_id = chain_of.get(z, z)
    chain_len[c_id] = chain_len.get(c_id, 0) + 1
if chain_len[c_id] <= Hk:
    e = max(unmarked, key=lambda q: pred[q])
else:
    e = rng.choice(unmarked)
chain_of[e] = c_id
```
:::

## What you saw

- **One wrong prediction (`k = 2`):** Blind Oracle makes `403` faults, while OPT makes `3` and Predictive Marker `4`. Keeping marked pages in the cache prevents `a` from staying forever.
- **Good predictions (`k = 5`):** With exact predictions, Predictive Marker matches OPT (`45` faults), whereas random Marker makes `93`.
- **Bad predictions (`k = 5`):** Without the `H_5 ≈ 2.28` cutoff, always following the prediction among unmarked pages makes `205` faults. Falling back to randomness pulls it down to `156`.

## The proven bounds

From the paper (η the total absolute error of the predictions, OPT the best number of faults, k frames):

- With perfect predictions Predictive Marker's ratio is `2`.
- For the ℓ1 error the ratio is at most `min(2 + 2√(4·η/OPT + 1), 4H_k)`.
- So as predictions get worse the ratio grows slowly, but never beyond `4H_k`. Classic Marker's ratio is `2H_k − 1`.

Newer work improves this balance. For example, Guard proposes a framework that keeps ratio `1` with perfect predictions and bounds the worst case by `2H_(k−1) + 2`.[2]

## In experiments

The paper's experiments use BrightKite and CitiBike data, with a published repeat-consumption model (PLECO) as the predictor. On BrightKite the ratios are: Blind Oracle `2.049`; LRU `1.280`; Marker `1.310`; Predictive Marker `1.266`. The paper notes that in these experiments it turned the switch to random evictions off.

A run with random noise of our own showed something too. On a Zipf-like workload with independent noise added to the predictions, Blind Oracle's average stayed better than Predictive Marker's: `1.00` against `1.44` at `σ = 0`, `1.34` against `1.60` at `σ = 10`. Predictive Marker's value is in the guarantee, not the average: it does not break on a string like the one above.

## Try it

Temporarily set `Hk` inside `marker()` to **`0`** (pure random Marker) and **`100`** (never falls back) and run `ornekler.py`: watch the direct trade-off between **consistency** (good advice) and **robustness** (bad advice), then restore `Hk`!

## What you learned

- Following predictions blindly can be unboundedly bad on a single wrong prediction.
- Predictive Marker uses predictions only among unmarked pages and only while the domino chain is at most `H_k`; beyond that it falls back to random.
- Learning-augmented algorithms are judged by two measures: the ratio with perfect predictions (**consistency**) and the ratio however bad the predictions are (**robustness**).

## Sources

- [1] Lykouris, T., Vassilvitskii, S., "Competitive Caching with Machine Learned Advice", ICML 2018 ([arXiv 1802.05399](https://arxiv.org/abs/1802.05399)), §3.1–3.3, Algorithm 1, Corollary 1, §4 Table 2.
- [2] Chen, P. et al., "Robustifying Learning-Augmented Caching Efficiently without Compromising 1-Consistency" (Guard), NeurIPS 2025 ([arXiv 2507.16242](https://arxiv.org/abs/2507.16242)), abstract.
