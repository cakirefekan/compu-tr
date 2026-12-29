# IFC4 mapping of the P1 kernel

Schema: **IFC4 ADD2 TC1** (the schema 3d.compu.tr already writes: `FILE_SCHEMA(('IFC4'))`, Design Transfer View).
All entity, attribute, enumeration and property set names below were read on 2026-12-28 from the official HTML
documentation:

    BASE = https://standards.buildingsmart.org/IFC/RELEASE/IFC4/ADD2_TC1/HTML/schema

Each row gives the page under BASE. Quotes are short (under 15 words); the rest is our wording.
Nothing here comes from memory; what could not be confirmed is marked UNVERIFIED and is not written.

## 1. Spatial structure

| Kernel | IFC4 | Page | Notes |
|---|---|---|---|
| project | IfcProject > IfcSite > IfcBuilding | ifckernel/..., ifcproductextension/lexical/ifcsite.htm, ifcbuilding.htm | As in 3d (`3d/public/app/ifc.js`), via IfcRelAggregates (ifckernel/lexical/ifcrelaggregates.htm). |
| level | IfcBuildingStorey | ifcproductextension/lexical/ifcbuildingstorey.htm | Attribute 10 `Elevation` (IfcLengthMeasure). Definition: "The building storey has an elevation". Only levels with **Building Story = yes** become storeys; reference levels are not written as storeys (they are written as the storey's own placement only when an element is constrained to them: the element goes to the storey at or below it). |
| element on a level | IfcRelContainedInSpatialStructure | ifcproductextension/lexical/ifcrelcontainedinspatialstructure.htm | Attributes `RelatedElements` (S[1:?] IfcProduct), `RelatingStructure` (IfcSpatialElement). |
| room | IfcSpace | ifcproductextension/lexical/ifcspace.htm | Aggregated into its storey (IfcRelAggregates). `PredefinedType` IfcSpaceTypeEnum: SPACE, PARKING, GFA, INTERNAL, EXTERNAL, USERDEFINED, NOTDEFINED (ifcproductextension/lexical/ifcspacetypeenum.htm); ours: INTERNAL. `Name` = room number, `LongName` = room name (the convention 3d uses; IfcSpace inherits LongName from IfcSpatialElement). |
| grid | IfcGrid with IfcGridAxis | ifcproductextension/lexical/ifcgrid.htm, ifcgeometricconstraintresource/lexical/ifcgridaxis.htm | IfcGrid: `UAxes`, `VAxes` (L[1:?] IfcGridAxis), `WAxes` optional. IfcGridAxis: `AxisTag` (IfcLabel), `AxisCurve` (IfcCurve), `SameSense`. Ours: one IfcGrid in the building's lowest storey; grids sorted into U (closer to the x axis) and V by direction; `AxisTag` = grid name; curve = IfcPolyline of the two ends. Definition: "a planar design grid defined in 3D space". |

## 2. Elements and their types

Each kernel type becomes one IFC type object (`<Entity>Type`), each instance one occurrence, joined by
**IfcRelDefinesByType** (ifckernel/lexical/ifcreldefinesbytype.htm: `RelatedObjects` S[1:?] IfcObject,
`RelatingType` IfcTypeObject; "a 1-to-N relationship"). The type's `Name` is "Family: Type".

| Kernel category | Occurrence (page under ifcsharedbldgelements/lexical/) | PredefinedType (enum page) | Type entity |
|---|---|---|---|
| wall | IfcWall (ifcwall.htm) | IfcWallTypeEnum: MOVABLE, PARAPET, PARTITIONING, PLUMBINGWALL, SHEAR, SOLIDWALL, STANDARD, POLYGONAL, ELEMENTEDWALL, USERDEFINED, NOTDEFINED (ifcwalltypeenum.htm). Ours: STANDARD | IfcWallType (ifcwalltype.htm), "defines commonly shared information for occurrences of walls", including "common material layer definitions". |
| arc wall (O-T, 2026-12-29) | IfcWall; its `Axis` representation is one IfcTrimmedCurve on an IfcCircle | ifcsharedbldgelements/lexical/ifcwall.htm, ifcgeometryresource/lexical/ifccircle.htm, ifctrimmedcurve.htm, ifcaxis2placement2d.htm | The IfcWall page's curved-wall axis is an IfcTrimmedCurve with an IfcCircle basis. Ours: trimmed by the two end points (`.CARTESIAN.`), SenseAgreement `.T.` counter-clockwise, `.F.` clockwise (the page's Informal Proposition 3: "SenseAgreement = (parameter 1 < parameter 2)"; its ISO note reads the other way, recorded in p2b-spec.md §16). The body stays an IfcExtrudedAreaSolid whose IfcPolyline profile follows the arcs at 3° (the page asks for sides parallel to the axis; ours are faceted). An opening in an arc wall is a straight box turned to the tangent at its middle. |
| floor | IfcSlab (ifcslab.htm) | IfcSlabTypeEnum: FLOOR, ROOF, LANDING, BASESLAB, USERDEFINED, NOTDEFINED. Ours: FLOOR (BASESLAB when its level is the lowest storey and the type says so: no, P1 always FLOOR) | IfcSlabType |
| roof | IfcRoof (ifcroof.htm) with one IfcSlab (ROOF) per roof plane, aggregated | IfcRoofTypeEnum: FLAT_ROOF, SHED_ROOF, GABLE_ROOF, HIP_ROOF, ... FREEFORM. Ours: FLAT_ROOF when no edge defines slope, SHED_ROOF with one, HIP_ROOF when all do, GABLE_ROOF when two opposite do, otherwise FREEFORM | IfcRoofType. IfcRoof page: "a roof assembly that aggregates all parts". |
| ceiling | IfcCovering (ifccovering.htm) | IfcCoveringTypeEnum includes CEILING (ifccoveringtypeenum.htm). Ours: CEILING | IfcCoveringType. Also IfcRelCoversSpaces to the room it lies in: the covering page says coverings can be assigned to a space "using the inverse relationship CoversSpaces". Written only when the ceiling lies inside exactly one room. |
| door | IfcDoor (ifcdoor.htm): `OverallHeight`, `OverallWidth` (IfcPositiveLengthMeasure), `PredefinedType`, `OperationType` | IfcDoorTypeEnum: DOOR, GATE, TRAPDOOR, USERDEFINED, NOTDEFINED. Ours: DOOR | IfcDoorType |
| window | IfcWindow (ifcwindow.htm): `OverallHeight`, `OverallWidth`, `PredefinedType`, `PartitioningType` | IfcWindowTypeEnum: WINDOW, SKYLIGHT, LIGHTDOME, USERDEFINED, NOTDEFINED. Ours: WINDOW | IfcWindowType |
| stair | IfcStair (ifcstair.htm) | IfcStairTypeEnum: STRAIGHT_RUN_STAIR, ... Ours: STRAIGHT_RUN_STAIR (a mid landing does not change it) | IfcStairType. Definition: "It may include a landing as an intermediate floor slab." Body written on the IfcStair itself (no IfcStairFlight decomposition in P1). |
| ramp | IfcRamp (ifcramp.htm) | IfcRampTypeEnum: STRAIGHT_RUN_RAMP, ... Ours: STRAIGHT_RUN_RAMP | IfcRampType |
| railing | IfcRailing (ifcrailing.htm) | IfcRailingTypeEnum: HANDRAIL, GUARDRAIL, BALUSTRADE, USERDEFINED, NOTDEFINED. Ours: GUARDRAIL (type option HANDRAIL) | IfcRailingType |
| column | IfcColumn (ifccolumn.htm) | IfcColumnTypeEnum: COLUMN, PILASTER, USERDEFINED, NOTDEFINED (ifccolumntypeenum.htm). Ours: COLUMN | IfcColumnType |
| component | IfcFurniture (BASE/ifcsharedfacilitieselements/lexical/ifcfurniture.htm): "complete furnishings such as a table, desk, chair, or cabinet" | IfcFurnitureTypeEnum: CHAIR, TABLE, DESK, BED, FILECABINET, SHELF, SOFA, USERDEFINED, NOTDEFINED. Ours: from the library family (table, chair, ...), else NOTDEFINED | IfcFurnitureType (`AssemblyPlace`, `PredefinedType`). A generic box component that is not furniture: not in P1's library. |
| room separation line | not written | IFC has no direct counterpart in this mapping; the room's own boundary is the export. | |
| level (non-story) | not written as storey | see §1 | |

