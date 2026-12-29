# Sources of lesson 06 (Kaynaklar)

Every statement in this lesson about BimApp (Vendor), about the CERTU objectives, or about IFC4 comes from one of the
pages below. Each page was **opened on 2026-12-28** for this lesson by its author (its text read in full). Quotes are
short (under 15 words) and are the page's words; the rest is our own wording. Help pages change between releases:
open the URL again before revising the lesson.

Bu dersteki BimApp (Vendor), CERTU hedefleri ve IFC4 hakkındaki her bilgi aşağıdaki sayfalardan birinden gelir.
Sayfaların hepsi bu ders için **28 Aralık 2026'da açıldı**. Alıntılar kısadır ve sayfanın kendi sözleridir.

Row numbers continue lessons 01 and 05 where a page is new; a page listed there keeps its number.

## A. BimApp 2026 help (help.vendor.com)

| # | Page (title as shown) | URL | Quote | Used for |
|---|---|---|---|---|
| A33 | Export a Model to IFC | https://example.invalid/removed-link | "These setups cannot be modified or deleted" | File › Export › IFC |
| A34 | IFC Export Setup Options | https://example.invalid/removed-link | "Select this option to include the IFC common property sets." | export options |
| A43 | Select the Run Component Tool and Specify Options | https://example.invalid/removed-link | "By default, a railing is automatically created when you create a run." / "Automatic Landing is selected by default." | Stair tool, Run, Straight, Location Line, Actual Run Width, Railing dialog |
| A44 | Create a Straight Run | https://example.invalid/removed-link | "The default landing depth is the same as the run width." | start and end point of the run, Finish Edit Mode, landing between two runs |
| A45 | Stair Component Instance Properties | https://example.invalid/removed-link | "The number of risers is calculated based on the height between levels." / Actual Riser Height: "equal to or less than" the maximum | Base/Top Level and Offset, Desired Number of Risers, Actual Riser Height, Actual Tread Depth |
| A46 | Stair Component Type Properties | https://example.invalid/removed-link | Maximum Riser Height: "Specifies the maximum height of each riser on the stair element." | Maximum Riser Height, Minimum Tread Depth (type) |
| A47 | Add a Ramp | https://example.invalid/removed-link | "may make the ramp too long" / "sketch the run of the ramp using the Boundary and Riser tools" / "After creating a ramp, you can edit its boundaries." (re-opened 2026-12-28; the page gives no steps for Boundary and Riser) / (the default Top Level and Top Offset) | Ramp tool, Line, Finish Edit Mode, the tip about the top |
| A48 | Ramp Instance Properties | https://example.invalid/removed-link | Top Offset: "Sets the ramp's offset from the top level." | Base/Top Level and Offset, Width |
| A49 | Create a Landing Component by Picking Two Runs | https://example.invalid/removed-link | "The landing is reshaped automatically if the run position or dimensions are changed." | landings between runs |
| A69 | Create a Landing Component by Picking Two Runs (same page as A49, read again on 2026-12-29) | https://example.invalid/removed-link | "click (Pick Two Runs)" / "The landing is created automatically to connect the 2 runs." / "the 2 runs were created in the same stair assembly editing session." | the landing from two runs in mirror step 4 (objective 1.6.a, practised in BimApp, not checked) |
| A70 | Add a Ramp (same page as A47) and Ramp Type Properties (same page as A50), read again on 2026-12-29 | https://example.invalid/removed-link | Add a Ramp: "straight runs, straight runs with landings, and spiral ramps" / Maximum Incline Length: "the maximum amount of consecutive rise in a ramp before a landing is required." | BimApp ramps can have landings (reference); how one is drawn stays unverified |
| A50 | Ramp Type Properties | https://example.invalid/removed-link | "Sets the value for the run (x) to define the maximum slope for the ramp." / Maximum Incline Length: "consecutive rise in a ramp before a landing is required" | Ramp Max Slope (1/x), Maximum Incline Length, Thickness, Ramp Material |
| A51 | Railings | https://example.invalid/removed-link | "free-standing or attached to hosts such as floors, ramps, or stairs" | Railing drop-down: Place on Stair/Ramp, Sketch Path |
| A52 | Place a Railing on a Stair/Ramp | https://example.invalid/removed-link | "Select the host component in the drawing area." | hosted railings; Treads/Stringer |
| A65 | Specify the Railing for a New Stair | https://example.invalid/removed-link | "Select None if you do not want a railing placed automatically." | choosing None in the mirror task |
| A66 | Create a Railing by Sketching | https://example.invalid/removed-link | "Sketch the railing." | Sketch Path, Finish Edit Mode |
| A67 | Modify a Railing | https://example.invalid/removed-link | "Use tools from the Draw panel to modify the sketch." | Edit Path |
| A68 | Railing System Type Properties | https://example.invalid/removed-link | Railing Height: "The height of the top-most rail in the railing system." | Railing Height, Baluster Placement |

