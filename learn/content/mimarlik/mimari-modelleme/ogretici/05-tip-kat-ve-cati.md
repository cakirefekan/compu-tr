---
title: Tip kat ve çatı
summary: Odayı bir kata koyup üste kopyalayın, üst kata bir çatı koyun.
time: 15 dk
---
Bu öğreticide pencereli ve kapılı odanızı iki katlı yapacak, üstüne bir çatı koyacaksınız. Birbirinin aynısı olan katlara **tip kat** denir; araçta bir katı üste kopyalamak tip kat yapar.

Önceki öğreticiyi bitirdiyseniz sahne sizin evinizle başlar; bitirmediyseniz aynı odayla, pencere ve kapısı olmadan.

## Kat ekleyin

Şimdiye kadar çizdiğiniz her şey hiçbir katın içinde değil. **Ağaç** başlığındaki **Kat ekle**'ye basın: var olan her şey **Zemin Kat** olur, üstüne boş bir **1. Kat** gelir. Araç 1. Kat'a, Zemin Kat'ın duvarlarının üstüne bir döşeme de koyar.

## Katı kopyalayın

Ağaçta **Zemin Kat**'a tıklayın. Panelde katın kotunu (±0,00) ve kattan kata yüksekliğini (3 m) görürsünüz: 2,8 m'lik duvarlarınız ve üstlerindeki 20 cm'lik döşeme. Panelin altındaki **Katı üste kopyala**'ya basın.

Kopya, boş duran 1. Kat'ı doldurur. Aynı sahnede iki nesne aynı adı taşıyamadığı için kopyalanan mahalin adı **Salon 2** olur. İçindekiler zemin kattakilerin eşidir: birinde bir duvarın kalınlığını değiştirirseniz (Hepsi) ötekinde de değişir.

## Çatıyı koyun

Ağaçta **1. Kat**'ın içindeki **Salon 2**'ye tıklayın, sonra **Çatı** aracına basın. Çatı, seçili mahalin üstüne oturur. Araç önce 18° eğimli, 50 cm saçaklı bir kırma çatı koyar; biçimi (düz, tek eğimli, beşik, kırma), eğimi ve saçağı panelden değişir.

:::compu3d data-title="Tip kat" data-height="700" data-tools="addstorey roof select" data-from="~/ogretici/pencere-ve-kapi" data-scene="/sahneler/ev-oda.tr.json"
Kat ekle ile odayı Zemin Kat yapın; Zemin Kat'ı üste kopyalayın; sonra 1. Kat'taki Salon 2'yi seçip üstüne bir çatı koyun.
```check
count(Kat) = 2
count(Duvar) = 8
count(Duvar, kat = "1. Kat") = 4
count(Çatı) = 1
height(*) >= 6.5
```
:::

> **Not:** çatıyı Zemin Kat'taki Salon'a koyarsanız katların arasında kalır ve görev tamamlanmaz. Ctrl+Z ile geri alıp üst kattaki Salon 2'yi seçin.

## Ne öğrendiniz

- Katlar kotlu birer kaptır; içlerindeki her şey o kata aittir. İlk kat eklenince var olan her şey zemin kat olur.
- Bir katı üste kopyalamak tip kat yapar: kopyalar eştir, birlikte değişir.
- Çatı seçili bir mahalin, döşemenin ya da kapalı bir duvar halkasının üstüne konur.

Bu evi bir parsele oturtmak, ne kadar inşaat alanı yapılabileceğini hesaplamak için [TAKS ve KAKS](~/aciklama/taks-ve-kaks) açıklamasını okuyun.
