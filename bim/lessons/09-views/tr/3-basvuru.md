---
lesson: 09-views
kind: reference
lang: tr
title: "Başvuru: görünüm türleri, varsayılanları, kırpma ve kopyalar"
objectives: [2.2.a, 2.2.b, 2.2.c, 2.2.d, 2.2.e, 2.2.f, 2.2.g, 2.2.h]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: görünüm türleri, varsayılanları, kırpma ve kopyalar

Aracın görünümleri (p2a-spec §2.1, §3). "Bizim kuralımız": hiçbir BimApp sayfasının yapmadığı, bu aracın
seçimi. Son sütun BimApp 2026 yardım sayfasıdır (sources.md).

## Görünüm türleri

| Tür (ağaç grubu) | Nasıl yapılır | Bakışı | Varsayılanlar (alıntı değilse bizim kuralımız) | BimApp |
|---|---|---|---|---|
| Kat planı (**Kat planları**) | planlı yeni bir kat; **Yeni plan…** | kesme yüksekliğinden aşağı | 1:100; kesme 120 cm; kırpma kapalı | Floor Plan, A113 |
| Tavan planı (**Tavan planları**) | aynı | kesme yüksekliğinden yukarı (A114) | planınki gibi; planın yerleşiminde | Reflected Ceiling Plan, A113 |
| Kesit (**Kesitler**; ayrıntı kesitleri **Ayrıntılar** altında) | **Kesit**, iki tıklama | çizginin karşısına, bir derinliğe kadar; keser | 1:100; çizgili uzak kırpma; kırpma açık | A115, A116 |
| Görünüş (**Görünüşler**) | yeni projeyle dört tane; **Görünüş** | okunun yönüne; kesmez | 1:100; kırpma açık | A117, A118 |
| Ayrıntı çerçevesi (**Ayrıntılar**) | planda, kesitte ya da görünüşte **Ayrıntı çerçevesi ▸ ayrıntı** | üst görünümü gibi | 1:20, ince, açıklama kırpması açık | A119, A120, A122 |
| Görünüm çerçevesi (üst görünümün türüyle) | **Ayrıntı çerçevesi ▸ görünüm** | üst görünümü gibi | üst görünümün ölçeği | A120 |
| Başvuru çerçevesi (bir kutu, görünüm değil) | **Ayrıntı çerçevesi ▸ başvuru** | — | bir ayrıntı ya da çizim görünümünü gösterir | A121 |
| Çizim görünümü (**Çizim görünümleri**) | **Yeni çizim görünümü…** | model yok | yazılan ad ve ölçek | A123, A124 |
| 3B (**3B**) | projede bir tane | bütün model, döndürülerek | kesit kutusu yok | A127 |
| Kamera (**3B**, "3B 1", …) | planda **Kamera**, iki tıklama | gözden hedefe | perspektif açık; göz katın 160 cm üstünde (bizim kuralımız) | A125, A126 |

Adlar (bizim sözlerimiz): plan katının adını alır, ikincisi " (2)"; tavan planı "<kat> (tavan)"; "Kesit 1",
"Görünüş 1", "Ayrıntı 1", "3B 1". BimApp kesitlere ve çerçevelere verdiği adlar doğrulanmadı.

## Kırpma

| Özellik | Anlamı | Varsayılan | BimApp (A128, A132) |
|---|---|---|---|
| **Kırpma** | model ve ayrıntı elemanları kutuda kesilir | planlarda kapalı; kesit, görünüş ve çerçevelerde açık | Crop View |
| **Kırpma çerçevesi görünsün** (şerit: **Çerçeve**) | kutu çizilir; kenarına tıklanınca köşeleri sürüklenebilir | Kırpma gibi | Crop Region Visible |
| **Not kırpması** | bir pay büyük ikinci kutu; değdiği not çizilmez | ana görünümlerde kapalı, bağlılarda ve çerçevelerde açık (A128 gibi) | Annotation Crop |

Perspektif kameraların açıklama kırpması yoktur (A128: "Perspective 3D views do not support the annotation crop region.").

## Kopyalar

| Menü | Kopyalar | Sonra | BimApp (A129, A130) |
|---|---|---|---|
| **Kopyala (yalnız görünüm)** | görünüm ayarları, açıklamasız | bağımsız | Duplicate |
| **Kopyala (notlarıyla)** | ayarlar ve görünümün bütün açıklamaları | bağımsız | Duplicate with Detailing |
| **Bağlı kopya** (adı "Kat 0 - 1") | ana görünümüne bağlı bir görünüm | ayarlar ve açıklamalar ortak; kendi adı ve kırpması (bizim kuralımız) | Duplicate as Dependent |

Reddedilir (bizim kurallarımız): bağlının bağlısı; çizim ya da 3B görünümün bağlısı.

## Silme

Bir görünümü silmek çerçevelerini (A119), bağlılarını, açıklamalarını ve onu gösteren başvuru çerçevelerini siler.
