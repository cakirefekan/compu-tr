---
lesson: 02-openings-ceilings-components
kind: reference
lang: tr
title: "Başvuru: duvar boşlukları, şaftlar, asma tavanlar, donatılar, çizim araçları"
objectives: [1.2.c, 1.3.b, 1.4, 1.3.d]
minutes: 15
tool: bim.compu.tr
---

# Başvuru: duvar boşlukları, şaftlar, asma tavanlar, donatılar, çizim araçları

(T) tip, (Ö) örnek, (H) hesaplanır, yazılmaz. Uzunluklar cm, alanlar m². Son sütun, aynı kavramın doğrulandığı BimApp
2026 yardımındaki adıdır (sources.md); doğrulanmayanlarda boştur.

## Duvar boşluğu

*Duvar boşluğu* ailesi (sistem ailesi). Bir duvar barındırır; yalnız o duvarı keser; içini hiçbir şey doldurmaz.

| Parametre | Kapsam | Anlamı | BimApp |
|---|---|---|---|
| Genişlik | Ö | deliğin duvar boyunca genişliği | |
| Yükseklik | Ö | deliğin yüksekliği | |
| Denizlik yüksekliği | Ö | barındıran duvarın alt seviyesinden deliğin alt kenarına | |
| Seviye | Ö (H) | barındıran duvarın alt seviyesi | |

Kurallar: delik duvarın içinde kalmalıdır (yoksa "Boşluk duvarın dışına taşıyor"). Duvar taşınınca ya da silinince
boşluk da taşınır ya da silinir. Planda duvara tıklayarak yerleştirilir (BimApp: görünüşte ya da kesitte çizilir).

## Şaft

*Şaft* ailesi (sistem ailesi). Barındırılmaz. Sınırı kapalı bir çizimdir.

| Parametre | Kapsam | Anlamı | BimApp |
|---|---|---|---|
| Alt seviye, Alt kaçıklık | Ö | şaftın başladığı yer | Base Constraint |
| Üst seviye, Üst kaçıklık | Ö | bittiği yer | Top Constraint |

Kurallar: gövdesi şaftın altından üstüne kadarki yükseklikle örtüşen her döşemeyi, asma tavanı ve çatıyı keser
(yalnız değen eleman, örneğin üst yüzü tam şaftın altında olan döşeme, kesilmez). Bir elemanın sınırının üstünden
geçen şaft o elemanı kesmez ("Şaft elemanın kenarına değiyor; o elemanı kesmedi"). Üstü altından yüksek olmalıdır
("Şaftın üstü altından yüksek değil"). Yeni şaft: altı en alt seviyenin 50 cm altı, üstü en üst seviye.

## Asma tavan

