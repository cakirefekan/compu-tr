---
lesson: 09-views
kind: tutorial
lang: tr
title: "Görünümler: planlar, tavan planları, kesitler, görünüşler, ayrıntılar, çizim, 3B, kameralar, kırpma, kopyalar"
objectives: [K10.a, K10.b, K10.c, K10.d, K10.e, K10.f, K10.g, K10.h]
terms: [floor-plan, ceiling-plan, section, elevation, callout, drafting-view, view-3d, camera, section-box, crop-region, duplicate-view]
minutes: 60
tool: bim.compu.tr
---

# Görünümler: planlar, tavan planları, kesitler, görünüşler, ayrıntılar, çizim, 3B, kameralar, kırpma, kopyalar

Model tektir; çizimleri çoktur. Bu derste ders 01'in evine aracın her görünüm türünden bakıyorsunuz: kat ve tavan
planları, bir kesit (*section*) ve bir görünüş (*elevation*), bir ayrıntı çerçevesi (*callout*), bir çizim görünümü (*drafting view*) ve ona bir başvuru, kesit kutulu (*section box*) 3B
görünüm (*3D view*), bir kamera (*camera*), kırpılmış (*crop region*) bir plan ve üç tür kopya. Sonunda görünümleri tek bir PDF olarak dışa aktarıyorsunuz.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi ve ders 01'de kaydettiğiniz proje (`L01 House`). Süre: yaklaşık
60 dakika.

## 1. Projenin zaten olan görünümleri

1. Ders 01'in dosyasını **Dosya menüsü** › **Dosyadan aç…** ile açın. Proje panelinde görünümler türlerine göre listelenir: **Kat planları** (*floor plan*) (Kat 0,
   Kat 1), **Tavan planları** (*reflected ceiling plan*) (Kat 0 (tavan), Kat 1 (tavan)), **Görünüşler** (Kuzey, Güney, Doğu, Batı) ve **3B**.
   Parapet kat seviyesinin planı yoktur: ders 01'de onun **Planı var** kutusunu kaldırmıştınız.
2. Bir görünüme tıklayın: çizimin üstünde bir sekme olarak açılır. Hiçbir şey seçili değilken özellikler paneli
   görünümün kendi özelliklerini gösterir: ölçeği (1:100), ayrıntı düzeyi, biçemi ve planlarda görünüm aralığı.

Görünüm, modele kendi ayarlarıyla bakmanın bir yoludur. Modeli değiştirmek her görünümü değiştirir; bir görünümün
ayarlarını değiştirmek yalnız o görünümü.

## 2. Bir kat planı ve bir tavan planı (K10.a)

1. **Yeni plan…**: **Tür** **Kat planı**, **Seviye** **Kat 0**, **Yap**. Katın ikinci bir planı belirir: **Kat 0 (2)**. Onu
   adım 8'de kırpacaksınız.
2. **Kat 0 (tavan)**'ı açın. Tavan planı kesme yüksekliğinden yukarı bakar: duvarlar plandaki gibi kesilir, kapı
   duvarında yalnız bir boşluktur, alttaki döşeme çizilmez. Planın yerleşimindedir, ayna görüntüsü değil.

## 3. Bir kesit ve bir görünüş (K10.b)

1. **Kat 0**'da **Kesit**'i seçin. (400, −200)'e, sonra (400, 800)'e tıklayın: evin ortasından geçen, çizginin
   soluna (1 aksına doğru) bakan bir kesit çizgisi. **Kesitler** altında **Kesit 1** belirir; kendi sekmesinde açılır ve
   **Seç** aracı geri gelir.
2. **Kat 0** sekmesine dönün. Kesit çizgisine tıklayıp seçin: iki ucu ve derinliği (kutusunun uzak kenarındaki yuvarlak tutamak)
   sürüklenebilir. Derinlik tutamağını x = −100'e sürükleyin: kesit artık 1 aksındaki duvara kadar görür (ya da
   derinliği, **Uzak kırpma uzaklığı**'nı, kesitin kendi özelliklerine yazın). Yeniden açmak için **Kesit 1** sekmesine tıklayın (ya da kesit başına çift tıklayın). Kat seviyeleri ve akslar üzerinde çizilidir;
   çizginin geçtiği duvarlar kesilir, ötedeki duvar görünür.