## B. Exam objectives

| # | Source | Used for |
|---|---|---|
| B1 | https://example.invalid/removed-link (opened by the architect of P1 on 2026-12-28; ids and paraphrases in bim/docs/objectives.json) | ids 1.6.a, 1.6.b, 1.6.c. Not re-opened for this lesson. |

## C. IFC4 ADD2 TC1 (standards.buildingsmart.org)

BASE = https://standards.buildingsmart.org/IFC/RELEASE/IFC4/ADD2_TC1/HTML/schema. Positions count from 1. The
geometry pages the checker reads are lesson 05's C37–C43.

| # | Page | What was read |
|---|---|---|
| C28 | BASE/ifcsharedbldgelements/lexical/ifcstair.htm | "It may include a landing as an intermediate floor slab."; either an assembly that aggregates its parts (IfcRelAggregates: flights, landings, railings may be included) or a single element |
| C29 | BASE/ifcsharedbldgelements/lexical/ifcramp.htm | the same two forms for ramps; "A ramp normally does not include steps." |
| C30 | BASE/ifcsharedbldgelements/lexical/ifcrailing.htm | a frame assembly "to prevent injury by falling" (from the definition); 9 PredefinedType |
| C31 | BASE/ifcsharedbldgelements/pset/pset_staircommon.htm | NumberOfRiser, NumberOfTreads (IfcCountMeasure), RiserHeight, TreadLength (IfcPositiveLengthMeasure) |
| C32 | BASE/ifcsharedbldgelements/pset/pset_stairflightcommon.htm | NumberOfRiser, NumberOfTreads, RiserHeight, TreadLength (the same names on a flight) |
| C33 | BASE/ifcsharedbldgelements/pset/pset_railingcommon.htm | Reference, Height, Diameter (IfcPositiveLengthMeasure), IsExternal |
| C34 | BASE/ifcsharedbldgelements/lexical/ifcstairflight.htm | 9–12 NumberOfRisers, NumberOfTreads, RiserHeight, TreadLength deprecated: "it shall only be exposed with a NIL value" |
| C44 | BASE/ifcsharedbldgelements/lexical/ifcrailingtype.htm | 3 Name, 6 HasPropertySets, 10 PredefinedType |

## D. UNVERIFIED (not taught as fact, not an error in the checker)

- How many railing objects BimApp makes when *Place on Stair/Ramp* is used on one host (one per side or one in all):
  the checker's railing count is an error only below 3.
- Whether BimApp writes Pset_StairCommon (or Pset_StairFlightCommon) with NumberOfRiser on export, and whether it
  writes the stair as an assembly: the checker reads both forms and warns when the set is missing.
- How BimApp ramp run length follows from *Ramp Max Slope (1/x)* while drawing: the mirror task gives the length
  (600 cm) and the top (±0.00 + 50 cm) explicitly.
- The names of BimApp default stair and railing types.
- How BimApp Boundary and Riser tools are used step by step (Add a Ramp names them only; searched again on
  2026-12-29, also Edit a Ramp, which names only editing the boundary): the tutorial's boundary step is the tool's
  own way, the mirror task only looks at where a ramp's boundary is edited. How a ramp landing is drawn in BimApp is
  not on a page either (A70 says only that runs can have landings).
- In this tool: ramp landings are not built and a boundary is a straight rectangle (start edge, far edge); a railing
  is not created with a stair automatically.
