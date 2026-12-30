---
lesson: 13-schedules
kind: tutorial
lang: tr
title: "Modelin doldurduğu bir kapı listesi ve bir pencere listesi"
objectives: [K16.a, K16.b, K16.c]
terms: [schedule, field, filter, sort-group, itemize, grand-total, cell]
minutes: 40
tool: bim.compu.tr
---

# Modelin doldurduğu bir kapı listesi ve bir pencere listesi

Bu derste dört tipte kapı ve pencereli küçük, iki katlı bir ev ve onların iki listesini (*schedule*) yapıyorsunuz. Kapı listesi
zemin kattaki kapıları tipe göre sayar; pencere listesi her pencereyi sıralar (*sorting/grouping*) ve pencereleri ona yazarak
numaralarsınız. Sonra ikisini de metin dosyası olarak dışa aktarıyorsunuz.

Tiplere ve sayılara uyun: sonunda ders dosyası denetimi (adım 8) iki dosyayı okur.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık 40 dakika.

## 1. İki katlık duvar

1. **Dosya menüsü** › **Yeni proje**; sonra **Dosya menüsü** › **Proje bilgileri…**: **Proje adı** `L13 Listeler`, **Uzunluk birimi** **cm**, **Tamam**. Projede **Kat 0** ve **Kat 1** vardır.
2. **Kat 0** planında: **Duvar**, **Dikdörtgen** kipi, **Duvar: Tuğla 19 + sıva 2+2**; (0, 0)'a, sonra
   (1000, 600)'e tıklayın.
3. **Kat 1** planında aynı dikdörtgen.

## 2. Dört tip

Proje panelinde **Aileler ve tipler** › **Kapı** altında **Tek kanatlı kapı**'nın **80 × 210 cm**'sinin yanındaki **…**: **Çoğalt**, ad
`L13-D80`. **90 × 210 cm**'nin yanında: **Çoğalt**, `L13-D90`. **Pencere** altında **Sabit pencere**: **120 × 150
cm** → `L13-W120`, **60 × 60 cm** → `L13-W60`.

## 3. Kapılar ve pencereler

1. **Kat 0** planı, **Kapı**: alt duvarda x ≈ 200 ve 400'e iki **L13-D80**; üç **L13-D90**, biri alt duvarda x ≈
   700'e, ikisi üst duvarda x ≈ 300 ve 700'e.
2. **Kat 1** planı: bir **L13-D80** (alt duvar, x ≈ 300) ve bir **L13-D90** (alt duvar, x ≈ 700).
3. **Kat 0** planı, **Pencere**: önce sol duvara (y ≈ 150 ve 450) iki **L13-W120**, sonra sağ duvara (y ≈ 150 ve 450)
   iki **L13-W60**. **İşaret**'leri bu sırayla 1, 2, 3, 4'tür.

## 4. Bir kapı listesi

1. Proje panelinde **Listeler** › **Yeni liste…**, **Kategori** **Kapı**, **Ad** `L13 Kapılar`, **Tamam**. Görünümlerin
   üstünde bir panelde açılır: her kapıya bir satır, yedi satır; alanlar (*field*) **İşaret**, **Aile ve tip**, **Genişlik**,
   **Yükseklik**, **Kat**.
2. **Listeyi düzenle…** listenin ayarlarını tablonun üstünde açar; her değişiklik hemen görünür. **Alanlar** altında
   **İşaret**'i ve **Yükseklik**'i çıkarın (×); listeden **Adet**'i seçip **Ekle**'ye basın. ↑ ve ↓ ile sırayı
   **Aile ve tip**, **Genişlik**, **Adet**, **Kat** yapın. Her satırın **Adet**'i 1'dir: her satır bir kapıdır.

Bir listeye yazılmaz: modelden okunur. Kat 1 planına gidip L13-D80 kapısını silin: listede altı satır kalır. **Geri
al**: yine yedi.

## 5. Yalnız zemin kat

1. **Süzgeç** (*filter*) altında **Süzgeç ekle**: **Kat**, **eşittir**, `Kat 0`. Beş satır: Kat 1'in iki kapısı listeden
   gitti (modelden değil).
