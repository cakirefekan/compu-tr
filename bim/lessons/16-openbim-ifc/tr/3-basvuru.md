---
lesson: 16-openbim-ifc
kind: reference
lang: tr
title: "openBIM, IFC ve inceleyici: başvuru"
objectives: [K19.a, K19.b, K19.c]
terms: [ifc, spatial-structure, type, material, property-set, quantity-set]
minutes: 10
---

# openBIM, IFC ve inceleyici: başvuru

| Terim (İngilizcesi) | Ne demek |
|---|---|
| IFC (Industry Foundation Classes) | BIM verisini paylaşmak için açık, uluslararası standart; ISO 16739-1 |
| şema (schema), FILE_SCHEMA | dosyanın hangi IFC sürümüne göre yazıldığı: `IFC2X3`, `IFC4`, `IFC4X3_ADD2` |
| varlık (entity) | dosyadaki bir kayıt türü: `IfcWall`, `IfcPropertySet`, `IfcRelAggregates` |
| öznitelik (attribute) | bir varlığın sıralı değerlerinden biri: GlobalId, Name, ObjectPlacement… |
| GlobalId | her nesnenin 22 karakterlik, 128 bitlik kimliği; dışa aktarımdan dışa aktarıma aynı kalmalıdır |
| mekânsal yapı (spatial structure) | `IfcProject` › `IfcSite` › `IfcBuilding` › `IfcBuildingStorey` › `IfcSpace` |
| birleşme (aggregation) | bütün-parça ilişkisi (`IfcRelAggregates`): proje-arazi-bina-kat-mahal |
| içerme (containment) | elemanın bulunduğu kat ya da mekân (`IfcRelContainedInSpatialStructure`) |
| tip nesnesi (type object) | bütün örneklerin ortak bilgisi (`IfcWallType`…), örneklere `IfcRelDefinesByType` ile bağlanır |
| özellik seti (property set) | adı ve değeriyle özellikler (`IfcPropertySet`); tipe ya da örneğe; `Pset_` öneki standardın setleri içindir |
| miktar seti (quantity set) | ölçülerden türetilen değerler (`IfcElementQuantity`): uzunluk, alan, hacim |
| boşluk (opening) | bir elemanı oyan `IfcOpeningElement` (`IfcRelVoidsElement`); kapı onu doldurur (`IfcRelFillsElement`) |

## Sürümler (2026-12-30)

| Ad | FILE_SCHEMA | Durum |
|---|---|---|
| IFC 4.3.2.0 (IFC 4.3 ADD2) | `IFC4X3_ADD2` | buildingSMART'ın resmî belgesi; ISO'nun onayladığı sürüm. Yürürlükteki ISO baskısı ISO 16739-1:2024 |
| IFC4 ADD2 TC1 (4.0.2.1) | `IFC4` | buildingSMART belgesinde "Official release" |
| IFC2x3 TC1 | `IFC2X3` | daha eski bir IFC sürümü; inceleyici okur |

Aracımız IFC4 yazar; inceleyici üçünü de okur.

## İnceleyici

| Yer | Ne gösterir |
|---|---|
| **Yapı** | birleşme ve içermeyle kurulan ağaç; ağaca bağlı olmayanlar ayrıca |
| **Sayılar** | GlobalId'li her varlık türü ve sayısı |
| **Dosya** | başlık (FILE_DESCRIPTION, FILE_NAME, FILE_SCHEMA), birimler, kayıt sayısı |
| 3B | okunabilen gövde (Body) şekilleri: çekilmiş katılar (dikdörtgen, daire, serbest profil), üçgen ve çokgen yüz setleri, yüzlü katılar, eşlenmiş öğeler. Kesmeler ve boşluklar yapılmaz; yapılmadığı söylenir |
| sağ sütun | GlobalId, tip, malzeme, özellik ve miktar setleri, bulunduğu yer, boşluklar, öznitelikler, 3B'de nasıl çizildiği |

IFC belgelerinden kısa alıntılar ve adlar: © buildingSMART International Ltd., CC BY-ND 4.0. "IFC", "openBIM" ve
"buildingSMART" buildingSMART'ın ticari markalarıdır; burada yalnız neyi anlattığımızı söylemek için kullanılır.
