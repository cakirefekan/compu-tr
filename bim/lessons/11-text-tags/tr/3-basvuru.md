---
lesson: 11-text-tags
kind: reference
lang: tr
title: "Başvuru: yazı, yazı tipleri, oklar, model yazısı, etiketler"
objectives: [K13.a, K13.b, K13.c, K13.d, K13.e, K14.a, K14.b, K14.c, K14.d]
terms: [text-note, text-type, leader, model-text, tag, tag-all, room-tag, mark]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: yazı, yazı tipleri, oklar, model yazısı, etiketler

(T) tip, (Ö) örnek. Araçtaki adlar şartnamenindir (bim/docs/p2a-spec.md §2.3).

## Yazı ("Yazı" sistem ailesi)

| Parametre | Kapsam | Değerler |
|---|---|---|
| yazı tipi | T | sans, serif, mono (PDF üçünü de gömülü tek sans yazı tipiyle yazar) |
| Yazı boyu (mm) | T | kâğıtta mm, varsayılan 2,5 |
| kalın, eğik, altı çizili | T | evet/hayır |
| genişlik çarpanı | T | 0,1–10, varsayılan 1; harfler genişler ya da daralır, yükseklik aynı |
| arka plan | T | opak, saydam |
| çerçeve | T | evet/hayır |
| ok ucu | T | ok, nokta, yok: okun ucu |
| renk | T | bir renk |
| yazı | Ö | sözcükler; Enter yeni satır |
| genişlik | Ö | kâğıtta mm; 0 = satır kırmaz |
| yatay hizalama | Ö | sol, orta, sağ |
| düşey hizalama | Ö | üst, orta, alt |
| dönme | Ö | derece |
| okunur tut | Ö | varsayılan evet |
| ok çizgileri | Ö | her biri: tek ya da iki parça; yan sol/sağ; bağlantı üst/orta/alt; noktaları |

Bir notun ekrandaki ve PDF'teki boyu, tipinin kâğıttaki **boyut**'unun görünümün ölçeğindeki karşılığıdır: 1:50'de model
1:100'dekinin iki katı büyük çizilir, harfler büyümez. Not yazıldığı görünüme aittir, başka yerde çizilmez:
bir ölçü gibi görünüme özgüdür.

## Model yazısı ("Model yazısı" sistem ailesi)

| Parametre | Kapsam | Değerler |
|---|---|---|
| yazı tipi, boyut, derinlik | T | boyut ve derinlik cm (model boyu) |
| yazı, seviye, ötele, dönme, yatay hizalama | Ö | |

Bir seviyedeki model elemanı: o seviyenin planlarında ve 3B'de çizilir; kesitlerde ve IFC'de yoktur (şartname §5.1, §14).

## Etiketler (yüklenebilir aileler)

| Etiket ailesi | Gösterdiği | Neyin |
|---|---|---|
| Kapı etiketi (tip İşaret) | **İşaret** (Ö) | kapılar |
| Pencere etiketi (tip İşaret) | **İşaret** (Ö) | pencereler |
| Mahal etiketi (tip Ad ve numara) | **Ad** ve **Numara** (Ö); **Alanı göster** (T) alanı ekler | mahaller |
| Duvar, kolon, bileşen etiketi | İşaret | duvarlar, kolonlar, bileşenler |

Etiket örneği: **Yön** (yatay, düşey), **Ok çizgisi** (evet/hayır), **ok ucu** (bağlı, serbest). Yeni bir proje kapı, pencere ve
mahal etiketlerini yükler. Bir elemanı silmek etiketlerini de siler.

## Numaralar

| | Veren | Kullanılmış bir değer |
|---|---|---|
| kapı / pencere **İşaret**'i | kategorinin kullanılmamış sıradaki tam sayısı, konuş sırasıyla | uyarı; kalır |
| mahal **Numara**'sı | sıradaki numara | reddedilir (aracın kuralı) |
