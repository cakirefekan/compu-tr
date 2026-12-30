---
lesson: 02-openings-ceilings-components
kind: how-to
lang: tr
title: "Nasıl yapılır: duvar boşlukları, şaftlar, asma tavanlar, bileşenler"
objectives: [K02.c, K03.b, K04, K03.d]
terms: [opening, shaft, ceiling, component, base-constraint, top-constraint, offset, host, sill-height]
minutes: 15
tool: bim.compu.tr
---

# Nasıl yapılır: duvar boşlukları, şaftlar, asma tavanlar, bileşenler

Kısa tarifler. Parametreler 3-basvuru.md'de, nedenleri 4-aciklama.md'de.

## Duvarda dikdörtgen bir delik açmak

1. Duvarın alt seviyesinin planında **Boşluk**'u seçip duvarın üstünde deliğin ortasının geleceği yere tıklayın.
2. **Bu elemanın değerleri**'nde **Genişlik**, **Yükseklik** ve **Denizlik yüksekliği**'ni (duvarın alt seviyesinden)
   verin.
3. "Boşluk duvarın dışına taşıyor" derse delik duvardan geniş ya da yüksektir: küçültün ya da indirin.

Kapı ya da pencere için onun yerine **Kapı** ya da **Pencere**'yi kullanın: kendi boşluklarını açar ve doldururlar.

## Birkaç döşemeyi delen bir şaft açmak

1. Bir planda **Şaft**'ı, sonra **Dikdörtgen**'i (iki köşe) ya da **Çokgen**'i (köşeler, sonra yine ilk nokta ya da
   Enter) seçin.
2. **Bu elemanın değerleri**'nde **Alt seviye** ve **Alt kaçıklık**, **Üst seviye** ve **Üst kaçıklık**'ı verin.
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

Seçin › **Biçim** grubu › bir köşenin x ya da y'sini değiştirin, birinden sonra nokta ekleyin (+) ya da silin (×).

## Bir mobilya yerleştirmek

1. Aile projede yoksa: Proje panelinde **Aileler ve tipler** › **Kitaplıktan yükle…** altında ona tıklayın.
2. Duracağı seviyenin planını açın, **Bileşen**'i seçin, **Tip** seçicisinde tipi seçin, tıklayın.
3. **Bu elemanın değerleri**'nde: döndürmek için **Dönüş**, seviyesinin üstüne kaldırmak için **Kaçıklık**; başka bir
   seviyeye almak için **Seviye**.
4. Boyutunu bütün kopyaları için değiştirmek için tipi değiştirin (**Tipi düzenle…**); yalnız birinde değiştirmek için
   önce tipi çoğaltın.