Geometry: walls, floors, ceilings, columns, rooms as IfcExtrudedAreaSolid where `core/ifcstep.js prism(mesh)` says
the body is an upright prism, otherwise IfcTriangulatedFaceSet / faceted brep as 3d does (3d's writer is the
reference; P1 copies its geometry helpers into bim, it does not import from 3d/).

## 3. Openings: voids and fills

| Kernel | IFC4 | Page | Notes |
|---|---|---|---|
| door/window in a wall | IfcOpeningElement + IfcRelVoidsElement + IfcRelFillsElement | ifcproductextension/lexical/ifcopeningelement.htm, ifcrelvoidselement.htm, ifcrelfillselement.htm | IfcRelVoidsElement: `RelatingBuildingElement` (IfcElement), `RelatedOpeningElement` (IfcFeatureElementSubtraction); "implies a Boolean operation of subtraction". IfcRelFillsElement: `RelatingOpeningElement` (IfcOpeningElement), `RelatedBuildingElement` (IfcElement). The wall's body is written **uncut**; the reader subtracts (3d's choice and the reason it writes the Design Transfer View). |
| wall opening | IfcOpeningElement, `PredefinedType` OPENING (IfcOpeningElementTypeEnum: OPENING, RECESS, USERDEFINED, NOTDEFINED) + IfcRelVoidsElement | as above | no fill. |
| shaft | one IfcOpeningElement per element it cuts (slab, covering, roof slab), each with its own IfcRelVoidsElement | as above | IfcRelVoidsElement is "a one-to-one relationship", hence one opening per host. |

