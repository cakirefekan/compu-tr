# Sources of lesson 08 (Kaynaklar)

Every statement in this lesson about BimApp (Vendor), about the CERTU objectives, or about IFC4 comes from one of the
pages below. Each page was **opened on 2026-12-28** for this lesson by its author (P2a course author A), not copied
from behaviour-map.md, though the map lists most of them too (§23). Quotes are short (under 15 words) and are the
page's words; the rest of the lesson is our own wording. Help pages change between releases: open the URL again
before revising the lesson.

Bu dersteki BimApp (Vendor), CERTU hedefleri ve IFC4 hakkındaki her bilgi aşağıdaki sayfalardan birinden gelir.
Sayfaların hepsi bu ders için **28 Aralık 2026'da açıldı**. Alıntılar kısadır ve sayfanın kendi sözleridir; dersin
geri kalanı bizim sözlerimizdir.

Row numbers: lessons 08–10 (P2a, author A) use A101–A149 and C101–C109, so that they do not meet the numbers of P1's
lessons (A1–A80, C1–C49) or of the other P2a author's lessons. A row with a P1 number (A33) is the same page as in
lesson 05, opened again.

## A. BimApp 2026 help (help.vendor.com)

| # | Page (title as shown) | URL | Quote | Used for |
|---|---|---|---|---|
| A33 | Export a Model to IFC | https://example.invalid/removed-link | "These setups cannot be modified or deleted." | File › Export › IFC, IFC4 setup |
| A101 | Trim and Extend Elements | https://example.invalid/removed-link | "make sure you click the part of the element to be retained." / "trim or extend 2 selected elements to a corner" | the three modes; the clicked part kept; a selection box keeps the parts on the side where you began it (read on the page) |
| A102 | Align Elements | https://example.invalid/removed-link | "Select the reference element (the element to align other elements to)." / "Select Lock to apply a constraint between the elements as they are aligned." / "This action extends the lengths of the aligned walls or beams." | reference first; Lock; ends extend, centres move ("This action moves the aligned walls or beams."); Multiple Alignment; Prefer (wall faces, centerlines, core) |
| A103 | Move or Copy Elements with the Offset Tool | https://example.invalid/removed-link | "Enter a positive number in the Offset box." / "single elements or to chains of elements belonging to the same family" | Graphical, Numerical, Copy, the side by the cursor |
| A104 | Mirror Elements | https://example.invalid/removed-link | "pick only a line or a reference plane that the cursor can snap to." | Mirror - Pick Axis, Mirror - Draw Axis; clear Copy to move |
| A105 | Split Elements | https://example.invalid/removed-link | "Cuts an element (such as a wall or pipe) at a selected point" / "On the Options Bar, select Delete Inner Segment." | Split Element; split walls are "individual walls"; Delete Inner Segment (the facts review found the first quote is this page's, not About Splitting Elements') |
| A106 | Split Elements with a Defined Gap | https://example.invalid/removed-link | "The element splits into 2 independent elements." / Joint Gap "limited to values between 1/16" and 1'" | Split with Gap, Joint Gap on the Options Bar |
| A107 | Create a Linear Array | https://example.invalid/removed-link | "Specifies the total number of copies (of the selected elements) in the array." / "Specifies the entire span of the array." | Number, Move To 2nd / Last, Group And Associate ("does not group them" when cleared), Constrain |
| A108 | Create a Radial Array | https://example.invalid/removed-link | "defines the location of the last member of the array." | the centre of rotation dragged; Angle; Move To 2nd / Last |
| A109 | About Resizing and Scaling Elements | https://example.invalid/removed-link | "lines, walls, images, links, DWG and DXF imports, reference planes" / "All walls in the selection must have the same base level." | what Scale takes; same base level; pinned elements cannot be resized; the origin |
| A110 | Scale Numerically | https://example.invalid/removed-link | "the element increases to be twice its original size." | factor, then a click for the origin |
| A111 | Use Pins to Lock Elements in Place | https://example.invalid/removed-link | "When you pin a modeling element, it cannot be moved." / "BimApp warns you that the element is pinned." / "if the level where it is placed moves up or down" | Pin, the pushpin control to unpin, delete warns, still moves with its level or nearby elements |
| A112 | Paste Aligned Elements | https://example.invalid/removed-link | "you can paste them into one or more levels." / "You must be in an elevation view to use this tool" | the five Paste options; Copy to Clipboard |
| A146 | Trim and Extend Elements (same page as A101, read again on 2026-12-29) | https://example.invalid/removed-link | "Draw a selection box around the elements to trim or extend." / "the elements do not have to be contained in the box to be selected." / "where you click to begin the selection, are retained." | Trim/Extend Multiple by a selection box, its direction rule and the side kept; built in the tool since O-T (reference) |
| A147 | Remember Modify Tools Settings (What's New; opened 2026-12-29) | https://example.invalid/removed-link | "Settings used for tools from the Modify tab of the ribbon are remembered" (Mirror, Align, Offset, Scale, Rotate, Copy, Array, Split) | look at Copy before mirroring (mirror step 5) |

## B. Exam objectives

| # | Source | Used for |
|---|---|---|
| B1 | https://example.invalid/removed-link (re-read by the P2a spec's author on 2026-12-28; ids and our paraphrases in bim/docs/objectives.json) | objective ids 1.8.b–1.8.h in front matter and questions.json. This lesson uses only the ids and objectives.json's paraphrases. |

## C. IFC4 ADD2 TC1 (standards.buildingsmart.org)

BASE = https://standards.buildingsmart.org/IFC/RELEASE/IFC4/ADD2_TC1/HTML/schema. The checker
(bim/public/app/check/checks-p2a-a.js) also reads columns, placements and bodies through checks-b.js, whose pages are
lesson 05's rows C27 and C35–C43 (../05-columns-edit/sources.md).

| # | Page | What was read |
|---|---|---|
| C101 | BASE/ifcsharedbldgelements/lexical/ifcwall.htm | "two-dimensional open curve within a particular shape representation"; Axis: Curve2D, IfcBoundedCurve, an IfcPolyline "having two Points"; "parallel to the x-axis of the object coordinate system"; Body SweptSolid "extruded vertically" |

## D. UNVERIFIED (not taught as fact, not an error in the checker)

- Whether BimApp array Number counts the original element (A107 says "total number of copies"): the mirror task
  asks the student to count; this tool's count includes the original (our rule).
- A metric range for Joint Gap: the page gives 1/16" to 1'; the tool's 0.16–30.48 cm is that range converted.
- Whether Copy is selected by default in BimApp Mirror on a fresh install (A104 says only to clear it to move; A147
  says the last setting is remembered, so the mirror task asks the student to look).
- Whether BimApp writes an *Axis* representation for walls, and how it writes their bodies and columns' turns, in an
  IFC4 Design Transfer View export: the checker reads both and keeps the turn a warning.
- Whether the Tab key cycles references in BimApp Align (not on A102); the tool's Tab is its own rule.
- Delete Inner Segment is on the 2026 page A105, but the tool has no such option: not taught.
