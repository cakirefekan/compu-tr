---
lesson: 14-sheets
kind: tutorial
lang: tr
title: "İki pafta: yerleştirilip ayarlanan görünümler, doldurulan antet, bir revizyon, tek PDF"
objectives: [K18.a, K18.b]
terms: [sheet, title-block, viewport, view-title, revision, revision-cloud, sheet-list, project-information]
minutes: 50
tool: bim.compu.tr
---

# İki pafta: yerleştirilip ayarlanan görünümler, doldurulan antet, bir revizyon, tek PDF

Bu derste küçük bir evi iki A3 paftaya (*sheet*) koyarsınız. Birinci paftaya zemin kat planı gelir: kırpmasıyla doğru boya
getirilir, kendi başlığını (*view title*) alır; ikinciye bir kesit ve kapı listesi. Anteti (*title block*) bir kez bütün proje için, bir kez de her
pafta için doldurursunuz; bir bulutla (*revision cloud*) bir revizyon (*revision*) ekler, bir pafta listesi (*sheet list*) yapar ve iki paftayı tek PDF olarak
verirsiniz.

Numaralara, adlara ve değerlere uyun: sonunda ders dosyası denetimi (adım 10) pafta listesini ve PDF'i okur.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık 50 dakika.

## 1. Bir ev, bir kesit, bir kapı listesi

1. **Dosya menüsü** › **Yeni proje**; sonra **Dosya menüsü** › **Proje bilgileri…** (*project information*): **Proje adı** `L14 Paftalar`, **Tamam**.
2. **Kat 0** planında: **Duvar ▸ Dikdörtgen**; (0, 0), sonra (1000, 600) noktasına tıklayın. **Kapı**: alt duvara
   x ≈ 300'de bir, x ≈ 700'de bir.
3. **Kesit**: (500, -200), sonra (500, 800): evi kesen bir kesit. Kendi sekmesinde açılır; **Kat 0** sekmesine dönün.
4. Proje panelinde **Listeler** › **Yeni liste…**, **Kategori** **Kapı**, **Tamam**. Panelini kapatın.

## 2. Proje bilgileri: bütün paftalar için bir kez

**Dosya menüsü** › **Proje bilgileri…**. **İşveren** `Ege Yapı`, **Proje numarası** `2026-14`, **Proje adresi** `İzmir`
yazın; **Tamam**. Bu değerler projenindir, bir paftanın değil: her antet aynısını gösterir.

## 3. İki pafta

1. **Yeni pafta** (**Pafta ve liste** işinin sol rayında). **Antet** listesinde **A3 yatay** kalsın; **İçine konacak görünüm**'ü **Yok (sonra Görünüm koy…)** yapın. **Pafta numarası** `A101`, **Pafta
   adı** `Zemin kat planı`; **Yap**. Pafta bir sekmede açılır: antetli kağıt; antetin sağ sütununda yazdığınız
   işveren, proje numarası ve adres.
2. Yine **Yeni pafta**: **A3 yatay**, **Yok (sonra Görünüm koy…)**, `A102`, `Kesit ve kapılar`, **Yap**. Proje panelinde **Paftalar** ikisini de listeler.

## 4. Paftanın bilgileri: paftada ya da özelliklerde

1. **A101**'i açın. Antetteki **Çizen** alanına çift tıklayın: yerinde bir kutu açılır. `L14-A` yazın, Enter.
2. **A102**'yi açın. Hiçbir şey seçili değilken özellikler paftayı gösterir: **Çizen** `L14-B`, **Kontrol eden**
   baş harfleriniz. A102'nin antetinde görünürler, A101'inkinde değil: paftanın kendi değerleridir.
3. A102'nin **Proje durumu** alanına çift tıklayın: kutu **tüm paftalarda** der. `Uygulama` yazın, Enter; A101'i
   açın: orada da görünür. **Ölçek** alanına çift tıklayın: o hesaplanır, yazılmaz.

## 5. Paftalardaki görünümler

1. **A101**'i açın. Proje panelinden **Kat 0**'ı paftanın üstüne sürükleyin: görünüm penceresi (*viewport*) bıraktığınız yere konur; altında
   görünüm başlığı (ayrıntı numarası, ad, ölçek) ve uzatma çizgisi vardır.
2. **A102**'yi açın. **Görünüm koy…**: **Kat 0** soluktur ve *A101 paftasında* der; her görünüm yalnız bir paftaya
   konur. Kesiti seçin; kutusu imleçle gelir; yerleştirmek için tıklayın.
3. **Liste koy…**, kapı listesini seçin, sol üste yakın bir yere tıklayın. Bir liste birkaç paftaya konabilir.

## 6. Görünümün boyu: kırpması

