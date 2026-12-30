# Ders 25 / Lesson 25: Portfolyo / The portfolio

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis), düzey 3. A lesson of the BIM path on learn.compu.tr (Diátaxis),
level 3.

**Bir eğitim aracında yapıldı. / Made in a learning tool.** A portfolio from the tool is evidence of the student's own
work, not a certificate; the lesson says that the path cannot replace years of practice. The only claim about a
standard is what IFC is; where it comes from is kept outside the repository, with the date the page was read. The
capstone brief's check uses the tool's own checks and a plain list of requirements: checking with IDS comes later.

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 35 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 10 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 10 min |
| Sorular / Questions | questions.json (15: 5 for K21.p, 5 for K21.q, 5 for K21.r) | | without the software |

Objectives: K21.p (make a portfolio: what each project shows, one offline HTML, a PDF, the open files), K21.q (personal
data out unless put in), K21.r (what a portfolio shows and what it does not). K21.r is knowledge only: the tool does not
do it, so its kernel side is a test of this lesson's text (bim/tests/lesson25-text.test.mjs) and it has no browser
check. K21.p and K21.q: portfolio/*.js (bim/tests/portfolio.test.mjs) and the Portfolio dialog
(bim/tests/bench/portfolio.mjs). Prerequisites: lessons 14 (sheets) and 16 (IFC). The objectives' letters start at p so
that the capstone keeps K21.a, b, … for itself.

There is no lesson file check: the tutorial ends with a self-check list.

## Words the lesson quotes from the tool (bim/tests/lesson-p2a-words.test.mjs)

Bold words in the tutorial and the how-to are the tool's own words (bim/public/app/strings.js), except these:

- TR: Yardım
- EN: Help
