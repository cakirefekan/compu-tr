# Ders 18 / Lesson 18: bitirme projeleri / capstone projects

learn.compu.tr'nin BIM yolunda düzey 3: yazılı bir brife göre bir binayı baştan sona teslim etmek, aracın otomatik
denetimiyle kanıt toplamak, değişiklik geçmişini tutmak ve rubrikle değerlendirilmek. Level 3 of the BIM path: deliver
a building end to end to a written brief, collect evidence with the tool's automatic check, keep the change history,
and be assessed with a rubric.

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | Project 1 end to end in bim.compu.tr; the in-tool Capstone check; the package on the check page; about 8 hours |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | checklist, check, history, package, privacy, defence |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | the four briefs (site and area, requirements, information requirements page, deliverables, change history), the free brief's template, the checks by criterion |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | evidence is not a grade; the rubric; three routes of assessment; history as evidence; privacy; the honest limit; IDS later |

Objectives (our own, bim/docs/objectives.json, level 3, `inL3`): **K21.a** deliver a building to a written brief and
read the capstone check; **K21.b** keep a delivery's change history; **K21.c** (knowledge only, `concept`, like K20.a
and K20.b) how a capstone is assessed: the rubric, automatic evidence and the reviewer's part, three routes, the
honest limit.

- **The briefs** are machine-readable in bim/public/app/check/checks-capstone.js (`BRIEFS`, "18-1" … "18-4"); the
  reference pages give the same values (bim/tests/lesson18-text.test.mjs keeps them equal).
- **check.mjs** (`node bim/lessons/18-capstone-projects/check.mjs <1|2|3|4> <files…> [--en]`): the package check with
  `checkDeliverables`, the same the check page runs (`app/check/?lesson=18.1` … `18.4`, several files at once). In the
  tool: **Capstone check** (Help group, command search `capstone` / `bitirme`) checks the open project.
- **rubric.json**: eight criteria, four levels with anchors that do not overlap, what the automatic evidence covers
  (`auto`, the check ids of `EVIDENCE`) and what a reviewer judges; `levelRule`: on a criterion with automatic evidence
  levels 2 and 3 need it to hold, and work that fits two anchors gets the lower; three routes (automatic evidence only,
  peer review, scoring the decisions from the portfolio's reflection and the revisions, instructor review with a short
  defence of three to five questions). No rule combines the levels into a result. Agreement between reviewers not measured (if it is, on hand-made
  sample projects, not on students' work).
- **What the check ties to the project**: the IFC must be the delivered project's own export (`ifc:project`, the
  IfcProject's GlobalId from the project's GUID; `ifc:levels`), the sheets' PDF its sheets (`pdf:project`: the title
  and the page labels), the portfolio page the tool's (`portfolio:made`) and on its own (`portfolio:offline`: nothing
  from the network or from other files, no script; a plain hyperlink is allowed). A missing portfolio page is a
  warning, but the evidence is then not complete. Brief 3's fire ratings must be one of the brief's labels
  (`doors:fireRating:labels`); which door gets which is for the reviewer. The free brief's floor is at least brief 1's
  counts.
- **fixtures/brief-1-***: brief 1's reference package (bim/tests/capstone-ref.mjs builds every brief's reference
  solution with the kernel; bim/tests/lesson18-capstone.test.mjs checks them and their broken variants;
  `WRITE_FIXTURES=1` refreshes the files).
- **questions.json**: fifteen questions, five per objective.
- Machine-readable information requirements (IDS) are level 2 and not built yet: the requirement lists use the tool's
  own checks. Where the few claims about standards come from is kept outside the repository.

**Lesson 15** stays where it is (folder, ids, fixtures and checker unchanged) and is renamed in what the student reads:
"Düzey 1 son görevi: küçük ev / Level 1 final task: a small house" (the roadmap's pass mark of level 1). Lesson 18 is
the capstone of level 3 and builds on it.

## Words the lesson quotes from the tool

Bold words in the tutorial and the how-to are the tool's own words (bim/public/app/strings.js), except these:

- TR: cm
- EN: cm
