---
title: Learning in page replacement
slug: learning-in-page-replacement
summary: Caches that predict the future, a guarantee against bad predictions, what Linux really does and what the gain depends on, running each one.
---
The rules of the [Page replacement algorithms](/bilgisayar-bilimleri/sayfa-degistirme) course look at the past. This course takes up the approaches that try to predict the future OPT knows, and what they cost. In four tutorials you will write and run:

- Hawkeye, which learns from OPT's past decisions,
- Predictive Marker, which uses predictions and bounds the worst case,
- the two lists and the refault distance Linux really uses for file pages.

In the last one you will run these algorithms at different memory sizes and against a strong rival that does not learn, SIEVE, and see what the gain depends on. The explanation sums up where learned policies are used in hardware caches, content delivery networks and the KV cache of language models.

For the question that ties the two courses together: [What information does the eviction rest on?](/bilgisayar-bilimleri/sayfa-degistirme/aciklama/klasikten-ogrenmeye) The exercises are in the same form as before: you complete the missing part of `sayfa.py` and run `python3 ornekler.py`. Being used to reading papers helps; every page shows the sections it rests on.
