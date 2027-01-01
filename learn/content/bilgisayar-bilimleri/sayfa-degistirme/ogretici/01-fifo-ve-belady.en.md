---
title: FIFO and Belady's anomaly
slug: fifo-and-beladys-anomaly
summary: Write the algorithm that evicts the first page in; see for yourself the string where more frames give more faults.
time: 20 min
---
Computer memory (RAM) is divided into equal-sized slots called **frames**; each frame holds one page. When a program requests a page:

- If the page is already in a frame, it is a **hit** (fast).
- If not, it is a **page fault** and the page is fetched from disk. When all frames are full, one must be evicted first.

In this tutorial you will write the simplest rule: **FIFO** (*first in, first out*). Think of a checkout line: whoever arrived first leaves first, regardless of whether they were just used again.

### Symbols and variables

- **`refs`:** list of page numbers requested in order (e.g., `[1, 2, 3, 1, 4]`); the algorithm walks through this sequence one step at a time.
- **`frames`:** number of frames (slots) in RAM — the maximum number of pages memory can hold simultaneously.
- **`p`:** the page number requested by the program on the current step of the loop.
- **`queue`:** double-ended queue (`deque`) preserving arrival order: the left end (`popleft()`) is oldest and evicted first, the right end (`append()`) is newest.
- **`inside`:** set of pages currently loaded in memory (`set`). Kept in sync with `queue` so `p in inside` runs in `O(1)` without scanning the queue.
- **`faults`:** total number of misses (steps where the requested page was not in memory); the main score used to compare policies.
- **`deque`:** Python's double-ended queue (`collections.deque`) supporting `O(1)` insertion (`append`) and removal (`popleft`) at both ends.
- **`set`:** Python's unordered collection supporting membership tests (`in`), `add`, and `discard` in average `O(1)` time.
- **`O(1)`:** constant-time complexity — the operation takes the same time regardless of whether memory holds tens or thousands of frames.

## Once by hand

Let the reference string be `1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5` with `3` frames. As you step through, watch `1` leave when `4` arrives, and `2` leave when `1` arrives:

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

Nine faults. Now think of the same string with `4` frames: there is more room, so there should be fewer faults — right?

## Write FIFO

> **Note:** `fifo()` keeps **two structures** side by side because each one makes a different job fast:
> - **`queue` (`deque`, double-ended queue):** keeps the *arrival order*. `queue.popleft()` removes the oldest page at the front in `O(1)` time; `queue.append(p)` adds a new page at the back.
> - **`inside` (`set`):** answers "is this page in memory right now?" (`p in inside`) in `O(1)` time without scanning the queue.
>
> Whenever a page enters or leaves, update **both** (`inside.add(...)` and `inside.discard(...)`).

`fifo()` takes the reference string and the number of frames and returns the total fault count. Complete the loop so that:

1. If the requested page is already in memory, skip it without counting a fault.
2. Otherwise increment the fault count; if memory is full, remove the **oldest** page from both the queue and the membership set.
3. Add the new page to both the newest end of the queue and the membership set.

:::terminal data-title="FIFO" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
Complete fifo() in sayfa.py: count a fault when the page is not in a frame; when the frames are full, evict the first one that came in.
```python sayfa.py
from collections import deque


def fifo(refs, frames):
    queue = deque()   # arrival order: front is oldest, back is newest
    inside = set()    # pages currently in memory (fast O(1) lookup)
    faults = 0        # total page faults
    # TODO: for each p: if it is not in a frame count a fault; if the queue is full evict the front one; add the new one
    pass
    return faults
```
```python kontrol.py hidden
from sayfa import fifo

tests = [
    ("Cold load [1,2,3], 3 frames", [1, 2, 3], 3, 3, "Every brand-new page is a fault."),
    ("Hit skips fault [1,2,1,2], 2 frames", [1, 2, 1, 2], 2, 2, "A page already in memory (inside) must not count as a fault."),
    ("Oldest evicted [1,2,3,1,4], 3 frames", [1, 2, 3, 1, 4], 3, 4, "When 4 arrives, 1 leaves; keep queue and inside in sync."),
    ("Belady 3 frames", [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], 3, 9, "Check queue ordering and the full-cache condition."),
    ("Belady 4 frames", [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], 4, 10, "FIFO never reorders on a hit."),
]
ok = True
for name, refs, frames, exp, hint in tests:
    got = fifo(refs, frames)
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
from sayfa import fifo

# 1. Normal 4-page loop: fits completely in 4 frames
normal = [1, 2, 3, 4] * 3

# 2. Belady string: a surprising reversal between 3 and 4 frames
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
For each `p`, skip hits first with `if p in inside: continue`. Otherwise increment `faults` and make room if full.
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

On the normal four-page loop, going from 3 frames to 4 drops faults from `12` to `4`, as expected. On the Belady string, it rises from **`9` to `10`**. The table for 4 frames shows why:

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

- **Steps 5–6:** `1` and `2` are reused, yet FIFO throws that signal away and never updates the arrival order.
- **Step 7:** When `5` arrives, `1` — the earliest in — is evicted even though it was just used.
- **Steps 8–12:** That single bad decision sets off five straight faults, totaling `10` instead of `9` at 3 frames.

This surprising behaviour is called **Belady's anomaly**, after Belady, Nelson and Shedler, who published it in 1969. The root cause is simple: FIFO never looks at *when* a page was used. In the next tutorial you will write two rules that do (OPT and LRU).

## Try it

Find your own **Belady string** (different from the example, `10–14` references long): add `dizi = [...]` to `ornekler.py` and try to achieve `fifo(dizi, 4) > fifo(dizi, 3)`.

## What you learned

- A page fault is a reference to a page that is in no frame; when the frames are full, one is evicted.
- FIFO keeps order in a `deque` and fast membership in a `set`; it looks at arrival order, not usage.
- With FIFO, adding frames may not lower the faults; it can even raise them: Belady's anomaly.

## Sources

- L. A. Belady, R. A. Nelson, G. S. Shedler, Communications of the ACM 12(6), 1969.
- F. J. Corbató, "A Paging Experiment with the Multics System", chapter 19, pp. 217–228; [Multicians copy](https://multicians.org/paging-experiment.pdf).
