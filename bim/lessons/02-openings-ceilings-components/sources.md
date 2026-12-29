# Sources of lesson 02 (Kaynaklar)

Every statement in this lesson about BimApp (Vendor), about the CERTU objectives, or about IFC4 entities, attributes
and property sets comes from one of the pages below. Rows A1–A8 and A10, and part C, were **opened on 2026-12-28 for
this lesson**; A9 and A11–A13 were opened the same day for lesson 01 (its sources.md gives the row) and are only
reused here. The quotes are short (under 15 words) and are the page's words; everything else is our own wording.
Help pages change between releases: before a lesson is revised, open the URL again.

Bu dersteki BimApp (Vendor), CERTU hedefleri ve IFC4 hakkındaki her bilgi aşağıdaki sayfalardan birinden gelir. A1–A8,
A10 ve C bölümü **28 Aralık 2026'da bu ders için açıldı**; A9 ve A11–A13 aynı gün ders 01 için açılmıştı (satırı
onun sources.md'sinde) ve burada yalnız yeniden kullanılır. Alıntılar kısadır ve sayfanın kendi sözleridir.

## A. BimApp help (help.vendor.com)

| # | Page (title as shown) | URL | Quote | Used for |
|---|---|---|---|---|
| A1 | Cut a Rectangular Opening in a Wall | https://example.invalid/removed-link | "cut rectangular openings in a straight or curved wall" / "Open an elevation or section view" / "To cut round or polygon openings, see Edit a Wall Profile" / "use the drag controls to modify the size and location" | Wall Opening: Architecture (or Structure) tab, Opening panel; drawn in an elevation or section; rectangular only |
| A2 | Cut a Shaft Opening | https://example.invalid/removed-link | "through the faces of roofs, floors, ceilings, or toposolids simultaneously" / "the level of the current activated plan view" / "If you move the shaft on any level, it moves on all levels." / "click Finish Opening" | Shaft: Architecture tab, Opening panel; Base Constraint, Top Constraint; symbolic lines |
| A3 | Create a Ceiling | https://example.invalid/removed-link | "By default, the Automatic Ceiling tool is active." / "It ignores room separator lines." / "create a ceiling in a reflected ceiling plan view" | automatic and sketched ceilings |
| A4 | Ceiling Instance Properties | https://example.invalid/removed-link | Height Offset From Level: "the distance this instance is offset relative to the specified level" / Area: "The computed area of this instance. (Read-only)" | Level, Height Offset From Level, Room Bounding, Area, Perimeter |
| A5 | Place a Component | https://example.invalid/removed-link | "select the desired component type" / "press the Spacebar to rotate the preview image" / "you can specify that it moves when a nearby wall moves" | Component tool (Architecture tab, Build panel), Type Selector, Load Family |
| A6 | Default Mappings of BimApp Categories to IFC Classes | https://example.invalid/removed-link | rows "OST_Ceilings · IfcCovering", "OST_Furniture · IfcFurniture", "OST_Floors · IfcSlab · FLOOR", "OST_GenericModel · IfcBuildingElementProxy" | the classes the checker looks for. **Opened in the 2027 help**: the same address under /2026/ (BimApp-Model and BimApp-DocumentPresent) returned 404 on 2026-12-28. The table has no row for shafts or wall openings |
| A7 | About Sketching Elements | https://example.invalid/removed-link | "use a Pick (Walls, Lines, Edges) option when sketching" / "You cannot chain closed loops (circles, polygons) or fillets." / "Tip: You can use Tab to toggle to available chains." / "by pressing Shift as you draw" | sketch tools, chain, Shift, Tab (1.3.d) |
| A8 | Place a Wall | https://example.invalid/removed-link | "sketch rectangular, polygonal, circular, elliptical or arced layouts" / Chain: "a series of wall segments connected at endpoints" | the wall tool's Draw panel |
| A9 | Families - Essential Skill (lesson 01, A1) | https://example.invalid/removed-link | "applies to all instances of the same family type in the model" | a type change changes every instance (question L02-15) |
| A10 | Create a Floor | https://example.invalid/removed-link | "By default, Pick Walls is active." / "The floor boundary must be a closed loop (profile)." / "select a sketching tool" | the two floors of the mirror task |
| A11 | Load Families (lesson 01, A24) | https://example.invalid/removed-link | "The family type is now available to place in the project." | loading a table family |
| A12 | Export a Model to IFC (lesson 01, A33) | https://example.invalid/removed-link | "These setups cannot be modified or deleted" | File > Export > IFC |
| A13 | IFC Export Setup Options (lesson 01, A34) | https://example.invalid/removed-link | "Select this option to include the IFC common property sets." | export options |
| A14 | Sketch a Start-End-Radius Arc | https://example.invalid/removed-link | "Move the cursor and click to specify the length of the chord." / "Type a value for the radius and press Enter." | the arc in tutorial step 8 and mirror step 8 (opened 2026-12-28, after the P1 reviews) |
| A15 | Snaps Dialog | https://example.invalid/removed-link | Shift: "Forces horizontal and vertical constraints." / Tab: "Cycles through the available snap options." | Shift and Tab while sketching |
| A16 | About Reserved Keys | https://example.invalid/removed-link | Esc: "(Pressing Esc twice cancels an editor or tool.)" / Spacebar: "Flip a selected element, changing its orientation." | Esc, Spacebar; the page has Alt only in Alt+F4 and Alt+Backspace, and no PageUp |
| A17 | Create a Ceiling (same page as A3, opened again on 2026-12-29) | https://example.invalid/removed-link | section "Sketch ceiling boundaries": Modify|Place Ceiling tab, Ceiling panel, Sketch Ceiling / "sketch a closed loop that defines the ceiling boundary." / "On the ribbon, click" Finish Edit Mode | the sketched ceiling in mirror step 5 (objective 1.3.b, practised in BimApp, not checked) |
| A18 | Cut a Rectangular Opening in a Wall (same page as A1) and Place a Wall (same page as A8), read again on 2026-12-29 | https://example.invalid/removed-link | "cut rectangular openings in a straight or curved wall" / Place a Wall: "arced layouts" | BimApp has curved walls; since O-T this tool's arc wall is one wall on a true arc too (3-reference) |
| A19 | About Sloped Surfaces (opened 2026-12-29 by the verification pass, bim/docs/verify-2026-12-29.md U48) | https://example.invalid/removed-link | "For roofs, ceilings, and soffits, slope-related properties are measured from the bottom face." | a partial answer to which face a ceiling's offset measures (part D) |

