---
lesson: 17-iso-19650
kind: tutorial
lang: tr
title: "İki pafta: devam eden çalışma, paylaşılan, yayımlanan"
objectives: [K20.a, K20.b, K20.c]
terms: [information-container, common-data-environment, work-in-progress, shared, published, archive, sheet, lead-appointed-party, appointing-party]
minutes: 40
tool: bim.compu.tr
---

# İki pafta: devam eden çalışma, paylaşılan, yayımlanan

> **Bir giriş, standardın kendisi değil.** Bu ders ISO 19650 serisinin bazı fikirlerini kendi sözlerimizle, İngiltere'nin
> resmî rehberinin anlattığı biçimde tanıtır (rehberin 2020 ve 2021 baskıları; 1. ve 2. bölümlerin 2018 baskıları için,
> 2021 baskısı 3. bölüm için de yazılmıştır). Standarttan alıntı yapmaz, onun yerini tutmaz. Bir sertifika da değildir: uzmanlık gerçek projelerde
> pratikle gelir.

Gerçek bir projede birçok kişi aynı bilgi üzerinde çalışır. ISO 19650 her dosyaya ya da belgeye
bilgi kabı (*information container*) der ve onu bir ortak veri ortamında (*common data environment*) tutar; kısaltması
CDE'dir. Bu ortam, kaplar yazılırken, denetlenirken, paylaşılırken ve yayımlanırken içinde durdukları, üzerinde
anlaşılmış yer ve iş akışıdır.

Bu derste bütün rolleri siz oynarsınız. İki pafta (*sheet*) yapar, birini bir kabın geçtiği durumlardan geçirirsiniz:
devam eden çalışma (*work in progress*), paylaşılan (*shared*) ve yayımlanan (*published*); ilkinin kısaltması
WIP'tir. Her geçiş bir kayda, arşive (*archive*) yazılır. Araç yalnız bir etiket ve kaydı tutar: fikrin tek kişilik
bir alıştırmasıdır, paylaşılan bir ortam değildir; pencere de bunu söyler.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık 40 dakika. Roller sizin için yeniyse önce açıklamanın
"Kim kimdir" bölümünü okuyun.

## 1. Bir proje ve iki pafta

1. **Dosya menüsü** › **Yeni proje**; sonra **Dosya menüsü** › **Proje bilgileri…**: **Proje adı** `L17 Bilgi`, **Tamam**.
2. **Kat 0** planında: **Duvar ▸ Dikdörtgen**; (0, 0), sonra (1000, 600) noktasına tıklayın.
3. **Yeni pafta** (**Pafta ve liste** işinin sol rayında). **A3 yatay** kalsın; **İçine konacak görünüm**'ü **Kat 0** yapın. **Pafta numarası** `A101`, **Pafta adı** `Zemin kat planı`; **Yap**.
4. Yine **Yeni pafta**: **A3 yatay**, **Yok (sonra Görünüm koy…)**, `A102`, `Notlar`, **Yap**.

## 2. Her yeni pafta devam eden çalışmadır

1. **A101**'i açın. Hiçbir şey seçili değilken özellikler paftayı gösterir. **Bilgi kabı durumu** **Devam eden çalışma** der: hâlâ çiziyorsunuz; gerçek bir projede görev ekibiniz dışından kimse onu görmez.
2. **Durum ve kayıt…** düğmesine tıklayın. **Paftaların durumu** penceresi iki paftayı da listeler, ikisi de **Devam eden çalışma**. Her satırda tek bir geçiş var: **Paylaş**. **Yayımla** düğmesi yok: devam eden çalışma doğrudan yayımlanmaz; önce denetlenip paylaşılır.
3. Tablonun altında **Arşiv: geçiş kaydı** **Henüz geçiş yok.** der.

## 3. A101'i koordinasyon için paylaşın

