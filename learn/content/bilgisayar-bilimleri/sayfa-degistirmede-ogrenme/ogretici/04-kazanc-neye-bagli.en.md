---
title: What does the gain depend on? Memory size and the rival
slug: what-the-gain-depends-on
summary: Run the same algorithms on three workloads, at several memory sizes and against a strong rival that does not learn; see why a single number misleads.
time: 30 min
---
Every experiment in the earlier tutorials of these two courses used one workload and one memory size, chosen to highlight the case where that tutorial's algorithm shines. Hawkeye's `1212` instead of `1800`, or LeCaR's `810`, hold only under that condition. In this tutorial you will run the same algorithms on three workloads, at several memory sizes and against a **strong rival that does not learn**.

## A strong rival: SIEVE

The rival is remarkably simple and does not learn: **SIEVE**, by Zhang and colleagues (2024).[1] To avoid any head/tail confusion, picture the queue left to right:

```text
[ oldest: queue[0]  ...  newest: queue[-1] ]
   ← exit door              entry door ←
```

- **Insert:** A new page always enters at the **right end** (`queue.append(x)`) with visited bit **`0`**.
- **Hit:** Only set its visited bit to **`1`**; **the page never moves!**
- **Miss (victim search):** A **hand** (`hand`) walks from left (`0`) toward the right.
  - If a page's bit is `1`, clear it to `0` and step past (another chance).
  - Evict the **first** page whose bit is `0` (`queue.pop(i)`). Past the right end, wrap back to the left (`0`).
- **How it differs from Clock:** After evicting, the hand **stays where it is**; because newcomers sit on the right, the hand reaches them quickly and drops one-time pages fast (**quick demotion**). Popular old pages stay put on the left without ever being moved (**lazy promotion**).

### Symbols and variables

- **`c`:** total number of frames in the cache; SIEVE starts searching for a victim when `len(queue) == c`.
- **`refs`:** list of page numbers requested in order (the reference string).
- **`queue`:** list keeping loaded pages in arrival order — `queue[0]` is left (oldest), `queue[-1]` is right (newest). SIEVE never reorders pages on a hit.
- **`queue[0]`:** left end of `queue` — the oldest resident page. When the hand restarts (`hand is None`), victim scanning begins here.
- **`queue[-1]`:** right end of `queue` — the newest page in memory (`queue.append(x)` appends new arrivals here).
- **`visited`:** dict holding each page's visited bit (`0` or `1`); hits set it to `1`, the hand clears `1` to `0` as it sweeps, and the first `0` is evicted.
- **`hand`:** current index of the SIEVE hand (`0..len(queue) - 1`). When `None`, the next miss restarts scanning from the left end (`0`).
- **`i`:** temporary index inspected by the hand while searching for a victim; skips pages with visited bit `1` and stops at the first `0`.
- **`x`:** the page number requested by the program at the current step.
- **`faults`:** total number of misses (page faults); `faults / len(refs)` gives the miss ratio.
- **`None`:** sentinel meaning the hand is unset or walked past the end of `queue`, so the next eviction restarts from the oldest end (`0`).

## Trace SIEVE by hand

On a `c = 3` cache, follow `1, 2, 3, 2, 4, 5, 2, 6` (`queue[0]` is left/oldest, `queue[-1]` is right/newest; `→` marks the hand). Watch steps 6 and 8: `2` stays put while newcomer `4` gets evicted right away:

:::stepper sieve
refs: 1, 2, 3, 2, 4, 5, 2, 6
frames: 3
:::

| Step | Reference | Queue (left/oldest → right/newest, `→` hand) | Result | Evicted |
|---|---|---|---|---|
| 1 | 1 | `1:0` | **fault** |  |
| 2 | 2 | `1:0 2:0` | **fault** |  |
| 3 | 3 | `1:0 2:0 3:0` | **fault** |  |
| 4 | 2 | `1:0 2:1 3:0` | hit |  |
| 5 | 4 | `→2:1 3:0 4:0` | **fault** | 1 |
| 6 | 5 | `2:0 →4:0 5:0` | **fault** | 3 |
| 7 | 2 | `2:1 →4:0 5:0` | hit |  |
| 8 | 6 | `2:1 →5:0 6:0` | **fault** | 4 |

Watch two defining moments:

