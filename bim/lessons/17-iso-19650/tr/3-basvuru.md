---
lesson: 17-iso-19650
kind: reference
lang: tr
title: "ISO 19650'nin temelleri ve aracın pafta durumları: başvuru"
objectives: [K20.a, K20.b, K20.c]
terms: [information-container, common-data-environment, work-in-progress, shared, published, archive, sheet, lead-appointed-party, appointing-party]
minutes: 15
---

# ISO 19650'nin temelleri ve aracın pafta durumları: başvuru

Kendi sözlerimizle bir giriş, standardın kendisi değil. Numaralar ve başlıklar ISO komitesinin kataloğundandır
(https://committee.iso.org/committee/49180/x/catalogue/), 30 Aralık 2026'da okundu; kavramlar İngiltere'nin resmî
rehberini izler (Rehber C bölümü, 1. baskı, Eylül 2020; Rehber D bölümü, 2. baskı, Şubat 2021). Başlıklar katalogdaki
İngilizce hâlleriyle verilir; Türkçe açıklamalar bizimdir, çeviri değildir.

## Serinin bölümleri (yayımlanmış)

Her başlık "Organization and digitization of information about buildings and civil engineering works, including
building information modelling (BIM) — Information management using building information modelling —" ile başlar;
aşağıda başlığın geri kalanı var.

| Bölüm | Başlık (geri kalanı) | Konusu (bizim sözlerimizle) |
|---|---|---|
| ISO 19650-1:2018 | Part 1: Concepts and principles | öteki bölümlerin kullandığı fikirler ve sözcükler |
| ISO 19650-2:2018 | Part 2: Delivery phase of the assets | bir varlık tasarlanıp yapılırken bilginin yönetimi |
| ISO 19650-3:2020 | Part 3: Operational phase of the assets | bir varlık kullanılıp işletilirken bilginin yönetimi |
| ISO 19650-4:2022 | Part 4: Information exchange | taraflar arasında bilgi alışverişi |
| ISO 19650-5:2020 | Part 5: Security-minded approach to information management | hassas bilginin güvenle ele alınması |
| ISO 19650-6:2025 | Part 6: Health and safety information | sağlık ve güvenlik bilgisi |

1., 2. ve 3. bölümlerin yeni baskıları taslak aşamasında (ISO/DIS 19650-1, -2, -3); taslaklarda başlıklar "using
building information modelling" olmadan "Information management" der. Bu ders yukarıdaki baskıları izler.

Yalnız başlığıyla anılan: ISO 7817-1:2024, "Building information modelling — Level of information need — Part 1:
Concepts and principles".

## Roller

| Terim | İngilizcesi | Kim (bizim sözlerimizle) |
|---|---|---|
| atayan taraf | appointing party | bilgiyi alır; bazı ülkelerde işveren, mal sahibi ya da iş sahibi diye anılır |
| baş atanan taraf | lead appointed party | atayan tarafla bir ataması (sözleşmesi) vardır; içinde bulunduğu teslim ekibi ile atayan taraf arasındaki bilgiyi koordine eder |
| atanan taraf | appointed party | bilgi sağlar; onu bir baş atanan taraf seçer ve atar |
| teslim ekibi | delivery team | her birinin bir baş atanan tarafı olan ekip; atayan tarafa bütün olarak teslim eder |
| görev ekibi | task team | bir bilgi kabını yazan ekip; devam eden çalışmayı yalnız o görür |

## Bilgi gereksinimleri

| Terim | İngilizcesi | Yazan | Ne der (bizim sözlerimizle) |
|---|---|---|---|
| kurumsal bilgi gereksinimleri | OIR, organizational information requirements | atayan taraf | kurumun kendi amaçları için gereken bilgi; başlangıç noktası |
| varlık bilgi gereksinimleri | AIR, asset information requirements | atayan taraf | sahip olduğu ya da işlettiği varlıklar hakkında gereken bilgi |
| proje bilgi gereksinimleri | PIR, project information requirements | atayan taraf | projenin önemli kararlarında gereken bilgi; proje başına bir takım |
| bilgi alışverişi gereksinimleri | EIR, exchange information requirements | atayan taraf, baş atanan taraf için; baş atanan taraf, atanan taraf için | bir atamanın her alışverişinde teslim edilecek olan: amaç, biçim, ne kadar |
| bilgi ihtiyacı düzeyi | level of information need | atayan taraf; baş atanan taraf onu temel alıp gerekirse daha ince ayrıntı belirler | bir amaç için bilginin ne kadar, ne ayrıntıda ve hangi nitelikte olacağını söyleme yolu: ne fazla ne eksik; terim kısaltılmaz |

OIR, AIR ve PIR birlikte EIR'ın girdileridir.

## Ortak veri ortamı (CDE)

| Terim | İngilizcesi | Anlamı (bizim sözlerimizle) |
|---|---|---|
| bilgi kabı | information container | tek parça olarak saklanan, adlandırılan ve izlenen bir dosya, belge ya da veri takımı |
| ortak veri ortamı | common data environment, CDE | kapları tutmak için üzerinde anlaşılmış iş akışı ve araçlar; atayan taraf (ya da onun adına biri) sağlar; tek bir program olmak zorunda değil |
| devam eden çalışma | work in progress, WIP | yazarı ya da görev ekibi hâlâ yapıyor; başkaları görmez |
| paylaşılan | shared | denetlenmiş ve başka ekiplerin ya da atayan tarafın görmesi için onaylanmış; koordinasyon ya da yorum için |
| yayımlanan | published | kullanım için onaylanmış: daha ayrıntılı tasarım, yapım ya da varlığın işletilmesi |
| arşiv | archive | her geçişin kaydı; her kabın nasıl geliştiğini gösteren iz |

Rehberin şemasındaki geçişler: devam eden çalışma → (denetle, incele, onayla) → paylaşılan → (incele, yetkilendir) →
yayımlanan; yorumlarla paylaşılan, devam eden çalışmaya geri döner, yayımlanmadan önce birkaç tur atılabilir.

## Aracın pafta durumları (bizim kurallarımız, sheets/states.js)

| | |
|---|---|
| Durumlar | **Devam eden çalışma** (yeni pafta), **Paylaşıldı**, **Yayımlandı** |
| Geçişler | devam eden çalışma → paylaşılan; paylaşılan → devam eden çalışma ya da yayımlanan; yayımlanan → devam eden çalışma |
| Kabul edilmeyen | devam eden çalışma → yayımlanan; notsuz (en çok 200 karakter) ya da gerçek tarihi olmayan (YYYY-AA-GG) bir geçiş |
| Kayıt | her geçiş için bir satır: sıra, tarih, paftanın o anki numarası ve adı, önceki, sonraki, not; hiç değiştirilmez, pafta silinince de kalır, proje dosyasında saklanır |
| Yapılmayan | roller ve onaylar (hepsini bir kişi oynar), paftayı kilitleme, durum kodları, adlandırma kuralları, paftalar dışındaki dosyalar |
| Nerede | paftanın özellikleri (**Bilgi kabı durumu**, **Durum ve kayıt…**); **Tümü** (0) › **Pafta ve revizyon** › **Paftaların durumu** |

## Bu dersin dışarıda bıraktıkları

- Durum kodları, revizyon kodları ve kapların adlandırılması: İngiltere rehberinde İngiltere'nin 2. bölüme ulusal ekinden
  gelirler (ulusal uygulama).
- Serinin Türkiye'de nasıl uygulandığı: bu ders için doğrulanmadı.
- Madde numaraları ve standardın sözleri: metinleri ISO ve ulusal standart kuruluşları satar.
