# Pilot: privacy notice and consent text (English copy)

> **DRAFT: a lawyer will check it. This is not legal advice.** The lawyer and the instructor fill in the bracketed
> parts. Real values are never written into the repository: only on the instructor's printed copy and their local
> copy outside it (`node scripts/pilot-form-copy.mjs --out <a folder outside the repository> --set "[VERİ SORUMLUSU]=…"`).

The English copy of `aydinlatma-ve-riza.md`, with the same sentences as the form's English page
(`bim/public/pilot/strings.js`). The Turkish text is the one that counts; the placeholders are the same as there.
The form asks the age question first; on "no" it asks nothing else and saves nothing. After "yes" it shows this
text, and asks nothing and writes nothing to the browser before it is read. If this browser holds a draft, it first asks "Is it yours?" and on "no"
deletes it unseen.

## Privacy notice

### Data controller

- The data controller: [VERİ SORUMLUSU]. Contact: [İLETİŞİM].

### Which data

- We do not ask for your name. You type the participant code the instructor hands you ([KATILIMCI KODU], for example Ö1).
- The instructor keeps which code went to whom only on a paper list. They may also note on paper, with your code, where they helped you in a session.
- That you are 18 or over (yes or no).
- Your answers in the form: the minutes you spent on each part of a lesson, the steps where you got stuck and your notes, the result of the lesson file check, a difficulty score (1-5), your question score, your lesson comments and your general comment.
- What the form itself writes: that you read the notice and its version, the state of the consent box, the day the zip was saved, the form's language, and whether you typed the minutes yourself.
- Only the files you choose that you made with bim.compu.tr: the project file (.json), the IFC, the sheets' PDF, a schedule's text. Before saving, the form shows you the people fields in these files (drawn by, checked by, author, client, address and the like) and the project name, and clears them; you may untick the box.
- The text on a PDF's pages cannot be cleared: if a title block shows a name, delete it in the tool and download the PDF again.

### Purpose

- Only to improve the lessons and the tool: how long a lesson takes, where you get stuck, whether the lesson file check decides right, where the questions and the interface are hard. It is not to assess you; there is no grade.
- If you tick the separate box below, one more purpose: short quotes from what you wrote may be used in the pilot report, without your name or code.

### How it is collected

- Partly by automated means (the form and the import script on the instructor's computer) and by non-automated means (the instructor's paper code list and notes).
- You fill in the form in your own browser. The page opens from the instructor's computer (over the room's network) or from your own computer. The form sends what you write nowhere, not to the instructor's computer either; nothing is sent to us.
- Your draft stays only in this browser, in one entry named "compu-bim-pilot-taslak"; the files you choose are not written to it. The form's "Delete my data" button deletes that entry; clearing the browser's site data deletes it too. On a shared computer, press Delete my data once you have saved the zip.
- The tool, too, keeps your work only in this browser: File › New project or clearing the browser's site data deletes it.
- You hand the one zip file the form saves to the instructor yourself, in person (on a USB stick, in the same room). No e-mail, cloud drive, chat app or online form is used.

### Legal ground

- Legal ground: [HUKUKİ SEBEP]. For quotes: the explicit consent you give with the separate box below.

### Who receives it

- Your data go to no one, at home or abroad, and are never put into the public repository.
- The pilot report holds counts and anonymous summaries; if you consented, also short quotes from what you wrote, without your code. Who reads the report: [RAPORU OKUYANLAR].

### How long it is kept

- Your zip file and what it holds stay on one encrypted device of the instructor. They are deleted, with the paper code list and notes, once the pilot report is written, at the latest [SÜRE] after the pilot ends; [SÜRE] is not more than three months.
- You may ask for deletion at any time: [İLETİŞİM]. Each deletion is logged with its date and your participant code, never your name.

### Your rights

- For your rights under Article 11 of the Law, apply in writing through [İLETİŞİM]. Your request is settled within thirty days at the latest. As a rule it is free of charge; if the work has a cost of its own, the fee in the Board's tariff may be charged.

### Taking part

- Taking part is voluntary and only for people aged 18 or over. You may stop at any time; stopping has no effect on the course or your grade.

- [ ] I have read the privacy notice.

## Explicit consent (optional)

This part is separate from the notice. The box comes unticked and is optional; you take part even if you leave it unticked.

Saying no, or leaving the pilot at any time, has no effect on the course or your grade.

You may withdraw your consent at any time: [İLETİŞİM]. A withdrawal takes effect from the moment it reaches the data controller: a report written after that uses none of your quotes.

- [ ] I give my explicit consent that short quotes from what I wrote in the form may be used in the pilot report, without my name or participant code.

> This part stays only if the lawyer bases the use of quotes on explicit consent. If the lawyer picks another legal
> ground, or quotes are not used at all, it is removed from the form and from both files, with the quote sentences
> in "Purpose", "Legal ground" and "Who receives it" (C-ONLY-IF-NEEDED).

## Option: if the pilot itself rests on explicit consent

If the lawyer bases the pilot itself (not only the quotes) on explicit consent, the instructor makes the local copy
with `--core-consent`. The form then shows the consent part like this, and the zip cannot be saved before the first
box is ticked (C-CORE-IF-CHOSEN):

### Explicit consent

This part is separate from the notice. The boxes come unticked. The first box is needed to take part; the second (quotes) is optional.

(Then the second and third paragraphs above.)

- [ ] I give my explicit consent that the data listed in the privacy notice are processed for this pilot, for the purpose stated there.
- [ ] (the quotes box above)

The lawyer's questions and the table of where each requirement is met are in the Turkish file.
