---
title: Where are learned policies used?
slug: learned-policies
summary: Learned and heuristic eviction policies in hardware caches, content delivery networks and the KV cache of large language models.
---
> **Note:** This page is a **further-reading map** summarizing where the ideas from these courses appear in the real world (hardware, CDNs, LLMs, and the Linux kernel). The numbers are the papers' own measurements, each taken on a different setup; they cannot be compared directly.

A learned model helps in choosing a victim only if its prediction is fast enough and accurate enough.

## Hardware caches: Hawkeye and Mockingjay

- **Hawkeye** rebuilds past OPT decisions in the last-level cache and learns "friendly/averse" with a counter per instruction.[1] On SPEC2006 it cuts misses by 17.0% against LRU. Its budget is about 28 KB for a 16-way 2 MB cache. Details: [Mimicking Belady, Hawkeye](~/ogretici/hawkeye).
- **Mockingjay** learns the reuse distance instead of yes or no and evicts the one predicted furthest. Its single-core IPC (instructions per cycle) gain over LRU is 5.7%; Belady's MIN is 6.0%.[2]

## Content delivery networks: LRB and HALP

- **LRB** (Learning Relaxed Belady) mimics OPT not exactly but in a relaxed form: it is enough to evict any object whose next request is beyond a threshold, the "Belady boundary".[3]
  - The model is a gradient boosting (GBM — an ensemble of small decision trees) regression predicting the log of the time to the next request.
  - Features: the last 32 inter-request times, 10 exponentially decayed counters, size and type.
  - On eviction 64 random candidates are predicted and the furthest is evicted.
  - On six production traces it reduces wide-area network (WAN) traffic by 4–25% on average against a typical CDN cache (LRU with a Bloom filter — a tiny probabilistic filter tracking seen objects).
- **HALP** runs in the DRAM tier of YouTube's CDN.[4]
  - A heuristic (in practice LRU) picks four candidates from the tail of its queue.
  - A neural network with one hidden layer ranks them by pairwise comparisons: "which of the two will be requested again first?"
  - According to the paper it has been in production since early 2022. It reduces the byte miss during peak hours by 9.1% on average, at a CPU overhead of 1.8%.
  - The paper writes that Predictive Marker inspired this design.

## The KV cache of large language models

While a language model generates an answer, it stores a key-value (KV) pair for every earlier token. Which one to drop when memory is full is a new page replacement problem. Here too OPT is the inspiration, but the papers choose different paths:

- **H2O** keeps the "heavy hitter" tokens with high accumulated attention scores and the most recent tokens, splitting the budget evenly between them.[5] The paper writes that Belady's rule cannot be applied to the KV cache directly: generation is sequential, and dropping an important KV can spoil every later step. It reports a 5–10× smaller memory footprint at comparable accuracy.
- **StreamingLLM** shows that the first few tokens act as an attention "sink" (a fixed anchor where the model parks spare attention weight), even when they are not important in meaning.[6] By keeping the first four tokens and a sliding window, it reports that models handle 4 million tokens and more without fine-tuning.
- **vLLM**'s automatic prefix caching reuses the KV blocks of requests sharing a prefix. Among unused blocks it evicts with LRU.[7]
- **Marconi**, for hybrid models (with attention and state-space layers), defines its eviction score as recency plus "compute saved per memory taken". With α = 0 it falls back to LRU.[8]

## Operating system paging

Linux's current scheme is self-tuning rules: two lists, shadow entries, multi-generational LRU. Learned victim selection is only now coming near the kernel:

- **cache_ext** (SOSP 2025) lets applications install their own eviction policies in the Linux page cache with eBPF (small programs the kernel verifies and runs), without changing the kernel.[9]
- **LearnedCache** is a single-author preprint (2026) that, on top of it, predicts whether candidates will be reused soon with a small perceptron (the simplest single-layer linear classifier) trained per workload.[10]

The latency budget is a major obstacle. In the examples above a prediction takes microseconds: 30 µs for 64 candidates in LRB, 720 ns for one comparison in HALP. For a rule that would run in the kernel on every page access or every page fault, that is no small overhead.

## Sources

- [1] Jain, A., Lin, C., "Back to the Future: Leveraging Belady's Algorithm for Improved Cache Replacement", ISCA 2016, §4.2, Tables 3–4.
- [2] Shah, I., Jain, A., Lin, C., "Effective Mimicry of Belady's MIN Policy", IEEE HPCA 2022, Table I.
- [3] Song, Z., Berger, D. S., Li, K., Lloyd, W., "Learning Relaxed Belady for Content Distribution Network Caching", USENIX NSDI '20, §3.1–3.2, §4.3–4.4, §6.4.
- [4] Song, Z. et al., "HALP: Heuristic Aided Learned Preference Eviction Policy for YouTube Content Delivery Network", USENIX NSDI '23, abstract, §3.1–3.2, §5.3–5.4, §6.
- [5] Zhang, Z. et al., "H2O: Heavy-Hitter Oracle for Efficient Generative Inference of Large Language Models", NeurIPS 2023, §3.2, Definition 4.3, §5.1.
- [6] Xiao, G. et al., "Efficient Streaming Language Models with Attention Sinks" (StreamingLLM), ICLR 2024, §1, §3.2, §4.
- [7] vLLM, "Automatic Prefix Caching" design document, "Eviction (LRU)".
- [8] Pan, R. et al., "Marconi: Prefix Caching for the Era of Hybrid LLMs", MLSys 2025, §4.2.
- [9] Zussman, T. et al., "cache_ext: Customizing the Page Cache with eBPF", ACM SOSP 2025 ([arXiv 2502.02750](https://arxiv.org/abs/2502.02750)), abstract.
- [10] Qi, Z., "LearnedCache: eBPF-Integrated Perceptron-Based Eviction Policies for the Linux Page Cache", preprint ([arXiv 2605.26168](https://arxiv.org/abs/2605.26168)), abstract.