- **Step 6 ("lazy promotion"):** `2`'s bit drops from `1` to `0`, yet `2` is not moved to the right — it **stays in place**. `3` is evicted and the hand stays at index `1` (on `4`).
- **Step 8 ("quick demotion"):** Because the hand waited on `4`, newcomer `4` is evicted right away while popular old `2` on the left is never touched.

## Write SIEVE

> **Note:** `queue.pop(i)` deletes the element at index `i` and shifts everything to its right one spot left (e.g., `[2, 3, 4]` → `queue.pop(1)` removes `3` → `[2, 4]`, so index `1` now automatically points to `4`). So after popping:
> - If `i < len(queue)`, the hand automatically points at the next page (`hand = i`).
> - If `i == len(queue)` (we removed the rightmost element), wrap back with `hand = None` (so the next miss starts at `0`).

Comparison helpers (`lru`, `opt`, `arc`, `lecar`, and `hawkeye`) live in hidden `yardimcilar.py`; `sayfa.py` keeps only `sieve()`. Complete the body of `for x in refs:`:

1. **Hit:** If the page is already in memory, set its visited bit to `1` without moving it and continue.
2. **Miss & scan:** Increment faults. When full, scan from `hand` (`0` if `None`), clearing `visited = 1` entries to `0` and wrapping at the end; remove the first `0`-bit page from both `queue` and `visited`, and update `hand` to the new position (`None` if past the end).
3. **Insert:** Append the new page at the newest (right) end with visited bit `0`.

`ornekler.py` runs three workloads at several memory sizes:

- **Loop and stream:** a six-page loop with one-time pages in between, `200` rounds.
- **Two phases:** the workload of the [LeCaR tutorial](/bilgisayar-bilimleri/sayfa-degistirme/ogretici/lecar) in the [Page replacement algorithms](/bilgisayar-bilimleri/sayfa-degistirme) course.
- **Zipf:** `500` pages; a few are requested very often, most rarely (like web cache workloads, exponent `0.8`).

:::terminal data-title="SIEVE" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
Complete the loop in sieve(): set the visited bit to 1 on a hit; on a miss when full walk from hand clearing 1s to 0, evict the first 0-bit page, update hand, and append the new page at the right end.
```python sayfa.py
def sieve(refs, c):
    queue = []       # left (0) is oldest, right (-1) is newest
    visited = {}     # page -> visited bit (0 or 1)
    hand = None      # hand index (None starts at 0)
    faults = 0       # total page faults

    for x in refs:
        # TODO: on a hit set visited[x]=1; on a miss count a fault, if full scan from hand clearing 1s to 0,
        # evict the first 0 and update hand; append the new page at the right end with visited=0
        pass
    return faults
```
```python yardimcilar.py hidden
from collections import OrderedDict, deque
import math
import random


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


def arc(refs, c):
    T1, T2, B1, B2 = (OrderedDict(), OrderedDict(), OrderedDict(), OrderedDict())
    p, faults = (0.0, 0)

    def replace(x):
        if T1 and (len(T1) > p or (x in B2 and len(T1) == p)):
            y, _ = T1.popitem(last=False)
            B1[y] = True
        else:
            y, _ = T2.popitem(last=False)
            B2[y] = True
    for x in refs:
        if x in T1 or x in T2:
            (T1 if x in T1 else T2).pop(x)
            T2[x] = True
            continue
        faults += 1
        if x in B1:
            p = min(p + (1 if len(B1) >= len(B2) else len(B2) / len(B1)), c)
            replace(x)
            B1.pop(x)
            T2[x] = True
        elif x in B2:
            p = max(p - (1 if len(B2) >= len(B1) else len(B1) / len(B2)), 0)
            replace(x)
            B2.pop(x)
            T2[x] = True
        else:
            if len(T1) + len(B1) == c:
                if len(T1) < c:
                    B1.popitem(last=False)
                    replace(x)
                else:
                    T1.popitem(last=False)
            elif len(T1) + len(B1) < c:
                total = len(T1) + len(T2) + len(B1) + len(B2)
                if total >= c:
                    if total == 2 * c:
                        B2.popitem(last=False)
                    replace(x)
            T1[x] = True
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
                    r = d ** (t - when)
                    w[other] *= math.exp(lam * r)
                    w['lru'], w['lfu'] = (w['lru'] / (w['lru'] + w['lfu']), w['lfu'] / (w['lru'] + w['lfu']))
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
                if all((occ[j] < c for j in range(start, len(occ) - 1))):
                    for j in range(start, len(occ) - 1):
                        occ[j] += 1
                    counter[pc0] = min(7, counter.get(pc0, 4) + 1)
                else:
                    counter[pc0] = max(0, counter.get(pc0, 4) - 1)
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
```python kontrol.py hidden
from sayfa import sieve

