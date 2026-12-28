---
lesson: 05-columns-edit
kind: explanation
lang: tr
title: "Aileler neden yüklenir? Yeniden çizmek yerine neden kopyalanır?"
objectives: [2.4.a, 2.4.b, 1.5.c, 1.8.a]
minutes: 10
tool: bim.compu.tr
---

# Aileler neden yüklenir? Yeniden çizmek yerine neden kopyalanır?

## İki tür aile, iki tür karar

Duvar şantiyede yapılır: tuğla tuğla, katman katman, yerinde. Belli kesitte bir kolon, bir kapı, bir pencere, bir
masa ise ürüne daha yakındır: biri biçimlerine bir kez karar vermiştir, proje onları kullanır. BIM programları bu
farkı korur. Duvarlar, döşemeler, çatılar, kat seviyeleri ve akslar **sistem aileleridir**: program onları nasıl
yapacağını bilir, her projede vardır, siz yalnız yeni tipler yaparsınız. Kapılar, pencereler, kolonlar ve mobilya
**yüklenebilir ailelerdir**: biçimleri projenin dışında, bir kitaplıkta tanımlıdır ve proje yalnız gerekenleri alır.
Vendor sayfası (sources.md A36) aynı çizgiyi çizer: yüklenebilir aileler "created in external RFA files",
sistem aileleri önceden tanımlıdır.

Yüklemenin bir bedeli ve bir yararı vardır. Proje küçük kalır, kitaplık tipindeki her kolon aynıdır; ama
yüklenmemiş bir aile yerleştirilemez. Kolon aracı bu yüzden projede hiç kolon ailesi yoksa sizin yerinize bir tane
yükler: küçük bir kolaylık, ama düşünce aynıdır.

Üçüncü tür, **yerinde aile**, tek bir proje için modellenen, tek tipli bir aileye sahip tek seferlik bir elemandır
(A36). Tuhaf bir eleman için işe yarar, alışkanlık olunca zarar verir: tekrar etmez, tiplerin hiçbir yararı ona
uygulanmaz. Bu araç onu bilerek dışarıda bırakır.

## Neden aks, sonuç kolon

Taşıyıcı aks düzeni açıklıklar hakkında bir karardır: burada bir yönde 5 m, öteki yönde 6 m. Kolonlar kesişimlere
oturur, çünkü yüklerin nereden ineceğini aks düzeni söyler. Araç bu yüzden kesişimleri yakalar, IFC'nin kolon
varlığı bu yüzden "often is aligned with a structural grid intersection" diye tanımlanır (sources.md C27), ve ayna
görevi bu yüzden kolonların mutlak koordinatlarını değil aralarındaki uzaklıkları denetler: arazide başka bir yere
taşınmış bir model yine doğrudur.

BimApp bir kolon aksı taşınınca onu izleyebilir (*Moves With Grids*, A42); aracın kolonu da öyle (**Akslarla
taşınır**, başlangıçta açık): karar akstır, kolon onu izler. Aks düzeltilince yerinde kalması gereken bir kolonda
kapatın.

## Kopya kararı da yanında taşır

Altı kolonu tek tek yerleştirmek, altı kez yanlış tipi ya da yanlış seviyeyi seçme fırsatıdır. Bir kolonu kopyalamak
o kolonun bildiği her şeyi taşır: tipini, seviyelerini, kaçıklıklarını, mahali sınırlayıp sınırlamadığını. Yalnız
yeri değişir. Yazılan bir uzaklık kopyayı aks kadar kesin yapar; kesişimin yakınına bir tıklama öyle olmayabilir.

Taşı ve döndür için de aynısı geçerlidir: bir elemanın nerede olduğunu değiştirirler, ne olduğunu asla. Döndür bir
kolonun **Dönüş**'ünü de değiştirir; o da nerede olduğunun bir parçasıdır. Taşırken tipi ya da bir seviyeyi
değiştiren bir araç bir sürpriz olurdu; BIM işinin çoğu sürprizlerden kaçınmaktır.

## Geri al yöntemin parçasıdır

Ders bir kolonu akstan uzaklaştırıp sonra geri alıyor. Bu bir hile değil: BIM'de bir değişikliği denersiniz, başka
neyin değiştiğine bakarsınız (burada: o kolondan başka hiçbir şey) ve tutarsınız ya da geri alırsınız. Geçmiş yüz
adım tutar; onu kullanmak elle onarmaktan ucuzdur.
