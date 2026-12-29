---
lesson: 12-dimensions-details
kind: reference
lang: tr
title: "Başvuru: ölçü türleri, kısıtlar, ölçü tipleri, uzatma çizgileri, ayrıntı öğeleri"
objectives: [3.3.a, 3.3.b, 3.3.c, 3.3.d, 3.5]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: ölçü türleri, kısıtlar, ölçü tipleri, uzatma çizgileri, ayrıntı öğeleri

Araçtaki adlar şartnamenindir (bim/docs/p2a-spec.md §2.3, §5.3, §5.4); son sütun BimApp 2026 yardımınınkidir
(sources.md A221–A251).

## Ölçü türleri

| Tür | Başvurular | Değer | BimApp |
|---|---|---|---|
| hizalı | 2 ya da daha çok paralel çizgi (duvar ekseni, yüzleri, çekirdek yüzleri; akslar; çizgiler) ya da nokta | normalleri boyunca uzaklık, her parça için | *Aligned* (A223) |
| yatay-dikey | 2 ya da daha çok nokta | görünümün yatay ya da düşey uzaklığı | *Linear* (A224) |
| açı | ortak bir noktadan geçen 2 çizgi | derece | *Angular* (A225) |
| yarıçap | 1 yay ya da daire | yarıçap | *Radial* (A226) |
| çap | 1 yay ya da daire | çap, Ø ile | *Diameter* (A227) |

Yay uzunluğu ölçüleri araçta yok (BimApp var, A221).

## Kısıtlar

| | Yapan | Korunduğu durum | Kaldıran |
|---|---|---|---|
| kilit | bir parçanın altındaki kilit | bağlı bir eleman kayar: öteki onunla kayar | kilide tıklamak; ölçüyü silmek (sorar) |
| EQ | 3 ya da daha çok başvurulu bir dizinin EQ işareti | herhangi bir başvuru kayar: içtekiler ilk ile son arasına eşit dağılır | EQ'ya tıklamak (eğik çizgili); ölçüyü silmek (sorar) |

Bir elemanı iki ayrı biçimde kaydıracak bir değişiklik reddedilir ve hiçbir şey değişmez (şartname §5.3, bizim
kuralımız). BimApp kısıtlar "non-view specific elements"tir (A234) ve bir çatışma hataya yol açar.

## Ölçü tipi ("Ölçü" sistem ailesi)

| Parametre | Değerler | BimApp |
|---|---|---|
| tick | ok, eğik çizgi, nokta | *Tick Mark* |
| weight | 1–8 | *Line Weight* |
| extension | kâğıtta mm, ok ucunun ötesinde | *Witness Line Extension* |
| textSize | kâğıtta mm | *Text Size* |
| font | sans, serif, mono | *Text Font* |
| digits, unit | 0–3; proje, m, cm, mm | *Units Format* |
| eqText | "EQ" | *Equality Text* |

## Uzatma çizgileri

| İş | Araç | BimApp |
|---|---|---|
| başvuru eklemek | **Uzatma çizgileri** › **Ekle** | *Edit Witness Lines* (A238) |
| başvuru kaldırmak | **Uzatma çizgileri** › **Sil** | *Delete Witness Line* (A240) |
| başka bir eleman | **Uzatma çizgileri** › **Taşı** ya da uzatma çizgisinin ortasındaki daireyi başka bir başvuruya sürükleyin | *Move Witness Line*; denetimi sürüklemek (A239) |
| duvarın ekseni ya da yüzü | uzatma çizgisi taşınırken Tab ya da dairesine tıklamak: eksen → iç yüz → dış yüz (özelliklerde **çevir** de) | denetime sol tık (A239) |
| yazının yeri | bir parçanın yazısının altındaki kareyi sürükleyin; özelliklerde **Ölçü yazılarını yerine koy**; gösterge çizgisi çizilmez | yazının altındaki tutamağı sürükleyin; *Reset Dimension Text Position* (A290) |

BimApp (A239, 2026 sayfası): "Drag the witness line to the element to be referenced."; bir duvarın uzatma çizgisi
denetimine sol tık "toggles the reference point among the centerline, the interior face, and the exterior face"
(eksen, iç yüz ve dış yüz arasında geçer). Ölçü yazısı (A290): yazının altındaki mavi tutamakla "drag the text to a new location."; geri koymak için "Click Reset Dimension Text Position."

## Ayrıntı öğeleri (hepsi bir görünüme aittir)

| Öğe | Tip parametreleri | Örnek | BimApp |
|---|---|---|---|
| Çizgi | weight, dash, renk (tipler İnce, Orta, Kalın, Kesikli) | bir doğru, yay ya da daire | *Detail Line* (A242) |
| Taralı alan | desen (dolu, diyagonal, çapraz, nokta, yok), masking, weight, renk | kapalı ilmekler; alan (salt okunur) | *Filled Region* (A243, A244) |
| Örtü | (tek tip: desensiz, örten) | kapalı ilmekler | *Masking Region* (A245) |
| Ayrıntı bileşeni | genişlik, derinlik (cm: model boyu) | bir nokta ve dönme, ya da iki nokta | *Detail Component* (A246, A247) |
| Yalıtım | | yol, genişlik (cm), bulge (1/x) | *Insulation* (A248) |

Ayrıntı öğeleri modelle ölçeklenir; yazı ve ölçü rakamları kâğıttaki boylarını korur.
