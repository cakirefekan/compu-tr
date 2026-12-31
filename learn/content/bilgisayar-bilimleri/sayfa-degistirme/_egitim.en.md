---
title: Page replacement algorithms
slug: page-replacement
summary: When memory is full, which page should go? From FIFO to LRU, from ARC to the learning LeCaR, writing and running each one.
---
Not every page a program uses fits in memory. When memory is full and a new page is needed, the operating system has to evict one; which one it evicts decides how often the program goes to the disk. In five tutorials you will write the algorithms one after another, run them, and see in numbers what each one solves and what it does not: the classic rules (FIFO, OPT, LRU, Clock), self-tuning ARC and LeCaR, which learns to choose between two rules. The explanation ties them together with one question: what information does the choice of the victim rest on, and who produces it?

The exercises run in Python 3 in the terminal on the page. In each tutorial a part of a function in `sayfa.py` is missing; you complete it and run `python3 ornekler.py`, and the terminal compares the output with the expected result. It assumes you can read Python; no advanced Python is needed.

It goes on in the advanced course [Learning in page replacement](/bilgisayar-bilimleri/sayfa-degistirmede-ogrenme): Hawkeye, Predictive Marker, Linux's two lists and what the gain depends on.
