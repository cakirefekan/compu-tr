---
lesson: 10-view-display
kind: tutorial
lang: tr
title: "Görünüm gösterimi: ölçek, ayrıntı, biçem, gizleme, şablonlar, altlık, görünüm aralığı"
objectives: [2.3.a, 2.3.b, 2.3.c]
minutes: 50
tool: bim.compu.tr
---

# Görünüm gösterimi: ölçek, ayrıntı, biçem, gizleme, şablonlar, altlık, görünüm aralığı

Ders 09 görünümler yaptı; bu ders onların nasıl çizileceğini ayarlıyor. Bir planın ölçeğini, ayrıntı düzeyini ve
biçemini değiştiriyor, şeyleri yalnız bir görünümde gizleyip yarım tona alıyor, geçici gizleme ve ayırmayı deniyor,
gizlenenleri gösteriyor, bir görünüm şablonu yapıp atıyor, alttaki katı altlık olarak gösteriyor ve bir planın kesme
düzlemini taşıyorsunuz.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi ve ders 01'in projesi (`L01 House`; sakladıysanız ders 09'un
görünümleriyle). Süre: yaklaşık 50 dakika.


## 1. Ölçek, ayrıntı düzeyi, biçem (2.3.a)

1. **Kat 0**'ı açın. Hiçbir şey seçili değilken özellikler paneli görünümü gösterir. **Ölçek**'i 1:50 yapın: çizgiler
   ve yazılar kâğıt üzerindeki boylarını korur; duvarlar büyür, notlar onların yanında küçülür.
2. **Ayrıntı düzeyi**'ni **kaba** yapın: her duvar katmansız, tek bir dolu dış çizgi olarak çizilir. **orta** ve
   **ince** katmanları çizer (ince, kesitlerde taşıyıcı katmanları da tarar; bizim kuralımız).
3. **Biçem**'i önce **tel kafes**, sonra **gölgeli**, sonra yeniden **gizli çizgi** yapın. Planda fark azdır; ders
   09'un **Kesit 1**'ini açıp yeniden deneyin: tel kafes bir duvarın arkasındakiler de dahil her kenarı çizer.

> **BimApp bunun adı…** *View Scale* ("Changes the scale of the view as it appears on the drawing sheet."),
> *Detail Level* (Properties paletinden ya da View Control Bar'dan coarse, medium ya da fine) ve *Visual Style*:
> Wireframe "with all edges and lines drawn, but with no surfaces drawn.", Hidden Line, Shaded, Consistent Colors,
> Textures, Realistic. "Custom view scales cannot be applied to other views in the project."
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 2. Yalnız bu görünümde gizlemek ve yarım ton (2.3.a)

1. Görünüm özelliklerinden **Görünürlük ve grafik…**'i açın. **Kapı** satırında **Görünür**'ü kaldırın: kapı
   **Kat 0**'dan, yalnız ondan kalkar. **Kat 0 (2)**'yi açın: kapı orada.
2. **Görünür**'ü yeniden işaretleyin. Pencereyi seçin; **Bu görünümde** bloğunda **Soluk**'u seçin: pencere bu
   görünümde soluk çizilir.
3. Bir duvar seçin, **Bu görünümde** › **Grafik…**: izdüşüm çizgisi rengi kırmızı, kalınlık 6. Yalnız bu
   duvar, yalnız burada.

> **BimApp bunun adı…** *Visibility/Graphics* (VG): bir görünümde "you can override the visibility or graphic
> display for a selected category"; yarım ton, çizgi desenleri, renkler ve kalınlıklarla, model kategorileri için bir
> ayrıntı düzeyiyle. Eleman başına: *Override Graphics in View › By Element*; "Individual element overrides are not
> stored in view templates." Bir kategoriyi gizlemek "all elements of that category are hidden in the view." demektir.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 3. Geçici gizle ve ayır; gizlileri göster (2.3.a)

1. Bir duvar seçin. Görünüm şeridinde **Geçici gizle/ayır** › **Kategoriyi ayır**: yalnız duvarlar çizilir ve çizimin
   çevresine bir etiketle renkli bir çerçeve gelir: görünüm geçici bir durumdadır.
2. **Geçici gizle/ayır** › **Geçici durumu sıfırla**: her şey geri gelir. Geçici durum kaydedilmez: projeyi yeniden açınca gitmiştir
   ve PDF dışa aktarma onu yok sayar (bizim kuralımız).
3. Kapıyı yeniden kalıcı olarak gizleyin (adım 2.1). Sonra **Gizlileri göster**: gizli kapı renkli, geri kalan her şey
   soluk çizilir. Kapıyı seçin, **Görünür yap**. **Gizlileri göster**'i kapatın.

> **BimApp bunun adı…** *Temporary Hide/Isolate* (Isolate Category, Hide Category, Isolate Element, Hide Element;
> *Reset Temporary Hide/Isolate*; *Apply Hide/Isolate to View* kalıcı yapar). Proje kapanınca "unless you make the
> changes permanent" geri döner ve "Temporary Hide/Isolate also does not affect printing." *Reveal Hidden Elements*:
> "All hidden elements display in color, and visible elements display in half-tone."
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 4. Bir görünüm şablonu (2.3.a)

1. **Kat 0**'da: ölçek 1:50, ayrıntı düzeyi ince (adım 1'den). Ağaçtaki menüsü (**…**) › **Bu görünümden şablon
   yap**, ad `L10 Plan 1:50`. Görünümün özelliklerinde **Şablonlar…** şablon düzenleyiciyi açar: her özellik için bir
   satır, her satırda bir **Dahil** kutusu. **Görünüm aralığı**'nda **Dahil**'i kaldırın: şablon görünüm aralıklarına dokunmayacak.