1. **Tarih** kutusuna `2027-01-04`, **Not** kutusuna `koordinasyon için` yazın.
2. A101'in satırında **Paylaş**'a tıklayın. Durumu **Paylaşıldı** olur; satırında artık **Çalışmaya geri al** ve **Yayımla**
   var. Kayıtta 1. satır belirir: tarih, `A101 - Zemin kat planı`, **Devam eden çalışma** → **Paylaşıldı** ve notunuz.
3. **Not** kutusu yine boş: her geçiş kendi notunu ister. Not yazmadan A102'nin satırında **Paylaş**'a tıklayın. Araç
   kabul etmez ve not gerektiğini söyler. Hiçbir şey değişmez; kayıtta hâlâ bir satır var.
4. Pencereyi kapatın. **Dosya menüsü** › **Paftaları PDF indir…**, yalnız A101'i işaretleyin, **PDF indir**. Durum paftayı
   kilitlemez: bu PDF, 4 Ocak'ta paylaştığınızın sabit kopyasıdır.

## 4. Yorumlar gelir: yine devam eden çalışma

Paylaşılan bir kap başkalarının bakıp yorum yapması içindir, ondan yapı yapılmaz. Yorumlar geri gelir; değişiklik
devam eden çalışmada yapılır, sonra yeniden paylaşılır.

1. Pencereyi bu kez başka yoldan açın: **Tümü** (0) › **Pafta ve revizyon** › **Paftaların durumu**. (Ctrl K ve `WIP` de bulur.)
2. **Tarih** `2027-01-06`, **Not** `yorum: bir kapı ekleyin`, A101'de **Çalışmaya geri al**.
3. **Kat 0**'ı açın ve alt duvara x = 500 dolayında bir **Kapı** koyun.
4. Pencereyi yine açın: **Tarih** `2027-01-08`, **Not** `kapı eklendi, inceleme için`, A101'de **Paylaş**.

## 5. A101'i yayımlayın

1. **Tarih** `2027-01-11`, **Not** `sonraki aşama için onaylandı ve kabul edildi`, A101'de **Yayımla**. Durumu
   **Yayımlandı** olur. Gerçek bir projede burada iki taraf vardır: baş atanan taraf (*lead appointed party*) kabı onaylar, atayan taraf (*appointing party*) kabul
   eder (açıklama, "Kim kimdir").
2. A102 hâlâ **Devam eden çalışma** ve hâlâ yalnız **Paylaş** sunuyor.
3. A101'in PDF'ini yine indirin (adım 3.4): bu, yayımlanan kopyadır.

## 6. Arşivi okuyun

1. Pencereyi kapatın. A101'in özelliklerinde **Pafta numarası**'nı `A201` yapın.
2. **Durum ve kayıt…**'ı açın. Kayıtta dört satır var, en yenisi üstte. Her satır paftanın o anki numarasını ve adını
   saklar: dördü de A101 der, üstteki tablo ise A201 gösterir. Araç bir satırı hiç değiştirmez ya da silmez; paftası
   silinse de satırı tutar. (Geri al, her değişiklikte olduğu gibi son adımı satırıyla birlikte geri alır: gerçek bir
   arşiv her adımı saklar.)

## 7. Kendinizi denetleyin

Bu dersin ders dosyası denetimi yok. Projeniz açıkken şunları cevaplayın:

| | Denetim | Nereye bakılır |
|---|---|---|
| 1 | A201 **Yayımlandı**, A102 **Devam eden çalışma** | **Paftaların durumu** tablosu |
| 2 | Kayıtta sırayla 4 satır var: paylaşıldı, çalışmaya geri alındı, paylaşıldı, yayımlandı | **Arşiv: geçiş kaydı** |
| 3 | 1. satır A101 der, tablo A201 der | kayıt ve tablo |
| 4 | A101'in iki PDF'i elinizde: paylaşılan kopya ve yayımlanan kopya | indirilenler |
| 5 | Gerçek bir projede her geçişi kimin denetleyeceğini, onaylayacağını ve kabul edeceğini söyleyebilirsiniz | açıklama |

Sonra soruları (questions.json) araçsız cevaplayın: aracın yapmadığı seriyi, rolleri ve gereksinimleri de kapsarlar.
