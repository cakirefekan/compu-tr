# Source

https://github.com/buildingSMART/Certification-datasets at commit 5030f652e85d3e679b392fcb38bfa3328d6d9f79, fetched 2026-12-29. Ten of the eleven .ifc files were changed in their headers only (see Changes); tessellated-item.ifc and LICENSE are unmodified.

(c) buildingSMART International Ltd. Licence: CC BY 4.0 (see the licence file in this folder).

| path | bytes as fetched | sha256 (16) as fetched | sha256 (16) as kept here |
|---|---|---|---|
| IFC 4.0.2.1 (IFC 4 ADD2 TC1)/ISO Spec - ReferenceView_V1.2/basin-tessellation.ifc | 12131 | 7278769ec5ef35d3 | 2d15b8d2809b4d76 |
| IFC 4.0.2.1 (IFC 4 ADD2 TC1)/ISO Spec - ReferenceView_V1.2/column-straight-rectangle-tessellation.ifc | 4594 | 58bb9b2cae96edf2 | 58f06523ccb6a708 |
| IFC 4.0.2.1 (IFC 4 ADD2 TC1)/ISO Spec - ReferenceView_V1.2/tessellated-item.ifc | 5199 | 758974f7d558f11b | same (unmodified) |
| IFC 4.0.2.1 (IFC 4 ADD2 TC1)/ISO Spec - ReferenceView_V1.2/tessellation-with-individual-colors.ifc | 2593 | 3ab1290207d8538d | 50455f3479360b95 |
| IFC 4.0.2.1 (IFC 4 ADD2 TC1)/ISO Spec - ReferenceView_V1.2/wall-with-opening-and-window.ifc | 12492 | 73b0e45d931d5dc1 | b2771534adf3d661 |
| IFC 4.0.2.1 (IFC 4 ADD2 TC1)/Simple-Scene/Building-Architecture.ifc | 142325 | 8790a1e193e82b8e | e851dd26d5d66c79 |
| IFC 4.0.2.1 (IFC 4 ADD2 TC1)/Simple-Scene/Building-Hvac.ifc | 111375 | 2c17ecad2b0fbd33 | 39403def10c965a7 |
| IFC 4.0.2.1 (IFC 4 ADD2 TC1)/Simple-Scene/Building-Structural.ifc | 185185 | 903b5a005901397a | c3e6b6287f983d9b |
| IFC 4.3.2.0 (IFC 4.3 ADD2)/Simple-Scene/Building-Architecture.ifc | 141965 | 96e7103812b15b65 | 8fa33849636019eb |
| IFC 4.3.2.0 (IFC 4.3 ADD2)/Simple-Scene/Building-Hvac.ifc | 111304 | 22891586f153793d | 4b1e1650a718bee7 |
| IFC 4.3.2.0 (IFC 4.3 ADD2)/Simple-Scene/Building-Structural.ifc | 185139 | db64895488aad4ea | 9104737fdf46322b |
| LICENSE | 317 | 3e20c50b6edfdb4b | same (unmodified) |

## Changes

CC BY 4.0 allows changes when they are indicated. The names of the programs and companies that wrote the files were
replaced with neutral text (the BIM path names no program or maker):

- the six Simple-Scene files (2026-12-29): the FILE_NAME header fields preprocessor_version and originating_system and
  the IFCAPPLICATION name fields;
- basin-tessellation.ifc, column-straight-rectangle-tessellation.ifc, tessellation-with-individual-colors.ifc and
  wall-with-opening-and-window.ifc (2026-12-30): the same FILE_NAME fields, the IFCAPPLICATION name fields, and the
  name of the writing company in IFCORGANIZATION and in one IFCPOSTALADDRESS. Persons named as authors were left as
  they are.

Nothing else was changed: no geometry, no property, no GlobalId. The "as fetched" hashes are those recorded when the
files were fetched; the files as published are at the commit named above.