## B. Exam objectives

| # | Source | Used for |
|---|---|---|
| B1 | bim/docs/objectives.json (our paraphrases; its `source` is CertBody CERTU objectives PDF, opened for P1) | the ids 1.2.c, 1.3.b, 1.3.d, 1.4 in the front matter and questions.json. This lesson did not re-open the PDF. |

## C. IFC4 ADD2 TC1 (standards.buildingsmart.org)

BASE = https://standards.buildingsmart.org/IFC/RELEASE/IFC4/ADD2_TC1/HTML/schema. Positions count from 1, as the
documentation does (the checker counts from 0).

| # | Page | What was read |
|---|---|---|
| C1 | BASE/ifcproductextension/lexical/ifcopeningelement.htm | 9 attributes, 9 PredefinedType (OPENING, RECESS, …); "Openings can be inserted into walls, slabs, beams, columns, or other elements."; "has to be inserted into an IfcElement by using the IfcRelVoidsElement relationship" |
| C2 | BASE/ifcproductextension/lexical/ifcrelvoidselement.htm | 5 RelatingBuildingElement, 6 RelatedOpeningElement; "It is a one-to-one relationship." |
| C3 | BASE/ifcsharedbldgelements/lexical/ifccovering.htm | 9 PredefinedType; "covers some part of another element"; inverse CoversSpaces |
| C4 | BASE/ifcsharedbldgelements/lexical/ifccoveringtypeenum.htm | CEILING, FLOORING, CLADDING, ROOFING, … NOTDEFINED |
| C5 | BASE/ifcsharedfacilitieselements/lexical/ifcfurniture.htm | 9 PredefinedType; subtype of IfcFurnishingElement (the checker reads both) |
| C6 | BASE/ifcsharedbldgelements/lexical/ifcslab.htm | 9 PredefinedType (IfcSlabTypeEnum) |
| C7 | BASE/ifcprofileresource/lexical/ifcrectangleprofiledef.htm | 1 ProfileType, 2 ProfileName, 3 Position, 4 XDim, 5 YDim (the opening's size) |
| C8 | BASE/ifcgeometricmodelresource/lexical/ifcextrudedareasolid.htm | 1 SweptArea, 2 Position, 3 ExtrudedDirection, 4 Depth (the opening's height, the ceiling's lower face) |
| C9 | lesson 01 sources.md C1–C8, C26 | units, storeys and their elevations, placements, IfcRelAggregates, IfcRelContainedInSpatialStructure |

## T. The tool's own behaviour (bim/public/app; checked by bim/tests/lesson-a-kernel.test.mjs)

| # | Behaviour | Where |
|---|---|---|
| T1 | A shaft cuts a floor, ceiling or roof whose body overlaps its height (bottom to top); touching is not enough. New shafts start 50 cm under their base level. | geom/slabs.js `slab`, tools.js (`baseOffset: -50`) |
| T2 | An automatic ceiling (From a room (click)) takes the closed ring of walls round the point. It ignores room separation lines, as BimApp does (A3); rooms still stop at them. | model.js `autoCeilingLoop`, evaluate.js `wallBoundaryAt` |
| T3 | The numbers of the tutorial: floor from walls 51.27 m², sketched floor 48.00 m², south wall 24.00 → 22.80 m², floors after the shaft 50.27 and 47.00 m², ceiling 43.83 m² (44.83 without the shaft). | lesson-a-kernel.test.mjs |

## D. UNVERIFIED (not taught as fact, not an error in the checker)

- How BimApp writes a wall opening and a shaft in IFC4 (separate IfcOpeningElement with IfcRelVoidsElement, or a cut
  body): not on a page we opened. Both checks are therefore warnings (the wall-opening check was an error before the
  P1 reviews); a real export in the pilot should confirm the form.
- Whether a BimApp shaft cuts a floor whose top face is exactly at the shaft's base, or a floor whose top face is at
  its top constraint. The mirror task asks the student to look in 3D and raise the top if needed.
- Which face of a BimApp ceiling *Height Offset From Level* measures to (the page says only "offset relative to the
  specified level"). A19 says slope-related properties of ceilings are measured from the bottom face, which points
  the same way but is not said of the offset. The checker's ceiling height stays a warning.
- What Alt and PageUp do while sketching in BimApp (the CERTU objectives name them; A16 lists Alt only in Alt+F4 and
  Alt+Backspace, and no PageUp; no page we found says more). The lessons do not teach them, and the tool gives them
  no job.
- How a size is typed for a BimApp wall opening (the page names drag controls only, and "add dimensions to the
  opening"; the mirror task accepts 5 cm either way); the names of the furniture
  families in BimApp default library; the names of a BimApp furniture instance's level and offset properties.
