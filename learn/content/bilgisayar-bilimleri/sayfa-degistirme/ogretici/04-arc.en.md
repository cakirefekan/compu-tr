---
title: ARC, balancing recency and frequency
slug: arc
summary: Two lists for pages seen once and pages seen at least twice, two histories of evicted names: see how ARC resists a scan.
time: 30 min
---
## Why LRU breaks on a scan

We have seen LRU and its cheap approximation, Clock; yet rules based only on recency share a blind spot. Picture a 4-frame cache holding four **hot** pages that your program uses constantly: `1, 2, 3, 4`. Suddenly a file is read once from start to end, bringing in `100, 101, 102, 103` — pages that will never be requested again.

Because LRU asks only "when was this page used last?" (**recency**), it treats every one-time scan page as more valuable than the hot set: `100` evicts `1`, `101` evicts `2`, `102` evicts `3`, `103` evicts `4`. When the scan finishes, memory is full of junk and every hot page is gone.

That exposes a classic trade-off between two ideas:

- **Recency:** "Used a moment ago, so it may be needed again soon." Great for loops and phase changes.
- **Frequency:** "Used over and over, so it deserves to stay." Protects hot pages from one-time scans.

Neither rule wins on every workload, and even inside one program the right mix shifts over time. **ARC**, proposed by Megiddo and Modha in 2003, keeps the two kinds of pages in separate compartments and adjusts the balance automatically.

## Two compartments, a sliding wall, two ghost lists

Picture a shelf that holds `c` books, split down the middle by a **sliding divider wall**. Call the wall's distance from the left **`p`** (`0 ≤ p ≤ c`).

### 1. Two compartments: `T1` and `T2`

- **`T1` (left compartment, target size `p`):** pages seen only **once** recently. Every newcomer and every one-time scan page lands in this "quarantine" area first.
- **`T2` (right compartment, target size `c - p`):** pages seen **at least twice** recently — pages that have proven their worth.

**What does `p` actually do?** It is simply the position of the sliding wall between `T1` and `T2`:

- **Raise `p`** → wall slides right: `T1` widens, `T2` narrows (more room for recency).
- **Lower `p`** → wall slides left: `T1` narrows, `T2` widens (more room for frequency).

### 2. Ghost lists (`B1`, `B2`)

How does ARC know which way to slide the wall? Think of a library's **checkout card box**: when a book leaves the shelf, the book itself leaves memory, but a tiny card remembers just its **name**. ARC keeps two such ghost lists:

- **`B1` (ghost list 1):** only the names of pages evicted from `T1` (not in memory).
- **`B2` (ghost list 2):** only the names of pages evicted from `T2` (not in memory).

If a requested page is missing from RAM but its card sits in one of those boxes, ARC realizes "I evicted that too soon!":

- Card in **`B1`:** `T1` was too small → slide the wall right (**`p` grows**).
- Card in **`B2`:** `T2` was too small → slide the wall left (**`p` shrinks**).

:::check Quick check
q: When a requested page misses RAM but appears in ghost list `B1`, which way does the divider `p` move?
* `p` grows (widens `T1`)
- `p` shrinks (widens `T2`)
- `p` stays unchanged
why: A `B1` hit proves a page evicted from `T1` was dropped too soon, so ARC raises `p`, the target size for `T1`.
:::

### 3. Step size and the four cases

**Why is the step size `len(B2) / len(B1)`?** Instead of always nudging `p` by `1`, ARC compares the sizes of the two ghost lists. If `B1` is smaller than `B2` (`len(B1) < len(B2)`), a single hit inside the smaller list is a **stronger signal** that `T1` has been starved, so `p` jumps by `len(B2) / len(B1)` (which is `> 1`) instead of `1`, clamped so it never exceeds `c` (`min(..., c)`). For example, if `len(B1) = 2, len(B2) = 6`, a `B1` hit raises `p` by **`6 / 2 = 3`**; in the reverse case (`len(B1) = 6, len(B2) = 2`), `p` rises by only **`1`**. A `B2` hit works symmetrically: step `len(B1) / len(B2)` if `len(B2) < len(B1)`, otherwise `1`, floored at `0` (`max(..., 0)`).

