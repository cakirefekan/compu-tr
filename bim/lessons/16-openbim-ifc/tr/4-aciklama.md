---
lesson: 16-openbim-ifc
kind: explanation
lang: tr
title: "Neden açık bir dosya biçimi, neden kalıcı bir kimlik"
objectives: [K19.a, K19.b, K19.c]
terms: [ifc, spatial-structure, type, material, property-set, quantity-set]
minutes: 10
---

# Neden açık bir dosya biçimi, neden kalıcı bir kimlik

Bir binanın modeli tek bir programda kalmaz: mimar, taşıyıcı sistem mühendisi, tesisatçı, maliyetçi, yüklenici ve
işletmeci aynı binanın bilgisini kendi araçlarıyla kullanır. Herkes aynı programı kullanmak zorunda kalmasın diye
ortak, açık bir dil gerekir. IFC bu dildir: buildingSMART'ın kendi tanımıyla "an open international standard" (açık,
uluslararası bir standart), BIM verisini paylaşmak için. buildingSMART, açık dijital standartları geliştiren, kâr amacı
gütmeyen bir kuruluştur; "openBIM" de "IFC" gibi bu kuruluşun ticari markasıdır.

## Dosyada ne var

Bir IFC dosyası çoğunlukla düz metindir (STEP, ISO 10303-21). Her satır numaralı bir kayıttır: `#145=IFCWALL(...)`.
Parantezin içindeki değerler sıralıdır; duvar, kat, ilişki gibi nesnelerde (IFC'de IfcRoot'tan türeyenler) birinci
değer GlobalId'dir, üçüncüsü adı. Nokta ya da yön gibi yardımcı kayıtların GlobalId'si yoktur. Değerlerin bir kısmı
başka kayıtlara işaret eder (`#167`): duvarın yeri bir yerleştirme kaydında, şekli bir gösterim kaydında, katı bir
ilişki kaydındadır. İnceleyici bu işaretleri izleyerek ağacı, tipi, malzemeyi ve setleri bulur.

İlişkiler de kayıttır. Proje araziyi, arazi binayı, bina katları bir birleşme ilişkisiyle (`IfcRelAggregates`) kapsar;
duvarlar bir içerme ilişkisiyle (`IfcRelContainedInSpatialStructure`) bir kata bağlanır. Bu yüzden ağaç kurallarla
kurulur, ama ne kadar derin olduğu dosyayı yazanın seçimidir: örnek dosyada arazinin içinde bir arazi daha vardı.

## Tip ve örnek, özellik ve miktar

Bir duvar tipi (`IfcWallType`) o tipteki bütün duvarların ortak bilgisini taşır. Tipe bağlı bir özellik seti bütün
örneklerce paylaşılır; bir örneğe bağlı set yalnız onundur. Standardın kendi tanımladığı setlerin adı `Pset_` ile
başlar; bir programın kendi setleri bu öneki kullanmamalıdır (aracımızın kendi parametreleri bu yüzden
`compu_Parameters` setindedir). Miktar setleri (`IfcElementQuantity`) ölçülerden türetilmiş değerlerdir. Hangi
setlerin yazılacağı yazan programa ve ayarına bağlıdır: örnek dosya duvarlara miktar yazıyordu, aracımız yazmıyor.

## GlobalId neden değişmemeli

GlobalId bir nesnenin 22 karakterlik kimliğidir; standart onu "bütün yazılım dünyasında" tek olacak bir kimlik diye
tanımlar. Bir model haftalar boyunca defalarca verilir. Biri bir duvar için not yazdıysa, bir sorun bildirdiyse ya da
iki dosyayı karşılaştırıyorsa, o duvarı bir sonraki dosyada da bulabilmelidir. Kimlik her dışa aktarımda değişseydi her
yeni dosya başka bir bina gibi görünürdü. Aracımız GlobalId'yi projenin kimliğinden ve elemanın kimliğinden üretir; bu
yüzden aynı eleman her dosyada aynı GlobalId'yi alır, yeni eleman yeni bir tane.

## Sürümler: iki gerçek birlikte

IFC'nin bugünkü ISO baskısı ISO 16739-1:2024'tür; 2018 baskısı ISO'da geri çekilmiştir. buildingSMART'ın belgelerinde
ise IFC 4.3.2.0 resmî ve ISO'nun onayladığı sürüm olarak, IFC4 (ADD2 TC1) de hâlâ "Official release" olarak durur.
Yani iki sürümde yazılmış dosyalarla da karşılaşabilirsiniz. Aracımız şimdilik IFC4 yazar; inceleyici IFC2x3, IFC4 ve IFC 4.3'ü
okur. Dosyanın hangi sürümle yazıldığını başlıktaki FILE_SCHEMA söyler.

## Bir okuyucunun sınırı

Başka programlardan gelen dosyalar şekilleri çok farklı yollarla yazabilir. İnceleyici yalnız tam okuyabildiğini
çizer; okuyamadığını tahmin etmez, adını ve nedenini yazar. Bir dosyayı açan her okuyucunun böyle bir sınırı vardır:
iyi bir okuyucu sınırını söyler.

IFC belgelerinden kısa alıntılar: © buildingSMART International Ltd., CC BY-ND 4.0 (standards.buildingsmart.org).
