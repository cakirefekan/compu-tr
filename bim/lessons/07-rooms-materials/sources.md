# Sources of lesson 07 (Kaynaklar)

Every statement in this lesson about BimApp (Vendor), about the CERTU objectives, or about IFC4 comes from one of the
pages below. Each page was **opened on 2026-12-28** for this lesson by its author (its text read in full). Quotes are
short (under 15 words) and are the page's words; the rest is our own wording. Help pages change between releases:
open the URL again before revising the lesson.

Bu dersteki BimApp (Vendor), CERTU hedefleri ve IFC4 hakkındaki her bilgi aşağıdaki sayfalardan birinden gelir.
Sayfaların hepsi bu ders için **28 Aralık 2026'da açıldı**. Alıntılar kısadır ve sayfanın kendi sözleridir.

Row numbers continue lessons 01, 05 and 06 where a page is new; a page listed there keeps its number.

## A. BimApp 2026 help (help.vendor.com)

| # | Page (title as shown) | URL | Quote | Used for |
|---|---|---|---|---|
| A8 | Wall Instance Properties (lesson 01, A8; opened again on 2026-12-28 for step 9 of the mirror task) | https://example.invalid/removed-link | Room Bounding: "If selected, the wall is part of a room boundary." | clearing a wall's Room Bounding (1.7.c) |
| A33 | Export a Model to IFC | https://example.invalid/removed-link | "These setups cannot be modified or deleted" | File › Export › IFC |
| A34 | IFC Export Setup Options | https://example.invalid/removed-link | "Select this option to include the IFC common property sets." | common property sets, base quantities |
| A50 | Ramp Type Properties | https://example.invalid/removed-link | Ramp Material: "Material applied to the surface of the ramp for rendering." | a material type parameter of a system family (reference) |
| A53 | Apply Materials to Elements | https://example.invalid/removed-link | "By face of the element geometry (using the Paint tool)" | the four ways: category/subcategory, family, element parameter, face |
| A54 | Apply a Material by Element Parameter | https://example.invalid/removed-link | "If the material is a physical parameter : (for example, if the element is wall)" | instance parameter (Properties palette), type parameter (Edit Type), layer (Structure › Edit Assembly › Material) |
| A55 | Apply a Material by Family | https://example.invalid/removed-link | "Select Instance or Type depending on whether you want" … | material family parameters: the family's author chooses instance or type |
| A56 | Create a Material | https://example.invalid/removed-link | "The recommended method is to duplicate an existing, similar material" | Material Browser, duplicating |
| A57 | Add a Room Separation Line | https://example.invalid/removed-link | "When room-bounding elements do not exist at the desired boundary of a room" / "the room boundaries adjust to the new room separation lines" | Room & Area › Room drop-down › Room Separation Line |
| A58 | About Room Separation Lines | https://example.invalid/removed-link | "Room separation lines are room-bounding." / "visible in plan views and 3D views" | the dining-area-in-a-living-room example; lines through openings (questions) |
| A59 | About Room-Bounding Elements | https://example.invalid/removed-link | default room-bounding elements include "Room separation lines" | separation lines among room-bounding elements |
| A60 | Materials | https://example.invalid/removed-link | "Manage tab Settings panel Materials" (the path, as printed) | where the Material Browser opens |
| A61 | Multiple Rooms Are in the Same Enclosed Region (Troubleshooting; opened 2026-12-29) | https://example.invalid/removed-link | "The correct area and perimeter will be assigned to one room", and "the others will display “Redundant Room.”" | two rooms in one region: BimApp counts the area once; since O-T this tool too (reference, how-to, README) |

## B. Exam objectives

| # | Source | Used for |
|---|---|---|
| B1 | https://example.invalid/removed-link (opened by the architect of P1 on 2026-12-28; ids and paraphrases in bim/docs/objectives.json) | ids 1.7.d, 2.4.d (and 2.4.b). Not re-opened for this lesson; the lesson quotes objectives.json's paraphrase as ours. |

## C. IFC4 ADD2 TC1 (standards.buildingsmart.org)

BASE = https://standards.buildingsmart.org/IFC/RELEASE/IFC4/ADD2_TC1/HTML/schema. Positions count from 1. The
checker reads wall types, layer sets, spaces and quantities through ifccheck.js (lesson 01's rows C9–C26).

| # | Page | What was read |
|---|---|---|
| C45 | BASE/ifcmaterialresource/lexical/ifcmaterial.htm | 1 Name, 2 Description, 3 Category; "a homogeneous or inhomogeneous substance" |
| C46 | BASE/ifcproductextension/lexical/ifcrelassociatesmaterial.htm | 5 RelatedObjects, 6 RelatingMaterial; "between a material definition and elements or element types" |
| C47 | BASE/ifcmaterialresource/lexical/ifcmaterialconstituentset.htm, ifcmaterialconstituent.htm, ifcmateriallist.htm | constituent set 3 MaterialConstituents; constituent 3 Material; list 1 Materials (other forms a door's materials may take) |
| C48 | BASE/ifcproductextension/lexical/ifcspace.htm; BASE/ifcproductextension/qset/qto_spacebasequantities.htm | 8 LongName, 10 PredefinedType; NetFloorArea |
| C49 | BASE/ifckernel/lexical/ifcreldefinesbyproperties.htm, ifcpropertyset.htm; BASE/ifcpropertyresource/lexical/ifcpropertysinglevalue.htm | 5 RelatedObjects, 6 RelatingPropertyDefinition; 5 HasProperties; 1 Name, 3 NominalValue |

## D. UNVERIFIED (not taught as fact, not an error in the checker)

- How BimApp writes a door's materials to IFC4 (on the occurrence or the type; as one material, a constituent set or a
  list): the door-material check is a warning and reads all three forms.
- Whether BimApp default door families have a material parameter, and whether it is an instance or a type parameter:
  the mirror task tells the student to look (A54).
- Names of gypsum or wood materials in BimApp default templates: the mirror task has the student create
  `L07-GYPSUM` and `L07-WOOD` by duplication (A56).
- (Settled on 2026-12-29, A61: BimApp gives one room the area, the others show "Redundant Room".)
- Whether BimApp writes room separation lines to IFC4: the checker does not look for them; their effect is in the
  rooms' areas.
- In this tool (closed after the P1 reviews): materials are duplicated, renamed and recoloured in the project tree,
  and a loadable family's material parameter can be made an instance parameter (README).
