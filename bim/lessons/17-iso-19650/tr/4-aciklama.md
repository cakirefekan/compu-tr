---
lesson: 17-iso-19650
kind: explanation
lang: tr
title: "Bilgi neden yönetilir: ISO 19650'ye bir giriş"
objectives: [K20.a, K20.b, K20.c]
terms: [information-container, common-data-environment, work-in-progress, shared, published, archive, sheet, lead-appointed-party, appointing-party]
minutes: 15
---

# Bilgi neden yönetilir: ISO 19650'ye bir giriş

> **Bir giriş, standardın kendisi değil.** Buradaki her şey bizim sözlerimizledir. İngiltere'nin resmî rehberini izler
> (UK BIM Framework, bugün BSI ve nima'nın IMI Framework'ü: Rehber C bölümü, Eylül 2020, ve D bölümü, Şubat 2021); rehber
> 1. ve 2. bölümlerin 2018 baskılarını, D bölümü 3. bölümü de anlatır. Standardın metinlerini ISO ve ulusal standart kuruluşları satar; bu ders
> onlardan alıntı yapmaz. Hukuki görüş ve sertifika değildir.

## Bilgi de bir varlıktır

Bir bina duvarlardan, döşemelerden, kapılardan ve onlar hakkındaki bilgiden oluşur: çizimler, modeller, listeler,
raporlar, kılavuzlar. Bina bu bilgiyle yapılır ve işletilir. Hangi çizimin son çizim olduğunu, kimin onu ne için
kullanabileceğini kimse bilmezse hatalar binaya girer. ISO 19650, bu bilgiyi binanın bütün ömrü boyunca yönetmek için
bir uluslararası standart serisidir: doğru bilgi, bir amaç için, doğru tarafa, doğru zamanda ulaşsın diye.

## Altı bölümlük bir seri

1. bölüm fikirleri ve sözcükleri verir; 2. bölüm bunları bir varlık tasarlanıp yapılırken (*delivery phase*, teslim
evresi), 3. bölüm kullanılıp işletilirken (*operational phase*, işletme evresi) uygular. 4. bölüm bilgi alışverişi,
5. bölüm hassas bilgi, 6. bölüm sağlık ve güvenlik bilgisi hakkındadır. Başvuru bölümü numaralarını, yıllarını ve
başlıklarını ISO kataloğundaki gibi listeler. 1–3. bölümlerin yeni baskıları taslak aşamasında; bu ders yayımlanmış
olanlara bağlı kalır ve hangileri olduğunu söyler.

## Kim kimdir

Bir projenin tarafları vardır; bilgiyle ne yaptıklarına göre adlandırılırlar:

- **Atayan taraf** (*appointing party*) bilgiyi alır. Bazı ülkelerde bu rol işveren, mal sahibi ya da iş sahibi diye
  anılır.
- **Baş atanan taraf** (*lead appointed party*) onun atadığı taraftır, örneğin bir tasarımcı ya da ana yüklenici.
  İçinde bulunduğu **teslim ekibi** (*delivery team*) ile atayan taraf arasındaki bilgiyi koordine eder; her teslim
  ekibinin bir baş atanan tarafı vardır.
- **Atanan taraf** (*appointed party*) bilgi sağlar; onu bir baş atanan taraf seçer ve atar: bir danışman, bir uzman,
  bir alt yüklenici.

Bir firma bir projede baş atanan taraf, ötekinde atanan taraf olabilir. Bu adlar şirketleri değil rolleri anlatır.

## Önce gereksinimler

Seri alıcıdan başlar: bilgi, onu bir amaç için isteyen biri için üretilir. Bu yüzden bir şey çizilmeden önce atayan
taraf neye ihtiyaç duyduğunu yazar:

- **OIR** (kurumsal bilgi gereksinimleri): kurumun kendi amaçları için gereken bilgi. Başlangıç noktası.
- **AIR** (varlık bilgi gereksinimleri): sahip olduğu ya da işlettiği varlıklar hakkında gereken bilgi.
- **PIR** (proje bilgi gereksinimleri): projenin önemli kararlarında gereken bilgi. Proje başına bir takım.