2. Yerine küçük "k" ile `kat 0` yazın: araç hiç satır göstermez, çünkü metin süzgeçleri büyük-küçük harfe
   duyarlıdır. `Kat 0`'ı geri koyun.

Aracın sunduğu işleçler (eşittir, eşit değildir, büyüktür, küçüktür, içerir, ile başlar) kendi seçimidir.

## 6. Sıralı, gruplu, sayılmış

1. **Sırala / grupla** altında **Sıralama ekle**: **sırala** **Aile ve tip**, **artan**. L13-D80 kapıları önce gelir.
2. **Her örneği ayrı satırda göster**'i (*itemize*) kaldırın. İki satır:

   | Aile ve tip | Genişlik | Adet | Seviye |
   |---|---|---|---|
   | Tek kanatlı kapı: L13-D80 | 80 | 2 | Kat 0 |
   | Tek kanatlı kapı: L13-D90 | 90 | 3 | Kat 0 |

3. Ayrı satır kapalıyken sıralamayı kaldırın (sıralama anahtarı yok): tek satır, adet 5. Sıralamayı geri koyun.
4. **Genel toplam**'ı (*grand total*) işaretleyin: son bir satır 5 kapıyı sayar. Yeniden kaldırın.

Birleşmiş satırlar bir değeri yalnız bütün kapıları uyuştuğunda gösterir: **Genişlik** her tipte tek değerdir, bu
yüzden görünür.

## 7. İçine yazdığınız bir pencere listesi

1. **Listeler** › **Yeni liste…**, **Kategori** **Pencere**, **Ad** `L13 Pencereler`, **Tamam**. **Listeyi düzenle…**'de
   **Alanlar** altında yalnız **İşaret** ve **Aile ve tip** kalsın. **Sırala / grupla**'da **İşaret**'e göre
   sıralayın. Dört satır: 1, 2, 3, 4.
2. 1 yazan **İşaret** hücresine (*cell*) tıklayıp `W-01` yazın, Enter. Ötekiler için `W-02`, `W-03`, `W-04`. Salt okunur
   (gri) hücrelere yazılamaz.
3. W-03 satırına tıklayıp **Modelde göster**: Kat 0 planı o pencere seçili açılır; **İşaret**'i W-03'tür.
   Liste pencereyi değiştirdi.
4. `L13 Kapılar`'a dönüp L13-D80 satırının **Genişlik**'ine `85` yazın. Araç önce sorar: Genişlik bir tip
   değeridir, bu yüzden projedeki iki L13-D80 kapısı da (Kat 1'deki de) değişir. **Tamam**, bir kapıya bakın, sonra
   **Geri al**: yine 80.

Bir örnek hücresinin o tek elemanın değerini yazması bu aracın kuralıdır.

## 8. Dışa aktarın

`L13 Kapılar`'ı açıp **TXT olarak ver**'e basın: tek başlık satırlı, sekmeyle ayrılmış bir metin dosyası.
`L13 Pencereler` için de aynısı. Ders dosyası denetimini (`app/check/?lesson=13`) açın ve her dosyayı
üzerine bırakın: iki kapı satırını (L13-D80 × 2, L13-D90 × 3, bu sırayla) ve W-01 … W-04 dört pencereyi okur. Kırmızı
bir satır neye yeniden bakacağınızı söyler; dosyalar bilgisayarınızdan çıkmaz.

## Ne öğrendiniz

- Bir liste modelden okunan bir tablodur: modeli değiştirin, liste değişir; tersi de.
- Alanlar sütunları, süzgeçler satırları (hepsi sağlanmalı, büyük-küçük harfe duyarlı), sıralama sırayı seçer.
- Ayrı satır kapalıyken sıralama değerleri eşit olan satırlar bir adetle tek satırda birleşir; sıralama yoksa her şey
  tek satırdır.
- Bir hücreye yazmak elemana (örnek değeri) ya da tipe (tip değeri; onun bütün elemanlarına) yazar.

Sonra: tarifler (2-nasil-yapilir.md), parametreler (3-basvuru.md), neden (4-aciklama.md).
