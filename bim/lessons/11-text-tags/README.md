# Ders 11 / Lesson 11: yazılar ve etiketler / text and tags

learn.compu.tr'nin BIM yolunun bir dersi (Diátaxis). A lesson of the BIM path on learn.compu.tr (Diátaxis).

| | TR | EN | |
|---|---|---|---|
| Öğretici / Tutorial | tr/1-ogretici.md | en/1-tutorial.md | bim.compu.tr, 45 min |
| Nasıl yapılır / How-to | tr/2-nasil-yapilir.md | en/2-how-to.md | 10 min |
| Başvuru / Reference | tr/3-basvuru.md | en/3-reference.md | 10 min |
| Açıklama / Explanation | tr/4-aciklama.md | en/4-explanation.md | 10 min |
| Ayna görevi / Mirror task | tr/5-ayna-gorevi.md | en/5-mirror-task.md | BimApp → PDF (self-check) + 2 schedule TXT (checker), 50 min |
| Sorular / Questions | questions.json (38, each tied to an objective id; 2 scenarios) | | without the software |

Objectives: 3.1.a–3.1.e (text, model text, text types, leaders, alignment), 3.2.a–3.2.d (tag by category, tag all,
room tags, a door or room number edited in its tag). Prerequisite: lesson 01 (walls, doors, rooms, types).

- **sources.md**: every Vendor page used (rows A2, A70, A72, A201–A220, A280–A283), the CertBody objectives (B2), what is
  UNVERIFIED (D).
- **expect.json** (`MIRROR_11` of bim/public/app/check/checks-p2a-b.js), **check.mjs** (`node check.mjs file.txt
  [tr|en]`), **fixtures/mirror-11-doors-pass.txt**, **fixtures/mirror-11-rooms-pass.txt**: the two schedule files of
  the mirror task as the checker expects them (hand-written: no file exported by BimApp has been checked yet).
- The PDF of the mirror task is checked by the student with the self-check list in 5-mirror-task.md.

## Words the lesson quotes from the tool (bim/tests/lesson-p2a-words.test.mjs)

Bold words in the tutorial and the how-to are the tool's own words (bim/public/app/strings.js), a tool and one of its
modes ("Tool ▸ mode"), or "Family: Type" names, except these, which are not the tool's (values typed, names the lesson
gives):

- TR: 1, 2, 3, D-01
- EN: 1, 2, 3, D-01

## The tool and this lesson

- Text, leaders, tags, Tag all, room tags and model text are on the interface (the annotation group of every 2D view;
  annotation blocks in the properties; the Tag all and tag values dialogs). bim/tests/bench/lessons-p2a-tutorials.mjs
  follows this tutorial's main steps; bim/tests/lesson-p2a-b-tool.test.mjs exports the tool's own schedules of this
  lesson's model and runs them through the mirror task's checker.
- Where the lesson follows the tool: a note's words are typed in the strip before it is placed (**Text ▸ click** or
  **Text ▸ box** by two corners); a leader is added with **Leader ▸ one segment** or **two segments**, leaving the
  text's middle on the side of its end (our rule); a tag is placed by clicking the element; a tag's values are edited
  by a double click (The tag's values). Curved leaders, keynotes and multi-category tags are not in the tool.
- The window tag shows Mark (our rule, behaviour-map §19); BimApp window tag shows Type Mark (sources.md A216), and
  BimApp page on sequential tags switches it "from Type Mark to Mark" (A280, 2026-12-29). The lesson says so.
- IFC: the tool writes no notes, tags or model text to IFC (ifc-map §8). BimApp writes notes and filled regions only
  with its *Export 2D plan view elements* option (A282); the page does not name tags, dimensions or sheets.