3. **Kat 0**'a dönüp **Görünüş**'ü seçin, (400, −300)'e, A aksındaki duvarın dışına tıklayın, sonra o noktanın bir
   kez kuzeyine tıklayın: ok ikinci tıklamayı gösterir. **Görünüşler** altında **Görünüş 1** belirir; açın: A aksındaki duvar kapısıyla, karşıdan, kesilmeden.

## 4. Bir ayrıntı çerçevesi (K10.c)

1. **Kesit 1**'de **Ayrıntı çerçevesi ▸ ayrıntı**'yı seçin ve A aksındaki duvarın Kat 1 döşemesiyle buluştuğu üst
   ucunun çevresindeki bir kutunun karşılıklı iki köşesine tıklayın. **Ayrıntılar** altında 1:20 ölçekte, ince ayrıntı düzeyinde **Ayrıntı 1**
   belirir.
2. Açın: aynı model, daha yakından, her duvar katmanı çizili. Kutusu **Kesit 1**'de kalır: kesit onun üst
   görünümüdür. **Kesit 1**'i bir an silin ve **Ayrıntı 1**'in onunla gittiğini görün; sonra **Geri al**.

## 5. Bir çizim görünümü ve ona başvuran bir çerçeve (K10.d, K10.c)

1. **Yeni çizim görünümü…**: **Ad** `Parapet ayrıntısı`, **Ölçek** 1:10, **Yap**. **Çizim görünümleri** altında boş
   açılır: içinde model yoktur, yalnız sizin çizdiğiniz vardır. **Çizgi** aracıyla içine üç ayrıntı çizgisi çizin
   (ayrıntı çizgilerini ders 12 öğretir; herhangi üç çizgi olur).
2. **Kat 0**'ı açıp **Ayrıntı çerçevesi ▸ başvuru**'yu seçin. Araç seçeneklerinde **Gösterdiği görünüm** olarak
   **Parapet ayrıntısı**'nı seçin ve B aksındaki duvarın üstündeki bir kutunun karşılıklı iki köşesine tıklayın. Yeni
   görünüm yapılmaz: plandaki kutu çizim görünümünü gösterir.

## 6. 3B görünüm ve kesit kutusu (K10.e)

1. **3B**'yi açın. Hiçbir şey seçili değilken görünümün özelliklerinde **Kesit kutusu**'nu işaretleyin: modelin
   çevresinde bir kutu belirir.
2. Altında kutunun iki köşesi sayı olarak durur: **Kutu, üst köşe**'nin üçüncü değerini (yüksekliği) Kat 0'ın
   150 cm üstü yapın: model orada kesilir ve odalara yukarıdan bakarsınız. (Kutu, 3B görünümde altı yüzünün her
   birindeki küçük kare tutamakla sürüklenebilir de; burada yazılan değer yeter.) Kutu bu görünümündür: öteki görünümler değişmez.

## 7. Bir kamera görünümü (K10.f)

1. **Kat 0**'ı açıp **Kamera**'yı seçin. Kamera için (−400, −400)'e, hedef için (400, 300)'e tıklayın. **3B**
   altında **3B 1** belirir ve açılır: kat seviyesinin 160 cm üstünden, evin köşesine bakan bir
   perspektif.
2. Özelliklerinde **Perspektif**'i kaldırın: aynı kamera, perspektifsiz çizilir (koşut çizgiler koşut kalır).

## 8. Bir planı kırpın (K10.g)

1. **Kat 0 (2)**'yi açın. Çizimin sol üstündeki görünüm çipinde **Kırp** ve **Çerçeve** kutularını işaretleyin:
   bütün çizimin çevresine bir kutu çizilir.
2. Kutunun kenarına tıklayıp seçin: köşeleri tutamaktır. Sağdaki bir köşeyi, sağ kenar x = 400'e gelene dek sola
   sürükleyin: evin yalnız sol yarısı çizilir. Duvarlar kutuda kesilir.
