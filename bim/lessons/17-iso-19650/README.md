# Ders 17 / Lesson 17: ISO 19650'ye giriş / an introduction to ISO 19650

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis). A lesson of the BIM path on learn.compu.tr (Diátaxis).

**Bir giriş, standardın kendisi değil. / An introduction, not the standard.** The lesson explains ideas of the ISO 19650
series in our own words, as the UK's official guidance describes them, for the 2018 editions of parts 1 and 2 (and, in
its 2021 Part D, part 3). It quotes no ISO text (the texts are paid); part numbers and titles are the ISO committee
catalogue's. Where its facts come from is kept outside the repository, with the date each page was read.

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 40 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 15 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 15 min |
| Sorular / Questions | questions.json (17: 5 for K20.a, 6 for K20.b, 6 for K20.c; 3 scenarios) | | without the software |

Objectives: K20.a (the parts of the series; international and national), K20.b (roles, OIR/AIR/PIR/EIR, the level of
information need), K20.c (a sheet through work in progress, shared and published, and the journal). K20.a and K20.b are
knowledge only: the tool does not do them, so their kernel side is a test of this lesson's text
(bim/tests/lesson17-text.test.mjs) and they have no browser check. K20.c is the tool's light practice: sheets/states.js
(bim/tests/lesson17-states.test.mjs) and the Sheet states dialog (bim/tests/bench/states.mjs). Prerequisite: lesson 14
(sheets).

There is no lesson file check: the tutorial ends with a self-check list. Naming rules for sheets and files were not
added to the tool: in the guidance they come from the UK national annex, which the lesson does not teach.

## Words the lesson quotes from the tool (bim/tests/lesson-p2a-words.test.mjs)

Bold words in the tutorial and the how-to are the tool's own words (bim/public/app/strings.js), a tool and one of its
modes ("Tool ▸ mode"), except these, which are not the tool's (values typed, names the lesson gives):

- TR: A101, A102, A201
- EN: A101, A102, A201
