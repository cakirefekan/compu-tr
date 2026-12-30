---
lesson: 18-capstone-projects
kind: how-to
lang: tr
title: "Bitirme projeleri: bir paket nasıl teslim edilir, denetlenir ve savunulur"
objectives: [K21.a, K21.b, K21.c]
terms: [room, mark, schedule, sheet, revision, revision-cloud, ifc]
minutes: 30
---

# Bitirme projeleri: bir paket nasıl teslim edilir, denetlenir ve savunulur

Bitirme projesi için kısa tarifler. Her adım aracındır; brifler başvuru sayfasındadır.

## Bir brifi bir denetim çizelgesine çevirmek

1. Brifin gereksinim tablosunu bir metin dosyasına kopyalayın.
2. Her satıra "araçta nerede" sütununu ekleyin: katlar **Katlar ve akslar…**, proje bilgileri **Proje bilgileri…**,
   revizyonlar **Revizyonlar…**, pafta geçişleri **Paftaların durumu** içinde; işaretler her kapının ve pencerenin
   özelliklerinde.
3. Aracın denetiminin okuduğu satırları (başvuru sayfasındaki denetimler tablosu) ve yalnız bir değerlendiricinin
   baktığı satırları işaretleyin.

## Açık projeyi bir brife göre denetlemek

1. **Bitirme projesi denetimi**'ni açın (**Komut ara**'da `bitirme` yazın ya da **Tümü**).
2. **Brif**'i seçin, **Denetle**'ye basın.
3. Yukarıdan ilk ✗'i düzeltin; yeniden **Denetle**. Denetimler çalışma sırasıyla gelir: katlar, model, mahaller,
   kapılar ve pencereler, listeler, paftalar, proje bilgileri, geçmiş.

## Değişiklik geçmişini tutmak

- Her oturumun sonunda: **Dosyaya kaydet**, dosyayı yeni bir adla saklayın (ör. tarihli). Önceki kayıtlarınızın
  üstüne yazmayın: ara kayıtlar onlardır.
- Bir pafta takımını birine gönderdiğinizde: **Revizyonlar…**, revizyona bir açıklama ve bir tarih (YYYY-AA-GG)
  yazın, gönderilince **Verildi**'yi işaretleyin.
- Sonraki bir değişikliği henüz verilmemiş bir revizyonun bulutuyla gösterin.
- **Paftaların durumu**'nda bir paftayı tarih ve notla paylaşılana ya da yayımlanana geçirin (ders 17). Kayıt
  yalnız büyür.

## Bütün paketi dışa aktarmak ve denetlemek

1. Son modelden: **Dosyaya kaydet**, **IFC indir**, **Paftaları PDF indir…** ve istenen her listede **TXT olarak ver**.
2. **Dosya** › **Portfolyo**: brifinizi **Bitirme görevinin denetimi** altında seçin (bu projede **Bitirme projesi
   denetimi**'ni çalıştırdıysanız seçilidir), **Antetlerdeki kişi alanlarını boşalt** işaretli kalsın, sonra
   **Portfolyoyu yap** ve HTML'i indirin. Portfolyo brifin denetim raporunu gösterir; ara kayıtlar ve sayfanın kendisi
   4. adımda denetlenir.
3. Ara kayıtlar dahil bütün dosyaları bir klasöre koyun.
4. **Dersler** › **Ders denetimi**, brifiniz için "Ders 18.N"yi seçin, bütün dosyaları birlikte bırakın.
5. Ya da bir kopyada: `node bim/lessons/18-capstone-projects/check.mjs N dosyalar…`.

## Kişisel veriyi dışarıda tutmak

- Çizen ve Kontrol eden: baş harfler ya da bir katılımcı kodu, tam ad değil.
- İşveren ve Proje adresi: brifin uydurma değerleri.
- Araç hiçbir yere bir şey göndermez; paketi kime vereceğinize siz karar verirsiniz.

## Kısa bir savunma hazırlamak (eğitmen değerlendirmesi)

Her biri için iki üç cümle yazın ve paketle saklayın:

1. Karşılanması en zor gereksinim hangisiydi, nasıl karşıladınız?
2. Şimdi başka türlü vereceğiniz bir karar ve nedeni.
3. Bir revizyonu gösterin: ne değişti, neden?
4. Otomatik denetimin işiniz hakkında göstermediği şey.
5. Modelinizdeki hangi bilgiyi bir yapımcı önce kullanır, hangi dosyada?
