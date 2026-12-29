# P2b spec: sheets, title blocks, viewports, revisions, printing

Status: spec for two engineers (A and B, §13), written 2026-12-28 on top of P2a (base branch
`claude/keen-snyder-efeba9`, commit 3f97924). Read with `p2a-spec.md` (views, the drawing pipeline, §15–§17 as built),
`behaviour-map.md` §25–§33 (what each concept mirrors in the other program, with pages and quotes), `ifc-map.md` §9 and
`objectives.json`. Note: `bim/README.md` still names `plan.js` in its P1 part; plan.js was replaced by `views/pane.js`
and `views/render.js` in P2a (fix that line with P2b's README section).

Ground rules carried from P1 and P2a, binding:

- Plain JS ES modules, no build step; the kernel (everything outside `ui/`, `views/pane.js`, `view3d.js`) runs in node
  without a DOM. TR (default) and EN from the first commit; every string in `strings.js`.
- The tool's UI, file names, titles and identifiers never name the other program or its maker
  (`tests/brand.test.mjs`). No copied ribbon, icons, colours, dialogs, title block graphics or layout: words, not icons;
  P1's calm palette; our own title block design (§4.2) and view title (§4.3).
- Nothing from memory: a behaviour taught as the other program's comes from a row of `behaviour-map.md` §25–§33.
  Where this spec says "our rule", the tool chooses and lessons do not present it as the program's.
- `core/` does not change, so `3d/` does not change (`git diff claude/keen-snyder-efeba9 -- 3d core` stays empty). This
  was checked for the PDF: `core/pdf.js sheetsPdf` takes each page's size from the SVG's `width`/`height` in mm when the
  paper name is not one of its A4–A1 (`drawSvg`: `len(svg.a.width)` wins over `ctx.size`), so A0 and portrait sheets
  need no change there. If something must go into `core/` after all: its own commit, `node scripts/sync-core.mjs`, all
  3d tests and benches recut, langcheck and pdfcheck, agreed by both engineers.
- The project stays immutable; refusals throw `ModelError {code, key, args}` and change nothing.

P2b objectives (2), from the CertBody PDF (re-read 2026-12-28, behaviour-map §25 intro):
**3.6.a** place and adjust a view on a sheet (i. change the size of the view, ii. adjust view title and extension line,
iii. activate/deactivate a view) · **3.6.b** enter information on a title block.
Also in P2b (the plan's row, not separate objectives): sheets with number and name, title block families with label
fields bound to sheet or project parameters, viewports (one view on one sheet; schedules on many), view titles, sheet
lists, revisions (sequence, numbering, issued), revision clouds and tags, the revision table in the title block, PDF of
sheet sets at true scale.

**Done bar (P2b, "CERTU-ready")**: 3.6.a and 3.6.b can be done in the tool's UI (a kernel test and a browser check each in
`tests/coverage.json`), each has a tutorial, a mirror task (lesson 14, §9) and at least four questions; and then
`tests/objectives.test.mjs` requires coverage for **all 65** objectives of `objectives.json` (28 P1 + 35 P2a + 2 P2b)
and `tests/lesson-coverage.test.mjs` the lesson bar for all 65.

## 1. Files

```
bim/public/app/
  sheets/                    (A unless marked) everything about sheets; kernel except pane wiring in ui/
    model.js                 sheets: add, set, remove, number rules; viewports: place, move, setCrop, title, activate
                             data; schedule placements; sheet sets
    frame.js                 viewport transform: view [u,v] cm <-> sheet [x,y] mm; viewport box; hit tests
    render.js                sheetDrawing(p, ev, sheetId, opts) -> Drawing in paper mm (§4)
    titleblock.js      (B)   our title block layouts per paper size: fields -> Items; labelAt(); revision table
    info.js            (B)   project information: keys, get/set; label values (sheet or project), Scale "As indicated"
    revisions.js       (B)   revisions: add, set, move, remove, issue; numbering; revisions of a sheet; current revision
    clouds.js          (B)   revision cloud geometry (arcs along a loop), drawer registered into views/render.js
    export.js                sheetsPdf wrapper: one file or one per sheet (zip), names; true scale
    list.js            (B)   the "sheet" schedule source for schedule.js (§2.6)
  views/svg.js               (A, small) Item.clip honoured on screen and in toSvgString; sheetSvgString() (§4.4)
  views/render.js            (A, small) drawing(): forSheet option (no crop frame, no markers of unplaced views: §4.1)
  schedule.js                (B, small) registerSource(category, fn); CATEGORIES gains "sheet"
  model.js library.js params.js    (A+B, small) categories titleblock, viewport, schedview, revcloud; families (§2.2)
  project-file.js            (A) VERSION 3, MIGRATIONS[2], validate() (§10)
  tools.js annot-tools.js    (A: sheet tools; B: revision cloud and its tag)
  ui/
    sheets.js                (A) sheet tabs in the views area, the sheet pane, place view, drag from the tree,
                             activation, viewport handles, title drag
    sheetprops.js            (A: sheet and viewport blocks; B: title block labels, revisions on sheet)
    newsheet.js              (A) New sheet dialog (title block list + None, number, name)
    projinfo.js              (B) Project information dialog
    revisions.js             (B) Revisions dialog (our layout; §11)
    print.js                 (A) PDF of sheets: sheet set list, one file / separate files, saved sets
    browser.js main.js state.js   (A+B) Sheets in the tree; S.sheet, S.active (§8.5)
  check/
    checks-p2b.js            (B) the lesson 14 checker: sheet list text + PDF structure (§9)
    lessons.js               (B) lesson 14 entry
bim/lessons/14-sheets/       (B, with A's review) §9
bim/tests/                   §12
```

Core modules used, unchanged: `core/pdf.js` (`sheetsPdf`), `core/zip.js` (separate files), `core/units.js`.

## 2. Data model

Paper coordinates are **mm**, origin at the paper's lower left, x right, y up (as view coordinates: `svg.js` flips y).
A viewport maps view coordinates (cm) to paper: `x = ox + u * 10 / scale`, `y = oy + v * 10 / scale` (scale = the view's).

### 2.1 Sheet

Sheets are not views and not elements (the program calls a sheet a "sheet view", behaviour-map §25; ours keeps them out
of `project.views` so P2a's view API stays as frozen). They live in `project.sheets`, ids `"sh" + n` from the project
counter, changed only through `sheets/model.js`.

```js
Sheet = {
  id: "sh41", number: "A101", name: "Zemin kat planı",
  values: { drawnBy: "", checkedBy: "", designedBy: "", approvedBy: "", issueDate: "",   // text (dates as typed)
            scaleOverride: "" },        // "" = computed Scale (§3.1)
  inList: true,                         // Appears in sheet list (on by default, behaviour-map §30)
  revisions: [revisionId],              // ticked in "Revisions on sheet" (besides those of clouds: §3.5)
  paper: [w, h] | null                  // mm; only for a sheet with no title block (our rule: A3 landscape 420 x 297)
}
```

The paper of a sheet with a title block is the title block type's paper (`titleblockOf(p, sheetId)`).

### 2.2 New categories and families

| Category | Family (kind) | Type (T) / instance (I) parameters | geom |
|---|---|---|---|
| `titleblock` | loadable "Antet / Title block" (`titleblock.std`, our library); types `A0` `A1` `A2` `A3` `A4` (landscape) and `A4 dikey / A4 portrait`; a second family `titleblock.plain` (border only, no fields: for a cover or a student's own) | T: paperW, paperH (mm, read only in the type editor: a size is a type), margin (mm, 10; left 20: our design), revisionRows (0–12, 6), logoText (text, "") | `{sheet, at: [0, 0]}` (one per sheet: a second is refused, TITLEBLOCK_TAKEN, our rule) |
| `viewport` | system "Görünüm penceresi / Viewport"; types "Başlık ve çizgi / Title with line", "Yalnız başlık / Title only", "Başlıksız / No title" | T: title ("standard" \| "none"), showTitle ("yes" \| "no" \| "multiple"), extLine (yesno), weight (1–8, 3), color, dash. I: detailNumber (text, §3.2) | `{sheet, view, origin: [x, y], titleAt: [dx, dy], titleLen: mm}` (`titleAt` from the viewport box's lower left; `titleLen` 0 = the title's text width) |
| `schedview` | system "Liste görünümü / Schedule on sheet"; one type | T: textSize (mm, 2.5), rowHeight (mm, 6) | `{sheet, schedule, at: [x, y]}` (upper left) |
| `revcloud` | system "Revizyon bulutu / Revision cloud"; one type | T: weight (1–8, 4), color. I: revision (a revision id), mark, comments; RO: revisionNumber, revisionDate, issuedTo, issuedBy | `{view \| sheet, loops: [[[u,v], ...]], flip: [bool per loop]}` (view coordinates in a view; mm on a sheet) |
| `tag` (existing) | loadable "Revizyon etiketi / Revision tag" (`tag.revcloud`), label `["revisionNumber"]` | as P2a tags | `{view \| sheet, host, at, ...}` as P2a tags |

Viewports, schedule placements and title blocks are elements so that selection, Delete, move by drag, Pin, undo, the type
selector, the type editor and the properties panel work for them as for every element (P2a's approach for annotation).
`evaluate.js` gives them empty geometry; they are never in the IFC (ifc-map §9). A family's library entry for title
blocks carries its `fields` (§4.2) as data, like tag families carry `label`.

### 2.3 Viewport rules (behaviour-map §27, §28)

- One viewport per view in the whole project (VIEW_ON_SHEET {sheet: number}); schedules may be placed on many sheets
  (a `schedview` each; the same schedule twice on one sheet is refused, our rule).
- Placeable kinds: plan, ceiling, section, elevation, callout, drafting, and dependent views. 3D views: VIEW_KIND (OUT §14).
- The viewport box is the view's annotation crop if on, else its model crop if on, else the drawing's extent (P2a
  `toSvgString`'s rule), mapped to paper.
- The view's scale and crop are the view's own (the viewport stores none): changing them on the sheet changes the view.
- Moving the viewport moves `origin`. Changing the view's scale keeps the centre of the viewport box where it is on the
  paper (our rule: `origin` is recomputed in the same operation, `setViewScaleOnSheet`). Changing the crop keeps `origin`
  (the model stays where it is on the paper; behaviour-map §28 UNVERIFIED row).
- Deleting a viewport takes the view off the sheet (the view stays). Deleting a view deletes its viewport. Deleting a
  sheet deletes its title block, viewports, schedule placements and its own clouds and tags (views stay).

### 2.4 Project information

```js
project.info = { organizationName, organizationDescription, buildingName, author, projectIssueDate, projectStatus,
                 clientName, projectAddress, projectNumber }   // text; behaviour-map §26 (the program's list, our keys)
```

The project's **name** is `project.name` (already there); in labels and in Project information it is the "Project name"
field (one value: editing either changes both).

### 2.5 Revisions

```js
project.revisions = [Revision]            // in sequence order; the index + 1 is the Sequence (always ≥ 1 revision)
Revision = { id: "r7", numbering: "numeric" | "alpha" | "none", date: "", description: "",
             issuedTo: "", issuedBy: "", issued: false, show: "cloudtag" | "tag" | "none" }
project.revisionSettings = { by: "project" | "sheet", arcLength: 6 }   // arc length in mm on paper (our default)
```

Numbers (our reading where UNVERIFIED, behaviour-map §31): a numeric revision's number is its rank among numeric
revisions (1, 2, …), an alphanumeric one's its rank among alphanumeric revisions (A, B, … Z, AA, AB, …), "none" has no
number; the Sequence counts all. Per sheet, the clouds on a sheet are numbered 1, 2, … in sequence order of their
revisions (§3.5). Customised sequences: OUT.

### 2.6 The sheet list

A schedule of category `"sheet"` (P2a's `Schedule` object unchanged). `schedule.js` gains
`registerSource(category, (p, ev, lang) => [{ id, values }])`: `rows()` asks a registered source instead of the elements
when one exists; `setCell()` on a sheet row calls `sheets/model.js setSheet` (number, name, the sheet values); a sheet list has no
project fields (our rule). Fields: `number`, `name`, `drawnBy`, `checkedBy`,
`designedBy`, `approvedBy`, `issueDate`, `scale` (RO), `currentRevision` (RO), `currentRevisionDescription` (RO),
`currentRevisionDate` (RO, ours), `count`. Sheets with `inList: false` are not rows. Default fields when made from the
UI: number, name (our rule). Sort by number by default (our rule).

### 2.7 Sheet sets

`project.sheetSets = [{ id: "ss3", name, sheets: [sheetId] }]` (saved sets of the PDF dialog; behaviour-map §32: the
program's sets are not transferable between projects, ours live in the project file too).

### 2.8 The project, version 3

```js
Project = { ...P2a fields, version: 3, sheets: [Sheet], info: Info, revisions: [Revision], revisionSettings,
            sheetSets: [SheetSet] }
View gains: titleOnSheet?: string        // "" or missing = the view's name (behaviour-map §28)
```

## 3. Kernel behaviour

### 3.1 Sheets (`sheets/model.js`) — A

```js
addSheet(p, { number?, name?, titleblockType: typeId | null, lang }) -> [p, sheetId]
     // number: given (SHEET_NUMBER_TAKEN if used; SHEET_NUMBER_EMPTY if blank) or nextNumber(p); name default
     // t("sheet.unnamed") (our rule); a title block element placed at [0, 0] when a type is given; the
     // titleblock.std family is loaded on first use (ensureFamily, as P2a B did)
setSheet(p, id, patch)          // number, name, values.*, inList, revisions, paper; validates as above
removeSheet(p, id)              // cascade §2.3
nextNumber(p) -> "A101" | the highest number ending in digits (natural order) with its trailing digits + 1 ("A109" ->
  "A110"; as built, §15: not the last-made sheet's, which may have been renumbered "Detail")
sheets(p) -> Sheet[] (by number, natural order: "A2" < "A10"), sheet(p, id)
sheetOf(p, viewId) -> sheetId | null     // where a view is placed (the tree's "Open sheet")
sheetScale(p, ev, id, lang) -> "1 : 100" | t("sheet.asIndicated") | "" (no views) | values.scaleOverride if set
setTitleblock(p, sheetId, typeId | null)  // type selector; null deletes it (viewports stay, behaviour-map §26)
placeTitleblock(p, sheetId, typeId)       // on a sheet with none (TITLEBLOCK_TAKEN if it has one)
```

### 3.2 Viewports — A

```js
placeView(p, ev, { sheet, view, at: [x, y] }) -> [p, viewportId]
     // at = where the viewport box's centre goes; VIEW_ON_SHEET, VIEW_KIND, NO_SHEET, NO_VIEW;
     // type = the first viewport type ("Title with line"); detailNumber = the lowest free positive integer on the
     // sheet (our rule; DETAIL_TAKEN when typed twice on one sheet); titleAt = [0, -8], titleLen = 0
placeSchedule(p, { sheet, schedule, at }) -> [p, id]          // SCHEDULE_TWICE on one sheet
moveViewport(p, id, [dx, dy])        // through M.move (pinned elements refuse, P2a's refusePinned)
setViewportCrop(p, ev, id, box: [x0, y0, x1, y1] mm)  // the view's crop box set from a paper box: crop.on = true;
                                     // model crop when annotation crop is off, else the annotation box (pad kept)
setViewportCropSize(p, ev, id, { w, h })   // typed width/height in paper mm, about the box's centre
setViewScaleOnSheet(p, ev, id, scale)      // VM.setView scale + origin kept at the box centre (§2.3); template
                                     // control applies (CONTROLLED, P2a)
setTitle(p, id, { titleAt?, titleLen? })   // drag of the title / the extension line's end
setTitleOnSheet(p, viewId, text)     // the view's titleOnSheet ("" back to the name)
viewportBox(p, ev, id) -> [x0, y0, x1, y1] mm; viewportAt(p, ev, sheetId, [x, y]) -> id | null (topmost = last placed;
     // Tab cycles overlapping ones in the UI, behaviour-map §29)
toSheet(p, ev, vpId, [u, v]) -> [x, y];  toView(p, ev, vpId, [x, y]) -> [u, v]   (sheets/frame.js)
```

Show Title "multiple" shows the title when the sheet has two or more viewports (schedules do not count: they have no
viewport in the program, behaviour-map §27).

### 3.3 Title blocks and labels (`titleblock.js`, `info.js`) — B

```js
FIELDS = {                                   // label keys and where their value lives
  sheet:   ["number", "name", "drawnBy", "checkedBy", "designedBy", "approvedBy", "issueDate", "scale"*,
            "currentRevision"*, "currentRevisionDescription"*, "currentRevisionDate"*],     // * read only
  project: ["projectName", "projectNumber", "clientName", "projectAddress", "projectStatus", "projectIssueDate",
            "organizationName", "organizationDescription", "buildingName", "author"] }
labelValue(p, ev, sheetId, field: {scope, key}, lang) -> string
setLabel(p, sheetId, {scope, key}, text) -> p   // sheet -> setSheet; project -> setInfo (every sheet shows it);
                                                // read-only fields: READ_ONLY (P2a code)
setInfo(p, patch) -> p                          // projectName writes project.name
labelAt(p, ev, sheetId, [x, y]) -> {scope, key, box} | null      // double click on the sheet
layout(type, lang) -> { border: [x0,y0,x1,y1], fields: [{scope, key, box, size, bold, align, caption}],
                        revisionTable: {box, rows, cols: ["number", "description", "date"]}, lines: [...] }
```

Captions are our words in TR/EN ("Çizen / Drawn by", …). An empty label draws nothing in a PDF and its caption in light
grey on screen (our rule, behaviour-map §26 "placeholder text").

### 3.4 Activation (data side) — A

Activation is session state (§8.5), not stored. The kernel offers what the UI needs:

```js
sheetUnderlay(p, ev, sheetId, vpId, opts) -> Item[]   // every item of sheetDrawing() except the active viewport's own,
                                                     // mapped into that view's coordinates (toView), halftone,
                                                     // non-pickable (no `el`); the active viewport's frame as a thin
                                                     // line; drawn under the view's own drawing in the pane
```

While a viewport is active, P2a's tools, notes, dimensions, crop handles and the strip's scale act on its view exactly
as when the view is open in its own tab (they get the view's coordinates from the pane). Nothing in P2a's view API
changes.

### 3.5 Revisions and clouds (`revisions.js`, `clouds.js`) — B

```js
addRevision(p, patch?) -> [p, id]          // appended (last in sequence); defaults numbering numeric, show cloudtag
setRevision(p, id, patch)                  // ISSUED_LOCKED for an issued revision unless the patch is {issued: false}
moveRevision(p, id, -1 | +1)               // numbers change accordingly (they are computed)
removeRevision(p, id)                      // REVISION_ISSUED; LAST_REVISION (at least one); its clouds and their tags go
setRevisionSettings(p, {by, arcLength})
revisionNumber(p, id) -> "3" | "B" | ""   // per project
sheetRevisions(p, ev, sheetId) -> [{id, seq, number, description, date, auto: bool}]
     // revisions of clouds in the sheet's placed views (inside the viewport box) and on the sheet (auto: true, read
     // only in Revisions on sheet), plus sheet.revisions; in sequence order; number per the settings (per sheet: 1..n)
currentRevision(p, ev, sheetId) -> the last of sheetRevisions or null
addCloud(p, { view | sheet, loops, flip, revision? }) -> [p, id]
     // NO_3D (3D views); revision default: the last revision in sequence that is not issued (our reading, §31), none
     // left: ALL_ISSUED; a given issued revision: REVISION_ISSUED; loops closed and simple (P2a region validation)
     // editing (reshape, move, set revision, delete) of a cloud whose revision is issued: ISSUED_LOCKED
cloudPath(loop, arcLength mm, scale, flip) -> SVG path   // arcs of about arcLength on paper along each edge; flip
                                                          // turns them to the other side (Space while sketching)
```

Revision tags are P2a tags (`tag.revcloud`, label `revisionNumber`, Tag by category picks clouds). A tag in a view
shows the per-project number; on a sheet (in a placed view's composition or on the sheet itself), with numbering by
sheet, the sheet's number (behaviour-map §31 "On sheets, these tag numbers can differ."). `show` of the cloud's revision:
"none" draws neither cloud nor tag, "tag" the tag only (the cloud stays selectable by its outline on screen, not
printed), "cloudtag" both.

## 4. Rendering — A (B: §4.2, §4.5)

### 4.1 The sheet drawing

```js
sheetDrawing(p, ev, sheetId, { lang, sel, forExport, active: vpId | null }) -> Drawing
  // Drawing as P2a §4.1 with frame { drawAs: "sheet" }, scale: 10 (so svg.js's mm-per-unit = 10 / scale = 1),
  // extent = [0, 0, W, H] (the paper), crop { model: null, annot: null }, items:
  //   paper   ("sheet" layer)  the white paper and its outline (screen only)
  //   title block items        (layer "tb"): border, fields, revision table, our lines
  //   per viewport: the view's drawing(p, ev, viewId, {forSheet: true, forExport, lang}) items mapped by toSheet
  //     (paths re-written point by point, text.at mapped, text sizes and weights unchanged: they are paper mm
  //     already), each with clip = the viewport box; then the view title (§4.3)
  //   schedule placements      (layer "anno"): the table (§4.5)
  //   the sheet's own clouds and tags
  // with active: everything but the active viewport halftone (behaviour-map §29)
```

`drawing()` gains `forSheet: true`: no crop frame (crop boundaries are not printed and not drawn on sheets, our reading
of §32), no markers of views that are not on any sheet (P2a draws every marker; the program's "Hide unreferenced view
tags" print option is noted in §32, ours: on sheets they are hidden, our rule). Section, elevation and callout markers
of placed views show the target's detail number and sheet number (`1 / A101`), our view-reference format.

Performance budget: a sheet with four plan viewports of the P1 example model redraws in under 150 ms in the bench
(reported, as P2a's timing).

### 4.2 Our title block design (B)

Our own design, calm and minimal, not modelled on any program's: a single border line (weight 5) at the type's margin; a
vertical info column of fixed width (A0/A1 75 mm, A2/A3 65 mm, A4 55 mm) along the right edge, divided by thin lines
(weight 2) into, top to bottom: the revision table (header row "No · Açıklama · Tarih" / "No · Description · Date",
`revisionRows` rows, newest at the bottom: our rule), the organisation (name bold, description), project (name bold,
number, client, address, building, status, issue date), sheet people (drawn, checked, designed, approved, sheet issue
date, scale), and at the bottom the sheet name (bold, wrapped in the column) and the sheet number (large, bold). Caption
words 1.8 mm, values 2.5–3.5 mm, the number 7 mm; Liberation Sans as every PDF text (P2a). `A4 portrait` puts the info as
a band along the bottom (55 mm high) with the same order left to right. The layout is data in `titleblock.js` (boxes in
mm per paper), so a test can check that no field box leaves the border and none overlap.

### 4.3 The view title (A)

Our layout: under the viewport box at `titleAt`, the detail number in a small square box (5 mm), the title text bold
3.5 mm (titleOnSheet or the view's name), the scale in 2.5 mm under it ("1 : 50"); the extension line (type weight,
colour, dash) under the title text from the square to `titleLen` (default: the text's width + 5 mm). title "none" or
showTitle "no" (or "multiple" with one viewport) draws nothing; extLine no draws no line. Text widths from
`annot/widths.js` (P2a B's table), so node and the browser agree.

### 4.4 SVG

`svg.js`: every Item may carry `clip: [x0, y0, x1, y1]` (drawing units); `toNodes` emits a `<clipPath>` per distinct box,
`toSvgString` too. New `sheetSvgString(drawing, {W, H}) -> {svg, paper, size}`: the paper is the drawing's extent, 1
unit = 1 mm, no margin, no footer line (the title block carries the information); the SVG's `width="Wmm"
height="Hmm"`, so `sheetsPdf` writes the page at that size (true scale).

### 4.5 Schedules on sheets (B)

`schedule.rows()` laid out as a table: a title row, the heading row, the body; column widths from the widest text
(widths table) + 2 mm, row height from the type; lines weight 2, the outer frame weight 4. No splitting, no formatting
tab (OUT). A sheet list placed on a sheet is a schedule like any other.

## 5. Sheet tools in the interface — A

- **New sheet** (top bar, and the tree's Sheets menu): our dialog with the title block types of the loaded title block
  families as a list (paper size beside each), "None", Load (loads `titleblock.std` / `titleblock.plain` from our
  library), number and name fields (filled by default). Opens the sheet in a tab.
- **Sheet tab**: the pane shows `sheetDrawing`. The strip: Place view…, Place schedule…, Title block (when none),
  Revision cloud, Tag (revision clouds), Text (sheet notes: P2a text elements with `geom.sheet`: B adds `sheet` as a host
  for text and tags), PDF….
- **Place view…**: our list of placeable views (placed ones greyed with their sheet number, 3D greyed with the reason);
  after a choice the viewport box follows the cursor, a click places it. **Drag** a view's name from the tree onto the
  open sheet does the same.
- **Select** a viewport (click inside its box; Tab cycles overlapping ones): drag moves it; its box shows four edge
  handles and four corner handles (resize = `setViewportCrop`); the title shows a move handle and the extension line an
  end handle. Properties: viewport type selector, Edit type, detail number, the view's Title on sheet, scale, crop
  width/height in paper mm, the view's name (rename), Activate view, Pin.
- **Activate**: the button, a double click inside a viewport, or the strip's Activate when one is selected. The tab shows
  "Etkin: <view> / Active: <view>" in the accent colour; the pane switches to the view's drawing with
  `sheetUnderlay` under it, the tool strip to that view's tools. **Deactivate**: the button, a double click outside the
  viewport's box, or Esc with no tool running.
- Nothing selected on a sheet: the sheet's properties (number, name, the sheet values, scale (RO) and override, Appears
  in sheet list, Revisions on sheet… (B), title block type).
- **Labels** (B): double click on a title block field opens an inline editor in place (Enter commits, Esc cancels); a
  project field says "tüm paftalarda / on every sheet" beside it.
- Tree: **Paftalar / Sheets** after the views ("A101 - Zemin kat planı"), expandable to their placed views and schedules;
  a sheet's menu: Open, Rename (number and name), Delete; a view's menu gains "Paftayı aç / Open sheet" when placed;
  Schedules list the sheet list.

## 6. PDF of sheets (`sheets/export.js`) — A

```js
sheetsPdfFile(p, ev, sheetIds, { lang, date, fonts }) -> Promise<Uint8Array>      // one file, a page per sheet
sheetsPdfFiles(p, ev, sheetIds, opts) -> Promise<[{ name, bytes }]>                 // one file per sheet
sheetFileName(p, sheetId) -> "A101-Zemin kat planı.pdf"   // <number>-<name>, hyphen (behaviour-map §32); characters
                                                          // not allowed in file names replaced by "_" (our rule)
sheetPages(p, ev, sheetIds, { lang }) -> [{ svg, paper, title, no }]   // what goes to sheetsPdf; tests read it
```

`no` is the sheet number and `title` its name (the PDF's bookmarks and page labels, `core/pdf.js`). Separate files are
downloaded as one zip (`core/zip.js`), named after the project. The dialog (`ui/print.js`): the sheets with check boxes,
Check all / Check none, a saved set chooser with Save as / Delete, "Tek dosya / One file" or "Ayrı dosyalar / Separate
files", Export. The P2a view PDF stays as it is for views.

## 7. Revisions in the interface — B

- **Revizyonlar / Revisions** (top bar under Sheets): our table dialog: Sequence (RO), Number (RO; hidden when numbering
  is by sheet, behaviour-map §31), Numbering, Date, Description, Issued, Issued to, Issued by, Show; Add, Move up, Move
  down, Delete (refusals as §3.5 shown in words); Numbering: by project / by sheet; Arc length (mm). An issued row is read
  only except Issued.
- **Revision cloud** tool (2D views and sheets): sketch a loop with P2a's region sketch (rectangle, polygon, the Space
  key flips the arcs of the loop being drawn), Finish / Cancel; the properties show Revision (a list of not issued
  revisions), mark, comments and the read-only fields.
- **Revisions on sheet…**: from the sheet's properties: every revision with a check box; those of clouds on the sheet
  ticked and greyed.

## 8. The API the lesson's checkers and the other engineer build on

A contract: A delivers `sheets/model.js`, `sheets/frame.js`, `sheets/render.js` (without title block and clouds) and
`project-file.js` v3 first, with tests; B's modules plug in through registries; changes are agreed in writing.

```js
import * as SM from "./sheets/model.js";         // §3.1, §3.2
import { sheetDrawing, sheetUnderlay, registerSheetLayer } from "./sheets/render.js";
     // registerSheetLayer(name, (p, ev, sheet, ctx) => Item[]) — B registers "titleblock" and "revisions" (clouds and
     // tags on sheets) so render.js does not import B's modules
import * as TB from "./sheets/titleblock.js";     // §3.3 (B)
import * as RV from "./sheets/revisions.js";      // §3.5 (B)
import { sheetPages, sheetsPdfFile } from "./sheets/export.js";   // §6
```

**For the lesson author's checkers** (`app/check/checks-p2b.js`, runs in node and in the page, as P2a's):

```js
readSheetList(text) -> { head: [string], rows: [[string]] }        // P2a's readDelimited + headings normalised
checkSheetList(text, spec) -> { ok, errors: [], warnings: [] }    // spec.sheets: [{number, name, drawnBy?,
                                                                   //   currentRevision?}], headings in TR and EN
readPdfInfo(bytes) -> { pages: [{ w, h }] (mm), texts?: [string] } // MediaBox of each page (inflating object streams
                                                                   // with DecompressionStream / node:zlib); text only
                                                                   // when the file has plain text operators (warnings)
checkSheetPdf(bytes, spec) -> { ok, errors, warnings }            // page count (error), page sizes ± 2 mm (warnings)
checkLessonP2b(input, expect)                                      // dispatch on the input: text or PDF bytes
```

Our own PDFs and sheet list exports pass these checks (`lesson-p2b-tool.test.mjs`), as P2a did for schedules.

### 8.5 Session state (UI)

`S.sheet` = the sheet of the active tab (null when the active tab is a view); `S.active` = the activated viewport id
(null when none); while a viewport is active `S.view` = its view (so P2a's tools work unchanged) and `S.level` follows it;
`S.open` holds view ids and sheet ids (a sheet id starts with "sh"). Undo/redo keep the activation if the viewport still
exists, else it ends.

## 9. Lesson 14, mirror task, checker — B (A reviews)

`bim/lessons/14-sheets/` (TR and EN, Diátaxis parts as the other lessons, `sources.md` with every page and quote from
behaviour-map §25–§33, `questions.json`, `expect.json`, `check.mjs`, fixtures). Front matter `objectives: [3.6.a, 3.6.b]`;
the mirror task adds `export: txt+pdf` and `check: auto+self`.

- **Tutorial** (in the tool): from the lesson project (lessons 09–13's model), make sheet A101 (A3) and A102 (A3); fill
  Project information (client, number, address) and see it on both sheets; fill Drawn by and Checked by on A101 in the
  title block (double click) and on A102 in the properties; place the ground floor plan on A101 and a section and the
  door schedule on A102; try to place the plan on A102 (refused: one sheet per view); resize the plan's viewport with
  its handles and by typed width; change the scale and see the size follow; type a Title on sheet; drag the title and
  the extension line; switch the section's viewport to "Title only" and then to a duplicated type with Show title
  "multiple"; activate the plan, add a text note, deactivate; add revision 1 and 2, a cloud and its tag in the plan,
  issue revision 1, see the revision table and Current revision; make a sheet list; export the two sheets as one PDF.
- **Mirror task** (in the other program): the same two sheets (any title block with sheet number, name, drawn by and a
  revision schedule); export the sheet list (Export › Reports › Schedule, behaviour-map §21) as `L14-sheets.txt` with
  fields Sheet Number, Sheet Name, Drawn By, Current Revision; export both sheets as one PDF (Combine, Zoom 100%) as
  `L14-sheets.pdf`. **Checker**: the TXT (errors: both rows, numbers, names, Drawn By values; warnings: Current Revision,
  extra header rows), the PDF (error: 2 pages; warnings: each page A3 landscape 420 × 297 ± 2 mm). **Self-check list**
  against the PDF: the plan's viewport resized (the crop shows only the given rooms), Title on sheet text, the extension
  line length, the "Title only" viewport, the activated view's text note, the project fields on both sheets, the cloud
  and its tag number, revision 1 issued in the revision schedule.
- **Questions**: ≥ 4 for 3.6.a and ≥ 4 for 3.6.b (and some for revisions and printing, tied to 3.6.a/3.6.b where they
  belong or to `behaviour-map.md §31`/`§32`), each citing `sources.md#A…` or a behaviour-map section.
- `lessons/README.md` gets the P2b table; `app/check/lessons.js` and the check page offer lesson 14 (a file chooser that
  takes .txt and .pdf).

## 10. Project file version 3 (`project-file.js`) — A

`VERSION = 3`; `MIGRATIONS[2] = (o) => o3`:

1. `sheets: []`, `sheetSets: []`, `info` with every key "" , `revisions: [one revision]` (numbering numeric, show
   cloudtag, the rest empty: the program's "existing (default) revision row", behaviour-map §31),
   `revisionSettings: { by: "project", arcLength: 6 }`.
2. Views unchanged (`titleOnSheet` absent = the name). No families added (title blocks, viewport types, cloud and
   revision tag families install on first use, `ensureFamily`).
3. `version: 3`; `next` is untouched (the default revision is `r0`, §15).

A version-1 file runs MIGRATIONS[1] then [2]. `validate()` adds: sheet ids unique and prefixed; numbers non-empty and
unique; sheet values text; `revisions` of sheets resolve; at most one title block per sheet; viewport/schedview/revcloud
`geom.sheet` names a sheet, `geom.view` a placeable view, at most one viewport per view; schedview schedules resolve;
revisions ≥ 1, ids unique, fields known; clouds' revisions resolve; sheet sets resolve; info keys known and text. The
autosave key stays; an old autosave migrates on load.

## 11. UI words and look

Our dialogs, words not icons, P1's palette; the paper is white on the pane's grey, the title block in ink, halftone as
P2a (45 %). New strings in `strings.js` TR/EN in two blocks (`// P2b sheets (A)`, `// P2b title blocks and revisions
(B)`). Turkish: *sheet* "pafta", *title block* "antet", *viewport* "görünüm penceresi", *revision* "revizyon",
*revision cloud* "revizyon bulutu", *sheet list* "pafta listesi", *project information* "proje bilgileri", *As indicated*
"Gösterildiği gibi" (our translation), *activate view* "görünümü etkinleştir".

## 12. Tests

Kernel (`for t in bim/tests/*.test.mjs; do node $t; done`), new files:

| File | Owner | Checks |
|---|---|---|
| sheets-model.test.mjs | A | addSheet defaults, nextNumber (A101 → A102, A109 → A110, natural order), SHEET_NUMBER_TAKEN/EMPTY; placeView: VIEW_ON_SHEET with the number, VIEW_KIND for 3D, a dependent placed; schedules on two sheets, SCHEDULE_TWICE; detail numbers; cascades (delete viewport, view, sheet); title block change keeps viewports; pinned viewport refuses a move |
| sheets-frame.test.mjs | A | toSheet/toView inverse; viewport box from annotation crop / model crop / extent; setViewportCrop and CropSize change the view's crop (on) and keep the model on the paper; setViewScaleOnSheet keeps the box centre; Show title "multiple" |
| sheets-render.test.mjs | A | a 1000 cm wall at 1:100 is 100.0 mm on the paper (± 0.01); items clipped by the viewport box; title items per type (none / no line / multiple); active: the rest halftone, sheetUnderlay maps back into view coordinates; no crop frame or unreferenced markers on sheets; timing reported |
| sheets-pdf.test.mjs | A | sheetPages: SVG width/height = the title block paper (A0, A1, A3, A4 portrait); the PDF's MediaBox = W·72/25.4 × H·72/25.4 pt; two sheets in one file = two pages, bookmarks = numbers; separate files named <number>-<name>.pdf; text stays text (the sheet number found in the content stream) |
| file-v3.test.mjs | A | the P2a example as v2 migrates (one revision, empty info, no sheets); a v1 file migrates through both; a v3 round trip deep-equal; invalid paths (two viewports of one view, dangling sheet, duplicate numbers, two title blocks) |
| titleblock.test.mjs | B | layouts: every field box inside the border, none overlapping, for every paper; labelValue for sheet and project fields; setLabel on a project field changes every sheet's label; READ_ONLY for scale and current revision; Scale "As indicated" with two scales, override; projectName is project.name |
| revisions.test.mjs | B | numbering numeric/alpha/none ranks; move up/down renumbers; by sheet: 1..n on each sheet; ISSUED_LOCKED, REVISION_ISSUED, LAST_REVISION, ALL_ISSUED; removing a revision removes its clouds and tags; sheetRevisions: clouds in placed views (inside the box only) + on the sheet + ticked; currentRevision; show none/tag/cloudtag drawing; cloud default revision; NO_3D |
| clouds.test.mjs | B | cloudPath arc count ≈ perimeter / arc length at the view's scale; flip; loop validation; tag text per project and per sheet |
| sheetlist.test.mjs | B | the sheet source: fields, inList off left out, sort by number, setCell on number/name/drawnBy, toText round trip through readSheetList |
| lesson-p2b-checks.test.mjs | B | checkSheetList passes the fixture and fails derived variants (a missing sheet, a wrong number, a wrong Drawn By); readPdfInfo reads our PDF and a hand-made one with an object stream; checkSheetPdf page count error, size warning |
| lesson-p2b-tool.test.mjs | B | the tool's own sheet list TXT and sheet PDF of the tutorial's end state pass lesson 14's checker |
| objectives.test.mjs (changed) | A | every entry has `inP2b` (boolean); 28 inP1, 35 inP2a, 2 inP2b, no entry in two; **every one of the 65 objectives** in coverage.json with ≥ 1 kernel test and ≥ 1 browser check |
| lesson-coverage.test.mjs (changed) | B | the bar for every objective (inP1, inP2a, inP2b: all 65) |
| lesson-p2a-words.test.mjs (extended), brand, i18n, licenses, core-sync | both | lesson 14's bold words are the tool's; the brand test covers `sheets/` and lesson 14's tool words; stay green |

`objectives.json`: 3.6.a and 3.6.b get `"inP2b": true` and a `why` saying what the tool does; every other entry
`"inP2b": false`. `coverage.json` keeps the format.

Browser checks (`node --experimental-websocket bim/tests/bench/<name>.mjs [http://localhost:PORT] [pictures]`; own Chrome
through `3d/tests/bench/chrome.mjs`; own php server (`php -S localhost:PORT -t bim/public`) when no URL is given; each
check's name starts with its objective id where it covers one; no console errors). P2b's ports are **8400–8402**; 8095
is never used; each engineer stops only the servers they started, by pid.

| Bench | Owner | Default port | Does in the UI |
|---|---|---|---|
| sheets.mjs | A | 8400 | 3.6.a: new sheet with a title block and with None; a view dragged from the tree and one by Place view; the second placement refused; the viewport moved, pinned; resized by a corner handle and by typed size (the view's crop changed); scale changed on the sheet (box centre kept); Title on sheet typed and shown; title dragged; extension line dragged; viewport type changed (Title only, No title, multiple); activated by double click, a text note added in the view, deactivated by a double click outside and by Esc; a schedule placed on two sheets; PDF of two sheets as one file and as separate files (the bytes read back: page count, MediaBox) |
| titleblocks.mjs | B | 8401 | 3.6.b: project information typed in the dialog shows on two sheets; a project field typed on a sheet changes the other sheet; Drawn by typed on the sheet (double click) and in the properties; the title block type changed (A3 → A1) with the viewports kept; the scale label "As indicated"; revisions dialog (add, move, numbering by sheet, issue: row locked); a cloud sketched with Space flip and tagged; Revisions on sheet; the revision table and current revision; the sheet list made, edited in a cell, exported and read by checkSheetList |
| lessons-p2b.mjs | B | 8402 | lesson 14's tutorial step by step; its end state's TXT and PDF through the checker (the check page with lesson 14) |

Before every merge: all 3d and bim kernel tests, `node scripts/sync-core.mjs --check`, the P1/P2a benches touched by the
change (at least smoke, views, annot, schedules) and P2b's.

## 13. Work split

Both engineers branch from this spec's commit on `p2b`; shared files take small separate hunks.

**A — sheets, viewports, activation, PDF, file v3** (3.6.a):
1. Week 1 (the contract): `sheets/model.js` (sheets, viewports, schedule placements), `sheets/frame.js`,
   `sheets/render.js` with `registerSheetLayer`, the `forSheet` option of `drawing()`, `svg.js` clip + `sheetSvgString`,
   `project-file.js` v3, the new categories and the viewport system family. Tests: sheets-model, sheets-frame,
   sheets-render, file-v3. **§8 frozen at the end of week 1.**
2. `ui/sheets.js` (tabs, pane, place view, drag, handles, title drag), `ui/newsheet.js`, the sheet and viewport
   properties, activation with `sheetUnderlay`, `sheets/export.js` and `ui/print.js`, tree entries; bench sheets.mjs.

**B — title blocks, project information, revisions, sheet list, lesson 14** (3.6.b):
1. Week 1, independent of A: `info.js`, `titleblock.js` layouts with tests, `revisions.js` and `clouds.js` kernel with
   tests (sheets mocked as plain objects until A's model lands), the `tag.revcloud` and `titleblock.*` families,
   `schedule.js registerSource` with `list.js`, `checks-p2b.js` with fixtures.
2. On A's §8: the title block and revision sheet layers, labels on the sheet, `ui/projinfo.js`, `ui/revisions.js`, the
   cloud tool, Revisions on sheet, schedules on sheets (§4.5), bench titleblocks.mjs.
3. Lesson 14 (TR/EN), questions, mirror task, check page entry, bench lessons-p2b.mjs, `lessons/README.md` P2b table,
   the coverage and objectives changes (with A).

Estimate (code, as the plan counts): A 2.5–3 person-weeks, B 2–2.5; lesson 14 with sources and questions 3 days more.
Within the plan's 4–6.

## 14. OUT (not in P2b)

- 3D and camera views on sheets (the program can, behaviour-map §27; ours needs a 2D drawing of a 3D view first);
  rendered views, images and logos as pictures (logoText only), legends (no legend views in the tool).
- Placeholder sheets, sheet collections, duplicate sheet, title sheets as a special kind, guide grids, align views and
  titles with dashed guides, saved view positions, rotate a view on a sheet, swap view on sheet, move views to another
  sheet, divide a view across sheets, splitting schedules on sheets, schedule formatting/appearance on sheets, Pan
  Active View, matchlines and view references beyond the marker's `1 / A101`.
- A title block editor or family editor; custom fields (shared parameters); view title types beyond our one layout
  (Title "standard" or "none"); Preserve Title Position; Scale Override as a type parameter (ours is a sheet value).
- Revisions: customised numbering sequences, Merge Revisions, revision cloud schedules, hiding a cloud while keeping its
  revision listed, linked DWF markups, revision tags other than the number.
- Printing to a printer (the browser's print window is not used: PDF only), raster processing, colour options (Black
  Lines, Grayscale), Zoom other than 100 %, paper placement offsets, print to file formats other than PDF, DWF.
- Sheets, revisions and project information in the IFC export (ifc-map §9).
- `core/` changes; anything in `3d/`.

## 15. As built (one engineer did A and B; where the build differs from §1–§14)

Done bar: met. 3.6.a and 3.6.b each have kernel tests and browser checks in `tests/coverage.json`
(`bench/sheets.mjs`, `bench/titleblocks.mjs`), lesson 14 with a mirror task (sheet list TXT and one PDF read by
`check/checks-p2b.js`; a self-check list for the rest) and 9 + 7 questions; `tests/objectives.test.mjs` requires all 65
objectives (`inP2b` on every entry, each objective in exactly one of P1, P2a, P2b) and `tests/lesson-coverage.test.mjs`
the lesson bar for all 65. `git diff claude/keen-snyder-efeba9 -- 3d core` is empty. The IFC of a project is the same
with or without its sheets (`sheets-model.test.mjs`).

Differences from the spec, and why:

- **Viewport geometry**: `geom: {sheet, placed, at, titleAt, titleLen}`. `placed` (not `view`): `geom.view` already
  means "an annotation owned by this view" everywhere in P2a (drawing, duplication with detailing, removal, validation),
  and a viewport is none of those; `views/model.js removeView` drops the viewports of removed views. `at` (not `origin`)
  is the paper point of the view's origin, so P2a's `M.move`, Pin and undo move viewports unchanged.
- **No `registerSheetLayer`**: `sheets/render.js` imports the title block and revision modules directly (one engineer,
  no need for the seam). `sheets/index.js` imports every sheet module (their registrations: the revision cloud drawer
  and worked-out values through `evaluate.js registerDerived`, the locks through `model.js registerReshape`,
  `registerAfterMove` and the new `registerBeforeRemove`, the sheet list through `schedule.js registerSource`).
- **New sheet families install on first use** (`library.js SHEET_SYSTEM`), and the default revision's id is the fixed
  `r0` (`model.js DEFAULT_REVISION_ID`), outside the id counter: so a new project's counter is P2a's, and every element
  made later keeps the id (and IFC GlobalId) P2a gave it. (A first build took the revision's id from the counter, which
  moved every later id by one; the capstone's IFC fixture showed it.) `createProject` writes version 3 with the P2b
  fields (`model.js withSheetData`, also MIGRATIONS[2], which leaves `next` as it was).
- **Fixes after the code review** (bim/tests/sheets-review.test.mjs; our rules where behaviour-map §31 is UNVERIFIED):
  `SC.removeSchedule` takes the schedule's placed copies on sheets with it (P1); viewports, title blocks and placed
  schedules are never copied (`M.SHEET_PARTS`; `M.copy` and the clipboard refuse them with `SHEET_PART_COPY`, paste
  leaves them out: P2); a reorder, delete or numbering change that would renumber an issued revision is refused with
  `ISSUED_LOCKED` (P5); `removeSheet` and `removeView` run the removal checks (`M.checkRemovable`) on everything they
  take with them, so an issued revision's cloud stops them as it stops the Delete key (P6); `nextNumber` as above (P7).
  The interface keeps a kept project it cannot read (`compu-bim:autosave:unreadable`, a notice) and its autosave does
  not write a project that fails `validate` over the last good one.
- **Revision cloud's Revision** is a read-only instance parameter (set through `RV.setCloudRevision`, the properties'
  own list), so the generic properties panel cannot write a dangling id.
- **`readPdfInfo`, `checkSheetPdf` and `checkLessonP2b` on PDF bytes return promises** (`DecompressionStream` for object
  streams is asynchronous in browsers and node); text input is checked at once, as the check page's other lessons.
  The check page reads bytes for lessons marked `binary` and has `window.checkBytes` for the browser check.
- **Dialogs** are one module, `ui/sheetdialogs.js` (New sheet, Place view, Place schedule, Project information,
  Revisions, PDF of sheets), in a new `<dialog id="sheetdlg">`; the top bar has New sheet, Revisions, Project
  information; the PDF button exports sheets when a sheet tab is active, views otherwise.
- **Viewport handles** come from `tools.js registerHandles` (corners and edges: the crop; the middle: a move; the title;
  the extension line's end); on a sheet, `snap` steps in whole millimetres and ignores the model's points.
- **Activation**: the pane keeps a zoom per activated viewport, started from the sheet's zoom so that the view stays where
  it was on screen; `sheetUnderlay` is drawn by the pane under the view (`pane.show({under})`), unpicked.
- **Not built (still OUT or later)**: text notes on the sheet itself (only in views and on activated views); Tab to
  cycle overlapping viewports (the last placed wins); 3D views on sheets; the sheet list's "Show in model" opens the
  picked sheet instead.
- **Sheet list headings** are the title block's captions (`tb.f.*`: "Pafta numarası / Sheet number" …).
- **Benches** run on 8403 (sheets), 8404 (titleblocks), 8405 (lessons-p2b), the ports given to this engineer; 8400–8402
  of §12 are not used.
- **Facts**: lesson 14's `sources.md` rows A301–A339 and A218 were opened again on 2026-12-29 (each page fetched and
  every quote found on it), and the CertBody PDF's 3.6 text read again with pdftotext; nothing is taught from outside
  them.

## 16. Tool gaps after the 2026-12-29 verification (O-T, unpublished)

Learning material, not interface text: BimApp and Vendor are named descriptively. The verifier's table is
`bim/docs/verify-2026-12-29.md` (branch o-verify). Every behaviour built here was opened again on 2026-12-29 on the
page named (prefixes as in that table: `D/` BimApp-DocumentPresent, `M/` BimApp-Model, `A/` BimApp-ArchDesign,
`G/` BimApp-GetStarted, `T/` BimApp-Troubleshooting, each `https://example.invalid/removed-link<folder>/files/`
+ the file; `IFC/` is `https://standards.buildingsmart.org/IFC/RELEASE/IFC4/ADD2_TC1/HTML/`). Quotes are under 15
words. Where the page does not say, the tool's choice is marked **our rule**.

| id | built | source (page, quote) | our rule |
|---|---|---|---|
| T4 | a true arc wall: `geom.bulge` (signed sagitta, left of a → b positive), `geom/arc.js`; length = arc length; faces parallel to the axis; body from blocks of ≤ 3°; plan outlines as points along the arcs; joins cut along each end's tangent; doors and windows by length along the arc; faces as arc references (radial, diameter); split makes two arcs; move, rotate, mirror, scale keep the arc; Arc box draws one wall; a handle at the arc's middle; "Arc (bulge)" in the properties | A/GUID-05BAFEAA-5186-484E-80F4-8D900C454748.htm (Place a Wall): "sketch rectangular, polygonal, circular, elliptical or arced layouts." | the mesh and the plan outline are faceted at 3° (the model keeps the arc); trim/extend, offset, align and roof-from-walls refuse an arc wall (ARC_WALL); an arc wall dragged by its move control moves freely |
| T4 IFC | the axis of an arc wall is one IfcTrimmedCurve on an IfcCircle (no RefDirection), trimmed by its two end points (`.CARTESIAN.`), its start tangent along the wall's x axis; SenseAgreement `.T.` for a counter-clockwise arc, `.F.` for a clockwise one | IFC/schema/ifcsharedbldgelements/lexical/ifcwall.htm (Axis for curved walls: an IfcTrimmedCurve with an IfcCircle basis, start tangent parallel to the x axis); IFC/schema/ifcgeometryresource/lexical/ifcaxis2placement2d.htm: "the placement defaults to P[1] (x-axis) as [1.,0.]", P[2] [0.,1.]; IFC/schema/ifcgeometryresource/lexical/ifccircle.htm: the formula image (IFC/figures/ifccircle-math1.gif) reads C(u) = C + R((cos u)x + (sin u)y); ifctrimmedcurve.htm: "SenseAgreement = (parameter 1 < parameter 2)" (Informal Proposition 3) | the body stays an IfcExtrudedAreaSolid of an IfcArbitraryClosedProfileDef whose IfcPolyline follows the arcs at 3° (the page asks for sides parallel to the axis; ours are faceted); an opening in an arc wall is a straight box turned to the tangent at its middle. The trimmed-curve page's ISO note "if SenseAgreement is FALSE: s = t2 - t" reads the other way from Proposition 3; we follow the definition and Proposition 3 |
| T4 old files | files keep version 3; an old arc (a chain of straight walls) opens as it was; `M.joinArc` ("Make one arc wall" with several walls selected) makes a chain on one circle one arc wall, doors and windows kept where they were | — | no automatic migration: a chain of straight walls may be meant straight; the user joins it |
| U30 | a selected wall's move control (the diamond in its middle): with an end joined to an unselected wall it moves only at right angles to itself, the joined ends follow (`M.dragWall`); Shift frees it | M/GUID-4CB0246D-D7E9-4CEA-BF4C-159269220B53.htm (Move Elements by Dragging): "to keep the joined end from extending or shrinking."; "Press and hold Shift to remove this constraint." | with Shift, the L-joined ends go where the dragged ends go; a T-joined end slides along the other wall's line |
| U30 Move | the Move tool's Disjoin option: off, the moved walls' unselected neighbours keep their joins (`M.moveJoined`); on, they stay | M/GUID-399D3557-93A0-42B7-AF77-E28931823335.htm (Move Elements with the Move Tool): "useful, for example, when you want to move a wall that is joined" | an L-joined end goes with the moved end; a T-joined end stretches along its own line; Disjoin starts off (BimApp default is not stated on the page) |
| drag end | a wall's end dragged leaves its unselected neighbours (as before) | M/GUID-CEA83060-30DE-459C-9816-EF3B8271615E.htm: "Unselected elements that are part of a join detach from the join" | several selected walls' shared end is not dragged together (handles show for one element) |
| T3 | Trim/Extend multiple: after the boundary, a box from an empty spot; left to right only what lies wholly inside, right to left what it touches; the side where the box starts is kept | M/GUID-D9AB5E1D-2D76-4D92-8000-24B78AAF09CC.htm (Trim and Extend Elements): "only elements fully contained in the box are selected"; "the elements do not have to be contained in the box" | only the active view's linear elements are taken |
| U21 | a control in the middle of each witness line of a selected dimension: a click cycles a wall reference centre → interior face → exterior face (`A.cycleWitness`); a drag drops it on another reference (`A.moveWitness`); "cycle" in the properties | D/GUID-035C0EF4-7474-47F6-AA36-672322FD10FB.htm: "toggles the reference point among the centerline, the interior face, and the exterior face"; "Drag the witness line to the element to be referenced." | a reference the string already has is stepped over; a column or other reference refuses (NO_CYCLE) |
| T1 | a handle under each segment's text drags it (`geom.textOff`, view cm per segment); "Reset dimension text position" in the properties (`A.resetDimText`) | D/GUID-ECEF06B7-D034-4FD8-BC20-37D9C37FF583.htm (Move Text for Dimensions): "drag text away from the dimension line to improve clarity"; "Reset Dimension Text Position" | no leader is drawn to a moved text (the page's Leader settings are not built); offsets reset when the string gains or loses a witness line |
| T2 | the 3D section box has a control on each face; a dragged face moves along its axis (10 cm short of the opposite face) and the view's `box3d` is written | D/GUID-BC219BE7-2917-47A8-9596-71C6C01659CF.htm (Change the Extents of a 3D View): "drag the blue arrow controls to resize the section box." | the controls are our own small squares in the accent colour (no copy of BimApp arrows); the box is not shown in plans |
| U49 | a wall's top attached to several floors, ceilings and roofs (`attach(…, {add: true})`, `geom.attachTopAlso`); each detached alone; "Detach all" (top and base) | A/GUID-ED60CE62-B955-45E9-9D7D-00F1552D858C.htm (Attach Walls to Other Elements): "Select the elements to which the wall will attach."; "only the overlapped part will attach to the floor."; "click Detach All on the contextual tab" | where two hosts overlap the wall, the top follows the lower (the page does not say); the base still takes one floor; one floor or ceiling alone: only the overlapped part attaches too (since the integration review; a stretch on the host's edge within half the wall's thickness counts as over it, as a floor sketched on the walls); one roof alone: the whole top follows its surface, as before |
| U64 | of two rooms in one enclosed region the first placed keeps the area; the other is redundant: area, perimeter and volume 0, its tag and its schedule area cell say "Redundant room", no area quantities in the IFC; both keep the warning | T/GUID-0DF409DD-3BBD-4488-B544-D075D1807747.htm (Multiple Rooms Are in the Same Enclosed Region): "Multiple rooms are in the same enclosed region."; the others show "Redundant Room" | the first in the file's order keeps the area |
| U41 | Duplicate in the type editor ticks "Give the new type to the selected elements" when the selection holds elements of the family; it can be cleared | G/GUID-2E3AA034-9A51-4A5C-B2A6-6ED83487BEBB.htm (Create a New Family Type in a Project): "indicating that the new type is assigned to the selected element" | — |

After the integration's code review (2026-12-29), **our rules** where the review found a gap:

- An aligned or linear dimension whose reference has become an arc since it was placed (a straight wall later made an
  arc wall) gives no value and is not drawn (`annot/dims.js` measure: `{ok: false, arc: true}`); made straight again,
  it is back. Before, the plan stopped redrawing.
- An arc wall moved by its control, or following a moved neighbour's join, keeps its turn: the bulge grows or shrinks
  with the chord, and its doors and windows keep their share of its length (`model.js` wallTo). Before, they slid
  along the arc by the drag's chord component.
- The Move tool keeping joins (Disjoin off) leaves a pinned neighbour where it is and does not keep that join; the move
  itself goes ahead, as a plain move. Dragging one wall by its control still refuses a pinned joined neighbour.
- An arc wall turns 270° at most (`geom/arc.js` MAX_SWEEP; `ARC_SWEEP` from addWall, reshape, joinArc and an end
  dragged towards the other). No verified source gives a limit.
- An arc wall's move control sits on the arc, a quarter of its length from the start, not on the chord.

Not built, and why:

- **Window tag on Type Mark** (U20): the tag families' label is per family; lesson 11 already says that our window tag
  shows Mark (our rule), so the tool keeps it.
- **Level editing in 3D**: not sensible here: levels are dragged in sections and elevations (P2a) and typed in Levels
  and grids; no 2026 page found asks for levels in a 3D view.
- **A joined wall's end following a dragged wall end**: the page says unselected joined elements detach (built as
  before); a selected set dragged by its shared end is not built.
- **Still UNVERIFIED behaviours** (Alt/PageUp while sketching, the typed Rotate angle's direction, array Number, Mirror
  Copy default, ramp landings and the ramp Boundary/Riser steps, EQ's first anchor and the rest of the table's part B)
  are not built.
- **Optional rows** of the table (delete a level with its elements, a per-layer priority, Preserve Title Position, a
  select-underlay toggle, Space while placing (Rotate During Placement), remembered Modify options, the IFC door OperationType, log/ln/exp in
  formulas: `core/formula.js` belongs to 3d.compu.tr's core and is not changed) are left for later.
- **Lessons** (`bim/lessons`) are not edited here: lesson 01 (Duplicate now switches the type; the tutorial says to tick
  the box), lesson 08 (the trim box), lesson 12 (witness cycling, text drag), lesson 03 (several hosts), lesson 07
  (redundant room) and the README's "a curved wall is a chain of straight walls" lines need their owners' update.

Files: `geom/arc.js` (new), `geom/walls.js`, `evaluate.js`, `model.js` (`addWall {bulge}`, `wallLength`, `joinArc`,
`dragWall`, `moveJoined`, `attach {add}`, `detach(…, host)`, `topHosts`), `modify.js`, `ifc.js`, `views/refs.js`,
`annot/model.js` (`cycleWitness`, `moveDimText`, `resetDimText`, `dimTextPlace`), `annot/draw.js`, `annot-tools.js`,
`tools.js`, `view3d.js`, `schedule.js`, `params.js` (room `redundant`), `project-file.js` (checks `bulge`,
`attachTopAlso`), `ui/*`; tests `tests/tool-gaps.test.mjs`, `tests/bench/tool-gaps.mjs`; benches changed where the
behaviour changed on purpose (`smoke.mjs`: Duplicate's box, `editing.mjs`: one arc wall and the move control,
`lessons-p2b.mjs`: the box ticked).
