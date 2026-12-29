---
lesson: 08-modify-tools
kind: mirror-task
lang: tr
title: "Ayna görevi: aynı düzenlemeler BimApp, sonra IFC4"
objectives: [1.8.b, 1.8.c, 1.8.d, 1.8.e, 1.8.f, 1.8.g, 1.8.h]
minutes: 60
tool: BimApp
export: ifc
check: auto
checker: bim/public/app/check/checks-p2a-a.js (MIRROR_08; expect.json)
---

# Ayna görevi: aynı düzenlemeler BimApp, sonra IFC4

Öğreticinin modelini (1-ogretici.md) gerçek BimApp, BimApp düzenleme araçlarıyla kurun ve IFC4 olarak dışa
aktarın. Denetleyici dosyadaki duvarları ve kolonları ölçer; neyin uyuşmadığını ve büyük olasılıkla nedenini söyler.

Her adım ne yapılacağını ve BimApp nasıl davrandığını, ayrıntılar için Vendor yardım sayfasıyla söyler (BimApp
2026 yardımı, 28 Aralık 2026'da açıldı; sources.md). Bu ders Vendor bağımsızdır; BimApp, Vendor ticari
markasıdır. BimApp erişiminiz yoksa bu görevi atlayın: sorular (questions.json) yazılımsız cevaplanır.

Konumlar cm cinsinden orta çizgilerdir, 1 ve A akslarının köşesinden ölçülür. Duvarları konum çizgisi duvar ortasında
olacak biçimde çizin.

## Hedef model

| | |
|---|---|
| Katlar | iki kat: ±0,00 ve +3,00 m |
| Akslar | x = 0, 5, 10 m'de 1, 2, 3; y = 0, 6 m'de A, B |
| Duvar tipi | `L08-WALL` adlı bir temel duvar tipi (kalınlık serbest) |
| Dikdörtgen | akslar boyunca, köşelerde buluşan dört duvar; alttaki 2 cm aralıkla, sağdaki ortasından bölünmüş |
| İç duvarlar | 2 aksında A duvarından B duvarına bir duvar; onun 2 m sağında, y = 1,5 m'den B duvarına bir kopya |
| Aynalanan kanat | 30° dönük bir `L08-MIR` kolonu ve 3 m'lik bir kol duvarı, y = 3 m'ye göre aynalanmış |
| Diziler | 3 m arayla 5 `L08-LIN` kolonu; 2 m yarıçaplı bir çemberde 6 `L08-RAD` kolonu |
| Ölçeklenen duvar | 3 m'lik bir duvar başlangıcına göre 2 kat ölçeklenmiş: 6 m |
| Üst kat | iki iç duvar +3,00 katına aynı plan konumunda yapıştırılmış |

## Adımlar

1. **Proje, katlar, akslar, duvar tipi.** Metrik bir şablon; ±0,00 ve +3,00'da katlar; beş aks (ders 05'in ayna
   görevi, adım 1). Bir temel duvar seçin, *Edit Type*, *Duplicate*, ad `L08-WALL`. Taban kısıtı ±0,00 katı, üst kısıtı
   +3,00 katı.

2. **Köşeye kırp/uzat.** Dikdörtgenin dört duvarını köşelerden 50 cm önce duracak biçimde çizin (öğretici adım 2).
   *Trim/Extend to Corner* (Modify sekmesi); her köşe için iki duvara tıklayın, "make sure you click the part of the
   element to be retained."
   Trim and Extend Elements: https://example.invalid/removed-link

3. **Hizala.** İç duvarı (480, 150)'den (480, 450)'ye çizin. *Align*: önce "Select the reference element (the element
   to align other elements to)": 2 aksı; sonra duvarın orta çizgisi (*Prefer* seçeneği duvar orta çizgilerini seçer).
   Duvar 2 aksına oturur. *Lock*'u bir kez deneyin (denetlenmez: IFC dosyası onu göstermez).
   Align Elements: https://example.invalid/removed-link

4. **Ötele, sonra tek ve çok elemana kırp/uzat.** İç duvarı seçin, *Offset*, *Numerical*, Offset `2000` mm (artı bir
   değer), Options Bar'da *Copy* açık, imleç duvarın sağında, tıklayın. Sonra *Trim/Extend Multiple Elements*: sınır
   olarak üst duvar, sonra iç duvar ve kopyası. Sonra *Trim/Extend Single Element*: alt duvar, sonra yalnız iç duvar.
   Kopyanın alt ucu y = 1,5 m'de kalır.
   Move or Copy Elements with the Offset Tool: https://example.invalid/removed-link

5. **Aynala.** Bir mimari kolon tipini `L08-MIR` olarak çoğaltın; (1250, 150)'ye bir tane koyup 30° döndürün (ders 05).
   Binaya birleşmeyen bir kol duvarı (1100, 100) → (1400, 100) çizin. İkisini seçin, *Mirror - Draw Axis*, ekseni
   (1100, 300)'den (1400, 300)'e çizin, *Copy* seçili kalsın (yalnız taşımak isterseniz kaldırın). Tıklamadan önce
   *Copy*'ye bakın: "Settings used for tools from the Modify tab of the ribbon are remembered" (oturumlar arasında)
   (Modify araçlarının ayarları oturumlar arasında hatırlanır), yani son seçimi, belki başkasınınkini gösterir. Ya da y = 3 m'ye bir
   reference plane çizip *Mirror - Pick Axis* kullanın: "pick only a line or a reference plane that the cursor can snap
   to."
   Mirror Elements: https://example.invalid/removed-link
   Remember Modify Tools Settings: https://example.invalid/removed-link