On every reference one of four cases happens:

1. **Case I (hit in `T1` or `T2`):** the page is already in RAM. Since this is at least its second use, remove it from whichever list holds it and place it at the newest end of `T2`.
2. **Case II (ghost hit in `B1`):** missing from RAM, evicted from `T1`. Raise `p`, make room (`replace(x)`), remove from `B1`, and insert into `T2`.
3. **Case III (ghost hit in `B2`):** missing from RAM, evicted from `T2`. Lower `p`, make room (`replace(x)`), remove from `B2`, and insert into `T2`.
4. **Case IV (brand new page):** neither in RAM nor in either ghost list. Enter `T1` and trim old entries if needed. (Already written in the code.)

### Symbols and variables

- **`c`:** total number of RAM frames in the cache (`len(T1) + len(T2) ≤ c`); `T1` and `T2` share this budget.
- **`T1`:** in-memory list of pages seen **only once** recently (oldest left, newest right); the "recency" compartment.
- **`T2`:** in-memory list of hot pages requested **at least twice** (oldest left, newest right); the "frequency" compartment.
- **`B1`:** ghost log storing only the names of pages recently evicted from `T1` (uses no RAM); a hit here signals that `T1` was shrunk too far.
- **`B2`:** ghost log storing only the names of pages recently evicted from `T2` (uses no RAM); a hit here signals that `T2` was shrunk too far.
- **`p`:** target position of the sliding divider (`0 ≤ p ≤ c`) — the desired size of `T1`. Grows on a `B1` hit and shrinks on a `B2` hit.
- **`x`:** the page number requested by the program at the current step.
- **`step`:** how much `p` shifts on a ghost hit: the ratio of the larger rival ghost list to the hit list (`≥ 1`), or `1` otherwise.
- **`replace(x)`:** helper that frees one frame when full; evicts from `T1` (into `B1`) if `len(T1)` exceeds `p`, otherwise from `T2` (into `B2`).
- **`OrderedDict`:** Python ordered dictionary backing `T1`, `T2`, `B1`, and `B2`, giving `O(1)` lookup, removal (`pop`), and oldest-item eviction (`popitem(last=False)`).
- **`popitem(last=False)`:** pops and returns the oldest (leftmost) entry of an `OrderedDict` in `O(1)` time.

## Trace by hand

On a tiny `c = 2` cache, the string `1, 2, 1, 3, 2, 1, 4, 5, 1` hits all four cases. As you step through, watch `1` get promoted from `T1` to `T2` and watch the wall `p` slide during steps 5–6:

:::stepper arc
refs: 1, 2, 1, 3, 2, 1, 4, 5, 1
frames: 2
:::

| Step | Reference | Case | T1 | T2 | B1 | B2 | p |
|---|---|---|---|---|---|---|---|
| 1 | 1 | IV (new) | 1 | – | – | – | 0 |
| 2 | 2 | IV (new) | 1 2 | – | – | – | 0 |
| 3 | 1 | I (hit) | 2 | 1 | – | – | 0 |
| 4 | 3 | IV (new) | 3 | 1 | 2 | – | 0 |
| 5 | 2 | II (B1) | 3 | 2 | – | 1 | 1 |
| 6 | 1 | III (B2) | – | 2 1 | 3 | – | 0 |
| 7 | 4 | IV (new) | 4 | 1 | 3 | 2 | 0 |
| 8 | 5 | IV (new) | 5 | 1 | 4 | 2 | 0 |
| 9 | 1 | I (hit) | 5 | 1 | 4 | 2 | 0 |

Watch three moments:

