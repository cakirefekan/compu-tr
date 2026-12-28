# Ders 10 / Lesson 10: görünüm gösterimi / view display

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis). A lesson of the BIM path on learn.compu.tr (Diátaxis).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 50 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 10 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 10 min |
| Ayna görevi / Mirror task | tr/5-ayna-gorevi.md | en/5-mirror-task.md | BimApp → PDF, self-checked, 45 min |
| Sorular / Questions | questions.json (22, each tied to an objective id; 2 scenarios) | | without the software |

Objectives: 2.3.a (view properties: scale, detail level, visual style, temporary settings; hide/isolate and reveal;
with visibility/graphics overrides and view templates, behaviour-map.md §17), 2.3.b (underlay), 2.3.c (view range).
Prerequisites: lessons 01 and 09.

- **sources.md**: every Vendor page this lesson relies on, opened on 2026-12-28, with a short quote; and what is
  UNVERIFIED.
- **No expect.json, check.mjs or fixture**: the mirror task ends in a PDF with a self-check list (view settings are not
  in IFC, ifc-map.md §8; behaviour-map.md §24).

## Words the lesson quotes from the tool (bim/tests/lesson-p2a-words.test.mjs)

Bold words in the tutorial and the how-to are the tool's own words (bim/public/app/strings.js), a tool and one of its
modes ("Tool ▸ mode"), or "Family: Type" names, except these, which are not the tool's (values typed, names the lesson
gives):

- TR: PDF, Kesit 1, …
- EN: PDF, Section 1, …

## The tool and this lesson

- View display is on the interface: view properties (scale, detail level, style, crop, view range, underlay, far clip,
  view template), the view strip (scale, detail, style, crop, temporary hide/isolate, show hidden), Visibility and
  graphics…, the "In this view" block, the template editor (Templates…) with Include. bim/tests/bench/lessons-p2a-tutorials.mjs
  follows this tutorial's main steps.
- Where the lesson follows the tool: a template is made from the tree's view menu or the view's properties and edited in
  Templates…; it is assigned or applied once from the view's View template rows.
- The PDF does not show temporary states: "Temporary Hide/Isolate also does not affect printing." (sources.md A139;
  behaviour-map.md §17).
