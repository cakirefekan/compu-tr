# Open sample files (test data only)

Third-party files used by the tests of the IFC inspector (bim/tests/ifcview.test.mjs, bench/ifcview.mjs) and kept for
the later openBIM lessons. They are test data: the tool does not ship them (nothing here is under bim/public), and the
lessons send students to the publisher's own repository instead. Each folder keeps its own SOURCE.md (where it came
from, the commit, the size and a hash of every file) and its licence files exactly as they were fetched.

| Folder | What | Owner | Licence | Changed? |
|---|---|---|---|---|
| ifc-samples/ | IFC 4 (ADD2 TC1) and IFC 4.3 (ADD2) sample models: Simple-Scene (architecture, structure, building services) and five small reference-view files | © buildingSMART International Ltd. | CC BY 4.0 (ifc-samples/LICENSE) | Yes, the header only: see below |
| ids/Tests/ | the official IDS test cases (pairs of .ids and .ifc) | © buildingSMART International Ltd. | CC BY-SA 4.0 (ids/LICENSE.md, ids/LICENSES/CC-BY-SA-4.0.txt) | No: unmodified |
| ids/Schema/ | ids.xsd | © buildingSMART International Ltd. | CC BY-ND 4.0 (ids/LICENSES/CC-BY-ND-4.0.txt) | No: unmodified, never to be modified |

Source repositories: github.com/buildingSMART/Certification-datasets (formerly Sample-Test-Files) and
github.com/buildingSMART/IDS, at the commits named in each SOURCE.md.

## Changes made to the CC BY 4.0 files

CC BY 4.0 allows changes when they are indicated. The names of the programs and companies that wrote the files were
replaced with neutral text, because the BIM path names no program or maker (bim/tests/brand.test.mjs; the user's rule):

- the six Simple-Scene files: FILE_NAME's preprocessor_version and originating_system, and the IFCAPPLICATION name
  fields (2026-12-29; also written in ifc-samples/SOURCE.md);
- the reference-view files basin-tessellation.ifc, tessellation-with-individual-colors.ifc,
  column-straight-rectangle-tessellation.ifc and wall-with-opening-and-window.ifc (2026-12-30): the same FILE_NAME
  fields, the IFCAPPLICATION name fields, and the name of the writing company in IFCORGANIZATION and in one
  IFCPOSTALADDRESS. Persons named as authors were left as they are (they are the credit).

Nothing else was changed. ifc-samples/SOURCE.md lists every file with its hash as fetched and, for the ten changed
files, its hash as kept here.

## The CC BY-SA 4.0 and CC BY-ND 4.0 files

They are kept unmodified and are used as test data only. The IDS test files carry, in their headers, the name of the
open-source toolkit that wrote them; it is not a commercial program, and these files may not be edited here, so it was
left as written (bim/tests/brand.test.mjs scans for the commercial names and passes on them). Anything derived from the
CC BY-SA files must be shared under the same licence; the CC BY-ND schema may be used, not changed.

## Not copied

The BCF-XML 2.1 and 3.0 test cases (CC BY-ND 4.0) are not here: inside their zipped markup they name several commercial
BIM programs and companies, and a CC BY-ND file may not be cleaned. They stay outside the repository until the user
decides.

"IFC", "IDS", "BCF", "openBIM" and "buildingSMART" are trademarks of buildingSMART International; they are used here
only to say what the files are.