## 4. Materials and layers

| Kernel | IFC4 | Page | Notes |
|---|---|---|---|
| layer list of a wall/floor/roof/ceiling type | IfcMaterialLayerSet of IfcMaterialLayer, attached to the type with IfcRelAssociatesMaterial | ifcmaterialresource/lexical/ifcmateriallayerset.htm, ifcmateriallayer.htm, ifcproductextension/lexical/ifcrelassociatesmaterial.htm | IfcMaterialLayerSet: `MaterialLayers` L[1:?], `LayerSetName`, `Description`. IfcMaterialLayer: `Material`, `LayerThickness` (IfcNonNegativeLengthMeasure, so a zero-thickness membrane is allowed), `IsVentilated`, `Name`, `Description`, `Category`, `Priority`. Ours: `Name` = layer function in English (Structure, Substrate, ...), `Category` = function key; `Priority` left `$` (our priorities are UNVERIFIED against the program). Layer order exterior to interior. |
| a wall's placement of its type's layers | IfcMaterialLayerSetUsage attached to the occurrence | ifcmaterialresource/lexical/ifcmateriallayersetusage.htm | `ForLayerSet`, `LayerSetDirection` (IfcLayerSetDirectionEnum: AXIS1, AXIS2, AXIS3), `DirectionSense` (POSITIVE, NEGATIVE), `OffsetFromReferenceLine` (IfcLengthMeasure), `ReferenceExtent`. Walls: AXIS2; floors/roofs/ceilings: AXIS3. The location line gives OffsetFromReferenceLine (wall axis = location line), flip gives DirectionSense. Definition: "material layers shall fit inside the element geometry". |
| single material (door, window, column, component, stair, ramp, railing) | IfcMaterial via IfcRelAssociatesMaterial | ifcmaterialresource/lexical/ifcmaterial.htm | |

