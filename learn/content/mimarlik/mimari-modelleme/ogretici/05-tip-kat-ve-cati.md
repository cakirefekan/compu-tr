---
title: Tip kat ve çatı
summary: Zemin katı üste kopyalayıp ikinci katı yapın, üst kata bir çatı koyun.
time: 15 dk
---
Bu öğreticide tek katlı evi iki katlı yapacak ve üstüne bir beşik çatı koyacaksınız. Birbirinin aynısı olan katlara **tip kat** denir; araçta bir katı üste kopyalamak tip kat yapar.

## Katı kopyalayın

Sahnedeki her şey **Zemin Kat**'ın içinde: duvarlar, döşeme ve Salon. Ağaçta **Zemin Kat**'a tıklayın. Panelde katın kotunu (±0,00) ve kattan kata yüksekliğini (3 m) görürsünüz. Panelin altındaki **Katı üste kopyala**'ya basın.

Yeni kat **1. Kat** adıyla +3,00 kotuna gelir. İçindekiler zemin kattakilerin eşidir: birinde bir duvarın kalınlığını değiştirirseniz (Hepsi) ötekinde de değişir.

## Çatıyı koyun

Ağaçta **1. Kat**'ın içindeki **Salon**'a tıklayın, sonra **Çatı** aracına basın. Çatı, seçili mekanın üstüne oturur. Biçimi (düz, tek eğimli, beşik, kırma), eğimi ve saçağı panelden değişir.

:::compu3d data-title="Tip kat" data-tools="roof select" data-scene="/sahneler/ev-katli.tr.json"
Zemin Kat'ı üste kopyalayın; sonra 1. Kat'taki Salon'u seçip üstüne bir çatı koyun.
```check
count(Kat) = 2
count(Duvar) = 8
count(Çatı) = 1
height(*) >= 6.5
```
:::

> **Not:** çatıyı Zemin Kat'taki Salon'a koyarsanız katların arasında kalır ve görev tamamlanmaz. Ctrl+Z ile geri alıp üst kattaki Salon'u seçin.

## Ne öğrendiniz

- Katlar kotlu birer kaptır; içlerindeki her şey o kata aittir.
- Bir katı üste kopyalamak tip kat yapar: kopyalar eştir, birlikte değişir.
- Çatı seçili bir mekanın, döşemenin ya da kapalı bir duvar halkasının üstüne konur.

Bu evi bir parsele oturtmak, ne kadar inşaat alanı yapılabileceğini hesaplamak için [TAKS ve KAKS](~/aciklama/taks-ve-kaks) açıklamasını okuyun.
