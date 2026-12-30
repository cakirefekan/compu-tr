---
lesson: 12-dimensions-details
kind: how-to
lang: tr
title: "Nasıl yapılır: ölçüler, kilit ve EQ, ölçü tipleri, uzatma çizgileri, ayrıntı öğeleri"
objectives: [K15.a, K15.b, K15.c, K15.d, K17]
terms: [dimension, dimension-type, witness-line, equality, dimension-lock, detail-line, filled-region, masking-region, detail-component, insulation]
minutes: 10
tool: bim.compu.tr
---

# Nasıl yapılır: ölçüler, kilit ve EQ, ölçü tipleri, uzatma çizgileri, ayrıntı öğeleri

Kısa tarifler; neden 4-aciklama.md'de, her parametre 3-basvuru.md'de. Araçlar her 2B görünümün açıklama
grubundadır.

## Duvarlar arasında ölçü

**Ölçü ▸ hizalı** › her duvara tıklayın (eksen, yüz ya da çekirdek yüzü için Tab) › çizginin yerine tıklayın. İkiden
çok duvar, her aralık için bir parçası olan tek bir dizi yapar.

## Görünümün yatayı ya da düşeyi boyunca ölçü

**Ölçü ▸ doğrusal** › iki başvuru › yerleştirin. Başvuruları hangisine dikse yatay ya da düşey boyunca ölçer.

## Bir açıyı, yarıçapı, çapı ölçün

**Ölçü ▸ açı** › paralel olmayan iki çizgi › yayın yerine tıklayın. **Ölçü ▸ dairesel** ya da **çap** › bir yaya ya da
daireye tıklayın (daire ya da yay kipinde çizgiler, ya da yuvarlak bir kolon) › yerleştirin.

## Bir uzaklığı yazarak bir elemanı kaydırın

Ölçüyü seçin › özellikleri › parçanın değeri: iki elemanından hangisinin kayacağını seçin › yazın › Enter. O eleman
kayar; kilitli bir parçanın üstüne yazılamaz.

## Bir aralığı koruyun

Ölçüyü seçin › özellikleri › parçada **kilit**'i işaretleyin. Açmak için kaldırın.

## Bir dizinin aralıklarını eşitleyin

Üç ya da daha çok başvurulu bir diziyi seçin › **Eşit aralık (EQ)**'yu işaretleyin. Eşitliği kaldırmak için
kaldırın.

## Kilit ya da EQ taşıyan bir ölçüyü silin

Seçin › Delete › araç sorar › **Tamam** ölçüyü ve kısıtını kaldırır; **Vazgeç** ikisini de tutar.

## Ölçülerin görünüşünü değiştirin

Birini seçin › **Tipi düzenle…** › **Çoğalt** › **Çentik**, **Çizgi kalınlığı**, **Uzatma çizgisi taşması (mm)**,
**Yazı boyu (mm)**, **Yazı tipi**, **Ondalık basamak**, **Birim** › **Uygula** › tipi öteki ölçülere **Tip**'te verin.

## Bir ölçünün başvurularını değiştirin

Seçin › **Uzatma çizgileri ▸ ekle** (yeni bir elemana tıklayın), **Uzatma çizgileri ▸ sil** (bir uzatma çizgisine
tıklayın) ya da **Uzatma çizgileri ▸ taşı** (bir uzatma çizgisine, sonra başka bir elemana tıklayın). O tıklamadan önce
Tab, bir duvarın eksenini ya da yüzlerinden birini seçer.

## Bir ayrıntı çizin

Bir çizim görünümünde (ya da herhangi bir 2B görünümde): **Çizgi** (bir çizgi biçimi tipi), **Taralı alan** (kapalı
bir ilmek; bir tarama tipi), **Örtü alanı** (altındakini gizleyen kapalı bir ilmek), **Ayrıntı bileşeni** (yüklenmiş bir 2B
aile; noktaya ya da çizgiye dayalı), **Yalıtım** (iki nokta; araç seçeneklerinde **Genişlik** ve **Kabarma 1/x**).
