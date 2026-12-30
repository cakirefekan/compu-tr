---
lesson: 16-openbim-ifc
kind: how-to
lang: tr
title: "IFC inceleyici: nasıl yapılır…"
objectives: [K19.a, K19.b, K19.c]
terms: [ifc, spatial-structure, type, material, property-set, quantity-set]
minutes: 10
tool: bim.compu.tr
---

# IFC inceleyici: nasıl yapılır…

## Bir IFC dosyasını açmak

**Dosya menüsü** › **IFC dosyası aç ve incele…**, ya da Ctrl K ile **IFC incele**; dosyayı seçin. Dosyayı aracın
üstüne sürükleyip bırakmak da onu inceleyicide açar (proje dosyası ise proje olarak açılır). IFC2x3, IFC4 ve IFC 4.3
okunur; şema dosyanın başlığındaki FILE_SCHEMA'dan okunur.

## Projenin kendi IFC'sini indirmeden görmek

İnceleyicide **Bu projenin IFC'si**. Proje IFC4'e çevrilir ve inceleyicide açılır; hiçbir dosya inmez.

## Şemayı, birimleri, dosyayı yazanı görmek

Sol sütunda **Dosya** sekmesi: **Şema (FILE_SCHEMA)**, **Görünüm tanımı**, **Dosya adı**, **Yazıldığı zaman**,
**Yazan sistem**, **Birimler**, **Kayıt sayısı**.

## Bir türden kaç tane olduğunu bulmak

**Sayılar** sekmesi; bir satıra tıklayınca yalnız o türdekiler listelenir. **Ağaca dön** ile ağaca dönün.

## Bir elemanın özelliklerini okumak

Ağaçta ya da 3B'de elemana tıklayın. Sağda **Tip**, **Malzeme**, **Bulunduğu yer**, **Özellik setleri**,
**Miktarlar** ve kapalı **Öznitelikler** satırı. "tipten" yazan set tipe aittir. **Seçilene git** 3B'de ona yaklaşır;
**Sığdır** bütün modeli gösterir.

## Bir elemanı projede bulmak

Açtığınız dosya bu projeden verildiyse sağda "Bu GlobalId açık projede de var." yazar. **Projede seç** onu planda seçer.

## Neyin çizilmediğini görmek

Alt satır çizilen, kısmen çizilen ve çizilmeyen şekilleri sayar. **Eksik çizilenler** düğmesi onları listeler; bir
elemanın **3B'de** satırı nedenini yazar (okunmayan geometri türü, oyulmayan boşluk, yapılmayan kesme).
