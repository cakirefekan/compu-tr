# Sources of lesson 05 (Kaynaklar)

Every statement in this lesson about BimApp (Vendor), about the CERTU objectives, or about IFC4 comes from one of the
pages below. Each page was **opened on 2026-12-28** for this lesson by its author (its text read in full, not copied
from another document or from lesson 01's list). Quotes are short (under 15 words) and are the page's words; the rest
of the lesson is our own wording. Help pages change between releases: open the URL again before revising the lesson.

Bu dersteki BimApp (Vendor), CERTU hedefleri ve IFC4 hakkındaki her bilgi aşağıdaki sayfalardan birinden gelir.
Sayfaların hepsi bu ders için **28 Aralık 2026'da açıldı**. Alıntılar kısadır ve sayfanın kendi sözleridir; dersin
geri kalanı bizim sözlerimizdir.

Row numbers continue lesson 01's (A1–A39, C1–C26) where a page is new; a page lesson 01 also lists keeps lesson 01's
number.

## A. BimApp 2026 help (help.vendor.com)

| # | Page (title as shown) | URL | Quote | Used for |
|---|---|---|---|---|
| A24 | Load Families | https://example.invalid/removed-link | "The family type is now available to place in the project." | Insert tab › Load Family; loaded types appear under Families |
| A33 | Export a Model to IFC | https://example.invalid/removed-link | "These setups cannot be modified or deleted" | File › Export › IFC |
| A34 | IFC Export Setup Options | https://example.invalid/removed-link | "Select this option to include the IFC common property sets." | IFC4 Design Transfer View, common property sets |
| A36 | About the Different Kinds of Families | https://example.invalid/removed-link | "You do not load them into your projects from external files" / "loadable families are created in external RFA files" / in-place: "contains a single family type" | system, loadable, in-place; levels and grids are system families |
| A40 | Architectural Columns | https://example.invalid/removed-link | "defined by the Base Level and Top Level properties, as well as offsets" | column height |
| A41 | Add a Column | https://example.invalid/removed-link | "For plan views, the view's level is the base level for the column." / "Typically, you align columns when placing them by selecting a grid line or wall." | Column: Architectural; Options Bar (Rotate after placement, Height/Depth, Level/Unconnected, Room Bounding) |
| A42 | Architectural Column Instance Properties | https://example.invalid/removed-link | Moves With Grids: "Columns move when grid lines are moved." / Room Bounding: "Determines whether the column is room-bounding." | Base/Top Level and Offset, Moves With Grids, Room Bounding |
| A59 | About Room-Bounding Elements | https://example.invalid/removed-link | default room-bounding: "Columns (architectural, structural with material set to concrete)" | columns bound rooms by default (questions) |
| A61 | About Copying Elements | https://example.invalid/removed-link | "The Copy tool copies one or more selected elements" | Copy |
| A62 | Copy Elements with the Copy Tool | https://example.invalid/removed-link | "Click to place the copy or enter a value for the listening dimension." / "To place multiple copies, on the contextual tab of the Ribbon, select Multiple." | Copy, Multiple, Esc |
| A63 | Rotate Elements | https://example.invalid/removed-link | "Click to specify the start ray of rotation." / "Specify the angle of rotation, and press Enter." | centre of rotation, start/end ray, Angle, Copy option |
| A64 | Move Elements with the Move Tool | https://example.invalid/removed-link | "type a value for the distance to move the element, and press Enter" | Move, Constrain, Disjoin |
| A65 | Undo an Action (opened 2026-12-29) | https://example.invalid/removed-link | "use the keyboard shortcut Ctrl+Z to undo actions one at a time." | undo in the mirror task (part D bullet settled) |
| A66 | Move Elements by Dragging (opened 2026-12-29) | https://example.invalid/removed-link | "to keep the joined end from extending or shrinking." / "press and hold Shift while dragging the element." | dragging a wall joined to an unselected wall (reference) |
| A67 | Move End-joined Elements (opened 2026-12-29) | https://example.invalid/removed-link | "Unselected elements that are part of a join detach from the join" | Drag Wall End (reference) |
| A68 | Move Elements with the Move Tool (same page as A64, read again on 2026-12-29) | https://example.invalid/removed-link | "Click Disjoin to break the association between the selection and other elements before moving." | Disjoin (reference) |
| A69 | Rotate Elements (same page as A63, read again on 2026-12-29) | https://example.invalid/removed-link | "Press the Spacebar to rotate the element clockwise in 90 degree increments." (under Rotate During Placement) | the Spacebar while placing (reference); the direction of a typed Rotate angle stays unverified |

## B. Exam objectives

| # | Source | Used for |
|---|---|---|
| B1 | https://example.invalid/removed-link (opened by the architect of P1 on 2026-12-28; ids and our paraphrases in bim/docs/objectives.json) | objective ids (1.5.c, 1.8.a, 2.4.a, 2.4.b) in front matter and questions.json. This lesson did not re-open the PDF; it uses only the ids and objectives.json's own paraphrases. |

## C. IFC4 ADD2 TC1 (standards.buildingsmart.org)

BASE = https://standards.buildingsmart.org/IFC/RELEASE/IFC4/ADD2_TC1/HTML/schema. Positions count from 1, as the
documentation does. The checker (bim/public/app/check/checks-b.js) also uses lesson 01's rows C1–C26 through
ifccheck.js (units, storeys, types, property sets).

| # | Page | What was read |
|---|---|---|
| C27 | BASE/ifcsharedbldgelements/lexical/ifccolumn.htm | "often is aligned with a structural grid intersection"; "It is not required to be load bearing."; 6 ObjectPlacement, 7 Representation (inherited) |
| C35 | BASE/ifcsharedbldgelements/lexical/ifccolumntype.htm | 3 Name, 6 HasPropertySets, 10 PredefinedType |
| C36 | BASE/ifcproductextension/lexical/ifcgrid.htm, BASE/ifcgeometricconstraintresource/lexical/ifcgridaxis.htm | IfcGrid 8 UAxes, 9 VAxes; IfcGridAxis 1 AxisTag |
| C37 | BASE/ifcgeometricconstraintresource/lexical/ifclocalplacement.htm; BASE/ifcgeometryresource/lexical/ifcaxis2placement3d.htm, ifcaxis2placement2d.htm, ifcplacement.htm | 1 PlacementRelTo, 2 RelativePlacement; Axis2Placement3D 1 Location, 2 Axis, 3 RefDirection; 2D 1 Location, 2 RefDirection |
| C38 | BASE/ifcrepresentationresource/lexical/ifcproductrepresentation.htm, ifcshaperepresentation.htm | 3 Representations; 2 RepresentationIdentifier, 4 Items |
| C39 | BASE/ifcgeometricmodelresource/lexical/ifcextrudedareasolid.htm, ifcsweptareasolid.htm | 1 SweptArea, 2 Position, 3 ExtrudedDirection, 4 Depth |
| C40 | BASE/ifcprofileresource/lexical/ifcrectangleprofiledef.htm, ifcparameterizedprofiledef.htm, ifcarbitraryclosedprofiledef.htm; BASE/ifcgeometryresource/lexical/ifcpolyline.htm | rectangle 3 Position, 4 XDim, 5 YDim; arbitrary 3 OuterCurve; polyline 1 Points |
| C41 | BASE/ifcgeometryresource/lexical/ifcmappeditem.htm, ifcrepresentationmap.htm, ifccartesiantransformationoperator.htm | 1 MappingSource, 2 MappingTarget; 1 MappingOrigin, 2 MappedRepresentation; 3 LocalOrigin |
| C42 | BASE/ifcgeometricmodelresource/lexical/ifctriangulatedfaceset.htm, ifccartesianpointlist3d.htm, ifcbooleanclippingresult.htm | 1 Coordinates; 1 CoordList; 2 FirstOperand |
| C43 | BASE/ifckernel/lexical/ifcrelaggregates.htm, ifcreldefinesbytype.htm | 5 RelatingObject, 6 RelatedObjects; 5 RelatedObjects, 6 RelatingType |

## D. UNVERIFIED (not taught as fact, not an error in the checker)

- The name of a rectangular architectural column family in BimApp default library, and the names of its width and
  depth parameters: the mirror task asks the student to look in the *Type Properties* dialog.
- How BimApp writes a column's body, placement and rotation to IFC4 (extrusion, mapped item, profile): the checker
  reads several forms, and the turn, section and height checks are warnings.
- Whether BimApp exports grids as IfcGrid with the bubble names as AxisTag: a warning only.
- (Settled on 2026-12-29, A65: undo is Ctrl+Z in BimApp; the mirror task names it.)
- The direction of a typed angle in BimApp Rotate (A63, re-opened 2026-12-28, says only "Specify the angle of
  rotation, and press Enter."); the tool turns counter-clockwise for a positive angle, its own rule.
- Whether BimApp Moves With Grids is on by default for a new column, and how a column on one grid line follows it:
  the tool's choices (on; the same place along the grid) are its own.
