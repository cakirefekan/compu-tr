---
title: Clock, a cheap approximation to LRU
slug: clock
summary: One use bit per page and a hand turning around the frames: trace Multics' second-chance algorithm by hand, write it and see where it parts ways with LRU.
time: 25 min
---
## LRU's hidden cost

LRU works well, but it has an expensive habit: **even on a hit**, it moves the page to the front of its list. A real CPU sees millions of memory accesses per second; unlinking and relinking list nodes on every access is far too costly.

Corbató described a cheaper way built for Multics: never reorder a list on a hit. Instead, place a **single-bit light** (**use bit**: `0` or `1`) next to each frame and walk the frames in a **circle**. This algorithm is called **Clock** (or **second chance**).

## The circle and the second chance

- Each page has a **use bit**; every reference (including its initial load) sets that bit to `1`. No list is reordered!
- The frames sit in a circular array; a **hand** (`hand`) visits the seats in turn.
- When a new page needs room, the hand checks the bit of the seat it points to:
  - **If `1`:** "Used recently — give it a **second chance**!" Clear the bit to `0`, keep the page, and advance the hand.
  - **If `0`:** "Nobody wanted it during its second chance either." Evict it, place the new page there with bit `1`, and advance the hand.

### Symbols and variables

- **`frames`:** number of seats (frames) around the clock ring; indices wrap circularly from `0` to `frames - 1`.
- **`slots`:** list of length `frames` recording which page occupies each seat (`seat index → page`; empty seats hold `None`).
- **`bits`:** second-chance (use) bit for each seat (`0` or `1`). Access sets it to `1`; as the hand sweeps past, it clears `1` to `0` and evicts the first `0`.
- **`hand`:** seat index currently under the clock hand (`0..frames - 1`). Advances circularly via `(hand + 1) % frames`.
- **`where`:** reverse dict mapping each loaded page to its seat index (`page → seat index`), enabling `O(1)` hit checks without scanning `slots`.
- **`p`:** the page number requested by the program at the current step.
- **`i`:** target seat index where the new page will be placed (the first empty seat if available, otherwise the victim seat chosen by the hand).
- **`faults`:** total number of misses (steps where the requested page was not in memory).
- **`None`:** Python's empty-value sentinel; here it marks a frame that holds no page yet.
- **`O(1)`:** constant time — `p in where` and `bits[where[p]] = 1` finish in a single step no matter how many frames exist.

**How do we advance circularly?** After the last slot (`frames - 1`), the hand wraps back to `0`:

```python
hand = (hand + 1) % frames
```

When `frames = 3`, this steps `0 → 1 → 2 → 0 → 1 → ...` like a clock.

## Trace by hand

Let the reference string be `1, 2, 3, 4, 2, 1, 4, 2, 5, 4` with `3` frames. Each frame is written as `page:bit`; `→` marks where the hand points **after** that step. Watch the second chance at steps 5–6 and notice how all three bits become `1` at step 8:

:::stepper clock
refs: 1, 2, 3, 4, 2, 1, 4, 2, 5, 4
frames: 3
:::

| Step | Reference | Frames (`page:bit`, `→` hand) | Result | Evicted |
|---|---|---|---|---|
| 1 | 1 | →1:1 – – | **fault** |  |
| 2 | 2 | →1:1 2:1 – | **fault** |  |
| 3 | 3 | →1:1 2:1 3:1 | **fault** |  |
| 4 | 4 | 4:1 →2:0 3:0 | **fault** | 1 |
| 5 | 2 | 4:1 →2:1 3:0 | hit |  |
| 6 | 1 | →4:1 2:0 1:1 | **fault** | 3 |
| 7 | 4 | →4:1 2:0 1:1 | hit |  |
| 8 | 2 | →4:1 2:1 1:1 | hit |  |
| 9 | 5 | 5:1 →2:0 1:0 | **fault** | 4 |
| 10 | 4 | 5:1 4:1 →1:0 | **fault** | 2 |

Watch three moments:

- **Step 4:** Because every bit is `1`, the hand makes a full sweep, clears all bits to `0` and evicts `1`.
- **Steps 5–6 (second chance):** When `2` hits, the list stays put and only its bit becomes `1`. When `1` arrives, the hand gives `2` a second chance (`2:1 → 2:0`) and evicts `3`; FIFO evicted `2` here.
- **Steps 8–10 (why *approximate* LRU?):** After step 8 all three pages have bit `1`. LRU knows `1` is oldest and evicts it at step 9; single-bit Clock forgets which of the three is older, evicts `4` at the hand, and faults again when `4` returns at step 10.

## Parking-lot ledger: why keep `where` alongside `slots`?

In `clock()` you will see both `slots` and `where`. Picture a **parking lot**:

- **`slots` (`spot → page`):** the row of parking spots. When the hand asks "which page is parked in spot `2`?", `slots[2]` answers immediately.
- **`where` (`page → spot`):** the ledger at the gate. When page `5` arrives and we ask "is it already parked, and if so in which spot?", `p in where` and `where[p]` answer in `O(1)` time **without walking the whole lot**.

Keep both in sync: if you forget **`del where[slots[i]]`** when evicting a page, the ledger will keep pretending that evicted page is still in memory!

> **Note:** `while bits[hand]:` is Python shorthand for `while bits[hand] == 1:` (`1` is truthy, `0` is falsy). When clearing a bit, be sure to use assignment **`=`** (`bits[hand] = 0`), not comparison `==`.

## Write Clock

Complete the loop inside `clock()` (comparison helpers `fifo()` and `lru()` live in hidden `yardimcilar.py`):

