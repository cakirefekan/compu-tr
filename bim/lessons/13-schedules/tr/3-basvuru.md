---
lesson: 13-schedules
kind: reference
lang: tr
title: "Başvuru: liste alanları, süzgeçler, sıralama ve gruplama, düzenleme, dışa aktarma"
objectives: [K16.a, K16.b, K16.c]
terms: [schedule, field, filter, sort-group, itemize, grand-total, cell]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: liste alanları, süzgeçler, sıralama ve gruplama, düzenleme, dışa aktarma

Araçtaki adlar şartnamenindir (bim/docs/p2a-spec.md §2.4, §7).

## Kategoriler ve varsayılan alanlar

| Kategori | Varsayılan alanlar |
|---|---|
| Kapı, Pencere | İşaret, Aile ve tip, Genişlik, Yükseklik, Seviye |
| Mahal | Numara, Ad, Alan, Seviye |
| Duvar, Döşeme, Asma tavan, Çatı, Kolon, Bileşen, Merdiven, Rampa, Korkuluk | (seçin) |

Her kategorinin alanları: yerleşik parametreleri (örnek ve tip) ile **Aile**, **Tip**, **Aile ve tip**, **Seviye**,
**Adet**.

## Süzgeç

| | Araç |
|---|---|
| kaç tane | en çok 8, hepsi sağlanmalı |
| işleçler | eşittir, eşit değildir, büyüktür, küçüktür, içerir, ile başlar |
| metin | büyük-küçük harfe duyarlı |
| gizli bir alan | süzebilir |

Uzunluklar cm, alanlar cm² olarak karşılaştırılır (gösterim birimi ne olursa olsun).

## Sırala/Grupla

| Seçenek | Araç |
|---|---|
| anahtarlar | en çok 4, artan ya da azalan |
| her anahtar için | Başlık, Altlık (başlık, adet, toplamlar), Boş satır |
| Her örneği ayrı satırda göster | açık: her elemana bir satır; kapalı: sıralama değerleri eşit satırlar birleşir |
| sıralama anahtarı yok, ayrı satır kapalı | tek satır |
| Genel toplam | adetler ve toplamlarla son bir satır |
| Adet | gösterilebilir; sıralama anahtarı olamaz |

Birleşmiş bir satır, bütün elemanları uyuşan yerde bir değer gösterir, yoksa "—".

## Hücre düzenleme

| Hücre | İçine yazmak |
|---|---|
| örnek parametresi | satırın elemanına yazar (birkaçsa sorar) |
| tip parametresi | tipe yazar: onun bütün elemanları |
| salt okunur (Alan, Adet, Aile ve tip, …) | reddedilir (gri) |

## Dışa aktarma

| | Araç |
|---|---|
| dosya | TXT (sekme, çift tırnak, tek başlık satırı) ya da CSV |
| alan ayırıcı | sekme (TXT), virgül (CSV) |
| metin niteleyici | çift tırnak |
| başlıklar | tek satır |