*Asma tavan* sistem ailesi, *Asma 2* tipi (2 cm'lik tek alçı levha katmanı).

| Parametre | Kapsam | Anlamı | BimApp |
|---|---|---|---|
| Seviye | Ö | ait olduğu seviye | Level |
| Seviyeden yükseklik | Ö | alt yüzünün seviyeden yüksekliği (varsayılan 260) | Height Offset From Level |
| Mahali sınırlar | Ö | bir mahalin sınırına katılır | Room Bounding |
| Alan, Çevre | Ö (H) | şaftların kestiği düşülmüş | Area, Perimeter |
| Katmanlar, Kalınlık (H) | T | alt yüzden yukarı doğru | |

Yerleştirme: **Mahalden (tıkla)** noktanın çevresindeki kapalı duvar halkasını bulur (yalnız duvarlar); **Dikdörtgen**
ve **Çokgen** çizdirir.

## Donatı

*Masa* ve *Kutu* yüklenebilir aileleri (kitaplık). Barındırılmaz.

| Parametre | Kapsam | Anlamı |
|---|---|---|
| Seviye | Ö | üstünde durduğu seviye |
| Kaçıklık | Ö | seviyeden yukarı/aşağı |
| Dönüş | Ö | derece, doğudan saat yönünün tersine |
| Genişlik, Derinlik, Yükseklik | T | gövdenin boyutları |
| Malzeme | T | |

## Çizim araçları

| Araç | Elemanlar | Nasıl |
|---|---|---|
| Çizgi | duvarlar (zincir), korkuluklar | noktalara tıklayın; çift tık ya da Esc bitirir; yazılan uzunluk + Enter sonraki noktayı verir |
| Dikdörtgen | duvarlar, döşemeler, asma tavanlar, çatılar, şaftlar | iki karşı köşe |
| Çokgen | döşemeler, asma tavanlar, çatılar, şaftlar | köşeler; yine ilk nokta ya da Enter kapatır |
| Duvarlardan | döşemeler, çatılar | kapalı bir halkanın bir duvarına tıklayın (zincir izlenir) ya da duvarları tek tek seçip Enter |
| Mahalden (tıkla) | asma tavanlar | duvarların içine bir tıklama |
| Biçim bloğu | yerleştirdikten sonra | sınırın noktalarını değiştirmek, eklemek, silmek |

Çizim basit, kapalı bir döngü olmalıdır: "Çizim kapalı bir döngü değil", "Çizimin kenarları kesişiyor", "Çizimde sıfır
uzunlukta kenar ya da alan var". Yakalama: duvar uçları ve ortaları, aks kesişimleri, çizimin kendi noktaları, son
noktadan yatay ve dikey, sonra 5 cm.

Yaylar: çizgi, çokgen ve korkuluk çizimlerinde Yay kutusu (bitiş, sonra yayın geçtiği nokta ya da yazılan yarıçap).
Yay ile çizilen duvar, konum çizgisi gerçek bir yay olan tek duvardır (özelliklerinde **Yay (sehim)**: ortanın kirişten
uzaklığı, 0 düz); döşeme, tavan, çatı ve korkuluk çizimleri yayı en çok 15°'lik düz parçalarla tutar. Kırp/uzat,
ötele, hizala ve duvarlardan çatı yay duvarı reddeder. Çizgi seç: seçilen aks, duvar, ayırma ve döşeme çizgilerinden, her biri
bir sonrakini kesen bir sınır. Tuşlar: Shift çizgiyi yatay ya da dikey tutar; Tab yakındaki yakalama noktaları
arasında gezer (Shift+Tab geri), Seç ve Duvarlardan kiplerinde duvar zincirleri arasında; Esc çizimi bırakır, ikinci
Esc aracı kapatır. Bu araçta yok: daireler, 3B'de kenar seçme ve Alt ya da PageUp'a bir iş (hiçbir yardım sayfası
BimApp çizerken ne yaptıklarını söylemiyor).

> **BimApp bunun adı…** BimApp duvarları "arced layouts" biçiminde de çizer ve sayfaları "a straight or curved wall"
> der; bunu bir yay üstünde tek bir eğri duvar diye okuyoruz (bunu tek cümlede söyleyen bir sayfa yok). Burada da yay duvarı tek duvardır; uzunluğu yayın uzunluğudur. Bir
> asma tavan *Modify | Place Ceiling* sekmesinde *Sketch
> Ceiling* ile çizilir: "sketch a closed loop that defines the ceiling boundary", sonra *Finish Edit Mode*.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## IFC4'te

| Burada | IFC4 |
|---|---|
| Duvar boşluğu | IfcOpeningElement (OPENING) + duvara IfcRelVoidsElement; IfcRelFillsElement yok |
| Şaft | kestiği her döşeme, asma tavan ya da çatı parçası için bir IfcOpeningElement + IfcRelVoidsElement |
| Asma tavan | IfcCovering, PredefinedType CEILING |
| Donatı | IfcFurniture (Masa: TABLE; Kutu: NOTDEFINED), seviyesinin katında |

> **BimApp bunun adı…** Son sütunlardaki adlar; çizim araçları *Draw* panelindedir ("Pick (Walls, Lines, Edges)"
> seçenekleri de); Shift: "You can use constraints while you are sketching by pressing Shift as you draw."
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
