---
lesson: 01-levels-types
kind: reference
lang: tr
title: "Başvuru: parametreler, kapsam, formül dili"
objectives: [1.1.a, 1.1.b, 1.2.b, 1.3.a, 1.7.a, 1.7.c, 2.1.a, 2.4.b, 2.4.c]
minutes: 20
tool: bim.compu.tr
---

# Başvuru: parametreler, kapsam, formül dili

Bu derste kullanılan parametreler. (T) tip, (Ö) örnek, (SO) salt okunur, araç hesaplar. Uzunluklar cm, alanlar m².
Son sütun, aynı kavramın BimApp 2026 yardımındaki adıdır (sayfalar sources.md'de, A5–A22); boşsa ad doğrulanmadı ya da
derste geçmiyor.

## Model zinciri

**Kategori › aile › tip › örnek.** Kategori sabittir (duvar, döşeme, kapı, pencere, oda, seviye, aks, …). Sistem
aileleri (duvar, döşeme, seviye, aks, oda, …) her projede vardır, silinmez; tipleri çoğaltılabilir. Yüklenebilir
aileler (kapı, pencere, kolon, bileşen) aracın kütüphanesinden projeye yüklenir. Projeye özel tek seferlik aileler bu
araçta yoktur.

## Seviye

| Parametre | Kapsam | Anlamı | BimApp |
|---|---|---|---|
| Ad | Ö | seviyenin adı | Name |
| Kot | Ö | ±0'a göre yükseklik | Elevation |
| Bina katı | Ö | işlevsel bir kat mı; IFC'de kat (IfcBuildingStorey) olarak yazılır | Building Story |
| Planı var | Ö | proje ağacında kendi kat planı ve tavan planı var mı | (Make Plan View, seviye eklenirken) |

Seviye silmek: seviyeye bağlı eleman varken reddedilir; ileti onları sayar ("Kullanılıyor: …"). Son seviye
silinemez.

> **BimApp bunun adı…** *Make Plan View* "is enabled by default" ve böyle bir seviyenin "has an associated floor plan
> view and a reflected ceiling plan view": burada da öyle. Seviye silmekte BimApp ayrılır: "BimApp also deletes
> associated views and model elements that are hosted by the level"; önce onları sayan bir uyarı gelir ("You can
> cancel the deletion request if needed."). Bu araç ise reddeder.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## Aks

| Parametre | Kapsam | Anlamı |
|---|---|---|
| Ad | Ö | balondaki ad, projede tek; sıradaki aks devamını alır |
| Baştaki balon, Sondaki balon | Ö | balon hangi uçta görünür |

## Duvar

| Parametre | Kapsam | Anlamı | BimApp |
|---|---|---|---|
| Alt seviye | Ö | alt ucun bağlı olduğu seviye | Base Constraint |
| Alt kaçıklık | Ö | o seviyeden yukarı/aşağı | Base Offset |
| Üst seviye | Ö | üst ucun seviyesi ya da yok (*—*) | Top Constraint |
| Üst kaçıklık | Ö | üst seviyeden yukarı/aşağı | Top Offset |
| Serbest yükseklik | Ö (SO, üst seviye verilmişken) | üst seviye yoksa elle; tabandan yukarı | Unconnected Height |
| Konum çizgisi | Ö | çizilen çizginin duvarın hangi düzlemi olduğu: duvar ortası, çekirdek ortası, dış/iç bitmiş yüz, çekirdeğin dış/iç yüzü | Location Line |
| Mahali sınırlar | Ö | oda (mahal) sınırının parçası mı | Room Bounding |
| Uzunluk, Alan, Hacim | Ö (SO) | geometriden | |
| Katmanlar | T | dıştan içe: işlev, malzeme, kalınlık, çekirdek | Structure |
| Genişlik | T (SO) | katmanların toplamı | Width |
| İşlev | T | dış / iç | Function |
| Taşıyıcı, Yangın dayanımı | T | IFC'de Pset_WallCommon'a yazılır | |

Katman kuralları: en az bir çekirdek katmanı; çekirdek katmanları bitişik ve 0'dan kalın; zar (membran) tam 0; diğer
katmanlar en az 0,4 cm; işlev sırası (taşıyıcı, alt yapı, ısı / hava, kaplama 1, kaplama 2) çekirdekten her iki yüze doğru
geriye gitmez. Bu araçta bir katmanın önceliği, işlevinin bu sıradaki yeridir.

> **BimApp bunun adı…** Aynı altı işlev (Structure, Substrate, Thermal/Air Layer, Membrane Layer, Finish 1,
> Finish 2) 2026 tarihli bir sayfada listelenir; Structure "Layer that supports the remainder of the wall, floor, or
> roof." BimApp 2026'da yeni: "The layer function and layer priority are no longer defined in a single setting."; öncelik
> işlevden ayrı değiştirilebilir. Bu araç ikisini bağlı tutar.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## Döşeme

| Parametre | Kapsam | Anlamı | BimApp |
|---|---|---|---|
| Seviye | Ö | bağlı olduğu seviye | Level |
| Seviyeden yükseklik | Ö | üst yüzün seviyeye göre yeri | Height Offset from Level |
| Mahali sınırlar | Ö | | Room Bounding |
| Alan, Çevre, Hacim | Ö (SO) | | Area |
| Katmanlar, Kalınlık (SO) | T | üstten alta | |

## Kapı ve pencere

| Parametre | Kapsam | Anlamı | BimApp |
|---|---|---|---|
| Seviye | Ö (SO) | barındıran duvarın taban seviyesi | Level |
| Denizlik yüksekliği | Ö | seviyeden alt kenara | Sill Height |
| Lento yüksekliği | Ö (SO) | denizlik + yükseklik | Head Height |
| Yönü ters, Kanadı ters (Yönü çevir, Kanadı çevir düğmeleri) | Ö | açılış yönü (kapı) | |
| Genişlik, Yükseklik, Kasa genişliği, Kasa derinliği, Malzeme | T | bu araçta tip değerleridir | |

Kapı ve pencere bir duvara barınır; duvarda boşluk açar, duvarla birlikte taşınır.

## Oda (araçta: Mahal)

| Parametre | Kapsam | Anlamı | BimApp |
|---|---|---|---|
| Ad, Numara | Ö | numara projede tek | Name, Number |
| Üst sınır seviyesi, Üst sınır kaçıklığı | Ö | odanın üst sınırı: bir seviye ve ondan öteleme | Upper Limit, Limit Offset |
| Alan, Çevre, Hacim | Ö (SO) | oda sınırlayan elemanlardan; bu araçta duvarların bitiş yüzlerinden | Area |
| Kapalı | Ö (SO) | sınır kapanıyor mu | |

## Kapsam kuralları

- Tip değeri tipteki **bütün** örnekleri değiştirir; örnek değeri yalnız o örneği.
- Özellikler panelinde tip ve örnek ayrı bloklardadır. Tip bloğu orada değiştirilmez: **Tipi düzenle**.
- Salt okunur değerler hesaplanır; elle yazılamaz, formül de alamaz.
- **Çoğalt** bütün tip değerlerini (katmanlar dahil) yeni bir ada kopyalar. Ailenin elemanları seçiliyse **Yeni tipi
  seçili elemanlara ver** işaretli gelir ve **Uygula** onlara yeni tipi verir; tiplerini korumak için işareti
  kaldırın. (BimApp gibi: "the new type is assigned to the selected element", sources.md A74.)
- Bir tip, kullanan eleman varken ya da ailenin son tipiyken silinemez.

## Formül dili

Formüller yüklenebilir ailelerin parametrelerinde durur ve ailenin bütün tiplerinde (tip formülü) ya da bütün
örneklerinde (örnek formülü) çalışır.

| | |
|---|---|
| İşlemler | `+ - * / ^`, tekli `-`, parantez |
| Fonksiyonlar | `sqrt abs sin cos tan asin acos atan round roundup rounddown pi`, `if(koşul, a, b)`, `and or not` |
| Karşılaştırma | `<  >  =`; `<=` ve `>=` yoktur, yerine `not(a > b)` |
| Mantık değerleri | `evet`/`hayır` (EN: `yes`/`no`) |
| Sayılar | ondalık **nokta** (`1.5`); argüman ayırıcı virgül ya da noktalı virgül |
| Birimler | `mm cm m`, açı `°` ya da `deg`: `90 cm`, `2.4 m`, `30°` |
| Adlar | parametre adları büyük-küçük harfe duyarlı; boşluklu adlar olduğu gibi (`Kasa genişliği * 2`); hazır parametreler iki dilde de yazılabilir |
| Yok | `log`, `ln`, `exp`, metin fonksiyonları |

Birim kuralları:

| İşlem | Kural |
|---|---|
| `a + b`, `a - b` | iki taraf aynı tür (uzunluk + uzunluk) |
| `a * b`, `a / b` | uzunluk kuvvetleri toplanır/çıkar: uzunluk × uzunluk = alan |
| `sqrt(a)` | alanın kökü uzunluktur |
| `sin cos tan` | açı alır, sayı verir; `asin acos atan` tersini; açılar derece |
| `round` vb. | birimi korur; uzunluk cm olarak yuvarlanır: 10 cm adımla `round(Genişlik / 10 cm) * 10 cm` |
| `if(k, a, b)` | `k` mantık değeri, `a` ve `b` aynı tür |
| birimsiz sayı | düz sayıdır; **birimi tahmin edilmez**: `Genişlik + 10` hatadır ("10 cm mi?") |
| sonuç | parametrenin türüne uymalı: uzunluğa uzunluk, alana alan |

Hatalar: sözdizimi, bilinmeyen ad, bilinmeyen fonksiyon, argüman sayısı, birim, tür, kapsam (tip formülü örnek
parametresi kullanamaz), döngü (A → B → A; kendi kendine başvuru da döngüdür), uygulanmamış (`<=`, `log`), tanım dışı
(negatif sayının kökü, sıfıra bölme). İlk yedisi formül yazılırken bulunur ve formül kaydedilmez; tanım dışı hatalar
değerlere bağlıdır, elemanda uyarı olarak görünür.

> **BimApp bunun adı…** Formül işlemleri ve fonksiyonları BimApp listesindendir (BimApp ayrıca `log`, `ln`,
> `exp` vardır); BimApp de parametre adları büyük-küçük harfe duyarlıdır ve `<=`, `>=` yoktur. BimApp birimsiz
> sayının birimini tahmin eder; bu araç etmez.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