## 5. Properties

Property sets are written with **IfcPropertySet** (ifckernel/lexical/ifcpropertyset.htm: `HasProperties`
S[1:?] IfcProperty) of **IfcPropertySingleValue** (ifcpropertyresource/lexical/ifcpropertysinglevalue.htm:
`NominalValue` IfcValue, `Unit`), attached with **IfcRelDefinesByProperties**
(ifckernel/lexical/ifcreldefinesbyproperties.htm: `RelatedObjects`, `RelatingPropertyDefinition`).

Type values go on the type object (IfcTypeObject.HasPropertySets), instance values on the occurrence. The type
relation page states the override rule: when an occurrence has a property of the same name in a set of the same
name, "the occurrence property value overrides the type property value." That is the same idea as type and
instance parameters, and the export follows it: a parameter is written where its scope is.

### Standard sets we write (only these properties)

All property names and value types read from the pset pages (BASE + path). `*` = the page marks the property
as type-driven-override-able (shown with an asterisk on the page).

| Pset (page) | Applies to | Property: IFC type | Kernel source |
|---|---|---|---|
| Pset_WallCommon (ifcsharedbldgelements/pset/pset_wallcommon.htm) | IfcWall | Reference: IfcIdentifier; IsExternal: IfcBoolean; LoadBearing: IfcBoolean; FireRating: IfcLabel | type name; type `Function` = exterior; type `Structural`; type `Fire Rating` (text) |
| Pset_SlabCommon (.../pset_slabcommon.htm) | IfcSlab | Reference; IsExternal; LoadBearing; FireRating; PitchAngle: IfcPlaneAngleMeasure | type name; no; type `Structural`; type `Fire Rating`; roof planes: slope |
| Pset_RoofCommon (.../pset_roofcommon.htm) | IfcRoof | Reference; IsExternal; FireRating | type name; yes; type `Fire Rating` |
| Pset_CoveringCommon (.../pset_coveringcommon.htm) | IfcCovering | Reference; IsExternal; FireRating | type name; no; type `Fire Rating` |
| Pset_DoorCommon (.../pset_doorcommon.htm) | IfcDoor | Reference; IsExternal; FireRating; HandicapAccessible: IfcBoolean | type name; host wall exterior; type `Fire Rating`; type yes/no |
| Pset_WindowCommon (.../pset_windowcommon.htm) | IfcWindow | Reference; IsExternal; FireRating | type name; host wall exterior; type `Fire Rating` |
| Pset_StairCommon (.../pset_staircommon.htm) | IfcStair | Reference; NumberOfRiser: IfcCountMeasure; NumberOfTreads: IfcCountMeasure; RiserHeight: IfcPositiveLengthMeasure; TreadLength: IfcPositiveLengthMeasure | type name; risers; risers − 1 (one landing: still risers − 1 treads, landing is not a tread); actual riser height; tread depth |
| Pset_RampCommon (.../pset_rampcommon.htm) | IfcRamp | Reference (RequiredSlope not written: it is a required slope, not the actual one) | type name |
| Pset_RailingCommon (.../pset_railingcommon.htm) | IfcRailing | Reference; Height: IfcPositiveLengthMeasure; Diameter: IfcPositiveLengthMeasure | type name; Railing Height; Rail Diameter |
| Pset_SpaceCommon (ifcproductextension/pset/pset_spacecommon.htm) | IfcSpace | Reference: IfcIdentifier; IsExternal: IfcBoolean (NetPlannedArea not written: a planned area; the measured area goes to Qto_SpaceBaseQuantities.NetFloorArea) | room number; no |
| Pset_BuildingStoreyCommon (ifcproductextension/pset/pset_buildingstoreycommon.htm) | IfcBuildingStorey | Reference: IfcIdentifier; AboveGround: IfcLogical | level name; elevation ≥ 0 |

