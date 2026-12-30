---
lesson: 17-iso-19650
kind: tutorial
lang: en
title: "Two sheets through work in progress, shared and published"
objectives: [K20.a, K20.b, K20.c]
terms: [information-container, common-data-environment, work-in-progress, shared, published, archive, sheet, lead-appointed-party, appointing-party]
minutes: 40
tool: bim.compu.tr
---

# Two sheets through work in progress, shared and published

> **An introduction, not the standard.** This lesson introduces ideas of the ISO 19650 series in our own words, as
> the UK's official guidance explains them (its 2020 and 2021 editions, written for the 2018 editions of parts 1 and
> 2, and in the 2021 one for part 3 too). It does not quote the standard and does not replace it. It is not a certificate either: expertise comes with
> practice on real projects.

In a real project many people work on the same information. ISO 19650 calls each file or document an information
container (Turkish *bilgi kabı*) and keeps it in a common data environment (*ortak veri ortamı*, CDE):
the agreed place and workflow where containers live while they are written, checked, shared and published.

In this lesson you play every role yourself. You make two sheets and move one of them through the states a container
goes through: work in progress (*devam eden çalışma*, WIP), shared (*paylaşılan*) and published (*yayımlanan*).
Every move is written to a journal, the archive (*arşiv*). The tool keeps only a label and the journal: it is a
one-person practice of the idea, not a shared environment, and it says so in the dialog.

You need: a browser tab with bim.compu.tr. Time: about 40 minutes. First read the explanation's "Who is who" if the
roles are new to you.

## 1. A project and two sheets

1. **File menu** › **New project**; then **File menu** › **Project information…**: **Project name** `L17 Information`, **OK**.
2. In the **Level 0** plan: **Wall ▸ Rectangle**; click (0, 0), then (1000, 600).
3. **New sheet** (on the left rail of the **Sheets and schedules** work). Keep **A3 landscape**; set **View to put on it** to **Level 0**. **Sheet number** `A101`, **Sheet name** `Ground floor plan`; **Make**.
4. **New sheet** again: **A3 landscape**, **None (Place view… later)**, `A102`, `Notes`, **Make**.

## 2. Every new sheet is work in progress

1. Open **A101**. With nothing selected the properties show the sheet. **Information container state** says **Work in progress**: you are still drawing it, and in a real project nobody outside your task team would see it.
2. Click **State and journal…**. The **Sheet states** dialog lists both sheets, both **Work in progress**. Each row offers one move only, **Share**: there is no **Publish** button. Work in progress is never published straight away; it is checked and shared first.
3. Under the table, **Archive: the journal of moves** says **No moves yet.**

## 3. Share A101 for coordination

1. In **Date** type `2027-01-04`; in **Note** type `for coordination`.
2. Click **Share** on A101's row. Its state becomes **Shared**, and its row now offers **Back to work in progress** and
   **Publish**. The journal has entry 1: the date, `A101 - Ground floor plan`, **Work in progress** → **Shared** and your note.
3. The **Note** box is empty again: every move needs its own note. Click **Share** on A102's row without typing one.
   The tool refuses and says a note is needed. Nothing changes; the journal still has one entry.
4. Close the dialog. **File menu** › **Download sheets as PDF…**, tick A101 only, **Download PDF**. The state does not
   lock the sheet: this PDF is the fixed copy of what you shared on 4 January.

## 4. Comments come back: work in progress again

A shared container is for others to look at and comment on, not to build from. Their comments come back, and the
change is made in work in progress, then shared again.

1. Open the dialog another way: **All** (0) › **Sheets and revisions** › **Sheet states**. (Ctrl K and `WIP` finds it too.)
2. **Date** `2027-01-06`, **Note** `comments: add a door`, **Back to work in progress** on A101.
3. Open **Level 0** and place a **Door** on the lower wall near x = 500.
4. Open the dialog again: **Date** `2027-01-08`, **Note** `door added, for review`, **Share** on A101.

## 5. Publish A101

1. **Date** `2027-01-11`, **Note** `authorised and accepted for the next stage`, **Publish** on A101. Its state is
   **Published**. In a real project two parties take part here: the lead appointed party authorises the container and
   the appointing party accepts it (explanation, "Who is who").
2. A102 is still **Work in progress** and still offers only **Share**.
3. Download the PDF of A101 again (step 3.4): this is the published copy.

## 6. Read the archive

1. Close the dialog. In A101's properties change **Sheet number** to `A201`.
2. Open **State and journal…**. The journal has four entries, the newest at the top. Each keeps the sheet's number and
   name as they were at that moment: all four say A101, while the table above shows A201. The tool never edits
   or removes an entry; it keeps an entry even when its sheet is deleted. (Undo takes back the whole last step, its
   entry with it, as for every change: a real archive keeps every step.)

## 7. Check yourself

There is no lesson file check for this lesson. Answer these with your project open:

| | Check | Where to look |
|---|---|---|
| 1 | A201 is **Published**, A102 is **Work in progress** | the **Sheet states** table |
| 2 | The journal has 4 entries in order: shared, back to work in progress, shared, published | **Archive: the journal of moves** |
| 3 | Entry 1 says A101, the table says A201 | the journal and the table |
| 4 | You have two PDFs of A101: the shared copy and the published copy | your downloads |
| 5 | You can say who would have checked, authorised and accepted each move in a real project | the explanation |

Then answer the questions (questions.json) without the tool: they cover the series, the roles and the requirements
too, which the tool does not do.
