---
lesson: 14-sheets
kind: tutorial
lang: tr
title: "İki pafta: yerleştirilip ayarlanan görünümler, doldurulan antet, bir revizyon, tek PDF"
objectives: [3.6.a, 3.6.b]
minutes: 50
tool: bim.compu.tr
---

# İki pafta: yerleştirilip ayarlanan görünümler, doldurulan antet, bir revizyon, tek PDF

Bu derste küçük bir evi iki A3 paftaya koyarsınız. Birinci paftaya zemin kat planı gelir: kırpmasıyla doğru boya
getirilir, kendi başlığını alır; ikinciye bir kesit ve kapı listesi. Anteti bir kez bütün proje için, bir kez de her
pafta için doldurursunuz; bir bulutla bir revizyon ekler, bir pafta listesi yapar ve iki paftayı tek PDF olarak
verirsiniz.

Numaralara, adlara ve değerlere uyun: ayna görevi (5-ayna-gorevi.md) pafta listesini ve PDF'i denetler.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık 50 dakika.

## 1. Bir ev, bir kesit, bir kapı listesi

1. **Yeni**. **Proje adı** `L14 Paftalar`.
2. **Kat 0** planında: **Duvar ▸ Dikdörtgen**; (0, 0), sonra (1000, 600) noktasına tıklayın. **Kapı**: alt duvara
   x ≈ 300'de bir, x ≈ 700'de bir.
3. **Kesit**: (500, -200), sonra (500, 800): evi kesen bir kesit.
4. Proje ağacında **Listeler** › **Yeni liste…**, **Kategori** **Kapı**, **Tamam**. Panelini kapatın.

## 2. Proje bilgileri: bütün paftalar için bir kez

**Proje bilgileri** (üst çubuk). **İşveren** `Ege Yapı`, **Proje numarası** `2026-14`, **Proje adresi** `İzmir`
yazın; **Tamam**. Bu değerler projenindir, bir paftanın değil: her antet aynısını gösterir.

> **BimApp bunun adı…** Project Information (Manage sekmesi › Settings › Project Information): "Project-specific
> information is data that remains the same on all sheets of a project."
> https://example.invalid/removed-link

## 3. İki pafta

1. **Yeni pafta** (üst çubuk). Listede antet tipleri var; **A3 yatay** kalsın. **Pafta numarası** `A101`, **Pafta
   adı** `Zemin kat planı`; **Yap**. Pafta bir sekmede açılır: antetli kağıt; antetin sağ sütununda yazdığınız
   işveren, proje numarası ve adres.
2. Yine **Yeni pafta**: **A3 yatay**, `A102`, `Kesit ve kapılar`, **Yap**. Ağaçta **Paftalar** ikisini de listeler.