1. **A101**'de planın penceresinin içine tıklayın: seçilir; kutusunun köşelerinde ve kenarlarında, ortasında, başlıkta
   ve çizginin ucunda tutamaklar çıkar.
2. Sağ üst köşeyi içeri sürükleyin: görünümün kırpması küçülür; duvarlar kağıtta yerinde kalır.
3. Özelliklerde **Kırpma genişliği** `120`, **Kırpma yüksekliği** `80` yazın (kağıtta mm).
4. **Ölçek** **1:50**: kutu merkezinin çevresinde iki katına çıkar. Yeniden **1:100**.
5. Pencereyi taşımak için ortadaki tutamağı sürükleyin; **Sabitle**, sürüklemeyi deneyin (yerinde kalır), sonra çözün.

## 7. Görünüm başlığı ve uzatma çizgisi

1. Planın penceresi seçiliyken **Paftadaki başlık** `ZEMİN KAT` yazın. Pafta bunu gösterir; görünüm Proje panelinde **Kat 0**
   adını korur.
2. Başlıktaki tutamağı biraz aşağı ve sağa sürükleyin; çizginin ucundaki tutamağı sağa sürükleyin: çizgi uzar.
3. **A102**'yi açın, kesitin penceresini seçin ve **Tip** listesinden **Yalnız başlık** deyin: çizgi gider.
   **Başlıksız**: başlık gider. Yeniden **Başlık ve çizgi**.
4. **Tipi düzenle…**, **Çoğalt** (bir ad, **Tamam**), **Başlığı göster**'i **birden çok görünüm varsa** yapın, **Yeni tipi seçili elemanlara ver** işaretli kalsın, **Uygula**. A102'de tek görünüm
   penceresi var (paftadaki bir liste görünüm penceresi değildir), başlık gizlenir. Kesiti yeniden **Başlık ve
   çizgi** yapın.

## 8. Paftadaki görünümü yerinde düzenlemek

1. **A101**'de planın penceresinin içine çift tıklayın. Pafta **Yerinde düzenleniyor: Kat 0** der; antet ve gerisi soluklaşır, soldaki
   ray planınkidir; görünüm çipinin yanında **Düzenlemeyi bitir** düğmesi durur.
2. Üstte **Not ve ölçü** işine geçin (2), **Yazı**, odaya tıklayın: bir not `Salon` (önce araç seçeneklerinde yazın). Not görünümündür: **Kat 0** sekmesini açın, orada.
3. Pencerenin dışına çift tıklayın (ya da **Düzenlemeyi bitir**, ya da Esc): pafta geri gelir.

## 9. Bulutu ve etiketiyle bir revizyon

1. **Dosya menüsü** › **Revizyonlar…**: projede zaten bir revizyon var. **Açıklama** `Ruhsat` ve bir **Tarih** yazın.
   **Revizyon ekle**: ikinci satır, **Açıklama** `Uygulama`.
2. **Kat 0**'ı açın. **Tümü** (0) › **Pafta ve revizyon** › **Revizyon bulutu**, araç seçeneklerinde **Revizyon bulutu ▸ Dikdörtgen**: soldaki kapının çevresinde iki köşeye tıklayın (Boşluk yayları
   çevirir). Bulut son revizyonu alır; özelliklerinde **Revizyon** 1'i seçin.
3. **Etiket** ve buluta tıklayın: etiket 1 gösterir.
4. **Revizyonlar**: 1. satırda **Verildi**'yi işaretleyin. Satırı kilitlenir; bulut artık taşınmaz, silinmez.
5. **A101**'i açın: revizyon tablosu 1. revizyonu listeler (bulutu planın penceresinde) ve özelliklerde **Son
   revizyon** 1'dir. **A102**'yi açın: **Paftadaki revizyonlar** altında 2'yi işaretleyin. Tablosu onu listeler;
   **Son revizyon** 2.

## 10. Bir pafta listesi ve tek PDF

1. Proje panelinde **Yeni pafta listesi**: Pafta numarası ve Pafta adı, her paftaya bir satır. **Listeyi düzenle…**, **Çizen** ve
   **Son revizyon** alanlarını ekleyin. **TXT olarak ver**.
2. Bir paftada soldaki **PDF indir**: **Hepsini seç**, **Tek dosya**, **PDF indir**. Her sayfa A3'tür; plan kağıtta 1:100'dür.

3. Ders dosyası denetimini (`app/check/?lesson=14`) açın ve önce metin dosyasını, sonra PDF'i üzerine bırakın. Pafta
   numaralarını ve adlarını, her paftadaki Çizen'i ve son revizyonları okur; PDF'in sayfalarını ve kâğıtlarını sayar.
   Kırmızı bir satır neye yeniden bakacağınızı söyler; dosyalar bilgisayarınızdan çıkmaz.
