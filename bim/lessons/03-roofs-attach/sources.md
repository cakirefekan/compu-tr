# Sources of lesson 03 (Kaynaklar)

Every statement in this lesson about BimApp (Vendor), about the CERTU objectives, or about IFC4 entities, attributes
and property sets comes from one of the pages below. Rows A1–A6 and A8, and part C, were **opened on 2026-12-28 for
this lesson** (A6–A8 for lesson 02 the same day; lesson 02's sources.md has the same rows); A9–A10 were opened that
day for lesson 01 and are only reused here. The quotes are short (under 15 words) and are the page's words; everything
else is our own wording. Help pages change between releases: before a lesson is revised, open the URL again.

Bu dersteki BimApp (Vendor), CERTU hedefleri ve IFC4 hakkındaki her bilgi aşağıdaki sayfalardan birinden gelir. A1–A6,
A8 ve C bölümü **28 Aralık 2026'da bu ders için açıldı**; A9–A10 aynı gün ders 01 için açılmıştı ve burada yalnız
yeniden kullanılır. Alıntılar kısadır ve sayfanın kendi sözleridir.

## A. BimApp help (help.vendor.com)

| # | Page (title as shown) | URL | Quote | Used for |
|---|---|---|---|---|
| A1 | Create a Roof by Footprint | https://example.invalid/removed-link | "When using Pick Walls, you can specify the overhang before you sketch the roof." / "Sketch, or pick, a closed loop for the roof." / "a dialog prompts you to move it to a higher level" / "click Defines Roof Slope" | Roof by Footprint (Architecture tab, Build panel, Roof drop-down), Pick Walls, Extend to wall core, Finish Edit Mode |
| A2 | Roof Boundary Line Properties | https://example.invalid/removed-link | Defines Roof Slope: "For footprint roofs, specifies a roof line to be a slope-defining line." / Overhang: "Adjusts the horizontal offset of the line from its associated wall." / Extend into wall (to core): "Specifies the overhang dimension from the roof edge to the exterior core wall." / Plate Offset From Base: "The height above the base level at which the wall and the roof meet." | per-edge settings; overhang only when picking walls; measured by default from the exterior finish face |
| A3 | Roof Instance Properties | https://example.invalid/removed-link | Base Level: "Sets the level for the footprint or extruded roof." / Base Offset From Level: "the height of the roof above or below the level" / Slope: "without the need to edit the sketch" | Base Level, Base Offset From Level, Slope, Thickness, Area, Volume |
| A4 | Attach Walls to Other Elements | https://example.invalid/removed-link | "a floor, a roof, a ceiling, a reference plane, or another wall" / "The height of the wall then increases or decreases as necessary" / "the target element must cover the slanted wall entirely as viewed from above" | Attach Top/Base (Modify Wall panel), Top or Base, Detach Top/Base, Detach All |
| A5 | Wall Instance Properties | https://example.invalid/removed-link | Top is Attached: "Indicates whether the wall top is attached to another model component" / Base Is Attached: "such as a floor (read-only)" | the read-only flags |
| A6 | About Sketching Elements | https://example.invalid/removed-link | "use a Pick (Walls, Lines, Edges) option when sketching" / "Tip: You can use Tab to toggle to available chains." / "by pressing Shift as you draw" / "Limits 2-point and 3-point arcs to 90, 180, or 270 degrees." | picking, chains, Shift and arcs (1.3.d) |
| A7 | Default Mappings of BimApp Categories to IFC Classes | https://example.invalid/removed-link | row "OST_Roofs · IfcRoof" | the class the checker requires. **Opened in the 2027 help** (the /2026/ address returned 404), as in lesson 02 A6 |
| A8 | Create a Floor | https://example.invalid/removed-link | "select Extend into wall (to core) to measure the offset from the wall\'s core." | the same option on floors (1.3.d); the mirror task's floor |
| A9 | Place a Wall (lesson 01, A7) | https://example.invalid/removed-link | "sketch rectangular, polygonal, circular, elliptical or arced layouts" (opened again for lesson 02) | the walls of the mirror task |
| A10 | Export a Model to IFC (lesson 01, A33) | https://example.invalid/removed-link | "These setups cannot be modified or deleted" | File > Export > IFC |
| A11 | IFC Export Setup Options (lesson 01, A34) | https://example.invalid/removed-link | "Select this option to include the IFC common property sets." | export options (PitchAngle is in a common property set) |
| A12 | Part 5: Create a Roof (a Getting Started tutorial; opened 2026-12-29) | https://example.invalid/removed-link | "On the Options Bar, for Overhang, enter 600, and select Defines slope." | Defines slope is on the Options Bar while picking walls (mirror step 2; part D bullet 3 settled) |
| A13 | Attach Walls to Other Elements (same page as A4, read again on 2026-12-29) | https://example.invalid/removed-link | "Select the elements to which the wall will attach." / "only the overlapped part will attach to the floor." / Detach All | one BimApp wall can attach to several elements, only where it overlaps them; ours too for the top since O-T, the base takes one floor (reference, explanation; part D bullet 4 settled) |

## B. Exam objectives

| # | Source | Used for |
|---|---|---|
| B1 | bim/docs/objectives.json (our paraphrases; its `source` is CertBody CERTU objectives PDF, opened for P1) | the ids 1.1.c, 1.3.c, 1.3.d in the front matter and questions.json. This lesson did not re-open the PDF. |

## C. IFC4 ADD2 TC1 (standards.buildingsmart.org)

BASE = https://standards.buildingsmart.org/IFC/RELEASE/IFC4/ADD2_TC1/HTML/schema. Positions count from 1.

| # | Page | What was read |
|---|---|---|
| C1 | BASE/ifcsharedbldgelements/lexical/ifcroof.htm | 9 PredefinedType (IfcRoofTypeEnum); "A roof may be aggregated into slabs for each face."; a roof with parts takes its shape from them |
| C2 | BASE/ifcsharedbldgelements/lexical/ifcrooftypeenum.htm | FLAT_ROOF, SHED_ROOF ("A roof having a single slope."), GABLE_ROOF ("A roof sloping downward in two parts from a central ridge"), HIP_ROOF, … FREEFORM, USERDEFINED, NOTDEFINED |
| C3 | BASE/ifcsharedbldgelements/lexical/ifcslab.htm | 9 PredefinedType; a slab may be the "upper construction (roof slab)" |
| C4 | BASE/ifcsharedbldgelements/pset/pset_slabcommon.htm | PitchAngle: "Angle of the slab to the horizontal when used as a component for the roof" |
| C5 | BASE/ifcgeometricmodelresource/lexical/ifcextrudedareasolid.htm | 1 SweptArea, 2 Position, 3 ExtrudedDirection, 4 Depth (a wall's height from its body) |
| C6 | lesson 01 sources.md C1–C9, C26 | units (PLANEANGLEUNIT read the same way as lengths: IfcSIUnit RADIAN or an IfcConversionBasedUnit), storeys, IfcWall, IfcRelAggregates, placements |

The checker also reads a wall's height from the points of an IfcFacetedBrep (IfcClosedShell → IfcFace →
IfcFaceOuterBound → IfcPolyLoop → IfcCartesianPoint, the first attribute of each); those pages were not opened for this
lesson: the reading is a best effort and gives a warning when it finds nothing.

## T. The tool's own behaviour (bim/public/app; checked by bim/tests/lesson-a-kernel.test.mjs)

| # | Behaviour | Where |
|---|---|---|
| T1 | Roof from walls: edges on the walls' outer finish faces (811.5 / −11.5 for 23 cm walls centred on 0..800 × 0..600), or the outer core faces with *extend into the wall* (809.5 / −9.5); the overhang per edge; the roof's base is its eave line at the walls' top. | model.js `roofFromWalls`, tools.js |
| T2 | The tutorial's numbers: roof area 77.06 m² (hip and gable alike); gable walls attached 18.00 → 23.94 m² (top about 486 cm); slope 35° → 25.42 m²; an attached eaves wall rises to about 312 cm (24.99 m²); a base attached to a floor raised 15 cm: 22.80 m². | lesson-a-kernel.test.mjs |
| T3 | A wall's top attaches to a floor, ceiling or roof, its base to a floor; detaching returns it to its level constraints; several selected walls attach together; since O-T the top can take several hosts (each detached alone, or Detach all), the lower one where two overlap. | model.js `attach`, `detach`; ui/properties.js |

## D. UNVERIFIED (not taught as fact, not an error in the checker)

- Whether BimApp writes an IfcRoof's PredefinedType and the roof slabs' PitchAngle in IFC4; how it writes an attached
  wall's body (extrusion, clipped extrusion or boundary representation). The form and pitch checks are warnings; the
  wall heights are read from whatever the body is, with a warning when they cannot be read.
- Where BimApp roof base sits relative to a picked wall (the plate) by default, hence the gable walls' exact height
  in BimApp: the checker accepts 400–560 cm.
- (Settled on 2026-12-29, A12: *Defines slope* is on the Options Bar while picking walls; the mirror task names it
  and still checks it per line in the Properties palette, A1, A2.)
- (Settled on 2026-12-29, A13: a BimApp wall attaches to several elements, only the overlapped part; since O-T ours
  takes several hosts for the top and one for the base. Which face it follows where two hosts overlap is not on the
  page; the tool takes the lower one as its own rule.)
