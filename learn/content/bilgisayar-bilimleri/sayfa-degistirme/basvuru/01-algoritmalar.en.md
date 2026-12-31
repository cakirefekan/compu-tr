---
title: The algorithms at a glance
slug: algorithms
summary: The decision rule, the information kept and the source of the algorithms in this course; terms.
---
## Algorithms

| Algorithm | Page it evicts | Information it keeps | What it does on a hit | Source |
|---|---|---|---|---|
| **FIFO** | The first one in | Order of arrival | Nothing | Corbató (k = 0) |
| **OPT** (MIN) | The one used furthest in the future | Future references (not available in a real system) | Nothing | Belady's MIN; used as a yardstick |
| **LRU** | The one unused the longest | Order of use | Makes the page the newest | |
| **LFU** | The least frequently used (among equals, the least recently used) | Use counts | Raises the count | |
| **Clock** | The first page with bit 0 that the hand reaches | One use bit per page, the hand | Sets the bit to 1 | Corbató, Multics (k = 1) |
| **ARC** | The oldest of T1 or of T2; p decides which | T1, T2 (cache), B1, B2 (names of evicted pages), p | Moves the page to the newest end of T2 | Megiddo and Modha 2003, Figure 4 |
| **LeCaR** | The victim of LRU or LFU, chosen at random by their weights | Two weights, two histories | Makes the page the newest, raises its count | Vietri et al. 2018, Algorithms 1–2 |
| **Hawkeye** | An averse line (RRIP 7) first, otherwise the oldest friendly one | Past OPT decisions (OPTgen), a 3-bit counter per instruction, RRIP per line | Gives friendly age 0, averse 7 | Jain and Lin 2016, §3, Table 1 |
| **Blind Oracle** | The one predicted furthest | A predicted next arrival for each page | Updates the prediction | Lykouris and Vassilvitskii 2018, §3.1 |
| **Predictive Marker** | The unmarked page predicted furthest; once the chain passes H_k, a random unmarked one | Phase, marks, chains, predictions | Marks the page | Lykouris and Vassilvitskii 2018, Algorithm 1 |
| **SIEVE** | The first page with bit 0 that the hand reaches; the hand walks from the tail to the head and stays where it is after an eviction | A single FIFO queue, a visited bit per page, a hand | Sets the bit to 1; the page does not move | Zhang et al. 2024, Algorithm 1 |
| **Linux two lists** | The one at the tail of the inactive list | Active and inactive lists, shadow entries, a counter | On a second access in the inactive list, moves it to the active list | header comment of `mm/workingset.c` |

## The functions in sayfa.py

All take `(refs, frames)` and return the number of page faults: `fifo`, `lru`, `lfu`, `opt`, `clock`, `arc`, `sieve`, `linux2q`. `hawkeye(refs, pcs, c)` also takes each reference's instruction. `marker(refs, k, predictions, mode)` runs in `random`, `blind` and `predictive` modes; `next_arrivals(refs)` gives correct predictions. `lecar(refs, n, lam=0.45, seed=1, trace=None)` also takes the learning rate, the random seed and a list to write `w_lru` into at every step.

## Terms

| Term | Meaning |
|---|---|
| **Frame** | A piece of memory that holds one page. |
| **Page fault** (miss) | A reference to a page that is in no frame. |
| **Hit** | A reference to a page that is in a frame. |
| **Reference string** | The list of pages a program refers to, in order. |
| **Belady's anomaly** | With FIFO, page faults can rise when the number of frames rises. |
| **Scan** | Many pages read once and never used again. |
| **Ghost list** | A list that keeps only the names of pages evicted from the cache (B1 and B2 in ARC, the histories in LeCaR). |
| **Regret** | In LeCaR, a request for a page that a rule evicted. |
| **OPTgen** | In Hawkeye, the part that rebuilds OPT's hit or miss decision for past references. |
| **Competitive ratio** | On the worst string, the algorithm's number of faults divided by OPT's. |
| **Consistency** | A learning-augmented algorithm's ratio when predictions are perfect. |
| **Robustness** | The ratio an algorithm does not exceed however bad the predictions are. Lykouris and Vassilvitskii use other names for these ideas. |
| **Shadow entry** | In Linux, the counter value stored in the evicted page's place. |
| **Refault distance** | The number of evictions and activations between a page's eviction and its return (R − E). |
| **KV cache** | The key-value pairs a language model keeps for earlier tokens. |