6. **Böl.** *Split Element*: sağ duvara y = 3 m'de tıklayın. *Split with Gap*: Options Bar'da *Joint Gap*'i 20 mm
   yapın, alt duvara x = 2,5 m'de tıklayın. "The element splits into 2 independent elements."
   About Splitting Elements: https://example.invalid/removed-link
   Split Elements with a Defined Gap: https://example.invalid/removed-link

7. **Diziler.** `L08-LIN` ve `L08-RAD` kolon tiplerini çoğaltın. (0, −200)'e bir `L08-LIN` kolonu koyun; seçin,
   *Array*, *Linear*, *Group And Associate*'i kaldırın, *Move To: 2nd*, beş kolon verecek bir Number; ortasına
   tıklayın, sağa gidip 3000 mm yazın, Enter. Kolonları sayın: toplam 5 olmalı (Number "Specifies the total number of
   copies (of the selected elements) in the array."; ilk elemanın dahil olup olmadığını kendiniz görün, gerekirse geri
   alın). (−300, 300)'e bir `L08-RAD` kolonu koyun; *Array*, *Radial*, dönme merkezini (−500, 300)'e sürükleyin,
   Angle 60, *Move To: 2nd*, toplam altı kolon.
   Create a Linear Array: https://example.invalid/removed-link
   Create a Radial Array: https://example.invalid/removed-link

8. **Ölçekle.** (200, 900) → (500, 900) bir duvar çizin. Seçin, *Scale*, *Numerical*, scale factor 2, merkez olarak
   başlangıç noktasına tıklayın: "the element increases to be twice its original size."
   About Resizing and Scaling Elements: https://example.invalid/removed-link
   Scale Numerically: https://example.invalid/removed-link

9. **Sabitle (denetlenmez: IFC dosyası sabitlemeyi taşımaz).** Sol duvarı seçin, *Pin*. Taşımayı deneyin ("When you
   pin a modeling element, it cannot be moved."), silmeyi deneyip uyarıyı okuyun, sonra vazgeçin.
   Use Pins to Lock Elements in Place: https://example.invalid/removed-link

10. **Seçili katlara hizalı yapıştır.** İki iç duvarı seçin, *Copy to Clipboard*, sonra *Paste* › *Aligned to Selected
    Levels*, +3,00 katını adıyla seçin.
    Paste Aligned Elements: https://example.invalid/removed-link

11. **IFC4 dışa aktarın.** *File › Export › IFC*, dosya `L08-<adınız>.ifc`, ayar **IFC4 Design Transfer View**, düz
    *IFC* dosya türü.
    Export a Model to IFC: https://example.invalid/removed-link

12. **Denetleyin.** Aracın denetim sayfası, `app/check/?lesson=08`, ya da `node bim/lessons/08-modify-tools/check.mjs
    L08-adiniz.ifc tr`. Dosya bilgisayarınızdan çıkmaz. Uyarılar (!) görevi geçmenize engel değildir.

## Denetleyicinin baktıkları

| Denetim | Geçmek için | Geçmiyorsa büyük olasılıkla |
|---|---|---|
| Şema, katlar | IFC4; ±0,00 ve +3,00'da katlar | başka bir IFC sürümü; bir kat seviyesi kat değil |
| Duvar tipi | adında `L08-WALL` geçen bir tipten duvarlar | tip çoğaltılmamış ya da adı değişmemiş |
| Kat başına duvar | alt katta 11, üstte 2 | bir bölme ya da kopya eksik; aynı kata yapıştırılmış |
| Köşeler | dört kenar köşelerde buluşur (birleşimde ±15 cm) | bir köşe kırpılmamış/uzatılmamış; yanlış parçaya tıklanmış |
| İç duvar | 2 aksında, A duvarından B duvarına | hizalanmamış; iki duvara uzatılmamış |
| Ötelenmiş kopya | 2 m sağda, y = 1,5 m'den B duvarına | yanlış yana ötelenmiş; kopyala kapalı; uzatılmamış |
| Aralık, bölme | alt duvar 2 cm arayla iki parça; sağ duvar birbirine değen iki parça | aralık değeri; istenmediği yerde aralıklı bölme |
| Ayna | iki `L08-MIR` kolonu ve iki 3 m'lik kol y = 3 m'ye göre simetrik; dönüşler 90'a göre 30° ve 60° (uyarı) | eksen başka yerde; aynalanmak yerine kopyalanmış |
| Diziler | bir doğruda 3 m arayla 5 `L08-LIN`; merkezlerinden 2 m uzakta, 60° arayla 6 `L08-RAD` | Number; dönme merkezi taşınmamış |
| Ölçeklenen | binanın üstündeki duvar 6 m | çarpan ya da merkez |
| Yapıştırılan (uyarı) | üst kattaki duvarlar alttaki iç duvarların yerinde | başka bir yere yapıştırılmış |

Bir duvar, dosyada varsa *Axis* temsilinden okunur (IFC4 IfcWall: "a two-dimensional open curve", sources.md C101),
yoksa gövdesinin plandaki dış çizgisinden. BimApp duvarları ve kolonları IFC4'e nasıl yazdığı bir sayfada
doğrulanmadı (sources.md D): bir gövde okunamazsa denetimleri uyarıya döner.