- **Step 3:** On its second access, `1` moves out of `T1` to the newest end of `T2`.
- **Steps 5–6:** `2` hits in `B1`, raising `p: 0 → 1` (`len(B1) = 1 >= len(B2) = 0`, step `1`). Right after, `1` hits in `B2`, pulling `p: 1 → 0` (`len(B2) = 1 >= len(B1) = 0`, step `1`).
- **Steps 7–9 (scan resistance):** Because `p = 0`, `T1` wants to stay empty; at step 7 `replace(4)` evicts the oldest `T2` page (`2`) to `B2` and puts `4` into `T1`. When `5` arrives at step 8, `len(T1) = 1 > p = 0`, so `4` is evicted from `T1` — hot `1` in `T2` is untouched and hits at step 9.

## Write Cases I, II and III

> **Note:** All four lists in `sayfa.py` are `OrderedDict` objects. The **front is oldest** and the **end is newest**:
> - `T1.pop(x)` removes `x` from the list.
> - `T2[x] = True` inserts `x` at the **newest** end of `T2`.
> - `T1.popitem(last=False)` removes and returns the oldest entry (used inside the pre-written `replace(x)`).

Inside `arc()`, `replace(x)` and Case IV are pre-written; comparison helpers (`lru()` and `opt()`) live in hidden `yardimcilar.py`. Fill in the three core rules:

1. **Case I (hit in `T1` or `T2`):** Remove the page from whichever list holds it and promote it to the newest end of `T2`.
2. **Case II (ghost hit in `B1`):** `T1` was too short. Compute the ratio-weighted step and raise `p` without exceeding `c`.
3. **Case III (ghost hit in `B2`):** `T2` was too short. Compute the symmetric step and lower `p` without dropping below `0`.

The workload has three parts (`c = 6` frames):

- A hot set of four pages (`1–4`) is read three times and settles in `T2`.
- Two different six-page loops (`20–25` and `30–35`) are read three times each; they hit `B1` and push `p` up.
- A new four-page hot set (`40–43`) alternates with five scans of ten new pages each; during the scans, `B2` hits pull `p` back down to protect the hot set.

:::terminal data-title="ARC" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
In arc(), write Case I (promote a hit to T2), Case II (raise p on a B1 hit) and Case III (lower p on a B2 hit).
```python sayfa.py
from collections import OrderedDict
import math


def arc(refs, c):
    T1 = OrderedDict()  # seen once recently (in cache)
    T2 = OrderedDict()  # seen at least twice recently (in cache)
    B1 = OrderedDict()  # names evicted from T1 (ghost)
    B2 = OrderedDict()  # names evicted from T2 (ghost)
    p = 0.0             # target size of T1 (sliding divider wall)
    faults = 0          # total page faults

    # Pre-written: evict one victim and record its name in B1 or B2
    def replace(x):
        if T1 and (len(T1) > p or (x in B2 and len(T1) == p)):
            y, _ = T1.popitem(last=False)
            B1[y] = True
        else:
            y, _ = T2.popitem(last=False)
            B2[y] = True

    for x in refs:
        if x in T1 or x in T2:
            # TODO: Case I (hit): remove the page from its list and place it at the newest end of T2
            pass
            continue
        faults += 1
        if x in B1:
            # TODO: Case II (B1 hit): raise p up to c
            replace(x)
            B1.pop(x)
            T2[x] = True
        elif x in B2:
            # TODO: Case III (B2 hit): lower p down to 0
            replace(x)
            B2.pop(x)
            T2[x] = True
        else:
            # Pre-written: Case IV — brand new page enters T1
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
from sayfa import arc

tests = [
    ("Case I (promote hit to T2) [1,2,1,3,1], c=2", [1, 2, 1, 3, 1], 2, 3, "Remove the hit page from T1 and insert it at the newest end of T2."),
    ("Hand-traced string (Cases I+II+III), c=2", [1, 2, 1, 3, 2, 1, 4, 5, 1], 2, 7, "Raise p on B1 hits and lower p on B2 hits."),
    ("B1 growth [1,2,3]*3, c=2", [1, 2, 3, 1, 2, 3, 1, 2, 3], 2, 9, "Check the Case II step formula and min(..., c) cap."),
    ("B2 scan protection [1,2,1,2,3,4,1,5,6,1], c=2", [1, 2, 1, 2, 3, 4, 1, 5, 6, 1], 2, 7, "Case III should lower p and protect hot page 1 in T2."),
]
ok = True
for name, refs, c, exp, hint in tests:
    got = arc(refs, c)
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
from sayfa import arc
from yardimcilar import lru, opt

# Part 1: hot set (1-4) settles in T2
# Part 2: two 6-page loops (20-25, 30-35) hit B1 and raise p
hot = [40, 41, 42, 43]
refs = [1, 2, 3, 4] * 3 + list(range(20, 26)) * 3 + list(range(30, 36)) * 3 + hot * 3

# Part 3: hot set (40-43) alternates with five 10-page scans
for s in range(1, 6):
    refs += list(range(s * 100, s * 100 + 10)) + hot * 3

print(f"LRU {lru(refs, 6)}, ARC {arc(refs, 6)}, OPT {opt(refs, 6)}")
```
```expect
LRU 90, ARC 80, OPT 70
```
:::
:::hint Hint 1
In Case I the page is in either `T1` or `T2`: pop it with `(T1 if x in T1 else T2).pop(x)` and insert `T2[x] = True` at the newest end of `T2`.
:::