3. Hiçbir şey seçili değilken Özellikler'de **Tüm görünüm ayarları…**'nı açıp **Not kırpması**'nı işaretleyin: biraz daha büyük ikinci bir kutu. Açıklama kırpmasının değdiği bir etiket ya
   da not hiç çizilmez, yarım çizilmez.

## 9. Bir görünümü üç yoldan çoğaltın (K10.h)

1. Proje panelinde **Kat 0**'ın küçük menüsünü (**…**) açın: **Kopyala (yalnız görünüm)**. **Kat 0 (3)**'te model ve görünümün ayarları vardır,
   açıklama yoktur: mahal etiketi yok.
2. **Kopyala (notlarıyla)**: **Kat 0 (4)**'te mahal etiketi de vardır. **Kat 0 (4)**'teki etiketi taşıyın:
   **Kat 0**'daki etiket taşınmaz. İki görünüm bundan sonra bağımsızdır.
3. **Bağlı kopya**: **Kat 0 - 1**, **Kat 0**'ın altında içeriden listelenir. **Kat 0**'ın ölçeğini 1:50
   yapın: **Kat 0 - 1** izler. **Kat 0 - 1**'i sağ yarıya kırpın: **Kat 0** kendi kırpmasını korur. Bu araçta bağlı
   görünüm yalnız kendi adını ve kırpmasını tutar.

## 10. Görünümleri PDF olarak dışa aktarın

**Dosya menüsü** › **Görünümleri PDF indir…**: **Kat 0**, **Kat 0 (tavan)**, **Kesit 1**, **Görünüş 1**, **Ayrıntı 1**, **Parapet ayrıntısı**,
**Kat 0 (2)** ve **Kat 0 - 1**'i işaretleyin, **PDF indir**'e basın: her görünüm için bir sayfa, her biri kendi ölçeğinde, sol
altta görünümün adı ve ölçeğiyle. 3B görünümler bu araçta PDF'e yazılmaz (p2a-spec §4.7).

PDF'i açın ve denetleyin:

- [ ] Sekiz sayfa, işaretlediğiniz her görünüm için bir; her birinin sol altında adı ve ölçeği var.
- [ ] **Kat 0** duvarları kesik ve kapıyı duvarında gösteriyor; **Kat 0 (tavan)** kapıyı yalnız bir boşluk olarak gösteriyor.
- [ ] **Kesit 1** çizginin kestiği duvarları kesik, döşemeleri ve kat çizgilerini adlarıyla gösteriyor.
- [ ] **Görünüş 1** A aksındaki duvarı kapısıyla karşıdan, hiçbir şey kesilmeden gösteriyor.
- [ ] **Ayrıntı 1** 1:20'de, kesitten büyük ve duvarın katmanlarını gösteriyor.
- [ ] **Parapet ayrıntısı** yalnız üç çizginizi gösteriyor: duvar yok.
- [ ] **Kat 0 (2)** evin yalnız sol yarısını, kırpma kutusunda kesilmiş olarak gösteriyor.
- [ ] **Kat 0 - 1** 1:50'de (adım 9'da ana görünümüne verdiğiniz ölçek) ve yalnız kendi kırpmasını gösteriyor.

İşaretleyemediğiniz bir kutu, yeniden bakılacak adımı söyler.

## Ne öğrendiniz

- Her görünümün kendi ayarları vardır; model ortaktır.
- Planlar modeli keser ve aşağı bakar; tavan planları yukarı bakar.
- Kesit bir çizgi boyunca keser ve bir derinliğe kadar görür; görünüş modeli kesmeden bakar.
- Ayrıntı çerçevesi bir görünümün içinde daha yakın bir görünümdür; üst görünümü silinince o da gider. Başvuru
  çerçevesi var olan bir görünümü gösterir.
- Çizim görünümünde model yoktur.
- Kesit kutusu 3B görünümü keser; kamera bir göz noktasından bir hedefe bakar.
- Kırpma bir görünümün çizdiğini sınırlar; açıklama kırpması notları parça parça değil bütün olarak düşürür.
- Çoğalt (*duplicate view*) bir görünümü notsuz, notlarıyla ya da üst görünümünü izleyen bir bağlı olarak kopyalar.
