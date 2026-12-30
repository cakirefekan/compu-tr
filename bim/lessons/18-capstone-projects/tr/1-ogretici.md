---
lesson: 18-capstone-projects
kind: tutorial
lang: tr
title: "Bitirme projeleri: bir brifi baştan sona teslim etmek, denetlemek ve geçmişini tutmak"
objectives: [K21.a, K21.b, K21.c]
terms: [room, mark, schedule, sheet, revision, revision-cloud, ifc]
minutes: 480
tool: bim.compu.tr
export: [json, ifc, pdf, txt, html]
check: [auto, auto, auto, auto, auto]
checker: bim/public/app/check/checks-capstone.js (BRIEFS, checkDeliverables)
---

# Bitirme projeleri: bir brifi baştan sona teslim etmek, denetlemek ve geçmişini tutmak

Bu öğretici Proje 1'i (tek katlı ev) baştan sona bir kez yaptırır: brifi okumak, gereksinimleri tek tek modele
çevirmek, işin geçmişini tutmak, teslim paketini dışa aktarmak ve aracın otomatik denetimini okumak. Proje 2, 3 ve
4 aynı yolla yapılır; brifleri başvuru sayfasındadır (3-basvuru.md).

Önce dürüst bir not. Bitirme projesi bu araçta ve açık BIM kavramlarında yeterliğinizi gösterir; bir sertifika
değildir. Uzmanlık gerçek projelerde, ekiple ve yıllarca pratikle gelir. Aracın denetimi kanıt toplar, not vermez:
tasarımın iyi olup olmadığına bir değerlendirici bakar (4-aciklama.md, rubrik).

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi, ders 01–17'de yaptıklarınız. Süre: aralarla yaklaşık 8 saat,
birkaç güne bölün. Her oturumun sonunda **Dosyaya kaydet** ile bir ara kayıt alın ve dosyayı saklayın: ara kayıtlar
teslim paketinin parçasıdır.

## 1. Brifi okuyun ve bir yapılacaklar çizelgesi çıkarın

Başvuru sayfasında Proje 1'i açın. Brifin dört bölümü vardır: arsa ve alan, gereksinimler, bilgi gereksinimleri
sayfası, teslimler. Gereksinimlerin her satırını bir kâğıda ya da bir metin dosyasına yazın ve yanına "araçta nerede"
notunu düşün: kat adı **Katlar ve akslar…** içinde, proje numarası **Proje bilgileri…** içinde, Çizen antetin
alanlarında. Bu çizelge sizin denetim çizelgenizdir; aracın denetimi aynı satırların ölçülebilenlerini okur.

Bilgi gereksinimleri sayfası ders 17'deki fikrin küçük bir alıştırmasıdır: kim istiyor, ne için, hangi bilgi, ne
zaman, hangi biçimde. Ne fazla ne eksik: brif mobilya istemiyorsa mobilya modellemek puan getirmez.

## 2. Katlar, duvar tipi, duvarlar

1. **Dosya menüsü** › **Yeni proje**; **Proje bilgileri…**: **Proje adı** `B1 Ev`, **Uzunluk birimi** **cm**, **Tamam**.
2. **Katlar ve akslar…**: 0'daki katın adını `Zemin kat`, 300'dekininkini `Çatı` yapın (ders 01, adım 1–2).
3. Dış duvar tipini çoğaltın ve adını `B1-DIS` koyun (ders 01, adım 4).
4. `B1-DIS` tipinde dört dış duvar: 1000 × 800 cm'lik bir dikdörtgen, Zemin kat'tan Çatı'ya. Sonra iç duvarlar:
   x = 600'de baştan başa bir duvar, onun sağında y = 400'de bir duvar (ders 01, adım 5).
5. Duvarlardan bir döşeme (ders 01, adım 6). İşiniz bitince **Dosyaya kaydet**: bu ilk ara kayıttır.

## 3. Mahaller, adlar ve numaralar

Üç bölmenin her birine bir mahal (*room*) koyun (ders 01, adım 9) ve her birine brifteki numarayı ve adı verin:
`01 Salon`, `02 Yatak odası`, `03 Banyo`. Aracın varsayılan adı ("Oda") yeterli değildir; denetim onu "adı
verilmemiş" sayar. Her mahalin alanı özellikler panelinde görünür: bir mahalin alanı 0 ise duvarlar onu kapatmıyordur.

## 4. Kapılar, pencereler ve işaretler

En az üç kapı ve üç pencere koyun (ders 01, adım 7–8). Her kapının ve pencerenin kendi işareti (*mark*) olmalı ve iki
öğe aynı işareti taşımamalı: `D-01`, `D-02` … ve `W-01`, `W-02` … gibi (ders 11). Denetim boş ve tekrarlanan işaretleri
ayrı ayrı gösterir.

## 5. Çatı

Dış duvarlardan, Çatı katında bir çatı (ders 03). Modelde hata olmamalı: uyarılar (!) kalabilir, hatalar kalmaz.

