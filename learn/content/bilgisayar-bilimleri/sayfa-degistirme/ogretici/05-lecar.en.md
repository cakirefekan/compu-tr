---
title: LeCaR, learning from two experts
slug: lecar
summary: A cache that chooses between LRU and LFU at random and learns from the choices it regrets: see the weights turn with the workload.
time: 30 min
---
On some workloads LRU does well, on others **LFU** (the rule that evicts the least frequently used); which one does well can change over time too. **LeCaR**, proposed by Vietri and colleagues in 2018, treats the two as "experts" and learns which one to trust while it runs. In the paper's words it does this with **regret minimization**, a machine learning technique.

## How it works

LeCaR works by these rules:

- There are two weights, `w_lru` and `w_lfu`; they start equal and always add up to 1.
- When the cache is full and a page has to go, LeCaR picks LRU with probability `w_lru` and LFU with probability `w_lfu`; the chosen rule picks the victim.
- Each rule has a **history**: the names of the pages it evicted.
- When the requested page is not in the cache but is in a history, that rule's eviction was a **regret**. Then the other rule's weight is multiplied by `exp(λ·r)` and the weights are rescaled to add up to 1 again.
- `r = d^t`: `t` is how long the page spent in the history. A page asked for soon after its eviction is a bigger regret.
- Recommended parameters: learning rate λ = 0.45, discount d = 0.005^(1/N), where N is the size of the cache.

## One regret step by hand

With `N = 10` frames, `d = 0.005^(1/10) ≈ 0.589` and `λ = 0.45`. Starting from `0.50 / 0.50`, here is how much the weights shift if a page evicted by one rule is requested again `Δt` steps later:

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

In `lecar()` the place where a regret is found is ready: `name` is the rule regretted, `other` the other rule, `when` the step it was evicted and `t` the current step. Write the three missing steps:

1. Compute the discounted reward `r` from `d` and the elapsed time `t - when`.
2. Multiply `w[other]` by the exponential of `lam * r` (using `math.exp`).
3. Renormalize `w['lru']` and `w['lfu']` by dividing both by their sum so they add up to `1`.

The workload has two phases, with a cache of 10 frames:

- **Phase 1, good for LFU:** six frequent pages, each followed by a page read once. A frequent page comes back every 12 references; as 12 > 10, LRU evicts it before it returns, LFU keeps it.
- **Phase 2, good for LRU:** a window of eight pages is read four times, then the next window comes. LFU keeps the old frequent pages and leaves no room for the window; LRU keeps the window.

:::terminal data-title="LeCaR" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
In lecar(), write the regret update: compute the reward r, multiply the other policy's weight by exp(λ·r), and renormalize both weights to sum to 1.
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


def lecar(refs, n, lam=0.45, seed=1, trace=None):
    rng = random.Random(seed)
    d = 0.005 ** (1 / n)
    w = {'lru': 0.5, 'lfu': 0.5}
    cache = OrderedDict()
    hist = {'lru': OrderedDict(), 'lfu': OrderedDict()}
    cap, faults = (max(1, n // 2), 0)
    for t, q in enumerate(refs):
        if q in cache:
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
```python ornekler.py
from sayfa import lru, lfu, lecar

hot = list(range(1, 7))
refs, new = hot * 3, 10000
for i in range(60 * 6):
    refs += [hot[i % 6], new]
    new += 1
phase1 = len(refs)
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
With elapsed time `t - when`, the reward is `d` raised to that power. The other rule's key is already in `other`.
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

With the update missing, the weights stay at 0.50: LeCaR tosses a coin between the two rules and makes 1063 faults. With the update:

- At the end of phase 1, `w_lru` is down to 0.01: the frequent pages LRU evicted were asked for again at once, and LeCaR learned to trust LFU.
- At the end of phase 2, `w_lru` is up to 0.94: this time the window pages LFU evicted were asked for again.
- In all, LeCaR makes 810 faults: fewer than both LRU (961) and LFU (1326).

## Try it

LeCaR chooses at random; add `seed=2` to the `lecar(refs, 10, trace=trace)` call in `ornekler.py` and run it again. The total changes: while this page was made, it varied between 768 and 1070 over five seeds. That is why comparing two algorithms on a single run can mislead.

## What the paper leaves open

`lecar()` on this page follows the paper's algorithm; where the paper does not say, these choices were made:

- The paper says the history holds as many entries as the cache; here each rule's history holds N/2.
- In LFU, an evicted page's frequency is kept in the history and goes on from where it was if the page comes back. If it were reset, a frequent page coming back would enter with the lowest frequency, LFU would evict it again at once, and learning in phase 1 would break.
- Among equal frequencies, the least recently used goes.

## What you learned

- LeCaR treats two rules as experts and lets the one it picks at random, by their weights, choose the victim.
- When a page a rule evicted is asked for again, the other rule's weight grows.
- The weights turn as the workload changes; because of the randomness, the result changes from run to run.

## Sources

- G. Vietri, L. V. Rodriguez, W. A. Martinez, S. Lyons, J. Liu, R. Rangaswami, M. Zhao, G. Narasimhan, "Driving Cache Replacement with ML-based LeCaR", USENIX HotStorage '18, Algorithms 1 and 2; [USENIX PDF](https://files.usenix.org/s3fs-public/cdn/hotstorage18-paper-vietri.pdf).
