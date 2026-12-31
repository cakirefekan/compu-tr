---
title: What information does the eviction rest on?
slug: what-information-decides
summary: Reading page replacement algorithms through one question: what information chooses the page to evict, and who produces that information?
---
The algorithms in this course and in the one that follows it, [Learning in page replacement](/bilgisayar-bilimleri/sayfa-degistirmede-ogrenme), can be put in order by a single question: **what information does the choice of the victim rest on, and who produces that information?** Each new approach bases the decision on richer information; and the price is always paid somewhere.

## The axis

| Information the decision rests on | Who produces it | Example |
|---|---|---|
| Order of arrival | a fixed rule | FIFO |
| A single use bit per page | a fixed rule | Clock (Corbató's k = 1) |
| The full recency order | a fixed rule | LRU |
| Recency and frequency, a history of evicted pages | a self-tuning rule | ARC, Linux's two lists |
| Which of two rules is doing better | online learning | LeCaR |
| A prediction of the future | a learned model | Hawkeye, LRB, HALP |
| A prediction plus a guarantee against bad predictions | a learned model and a theoretical bound | Predictive Marker, Guard |
| The future itself | none; offline only | OPT |

Read from top to bottom, the table shows a goal: getting close to the future OPT knows. AI-assisted approaches try to close the gap between LRU and OPT by predicting that future.

## Fixed rules: FIFO, Clock, LRU

These rules learn nothing; a rule written by a person makes the decision.

- **FIFO** looks only at the order of arrival. Its price is Belady's anomaly, where adding frames can raise the faults.
- **LRU** looks at recency. It updates the order on every reference, and many pages read once, a scan for instance, wipe out the frequently used ones.
- **Clock** is the algorithm used in Multics; with a single bit per page it approximates LRU cheaply. Corbató shows that one end of the same family is FIFO and the other is LRU.[1]

## Self-tuning rules: ARC and Linux

These rules set a parameter from their own history but still depend on a rule written by a person.

- **ARC** splits pages into those seen once and those seen twice. It keeps the names of the pages it evicted and from that "ghost" history sets the balance between the two lists by itself.[2]
- **Linux** keeps file pages in an active and an inactive list. The evicted page's shadow entry lets it compute the refault distance and decide whether to activate the page at once.[3]

## Learning rules

- **LeCaR** treats two fixed rules, LRU and LFU, as experts. It learns online which one to trust from the evictions it regrets.[4]
- **Hawkeye** rebuilds OPT's past decisions and learns from the requesting instruction whether a page is worth keeping.[5] LRB and HALP carry the same idea to the caches of content delivery networks (CDNs); the details are in the explanation [Where are learned policies used?](/bilgisayar-bilimleri/sayfa-degistirmede-ogrenme/aciklama/ogrenilmis-politikalar).

## Theory: how far can a prediction be trusted?

A rule based on predictions is as good as its predictions. Lykouris and Vassilvitskii show that a rule following predictions blindly can be unboundedly bad on a single wrong prediction. Their Predictive Marker guarantees a ratio of 2 with perfect predictions and at most 4H_k however bad they are.[6] Newer work, such as Guard, tries to improve both ends together.[7]

## The prices

Each step on the axis brings a price:

- **Cost:** LRU's order updates, ARC's ghost lists, the training and inference of learned models.
- **Latency budget:** a prediction must not take longer than waiting for a page fault. The papers in these two courses show learned victim selection in hardware caches (Hawkeye) and in CDNs (LRB, HALP). Linux's page replacement today rests on self-tuning rules.
- **Guarantee:** what happens when predictions get worse. Algorithms like Predictive Marker bound it with a theoretical limit.

## Sources

- [1] Corbató, F. J., "A Paging Experiment with the Multics System", chapter 19; [Multicians copy](https://multicians.org/paging-experiment.pdf).
- [2] Megiddo, N., Modha, D. S., "ARC: A Self-Tuning, Low Overhead Replacement Cache", USENIX FAST '03 ([PDF](https://www.usenix.org/legacy/events/fast03/tech/full_papers/megiddo/megiddo.pdf)).
- [3] Linux, header comment of `mm/workingset.c` ([source](https://raw.githubusercontent.com/torvalds/linux/master/mm/workingset.c)).
- [4] Vietri, G. et al., "Driving Cache Replacement with ML-based LeCaR", USENIX HotStorage '18 ([PDF](https://files.usenix.org/s3fs-public/cdn/hotstorage18-paper-vietri.pdf)).
- [5] Jain, A., Lin, C., "Back to the Future: Leveraging Belady's Algorithm for Improved Cache Replacement", ISCA 2016.
- [6] Lykouris, T., Vassilvitskii, S., "Competitive Caching with Machine Learned Advice", ICML 2018 ([arXiv 1802.05399](https://arxiv.org/abs/1802.05399)).
- [7] Chen, P. et al., "Robustifying Learning-Augmented Caching Efficiently without Compromising 1-Consistency" (Guard), NeurIPS 2025 ([arXiv 2507.16242](https://arxiv.org/abs/2507.16242)).
