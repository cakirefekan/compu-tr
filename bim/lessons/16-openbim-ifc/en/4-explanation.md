---
lesson: 16-openbim-ifc
kind: explanation
lang: en
title: "Why an open file format, why a lasting identity"
objectives: [K19.a, K19.b, K19.c]
terms: [ifc, spatial-structure, type, material, property-set, quantity-set]
minutes: 10
---

# Why an open file format, why a lasting identity

A building's model does not stay in one program: the architect, the structural engineer, the building services
engineer, the cost consultant, the contractor and the operator all use the same building's information with their own
tools. So that nobody has to use the same program as everyone else, a shared, open language is needed. IFC is that
language: in buildingSMART's own words "an open international standard", for sharing BIM data. buildingSMART is a
non-profit organisation that develops open digital standards; "openBIM", like "IFC", is its trademark.

## What is in the file

An IFC file is most often plain text (STEP, ISO 10303-21). Each line is a numbered record: `#145=IFCWALL(...)`. The
values in the brackets are in order; in objects such as a wall, a storey or a relationship (in IFC, those derived
from IfcRoot) the first value is the GlobalId, the third the name. Helper records such as a point or a direction have
no GlobalId. Some values
point to other records (`#167`): the wall's place is in a placement record, its shape in a representation record, its
storey in a relationship record. The inspector follows these pointers to find the tree, the type, the material and
the sets.

Relationships are records too. The project holds the site, the site the building, the building the storeys through an
aggregation relationship (`IfcRelAggregates`); walls are tied to a storey through a containment relationship
(`IfcRelContainedInSpatialStructure`). So the tree follows rules, but how deep it goes is the writer's choice: the
sample file had a site inside a site.

## Type and occurrence, property and quantity

A wall type (`IfcWallType`) carries what all walls of that type share. A property set tied to the type is shared by
all its occurrences; a set tied to one occurrence is its own. The sets the standard itself defines have names starting
with `Pset_`; a program's own sets should not use that prefix (this is why our tool's own parameters are in the set
`compu_Parameters`). Quantity sets (`IfcElementQuantity`) are values derived from measurements. Which sets are written
depends on the program and its settings: the sample file wrote quantities for walls, our tool does not.

## Why a GlobalId should not change

A GlobalId is an object's 22-character identity; the standard defines it as an identifier unique "within the entire
software world". A model is exported many times over weeks. If someone wrote a note about a wall, reported an issue or
compares two files, they must find that wall in the next file too. If the identity changed with each export, every new
file would look like another building. Our tool makes the GlobalId from the project's identity and the element's; so
the same element gets the same GlobalId in each file, and a new element a new one.

## Versions: two facts together

The ISO edition of IFC today is ISO 16739-1:2024; the 2018 edition is withdrawn at ISO. In buildingSMART's
documentation, IFC 4.3.2.0 stands as the official version approved by ISO, and IFC4 (ADD2 TC1) still as an "Official
release". So you may meet files written in either version. Our tool writes IFC4 for now; the inspector reads IFC2x3, IFC4
and IFC 4.3. FILE_SCHEMA in the header tells which version a file was written in.

## A reader's limit

Files from other programs may write shapes in very different ways. The inspector draws only what it can read exactly;
what it cannot read it does not guess, it names it and gives the reason. Every reader that opens a file has such a
limit: a good reader says what its limit is.

Short quotes from the IFC documentation: © buildingSMART International Ltd., CC BY-ND 4.0 (standards.buildingsmart.org).