tests = [
    ("Cold load [1,2,3], c=3", [1, 2, 3], 3, 3, "Append each new page to the right end and count a fault."),
    ("Hit keeps page [1,2,1,2], c=2", [1, 2, 1, 2], 2, 2, "If x in visited, only set visited[x] = 1 without counting a fault."),
    ("Hand-traced sequence [1,2,3,2,4,5,2,6], c=3", [1, 2, 3, 2, 4, 5, 2, 6], 3, 6, "Check hand tracking and resetting to None past the right end after queue.pop(i)."),
    ("Wraparound [1,2,3,1,2,3,4,5,1], c=3", [1, 2, 3, 1, 2, 3, 4, 5, 1], 3, 6, "Wrap i back to 0 when reaching the end of queue."),
]
ok = True
for name, refs, c, exp, hint in tests:
    got = sieve(refs, c)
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
import bisect, random
from sayfa import sieve
from yardimcilar import lru, arc, lecar, hawkeye, opt


def table(name, refs, sizes, rules):
    print(name)
    for c in sizes:
        row = ", ".join(f"{label} {f(refs, c)}" for label, f in rules)
        print(f"  {c:>3} frames: {row}")


# 1. Loop and stream (the Hawkeye tutorial's workload, 200 rounds)
refs, pcs, new = [], [], 1000
for i in range(200):
    refs.append(i % 6 + 1); pcs.append(1)
    for _ in range(2):
        refs.append(new); pcs.append(2); new += 1
table("Loop and stream", refs, (4, 8, 16, 18),
      [("LRU", lru), ("SIEVE", sieve), ("Hawkeye", lambda r, c: hawkeye(r, pcs, c)), ("OPT", opt)])

# 2. Two phases (the workload of the previous course's LeCaR tutorial)
hot = list(range(1, 7))
refs, new = hot * 3, 10000
for i in range(60 * 6):
    refs += [hot[i % 6], new]; new += 1
for w in range(30):
    refs += [50000 + w * 8 + j for j in range(8)] * 4
table("Two phases", refs, (10, 20, 40),
      [("LRU", lru), ("ARC", arc), ("SIEVE", sieve), ("LeCaR", lecar)])

# 3. Zipf: 500 pages, a few of them requested very often
rng = random.Random(1)
cum, s = [], 0.0
for i in range(1, 501):
    s += 1 / i ** 0.8
    cum.append(s)
refs = [bisect.bisect_left(cum, rng.random() * s) + 1 for _ in range(3000)]
table("Zipf", refs, (10, 50, 100),
      [("LRU", lru), ("ARC", arc), ("SIEVE", sieve), ("LeCaR", lecar)])
```
```expect
Loop and stream
    4 frames: LRU 600, SIEVE 600, Hawkeye 554, OPT 502
    8 frames: LRU 600, SIEVE 600, Hawkeye 410, OPT 406
   16 frames: LRU 600, SIEVE 600, Hawkeye 408, OPT 406
   18 frames: LRU 406, SIEVE 406, Hawkeye 406, OPT 406
Two phases
   10 frames: LRU 961, ARC 613, SIEVE 1326, LeCaR 810
   20 frames: LRU 606, ARC 613, SIEVE 1302, LeCaR 628
   40 frames: LRU 606, ARC 613, SIEVE 1230, LeCaR 620
Zipf
   10 frames: LRU 2647, ARC 2351, SIEVE 2330, LeCaR 2624
   50 frames: LRU 1956, ARC 1741, SIEVE 1726, LeCaR 1860
  100 frames: LRU 1556, ARC 1364, SIEVE 1369, LeCaR 1354
