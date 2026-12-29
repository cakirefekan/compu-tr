# Sources of lesson 09 (Kaynaklar)

Every statement in this lesson about BimApp (Vendor), about the CERTU objectives, or about IFC4 comes from one of the
pages below. Each page was **opened on 2026-12-28** for this lesson by its author (P2a course author A); most are also
rows of behaviour-map.md §12–§16 and §24. Quotes are short (under 15 words) and are the page's words; the rest of the
lesson is our own wording. Help pages change between releases: open the URL again before revising the lesson.

Bu dersteki BimApp (Vendor), CERTU hedefleri ve IFC4 hakkındaki her bilgi aşağıdaki sayfalardan birinden gelir.
Sayfaların hepsi bu ders için **28 Aralık 2026'da açıldı**. Alıntılar kısadır ve sayfanın kendi sözleridir; dersin
geri kalanı bizim sözlerimizdir.

Row numbers: lessons 08–10 (P2a, author A) use A101–A149 (see ../08-modify-tools/sources.md); a page used by two of
them keeps one number.

## A. BimApp 2026 help (help.vendor.com)

| # | Page (title as shown) | URL | Quote | Used for |
|---|---|---|---|---|
| A113 | Create a Plan View | https://example.invalid/removed-link | option "Do not duplicate existing views" (read on the page) | Floor Plan, Reflected Ceiling Plan, Structural Plan; the New Plan dialog's steps |
| A114 | About the View Range | https://example.invalid/removed-link | "A reflected ceiling plan's view direction is up from the cut plane." | ceiling plans look up |
| A115 | Create a Section View | https://example.invalid/removed-link | "Open a plan, section, elevation, or detail view." / "The depth of the section view changes accordingly." | where a section is drawn; two clicks; the line and crop selected; depth by the crop's controls; open from Sections |
| A116 | About Section Views | https://example.invalid/removed-link | "Detail sections appear in the Detail Views branch." | building, wall and detail sections in the Project Browser |
| A117 | About Elevation Views | https://example.invalid/removed-link | "4 elevation views are included: north, south, east, and west." / "The elevation view arrowhead is visible in a plan view" | the default four; the arrowhead shows while the crop meets the plan's range; interior elevations |
| A118 | Create an Elevation View | https://example.invalid/removed-link | "Place the cursor near a wall, and click to place the elevation symbol." / "you can press Tab to change the position of the arrowhead." | placing an elevation |
| A119 | About Callout Views | https://example.invalid/removed-link | "You can add a callout to a plan, section, detail, or elevation view." / "If the parent view is deleted, the callout is also deleted." | parent views; detail and view callouts |
| A120 | About Callout Types | https://example.invalid/removed-link | a detail callout: BimApp "creates a detail view" (read on the page) | a detail callout makes a detail view (Detail Views); a view callout a view of the parent's type |
| A121 | About Referencing a Callout View | https://example.invalid/removed-link | "reference any detail or drafting view listed in the Project Browser" | Reference Other View, on the Reference panel |
| A122 | Create a Detail View | https://example.invalid/removed-link | "Detail View: Detail" | the Callout tool's type for a detail callout |
| A123 | Drafting Views | https://example.invalid/removed-link | "unassociated, view-specific details that are not part of the modeled design." | what a drafting view is |
| A124 | Create a Drafting View | https://example.invalid/removed-link | "enter a value for Name, and select a value for Scale." | the New Drafting View dialog; listed under Drafting Views; drawn with the Annotate tab's detailing tools |
| A125 | Create a Perspective 3D View | https://example.invalid/removed-link | "Click in the drawing area to place the camera." | Camera; the target; names 3D View1, 3D View2; Rename from the Project Browser |
| A126 | Create an Orthographic 3D View | https://example.invalid/removed-link | "On the Options Bar, clear the Perspective option." | an orthographic camera |
| A127 | Change the Extents of a 3D View | https://example.invalid/removed-link | "use a section box to clip the viewable portion of a 3D view." | Section Box under Extents; its drag controls |
| A128 | About the Crop Region | https://example.invalid/removed-link | "fully crops annotation elements when it touches any portion of the annotation element." / "Perspective 3D views do not support the annotation crop region." | model crop, annotation crop; the annotation crop shows by default in dependent and callout views, not in primary views |
| A129 | Duplicate Views | https://example.invalid/removed-link | "An exact duplicate of the view is created, without the annotation and detailing items." | Duplicate, Duplicate with Detailing, Duplicate as Dependent; right-click in the Project Browser |
| A130 | Dependent Views | https://example.invalid/removed-link | "remain synchronous with the primary view and all other dependent views." | dependents follow the primary |
| A131 | Export a PDF File | https://example.invalid/removed-link | option "Combine selected views and sheets into a single PDF file" (read on the page) | File › Export › PDF; Current Window, Visible portion of current window, Selected views/sheets |
| A132 | View Properties | https://example.invalid/removed-link | Crop View: "enable a crop boundary around the model." / Crop Region Visible: "Shows or hides the crop region." | Crop View, Crop Region Visible, Annotation Crop |
| A150 | About Dependent Views (opened 2026-12-29) | https://example.invalid/removed-link | "The following properties can vary between the primary view and dependent views:" / "crop the view into smaller segments so you can place them on sheets." | what is shared and what can vary; dependents on sheets (reference, explanation) |
| A151 | Create Dependent Views (opened 2026-12-29) | https://example.invalid/removed-link | "You cannot create a dependent view from another dependent view." | no dependent of a dependent, in BimApp as here |
| A152 | Change the Extents of a 3D View (opened 2026-12-29) | https://example.invalid/removed-link | "Select the section box and use the drag controls to modify the extents" / "right-click the 3D view name, and click Show Section Box." | BimApp section box drag controls; ours are typed corners or, since O-T, a control on each face (reference) |
| A153 | Modify the Camera Position in a 3D View (opened 2026-12-29) | https://example.invalid/removed-link | "Drag the handles to vary the field of view (FOV)." | a camera's field of view (reference) |
| A154 | Create a Perspective 3D View (opened 2026-12-29) | https://example.invalid/removed-link | "assigns a name to the view: 3D View1, 3D View2, and so on." | BimApp camera view names (reference; ours are our own) |

## B. Exam objectives

| # | Source | Used for |
|---|---|---|
| B1 | https://example.invalid/removed-link (re-read by the P2a spec's author on 2026-12-28; ids and paraphrases in bim/docs/objectives.json) | objective ids 2.2.a–2.2.h |

## C. IFC4

None: views are not in the IFC export (bim/docs/ifc-map.md §8, whose pages were read on standards.buildingsmart.org on
2026-12-28).

## D. UNVERIFIED (not taught as fact)

- Whether BimApp exported PDF keeps text as text (A131 does not say): the mirror task is self-checked.
- How BimApp names new sections and callouts, and copies of views; the look of a section head. (Camera names: A154.)
- (Settled on 2026-12-29: which properties of a dependent view can vary, A150; no dependent of a dependent, A151;
  dependents on sheets, A150. The default names of dependent copies stay unverified.)
- The default eye height of a BimApp camera.
- Whether a 3D view with a section box exports to PDF as seen on screen: the self-check asks only that the page is
  cut open.
