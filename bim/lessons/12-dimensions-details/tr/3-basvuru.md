---
lesson: 12-dimensions-details
kind: reference
lang: tr
title: "Başvuru: ölçü türleri, kısıtlar, ölçü tipleri, uzatma çizgileri, ayrıntı öğeleri"
objectives: [K15.a, K15.b, K15.c, K15.d, K17]
terms: [dimension, dimension-type, witness-line, equality, dimension-lock, detail-line, filled-region, masking-region, detail-component, insulation]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: ölçü türleri, kısıtlar, ölçü tipleri, uzatma çizgileri, ayrıntı öğeleri

Araçtaki adlar şartnamenindir (bim/docs/p2a-spec.md §2.3, §5.3, §5.4).

## Ölçü türleri

| Tür | Başvurular | Değer |
|---|---|---|
| hizalı | 2 ya da daha çok paralel çizgi (duvar ekseni, yüzleri, çekirdek yüzleri; akslar; çizgiler) ya da nokta | normalleri boyunca uzaklık, her parça için |
| yatay-dikey | 2 ya da daha çok nokta | görünümün yatay ya da düşey uzaklığı |
| açı | ortak bir noktadan geçen 2 çizgi | derece |
| yarıçap | 1 yay ya da daire | yarıçap |
| çap | 1 yay ya da daire | çap, Ø ile |

Yay uzunluğu ölçüleri araçta yok.

## Kısıtlar

| | Yapan | Korunduğu durum | Kaldıran |
|---|---|---|---|
| kilit | bir parçanın altındaki kilit | bağlı bir eleman kayar: öteki onunla kayar | kilide tıklamak; ölçüyü silmek (sorar) |
| EQ | 3 ya da daha çok başvurulu bir dizinin EQ işareti | herhangi bir başvuru kayar: içtekiler ilk ile son arasına eşit dağılır | EQ'ya tıklamak (eğik çizgili); ölçüyü silmek (sorar) |

Bir elemanı iki ayrı biçimde kaydıracak bir değişiklik reddedilir ve hiçbir şey değişmez (şartname §5.3). Kısıtlar görünüme özgü değildir: bir görünümde yapılan kilit her görünümde geçerlidir.

## Ölçü tipi ("Ölçü" sistem ailesi)

| Parametre | Değerler |
|---|---|
| tick | ok, eğik çizgi, nokta |
| weight | 1–8 |
| extension | kâğıtta mm, ok ucunun ötesinde |
| textSize | kâğıtta mm |
| font | sans, serif, mono |
| digits, unit | 0–3; proje, m, cm, mm |
| eqText | "EQ" |

## Uzatma çizgileri

| İş | Araç |
|---|---|
| başvuru eklemek | **Uzatma çizgileri** › **Ekle** |
| başvuru kaldırmak | **Uzatma çizgileri** › **Sil** |
| başka bir eleman | **Uzatma çizgileri** › **Taşı** ya da uzatma çizgisinin ortasındaki daireyi başka bir başvuruya sürükleyin |
| duvarın ekseni ya da yüzü | uzatma çizgisi taşınırken Tab ya da dairesine tıklamak: eksen → iç yüz → dış yüz (özelliklerde **çevir** de) |
| yazının yeri | bir parçanın yazısının altındaki kareyi sürükleyin; özelliklerde **Ölçü yazılarını yerine koy**; ok çizgisi çizilmez |


## Ayrıntı öğeleri (hepsi bir görünüme aittir)

| Öğe | Tipin değerleri | Örnek |
|---|---|---|
| Çizgi | weight, dash, renk (tipler İnce, Orta, Kalın, Kesikli) | bir doğru, yay ya da daire |
| Taralı alan | desen (dolu, diyagonal, çapraz, nokta, yok), masking, weight, renk | kapalı ilmekler; alan (salt okunur) |
| Örtü | (tek tip: desensiz, örten) | kapalı ilmekler |
| Ayrıntı bileşeni | genişlik, derinlik (cm: model boyu) | bir nokta ve dönme, ya da iki nokta |
| Yalıtım | | yol, genişlik (cm), bulge (1/x) |

Ayrıntı öğeleri modelle ölçeklenir; yazı ve ölçü rakamları kâğıttaki boylarını korur.
