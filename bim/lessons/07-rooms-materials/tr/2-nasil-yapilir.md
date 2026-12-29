---
lesson: 07-rooms-materials
kind: how-to
lang: tr
title: "Nasıl yapılır: elemanların ve katmanların malzemesi, mahal ayırma çizgileri"
objectives: [2.4.d, 1.7.d]
minutes: 10
tool: bim.compu.tr
---

# Nasıl yapılır: elemanların ve katmanların malzemesi, mahal ayırma çizgileri

Kısa tarifler. Neden böyle çalıştığı 4-aciklama.md'de, her parametre 3-basvuru.md'de.

## Bir duvarın, döşemenin, tavanın ya da çatının bir katmanına başka malzeme verin

Tipin bir elemanını seçin › **Tipi düzenle** › **Katmanlar** › o satırın **Malzeme**'si › **Uygula**. Tipin bütün
elemanları değişir. Yalnız bazıları için: önce tipi **Çoğalt**'ın ve o elemanlara yeni tipi verin.

## Bir kapıya, pencereye, kolona, donatıya, merdivene, rampaya ya da korkuluğa başka malzeme verin

Seçin › **Tipi düzenle** › **Tip parametreleri** › **Malzeme** (pencerede **Cam malzemesi** ve **Kasa malzemesi**) ›
**Uygula**. Yalnız bu elemanı değiştirmek için: tipi çoğaltın, malzemeyi orada değiştirin, sonra elemanın **Tip**
seçicisinde yeni tipi seçin (eleman seçiliyken **Çoğalt**'tan sonra **Yeni tipi seçili elemanlara ver** işaretli gelir,
**Uygula** bunu sizin yerinize yapar).

## Projenin hangi malzemeleri olduğunu görün

Proje ağacındaki **Malzemeler** listesi. Yeni bir tane için oradaki benzer bir malzemeyi çoğaltın (⧉, **Malzemeyi çoğalt**)
ve yeniden adlandırın (✎).

## Bir mahali duvarsız bölün

**Ayırma çizgisi** › bir ucu bir duvara tıklayın › öteki ucu karşı duvara tıklayın. Mahal çizgiye kadar küçülür;
öteki yana ikinci bir **Mahal** koyun.

## İki mahal arasındaki sınırı taşıyın

Ayırma çizgisini seçin › **Taşı** (ya da **Biçim**'de **Başlangıç** ve **Bitiş**'ini yazın). İki mahal yeniden
hesaplanır; adları ve numaraları kalır.

## İki mahali yeniden birleştirin

Ayırma çizgisini seçin › **Sil**. İki mahal artık tek bir alandadır: önce yerleştirilen alanı tutar, öteki
**Fazla mahal** gösterir ve her biri "Bu kapalı alanda başka bir mahal de var" diye uyarır: iki mahalden birini silin.

> **BimApp bunun adı…** *Apply a Material by Element Parameter* (örnek, tip ya da *Edit Assembly*'de bir katman);
> *Material Browser*; *Room Separation Line*.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
