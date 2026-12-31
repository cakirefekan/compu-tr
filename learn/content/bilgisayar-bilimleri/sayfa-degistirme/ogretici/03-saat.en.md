---
title: Clock, a cheap approximation of LRU
slug: clock
summary: A use bit for every page and a hand turning round the frames: write Multics's second-chance algorithm.
time: 20 min
---
LRU updates its order on every reference. Corbató describes the algorithm developed for Multics as having "the implementation ease and low overhead of the FIFO strategy" while being an approximation to LRU. You will write this algorithm, known today as **Clock** or **second chance**.

## How it works

The scheme Corbató describes:

- Every page has a **use bit** in its page table entry; the hardware sets it to 1 whenever the page is referenced.
- The frames are in a circular list; a **hand** goes round them in turn.
- When room is needed for a new page, the hand looks at the bit of the page under it: if it is 1 the page is kept, if 0 the page is evicted. Either way the bit is turned off and the hand moves on.

A hit changes no list, it only sets a bit; that is how the work LRU does on every reference is avoided. A page whose bit is 1 stays for another round: it gets its second chance.

## Write Clock

In `clock()`, `slots` holds the frames, `bits` the use bits and `hand` where the hand is. While there is an empty frame the hand is not needed; what is missing is the loop where, with the frames full, the hand passes the pages whose bit is 1:

```python
while bits[hand]:
    ...
```

In the loop, clear the bit and move the hand on by one (`(hand + 1) % frames`). When the loop ends, the hand is on a page whose bit is 0; the rest of the code evicts it.

:::terminal data-title="Clock" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
In clock(), write the hand's loop: while the hand is on a page whose bit is 1, clear the bit and move on.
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
        if p in where:
            bits[where[p]] = 1
            continue
        faults += 1
        if None in slots:
            i = slots.index(None)
        else:
            # TODO: while the hand is on a page whose bit is 1, clear the bit and move the hand on
            i = hand
            del where[slots[i]]
            hand = (hand + 1) % frames
        slots[i], bits[i], where[p] = (p, 1, i)
    return faults
```
```python ornekler.py
from sayfa import fifo, lru, clock

refs = [1, 1, 2, 3, 4, 2, 1, 2]
print(f"FIFO {fifo(refs, 3)}, Clock {clock(refs, 3)}, LRU {lru(refs, 3)}")
```
```expect
FIFO 6, Clock 5, LRU 5
```
:::

## What you saw

On this short string Clock made one fault fewer than FIFO and did as well as LRU. The difference is in 2 being used again: FIFO evicts 2 by the order it came in, while Clock gives it a second chance because its bit is 1.

Corbató writes that in this family k = 0 is FIFO, that as k grows the algorithm approaches LRU, and that Multics uses k = 1. What you wrote in this tutorial is k = 1.

## What you learned

- Clock approximates LRU with a use bit for every page and a hand going round a circular list.
- On a hit only the bit changes; the list does not.
- A page whose bit is 1 stays for another round when the hand passes.

## Sources

- F. J. Corbató, "A Paging Experiment with the Multics System", section "The Multics Paging Algorithm"; [Multicians copy](https://multicians.org/paging-experiment.pdf).
