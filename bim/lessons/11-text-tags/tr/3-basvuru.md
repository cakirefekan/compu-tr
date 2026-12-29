---
lesson: 11-text-tags
kind: reference
lang: tr
title: "Başvuru: yazı, yazı tipleri, oklar, model yazısı, etiketler"
objectives: [3.1.a, 3.1.b, 3.1.c, 3.1.d, 3.1.e, 3.2.a, 3.2.b, 3.2.c, 3.2.d]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: yazı, yazı tipleri, oklar, model yazısı, etiketler

(T) tip, (Ö) örnek. Araçtaki adlar şartnamenindir (bim/docs/p2a-spec.md §2.3); son sütun BimApp 2026 yardımındaki addır
(sources.md A201–A216); bir sayfa açılmadıysa boştur.

## Yazı ("Yazı" sistem ailesi)

| Parametre | Kapsam | Değerler | BimApp |
|---|---|---|---|
| yazı tipi | T | sans, serif, mono (PDF üçünü de gömülü tek sans yazı tipiyle yazar) | *Text Font* (varsayılan Arial) |
| Yazı boyu (mm) | T | kâğıtta mm, varsayılan 2,5 | *Text Size* |
| kalın, eğik, altı çizili | T | evet/hayır | *Bold*, *Italic*, *Underline* |
| genişlik çarpanı | T | 0,1–10, varsayılan 1; harfler genişler ya da daralır, yükseklik aynı | *Width Factor* |
| arka plan | T | opak, saydam | *Background* |
| çerçeve | T | evet/hayır | *Show Border* |
| ok ucu | T | ok, nokta, yok: okun ucu | *Leader Arrowhead* |
| renk | T | bir renk | *Color* |
| yazı | Ö | sözcükler; Enter yeni satır | (notun içine yazılır) |
| genişlik | Ö | kâğıtta mm; 0 = satır kırmaz | yazı kutusunun genişliği |
| yatay hizalama | Ö | sol, orta, sağ | *Horizontal Align* |
| düşey hizalama | Ö | üst, orta, alt | *Vertical Align* |
| dönme | Ö | derece | döndürme tutamağı |
| okunur tut | Ö | varsayılan evet | *Keep Readable* |
| gösterge çizgileri | Ö | her biri: tek ya da iki parça; yan sol/sağ; bağlantı üst/orta/alt; noktaları | *Left/Right Attachment*; *One Segment*, *Two Segments* (*Curved*: araçta yok) |

Bir notun ekrandaki ve PDF'teki boyu, tipinin kâğıttaki **boyut**'unun görünümün ölçeğindeki karşılığıdır: 1:50'de model
1:100'dekinin iki katı büyük çizilir, harfler büyümez. Not yazıldığı görünüme aittir, başka yerde çizilmez; BimApp
de: "Like dimensions, text notes are view-specific annotation objects." (A283).

## Model yazısı ("Model yazısı" sistem ailesi)

| Parametre | Kapsam | Değerler | BimApp |
|---|---|---|---|
| yazı tipi, boyut, derinlik | T | boyut ve derinlik cm (model boyu) | *Text Font*, *Text Size* (ve *Depth*) |
| yazı, seviye, ötele, dönme, yatay hizalama | Ö | | (Edit Text; çalışma düzlemi) |

Bir seviyedeki model elemanı: o seviyenin planlarında ve 3B'de çizilir; kesitlerde ve IFC'de yoktur (şartname §5.1, §14).

## Etiketler (yüklenebilir aileler)

| Etiket ailesi | Gösterdiği | Neyin | BimApp |
|---|---|---|---|
| Kapı etiketi (tip İşaret) | **İşaret** (Ö) | kapılar | kapı etiketi *Mark*'ı gösterir |
| Pencere etiketi (tip İşaret) | **İşaret** (Ö) (bizim kuralımız) | pencereler | pencere etiketi *Type Mark*'ı gösterir; sıralı numara için "from Type Mark to Mark" çevrilir (A280) |
| Mahal etiketi (tip Ad ve numara) | **Ad** ve **Numara** (Ö); **Alanı göster** (T) alanı ekler | mahaller | mahal numarası, adı, hesaplanan alan, hacim |
| Duvar, kolon, donatı etiketi | İşaret | duvarlar, kolonlar, donatılar | (açılmadı) |

Etiket örneği: **Yön** (yatay, düşey), **Gösterge çizgisi** (evet/hayır), **ok ucu** (bağlı, serbest). Yeni bir proje kapı, pencere ve
mahal etiketlerini yükler (bizim kuralımız). Bir elemanı silmek etiketlerini de siler.

## Numaralar

| | Veren | Kullanılmış bir değer |
|---|---|---|
| kapı / pencere **İşaret**'i | kategorinin kullanılmamış sıradaki tam sayısı, konuş sırasıyla | uyarı; kalır |
| mahal **Numara**'sı | sıradaki numara | reddedilir (aracın kuralı; BimApp uyarır, A70) |
