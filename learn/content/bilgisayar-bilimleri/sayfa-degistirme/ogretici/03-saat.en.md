---
title: Clock, a cheap approximation to LRU
slug: clock
summary: One use bit per page and a hand turning around the frames: trace Multics' second-chance algorithm by hand, write it and see where it parts ways with LRU.
time: 25 min
---
LRU updates its order on every reference. Corbató describes the algorithm built for Multics as "an approximation to LRU with the implementation simplicity and low cost of FIFO". In this tutorial you will trace **Clock** (also called **second chance**) by hand, then write it from scratch.

## How it works

The setup Corbató describes:

- Each page has a **use bit** in its page table; every reference to the page (including when it is first loaded) sets that bit to `1`.
- The frames sit in a circular list; a **hand** visits them in turn.
- When a new page needs room, the hand checks the bit of the page it points to: if `1`, it keeps the page; if `0`, it evicts it. Either way the bit is cleared and the hand advances.

A hit changes no list, only sets a bit to `1`; that is how it avoids LRU's work on every reference. A page with bit `1` stays for another round: it gets a second chance.

## Trace by hand

Let the reference string be `1, 2, 3, 4, 2, 1, 4, 2, 5, 4` with 3 frames. Each frame is written as `page:bit`; `→` marks where the hand points **after** that step:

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

## Write Clock

In `clock()`, `slots` holds the frames, `bits` the use bits, `hand` the hand's position and `where` maps each loaded page to its frame index. `where` acts like a real system's page table, so a hit reaches the frame's bit in `O(1)` time without scanning `slots`. Fill in the body of `for p in refs:`:

1. **Hit (`p in where`):** set the page's use bit (`bits[where[p]]`) to `1` and continue.
2. **Miss — free slot (`None in slots`):** pick the first empty index (`slots.index(None)`).
3. **Miss — cache full:** while the bit at `hand` is `1`, clear it to `0` and advance `hand` circularly (`(hand + 1) % frames`). The first slot with bit `0`, `i = hand`, is the victim: delete the evicted page from `where` and advance `hand` by one.
4. Install the new page with `slots[i]`, `bits[i] = 1` and `where[p] = i`.

:::terminal data-title="Clock" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
Complete the loop in clock(): set the bit to 1 on a hit; on a miss without a free slot sweep past pages with bit 1 (clearing each to 0), evict the first page with bit 0, install the new page and advance the hand.
```python sayfa.py
from collections import OrderedDict, deque
import math, random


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


def clock(refs, frames):
    slots, bits, hand, where, faults = ([None] * frames, [0] * frames, 0, {}, 0)
    for p in refs:
        # TODO: on a hit set the use bit to 1; on a miss count a fault, if full sweep the hand,
        # remove the victim from where and advance the hand; place the new page with bit=1
        pass
    return faults
```
```python ornekler.py
from sayfa import fifo, lru, clock

refs = [1, 2, 3, 4, 2, 1, 4, 2, 5, 4]
print(f"Second chance and approximation: FIFO {fifo(refs, 3)}, Clock {clock(refs, 3)}, LRU {lru(refs, 3)}")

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

## What you learned

- Clock lowers LRU's hit cost by setting a single use bit to `1` instead of reordering a list.
- Giving pages with bit `1` a second chance lets it beat FIFO.
- A single bit loses the recency order among pages whose bits are all `1`, so it only approximates LRU and remains open to Belady's anomaly.

## Sources

- F. J. Corbató, "A Paging Experiment with the Multics System", section "The Multics Paging Algorithm"; [Multicians copy](https://multicians.org/paging-experiment.pdf).
