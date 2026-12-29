---
lesson: 14-sheets
kind: reference
lang: tr
title: "Paftalar, antetler, görünüm pencereleri, revizyonlar: başvuru"
objectives: [3.6.a, 3.6.b]
minutes: 10
---

# Paftalar, antetler, görünüm pencereleri, revizyonlar: başvuru

| Araçta | Nedir | BimApp (sources.md) |
|---|---|---|
| Pafta | numara (tek), ad, pafta alanları, Pafta listesinde görünür, Paftadaki revizyonlar; kağıdı antetinkidir | Sheet (A301, A303) |
| Antet | bizim antet ailemiz, her kağıda bir tip (A0–A4 yatay, A4 dikey); alanları olmayan yalın çerçeve | title block ailesi (A304, A305) |
| Pafta alanları | Pafta numarası, Pafta adı, Çizen, Kontrol eden, Tasarlayan, Onaylayan, Pafta tarihi; Ölçek ve Son revizyon hesaplanır | Sheet Instance Properties (A303) |
| Proje alanları | Proje adı, Proje numarası, İşveren, Proje adresi, Proje durumu, Proje tarihi, Bina adı, Hazırlayan, Kuruluş adı, Kuruluş açıklaması | Project Information (A308) |
| Görünüm penceresi | paftaya konmuş bir görünüm: her görünüm bir paftada; listeler birçok paftada (görünüm penceresi değildir) | viewport (A301, A311, A312, A314) |
| Boy | görünümün kırpması (tutamaklar ya da kağıtta mm olarak genişlik ve yükseklik) ve ölçeği | crop region (A316, A317) |
| Görünüm başlığı | ayrıntı numarası, Paftadaki başlık (ya da görünümün adı), ölçek; uzatma çizgisi | view title (A318, A319) |
| Görünüm penceresi tipi | Başlık (standart / yok), Başlığı göster (evet / hayır / birden çok görünüm varsa), Uzatma çizgisi, Çizgi kalınlığı, Renk, Çizgi deseni | viewport type (A320, A321) |
| Görünümü etkinleştir | görünümü paftadan düzenlemek; gerisi soluk | Activate View (A315) |
| Revizyon | Sıra, Numaralama (sayı / harf / yok), Tarih, Açıklama, Verildi, Kime, Veren, Göster | Sheet Issues/Revisions (A325–A329) |
| Revizyon bulutu | çizilen bir halkanın çevresinde yaylar; 2B görünümlerde ve paftalarda; her birinin bir revizyonu | revision cloud (A330, A331) |
| Revizyon etiketi | bulutun revizyon numarası (projeye göre; öyle ayarlandıysa paftalarda paftaya göre) | revision tag (A332) |
| Revizyon tablosu | antette: paftadaki bulutların revizyonları ve işaretlenenler | revision schedule (A333, A334) |
| Pafta listesi | paftaların listesi | sheet list (A322, A323) |
| PDF | tek dosya ya da her paftaya numara-ad adlı bir dosya; her sayfa antetin kağıdı, gerçek ölçek | PDF export (A335, A336) |

Retler (aracın iletisiyle): kullanılmış pafta numarası; zaten bir paftada olan görünüm; paftada bir 3B görünüm (araçta
henüz yok; BimApp koyabilir, A311); ikinci antet; verilmiş bir revizyonu değiştirmek, silmek ya da yeni bir buluta
vermek; son revizyonu silmek; 3B görünümde bulut.

BimApp, 29 Aralık 2026'da doğrulandı (sources.md A340–A345):

- Bağlı bir görünüm paftaya yerleştirilebilir, burada da BimApp de: bağlılar "crop the view into smaller segments so
  you can place them on sheets." için vardır (A345).
- Bir revizyon bulutu paftanın kendisine çizilebilir, burada da BimApp de: "Add a revision cloud to the sheet.";
  revizyon "if the revision cloud is placed in the view, or on the sheet." listelenir (A342).
- *Pan Active View* bir görünümü kendi görünüm çerçevesi içinde kaydırır: "Pan the view within its viewport"; "The
  crop region for the view does not move." (A343). Bu araçta yok: burada görünüm çerçevesi bütün olarak taşınır,
  değişen kırpma modeli kâğıtta yerinde tutar.
- BimApp görünüm çerçevesi tiplerinde *Preserve Title Position* de vardır: "Preserves overrides to the viewport
  title size and position when changed to another view."; "The default state is Un-checked" (A344). Bu araçta yok.