Other properties on these pages (Status, AcousticRating, ThermalTransmittance, Combustible, ...) are **not**
written in P1.

Quantities: Qto_SpaceBaseQuantities (BASE/ifcproductextension/qset/qto_spacebasequantities.htm) lists, among
others, Height (Q_LENGTH), NetFloorArea (Q_AREA), NetVolume (Q_VOLUME), NetPerimeter (Q_LENGTH). P1 writes these
four for each room, as 3d does for the first three. Other element quantity sets are not written in P1.

### Our own parameters

Parameters that have no standard property go into one set per element, named **`compu_Parameters`** (our own
prefix; IFC reserves the `Pset_` prefix for its own sets. This reservation is UNVERIFIED on a page opened in this
run, so we simply avoid the prefix). Values by kind: length → IfcLengthMeasure, area → IfcAreaMeasure, volume →
IfcVolumeMeasure, angle → IfcPlaneAngleMeasure, number → IfcReal, integer → IfcInteger, yesno → IfcBoolean,
text → IfcText, material → IfcLabel (material name). (Each of these defined types has its page under
BASE/ifcmeasureresource/lexical/, e.g. ifcvolumemeasure.htm, ifcreal.htm, ifcinteger.htm, ifctext.htm, ifclabel.htm,
ifcidentifier.htm; all opened. IfcBoolean, IfcLogical and the length/area/angle measures appear in the pset
tables above.) Formula parameters are written as their value;
the formula text goes in the property's `Description`.

## 6. How BimApp reads it (for the mirror task)

BimApp 2026 links IFC4 files and exports IFC4 (bim/docs/ifc-check.md has the Vendor pages and the manual check
list). The mirror task asks the student to export IFC4 from BimApp; the learn site compares storeys, element
counts, type names and Pset_WallCommon values. Which BimApp parameters fill Pset_WallCommon on export is UNVERIFIED
and is not used by the checker until a human run (ifc-check.md form) records it.

## 7. Attribute orders the writer uses (kernel engineer, 2026-12-28)

`app/ifc.js` writes positional STEP records, so the order of each entity's explicit attributes matters. Each
order below was read on the page under BASE named in the row (opened 2026-12-28); the quote is the page's own
short definition or attribute wording. Inverse attributes are not written.