:::hint Hint 2
Case II (`x in B1`): let `step` be `1 if len(B1) >= len(B2) else len(B2) / len(B1)` and set `p = min(p + step, c)`. Case III (`x in B2`): symmetrically let `step` be `1 if len(B2) >= len(B1) else len(B1) / len(B2)` and set `p = max(p - step, 0)`.
:::

:::hint Solution
```python
# Case I:
(T1 if x in T1 else T2).pop(x)
T2[x] = True

# Case II (if x in B1:):
p = min(p + (1 if len(B1) >= len(B2) else len(B2) / len(B1)), c)

# Case III (elif x in B2:):
p = max(p - (1 if len(B2) >= len(B1) else len(B1) / len(B2)), 0)
```
:::

## What you saw

| Rule | Faults |
|---|---|
| LRU | 90 |
| ARC (Case I missing) | 90 |
| ARC (`p` never adapted) | 86 |
| ARC (only Case II written) | 135 |
| ARC (Cases I, II and III written) | 80 |
| OPT | 70 |

- With Case I missing, no page ever moves to `T2`; ARC falls back to LRU (90 faults).
- With Cases II and III missing, `p` stays at `0` from start to end: 86 faults.
- With only Case II written, `B1` hits push `p` up to `6`, and because `B2` hits never pull it back down, the scans wipe the hot set out of `T2`: 135 faults, worse than LRU.
- With all three rules in place, `p` rises to `6` for the six-page loops and drops back to `1` during the scans; the hot set `40..43` survives in `T2`, bringing ARC down to 80 faults (LRU 90, OPT 70).

## Try it

Temporarily comment out **the `p` decrease in Case III** inside `arc()` and run `ornekler.py`: watch faults jump from `80` to `135` without `B2` feedback (then uncomment it again!).

## What you learned

- ARC keeps pages seen once and pages seen at least twice in separate compartments (`T1`, `T2`); `p` is the sliding wall between them.
- Ghost lists (`B1`, `B2`) remember only the names of evicted pages to decide which way and how far to slide `p`.
- Because one-time scan pages cannot evict frequently used ones, ARC resists scans.

## Sources

- N. Megiddo, D. S. Modha, "ARC: A Self-Tuning, Low Overhead Replacement Cache", USENIX FAST '03, Figure 4; [USENIX PDF](https://www.usenix.org/legacy/events/fast03/tech/full_papers/megiddo/megiddo.pdf).