2. **Kat 1**'i açın, özelliklerinde **Görünüm şablonu** altında **Ata**'yı `L10 Plan 1:50` yapın. Ölçeği ve ayrıntı düzeyi 1:50 ve ince
   olur, griye döner ve "şablondan" diye işaretlenir: görünümde değiştirilemez.
3. Şablon düzenleyicide ölçeği 1:100 yapın. **Kat 1** kendiliğinden izler: bağlıdır.
4. **Kat 0 (2)**'yi açın, **Görünüm şablonu** altında **Bir kez uygula**'yı `L10 Plan 1:50` yapın: değerler bir kez
   kopyalanır. Şablonu yeniden
   değiştirin: **Kat 0 (2)** izlemez.
5. **Kat 1**'de **Geçici özellikler**'i açın: gri satırlar bu oturum için düzenlenebilir olur; kapatınca şablonun
   değerleri geri gelir.

> **BimApp bunun adı…** *View Template*: "A view template is a collection of view properties". Uygulanınca
> değerlerini bir kez kopyalar; atanınca "Later changes to the view template are automatically applied to any linked
> views." ve denetlenen özellikler "display in gray". *Create Template from Current View*; "The Include option allows
> you to select the properties that will be included". *Temporary View Properties* (View Control Bar): "Select to
> enter a temporary view mode."
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 5. Bir altlık (2.3.b)

1. **Kat 1**'i açın. Özelliklerinde **Altlık** altında **Taban**'ı **Kat 0** yapın. Zemin katın duvarları, kapısı ve penceresi Kat 1'in
   kendi çiziminin altında soluk çizilir. Altlığın üstü kendiliğinden tabanın bir üst katına ayarlanır.
2. **Yön**'ü **yukarı bakan tavan planı** yapın: altlık, Kat 0'ın tavan planının göstereceği gibi çizilir. Yeniden
   **aşağı bakan plan** yapın.
3. Altlık soluk ve öteki katın notları olmadan çizilir (p2a-spec §4.2); üzerine çizmek içindir. Kaldırmak için tabanı
   yok yapın.

> **BimApp bunun adı…** görünüm özelliklerinde *Underlay*: *Range: Base Level*, *Range: Top Level* ("is
> automatically set to one level above the Base Level."), *Underlay Orientation* Look Up ya da Look Down. "The
> underlay displays in halftone in the plan view."
> https://example.invalid/removed-link

## 6. Görünüm aralığı (2.3.c)

1. **Kat 0 (2)**'yi açın. Özelliklerinde **Görünüm aralığı**: **Üst** Kat 1 + 0, **Kesme düzlemi** 120 cm, **Alt**
   Kat 0 + 0, **Görüş derinliği** Kat 0 + 0.
2. **Kesme düzlemi**'ni 80 cm yapın. Pencere (denizlik 90 cm) artık kesilmez: 2 aksındaki duvar penceresiz, bütün
   çizilir. Yeniden 120 cm yapın.
3. Odanın içinden 150 cm yüksekliğinde bir bahçe duvarı çizin (üstü bağlantısız, yükseklik 150). 120 cm'de kesme
   düzlemini geçer ama kesik değil, izdüşüm olarak çizilir: 2 m'den alçak duvarlar kesilmez (aşağıdaki alıntı).
4. **Kesme düzlemi**'ni **Üst**'ün üstüne koymayı deneyin: araç reddeder; dört düzlem sırada kalmalıdır, üst ≥ kesme ≥
   alt ≥ derinlik.

> **BimApp bunun adı…** *View Range*: "The horizontal planes that define the view range are Top, Cut Plane, and
> Bottom."; "By default, the view depth coincides with the bottom clip plane." Kesilen elemanlar "the cut line weight
> of the element category" ile, görünüm derinliğindekiler "the <Beyond> line style" ile çizilir. "Walls shorter than
> 6 feet (or 2 meters) are not cut, even if they intersect the cut plane." Döşemeler, merdivenler ve rampalar "an
> adjusted range that is 4 feet (about 1.22 meters) below the bottom of the primary range." kullanır.
> https://example.invalid/removed-link

## 7. Dışa aktarma

**PDF**: **Kat 0**, **Kat 0 (2)** ve **Kat 1**'i işaretleyin, **PDF indir**. PDF görünümlerin gösterdiğini, geçici durumlar olmadan
gösterir.

## Ne öğrendiniz

- Ölçek, ayrıntı düzeyi ve biçem her görünümündür.
- Bir kategori ya da eleman, modele dokunmadan, bir görünümde gizlenebilir, yarım tona alınabilir ya da başka
  çizilebilir.
- Geçici gizle/ayır bakmak içindir, çizim için değil; gizlileri göster gizleneni gösterir.
- Şablon görünüm özelliklerini taşır: bir kez uygulanır ya da atanıp izlenir; Dahil hangi özellikleri seçer.
- Altlık bir planın altında başka bir katı soluk gösterir.
- Görünüm aralığının dört düzlemi bir planın neyi kestiğini, gördüğünü ve öteyi gördüğünü belirler.
