---
title: From classic to learning
slug: from-classic-to-learning
summary: Each new page replacement algorithm was born as an answer to a question the one before it left open.
---
The history of page replacement can be read as a chain of questions. Each algorithm answers a case the one before could not handle; but every answer comes with a cost.

## The yardstick: OPT

The rule that evicts the page used furthest in the future gives the fewest faults on a reference string. A real system does not know the future, so the rule cannot be applied. Its value lies elsewhere: it lets us measure an algorithm by how close it gets to OPT. Every tutorial in this course gives its results next to OPT's.

## FIFO: the simplest rule, but blind

Evicting the first page in needs no use information at all. The cost is that it cannot tell a used page from an unused one. Belady's anomaly, where adding frames can raise the faults, is the most striking result of this.

## LRU: the past as a guess of the future

Assuming that a page used recently will be used again works well for most programs. The cost is twofold. The order has to be updated on every reference. Many pages read once, as in a scan, wipe out the frequently used ones.

## Clock: the same idea, cheaper

The algorithm used in Multics approximates LRU with a use bit for every page and a hand going round a circular list. On a hit only a bit changes. Corbató shows that one end of the same family is FIFO and the other is LRU. Clock solves LRU's cost; it does not solve the scan.

## ARC: recency or frequency?

Looking only at recency loses to a scan; looking only at frequency loses to a changing working set. ARC splits pages into two lists, those seen once and those seen twice. It also keeps the names of the pages it evicted, and from that "ghost" history it sets the balance between the two lists by itself. It leaves no parameter to tune.

## LeCaR: which rule to trust?

ARC sets the balance with a rule of its own. LeCaR treats LRU and LFU as two experts and learns which to trust from the evictions it regrets. It does this with regret minimization, a machine learning technique. The cost is randomness: on the same workload the result changes from run to run.

## In real systems

Simplified forms of these algorithms appear in real kernels too:

- The comment at the top of Linux's `mm/workingset.c` says it keeps two clock lists for file pages, the inactive and the active list. Pages accessed multiple times on the inactive list are promoted to the active list.
- Linux's multi-generational LRU (Multi-Gen LRU) is described in its documentation as an alternative LRU implementation that improves page reclaim under memory pressure.

These are not exactly the algorithms of this course; but they answer the same question: which page should go?

## Sources

- F. J. Corbató, "A Paging Experiment with the Multics System", "The Multics Paging Algorithm"; [Multicians copy](https://multicians.org/paging-experiment.pdf).
- N. Megiddo, D. S. Modha, "ARC: A Self-Tuning, Low Overhead Replacement Cache", USENIX FAST '03; [USENIX PDF](https://www.usenix.org/legacy/events/fast03/tech/full_papers/megiddo/megiddo.pdf).
- G. Vietri et al., "Driving Cache Replacement with ML-based LeCaR", USENIX HotStorage '18; [USENIX PDF](https://files.usenix.org/s3fs-public/cdn/hotstorage18-paper-vietri.pdf).
