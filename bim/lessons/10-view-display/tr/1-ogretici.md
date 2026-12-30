---
lesson: 10-view-display
kind: tutorial
lang: tr
title: "Görünüm gösterimi: ölçek, ayrıntı, biçem, gizleme, şablonlar, altlık, görünüm aralığı"
objectives: [K11.a, K11.b, K11.c]
terms: [view-scale, detail-level, visual-style, visibility, temporary-hide, halftone, view-template, underlay, view-range, cut-plane]
minutes: 50
tool: bim.compu.tr
---

# Görünüm gösterimi: ölçek, ayrıntı, biçem, gizleme, şablonlar, altlık, görünüm aralığı

Ders 09 görünümler yaptı; bu ders onların nasıl çizileceğini ayarlıyor. Bir planın ölçeğini (*view scale*), ayrıntı düzeyini (*detail level*) ve
biçemini değiştiriyor, şeyleri yalnız bir görünümde gizleyip yarım tona (*halftone*) alıyor, geçici gizleme (*hide/isolate*) ve ayırmayı deniyor,
gizlenenleri gösteriyor, bir görünüm şablonu (*view template*) yapıp atıyor, alttaki katı altlık (*underlay*) olarak gösteriyor ve bir planın kesme
düzlemini taşıyorsunuz.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi ve ders 01'in projesi (`L01 House`; sakladıysanız ders 09'un
görünümleriyle). Süre: yaklaşık 50 dakika.

## 1. Ölçek, ayrıntı düzeyi, biçem (K11.a)

1. **Kat 0**'ı açın. Hiçbir şey seçili değilken özellikler paneli görünümü gösterir. **Ölçek**'i 1:50 yapın: çizgiler
   ve yazılar kâğıt üzerindeki boylarını korur; duvarlar büyür, notlar onların yanında küçülür.
2. **Ayrıntı düzeyi**'ni **kaba** yapın: her duvar katmansız, tek bir dolu dış çizgi olarak çizilir. **orta** ve
   **ince** katmanları çizer (ince, kesitlerde taşıyıcı katmanları da tarar).
3. **Çizim biçimi**'ni (*visual style*) önce **tel kafes**, sonra **gölgeli**, sonra yeniden **gizli çizgi** yapın. Planda fark azdır; ders
   09'un **Kesit 1**'ini açıp yeniden deneyin: tel kafes bir duvarın arkasındakiler de dahil her kenarı çizer.

## 2. Yalnız bu görünümde gizlemek ve yarım ton (K11.a)

1. Görünüm çipinden (çizimin sol üstü) **Görünürlük ve çizgiler…**'i (*visibility settings*) açın. **Kapı** satırında **Görünür**'ü kaldırın: kapı
   **Kat 0**'dan, yalnız ondan kalkar. **Kat 0 (2)**'yi açın: kapı orada.
2. **Görünür**'ü yeniden işaretleyin. Pencereyi seçin; **Bu görünümde** bloğunda **Soluk**'u seçin: pencere bu
   görünümde soluk çizilir.
3. Bir duvar seçin, **Bu görünümde** › **Grafik…**: izdüşüm çizgisi rengi kırmızı, kalınlık 6. Yalnız bu
   duvar, yalnız burada.

## 3. Geçici gizle ve ayır; gizlileri göster (K11.a)

1. Bir duvar seçin. Görünüm çipinde **Geçici gizle/ayır** › **Kategoriyi ayır**: yalnız duvarlar çizilir ve çizimin
   çevresine bir etiketle renkli bir çerçeve gelir: görünüm geçici bir durumdadır.
2. **Geçici gizle/ayır** › **Geçici durumu sıfırla**: her şey geri gelir. Geçici durum kaydedilmez: projeyi yeniden açınca gitmiştir
   ve PDF dışa aktarma onu yok sayar.
3. Kapıyı yeniden kalıcı olarak gizleyin (adım 2.1). Sonra **Gizlileri göster**: gizli kapı renkli, geri kalan her şey
   soluk çizilir. Kapıyı seçin, **Görünür yap**. **Gizlileri göster**'i kapatın.

## 4. Bir görünüm şablonu (K11.a)

1. **Kat 0**'da: ölçek 1:50, ayrıntı düzeyi ince (adım 1'den). Proje panelindeki menüsü (**…**) › **Bu görünümden şablon
   yap**, ad `L10 Plan 1:50`. Görünümün özelliklerinde (**Tüm görünüm ayarları…**) **Şablonlar…** şablon düzenleyiciyi açar: her özellik için bir
   satır, her satırda bir **Dahil** kutusu. **Görünüm aralığı**'nda (*view range*) **Dahil**'i kaldırın: şablon görünüm aralıklarına dokunmayacak.
