# Sources of lesson 01 (Kaynaklar)

Every statement in this lesson about BimApp (Vendor), about the CERTU objectives, or about IFC4 entities, attributes
and property sets comes from one of the pages below. Each page was **opened on 2026-12-28** for this lesson (A37–A39 the same day, after a review; A69–A73, pages already listed, opened again that day to write questions for the objectives that had fewer than four) (not
copied from another document). The quotes are short (under 15 words) and are the page's words; everything else in
the lesson is our own wording. Help pages change between releases: before a lesson is revised, open the URL again.

Bu dersteki BimApp (Vendor), CERTU hedefleri ve IFC4 hakkındaki her bilgi aşağıdaki sayfalardan birinden gelir.
Sayfaların hepsi bu ders için **28 Aralık 2026'da açıldı** (A37–A39 aynı gün, gözden geçirmeden sonra). Alıntılar kısadır ve sayfanın kendi sözleridir; dersin geri
kalanı bizim sözlerimizdir.

The lesson also relies on bim/docs/behaviour-map.md and bim/docs/ifc-map.md (branch p1), which have their own sources.

## A. BimApp 2026 help (help.vendor.com)

| # | Page (title as shown) | URL | Quote | Used for |
|---|---|---|---|---|
| A1 | Families - Essential Skill | https://example.invalid/removed-link | "All of the elements you use in BimApp are families." / type properties: "applies to all instances of the same family type in the model" | families, types, instances |
| A2 | Create a New Family Type in a Project | https://example.invalid/removed-link | "In the Type Properties dialog, click Duplicate." | duplicating a type (select, Edit Type, Duplicate, name) |
| A3 | Properties Palette | https://example.invalid/removed-link | "type properties that apply to all instances of an element type" | Edit Type opens the type's properties |
| A4 | Add Levels | https://example.invalid/removed-link | "Make Plan View is enabled by default" / "considered to be a non-story level or a reference level" | levels drawn in a section or elevation view; plan views |
| A5 | Level Instance Properties | https://example.invalid/removed-link | Elevation: "The vertical height of the level." / Building Story: "corresponds to a functional story or floor in the model" | elevation, storey flag |
| A6 | Add Grids | https://example.invalid/removed-link | "BimApp automatically numbers each grid." / "To change the grid number, click the number" | grids, renaming the bubble |
| A7 | Place a Wall | https://example.invalid/removed-link | Height: "Select a level for the wall's top constraint" | Wall tool, Options Bar (Height, Location Line, Chain), Spacebar flips |
| A8 | Wall Instance Properties | https://example.invalid/removed-link | Top Offset: "enabled only when the Top Constraint is set to a level" / Unconnected Height: "measured upwards from its base" / Room Bounding: "If selected, the wall is part of a room boundary." | base/top constraints and offsets, room bounding |
| A9 | About the Wall Location Line | https://example.invalid/removed-link | "the location line is the axis around which the wall flips" | six location lines, Wall Centerline default |
| A10 | Wall Type Properties | https://example.invalid/removed-link | Structure: "Click Edit to create compound walls." / Width: "Sets the width of the wall." | Structure, Width, Function as type properties |
| A11 | About Compound Walls | https://example.invalid/removed-link | "Use the Edit Assembly dialog to define the properties of each wall layer." | layers, core between the core boundaries |
| A12 | Open the Edit Assembly Dialog for Compound Walls | https://example.invalid/removed-link | "For the Structure parameter, click Edit." | opening the layer editor |
| A13 | Edit Layers in a Compound Structure | https://example.invalid/removed-link | "Specify the thickness, material, and function of layers" | Insert, Up/Down, Function, Material, Thickness |
| A14 | Rules for Assigning Layers for Compound Walls | https://example.invalid/removed-link | "A layer in the core must have a thickness greater than 0." / "You cannot apply a thickness to a membrane layer." / "Non-membrane layers cannot have a thickness smaller than 1/8" or 4 mm." | layer rules |
| A15 | Create a Floor | https://example.invalid/removed-link | "The floor boundary must be a closed loop (profile)." | Floor tool, Pick Walls (default), Finish Edit Mode |
| A16 | Floor Instance Properties | https://example.invalid/removed-link | Height Offset from Level: "Specifies the elevation of the top of the floor" / Area: "This is a read-only value." | floor level and offset |
| A17 | Doors | https://example.invalid/removed-link | "An opening is automatically cut into the wall to accommodate the door." | hosted elements cut their host |
| A18 | Place a Door | https://example.invalid/removed-link | Spacebar flips the hand; facing follows the cursor's side (paraphrase; see page) | Door tool, Type Selector, flipping |
| A19 | Place a Window | https://example.invalid/removed-link | (steps only; no quote kept) | Window tool, Type Selector |
| A20 | Window Instance Properties | https://example.invalid/removed-link | Sill Height: "Specifies the height of the sill in relation to the level" / Head Height (read again 2026-12-29): "Changing this value does not change the instance size." | sill and head height are instance properties; Head Height keeps the size (L01-42) |
| A21 | Create a Room | https://example.invalid/removed-link | (steps only) Options Bar: Upper Limit and Offset; Tag on Placement | Room tool |
| A22 | Room Instance Properties | https://example.invalid/removed-link | Area: "The net area computed from the room-bounding elements. A read-only value." | room name, number, area |
| A23 | About Room-Bounding Elements | https://example.invalid/removed-link | "you must specify that the element is room-bounding" | room-bounding elements |
| A24 | Load Families | https://example.invalid/removed-link | "The family type is now available to place in the project." | Insert tab, Load Family |
| A25 | Modify Families in a Project (or Nested Family) | https://example.invalid/removed-link | "The original project is still open in the background." | Edit Family, Load into Project |
| A26 | Load the Current Family into a Project | https://example.invalid/removed-link | "Select the open projects to receive the family, and click OK." | Load into Project |
| A27 | Create Family Parameters | https://example.invalid/removed-link | "This defines whether the parameter is an Instance or Type parameter." | Family Types, Add parameter, Instance/Type |
| A28 | Use Formulas in the Family Editor | https://example.invalid/removed-link | "type the formula for the parameter" | Formula column of Family Types |
| A29 | Valid Formula Syntax and Abbreviations | https://example.invalid/removed-link | "Parameter names in formulas are case sensitive." | operators and functions |
| A30 | Troubleshooting: Formulas for Dimensions | https://example.invalid/removed-link | "For addition, both inputs and the result must have the same numerical unit type." / "BimApp guesses the units of the number to make the units in the formula agree." / "The best practice is to specify units for each constant in the formula." | units in formulas (the title shown on 2026-12-28; behaviour-map.md now uses it too) |
| A31 | Set Project Units | https://example.invalid/removed-link | "Changing Project Units changes the display of units in the project" | Manage tab, Project Units |
| A32 | About BimApp and IFC | https://example.invalid/removed-link | "For export, BimApp supports the following standards: IFC4, IFC2x3, and IFC2x2." | IFC4 export exists |
| A33 | Export a Model to IFC | https://example.invalid/removed-link | "These setups cannot be modified or deleted" | File > Export > IFC; setups; IFC and log file written |
| A34 | IFC Export Setup Options | https://example.invalid/removed-link | Version list includes "IFC4 Reference View" and "IFC4 Design Transfer View"; "Select this option to include the IFC common property sets."; "Base quantities are generated from model geometry" | the options the mirror task turns on |
| A35 | Use Conditional Statements in Formulas | https://example.invalid/removed-link | "Currently, <= and >= are not implemented." / "IF (<condition>, <result-if-true>, <result-if-false>)" | conditions in formulas |
| A36 | About the Different Kinds of Families | https://example.invalid/removed-link | "System families are predefined in BimApp." / "You do not load them into your projects from external files." / "loadable families are created in external RFA files" / in-place: "a unique component that is specific to the current project" | system, loadable, in-place families |
| A37 | Change the Room Area Boundary Location | https://example.invalid/removed-link | "By default, BimApp computes the room area using the wall finish as the boundary." Options: At wall finish, At wall center, At wall core layer, At wall core center | room area 43.62 m² by default; the checker's hint for 48.00 m² |
| A38 | About the Wall Location Line (same page as A9) | https://example.invalid/removed-link | "When you draw a wall from left to right, its exterior face (Finish Face: Exterior) is at the top by default." | draw the walls clockwise so the exterior layers are outside |
| A39 | Place a Wall (same page as A7) | https://example.invalid/removed-link | "you can press the Spacebar to flip the interior/exterior orientation of the wall" | flipping while drawing |
| A69 | Add Grids (same page as A6, its notes read in full after the P1 reviews) | https://example.invalid/removed-link | "snap the grid to an existing line, such as a wall" / "sketch grids requiring more than one segment" / "If you move the grid extents, all aligned grid lines move with it." / "click the number, enter the new value, and press ENTER" / "If you change the first grid number to a letter, all subsequent grid lines update appropriately." / Related Tasks (read again 2026-12-29): "Change the grid value directly in the grid header or in the Name instance property." | Grid tool (Architecture tab > Datum panel), Pick Lines, Multi-Segment, renaming, the Name property (questions L01-45 to L01-51, L01-50) |
| A70 | Room Instance Properties (same page as A22) | https://example.invalid/removed-link | Number: "This value must be unique for each room in a project." / Name: "The room name, such as Conference Room or Kitchen." | room name and number (L01-54, -55, -57) |
| A71 | Place a Door (same page as A18) | https://example.invalid/removed-link | "select a different type from the drop-down" / "press the Spacebar to flip the door hand from left to right" / "move the cursor closer to the inner or outer wall edge" / Load Family on the Mode panel / step 1 (read again 2026-12-29): "Open a plan, section, elevation, or 3D view." | choosing a door type, flipping, facing, the views a door is placed in (L01-38, -40, -41, -43) |
| A72 | Properties Palette (same page as A3) | https://example.invalid/removed-link | "change the type of elements already placed, using the Type Selector" | changing a placed element's type (L01-39) |
| A73 | Add Levels (same page as A4) | https://example.invalid/removed-link | "Walls and other level-based elements can use reference levels as their top or base constraint." / "If you rename the level, you are asked if you would like to re-name corresponding plan views" / read again 2026-12-29: "has an associated floor plan view and a reflected ceiling plan view." / "create only the view types that you specify in the Plan View Types dialog." / "You can also change the height of the level by clicking the dimension." | reference levels, renaming, a new level's plans, Plan View Types, the height by its value (L01-60 to L01-63) |
| A74 | Create a New Family Type in a Project (same page as A2, opened again on 2026-12-29) | https://example.invalid/removed-link | "indicating that the new type is assigned to the selected element." | BimApp switches the selected element to the duplicated type; this tool too, its "Give the new type to the selected elements" box comes ticked and can be cleared (reference, tutorial §4, how-to, mirror step 4) |
| A75 | About Deleting Levels (opened 2026-12-29) | https://example.invalid/removed-link | "BimApp also deletes associated views and model elements that are hosted by the level" / "You can cancel the deletion request if needed." | deleting a level: BimApp deletes after a warning, this tool refuses (reference, explanation) |
| A76 | Add Levels (same page as A4, opened again on 2026-12-29) | https://example.invalid/removed-link | "Make Plan View is enabled by default." / "has an associated floor plan view and a reflected ceiling plan view." | a new level gets a floor plan and a ceiling plan, in BimApp as here |
| A77 | About Applying a Function and a Priority to a Layer of a Compound Structure (opened 2026-12-29) | https://example.invalid/removed-link | Structure: "Layer that supports the remainder of the wall, floor, or roof." / Membrane Layer: "The membrane layer should have zero thickness." | the six layer functions on a 2026 page (replaces the 2022 source of behaviour-map §19) |
| A78 | Customize Layer Priority in a Compound Structure (What's New 2026, opened 2026-12-29) | https://example.invalid/removed-link | "The layer function and layer priority are no longer defined in a single setting." | BimApp 2026 sets priority apart from function; this tool keeps them tied (reference) |
| A79 | Undo an Action (opened 2026-12-29) | https://example.invalid/removed-link | "use the keyboard shortcut Ctrl+Z to undo actions one at a time." | undoing the practice grid (mirror step 5) |
| A80 | Add Grids (same page as A6, opened again on 2026-12-29) | https://example.invalid/removed-link | "to snap the grid to an existing line, such as a wall." (an icon stands between "Use" and "(Pick Lines)") | Pick Lines practised in BimApp (mirror step 5, objective 1.3.d) |

## B. Exam objectives

| # | Source | Used for |
|---|---|---|
| B1 | https://example.invalid/removed-link (opened by the architect of P1 on 2026-12-28; ids and our paraphrases in bim/docs/objectives.json, branch p1) | objective ids in front matter and in questions.json. This lesson did not re-open the PDF; it uses only the ids and our own paraphrases from objectives.json. |

## C. IFC4 ADD2 TC1 (standards.buildingsmart.org)

BASE = https://standards.buildingsmart.org/IFC/RELEASE/IFC4/ADD2_TC1/HTML/schema

The checker (bim/public/app/check/ifccheck.js) reads attributes by position. Positions here count from 1, as the
documentation does.

| # | Page | What was read |
|---|---|---|
| C1 | BASE/ifckernel/lexical/ifcproject.htm | 9 UnitsInContext (IfcUnitAssignment) |
| C2 | BASE/ifcmeasureresource/lexical/ifcunitassignment.htm | 1 Units; "no redundant unit definitions for the same unit type" |
| C3 | BASE/ifcmeasureresource/lexical/ifcsiunit.htm | 1 Dimensions (derived, written `*`), 2 UnitType, 3 Prefix, 4 Name |
| C4 | BASE/ifcmeasureresource/lexical/ifcsiprefix.htm | prefixes EXA … ATTO. The page lists MILLI with the factor of MICRO (10^-6), an evident typo in the table; the checker uses 10^-3 |
| C5 | BASE/ifcmeasureresource/lexical/ifcsiunitname.htm | METRE, SQUARE_METRE, CUBIC_METRE |
| C6 | BASE/ifcmeasureresource/lexical/ifcconversionbasedunit.htm, ifcmeasurewithunit.htm | 1 Dimensions, 2 UnitType, 3 Name, 4 ConversionFactor; IfcMeasureWithUnit 1 ValueComponent, 2 UnitComponent |
| C7 | BASE/ifcproductextension/lexical/ifcbuildingstorey.htm | 10 Elevation; "Elevation : OPTIONAL IfcLengthMeasure;" |
| C8 | BASE/ifcgeometricconstraintresource/lexical/ifclocalplacement.htm; BASE/ifcgeometryresource/lexical/ifcaxis2placement3d.htm, ifccartesianpoint.htm | PlacementRelTo, RelativePlacement; Location; Coordinates (storey height when Elevation is missing) |
| C9 | BASE/ifcsharedbldgelements/lexical/ifcwall.htm, ifcwallstandardcase.htm | IfcWall 9 attributes (8 Tag, 9 PredefinedType); IfcWallStandardCase is a deprecated subtype ("applications may import it but should not export it", paraphrase) |
| C10 | BASE/ifcsharedbldgelements/lexical/ifcwalltype.htm | 3 Name, 6 HasPropertySets, 10 PredefinedType; "common material layer definitions" |
| C11 | BASE/ifcsharedbldgelements/lexical/ifcdoor.htm, ifcwindow.htm | 9 OverallHeight, 10 OverallWidth, 11 PredefinedType; IfcWindowStandardCase deprecated |
| C12 | BASE/ifcproductextension/lexical/ifcopeningelement.htm | 9 attributes; IfcOpeningStandardCase deprecated |
| C13 | BASE/ifcproductextension/lexical/ifcrelvoidselement.htm | 5 RelatingBuildingElement, 6 RelatedOpeningElement |
| C14 | BASE/ifcproductextension/lexical/ifcrelfillselement.htm | 5 RelatingOpeningElement, 6 RelatedBuildingElement |
| C15 | BASE/ifckernel/lexical/ifcreldefinesbytype.htm | 5 RelatedObjects, 6 RelatingType; "the occurrence property value overrides the type property value."; "The IfcRelDefinesByType is a 1-to-N relationship" |
| C16 | BASE/ifcproductextension/lexical/ifcrelassociatesmaterial.htm | 5 RelatedObjects, 6 RelatingMaterial (layer set on types or occurrences; layer set usage on occurrences only) |
| C17 | BASE/ifcmaterialresource/lexical/ifcmateriallayerset.htm | 1 MaterialLayers, 2 LayerSetName, 3 Description; "TotalThickness : IfcLengthMeasure := IfcMlsTotalThickness(SELF);" |
| C18 | BASE/ifcmaterialresource/lexical/ifcmateriallayer.htm | 1 Material, 2 LayerThickness, 3 IsVentilated, 4 Name, 5 Description, 6 Category, 7 Priority |
| C19 | BASE/ifcmaterialresource/lexical/ifcmateriallayersetusage.htm | 1 ForLayerSet, 2 LayerSetDirection, 3 DirectionSense, 4 OffsetFromReferenceLine, 5 ReferenceExtent; "always assigned to an individual occurrence object"; "the IfcMaterialLayerSet can be assigned to the element type" |
| C20 | BASE/ifckernel/lexical/ifcreldefinesbyproperties.htm | 5 RelatedObjects, 6 RelatingPropertyDefinition |
| C21 | BASE/ifckernel/lexical/ifcpropertyset.htm; BASE/ifcpropertyresource/lexical/ifcpropertysinglevalue.htm | 5 HasProperties; 1 Name, 2 Description, 3 NominalValue, 4 Unit |
| C22 | BASE/ifcsharedbldgelements/pset/pset_wallcommon.htm | Reference, Status, AcousticRating, FireRating, Combustible, SurfaceSpreadOfFlame, ThermalTransmittance, IsExternal, LoadBearing, ExtendToStructure, Compartmentation |
| C23 | BASE/ifcproductextension/lexical/ifcspace.htm | 8 LongName, 10 PredefinedType |
| C24 | BASE/ifcproductextension/qset/qto_spacebasequantities.htm | NetFloorArea, GrossFloorArea (Q_AREA) |
| C25 | BASE/ifcproductextension/lexical/ifcelementquantity.htm; BASE/ifcquantityresource/lexical/ifcquantityarea.htm | 5 MethodOfMeasurement, 6 Quantities; 1 Name, 3 Unit, 4 AreaValue |
| C26 | BASE/ifckernel/lexical/ifcrelaggregates.htm; BASE/ifcproductextension/lexical/ifcrelcontainedinspatialstructure.htm | 5 RelatingObject, 6 RelatedObjects; 5 RelatedElements, 6 RelatingStructure |

## D. UNVERIFIED (not taught, not checked)

- How BimApp names an exported wall type (for example whether the family name comes first): the checker only asks
  that the type name *contains* "L01-EXT".
- (Verified since, A37: BimApp default room area boundary is the wall finish, 43.62 m² here. The checker still
  accepts a band up to the inner core faces, and names the area setting when the area is too large.)
- Whether a room is written as IfcSpace with every IFC4 setup, and whether the IFC4 Reference View writes openings
  as IfcOpeningElement with IfcRelFillsElement. The mirror task asks for the Design Transfer View, as 3d.compu.tr
  writes, and the checker's messages say what to change if a relation is missing.
- The exact spelling of a unit after a constant in a BimApp formula ("90 cm"): the mirror task's formula uses no
  constant (`Width * Height`), so the lesson does not depend on it.
- Whether Width and Height of the doors and windows in BimApp default library are type parameters, and the sizes of
  the default library's types: the mirror task tells the student to duplicate a type and check where Width/Height are
  (type or instance) in the Type Properties dialog, and the checker treats size as a warning only.
- The numeric layer priorities (still not on a 2026 page, 2026-12-29); which BimApp parameters fill Pset_WallCommon.
  Settled on 2026-12-29: deleting a level (A75: BimApp deletes the hosted elements and views after a warning); whether
  hosted doors and windows move and are deleted with their wall in BimApp stays unverified (not quoted in the lesson).
- Which line of a wall BimApp grid *Pick Lines* snaps to (A80 says only "an existing line, such as a wall"): the
  mirror step undoes the practice grid, so the checker does not depend on it.