1. **Hit:** If the page already sits in a slot, refresh its use bit to `1` and continue without counting a fault.
2. **Miss & room selection:** Increment faults. Pick the first empty slot if one exists; otherwise sweep the hand circularly, clearing `bit = 1` entries to `0` until finding the first `0`, delete the evicted page from `where`, and advance the hand one more step.
3. **Install:** Place the new page with `bit = 1` in the chosen slot and update `where`.

:::terminal data-title="Clock" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
Complete the loop in clock(): set the bit to 1 on a hit; on a miss without a free slot sweep past pages with bit 1 (clearing each to 0), evict the first page with bit 0, install the new page and advance the hand.
```python sayfa.py
def clock(refs, frames):
    slots = [None] * frames   # parking spots: index -> page (None if empty)
    bits = [0] * frames       # use bits: 0 or 1
    hand = 0                  # current spot index of the hand
    where = {}                # gate ledger: page -> index (O(1) lookup)
    faults = 0                # total page faults

    for p in refs:
        # TODO: on a hit set the use bit to 1; on a miss count a fault, if full sweep the hand,
        # remove the victim from where and advance the hand; place the new page with bit=1
        pass
    return faults
```
```python yardimcilar.py hidden
from collections import OrderedDict, deque


def fifo(refs, frames):
    queue, inside, faults = (deque(), set(), 0)
    for p in refs:
        if p in inside:
            continue
        faults += 1
        if len(queue) == frames:
            inside.discard(queue.popleft())
        queue.append(p)
        inside.add(p)
    return faults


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
```
```python kontrol.py hidden
from sayfa import clock

tests = [
    ("Cold load [1,2,3], 3 frames", [1, 2, 3], 3, 3, "Count a fault when filling empty slots."),
    ("Wraparound & where cleanup [1,2,3,4,1], 3 frames", [1, 2, 3, 4, 1], 3, 5, "Delete the evicted page from where and wrap hand with % frames."),
    ("Second chance (hand-traced string), 3 frames", [1, 2, 3, 4, 2, 1, 4, 2, 5, 4], 3, 7, "On a hit set bits[where[p]] = 1 ('=' not '=='); getting 8 means second chance is missing."),
    ("Belady 4 frames", [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], 4, 10, "Make sure the hand advances one step after evicting the victim."),
]
ok = True
for name, refs, frames, exp, hint in tests:
    got = clock(refs, frames)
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
from sayfa import clock
from yardimcilar import fifo, lru

# 1. Second chance and LRU approximation test (same string traced above)
refs = [1, 2, 3, 4, 2, 1, 4, 2, 5, 4]
print(f"Second chance and approximation: FIFO {fifo(refs, 3)}, Clock {clock(refs, 3)}, LRU {lru(refs, 3)}")

# 2. Belady string: does Clock escape the anomaly?
belady = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
for frames in (3, 4):
    print(f"Belady ({frames} frames): FIFO {fifo(belady, frames)}, Clock {clock(belady, frames)}, LRU {lru(belady, frames)}")
```
```expect
Second chance and approximation: FIFO 8, Clock 7, LRU 6
Belady (3 frames): FIFO 9, Clock 9, LRU 10
Belady (4 frames): FIFO 10, Clock 10, LRU 8
```
:::
:::hint Hint 1
Handle hits first with `if p in where:`: set `bits[where[p]] = 1` and `continue`. On a miss, remember `faults += 1` and handle free slots (`None in slots`).
:::

:::hint Hint 2
When full, loop `while bits[hand]:` setting `bits[hand] = 0` (assignment `=`, not `==`) and `hand = (hand + 1) % frames`. Then `i = hand`, `del where[slots[i]]`, `hand = (hand + 1) % frames`; finally `slots[i], bits[i], where[p] = (p, 1, i)`.
:::

:::hint Solution
```python
if p in where:
    bits[where[p]] = 1
    continue
faults += 1
if None in slots:
    i = slots.index(None)
else:
    while bits[hand]:
        bits[hand] = 0
        hand = (hand + 1) % frames
    i = hand
    del where[slots[i]]
    hand = (hand + 1) % frames
slots[i], bits[i], where[p] = (p, 1, i)
```
:::

## What you saw

- **On the first string (`FIFO 8, Clock 7, LRU 6`):** Clock beats FIFO thanks to the second chance it gives `2`. Yet after step 8 all bits are `1`, so it forgets which page is oldest, evicts `4` instead of `1` at step 9 and trails LRU by one fault.
- **On the Belady string (`9 → 10`):** On the familiar string from tutorials 1 and 2, LRU drops from `10` to `8` while **Clock suffers Belady's anomaly just like FIFO (`9 → 10`)**. Because a single bit does not maintain a full stack order, adding frames does not guarantee fewer faults.

Corbató puts this algorithm in a family: with a `k`-bit register recording each page's use over the last `k` intervals, `k = 0` is FIFO (no use information at all); `k = 1` is the Clock you wrote here, used in Multics; larger `k` moves closer to LRU at the cost of more bits and scanning per page.

## Try it

Build a sequence for `3` frames where **Clock makes at least `2` fewer faults than FIFO**, and test it in `ornekler.py`.

## What you learned

- Clock lowers LRU's hit cost by setting a single use bit to `1` instead of reordering a list.
- Keeping `slots` (spot → page) and `where` (page → spot) in sync gives `O(1)` hit lookup.
- A single bit loses the recency order among pages whose bits are all `1`, so it only approximates LRU and remains open to Belady's anomaly.

## Sources

- F. J. Corbató, "A Paging Experiment with the Multics System", section "The Multics Paging Algorithm"; [Multicians copy](https://multicians.org/paging-experiment.pdf).
