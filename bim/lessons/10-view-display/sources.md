# Sources of lesson 10 (Kaynaklar)

Every statement in this lesson about BimApp (Vendor), about the CERTU objectives, or about IFC4 comes from one of the
pages below. Each page was **opened on 2026-12-28** for this lesson by its author (P2a course author A); most are also
rows of behaviour-map.md §11, §12 and §17. Quotes are short (under 15 words) and are the page's words; the rest of the
lesson is our own wording. Help pages change between releases: open the URL again before revising the lesson.

Bu dersteki BimApp (Vendor), CERTU hedefleri ve IFC4 hakkındaki her bilgi aşağıdaki sayfalardan birinden gelir.
Sayfaların hepsi bu ders için **28 Aralık 2026'da açıldı**. Alıntılar kısadır ve sayfanın kendi sözleridir; dersin
geri kalanı bizim sözlerimizdir.

Row numbers: lessons 08–10 (P2a, author A) use A101–A149 (see ../08-modify-tools/sources.md); a page used by two of
them keeps one number (A114, A131, A132 are also lesson 09's).

## A. BimApp 2026 help (help.vendor.com)

| # | Page (title as shown) | URL | Quote | Used for |
|---|---|---|---|---|
| A114 | About the View Range | https://example.invalid/removed-link | "The horizontal planes that define the view range are Top, Cut Plane, and Bottom." / "By default, the view depth coincides with the bottom clip plane." / "Walls shorter than 6 feet (or 2 meters) are not cut" / "an adjusted range that is 4 feet (about 1.22 meters) below" | the four planes; cut, projection and <Beyond> line weights; the 2 m wall rule; the adjusted range for floors, stairs, ramps; ceiling plans look up |
| A131 | Export a PDF File | https://example.invalid/removed-link | option "Combine selected views and sheets into a single PDF file" (read on the page) | the mirror task's PDF |
| A132 | View Properties | https://example.invalid/removed-link | View Scale: "Changes the scale of the view as it appears on the drawing sheet." / Detail Level: "coarse, medium, or fine." | View Scale, Detail Level, Display Model (Normal, Halftone, Do Not Display), Visual Style, Underlay, View Range, View Template |
| A133 | Assign a View Scale | https://example.invalid/removed-link | "Custom view scales cannot be applied to other views in the project." | scale from the Properties palette or the View Control Bar |
| A134 | Specify the Detail Level for a View | https://example.invalid/removed-link | "for Detail Level, select Coarse, Medium, or Fine." | detail level from the Properties palette or the View Control Bar |
| A135 | Visual Styles | https://example.invalid/removed-link | Wireframe: "with all edges and lines drawn, but with no surfaces drawn." | Wireframe, Hidden Line, Shaded, Consistent Colors, Textures, Realistic |
| A136 | Override Graphic Display of Element Categories | https://example.invalid/removed-link | "you can override the visibility or graphic display for a selected category" | Visibility/Graphics (VG); Model, Annotation, Imported tabs; halftone; a detail level for model categories |
| A137 | Override Visibility and Graphic Display of Individual Elements | https://example.invalid/removed-link | "Individual element overrides are not stored in view templates." | Override Graphics in View › By Element: Visible, Halftone, Projection Lines, Surface Transparency |
| A138 | Hide Elements | https://example.invalid/removed-link | "all elements of that category are hidden in the view." | Hide in View: Elements, Category, By Filter |
| A139 | Temporarily Hide or Isolate Elements or Element Categories | https://example.invalid/removed-link | "Temporary Hide/Isolate also does not affect printing." / "unless you make the changes permanent." | Isolate/Hide Category, Isolate/Hide Element; Reset; Apply Hide/Isolate to View; reverts when the project closes; the icon's border |
| A140 | Reveal and Unhide Hidden Elements | https://example.invalid/removed-link | "All hidden elements display in color, and visible elements display in half-tone." | Reveal Hidden Elements; Unhide Element / Category; only elements hidden by visibility/graphics and filters |
| A141 | Select a Temporary View Template | https://example.invalid/removed-link | "Select to enter a temporary view mode." | Temporary View Properties; Enable Temporary View Properties; Temporarily Apply Template Properties; Restore View Properties |
| A142 | About View Templates | https://example.invalid/removed-link | "A view template is a collection of view properties" | apply (later changes do not reach the view) and assign (a link) |
| A143 | Assign a View Template | https://example.invalid/removed-link | "Later changes to the view template are automatically applied to any linked views." | the View Template value button; controlled properties "display in gray"; <None> |
| A144 | Create a View Template | https://example.invalid/removed-link | "The Include option allows you to select the properties that will be included" | Create Template from Current View; properties not included are not overridden |
| A145 | Create an Underlay | https://example.invalid/removed-link | "The underlay displays in halftone in the plan view." | Range: Base Level; Range: Top Level one level above by default; Underlay Orientation Look Up / Look Down |
| A160 | Compound Structure (opened 2026-12-29) | https://example.invalid/removed-link | "the layers of the compound element are represented." (Medium or Fine) / "At Coarse detail level, only the boundaries of the compound element display." | medium and fine show layers alike (reference) |
| A161 | Options to Control Element Selection (opened 2026-12-29) | https://example.invalid/removed-link | "able to select elements contained in an underlay." | Select Underlay Elements (reference) |
| A162 | Create a View Template (same page as A144, read again on 2026-12-29) | https://example.invalid/removed-link | "Clear the Include option to remove properties from the template." / "These view properties will not be overridden when you apply the view template." | the Include column (reference, mirror step on View Range) |
| A163 | About Printing Views and Sheets (opened 2026-12-29) | https://example.invalid/removed-link | "The print job includes elements that have been hidden from a view" | temporary hide does not reach the print (a second page agreeing with A139; mirror step 4) |

## B. Exam objectives

| # | Source | Used for |
|---|---|---|
| B1 | https://example.invalid/removed-link (re-read by the P2a spec's author on 2026-12-28; ids and paraphrases in bim/docs/objectives.json) | objective ids 2.3.a–2.3.c |

## C. IFC4

None: view settings are not in the IFC export (bim/docs/ifc-map.md §8).

## D. UNVERIFIED (not taught as fact)

- BimApp table from view scale to the detail level of a new view; the default offsets of a new plan's view range.
- (Settled on 2026-12-29: Medium and Fine both show a compound element's layers, A160; the Include option and what it
  keeps, A162; underlay elements selectable by an option, A161.) The look of the template dialog's View Range row
  itself is not on a page: the mirror task names only *Include*.