| Entity | Explicit attributes, in order | Page | Quote |
|---|---|---|---|
| IfcProject | GlobalId, OwnerHistory, Name, Description, ObjectType, LongName, Phase, RepresentationContexts, UnitsInContext | ifckernel/lexical/ifcproject.htm | (attribute table) |
| IfcSite | ... Representation, LongName, CompositionType, RefLatitude, RefLongitude, RefElevation, LandTitleNumber, SiteAddress (14) | ifcproductextension/lexical/ifcsite.htm | (attribute table) |
| IfcBuilding | ... Representation, LongName, CompositionType, ElevationOfRefHeight, ElevationOfTerrain, BuildingAddress (12) | ifcproductextension/lexical/ifcbuilding.htm | (attribute table) |
| IfcBuildingStorey | ... Representation, LongName, CompositionType, Elevation (10) | ifcproductextension/lexical/ifcbuildingstorey.htm | (attribute table) |
| IfcSpace | ... Representation, LongName, CompositionType, PredefinedType, ElevationWithFlooring (11) | ifcproductextension/lexical/ifcspace.htm | (attribute table) |
| IfcWall, IfcSlab, IfcRoof, IfcColumn, IfcStair, IfcRamp, IfcRailing, IfcCovering, IfcFurniture, IfcOpeningElement | GlobalId, OwnerHistory, Name, Description, ObjectType, ObjectPlacement, Representation, Tag, PredefinedType (9) | sharedbldgelements / sharedfacilitieselements / productextension lexical pages of each | (attribute tables) |
| IfcDoor | ... Tag, OverallHeight, OverallWidth, PredefinedType, OperationType, UserDefinedOperationType (13) | ifcsharedbldgelements/lexical/ifcdoor.htm | (attribute table) |
| IfcWindow | ... Tag, OverallHeight, OverallWidth, PredefinedType, PartitioningType, UserDefinedPartitioningType (13) | ifcsharedbldgelements/lexical/ifcwindow.htm | (attribute table) |
| IfcWallType, IfcSlabType, IfcRoofType, IfcColumnType, IfcStairType, IfcRampType, IfcRailingType, IfcCoveringType | GlobalId, OwnerHistory, Name, Description, ApplicableOccurrence, HasPropertySets, RepresentationMaps, Tag, ElementType, PredefinedType (10) | the type's lexical page (e.g. ifcsharedbldgelements/lexical/ifcwalltype.htm) | IfcDoorType's page: "defines commonly shared information for occurrences of doors" |
| IfcDoorType | ... ElementType, PredefinedType, OperationType, ParameterTakesPrecedence, UserDefinedOperationType (13) | ifcsharedbldgelements/lexical/ifcdoortype.htm | OperationType is not optional |
| IfcWindowType | ... ElementType, PredefinedType, PartitioningType, ParameterTakesPrecedence, UserDefinedPartitioningType (13) | ifcsharedbldgelements/lexical/ifcwindowtype.htm | PartitioningType is not optional |
| IfcFurnitureType | ... ElementType, AssemblyPlace, PredefinedType (11) | ifcsharedfacilitieselements/lexical/ifcfurnituretype.htm | AssemblyPlace required; IfcAssemblyPlaceEnum: SITE, FACTORY, NOTDEFINED (ifcproductextension/lexical/ifcassemblyplaceenum.htm) |
| IfcGrid | ... Representation, UAxes, VAxes, WAxes, PredefinedType (11) | ifcproductextension/lexical/ifcgrid.htm | UAxes and VAxes are both required |
| IfcGridAxis | AxisTag, AxisCurve, SameSense | ifcgeometricconstraintresource/lexical/ifcgridaxis.htm | (attribute table) |
| IfcRelCoversSpaces | GlobalId, OwnerHistory, Name, Description, RelatingSpace, RelatedCoverings | ifcsharedbldgelements/lexical/ifcrelcoversspaces.htm | (the ifcproductextension address is a 404) |
| IfcRelAssociatesMaterial | GlobalId, OwnerHistory, Name, Description, RelatedObjects, RelatingMaterial | ifcproductextension/lexical/ifcrelassociatesmaterial.htm | (attribute table) |
| IfcMaterialLayer | Material, LayerThickness, IsVentilated, Name, Description, Category, Priority | ifcmaterialresource/lexical/ifcmateriallayer.htm | LayerThickness: IfcNonNegativeLengthMeasure |
| IfcMaterialLayerSetUsage | ForLayerSet, LayerSetDirection, DirectionSense, OffsetFromReferenceLine, ReferenceExtent | ifcmaterialresource/lexical/ifcmateriallayersetusage.htm | "Offset of the material layer set base line (MlsBase) from reference geometry" |
| IfcPropertySingleValue | Name, Description, NominalValue, Unit | ifcpropertyresource/lexical/ifcpropertysinglevalue.htm | (attribute table) |
| IfcElementQuantity | GlobalId, OwnerHistory, Name, Description, MethodOfMeasurement, Quantities | ifcproductextension/lexical/ifcelementquantity.htm | (attribute table) |
| IfcQuantityLength (Area, Volume alike) | Name, Description, Unit, LengthValue, Formula | ifcquantityresource/lexical/ifcquantitylength.htm | Formula "added in IFC4" |

