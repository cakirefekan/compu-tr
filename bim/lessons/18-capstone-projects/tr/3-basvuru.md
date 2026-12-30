---
lesson: 18-capstone-projects
kind: reference
lang: tr
title: "Bitirme projeleri: dört brif, teslimler ve denetimin okudukları"
objectives: [K21.a, K21.b, K21.c]
terms: [room, mark, schedule, sheet, revision, revision-cloud, ifc]
minutes: 40
---

# Bitirme projeleri: dört brif, teslimler ve denetimin okudukları

Zorluğu artan dört brif. Her birinde bir arsa ve alan tanımı, düz bir gereksinim tablosu, ders 17'nin anlayışında bir
bilgi gereksinimleri sayfası (kendi sözlerimizle: bir giriş, standardın kendisi değil), teslimler ve istenen
değişiklik geçmişi var. Aşağıdaki her değer aracın bitirme denetiminin okuduğu değerdir
(bim/public/app/check/checks-capstone.js, BRIEFS). İki dilde verilen adların ikisi de kabul edilir. Briflerdeki
işverenler, adresler ve kişiler uydurmadır.

Gereksinimler aracın kendi denetimlerini kullanır. Makinece okunan bilgi gereksinimleri (IDS, buildingSMART'ın
bilgisayarın yorumlayabildiği bir standardı) düzey 2'de gelecek; henüz yapılmadı.

## Proje 1: tek katlı ev (brif 18.1)

**Arsa ve alan.** Uzun kenarı sokağa bakan 14 × 20 m düz bir arsa. İki kişilik, yaklaşık 80 m² brüt, tek katlı bir
ev: salon, yatak odası, banyo. Mahallerin toplam alanı 50 ile 90 m² arasında.

**Gereksinimler.**

| Ne | İstenen |
|---|---|
| Katlar | 0 cm'de `Zemin kat` / `Ground floor`; 300 cm'de `Çatı` / `Roof` |
| Duvarlar | en az 6; en az 4'ü `B1-DIS` duvar tipinde (bir dış duvar tipinin kopyası) |
| Döşeme, çatı | en az 1 döşeme, en az 1 çatı |
| Mahaller | en az 3; her birinin kendi adı ve numarası var, kapalı, alanı var; toplam 50–90 m² |
| İstenen mahaller | `01` `Salon` / `Living room` ≥ 20 m²; `02` `Yatak odası` / `Bedroom` ≥ 9 m²; `03` `Banyo` / `Bathroom` ≥ 3 m² |
| Kapılar, pencereler | en az 3 kapı ve 3 pencere; her birinin kendi işareti (boş değil, tekrarlanmıyor) |
| Model | hata yok (uyarılar olabilir) |
| Listeler | İşaret ve Aile ve tip alanlı bir kapı listesi; Numara, Ad, Alan alanlı bir mahal listesi |
| Paftalar | en az 2: `A101` üstünde 0 cm'deki katın planı; `A102` üstünde bir kesit ya da görünüş; her paftada Çizen dolu |
| Proje bilgileri | Proje numarası `B1-2027`; İşveren ve Proje adresi dolu |

**Bilgi gereksinimleri sayfası.**