2. **Kat 1**'i açın, özelliklerinde **Görünüm şablonu** altında **Ata**'yı `L10 Plan 1:50` yapın. Ölçeği ve ayrıntı düzeyi 1:50 ve ince
   olur, griye döner ve "şablondan" diye işaretlenir: görünümde değiştirilemez.
3. Şablon düzenleyicide ölçeği 1:100 yapın. **Kat 1** kendiliğinden izler: bağlıdır.
4. **Kat 0 (2)**'yi açın, **Görünüm şablonu** altında **Bir kez uygula**'yı `L10 Plan 1:50` yapın: değerler bir kez
   kopyalanır. Şablonu yeniden
   değiştirin: **Kat 0 (2)** izlemez.
5. **Kat 1**'de **Geçici özellikler**'i açın: gri satırlar bu oturum için düzenlenebilir olur; kapatınca şablonun
   değerleri geri gelir.

## 5. Bir altlık (K11.b)

1. **Kat 1**'i açın. Özelliklerinde **Altlık** altında **Taban**'ı **Kat 0** yapın. Zemin katın duvarları, kapısı ve penceresi Kat 1'in
   kendi çiziminin altında soluk çizilir. Altlığın üstü kendiliğinden tabanın bir üst katına ayarlanır.
2. **Yön**'ü **yukarı bakan tavan planı** yapın: altlık, Kat 0'ın tavan planının göstereceği gibi çizilir. Yeniden
   **aşağı bakan plan** yapın.
3. Altlık soluk ve öteki katın notları olmadan çizilir (p2a-spec §4.2); üzerine çizmek içindir. Kaldırmak için tabanı
   yok yapın.

## 6. Görünüm aralığı (K11.c)

1. **Kat 0 (2)**'yi açın. Özelliklerinde **Görünüm aralığı**: **Üst** Kat 1 + 0, **Kesme düzlemi** (*cut plane*) 120 cm, **Alt**
   Kat 0 + 0, **Görüş derinliği** Kat 0 + 0.
2. **Kesme düzlemi**'ni 80 cm yapın. Pencere (denizlik 90 cm) artık kesilmez: 2 aksındaki duvar penceresiz, bütün
   çizilir. Yeniden 120 cm yapın.
3. Odanın içinden 150 cm yüksekliğinde bir bahçe duvarı çizin (üstü bağlantısız, yükseklik 150). 120 cm'de kesme
   düzlemini geçer ama kesik değil, izdüşüm olarak çizilir: 2 m'den alçak duvarlar kesilmez (aracın kuralı: alçak bir duvar yukarıdan
   bakılan bir şey olarak çizilir).
4. **Kesme düzlemi**'ni **Üst**'ün üstüne koymayı deneyin: araç reddeder; dört düzlem sırada kalmalıdır, üst ≥ kesme ≥
   alt ≥ derinlik.

## 7. Dışa aktarma

**Dosya menüsü** › **Görünümleri PDF indir…**: **Kat 0**, **Kat 0 (2)** ve **Kat 1**'i işaretleyin, **PDF indir**. PDF görünümlerin gösterdiğini, geçici durumlar olmadan
gösterir.

PDF'i açın ve denetleyin:

- [ ] Üç sayfa, işaretlediğiniz her görünüm için bir.
- [ ] **Kat 0** 1:50'de çizili; penceresi soluk, bir duvarı kalın kırmızı çizgili.
- [ ] **Kat 1** şablonun ölçeğinde, 1:100'de; şablonu adım 4'te değiştirdiniz.
- [ ] **Kat 0 (2)**'de 150 cm'lik bahçe duvarı kesik duvar olarak değil, izdüşüm olarak çizili.
- [ ] Hiçbir sayfada geçici durumun renkli çerçevesi yok.

İşaretleyemediğiniz bir kutu, yeniden bakılacak adımı söyler.

## Ne öğrendiniz

- Ölçek, ayrıntı düzeyi ve biçem her görünümündür.
- Bir kategori ya da eleman, modele dokunmadan, bir görünümde gizlenebilir, yarım tona alınabilir ya da başka
  çizilebilir.
- Geçici gizle/ayır bakmak içindir, çizim için değil; gizlileri göster gizleneni gösterir.
- Şablon görünüm özelliklerini taşır: bir kez uygulanır ya da atanıp izlenir; Dahil hangi özellikleri seçer.
- Altlık bir planın altında başka bir katı soluk gösterir.
- Görünüm aralığının dört düzlemi bir planın neyi kestiğini, gördüğünü ve öteyi gördüğünü belirler.
