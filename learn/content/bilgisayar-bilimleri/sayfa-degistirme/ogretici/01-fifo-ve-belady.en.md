---
title: FIFO and Belady's anomaly
slug: fifo-and-beladys-anomaly
summary: Write the algorithm that evicts the first page in; see for yourself the string where more frames give more faults.
time: 20 min
---
Memory is divided into equal pieces called **frames**; each frame holds one page. When a program refers to a page that is in a frame, it is a **hit**; when it is not, it is a **page fault** and the page is brought from the disk. If the frames are full, one has to be emptied first. In this tutorial you will write the simplest rule: **FIFO**, first in, first out.

## Once by hand

Let the reference string be 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5 with 3 frames. In FIFO the frames are a queue: a new page goes in at the end, and the one evicted is always at the front.

:::stepper fifo
refs: 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5
frames: 3
:::

| Reference | Frames (oldest first) | Result | Evicted |
|---|---|---|---|
| 1 | 1 | **fault** |  |
| 2 | 1 2 | **fault** |  |
| 3 | 1 2 3 | **fault** |  |
| 4 | 2 3 4 | **fault** | 1 |
| 1 | 3 4 1 | **fault** | 2 |
| 2 | 4 1 2 | **fault** | 3 |
| 5 | 1 2 5 | **fault** | 4 |
| 1 | 1 2 5 | hit |  |
| 2 | 1 2 5 | hit |  |
| 3 | 2 5 3 | **fault** | 1 |
| 4 | 5 3 4 | **fault** | 2 |
| 5 | 5 3 4 | hit |  |

Nine faults. Now think of the same string with 4 frames: there is more room, so there should be fewer faults, shouldn't there?

## Write FIFO

`fifo()` takes the reference string and the number of frames and returns the number of faults. A `deque` for the queue and a `set` for "is it in a frame?" are ready. The loop is missing:

1. If the page is in the set, it is a hit: go on.
2. If not, count the fault. If the queue is full, take the front one out (`queue.popleft()`) and remove it from the set.
3. Add the new page at the end of the queue and to the set.

:::terminal data-title="FIFO" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
Complete fifo() in sayfa.py: count a fault when the page is not in a frame; when the frames are full, evict the first one that came in.
```python sayfa.py
from collections import OrderedDict, deque
import math, random


def fifo(refs, frames):
    queue, inside, faults = (deque(), set(), 0)
    # TODO: for each p: if it is not in a frame count a fault; if the queue is full evict the front one; add the new one
    pass
    return faults
```
```python ornekler.py
from sayfa import fifo

normal = [1, 2, 3, 4] * 3
belady = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
for frames in (3, 4):
    print(f"{frames} frames: loop {fifo(normal, frames)}, Belady {fifo(belady, frames)}")
```
```expect
3 frames: loop 12, Belady 9
4 frames: loop 4, Belady 10
```
:::
:::hint Hint 1
For each `p`, skip hits first with `if p in inside: continue`. Otherwise count a fault and make room if full.
:::

:::hint Hint 2
When `len(queue) == frames`, remove the evicted page returned by `queue.popleft()` from `inside` using `inside.discard(...)`; then append `p` to `queue` and add it to `inside`.
:::

:::hint Solution
```python
for p in refs:
    if p in inside:
        continue
    faults += 1
    if len(queue) == frames:
        inside.discard(queue.popleft())
    queue.append(p)
    inside.add(p)
```
:::

## Belady's anomaly

On the normal four-page loop, going from 3 frames to 4 drops faults from `12` to `4`, as expected. On the Belady string, it rises from `9` to `10`. The table for 4 frames shows why:

| Reference | Frames (oldest first) | Result | Evicted |
|---|---|---|---|
| 1 | 1 | **fault** |  |
| 2 | 1 2 | **fault** |  |
| 3 | 1 2 3 | **fault** |  |
| 4 | 1 2 3 4 | **fault** |  |
| 1 | 1 2 3 4 | hit |  |
| 2 | 1 2 3 4 | hit |  |
| 5 | 2 3 4 5 | **fault** | 1 |
| 1 | 3 4 5 1 | **fault** | 2 |
| 2 | 4 5 1 2 | **fault** | 3 |
| 3 | 5 1 2 3 | **fault** | 4 |
| 4 | 1 2 3 4 | **fault** | 5 |
| 5 | 2 3 4 5 | **fault** | 1 |

Watch three moments:

- **Steps 5–6:** `1` and `2` hit early, yet FIFO never updates the arrival order.
- **Step 7:** When `5` arrives, `1` — the earliest in — is evicted even though it was just used.
- **Steps 8–12:** That single eviction sets off five straight faults, totaling `10` instead of `9` at 3 frames.

This behaviour is called **Belady's anomaly**, after Belady, Nelson and Shedler, who published it in 1969.

Describing the Multics algorithm, Corbató names FIFO as one end of a family: with a `k`-bit register recording each page's use over the last `k` intervals, `k = 0` is FIFO — the end that keeps no use information at all. In the next tutorial you will write a rule that uses it.

## What you learned

- A page fault is a reference to a page that is in no frame; when the frames are full, one is evicted.
- FIFO looks at the order pages came in, not at how they are used.
- With FIFO, adding frames may not lower the faults; it can even raise them: Belady's anomaly.

## Sources

- L. A. Belady, R. A. Nelson, G. S. Shedler, Communications of the ACM 12(6), 1969.
- F. J. Corbató, "A Paging Experiment with the Multics System", chapter 19, pp. 217–228; [Multicians copy](https://multicians.org/paging-experiment.pdf).
