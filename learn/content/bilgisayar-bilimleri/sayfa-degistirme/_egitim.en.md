---
title: Page replacement algorithms
slug: page-replacement
summary: When memory is full, which page should go? From FIFO to LRU, from Clock to ARC and the learning LeCaR, running each one.
---
Not every page a program uses fits in memory. When memory is full and a new page is needed, the operating system has to evict one; which one it evicts decides how often the program goes to the disk. In this course you will write five algorithms one after another, run them on the same reference strings, and see in numbers what each one solves and what it does not.

The exercises run in Python 3 in the terminal on the page. In each tutorial a part of a function in `sayfa.py` is missing; you complete it and run `python3 ornekler.py`, and the terminal compares the output with the expected result. It assumes you can read Python; no advanced Python is needed.
