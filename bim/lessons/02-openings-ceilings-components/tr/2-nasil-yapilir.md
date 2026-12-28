---
lesson: 02-openings-ceilings-components
kind: how-to
lang: tr
title: "Nasıl yapılır: duvar boşlukları, şaftlar, asma tavanlar, donatılar"
objectives: [1.2.c, 1.3.b, 1.4, 1.3.d]
minutes: 15
tool: bim.compu.tr
---

# Nasıl yapılır: duvar boşlukları, şaftlar, asma tavanlar, donatılar

Kısa tarifler. Parametreler 3-basvuru.md'de, nedenleri 4-aciklama.md'de.

## Duvarda dikdörtgen bir delik açmak

1. Duvarın alt seviyesinin planında **Boşluk**'u seçip duvarın üstünde deliğin ortasının geleceği yere tıklayın.
2. **Örnek parametreleri**'nde **Genişlik**, **Yükseklik** ve **Denizlik yüksekliği**'ni (duvarın alt seviyesinden)
   verin.
3. "Boşluk duvarın dışına taşıyor" derse delik duvardan geniş ya da yüksektir: küçültün ya da indirin.

Kapı ya da pencere için onun yerine **Kapı** ya da **Pencere**'yi kullanın: kendi boşluklarını açar ve doldururlar.

## Birkaç döşemeyi delen bir şaft açmak

1. Bir planda **Şaft**'ı, sonra **Dikdörtgen**'i (iki köşe) ya da **Çokgen**'i (köşeler, sonra yine ilk nokta ya da
   Enter) seçin.
2. **Örnek parametreleri**'nde **Alt seviye** ve **Alt kaçıklık**, **Üst seviye** ve **Üst kaçıklık**'ı verin.
3. Denetleyin: bir döşeme, asma tavan ya da çatı yalnız gövdesi şaftın altıyla üstü arasındaki yükseklikle
   örtüşüyorsa kesilir. Tam döşemenin üst yüzünden başlayan şaft o döşemeyi kesmez; ona eksi bir **Alt kaçıklık**
   verin.
4. "Şaft elemanın kenarına değiyor; o elemanı kesmedi" derse şaft elemanın sınırının üstünden geçiyordur: tümüyle
   içeri alın ya da elemanın sınırını değiştirin.

## Bir odaya asma tavan koymak

- **Kendiliğinden:** **Asma tavan** › **Mahalden (tıkla)** › duvarlarla kapalı bir alanın içine tıklayın.
- **Çizerek:** **Asma tavan** › **Dikdörtgen** ya da **Çokgen** › sınırı çizin.

Sonra **Seviyeden yükseklik**'i (alt yüzü) verin. Tıklama "Burada duvarlarla kapalı bir alan yok" derse duvarlar bir
halka kapatmıyordur: bir aralık ya da **Mahali sınırlar**'ı kapalı bir duvar arayın.

## Yerleştirdikten sonra asma tavanın ya da döşemenin sınırını değiştirmek

Seçin › **Biçim** bloğu › bir köşenin x ya da y'sini değiştirin, birinden sonra nokta ekleyin (+) ya da silin (×).

## Bir mobilya yerleştirmek

1. Aile projede yoksa: proje ağacında **Kitaplık (yükle)** altında ona tıklayın.
2. Duracağı seviyenin planını açın, **Donatı**'yı seçin, **Tip** seçicisinde tipi seçin, tıklayın.
3. **Örnek parametreleri**'nde: döndürmek için **Dönüş**, seviyesinin üstüne kaldırmak için **Kaçıklık**; başka bir
   seviyeye almak için **Seviye**.
4. Boyutunu bütün kopyaları için değiştirmek için tipi değiştirin (**Tipi düzenle**); yalnız birinde değiştirmek için
   önce tipi çoğaltın.

> **BimApp bunun adı…** *Wall Opening* (görünüşte ya da kesitte çizilir), *Shaft* (*Base Constraint* ve *Top
> Constraint* ile), *Automatic Ceiling* ve *Sketch Ceiling*, *Place a Component*.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
