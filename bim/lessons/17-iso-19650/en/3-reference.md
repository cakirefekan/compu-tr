---
lesson: 17-iso-19650
kind: reference
lang: en
title: "ISO 19650 basics and the tool's sheet states: reference"
objectives: [K20.a, K20.b, K20.c]
terms: [information-container, common-data-environment, work-in-progress, shared, published, archive, sheet, lead-appointed-party, appointing-party]
minutes: 15
---

# ISO 19650 basics and the tool's sheet states: reference

An introduction in our own words, not the standard. Numbers and titles are from the ISO committee catalogue
(https://committee.iso.org/committee/49180/x/catalogue/), read on 30 December 2026; the concepts follow the UK's official
guidance (Guidance Part C, edition 1, September 2020; Guidance Part D, edition 2, February 2021).

## The parts of the series (published)

Each title begins "Organization and digitization of information about buildings and civil engineering works, including
building information modelling (BIM) — Information management using building information modelling —"; below is the
rest of the title.

| Part | Title (the rest) | What it is about (our words) |
|---|---|---|
| ISO 19650-1:2018 | Part 1: Concepts and principles | the ideas and words the other parts use |
| ISO 19650-2:2018 | Part 2: Delivery phase of the assets | managing information while an asset is designed and built |
| ISO 19650-3:2020 | Part 3: Operational phase of the assets | managing information while an asset is used and run |
| ISO 19650-4:2022 | Part 4: Information exchange | exchanging information between parties |
| ISO 19650-5:2020 | Part 5: Security-minded approach to information management | handling sensitive information safely |
| ISO 19650-6:2025 | Part 6: Health and safety information | health and safety information |

New editions of parts 1, 2 and 3 are in draft (ISO/DIS 19650-1, -2, -3); in the drafts the titles say "Information
management" without "using building information modelling". This lesson follows the editions above.

Named by title only: ISO 7817-1:2024, "Building information modelling — Level of information need — Part 1: Concepts
and principles".

## Roles

| Term | Turkish | Who (our words) |
|---|---|---|
| appointing party | atayan taraf | receives the information; in some countries called the client, owner or employer |
| lead appointed party | baş atanan taraf | has an appointment (a contract) with the appointing party; coordinates information between the delivery team it is part of and the appointing party |
| appointed party | atanan taraf | provides information; chosen and appointed by a lead appointed party |
| delivery team | teslim ekibi | a team with one lead appointed party each; it delivers to the appointing party as a whole |
| task team | görev ekibi | the team that authors an information container; only it sees the work in progress |

## Information requirements

| Term | Turkish | Written by | What it says (our words) |
|---|---|---|---|
| OIR, organizational information requirements | kurumsal bilgi gereksinimleri | appointing party | the information the organisation needs for its own aims; the starting point |
| AIR, asset information requirements | varlık bilgi gereksinimleri | appointing party | the information it needs about the assets it owns or runs |
| PIR, project information requirements | proje bilgi gereksinimleri | appointing party | the information it needs at the project's key decisions; one set per project |
| EIR, exchange information requirements | bilgi alışverişi gereksinimleri | appointing party for a lead appointed party; lead appointed party for an appointed party | what is delivered at each exchange of one appointment: purpose, format, how much |
| level of information need | bilgi ihtiyacı düzeyi | the appointing party; a lead appointed party may set finer detail on that base | a way to say how much, how detailed and of what quality the information must be for a purpose: no more, no less; the term is not abbreviated |

OIR, AIR and PIR together are the inputs of EIR.

## The common data environment (CDE)

| Term | Turkish | Meaning (our words) |
|---|---|---|
| information container | bilgi kabı | a file, document or set of data that is kept, named and tracked as one |
| common data environment, CDE | ortak veri ortamı | the agreed workflow and the tools for keeping containers; provided by the appointing party (or someone for it); need not be one program |
| work in progress, WIP | devam eden çalışma | being written by its author or task team; not seen by others |
| shared | paylaşılan | checked and approved to be seen by other teams or the appointing party, for coordination or comment |
| published | yayımlanan | authorised for use: more detailed design, building, or running the asset |
| archive | arşiv | the journal of every move, a trail that shows how each container developed |

Moves in the guidance's picture: work in progress → (check, review, approve) → shared → (review, authorise) →
published; with comments, shared goes back to work in progress, several rounds before publishing.

## The tool's sheet states (our rules, sheets/states.js)

| | |
|---|---|
| States | **Work in progress** (a new sheet), **Shared**, **Published** |
| Moves | work in progress → shared; shared → work in progress or published; published → work in progress |
| Refused | work in progress → published; a move without a note (at most 200 characters) or without a real date (YYYY-MM-DD) |
| Journal | one entry per move: number, date, sheet number and name at that moment, from, to, note; never edited, kept when the sheet is deleted, saved in the project file |
| Not done | roles and approvals (one person plays all), locking the sheet, status codes, naming rules, other files than sheets |
| Where | sheet properties (**Information container state**, **State and journal…**); **All** (0) › **Sheets and revisions** › **Sheet states** |

## What this lesson leaves out

- Status codes, revision codes and naming of containers: in the UK guidance they come from the UK national annex to
  part 2 (national practice).
- How the series is applied in Turkey: not verified for this lesson.
- Clause numbers and the standard's wording: the texts are sold by ISO and national standards bodies.
