---
lesson: 05-columns-edit
kind: mirror-task
lang: tr
title: "Ayna görevi: aynı kolon düzeni BimApp, sonra IFC4"
objectives: [2.4.a, 2.4.b, 1.5.c, 1.8.a]
minutes: 45
tool: BimApp
checker: bim/public/app/check/checks-b.js (MIRROR_05; expect.json)
---

# Ayna görevi: aynı kolon düzeni BimApp, sonra IFC4

Öğreticideki (1-ogretici.md) aks düzenini ve altı kolonu gerçek BimApp kurun ve IFC4 olarak dışa aktarın.
Denetleyici neyin uyuştuğunu, uyuşmayanın olası nedenini söyler.

Her adım ne yapılacağını ve BimApp nasıl davrandığını söyler, ayrıntı için Vendor yardım sayfasını verir (BimApp
2026 yardımı, 28 Aralık 2026'da açıldı; sources.md). Bu ders Vendor bağımsızdır; BimApp, Vendor ticari
markasıdır. BimApp erişiminiz yoksa bu görevi atlayın: sorular (questions.json) yazılımsız cevaplanır.

## Hedef model

| | |
|---|---|
| Kat seviyeleri | iki kat: ±0,00 ve +3,00 m (ders 01'in ayna görevindeki gibi) |
| Akslar | 1, 2, 3 (düşey, 5 m arayla), A ve B (yatay, 6 m arayla) |
| Kolon tipi | `L05-COL` adlı, 40 × 40 cm bir mimari kolon tipi |
| Kolonlar | bu tipte 6 kolon, her kesişimde bir tane, ±0,00'dan +3,00'e |
| Dönüş | B/3'teki kolon merkezi çevresinde 45° dönük; ötekiler dönük değil |

## Adımlar

1. **Proje, seviyeler, akslar.** Metrik bir şablondan başlayın; iki katı kurun ve beş aksı ders 01'in ayna görevindeki
   gibi (1–3. adımlar), bu aralıklarla çizin. Yatay aksların adlarını `A` ve `B` yapın.

2. **Bir kolon ailesi.** *Column: Architectural*'ı seçin (Architecture sekmesi › Build › Column). Tip seçicide
   dikdörtgen bir mimari kolon yoksa bir tane yükleyin: Insert sekmesi › *Load Family*, kitaplığın kolonlar
   kategorisi, dikdörtgen bir kolon ailesi. Sonra "The family type is now available to place in the project."
   Load Families: https://example.invalid/removed-link
   About the Different Kinds of Families: https://example.invalid/removed-link

3. **Tip.** *Edit Type*, *Duplicate*, ad `L05-COL`. Kesiti ailenin genişlik ve derinlik parametrelerinde 40 × 40 cm
   yapın (adları aileye göre değişir: *Type Properties* penceresine bakın).

4. **İlk kolon.** ±0,00 seviyesinin planında, *Column: Architectural* ve `L05-COL` tipiyle: seçenek çubuğunda üstü
   +3,00 seviyesine verin (*Height*, sonra seviye), *Room Bounding* açık kalsın ve A/1 kesişimine tıklayın. Plan
   görünümünde kolonun tabanı görünümün seviyesidir. Özelliklerine bakın: *Base Level*, *Base Offset*, *Top Level*,
   *Top Offset*, *Room Bounding*, *Moves With Grids*.
   Architectural Columns: https://example.invalid/removed-link
   Add a Column: https://example.invalid/removed-link
   Architectural Column Instance Properties: https://example.invalid/removed-link

5. **Kopyala.** Kolonu seçin, *Copy*, bağlamsal sekmede *Multiple*'ı seçin. Kolonun merkezine tıklayın, A aksı
   boyunca gidip `5000` mm (ya da projenizin birimiyle `500` cm) yazın, Enter; üçüncüsü için yeniden. Esc. Sonra A
   sırasının üç kolonunu seçin, *Copy* (*Multiple* olmadan) ve onları 6 m öteye, B aksına koyun.
   About Copying Elements: https://example.invalid/removed-link
   Copy Elements with the Copy Tool: https://example.invalid/removed-link

6. **Döndür.** B/3'teki kolonu seçin, *Rotate*. Dönme merkezi seçimin ortasında, burada kolonun merkezinde gösterilir.
   *Angle* seçeneğini kullanıp `45` yazın, Enter (ya da bir başlangıç ışınına tıklayıp açıyı yazın).
   Rotate Elements: https://example.invalid/removed-link

7. **Taşı, sonra geri al.** A/2'deki kolonu seçin, *Move*, bir başlangıç noktasına tıklayın, sağa gidip 1 m yazın,
   Enter. Kesişimden ayrıldığını görün; sonra taşımayı geri alın (Ctrl+Z). (*Constrain*'i deneyin: hareket elemana yatay ya
   da düşey kalır.) Sonra 3 aksını seçip 1 m sağa taşıyın: üstündeki kolonlar onunla gelir, çünkü *Moves With Grids*
   işaretlidir (aks çizgileri taşınınca kolonlar da taşınır). Bu taşımayı da geri alın.
   Move Elements with the Move Tool: https://example.invalid/removed-link
   Undo an Action: https://example.invalid/removed-link
   Architectural Column Instance Properties: https://example.invalid/removed-link

8. **Sistem mi, yüklenebilir mi (denetlenmez: IFC dosyası bunu göstermez).** Project Browser'da *Families*'i açın:
   yüklediğiniz kolon ailesi tipleriyle oradadır, `L05-COL` de aralarında. Yüklenebilir bir ailedir: bu aileler dış
   RFA dosyalarında yapılır. Duvarlar bir sistem ailesidir: projeye dış dosyalardan yüklenmez; *Load Family* size
   duvar ailesi vermez. Yerinde (in-place) aile projede tek, kendine özgü bir parça için yapılır; burada gerekmez.
   About the Different Kinds of Families: https://example.invalid/removed-link
   Load Families: https://example.invalid/removed-link

9. **IFC4 dışa aktarın.** *File › Export › IFC*, dosya `L05-<adınız>.ifc`, ayar **IFC4 Design Transfer View**
   (seçenek değiştirecekseniz onun bir kopyası ya da oturum içi ayar), *Export IFC common property sets* açık. Dosya
   türü düz *IFC*.
   Export a Model to IFC: https://example.invalid/removed-link
   IFC Export Setup Options: https://example.invalid/removed-link

10. **Denetleyin.** Aracın denetim sayfasını açın (bim.compu.tr'de `app/check/?lesson=05`), 05. dersin seçili
   olduğuna bakın ve dosyanızı seçin ya da bırakın; ya da depoda `node bim/lessons/05-columns-edit/check.mjs L05-adiniz.ifc`.
   Dosya bilgisayarınızdan çıkmaz. Uyarılar (!) görevi geçmenize engel değildir.

## Denetleyici neye bakar

| Denetim | Geçmek için | Geçmiyorsa olası neden |
|---|---|---|
| Şema | IFC4 | başka bir IFC sürümü seçildi |
| Kolonlar | adında `L05-COL` geçen tipte 6 IfcColumn | tip çoğaltılmadı ya da adı verilmedi; bir kopya iki kez yapıldı |
| Düzen | kolonların birbirine uzaklıkları 5 m × 6 m'lik bir aks düzenininki (±2 cm) | bir kopya kesişimden kaydı; bir uzaklık yanlış yazıldı |
| Dönüş (uyarı) | tam bir kolon ötekilere göre 45° (90°'lik katlar dışında) dönük | 6. adım atlandı; açı yanlış yazıldı |
| Kesit (uyarı) | 40 × 40 cm | tipin genişliği ve derinliği değiştirilmedi |
| Yükseklik (uyarı) | 300 cm | üst kısıt +3,00 seviyesine verilmedi |
| Akslar (uyarı) | dışa aktarma aksları yazıyorsa dosyada 1, 2, 3, A, B aksları | adlar değiştirilmedi; dışa aktarma aksları yazmıyor |

Yerler, dönüşler ve yükseklikler her kolonun gövdesinden (yerleşim ve kesit) okunur. BimApp kolon gövdesini nasıl
yazdığı bir sayfada doğrulanmadı (sources.md D): dönüş, kesit ve yükseklik uyarıdır, düzen de yerler okunamazsa
uyarıya döner.
