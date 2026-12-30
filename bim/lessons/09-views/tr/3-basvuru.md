---
lesson: 09-views
kind: reference
lang: tr
title: "Başvuru: görünüm türleri, varsayılanları, kırpma ve kopyalar"
objectives: [K10.a, K10.b, K10.c, K10.d, K10.e, K10.f, K10.g, K10.h]
terms: [floor-plan, ceiling-plan, section, elevation, callout, drafting-view, view-3d, camera, section-box, crop-region, duplicate-view]
minutes: 10
tool: bim.compu.tr
---

# Başvuru: görünüm türleri, varsayılanları, kırpma ve kopyalar

Aracın görünümleri (p2a-spec §2.1, §3). Her satır aracın kuralıdır.

## Görünüm türleri

| Tür (ağaç grubu) | Nasıl yapılır | Bakışı | Varsayılanlar |
|---|---|---|---|
| Kat planı (**Kat planları**) | planlı yeni bir kat; **Yeni plan…** | kesme yüksekliğinden aşağı | 1:100; kesme 120 cm; kırpma kapalı |
| Tavan planı (**Tavan planları**) | aynı | kesme yüksekliğinden yukarı | planınki gibi; planın yerleşiminde |
| Kesit (**Kesitler**; ayrıntı kesitleri **Ayrıntılar** altında) | **Kesit**, iki tıklama | çizginin karşısına, bir derinliğe kadar; keser | 1:100; çizgili uzak kırpma; kırpma açık |
| Görünüş (**Görünüşler**) | yeni projeyle dört tane; **Görünüş** | okunun yönüne; kesmez | 1:100; kırpma açık |
| Ayrıntı çerçevesi (**Ayrıntılar**) | planda, kesitte ya da görünüşte **Ayrıntı çerçevesi ▸ ayrıntı** | üst görünümü gibi | 1:20, ince, açıklama kırpması açık |
| Görünüm çerçevesi (üst görünümün türüyle) | **Ayrıntı çerçevesi ▸ görünüm** | üst görünümü gibi | üst görünümün ölçeği |
| Başvuru çerçevesi (bir kutu, görünüm değil) | **Ayrıntı çerçevesi ▸ başvuru** | — | bir ayrıntı ya da çizim görünümünü gösterir |
| Çizim görünümü (**Çizim görünümleri**) | **Yeni çizim görünümü…** | model yok | yazılan ad ve ölçek |
| 3B (**3B**) | projede bir tane | bütün model, döndürülerek | kesit kutusu yok |
| Kamera (**3B**, "3B 1", …) | planda **Kamera**, iki tıklama | gözden hedefe | perspektif açık; göz katın 160 cm üstünde |

Adlar (bizim sözlerimiz): plan katının adını alır, ikincisi " (2)"; tavan planı "<kat> (tavan)"; "Kesit 1",
"Görünüş 1", "Ayrıntı 1", "3B 1".

Kesit kutusu: bu araçta köşeleri yazılır (**Kutu, alt köşe**, **Kutu, üst köşe**) ya da kutu 3B görünümde altı
yüzünün her birindeki tutamakla sürüklenir (yüz kendi ekseninde gider). Başka görünümlerde gösterilmez.

## Kırpma

| Özellik | Anlamı | Varsayılan |
|---|---|---|
| **Kırpma** | model ve ayrıntı elemanları kutuda kesilir | planlarda kapalı; kesit, görünüş ve çerçevelerde açık |
| **Kırpma çerçevesi görünsün** (görünüm çipi: **Çerçeve**) | kutu çizilir; kenarına tıklanınca köşeleri sürüklenebilir | Kırpma gibi |
| **Not kırpması** | bir pay büyük ikinci kutu; değdiği not çizilmez | ana görünümlerde kapalı, bağlılarda ve çerçevelerde açık |

Perspektif kameraların açıklama kırpması yoktur.

## Kopyalar

| Menü | Kopyalar | Sonra |
|---|---|---|
| **Kopyala (yalnız görünüm)** | görünüm ayarları, açıklamasız | bağımsız |
| **Kopyala (notlarıyla)** | ayarlar ve görünümün bütün açıklamaları | bağımsız |
| **Bağlı kopya** (adı "Kat 0 - 1") | ana görünümüne bağlı bir görünüm | ayarlar ve açıklamalar ortak; kendi adı ve kırpması |

Reddedilir: bağlının bağlısı; çizim ya da 3B görünümün bağlısı.

Bağlı kopyanın kendine ait olanlar. Burada: adı ve kırpması; geri kalan her şey ana görünümündür: ölçek,
ayrıntı düzeyi, biçem, görünürlük, altlık, şablon ve görünüm aralığı birlikte kalır. Bu yüzden bir bağlının paftada
kendi başlığı olamaz. Bağlı kopya bir paftaya yerleştirilebilir (ders 14).

## Silme

Bir görünümü silmek çerçevelerini, bağlılarını, açıklamalarını ve onu gösteren başvuru çerçevelerini siler.