Bu üçü **EIR**'ın (bilgi alışverişi gereksinimleri) girdileridir: bir atamanın her alışverişinde ne teslim edileceği,
hangi amaçla, hangi biçimde ve ne kadar. Atayan taraf her baş atanan taraf için EIR yazar; her baş atanan taraf da
kendi atanan tarafları için. Gereksinimler öbür yönde ve ekipler arasında da akar: her tarafın bir başkasından bilgiye
ihtiyacı olabilir.

"Ne kadar"ın bir adı var: **bilgi ihtiyacı düzeyi** (*level of information need*). Bir amacın gerektirdiği niteliği,
miktarı ve ayrıntıyı anlatır: ne fazla ne eksik. Amacın gerektirdiğinden fazlası israftır; eksiği risktir. ISO
7817-1:2024 ("Building information modelling — Level of information need — Part 1: Concepts and principles") bu fikir
hakkındadır; bu ders yalnız adını anar. Rehber bu terimin kısaltılmamasını ister.

## Ortak veri ortamı

Kaplar bir **ortak veri ortamında** (CDE) durur: onları tutmak için üzerinde anlaşılmış iş akışı ve onu destekleyen
araçlar. Rehber, projenin CDE'sini atayan tarafın (ya da onun adına birinin) sağlayıp yönettiğini ve bunun tek bir
program olmak zorunda olmadığını söyler: önce iş akışı gelir, sonra araçlar.

Bir kap durumlardan geçer:

- **Devam eden çalışma**: yazarı ya da görev ekibi hâlâ yapıyor; başkaları görmez.
- **Paylaşılan**: denetlenmiş, incelenmiş ve başkalarının görmesi için onaylanmış; koordinasyon ya da yorum için.
  Yorumlar onu devam eden çalışmaya geri gönderir; bir kap birkaç tur atabilir.
- **Yayımlanan**: incelenmiş ve kullanım için yetkilendirilmiş; tasarımı ilerletmek, yapmak ya da varlığı işletmek
  için. Rehberin şemasında baş atanan taraf onaylar, atayan taraf kabul eder.
- **Arşiv**: her geçişin kaydı; her kabın nasıl geliştiğinin izi.

Sıra önemlidir: paylaşılan şeye bakılır, ondan henüz yapı yapılmaz; yalnız yayımlanandan yapılır.

## Araç ne yapar, ne yapmaz

Araçta her pafta, üç durumdan birinde olan bir kaptır; her geçiş kayda tarihli ve notlu bir satır yazar. Bu,
durumların sırasını ve her geçişin neden bir gerekçe istediğini çalışmaya yeter. Bir CDE değildir:

- bütün rolleri bir kişi oynar; sizden başka denetleyen, onaylayan ya da kabul eden yoktur;
- durum bir etikettir; pafta düzenlenebilir kalır, sabit kopya indirdiğiniz PDF'tir;
- yalnız paftaların durumu var; modelin, listelerin ya da başka dosyaların yok;
- geri al, son adımı kayıttaki satırıyla birlikte geri alır; gerçek bir arşiv onu saklardı.

## Uluslararası ve ulusal

ISO 19650 uluslararasıdır. Her ülke kendi uygulamasını ekler. İngiltere rehberi, İngiltere'deki kullanımın 1. ve 2.
bölümlere ulusal önsözler ve 2. bölüme bir İngiltere ulusal ekiyle desteklendiğini söyler; rehberde durum kodları
(paylaşılan ya da yayımlanan bir kabın ne için kullanılabileceğini söyleyen kodlar), revizyon kodları ve adlandırma
kuralları o ekten gelir. Ulusaldırlar; bu yüzden bu ders onları öğretmez ve aracın bir adlandırma kuralı yoktur. Serinin
Türkiye'de nasıl uygulandığı bu ders için doğrulanmadı: projenizin bilgi gereksinimlerine bakın.

## Buradan nereye

Bu yolun 2. düzeyinin bunu ilerletmesi planlanıyor: bilgisayarın denetleyebildiği gereksinimler (IDS), taraflar
arasında izlenen sorunlar (BCF) ve daha dolu bir bilgi teslim alıştırması. Bir şeye bakmak için yer yine standartlar ve
rehberlerdir.