## 6. Listeler

İki liste (*schedule*) yapın (ders 13): bir kapı listesi (en az İşaret ve Aile ve tip alanları) ve bir mahal listesi
(Numara, Ad, Alan). Her listeden **TXT olarak ver** ile bir metin dosyası alın. Metinler son modelden alınmalı: bir
kapı ekleyip metni yenilemezseniz denetim "projenin şimdiki listesiyle uyuşmuyor" der.

## 7. Paftalar ve proje bilgileri

1. İki pafta (*sheet*) (ders 14): `A101` Zemin kat planı (Zemin kat'ın planı üstünde) ve `A102` Kesit (bir kesit ya
   da bir görünüş üstünde).
2. Her paftada Çizen alanını doldurun. Adınızı yazmak zorunda değilsiniz: baş harfleriniz ya da bir katılımcı kodu
   (ör. `Ö1`) yeterlidir. Kişisel bilgi yazmayın.
3. **Proje bilgileri…**: Proje numarası `B1-2027`, İşveren ve Proje adresi briften (brifin uydurma değerleri: gerçek
   bir kişi ya da yer değil).

## 8. Değişiklik geçmişi

Geçmiş, işin zamanla ve sizin elinizle yapıldığının kanıtıdır. Proje 1 üç şey ister:

1. İlk revizyona (*revision*) bir açıklama (`İlk teslim`) ve bir tarih (`2027-01-10`, YYYY-AA-GG) yazın:
   **Revizyonlar…** (ders 14).
2. Bir revizyon bulutu (*revision cloud*) Proje 1'de zorunlu değil, Proje 2'de ve 3'te zorunludur; denemek
   isterseniz plana bir bulut çizin.
3. En az bir ara kayıt: 2. adımın sonunda kaydettiğiniz dosya. Ara kayıt aynı projenin daha önce kaydedilmiş
   dosyasıdır; araç bunu proje kimliğinden ve projede atılan adım sayısından tanır. Başka bir projenin dosyası ya da
   teslim dosyasının bir kopyası ara kayıt sayılmaz.

Proje 2 ve 3 bunlara ek olarak verilmiş revizyonlar (**Verildi**) ve **Paftaların durumu** kaydında pafta
geçişleri ister (ders 17).

## 9. Araçta denetleyin

Komut arama kutusuna (**Komut ara**) `bitirme` yazın ya da **Tümü** içinde **Bitirme projesi denetimi**'ni açın.
**Brif** olarak Proje 1'i seçin, **Denetle**'ye basın. Her satır bir denetimdir: ✓ tutuyor, ✗ hata, ! uyarı. Bir ✗'i
düzeltin (ör. bir mahalin adını), yeniden **Denetle**: satır ✓ olur. Hepsi tutunca alt satır "Otomatik kanıt tamam"
der. Bu bir not değildir.

## 10. Teslim paketi ve paketin denetimi

Son modelden şunları dışa aktarın ve bir klasöre koyun:

- **Dosyaya kaydet**: proje dosyası (.json), ve 2. adımdaki ara kayıt;
- IFC (*Industry Foundation Classes*) dosyası (IFC4): **IFC indir**;
- **Paftaları PDF indir…**: iki pafta tek PDF'te;
- iki listenin metinleri (.txt);
- portfolyo sayfası (.html): **Dosya** › **Portfolyo** ile yapılır (ders 25); yoksa denetim yalnız uyarır, ama kanıt tamam olmaz.

Ders dosyası denetimi sayfasını açın (**Dersler** › **Ders denetimi**), dersi "Ders 18.1" seçin ve klasördeki bütün
dosyaları birlikte bırakın. Dosyalar bilgisayarınızdan çıkmaz. Sayfa her dosyayı içeriğinden tanır: hangisinin teslim
dosyası olduğunu adından değil, en çok adım atılmış olmasından bilir.

## 11. Kendi kendinize değerlendirin

Rubriği (rubric.json; 4-aciklama.md'de anlatılır) açın. Otomatik kanıtın kapsadığı satırları sayfa gösterdi. Geri
kalanları kendiniz okuyun: plan okunaklı mı, mahaller amacına uygun mu, kararlarınızı iki cümleyle anlatabiliyor
musunuz? Akran ya da eğitmen değerlendirmesi isterseniz paketi o kişiye kendiniz verirsiniz; araç hiçbir şey
yüklemez.

## Kendi kendine denetim

- [ ] Brifin her gereksinimini bir satır olarak yazdım ve araçta nerede olduğunu biliyorum.
- [ ] **Bitirme projesi denetimi** Proje 1 için "Otomatik kanıt tamam" diyor.
- [ ] Paket denetimi sayfasında hata yok; uyarıları okudum.
- [ ] Paftalarda kişisel bilgi yok; Çizen bir kod ya da baş harfler.
- [ ] Rubriğin değerlendirici satırlarını kendi işime uyguladım.
