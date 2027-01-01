---
title: The algorithms at a glance
slug: algorithms
summary: The decision rule, the information kept and the source of the algorithms in this course; terms.
---
For the classic algorithms (FIFO, OPT, LRU, LFU, Clock, ARC, LeCaR) and the basic terms: [Page replacement algorithms, The algorithms at a glance](/bilgisayar-bilimleri/sayfa-degistirme/basvuru/algoritmalar).

## Algorithms

| Algorithm | Page it evicts | Information it keeps | What it does on a hit | Source |
|---|---|---|---|---|
| **Hawkeye** | An averse line (RRIP 7) first, otherwise the oldest friendly one | Past OPT decisions (OPTgen), a 3-bit counter per instruction, RRIP per line | Gives friendly age 0, averse 7 | Jain and Lin 2016, §3, Table 1 |
| **Blind Oracle** | The one predicted furthest | A predicted next arrival for each page | Updates the prediction | Lykouris and Vassilvitskii 2018, §3.1 |
| **Predictive Marker** | The unmarked page predicted furthest; once the chain passes H_k, a random unmarked one | Phase, marks, chains, predictions | Marks the page | Lykouris and Vassilvitskii 2018, Algorithm 1 |
| **SIEVE** | The first page with bit 0 that the hand reaches; the hand walks from oldest (left) toward newest (right) and stays where it is after an eviction | A single FIFO queue, a visited bit per page, a hand | Sets the bit to 1; the page does not move | Zhang et al. 2024, Algorithm 1 |
| **Linux two lists** | The one at the tail of the inactive list | Active and inactive lists, shadow entries, a counter | On a second access in the inactive list, moves it to the active list | header comment of `mm/workingset.c` |

## The functions in sayfa.py

`sieve(refs, c)` and `linux2q(refs, c)` return the number of page faults like the other rules. `hawkeye(refs, pcs, c)` also takes each reference's instruction. `marker(refs, k, predictions, mode)` runs in `random`, `blind` and `predictive` modes; `next_arrivals(refs)` gives correct predictions.

## Terms

| Term | Meaning |
|---|---|
| **OPTgen** | In Hawkeye, the part that rebuilds OPT's hit or miss decision for past references. |
| **Competitive ratio** | On the worst string, the algorithm's number of faults divided by OPT's. |
| **Consistency** | A learning-augmented algorithm's ratio when predictions are perfect. |
| **Robustness** | The ratio an algorithm does not exceed however bad the predictions are. Lykouris and Vassilvitskii use other names for these ideas. |
| **Shadow entry** | In Linux, the counter value stored in the evicted page's place. |
| **Refault distance** | The number of evictions and activations between a page's eviction and its return (R − E). |
| **KV cache** | The key-value pairs a language model keeps for earlier tokens. |