Enumerations read on their pages: IfcDoorTypeOperationEnum (SINGLE_SWING_LEFT ... USERDEFINED, NOTDEFINED;
ifcsharedbldgelements/lexical/ifcdoortypeoperationenum.htm), IfcWindowTypePartitioningEnum (SINGLE_PANEL ...
NOTDEFINED; .../ifcwindowtypepartitioningenum.htm), IfcRoofTypeEnum (FLAT_ROOF, SHED_ROOF, GABLE_ROOF, HIP_ROOF, ...,
FREEFORM, USERDEFINED, NOTDEFINED; .../ifcrooftypeenum.htm).

Choices made where the pages leave them open (ours, not claims about any program):

- Door `OperationType`: `.NOTDEFINED.` on the door type (required) and `$` on the door. Which hand IFC calls left
  is defined against the opening direction; how our Flip Hand maps to it was not checked on a page, so it is not
  written (UNVERIFIED, not built on).
- Window `PartitioningType`: `.SINGLE_PANEL.` (P1's windows have one pane).
- Roof type `PredefinedType`: `.NOTDEFINED.`; the roof occurrence carries the form (FLAT_ROOF, SHED_ROOF, GABLE_ROOF,
  HIP_ROOF, FREEFORM), because occurrences of one roof type may have different forms.
- IfcGrid is written only when there are grid lines both ways (UAxes and VAxes are required).
- Roof planes are written uncut, each shaft that falls inside one is an IfcOpeningElement voiding it; a shaft
  across a plane's edge is not written (the kernel says SHAFT_EDGE).
- Property names in `compu_Parameters` are the built-in parameters' English labels whatever the export's language
  (so files exported in TR and EN carry the same names; user parameters: their names). Choice values are written as
  their stable keys (`wallCenter`), not as words of a language.

## 8. Views, annotation and schedules (P2a)

Read on 2026-12-28 under BASE (same schema, IFC4 ADD2 TC1). Decision first: **P2a writes no views, annotations or
schedules into the IFC export.** The IFC file stays the model; what a view shows, the notes, tags, dimensions and
schedules are documentation, which the tool exports as PDF (views) and delimited text (schedules), like the mirror
tasks (behaviour-map.md §24). Reasons, from the pages:

| Topic | IFC4 | Page | What it says, and what we do |
|---|---|---|---|
| Annotation | IfcAnnotation | ifcproductextension/lexical/ifcannotation.htm | "a graphical representation within the geometric (and spatial) context of a project"; it covers "additional points, curves, text, dimensioning, hatching and other forms of graphical notes", and only details that "cannot be directly related to a single product" are wrapped in it (a tag number or hatching of one product goes in that product's shape). IFC4 IfcAnnotation has no explicit attributes of its own (GlobalId ... Representation, 7, inherited; `ContainedInStructure` is inverse). Its Annotation2D representation may hold IfcGeometricCurveSet, IfcAnnotationFillArea and IfcTextLiteral. **Not written in P2a**: our annotations belong to a view (p2a-spec §2.3) and IFC4 has no view to put them in (next row); whether the other program writes or reads IfcAnnotation from a view is UNVERIFIED. |
| A view | no entity | ifcrepresentationresource/lexical/ifcgeometricrepresentationsubcontext.htm, ifcgeometricprojectionenum.htm | IFC4 has representation sub contexts with a `TargetView` (IfcGeometricProjectionEnum: GRAPH_VIEW, SKETCH_VIEW, MODEL_VIEW, PLAN_VIEW, REFLECTED_PLAN_VIEW, SECTION_VIEW, ELEVATION_VIEW, USERDEFINED, NOTDEFINED) and a `TargetScale` ("The target plot scale of the representation"). These say which representation of a product suits a kind of drawing; they are not a saved view with a crop, a range or overrides. The pages opened name no entity for a project view, a view template, a callout or a schedule (the alphabetical index page could not be read by our fetcher, so "IFC4 has no such entity" is **not claimed**; we only say none was found on the pages opened). |
| Text | IfcTextLiteral | ifcpresentationdefinitionresource/lexical/ifctextliteral.htm | "a geometric representation item which describes a text string using a string literal"; attributes Literal, Placement, Path. Noted for a later step (an optional "annotations in IFC" export); not written in P2a. |
| Grids | IfcGrid (§1) | | Grids stay as in P1. Their view-specific look (bubbles shown per view) is not exported. |
| Model text | (none chosen) | | Model text is a model element in the tool (behaviour-map §18) but has no IfcBuildingElement counterpart on the pages read; **not written** in P2a (a choice, not a claim). |
| Modify tools | existing entities | §2, §3 | Split, mirror, array, offset, trim, align, scale and paste aligned make ordinary walls, columns, lines and so on; their export is unchanged (mirrored walls are written with the layer direction their flipped location line gives, §4). A pinned flag is not written (no property chosen; the checker cannot see a pin, so lesson 08's pin step is self-checked). |

What the checker reads for P2a: IFC4 for the modify-tool mirror tasks (counts, positions, lengths and gaps of walls and
columns, storeys of pasted elements), and delimited text from schedule exports (headings, rows, order, counts and
values), behaviour-map §24 and p2a-spec §9.

## 9. Sheets, title blocks, project information and revisions (P2b)

Read on 2026-12-28 under BASE (IFC4 ADD2 TC1). Decision first: **P2b writes no sheets, viewports, title blocks,
revisions or revision clouds into the IFC export, and the IfcProject line is unchanged.** Sheets are documentation, which
the tool exports as PDF (and the sheet list as delimited text), as in §8. What the pages offer, for a later step:

| Topic | IFC4 | Page | What it says, and what we do |
|---|---|---|---|
| A document's metadata | IfcDocumentInformation | ifcexternalreferenceresource/lexical/ifcdocumentinformation.htm | "captures "metadata" of an external document"; "The actual content of the document is not defined in this specification". Attributes include Identification, Name, Description, Location (a URI), Revision ("Document revision designation."), CreationTime, LastRevisionTime, ElectronicFormat (a MIME type), Status. A sheet set exported as a PDF could be described by one, pointing at the file. **Not written in P2b** (no reader of ours or of the other program was checked against it). |
| Its status | IfcDocumentStatusEnum | ifcexternalreferenceresource/lexical/ifcdocumentstatusenum.htm | DRAFT, FINALDRAFT, FINAL, REVISION ("Document has undergone revision."), NOTDEFINED. Noted only. |
| A reference to it | IfcDocumentReference, IfcRelAssociatesDocument | ifcexternalreferenceresource/lexical/ifcdocumentreference.htm, ifckernel/lexical/ifcrelassociatesdocument.htm | "a reference to the location of a document"; the relationship "handles the assignment of a document information ... to objects occurrences". Noted only. |
| Project information | IfcProject (IfcContext attributes) | ifckernel/lexical/ifccontext.htm | IfcContext has ObjectType, LongName ("Long name for the context as used for reference purposes."), Phase ("Current project phase, or life-cycle phase of this project."), RepresentationContexts, UnitsInContext. The writer keeps `IFCPROJECT(guid,$,name,$,$,name,$,(contexts),units)` (§7): our Project information's project name is the project's name (one value, p2b-spec §2.4); client, number, address, status and the other fields are **not written** (no property set for them was read on a page; a choice, not a claim). |
| Sheets, viewports, title blocks, revision clouds | none found | | The pages opened name no entity for a drawing sheet, a viewport, a title block or a revision cloud; as in §8 we do not claim that IFC4 has none. |
| What the other program writes | | | Whether it writes sheets, revisions or project information into IFC is **UNVERIFIED** (no page opened); the P2b mirror task does not export IFC. |
