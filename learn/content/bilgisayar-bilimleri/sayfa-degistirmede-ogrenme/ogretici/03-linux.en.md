---
title: Two lists and the refault distance in Linux
slug: linux
summary: Trace and build the active and inactive lists Linux keeps for file pages, the evicted page's shadow entry and the refault distance.
time: 25 min
---
## How does a real kernel decide?

A real operating system kernel uses none of the earlier algorithms verbatim. Linux's `mm/workingset.c` manages file pages (documents, code files read from disk, etc.) with **two separate lists**:

- **`inactive` (waiting room):** Every newly loaded file page enters here first. When memory fills up, victims are reclaimed from here.
- **`active` (VIP room):** A page hit a **second time** while waiting in `inactive` has proven its worth and gets promoted here. If `active` exceeds its cap `active_max`, its oldest pages step down into `inactive`.

On its own this resists scans: one-time pages are born and die in `inactive`, while frequently used pages stay safe in `active`.

## The catch and Linux's fix: shadow entries and the `age` counter

There is one blind spot: if a program switches to a **new working set** that does not fit inside `inactive`, its pages get evicted before their second access and can **never reach `active`**. Linux fixes this with three small pieces.

### 1. The blind spot and event counter (`age`)

Concrete blind spot: with `c = 4` frames, if `active` holds `1, 2` and a new working set `3, 4, 5` arrives, the `2`-slot `inactive` list overflows — `3` gets evicted before its second hit, so it can **never reach `active`**.

Why not measure seconds? A computer might sit idle for 10 seconds; what actually matters is **"how much memory pressure happened while this page was gone?"** So instead of a wall clock, Linux keeps an event counter **`age` (`nonresident_age`)** and bumps it by `1` on every **eviction** and every **promotion to `active`**.

### 2. The shadow log (`shadow`)

