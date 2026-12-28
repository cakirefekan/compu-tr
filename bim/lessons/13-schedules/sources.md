# Sources of lesson 13 (Kaynaklar)

Every statement in this lesson about BimApp (Vendor), about the CERTU objectives, or about IFC4 comes from one of the
pages below. Each page was **opened on 2026-12-28** for this lesson by its author (its text read in full). Quotes are
short (under 15 words) and are the page's words; the rest is our own wording. Help pages change between releases:
open the URL again before revising the lesson.

Bu dersteki BimApp (Vendor), CERTU hedefleri ve IFC4 hakkındaki her bilgi aşağıdaki sayfalardan birinden gelir.
Sayfaların hepsi bu ders için **28 Aralık 2026'da açıldı**. Alıntılar kısadır ve sayfanın kendi sözleridir.

Lessons 11, 12 and 13 share one numbering (from A201); a page keeps its number in all three, and a page of lessons
01–07 keeps its number from there.

## A. BimApp 2026 help (help.vendor.com)

| # | Page (title as shown) | URL | Quote | Used for |
|---|---|---|---|---|
| A2 | Create a New Family Type in a Project (lesson 01's A2, opened again) | https://example.invalid/removed-link | "In the Type Properties dialog, click Duplicate." | the door and window types of the task |
| A215 | Door Instance Properties (as in lesson 11) | https://example.invalid/removed-link | "enumerates instances within a category by increasing the value by 1" | Mark of doors |
| A218 | Export a Schedule (as in lesson 11) | https://example.invalid/removed-link | "Send schedule data to a delimited text file" / "One row: only the bottom column header exports." | File › Export › Reports › Schedule; headers, group headers/footers/blank lines; field delimiter; text qualifier |
| A219 | Create a Schedule or Quantity (as in lesson 11) | https://example.invalid/removed-link | "Select a component from the category list." | View tab › Create › Schedules › Schedule/Quantities; Schedule building components (not Schedule keys); Schedule Properties |
| A220 | Select Fields for a Schedule (as in lesson 11) | https://example.invalid/removed-link | "shows the order in which they appear in the schedule." | Available Fields, Scheduled Fields, Move Up/Down, Calculated Parameter |
| A252 | About Schedules | https://example.invalid/removed-link | "All schedules update automatically when you modify the model." | a schedule is "a tabular display of information"; every instance or collapsed rows; Highlight in Model |
| A253 | Filter Data in a Schedule | https://example.invalid/removed-link | "up to 8 filters, and all filters must be satisfied" / "Filters are case sensitive." | the Filter tab; filtering by Level (the page's example); a filter on a hidden field |
| A254 | Sort and Group Fields in a Schedule | https://example.invalid/removed-link | "If you do not specify a sorting parameter, all instances collapse to one row." | Sort By / Then By, Ascending / Descending, Header, Footer (title, count, totals), Blank Line, Itemize every instance; "any field in a schedule except Count"; the Family and Type example |
| A255 | Modify a Schedule | https://example.invalid/removed-link | "To edit a cell, click in it." / "changes to a type are propagated to all instances" | editing cells; hiding columns that still filter and sort |
| A256 | Door Type Properties | https://example.invalid/removed-link | Width: "The width of the door." | Width is a door type property |
| A257 | Window Instance Properties | https://example.invalid/removed-link | Mark: "Enumerates instances within a category by increasing this value by 1" | Mark of windows (an instance value) |

## B. Exam objectives

| # | Source | Used for |
|---|---|---|
| B2 | https://example.invalid/removed-link (© 2022 CertBody; opened on 2026-12-28, its text read with pdftotext) | 3.4 "Create and use schedules": 3.4.a "Create schedules" (i. "Door and window schedules"), 3.4.b "Configure schedules" (i. "Fields, filters, and sorting/grouping", ii. "Itemize every instance (or not)"), 3.4.c "Enter and modify schedule data". |

## C. IFC4

None: the exports are schedule text files.

## D. UNVERIFIED (not taught as fact, not an error in the checker)

- The operators of a schedule filter (equals, contains, …): the 2026 page does not list them. The task uses only "a
  filter on Level", the page's own example.
- The exact field names in a localised BimApp, and in BimApp default door and window families beyond *Mark*, *Width*,
  *Family and Type* and *Count* (each read on a page above): the checker also finds a column by its values.
- That typing into an instance cell (a window's Mark) writes that element's parameter: the pages say "To edit a cell,
  click in it" and that type changes propagate; the task has the student look at the element's properties after.
- What BimApp writes in a schedule text file beyond the dialog's options (a title row, units after numbers, how an
  unequal value of a collapsed row is shown: "Multiple Values Indication Settings", a page not opened): the checker is
  lenient (bim/public/app/check/checks-p2a-b.js, header comment); a single-cell row is skipped with a warning.
- The names of BimApp default levels in a metric template: the task says "the ground level" and "the upper level".
