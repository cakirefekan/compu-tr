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

**Predictive Marker** puts the prediction in place of the random choice, but with a limit (Algorithm 1):

- When a page that was not in the previous phase (a **clean** page) arrives, a new chain starts; the unmarked page predicted furthest is evicted.
- A page evicted in this phase that comes back (a **stale** page) lengthens its chain by one. If the chain is no longer than H_k, the prediction is used again; otherwise a random unmarked page is evicted.
- H_k = 1 + 1/2 + … + 1/k, where k is the number of frames.

When predictions keep failing within one chain, the algorithm falls back to randomness. That bounds the harm of bad predictions.

## Write the choice

In `marker()`, phases, marks and chains are ready. The choice of the page to evict is missing. For now it picks from the whole cache, like Blind Oracle. Write:

```python
if chain_len[c_id] <= Hk:
    e = max(unmarked, key=lambda q: pred[q])
else:
    e = rng.choice(unmarked)
```

:::terminal data-title="Predictive Marker" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
In marker(), write Predictive Marker's choice: while the chain is no longer than H_k evict the unmarked page predicted furthest, after that a random unmarked page.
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
                if z not in stale:
                    c_id = z
                    chain_len[c_id] = 1
                else:
                    c_id = chain_of.get(z, z)
                    chain_len[c_id] = chain_len.get(c_id, 0) + 1
                # TODO: while the chain is no longer than H_k evict the unmarked page predicted furthest,
                # after that a random unmarked page. For now it behaves like Blind Oracle:
                e = max(sorted(cache), key=lambda q: pred[q])
                chain_of[e] = c_id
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

# k = 2; a and b are in the cache, c arrives; then b and c in turn, 200 times.
refs = ["a", "b", "c"] + ["b", "c"] * 200
pred = next_arrivals(refs)          # correct predictions
pred[0] = 1                         # a single wrong one: "a comes back at once"
print(f"OPT {opt(refs, 2)}, Blind Oracle {marker(refs, 2, pred, 'blind')}, Predictive Marker {marker(refs, 2, pred, 'predictive')}")
```
```expect
OPT 3, Blind Oracle 403, Predictive Marker 4
```
:::

## What you saw

A single wrong prediction makes Blind Oracle fault 403 times; OPT faults 3 times, Predictive Marker 4. A marked page is not evicted in its phase, and a long chain falls back to randomness; together they keep a from staying forever.

## The proven bounds

From the paper (η the total absolute error of the predictions, OPT the best number of faults, k frames):

- With perfect predictions Predictive Marker's ratio is 2.
- For the ℓ1 error the ratio is at most min(2 + 2√(4·η/OPT + 1), 4H_k) (Corollary 1).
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