> **BimApp bunun adı…** sheet (View sekmesi › Sheet Composition › Sheet; "Select None to create a Sheet without a
> title block."). https://example.invalid/removed-link

## 4. Paftanın bilgileri: paftada ya da özelliklerde

1. **A101**'i açın. Antetteki **Çizen** alanına çift tıklayın: yerinde bir kutu açılır. `L14-A` yazın, Enter.
2. **A102**'yi açın. Hiçbir şey seçili değilken özellikler paftayı gösterir: **Çizen** `L14-B`, **Kontrol eden**
   baş harfleriniz. A102'nin antetinde görünürler, A101'inkinde değil: paftanın kendi değerleridir.
3. A102'nin **Proje durumu** alanına çift tıklayın: kutu **tüm paftalarda** der. `Uygulama` yazın, Enter; A101'i
   açın: orada da görünür. **Ölçek** alanına çift tıklayın: o hesaplanır, yazılmaz.

> **BimApp bunun adı…** sheet-specific information ("such as the sheet name and number, designer, and
> reviewer"), paftada ya da Properties paletinde yazılır. https://example.invalid/removed-link

## 5. Paftalardaki görünümler

1. **A101**'i açın. Ağaçtan **Kat 0**'ı paftanın üstüne sürükleyin: görünüm penceresi bıraktığınız yere konur; altında
   görünüm başlığı (ayrıntı numarası, ad, ölçek) ve uzatma çizgisi vardır.
2. **A102**'yi açın. **Görünüm koy…**: **Kat 0** soluktur ve *A101 paftasında* der; her görünüm yalnız bir paftaya
   konur. Kesiti seçin; kutusu imleçle gelir; yerleştirmek için tıklayın.
3. **Liste koy…**, kapı listesini seçin, sol üste yakın bir yere tıklayın. Bir liste birkaç paftaya konabilir.

> **BimApp bunun adı…** paftaya görünüm koymak: "Each view can be placed on one sheet only." Bir görünümü iki kez
> göstermek için onu çoğaltırsınız. https://example.invalid/removed-link

## 6. Görünümün boyu: kırpması

1. **A101**'de planın penceresinin içine tıklayın: seçilir; kutusunun köşelerinde ve kenarlarında, ortasında, başlıkta
   ve çizginin ucunda tutamaklar çıkar.
2. Sağ üst köşeyi içeri sürükleyin: görünümün kırpması küçülür; duvarlar kağıtta yerinde kalır.
3. Özelliklerde **Kırpma genişliği** `120`, **Kırpma yüksekliği** `80` yazın (kağıtta mm).
4. **Ölçek** **1:50**: kutu merkezinin çevresinde iki katına çıkar. Yeniden **1:100**.
5. Pencereyi taşımak için ortadaki tutamağı sürükleyin; **Sabitle**, sürüklemeyi deneyin (yerinde kalır), sonra çözün.

> **BimApp bunun adı…** kırpma bölgesini büyütüp küçültmek ("Drag the blue arrow controls to the desired size.") ya da
> Size Crop: "the height and width of a crop region in paper space". https://example.invalid/removed-link
> https://example.invalid/removed-link

## 7. Görünüm başlığı ve uzatma çizgisi

1. Planın penceresi seçiliyken **Paftadaki başlık** `ZEMİN KAT` yazın. Pafta bunu gösterir; görünüm ağaçta **Kat 0**
   adını korur.
2. Başlıktaki tutamağı biraz aşağı ve sağa sürükleyin; çizginin ucundaki tutamağı sağa sürükleyin: çizgi uzar.
3. **A102**'yi açın, kesitin penceresini seçin ve **Tip** listesinden **Yalnız başlık** deyin: çizgi gider.
   **Başlıksız**: başlık gider. Yeniden **Başlık ve çizgi**.
4. **Tipi düzenle**, **Çoğalt** (bir ad, **Tamam**), **Başlığı göster**'i **birden çok görünüm varsa** yapın, **Yeni tipi seçili elemanlara ver** işaretli kalsın, **Uygula**. A102'de tek görünüm
   penceresi var (paftadaki bir liste görünüm penceresi değildir), başlık gizlenir. Kesiti yeniden **Başlık ve
   çizgi** yapın.

> **BimApp bunun adı…** Title on Sheet ("enter the view title to display on the sheet"), başlığın tutamakları ("Drag
> the controls to shorten or lengthen the horizontal line.") ve viewport type'lar (Show Title: "Display view titles
> only when a sheet contains multiple views."). https://example.invalid/removed-link
> https://example.invalid/removed-link

## 8. Paftadaki görünümü etkinleştirmek

1. **A101**'de planın penceresinin içine çift tıklayın. Pafta **Etkin: Kat 0** der; antet ve gerisi soluklaşır, araç
   şeridi planınkidir.
2. **Yazı**, odaya tıklayın: bir not `Salon` (önce şeritte yazın). Not görünümündür: **Kat 0** sekmesini açın, orada.
3. Pencerenin dışına çift tıklayın (ya da **Etkinliği kaldır**, ya da Esc): pafta geri gelir.

> **BimApp bunun adı…** Activate View (Modify | Viewports): "BimApp displays the sheet title block and its contents
> in halftone."; etkinliği kaldırmak için görünümün dışına çift tıklanır. https://example.invalid/removed-link

## 9. Bulutu ve etiketiyle bir revizyon

1. **Revizyonlar** (üst çubuk): projede zaten bir revizyon var. **Açıklama** `Ruhsat` ve bir **Tarih** yazın.
   **Revizyon ekle**: ikinci satır, **Açıklama** `Uygulama`.
2. **Kat 0**'ı açın. **Revizyon bulutu ▸ Dikdörtgen**: soldaki kapının çevresinde iki köşeye tıklayın (Boşluk yayları
   çevirir). Bulut son revizyonu alır; özelliklerinde **Revizyon** 1'i seçin.
3. **Etiket** ve buluta tıklayın: etiket 1 gösterir.
4. **Revizyonlar**: 1. satırda **Verildi**'yi işaretleyin. Satırı kilitlenir; bulut artık taşınmaz, silinmez.
5. **A101**'i açın: revizyon tablosu 1. revizyonu listeler (bulutu planın penceresinde) ve özelliklerde **Son
   revizyon** 1'dir. **A102**'yi açın: **Paftadaki revizyonlar** altında 2'yi işaretleyin. Tablosu onu listeler;
   **Son revizyon** 2.

> **BimApp bunun adı…** Sheet Issues/Revisions ("edit the values for the existing (default) revision row"),
> revision cloud ("Press the spacebar while drawing to flip the direction of the arcs") ve Issued ("you can no longer
> change information for that revision"). https://example.invalid/removed-link
> https://example.invalid/removed-link https://example.invalid/removed-link

## 10. Bir pafta listesi ve tek PDF

1. Ağaçta **Yeni pafta listesi**: Pafta numarası ve Pafta adı, her paftaya bir satır. **Özellikler…**, **Çizen** ve
   **Son revizyon** alanlarını ekleyin. **TXT olarak ver**.
2. Bir paftada **PDF…**: **Hepsini seç**, **Tek dosya**, **PDF ver**. Her sayfa A3'tür; plan kağıtta 1:100'dür.

Aracın kendi pafta listesi ve PDF'i ayna görevinin denetleyicisinden geçer (denetim sayfası, ders 14).
