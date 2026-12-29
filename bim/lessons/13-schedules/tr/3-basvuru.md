---
lesson: 13-schedules
kind: reference
lang: tr
title: "Başvuru: liste alanları, süzgeçler, sıralama ve gruplama, düzenleme, dışa aktarma"
objectives: [3.4.a, 3.4.b, 3.4.c]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: liste alanları, süzgeçler, sıralama ve gruplama, düzenleme, dışa aktarma

Araçtaki adlar şartnamenindir (bim/docs/p2a-spec.md §2.4, §7); son sütun BimApp 2026 yardımınınkidir (sources.md
A218–A220, A252–A257).

## Kategoriler ve varsayılan alanlar

| Kategori | Varsayılan alanlar | BimApp |
|---|---|---|
| Kapı, Pencere | İşaret, Aile ve tip, Genişlik, Yükseklik, Seviye | listeden bir kategori (A219) |
| Mahal | Numara, Ad, Alan, Seviye | |
| Duvar, Döşeme, Asma tavan, Çatı, Kolon, Donatı, Merdiven, Rampa, Korkuluk | (seçin) | |

Her kategorinin alanları: yerleşik parametreleri (örnek ve tip) ile **Aile**, **Tip**, **Aile ve tip**, **Seviye**,
**Adet**.

## Süzgeç

| | Araç | BimApp (A253) |
|---|---|---|
| kaç tane | en çok 8, hepsi sağlanmalı | "up to 8 filters, and all filters must be satisfied" |
| işleçler | eşittir, eşit değildir, büyüktür, küçüktür, içerir, ile başlar | Vendor videosunda biri geçer: "Next select 'Begins with' in the next drop down menu." (A270); tam liste açılan sayfalarda yok |
| metin | büyük-küçük harfe duyarlı | "Filters are case sensitive." |
| gizli bir alan | süzebilir | ekleyin, sonra gizleyin |

Uzunluklar cm, alanlar cm² olarak karşılaştırılır (gösterim birimi ne olursa olsun).

## Sırala/Grupla

| Seçenek | Araç | BimApp (A254) |
|---|---|---|
| anahtarlar | en çok 4, artan ya da azalan | *Sort By*, *Then By* |
| her anahtar için | Başlık, Altlık (başlık, adet, toplamlar), Boş satır | aynı adlar |
| Her örneği ayrı satırda göster | açık: her elemana bir satır; kapalı: sıralama değerleri eşit satırlar birleşir | "all instances of an element in individual rows" |
| sıralama anahtarı yok, ayrı satır kapalı | tek satır | "all instances collapse to one row" |
| Genel toplam | adetler ve toplamlarla son bir satır | (kendi sayfasında, açılmadı) |
| Adet | gösterilebilir; sıralama anahtarı olamaz | "any field in a schedule except Count" |

Birleşmiş bir satır, bütün elemanları uyuşan yerde bir değer gösterir, yoksa "—" (bizim kuralımız; BimApp *Multiple
Values Indication Settings* vardır, sayfası açılmadı).

## Hücre düzenleme

| Hücre | İçine yazmak | BimApp (A255) |
|---|---|---|
| örnek parametresi | satırın elemanına yazar (birkaçsa sorar) | "To edit a cell, click in it." |
| tip parametresi | tipe yazar: onun bütün elemanları | "changes to a type are propagated to all instances" |
| salt okunur (Alan, Adet, Aile ve tip, …) | reddedilir (gri) | |

## Dışa aktarma

| | Araç | BimApp (A218) |
|---|---|---|
| dosya | TXT (sekme, çift tırnak, tek başlık satırı) ya da CSV | sınırlandırılmış metin |
| alan ayırıcı | sekme (TXT), virgül (CSV) | sekme, boşluk, virgül ya da noktalı virgül |
| metin niteleyici | çift tırnak | tek tırnak, çift tırnak ya da yok |
| başlıklar | tek satır | "One row: only the bottom column header exports." ya da çok satır |
