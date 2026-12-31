---
title: The algorithms at a glance
slug: algorithms
summary: The decision rule, the information kept and the source of the seven algorithms in this course; terms.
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

## The functions in sayfa.py

All take `(refs, frames)` and return the number of page faults: `fifo`, `lru`, `lfu`, `opt`, `clock`, `arc`. `lecar(refs, n, lam=0.45, seed=1, trace=None)` also takes the learning rate, the random seed and a list to write `w_lru` into at every step.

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
