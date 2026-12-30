---
lesson: 17-iso-19650
kind: explanation
lang: en
title: "Why information is managed: an introduction to ISO 19650"
objectives: [K20.a, K20.b, K20.c]
terms: [information-container, common-data-environment, work-in-progress, shared, published, archive, sheet, lead-appointed-party, appointing-party]
minutes: 15
---

# Why information is managed: an introduction to ISO 19650

> **An introduction, not the standard.** Everything here is in our own words. It follows the UK's official guidance
> (the UK BIM Framework, now the IMI Framework of BSI and nima: Guidance Part C, September 2020, and Part D, February
> 2021), which explains the 2018 editions of parts 1 and 2, and in Part D part 3 too. The standard's texts are sold by ISO and national
> standards bodies; this lesson quotes none of them. It is not legal advice and not a certificate.

## Information is an asset too

A building is made of walls, floors and doors, and of information about them: drawings, models, schedules, reports,
manuals. The building is built and run from that information. When nobody knows which drawing is the latest, who may
use it and for what, mistakes are built in. ISO 19650 is a series of international standards for managing that
information over a building's whole life, so that the right information reaches the right party at the right time,
for a purpose.

## A series in six parts

Part 1 gives the ideas and words; part 2 applies them while an asset is designed and built (the *delivery phase*);
part 3 while it is used and run (the *operational phase*). Part 4 is about exchanging information, part 5 about
sensitive information, part 6 about health and safety information. The reference lists their numbers, years and
titles as the ISO catalogue gives them. New editions of parts 1–3 are in draft; this lesson keeps to the published
ones and says which.

## Who is who

A project has parties, named by what they do with information:

- The **appointing party** (*atayan taraf*) receives information. In some countries this role is called the client,
  the owner or the employer.
- A **lead appointed party** (*baş atanan taraf*) is appointed by it, for example a designer or a main contractor.
  It coordinates information between the **delivery team** (*teslim ekibi*) it is part of and the appointing party;
  each delivery team has one lead appointed party.
- An **appointed party** (*atanan taraf*) provides information, chosen and appointed by a lead appointed party: a
  consultant, a specialist, a subcontractor.

One firm can be a lead appointed party on one project and an appointed party on another. The names describe roles,
not companies.

## Requirements first

The series starts from the receiver: information is made for someone who needs it for a purpose. So before anything
is drawn, the appointing party writes down what it needs:

- **OIR** (organizational information requirements): what the organisation needs for its own aims. The starting
  point.
- **AIR** (asset information requirements): what it needs about the assets it owns or runs.
- **PIR** (project information requirements): what it needs at the project's key decisions. One set per project.

These three are the inputs of **EIR** (exchange information requirements): what must be delivered at each exchange of
one appointment, for what purpose, in what format and how much. The appointing party writes EIR for each lead
appointed party; each lead appointed party writes EIR for its appointed parties. Requirements also run the other way
and between teams: every party is likely to need information from another.

"How much" has a name: the **level of information need** (*bilgi ihtiyacı düzeyi*). It describes the quality, the
quantity and the detail a purpose needs: no more and no less. More than the purpose needs is waste; less is a risk. ISO
7817-1:2024 ("Building information modelling — Level of information need — Part 1: Concepts and principles") is about
this idea; this lesson names it only. The guidance asks that the term not be abbreviated.

## The common data environment

Containers live in a **common data environment** (CDE): the agreed workflow, and the tools that support it, for
keeping them. The guidance says the appointing party provides and manages the project's CDE (or someone does it for
it), and that it is not necessarily one program: what matters is the workflow, then the tools.

A container moves through states:

- **Work in progress**: its author or task team is still making it; others do not see it.
- **Shared**: checked, reviewed and approved for others to see, for coordination or comment. Comments send it back to
  work in progress; a container may go round several times.
- **Published**: reviewed and authorised for use, to design further, to build or to run the asset. In the guidance's
  picture the lead appointed party authorises and the appointing party accepts.
- **Archive**: the journal of every move, a trail of how each container developed.

The order matters: what is shared is for looking at, not yet for building from; only what is published is.

## What the tool does, and what it does not

In the tool each sheet is a container with one of three states, and every move writes a dated, noted entry to the
journal. That is enough to practise the order of the states and why each move needs a reason. It is not a CDE:

- one person plays every role, so nobody checks, authorises or accepts but you;
- the state is a label; the sheet stays editable, and the fixed copy is the PDF you download;
- only sheets have states, not the model, schedules or other files;
- undo takes back the last step with its journal entry, which a real archive would keep.

## International and national

ISO 19650 is international. Each country adds its own practice. The UK guidance says UK use is supported by national
forewords to parts 1 and 2 and a UK national annex to part 2; in the guidance, status codes (codes that say what a
shared or published container may be used for), revision codes and naming rules come from that annex. They are
national, so this lesson does not teach them and the tool has no naming rule. How the series is applied in Turkey was
not verified for this lesson: ask your project's information requirements.

## Where this leads

Level 2 of this path is planned to take this further: requirements a computer can check (IDS), issues tracked between parties
(BCF) and a fuller information delivery exercise. The standards and the guidance stay the place to look things up.
