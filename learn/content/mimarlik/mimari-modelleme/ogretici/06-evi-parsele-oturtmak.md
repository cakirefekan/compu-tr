---
title: Evi parsele oturtmak
summary: Evin çevresine bir parsel çizin, imar durumunu girin ve evi çekme mesafelerinin içine alın.
time: 15 dk
---
Bir bina boş bir zeminde değil, bir parselin üstünde durur. Parselin imar durumu, o parsele ne kadar ve nereye bina yapılabileceğini söyler. Bu öğreticide iki katlı evinizin çevresine 14 m × 15 m'lik bir parsel çizecek, imar durumunu girecek ve aracın hesabını okuyacaksınız. Kavramlar [TAKS ve KAKS](~/aciklama/taks-ve-kaks) açıklamasında.

Önceki öğreticiyi bitirdiyseniz sahne sizin evinizle başlar; bitirmediyseniz aynı evle.

Parselin imar durumu şöyle olsun (bu değerler bu alıştırma için seçildi; gerçek bir parselinkiler o parselin imar durumu belgesinde yazar):

| Sınır | Değer |
|---|---|
| Ön bahçe çekme (yol tarafı, güney) | 5 m |
| Yan bahçe çekme | 3 m |
| Arka bahçe çekme | 3 m |
| TAKS | 0,20 |
| KAKS (emsal) | 0,30 |
| Hmax | 9,50 m |

## Parseli çizin

Çatı evin üstünü örttüğü için önce görünüm çubuğundan **Plan**'a geçin: plan, binayı 1,2 m yükseklikten keser ve duvarların köşeleri görünür. Sonra **Parsel** aracını seçin.

1. Duvarların güneybatı dış köşesine (evin sol alt köşesi) tıklayın; nokta köşeye yakalanır.
2. Fareyi sağa götürün, `14` yazıp **Enter**'a basın.
3. Fareyi yukarı götürün, `15` yazıp **Enter**.
4. Sola, `14` ve **Enter**.
5. İlk köşeye tıklayın: parsel kapanır.

Görünüm çizdikçe kendini uzaklaştırabilir; ilk köşeyi bulamazsanız tekerlekle biraz uzaklaşın. Parsel yeşil görünür; içindeki kesik kırmızı çizgi **yapılaşma alanını**, yani çekme mesafelerinin içinde kalan alanı gösterir. Evin parselin köşesinde, bu alanın dışında durduğunu görürsünüz.

İlk çizdiğiniz kenar yol sayılır: ön bahçe çekmesi o kenardan ölçülür. Panelin **Yola bakan kenar** listesinde dört kenar ölçüleriyle yazar: 1. kenar güney 14 m, 2. kenar doğu 15 m, 3. kenar kuzey 14 m, 4. kenar batı 15 m.

## İmar durumunu girin

Parsel seçiliyken panelde çekme mesafeleri zaten 5, 3 ve 3 m'dir: aracın başlangıç değerleri bu parselinkilerle aynı. Kalan üç sınırı girin, her birinden sonra **Enter**'a basın:

- **TAKS (en çok):** `0,20`
- **KAKS / emsal (en çok):** `0,30`
- **Hmax (en çok):** `9,5`

Panelin altındaki **İmar** tablosu artık parselin hesabını gösterir:

- **Parsel alanı** 210 m², **Taban alanı** 26,56 m² (zemin katın brüt alanı).
- **TAKS** 0,13 / 0,2 ve **KAKS** 0,25 / 0,3: ikisi de **uygun**. KAKS iki katın toplamıdır: 2 × 26,56 / 210.
- **Bina yüksekliği** 6,8 / 9,5 m, **uygun**. Araç yüksekliği parselin kotundan binanın en yüksek noktasına, burada çatının mahyasına ölçer.
- **Çekme mesafeleri** **aşıyor**. Altında, çekmelerin dışında kalan nesneler sıralanır: duvarlar, pencereler, döşeme, çatı.

## Evi çekmelerin içine alın

Gerçekte parsel yerinde durur, bina taşınır. Modelde aynı sonuca tek bir nesneyi taşıyarak varırsınız: parseli 4 m batıya ve 5,5 m güneye kaydırırsanız ev, parsele göre 4 m doğuya ve 5,5 m kuzeye gitmiş olur.

1. Parsel seçili değilse parselin boş bir yerine tıklayın, sonra **Taşı** aracını seçin.
2. Başlangıç noktası olarak parselin bir köşesine tıklayın.
3. `-4; -5,5; 0` yazıp **Enter**'a basın: x'te −4, y'de −5,5, z'de 0 m.

Ev kesik çizginin içine girer ve **Çekme mesafeleri** **uygun** olur. Evin duvarları artık yoldan 5,5 m, batı sınırından 4 m içeride; çatının 50 cm'lik saçağı biraz daha dışarıdadır ve araç saçakları da ölçer.

:::compu3d data-title="Parsel" data-height="700" data-tools="parcel select move" data-from="~/ogretici/tip-kat-ve-cati" data-scene="/sahneler/p-ev.tr.json"
Duvarların güneybatı dış köşesinden başlayarak 14 m × 15 m'lik bir parsel çizin; TAKS 0,20, KAKS 0,30 ve Hmax 9,5 girin; parseli -4; -5,5; 0 taşıyarak evi çekme mesafelerinin içine alın.
```check
count(Parsel) = 1
width(Parsel) = 14
depth(Parsel) = 15
limit(taks) = 0,20
limit(kaks) = 0,30
limit(hmax) = 9,5
taks() <= parsel
kaks() <= parsel
hmax() <= parsel
cekme() = evet
```
:::

## Bir kat daha sığar mı?

Sınırları elle de deneyebilirsiniz. TAKS 0,20, 210 m²'lik bu parselde en çok 42 m² taban alanı demektir; evin tabanı 26,56 m². Üçüncü bir tip kat KAKS'ı 3 × 26,56 / 210 = 0,38'e çıkarır ve 0,30'u aşar. Yani bu parselde bu ev en çok iki katlı olabilir; daha fazla alan için kat değil taban büyümelidir, o da 42 m²'ye kadar.

## Ne öğrendiniz

- Parsel, köşelerine tıklanarak çizilen bir nesnedir; ilk çizilen kenar yol sayılır.
- Çekme mesafeleri yapılaşma alanını verir; araç duvarları, döşemeleri ve saçakları bu alana göre ölçer.
- TAKS taban alanının, KAKS bütün katların brüt alanlarının toplamının parsel alanına oranıdır. Bina yüksekliği parselin kotundan binanın en yüksek noktasına ölçülür.
- Bir binayı parselde taşımakla parseli ters yönde taşımak, ikisinin birbirine göre yerinde aynı sonucu verir.