```
:::
:::hint Hint 1
On a hit (`x in visited`), only set `visited[x] = 1` and `continue`; the page does not move in the queue.
:::

:::hint Hint 2
On a miss, increment `faults`. If `len(queue) == c`, start `i = 0 if hand is None else hand`; inside `while visited[queue[i]] == 1:` clear the bit and wrap `i = i + 1 if i + 1 < len(queue) else 0`. Delete the victim via `del visited[queue.pop(i)]`, set `hand = i if i < len(queue) else None`, then `queue.append(x)` and `visited[x] = 0`.
:::

:::hint Solution
```python
if x in visited:
    visited[x] = 1
    continue
faults += 1
if len(queue) == c:
    i = 0 if hand is None else hand
    while visited[queue[i]] == 1:
        visited[queue[i]] = 0
        i = i + 1 if i + 1 < len(queue) else 0
    del visited[queue.pop(i)]
    hand = i if i < len(queue) else None
queue.append(x)
visited[x] = 0
```
:::

## What you saw

:::stepper mrc
:::

**Memory size.** In loop and stream, Hawkeye comes within a few faults of OPT at `8` and `16` frames; LRU and SIEVE stay at `600`. At `18` frames, though, all of them make `406` faults: the loop and the pages in between fit together and there is nothing left to learn. At `4` frames not even the loop fits; Hawkeye's gain shrinks (`554` against `600`) and it moves away from OPT.

**The rival.** In two phases at `10` frames LeCaR beats LRU (`810` against `961`). But ARC, which does not learn, beats both: **`613`**. At `20` and `40` frames LRU does better than LeCaR. The result of the previous course's LeCaR tutorial, "fewer than both LRU and LFU", is true. Still, once the rival is ARC or memory grows, the result turns around.

**The workload.** On Zipf, SIEVE makes the fewest faults at `10` and `50` frames, and on the other two workloads the most. At `100` frames the difference between LeCaR, ARC and SIEVE is about 1% (`1354`, `1364`, `1369`). None of them is best on all three workloads.

## The same pattern in the papers

The SIEVE paper writes down its own limits as well:[1]

- **Size:** Compared with the learned LRB, LRB does better at small cache sizes (1% and 2% of the trace), SIEVE at larger ones. The authors' conjecture: in a large cache most objects have few requests, and not enough features build up for a learned model.
- **Workload:** SIEVE is not scan-resistant. In block cache workloads, where scans are frequent, its miss ratio is sometimes higher than LRU's. This is what you saw in the two phases and loop workloads above.
- **Average:** On `1559` traces from `7` sources, the mean miss ratio reduction from FIFO is `0.1883` for SIEVE, `0.1798` for ARC and `0.1774` for LIRS. For CACHEUS and LHD, which the paper counts among the algorithms that use machine learning, it is `0.1718` and `0.1551`.

These numbers too are measured by SIEVE's own authors. Like any paper's numbers for its own method, they should be read with the traces and sizes they were taken on.

## When reading a comparison

- **Which memory sizes?** One size is not enough. The size where the gain closes should be shown too.
- **Who is the rival?** A gain over LRU is not enough on its own. Strong rivals that do not learn, such as ARC, LIRS or SIEVE, should be in the comparison too.
- **Which workloads?** Block workloads with scans and loops and Zipf-like web workloads favour different algorithms.
- **Is there randomness?** The result of an algorithm that chooses at random, like LeCaR, changes with the seed; one run is not enough.
- **What is the cost?** The time and memory of a prediction do not show in the number of faults.

## Try it

- In the two phases table, run LeCaR with another seed: write `("LeCaR", lambda r, c: lecar(r, c, seed=2))` instead of `("LeCaR", lecar)`. At `10` frames, does the result get closer to ARC?
- On Zipf, change the exponent `0.8` to `1.0`: a few pages are requested even more often. Does the order change?

## What you learned

- An algorithm's gain depends on memory size; once memory is large enough, the difference between rules closes.
- A gain seen against LRU can shrink or turn around against a strong rival that does not learn.
- No algorithm is best on every workload; a comparison is read with its sizes, its rivals and its workloads.

## Sources

- [1] Zhang, Y., Yang, J., Yue, Y., Vigfusson, Y., Rashmi, K. V., "SIEVE is Simpler than LRU: an Efficient Turn-Key Eviction Algorithm for Web Caches", USENIX NSDI '24, §2, Algorithm 1, §3.1, Figure 1, §7.1–7.2.
