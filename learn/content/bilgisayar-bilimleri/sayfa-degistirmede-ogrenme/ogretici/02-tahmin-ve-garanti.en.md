---
title: Prediction and guarantee, Predictive Marker
slug: prediction-and-guarantee
summary: A cache that follows predictions blindly breaks on a single wrong one; Predictive Marker uses predictions but bounds the worst case.
time: 30 min
---
If a learned model can predict when a page will come back, the cache can act like OPT and evict the one predicted furthest. But what if the prediction is wrong? Lykouris and Vassilvitskii take up this question in theory: an algorithm that benefits from good predictions and keeps the best known guarantee when they are bad.[1]

## Why blind prediction breaks

The paper's example is a cache of two frames: a and b are in the cache, c arrives, then b and c come and go in turn. The predictions are right except in one place: a is said to "come back at once", while a never comes back.

The rule that evicts the page predicted furthest (**Blind Oracle** in the paper's experiments) never evicts a; b and c evict each other forever. After its first two compulsory faults OPT makes only one; the blind rule makes one every time b or c comes. In the paper's words, the ratio is unbounded even though the average error is small.

The **ratio** here is the competitive ratio: on the worst string, the algorithm's number of faults divided by OPT's (for an algorithm that chooses at random, its expected number of faults). A ratio of 2 means the algorithm never makes more than twice OPT's faults on any string.

## Marker and Predictive Marker

Classic **Marker** works in phases:

- At the start of a phase all pages are unmarked.
- A requested page is marked.
- On a miss a random unmarked page is evicted.
- When all pages are marked and a new miss comes, a new phase starts and the marks are cleared.

**Predictive Marker** puts the prediction in place of the random choice, but with a limit:

- When a page that was not in the previous phase (a **clean** page) arrives, a new chain starts; the unmarked page predicted furthest is evicted.
- A page evicted in this phase that comes back (a **stale** page) lengthens its chain by one. If the chain is no longer than H_k, the prediction is used again; otherwise a random unmarked page is evicted.
- H_k = 1 + 1/2 + … + 1/k, where k is the number of frames.

When predictions keep failing within one chain, the algorithm falls back to randomness. That bounds the harm of bad predictions.

## Trace a phase and chain by hand

With `k = 3` frames, `H_3 = 1 + 1/2 + 1/3 ≈ 1.83`. First `0, 1, 2` are loaded with bad predictions `0 → 0` (decoy: never returns yet predicted immediate), `1 → 500`, `2 → 400`. Then `3, 1, 2` arrive:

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

In `marker()`, phase resets and marks are ready. In the predictive `else:` branch, write both chain tracking and victim choice (for now it picks from the whole cache like Blind Oracle):

1. **Clean page (`z not in stale`):** start a new chain ID (`c_id`) keyed by `z` and set its length in `chain_len` to `1`.
2. **Stale page (`z in stale`):** look up its chain in `chain_of` (falling back to `z`) and increment its count in `chain_len` by `1` (starting from `0` if absent).
3. **Choice:** if `chain_len[c_id] <= Hk`, pick the page in `unmarked` with the largest `pred[q]` (`max` + `key`); otherwise pick `rng.choice(unmarked)`.
4. Record the evicted page `e` in `chain_of` as the chain's new representative.

`ornekler.py` tests three cases at once: the classic single wrong prediction (`k = 2`), perfect predictions (`k = 5`, consistency) and adversarial predictions (`k = 5`, falling back to randomness once the chain passes `H_k`).

:::terminal data-title="Predictive Marker" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
In marker(), write Predictive Marker's chain tracking and victim choice: start a chain on a clean page, extend it on a stale page; while its length is at most H_k evict by prediction among unmarked pages, otherwise pick a random unmarked page.
```python sayfa.py
from collections import OrderedDict, deque
import math, random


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


def marker(refs, k, predictions=None, mode='random', seed=1):
    rng = random.Random(seed)
    Hk = sum((1 / j for j in range(1, k + 1)))
    cache, marked, stale = (set(), set(), set())
    pred, chain_len, chain_of = ({}, {}, {})
    faults = 0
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


def next_arrivals(refs):
    n, nxt, out = (len(refs), {}, [0] * len(refs))
    for i in range(n - 1, -1, -1):
        out[i] = nxt.get(refs[i], n)
        nxt[refs[i]] = i
    return out
```
```python ornekler.py
from sayfa import opt, marker, next_arrivals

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

- **One wrong prediction (`k = 2`):** Blind Oracle makes 403 faults, while OPT makes 3 and Predictive Marker 4. Keeping marked pages in the cache prevents `a` from staying forever.
- **Good predictions (`k = 5`):** With exact predictions, Predictive Marker matches OPT (45 faults), whereas random Marker makes 93.
- **Bad predictions (`k = 5`):** Without the `H_5 ≈ 2.28` cutoff, always following the prediction among unmarked pages makes 205 faults. Falling back to randomness pulls it down to 156.

## The proven bounds

From the paper (η the total absolute error of the predictions, OPT the best number of faults, k frames):

- With perfect predictions Predictive Marker's ratio is 2.
- For the ℓ1 error the ratio is at most min(2 + 2√(4·η/OPT + 1), 4H_k).
- So as predictions get worse the ratio grows slowly, but never beyond 4H_k. Classic Marker's ratio is 2H_k − 1.

Newer work improves this balance. For example, Guard proposes a framework that keeps ratio 1 with perfect predictions and bounds the worst case by 2H_(k−1) + 2.[2]

## In experiments

The paper's experiments use BrightKite and CitiBike data, with a published repeat-consumption model (PLECO) as the predictor. On BrightKite the ratios are: Blind Oracle 2.049; LRU 1.280; Marker 1.310; Predictive Marker 1.266. The paper notes that in these experiments it turned the switch to random evictions off.

A run with random noise of our own showed something too. On a Zipf-like workload with independent noise added to the predictions, Blind Oracle's average stayed better than Predictive Marker's: 1.00 against 1.44 at σ = 0, 1.34 against 1.60 at σ = 10. Predictive Marker's value is in the guarantee, not the average: it does not break on a string like the one above.

## What you learned

- Following predictions blindly can be unboundedly bad on a single wrong prediction.
- Predictive Marker uses the prediction only among unmarked pages and only along a bounded chain.
- Learning-augmented algorithms are judged by two measures: the ratio with perfect predictions (consistency) and the ratio however bad the predictions are (robustness).

## Sources

- [1] Lykouris, T., Vassilvitskii, S., "Competitive Caching with Machine Learned Advice", ICML 2018 ([arXiv 1802.05399](https://arxiv.org/abs/1802.05399)), §3.1–3.3, Algorithm 1, Corollary 1, §4 Table 2.
- [2] Chen, P. et al., "Robustifying Learning-Augmented Caching Efficiently without Compromising 1-Consistency" (Guard), NeurIPS 2025 ([arXiv 2507.16242](https://arxiv.org/abs/2507.16242)), abstract.