When an evicted page (`victim`) leaves RAM, its data is gone, but its name and the current `age` value (`E`) stay recorded in `shadow`: `shadow[victim] = age` (much like ARC's ghost lists!).

### 3. Refault distance (`R - E <= len(active)`)

When that evicted page returns and the counter is now `R`, the difference **`R - E`** tells you how many evictions/promotions occurred while it was gone.

- **Concrete example:** Suppose `active` holds `2` pages, page `3` was evicted at `E = 2`, and it returns at `R = 4`: **`R − E = 4 − 2 = 2 ≤ len(active) (2)`**. Only `2` pages worth of churn happened while `3` was away → *"If `active`'s space had been given to `3`, it would never have been evicted!"* Seeing that, Linux sends `3` straight into **`active`**.

:::check Quick check
q: With `2` pages in `active`, a page found in `shadow` returns with `R - E = 3`. Where does it enter?
- Directly into `active`
* Into `inactive`
- It is discarded immediately
why: Because `3 > len(active)` (`2`), the page was away too long relative to `active`'s size, so it enters `inactive` to prove itself again.
:::

### Symbols and variables

- **`c`:** total number of frames in the cache (`len(inactive) + len(active) ≤ c`).
- **`active_max`:** upper bound on the `active` list (default `c // 2`); when exceeded, the oldest active page is demoted back to `inactive`.
- **`inactive`:** waiting list for newly arriving or cooling pages (`OrderedDict`: front is oldest / evicted first, back is newest).
- **`active`:** hot list for pages that proved themselves by returning (`OrderedDict`: front is oldest / demoted first, back is newest).
- **`age` (`nonresident_age`):** global counter incremented by `1` on every eviction and every promotion into `active`; tracks memory pressure as an event clock.
- **`shadow`:** shadow log mapping `evicted page → age at eviction`; remembers when evicted pages left RAM (unbounded in this simplified model).
- **`victim`:** the page popped from the front of `inactive` when memory is full; its name and current `age` are written into `shadow[victim]`.
- **`p`:** the page number requested by the program at the current step.
- **`E`:** the `age` stamp recorded when the page was previously evicted (retrieved via `shadow.pop(p)`).
- **`R`:** the current `age` value when the page returns (refaults) into memory.
- **`R − E`:** refault distance — how many evictions/promotions happened while the page was gone. If `R − E ≤ len(active)`, it goes straight to `active`.
- **`OrderedDict`:** Python dictionary maintaining front/back order for both `inactive` and `active`, giving `O(1)` lookup, reordering, and `popitem(last=False)`.
- **`popitem(last=False)`:** pops and returns the oldest (front) entry of `inactive` or `active` in `O(1)` time as a `(page, True)` pair.

## Trace by hand

On a tiny `c = 4`, `active_max = 2` cache, follow `1, 2, 1, 2, 3, 4, 5, 3, 4, 5`. Watch steps 8–10 closely to see `3` and `5` jump straight into `active` when their distance is `2 ≤ len(active)`:

:::stepper linux
refs: 1, 2, 1, 2, 3, 4, 5, 3, 4, 5
frames: 4
active: 2
:::

| Step | Reference | `inactive` | `active` | `shadow` (`page:E`) | `age` | What happened |
|---|---|---|---|---|---|---|
| 1–2 | 1, 2 | `1 2` | – | – | 0 | cold load |
| 3–4 | 1, 2 | – | `1 2` | – | 2 | 2nd access → `active` |
| 5–6 | 3, 4 | `3 4` | `1 2` | – | 2 | new set in `inactive` |
| 7 | 5 | `4 5` | `1 2` | `3:2` | 3 | evicted `3` (`E=2`) |
| 8 | 3 | `5 1` | `2 3` | `4:3` | 5 | evicted `4` (`E=3`); `3` has `R−E = 4−2 = 2 ≤ 2` → `active`! `1` demoted |
| 9 | 4 | `1 4` | `2 3` | `5:5` | 6 | evicted `5` (`E=5`); `4` has `R−E = 6−3 = 3 > 2` → `inactive` |
| 10 | 5 | `4 2` | `3 5` | `1:6` | 8 | evicted `1` (`E=6`); `5` has `R−E = 7−5 = 2 ≤ 2` → `active`! `2` demoted |

At step 8 (`3`) and step 10 (`5`), the distance is `2 ≤ len(active)`, so both jump straight into `active` and push old `1, 2` down. At step 9, `4`'s distance is `3 > 2`, so it waits in `inactive`. (The `age` column shows the value at the **end** of each step, after any promotion, whereas `R` in `R − E` is the intermediate value right after eviction — so step 8 checks `R = 4` and ends at `age = 5`.)

## Write the miss branch and rebalancing

> **Note:** Both `inactive` and `active` are `OrderedDict` objects (**front is oldest, back is newest**):
> - `inactive.popitem(last=False)` removes and returns the oldest entry as `(victim, _)`.
> - `shadow.pop(p)` returns `p`'s shadow value (`E`) and removes it from `shadow`. (Always guard with `p in shadow and ...`: short-circuiting ensures `.pop(p)` runs only when `p` exists!)

Inside `linux2q()`, the `active` and `inactive` hit paths are ready; comparison helpers (`lru`, `opt`, `arc`) live in hidden `yardimcilar.py`. Complete the miss branch and `active_max` rebalancing:

1. **Eviction when full:** Pop the oldest from `inactive` if non-empty (else from `active`); record its eviction `age` in `shadow` and increment `age` by `1`.
2. **Shadow check & placement:** If the page is in `shadow`, compute its refault distance (`R − E`); if it does not exceed `len(active)`, place it straight into `active` and increment `age` by `1`, otherwise put it in `inactive`.
3. **Active list rebalancing (outside `else:`):** While `active` exceeds `active_max`, demote its oldest page to the newest end of `inactive`.

:::terminal data-title="Linux" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
In linux2q(), write the miss branch (eviction, shadow entry, refault distance rule) and the active_max rebalancing.
```python sayfa.py
from collections import OrderedDict


def linux2q(refs, c, active_max=None):
    if active_max is None:
        active_max = c // 2
    inactive = OrderedDict()   # waiting list: front is oldest, back is newest
    active = OrderedDict()     # hot/active list: front is oldest, back is newest
    shadow = {}                # shadow log: evicted page -> age at eviction (E)
    age = 0                    # eviction & promotion counter (memory pressure)
    faults = 0                 # total page faults

    for p in refs:
        if p in active:
            # Pre-written: active hit — move to newest end
            active.move_to_end(p)
            continue
        if p in inactive:
            # Pre-written: inactive hit — promote to active and bump age
            del inactive[p]
            active[p] = True
            age += 1
        else:
            faults += 1
            # TODO: if full evict and store shadow[victim] = age (+ age += 1);
            # if refault distance <= len(active) put p in active (+ age += 1), else inactive
            pass
        # TODO: while len(active) > active_max, demote oldest from active to inactive
    return faults
```
```python yardimcilar.py hidden
from collections import OrderedDict
import math


def lru(refs, frames):
    cache, faults = OrderedDict(), 0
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
    cache, faults = set(), 0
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
    T1, T2, B1, B2 = OrderedDict(), OrderedDict(), OrderedDict(), OrderedDict()
    p, faults = 0.0, 0

    def replace(x):
        if T1 and (len(T1) > p or (x in B2 and len(T1) == p)):
            y, _ = T1.popitem(last=False); B1[y] = True
        else:
            y, _ = T2.popitem(last=False); B2[y] = True

    for x in refs:
        if x in T1 or x in T2:
            (T1 if x in T1 else T2).pop(x); T2[x] = True
            continue
        faults += 1
        if x in B1:
            p = min(p + (1 if len(B1) >= len(B2) else len(B2) / len(B1)), c)
            replace(x); B1.pop(x); T2[x] = True
        elif x in B2:
            p = max(p - (1 if len(B2) >= len(B1) else len(B1) / len(B2)), 0)
            replace(x); B2.pop(x); T2[x] = True
        else:
            if len(T1) + len(B1) == c:
                if len(T1) < c:
                    B1.popitem(last=False); replace(x)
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
```
```python kontrol.py hidden
from sayfa import linux2q

tests = [
    ("Cold load [1,2,3,4], c=4", [1, 2, 3, 4], 4, 4, "Each new page enters inactive and counts as a fault."),
    ("Eviction & R−E check [1,2,3,4,1,2,5,3,4], c=4", [1, 2, 3, 4, 1, 2, 5, 3, 4], 4, 7, "Check shadow[victim] = age and age - shadow.pop(p) <= len(active)."),
    ("Active rebalancing [1,2,3,4,1,2,3,4,5,3], c=4", [1, 2, 3, 4, 1, 2, 3, 4, 5, 3], 4, 5, "When active exceeds active_max, demote oldest to inactive (keep while outside else:!)."),
    ("Phase change, c=10", list(range(1, 6)) * 4 + list(range(100, 107)) * 30, 10, 19, "Without the shadow rule this fails at 215 faults."),
]
ok = True
for name, refs, c, exp, hint in tests:
    got = linux2q(refs, c)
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
from sayfa import linux2q
from yardimcilar import lru, arc, opt

# 1. Phase change: 1-5 settle in active, then seven new pages loop 30 times.
refs = list(range(1, 6)) * 4 + list(range(100, 107)) * 30
print(f"Phase change: LRU {lru(refs, 10)}, Linux {linux2q(refs, 10)}")

# 2. Scan: a six-page hot set read twice alternates with 15 one-time pages (30 rounds).
scan, nxt = [], 100
for _ in range(30):
    scan += list(range(1, 7)) * 2 + list(range(nxt, nxt + 15))
    nxt += 15
print(f"Scan: LRU {lru(scan, 10)}, Linux {linux2q(scan, 10)}, ARC {arc(scan, 10)}, OPT {opt(scan, 10)}")
```
```expect
Phase change: LRU 12, Linux 19
Scan: LRU 630, Linux 485, ARC 456, OPT 456
```
:::
:::hint Hint 1
If full, evict with `inactive.popitem(last=False)` if `inactive` is non-empty (else from `active`), store `shadow[victim] = age`, and increment `age`.
:::

:::hint Hint 2
If `p in shadow and age - shadow.pop(p) <= len(active):`, insert `active[p] = True` and increment `age`; otherwise insert `inactive[p] = True`. Finally demote from `active` to `inactive` while `len(active) > active_max`.
:::

:::hint Solution
```python
        else:
            faults += 1
            if len(inactive) + len(active) == c:
                victim, _ = inactive.popitem(last=False) if inactive else active.popitem(last=False)
                shadow[victim] = age
                age += 1
            if p in shadow and age - shadow.pop(p) <= len(active):
                active[p] = True
                age += 1
            else:
                inactive[p] = True
        # outside the else: branch (also runs after an inactive hit):
        while len(active) > active_max:
            q, _ = active.popitem(last=False)
            inactive[q] = True
```
:::

## What you saw

- **Phase change:** Without the rule, the seven new pages do not fit in the inactive list's five slots (`215` faults). With it, returning pages with a short distance move straight into `active` and push out old `1–5`: **`19` faults**. LRU does better here (`12`), because seven pages fit in ten frames.
- **Scan:** Where the two lists shine is on scans. With a six-page hot set interrupted by `15` one-time pages, LRU makes **`630`** faults, Linux's two lists **`485`**, ARC and OPT **`456`**.

## Limits of the model

- Only file pages; the anon terms of the kernel's condition are left out.
- The comment gives no threshold for "too big"; here the active list holds at most `5` pages.
- Ordered lists stand in for clocks; shadow entries are never removed.

## Multi-generational LRU

Linux's newer Multi-Gen LRU splits pages into **generations** of similar recency.[2] Aging produces young generations; eviction consumes old ones. The document describes the two as a producer-consumer model. Pages accessed several times through file descriptors are split into tiers. A feedback loop modelled after a PID controller watches refaults in the tiers to decide whether anonymous or file pages are evicted.

## Try it

In `ornekler.py`, pass `active_max=2` and then `active_max=8` to `linux2q(refs, 10)` and `linux2q(scan, 10)` to see how the active-list cap shifts the balance between phase change and scans.

## What you learned

- Linux keeps file pages in two lists, `inactive` and `active`; a second access moves a page to `active`.
- `age` counts evictions/promotions (memory pressure) instead of seconds; the evicted page's shadow entry (`E`) is saved in its place.
- If the refault distance (`R - E`) is at most `len(active)`, the page activates immediately so new working sets do not get stuck and scans cost far fewer faults than LRU.

## Sources

- [1] Linux, header comment of `mm/workingset.c` ([source](https://raw.githubusercontent.com/torvalds/linux/master/mm/workingset.c)): sections "Double CLOCK lists", "Refaulting inactive pages", "Implementation".
- [2] Linux, Multi-Gen LRU design document ([docs.kernel.org](https://docs.kernel.org/next/mm/multigen_lru.html)): "Workflow overview", "Aging", "Eviction".
