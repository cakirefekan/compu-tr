---
lesson: 03-roofs-attach
kind: reference
lang: tr
title: "Başvuru: izdüşüm çatıları, çatı kenarları, duvar bağlama"
objectives: [1.3.c, 1.1.c, 1.3.d]
minutes: 15
tool: bim.compu.tr
---

# Başvuru: izdüşüm çatıları, çatı kenarları, duvar bağlama

(T) tip, (Ö) örnek, (H) hesaplanır. Uzunluklar cm, açılar derece. Son sütun, doğrulandığı BimApp 2026 yardımındaki
adıdır (sources.md); doğrulanmayanlarda boştur.

## Çatı (izdüşüm)

*Çatı* sistem ailesi, *Ahşap 20* tipi (20 cm'lik tek ahşap katman).

| Parametre | Kapsam | Anlamı | BimApp |
|---|---|---|---|
| Taban seviyesi | Ö | çatının ait olduğu seviye | Base Level |
| Alt kaçıklık | Ö | o seviyeden yukarı/aşağı: çatının saçak yüksekliği (bir kenarın dış çizgisi) | Base Offset From Level |
| Eğim | Ö | eğim veren bütün kenarların eğimini birden verir; 0° ≤ eğim < 90° | Slope |
| Mahali sınırlar | Ö | | Room Bounding |
| Alan, Hacim | Ö (H) | eğimli alan; hacim | Area, Volume |
| Katmanlar, Kalınlık (H) | T | üstten alta | Thickness |

## Bir çatı kenarı (Biçim bloğu)

| Ayar | Anlamı | BimApp |
|---|---|---|
| köşesinin x, y'si | kenarın başladığı yer; bir sonraki köşede biter | |
| Eğim verir | çatı bu kenardan yükselir | Defines Roof Slope |
| Eğim | kenarın eğimi | Slope |
| Saçak | saçağın kenardan yatay olarak ne kadar dışarı taştığı | Overhang |

Biçimler: eğimli kenar yok → düz; bir → tek eğimli; karşılıklı iki → beşik; her kenar → kırma (dikdörtgende). Aracın
örtebildiği öteki izdüşümler: dik açılı L, T, U ve artı biçimleri; yoksa "Bu çatı biçimi yapılamıyor: çatıyı ikiye
bölün".

## Duvarlardan

| | |
|---|---|
| Kenarlar | duvarların dış bitmiş yüzleri boyunca, ya da **Duvarın çekirdeğine kadar uzat** ile dış çekirdek yüzleri boyunca |
| Saçak | araç çubuğundaki değer, her kenarda; sonra Biçim bloğunda kenar kenar |
| Yükseklik | duvarların üstü: üst seviyeleri ve üst kaçıklıkları, ya da altları artı serbest yükseklikleri |
| Duvarlar | kapalı bir halka; bir kez tıklanınca halka izlenir (her uç tam bir başka duvarla buluşur) |

## Duvar bağlama

| Ayar | Kapsam | Anlamı | BimApp |
|---|---|---|---|
| Üstü şuna bağlı | Ö | bir döşeme, asma tavan ya da çatı; duvarın üstü onun alt yüzünü duvar boyunca izler | Attach Top/Base (Top) |
| Altı şuna bağlı | Ö | bir döşeme; duvarın altı onun üst yüzünü izler | Attach Top/Base (Base) |
| Üstü bağlı, Altı bağlı | Ö (H) | bağlıyken evet | Top is Attached, Base Is Attached |

Kurallar: üst birden çok döşeme, tavan ve çatıyı izleyebilir: **Üstü bir ögeye daha bağla** bir öge ekler,
**Üstü ayrıca şuna bağlı** altındaki her ögenin kendi **ayır** düğmesi vardır, **Hepsini ayır** üstü ve altı çözer.
Üstün her parçası altında kaldığı ögeyi izler; iki öge duvarın üstünde örtüşürse alçak olanı izler (bizim kuralımız:
sayfa söylemiyor). Alt tek bir döşemeye bağlanır. **—** seçmek çözer; duvar **Üst seviye** / **Alt seviye**'sine ve
kaçıklıklarına döner. Bağlandığı eleman silinince duvar serbest kalır. Başka kategoriler reddedilir ("Duvar yalnız bir
döşemeye, tavana ya da çatıya bağlanır"). Seçilen birkaç duvar birlikte bağlanır (öğretici adım 4), BimApp olduğu gibi.

> **BimApp bunun adı…** *Attach Top/Base* "Select the elements to which the wall will attach" der (çoğul) ve
> *Detach All* sunar; bir döşemenin yalnız bir kısmının üstünde kalan duvar için: "only the overlapped part will attach
> to the floor." Yani BimApp bir duvar birden çok elemana, yalnız onlarla örtüştüğü yerde bağlanabilir. Bu araç üst
> için de böyle yapar; alt ise yine tek bir döşemeye bağlanır.
> https://example.invalid/removed-link

## IFC4'te

| Burada | IFC4 |
|---|---|
| Çatı | IfcRoof, PredefinedType kenarlarından FLAT_ROOF, SHED_ROOF, GABLE_ROOF, HIP_ROOF ya da FREEFORM; her eğimli yüz için bir IfcSlab (ROOF) toplar (IfcRelAggregates) |
| Bir çatı yüzünün eğimi | her çatı parçasında Pset_SlabCommon.PitchAngle |
| Bağlı duvar | gövdesi bağlı biçimde (alınlık duvarının üçgeni) olan bir IfcWall |

> **BimApp bunun adı…** son sütunlardaki adlar.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