| Soru | Bu brifteki cevabı |
|---|---|
| Kim istiyor | işveren (ders 17'nin atayan tarafı), tasarıma ilk bakış için |
| Ne için | tasarım sürmeden mahalleri ve büyüklüklerini kararlaştırmak |
| Hangi bilgi | katlar, duvarlar; adı, numarası ve alanı olan mahaller; işaretli kapılar ve pencereler; mobilya yok, taşıyıcı yok |
| Ne kadar | yukarıdaki tablodan ne fazla ne eksik: bir plan ve bir kesit, iki liste |
| Ne zaman | işin sonunda, tarihli bir revizyonla |
| Hangi biçimde | proje dosyası, IFC4, PDF olarak paftalar, metin olarak listeler |

**Değişiklik geçmişi.** Açıklaması ve tarihi (YYYY-AA-GG) olan en az 1 revizyon; en az 1 ara kayıt.

## Proje 2: merdivenli iki katlı ev ve pafta takımı (brif 18.2)

**Arsa ve alan.** Sıra evler arasında 12 × 24 m bir arsa (düz kabul edilir: araçta arazi yok). İki katlı, yaklaşık 150 m² brüt bir aile evi;
içinde düz bir merdiven, yaşama alanları zemin katta, yatak odaları üst katta.

**Gereksinimler.**

| Ne | İstenen |
|---|---|
| Katlar | 0 cm'de `Zemin kat` / `Ground floor`; 300 cm'de `1. kat` / `First floor`; 600 cm'de `Çatı` / `Roof` |
| Duvarlar | en az 10; en az 8'i `B2-DIS` duvar tipinde |
| Döşeme, çatı, merdiven | en az 2 döşeme, 1 çatı, 1 merdiven ve 1 korkuluk |
| Mahaller | en az 6, her katta en az 3; kat kuralıyla numaralı: üç hane, ilki katın sırası (zemin katta `0..`, birinci katta `1..`) |
| İstenen mahaller | `001` `Salon` / `Living room` ≥ 18 m²; `002` `Mutfak` / `Kitchen` ≥ 6 m²; `101` `Yatak odası 1` / `Bedroom 1` ≥ 10 m²; `102` `Yatak odası 2` / `Bedroom 2` ≥ 8 m²; `103` `Banyo` / `Bathroom` ≥ 3 m² |
| Kapılar, pencereler | en az 5 kapı ve 6 pencere, kendi işaretleriyle |
| Model | hata yok |
| Listeler | İşaret ve Aile ve tip alanlı kapı ve pencere listeleri; Numara, Ad, Alan, Seviye alanlı, bir paftaya konmuş bir mahal listesi |
| Paftalar | en az 4: `A101` 0 cm'deki katın planı; `A102` 300 cm'deki katın planı; `A201` bir kesit; `A202` bir görünüş; her paftada Çizen ve Kontrol eden dolu |
| Proje bilgileri | Proje numarası `B2-2027`; İşveren ve Proje adresi dolu |

**Bilgi gereksinimleri sayfası.**

| Soru | Bu brifteki cevabı |
|---|---|
| Kim istiyor | işveren ve evi fiyatlayacak bir yapımcı |
| Ne için | iki katın düzenini kararlaştırmak ve ilk fiyat için kapı ve pencereleri saymak |
| Hangi bilgi | Proje 1'deki gibi, ayrıca korkuluğuyla merdiven; yapımcının okuyabileceği kapı ve pencere listeleri |
| Ne kadar | iki katın planı, bir kesit, bir görünüş; üç liste |
| Ne zaman | işveren için verilmiş bir revizyon, sonra bulutla gösterilen bir değişiklik daha |
| Hangi biçimde | proje dosyası, IFC4, tek PDF'te paftalar, metin olarak listeler |

**Değişiklik geçmişi.** Açıklaması ve tarihi olan en az 2 revizyon, en az 1'i verilmiş (Verildi); en az 1 revizyon bulutu;
**Paftaların durumu**'nda (ders 17) paylaşılmış en az 1 pafta; en az 2 ara kayıt.

## Proje 3: üç katlı küçük ofis bloğu, bilgi gereksinimleriyle (brif 18.3)

**Arsa ve alan.** 30 × 20 m bir köşe arsa. 350 cm'lik üç katta yaklaşık 700 m² brüt küçük bir ofis bloğu; iki düz
merdiven, ofisler ve bir toplantı odası, erişilebilir bir giriş.

**Gereksinimler.**

| Ne | İstenen |
|---|---|
| Katlar | 0 cm'de `Zemin kat` / `Ground floor`; 350 cm'de `1. kat` / `First floor`; 700 cm'de `2. kat` / `Second floor`; 1050 cm'de `Çatı` / `Roof` |
| Duvarlar | en az 18; en az 12'si `B3-DIS` duvar tipinde |
| Döşeme, çatı, merdiven | en az 3 döşeme, 1 çatı, 2 merdiven ve 2 korkuluk |
| Mahaller | en az 12, her katta en az 4, kat kuralıyla numaralı |
| İstenen mahaller | `001` `Giriş holü` / `Entrance hall` ≥ 15 m²; `101` `Ofis` / `Office` ≥ 15 m²; `201` `Toplantı odası` / `Meeting room` ≥ 15 m² |
| Kapılar, pencereler | en az 12 kapı ve 18 pencere, kendi işaretleriyle |
| Kapı tipleri | kullanılan her kapı tipinde Yangın dayanımı dolu, brifin etiketleriyle: `FR-1` (dışarıya ve merdivenlere açılan kapılar) ve `FR-2` (ötekiler); Engelsiz işaretli bir tipte en az 1 kapı |
| Model | hata yok |
| Listeler | İşaret, Aile ve tip, Yangın dayanımı alanlı bir kapı listesi; İşaret ve Aile ve tip alanlı bir pencere listesi; Numara, Ad, Alan, Seviye alanlı, bir paftaya konmuş bir mahal listesi; Pafta numarası, Pafta adı, Son revizyon alanlı, bir paftaya konmuş bir pafta listesi |
| Paftalar | en az 6: üstünde pafta listesi olan `A001`; 0, 350 ve 700 cm'deki katların planlarıyla `A101`, `A102`, `A103`; `A201` bir kesit; `A301` bir görünüş; her paftada Çizen, Kontrol eden ve Pafta tarihi dolu |
| Proje bilgileri | Proje numarası `B3-2027`; İşveren, Proje adresi, Proje durumu ve Bina adı dolu |

`FR-1` ve `FR-2` brifin iki tür kapı için kendi etiketleridir; herhangi bir yönetmeliğin yangın sınıfı değildir.
Denetim, kullanılan her kapı tipinin bu iki etiketten birini taşıdığını tutar (`doors:fireRating:labels`); hangi kapının
hangisini aldığına değerlendirici bakar.

**Bilgi gereksinimleri sayfası.** Proje 3 bunu her bilgi için bir satırlık bir bilgi gereksinimleri tablosu olarak
yazar, ders 17'nin anlayışında (bir teslim için bilgi alışverişi gereksinimleri, kendi sözlerimizle):

| Bilgi | Amaç | Kim kullanır | Bilgi ihtiyacı düzeyi (ne fazla ne eksik) | Ne zaman | Biçim |
|---|---|---|---|---|---|
| katlar ve adları | her öğeyi bir kata bağlamak | herkes | yukarıdaki dört ad ve kot | ilk teslim | proje dosyası, IFC4 |
| numarası, adı, alanı olan mahaller | ofisleri kiraya vermek, alanları kararlaştırmak | işveren | her mahal kapalı; alanlar modelden | ilk teslim | mahal listesi (metin, paftada), IFC4 |
| işareti, tipi, yangın etiketi olan kapılar | kapıları fiyatlamak, yangın etiketlerini kararlaştırmak | yapımcı | işaret, aile ve tip, brifin etiketi | her verilen revizyonda | kapı listesi (metin), IFC4 |
| işareti ve tipi olan pencereler | pencereleri fiyatlamak | yapımcı | işaret, aile ve tip | her verilen revizyonda | pencere listesi (metin), IFC4 |
| pafta takımı | çizimleri incelemek ve onaylamak | işveren | yukarıdaki altı pafta, her birinde son revizyon | her verilen revizyonda | tek PDF; `A001`'de pafta listesi |
| değişiklik geçmişi | neyin ne zaman değiştiğini bilmek | herkes | tarihli revizyonlar, pafta geçişleri kaydı, ara kayıtlar | her verilen revizyonda | proje dosyası |

**Değişiklik geçmişi.** Açıklaması ve tarihi olan en az 3 revizyon, en az 2'si verilmiş (Verildi); en az 1 revizyon bulutu;
kayıtta en az 3 giriş, en az 1 pafta paylaşılmış ve 1 pafta yayımlanmış; en az 3 ara kayıt.

## Proje 4 (isteğe bağlı): serbest proje (brif 18.4)

Brifi siz yazarsınız: bildiğiniz bir bina (okulunuz, bir kütüphane, küçük bir atölye), yukarıdaki dört bölümle.
Aşağıdaki şablonu kullanın. Aracın denetimi her bitirme projesinin taşıdığı tabanı tutar; kendi tablonuzun karşılanıp
karşılanmadığına değerlendirici bakar (rubrikte "brif" ölçütü). Taban, ikisinde de bulunan sayılarda en az Proje 1'inkidir;
çatı istenmez, çünkü serbest bir brif bir iç mekân olabilir.

| Denetimin her serbest brifte tuttuğu | İstenen |
|---|---|
| Katlar | en az 2 |
| Duvarlar, döşemeler | en az 6 duvar, 1 döşeme |
| Mahaller | en az 4, her birinin kendi adı, numarası ve alanı var |
| Kapılar, pencereler | her birinden en az 3, kendi işaretleriyle |
| Listeler | İşaret ve Aile ve tip alanlı bir kapı listesi; Numara, Ad, Alan alanlı bir mahal listesi |
| Paftalar | en az 3, her birinde bir görünüm ya da liste; Çizen dolu |
| Proje bilgileri | Proje numarası dolu |
| Değişiklik geçmişi | açıklamalı ve tarihli en az 1 revizyon, kayıtta 1 giriş, 1 ara kayıt |

Gereksinim tablosu şablonu (brifinize kopyalayın):

| Ne | İstenen | Nasıl denetlenir (aracın denetimi ya da "değerlendirici") |
|---|---|---|
| … | … | … |

## Teslimler (her brifte)

| Teslim | Araçta | Denetimin okuduğu |
|---|---|---|
| proje dosyası (.json) | **Dosyaya kaydet** | gereksinim tablosundaki her şey; teslim dosyası en çok adım atılmış olandır |
| ara kayıtlar (.json) | bir oturumun sonunda **Dosyaya kaydet** | aynı projenin kimliği, daha az adım, sırayla |
| IFC4 (.ifc) | **IFC indir** | yapı katları, alan miktarı olan mahaller, Tag'i olan kapı ve pencereler, merdivenler; teslim edilen projenin kendi dışa aktarımı olduğu (IfcProject'in GlobalId'si, projenin katlarındaki yapı katları) |
| paftalar (.pdf) | **Paftaları PDF indir…** | projenin her paftası için en az bir sayfa; PDF'in başlığı projenin adı, sayfaları projenin her pafta numarasını taşıyor |
| listeler (.txt) | her listede **TXT olarak ver** | başlıkları ve satırları projenin şimdiki listesi olan bir metin |
| portfolyo sayfası (.html) | **Dosya › Portfolyo** (ders 25) | aracın yaptığı sayfa (aracın işareti ve en az bir proje); ağdan ya da başka dosyalardan hiçbir şey yüklemiyor, betik çalıştırmıyor. Yoksa uyarıdır, ama kanıt o zaman tamam olmaz. Kişisel veri taşıyıp taşımadığına değerlendirici bakar |

Bir paketin dosyaları ders dosyası denetimi sayfasında (`app/check/?lesson=18.1` … `18.4`) ya da
`node bim/lessons/18-capstone-projects/check.mjs <1|2|3|4> <dosyalar…>` ile birlikte denetlenir. Hiçbir şey bir yere
gönderilmez. Paket açık dosyalardan oluşan bir klasördür; ISO 21597-1:2020'nin bilgi kabı biçimi değildir.

## Ölçüte göre denetimler

| Rubrik ölçütü | Denetim kimlikleri |
|---|---|
| model | `level:<cm>`, `levels`, `walls`, `walltype`, `floors`, `roofs`, `stairs`, `railings`, `model:errors` |
| bilgi | `rooms`, `rooms:named`, `rooms:area`, `rooms:total`, `room:<numara>`, `rooms:numbering`, `rooms:perStorey`, `doors`, `doors:marks`, `doors:fireRating`, `doors:fireRating:labels`, `doors:accessible`, `windows`, `windows:marks`, `info`, `info:number` |
| belgeleme | `schedule:<kategori>`, `sheets`, `sheets:content`, `sheet:<numara>`, `sheets:<alan>`, `pdf:pages`, `pdf:project`, `txt:<kategori>` |
| alışveriş | `ifc:read`, `ifc:storeys`, `ifc:spaces`, `ifc:doors`, `ifc:windows`, `ifc:stairs`, `ifc:project`, `ifc:levels` |
| geçmiş | `history:revisions`, `history:issued`, `history:clouds`, `history:journal`, `history:shared`, `history:published`, `history:saves` |
| paket | `deliver:<tür>`, `project:read`, `portfolio:made`, `portfolio:offline` |
