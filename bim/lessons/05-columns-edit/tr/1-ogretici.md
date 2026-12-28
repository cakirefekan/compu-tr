---
lesson: 05-columns-edit
kind: tutorial
lang: tr
title: "Akslarda kolonlar: yükle, yerleştir, kopyala, döndür, taşı"
objectives: [2.4.a, 2.4.b, 1.5.c, 1.8.a]
minutes: 45
tool: bim.compu.tr
---

# Akslarda kolonlar: yükle, yerleştir, kopyala, döndür, taşı

Bu derste 10 × 6 metrelik küçük bir taşıyıcı aks düzeni kuruyorsunuz, kitaplıktan bir kolon ailesi yüklüyor, kendi
kolon tipinizi yapıyor ve altı kolonu aks kesişimlerine oturtuyorsunuz. Elle yalnız bir kolon yerleştiriyorsunuz:
öteki beşi kopyadır. Sonra bir kolonu 45° döndürüyor, birini taşımayı deniyorsunuz.

Ölçülere baştan sona uyun: ayna görevi (5-ayna-gorevi.md) aynı aks düzenini BimApp kurdurur ve dosyayı bu ölçülerle
karşılaştırır.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık 45 dakika.

## 1. Yeni proje ve akslar

1. **Yeni**. Hiçbir şey seçili değilken **Proje adı**'nı `L05 Kolonlar`, **Uzunluk birimi**'ni **cm** yapın. Projede
   **Kat 0** (±0) ve **Kat 1** (+300 cm) vardır.
2. **Kat planları** altında **Kat 0**'a tıklayın, **Aks**'ı seçin ve her biri y = −100'den y = 700'e üç düşey aks
   çizin: x = 0, x = 500 ve x = 1000'de. Araç onlara **1**, **2**, **3** der.
3. (−100, 0)'dan (1100, 0)'a yatay bir aks çizin. Araç ona **4** der: seçin ve **Ad**'ını `A` yapın.
4. Sonuncuyu (−100, 600)'den (1100, 600)'e çizin. Adı kendiliğinden **B** olur.

Bu, ders 01'deki aks çizme yoludur; bir adım belirsizse oradaki nasıl yapılır sayfasında tarifi var.

## 2. Bir kolon ailesi yükleyin

Kapılar ve pencereler yeni projeyle geldi. Kolonlar gelmedi: onlar **yüklenebilir** bir ailedir, bir proje
isteyinceye kadar aracın kitaplığında durur.

1. Proje ağacında **Kitaplık (yükle)** altına bakın: **Kolon: Dikdörtgen kolon** satırının sonunda bir **+** var.
   Tıklayın.
2. Satır kitaplık listesinden çıkar. **Aileler ve tipler** altında yeni bir kategori, **Kolon**, belirir: ailesi
   **Dikdörtgen kolon**, iki tipi **40 × 40 cm** ve **30 × 30 cm**.

Şimdi iki türü karşılaştırın. Bir aks seçin: özellikler panelinin başında **Sistem ailesi** yazar. Aks, duvar, döşeme,
kat seviyesi sistem aileleridir: her projede vardır, hiç yüklenmez. Kolon ailesinde **Yüklenebilir aile** yazar.

> **BimApp bunun adı…** *Load Family* (Insert sekmesi). BimApp aileler bir kitaplıktaki RFA dosyalarından
> yüklenir; sonra "The family type is now available to place in the project." Sistem aileleri (duvarlar, çatılar,
> döşemeler, ayrıca kat seviyeleri ve akslar) önceden tanımlıdır: "You do not load them into your projects from
> external files". BimApp üçüncü bir tür de vardır: tek bir, projeye özgü eleman için yapılan yerinde aile
> (in-place family); bu araçta yerinde aile yoktur (4-aciklama.md).
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 3. Kendi kolon tipiniz

1. **Kolon** altında **40 × 40 cm**'nin yanındaki **…** düğmesine basın: **Tip düzenleyici** açılır.
2. **Çoğalt**, **Yeni tipin adı** olarak `L05-COL` yazın, **Tamam**. **Tip parametreleri**'nde **Genişlik** ve
   **Derinlik** 40 cm, **Malzeme** **Beton**'dur. Olduğu gibi bırakın; **Uygula**.

Tipin adı dile bağlı kalmasın diye bir koddur; ayna görevi aynı adı ister.

## 4. İlk kolon

1. Araç şeridinde **Kolon**'u, planın üstündeki **Tip** seçicide **Dikdörtgen kolon: L05-COL**'u seçin.
2. İmleci **A** ve **1** akslarının kesişimine getirin: nokta kesişime yakalanır. Tıklayın. Orada bir kolon durur.
3. Seçin ve **Örnek parametreleri**'ni okuyun: **Taban seviyesi** **Kat 0** (onu yerleştirdiğiniz plan), **Tavan
   seviyesi** **Kat 1**, iki kaçıklık da 0; kolon 300 cm yüksekliğindedir. **Mahali sınırlar** işaretlidir: siz
   kaldırmadıkça kolon mahali sınırlar. **Dönüş** 0°'dir.

> **BimApp bunun adı…** mimari kolon (Architecture sekmesi › Column › *Column: Architectural*). Planda tıklayarak
> yerleştirilir; yüksekliğini *Base Level* ve *Top Level* ile kaçıklıklar verir; seçenek çubuğunda *Room Bounding* ve
> *Rotate after placement* vardır. Kolonlar genellikle "by selecting a grid line or wall" hizalanır. BimApp
> kolonunda *Moves With Grids* de vardır: "Columns move when grid lines are moved." Aracın kolonunda da aynı
> parametre vardır: **Akslarla taşınır**, başlangıçta açık.
> https://example.invalid/removed-link
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 5. Kopyala: birinden beş kolon

1. A/1'deki kolon seçiliyken **Kopyala**'yı seçin. Başlangıç noktası olarak A/1 kesişimine tıklayın.
2. İmleci sağa (A aksı boyunca) götürün, `500` yazın, Enter. A/2'de bir kopya durur ve artık seçili olan kopyadır.
3. A/2 kesişimine tıklayın, sağa götürün, `500` yazın, Enter: A/3'te üçüncü kolon. (Her kopya bir öncekinden devam
   eder; sürdürebilirsiniz.)
4. **Seç**'i seçin. A/1'deki kolona, sonra Shift basılıyken A/2 ve A/3'tekilere tıklayın: üçü seçilidir.
5. Yeniden **Kopyala**: A/1 kesişimine, sonra B/1 kesişimine tıklayın. B aksında üç yeni kolon durur.

Proje ağacında sayın: **L05-COL** **6** gösterir. Her kopyanın tipi ve örnek değerleri aslınınkiyle aynıdır;
yalnız yeri farklıdır.

> **BimApp bunun adı…** *Copy* aracı (Modify sekmesi). Seçin, *Copy*, bir başlangıç noktasına tıklayın, sonra
> "Click to place the copy or enter a value for the listening dimension." Art arda birkaç kopya için bağlamsal
> sekmede *Multiple* seçilir; Esc aracı bitirir.
> https://example.invalid/removed-link
> https://example.invalid/removed-link

## 6. Bir kolonu döndürün

1. B/3'teki kolonu seçin (bir araç hâlâ etkinse önce Esc, sonra **Seç**).
2. **Döndür**'ü seçin. B/3 kesişimine tıklayın: dönme merkezi orasıdır.
3. İmleci merkezin sağ üstüne götürün. Açı doğudan, 5° adımlarla ölçülür; çizgi tam kuzeydoğuyu gösterince tıklayın.
   Kolon kendi merkezi çevresinde 45° döner.
4. **Dönüş** artık 45° okur. Öteki beşi hâlâ 0° okur.

> **BimApp bunun adı…** *Rotate* aracı. Dönme merkezi seçimin ortasında gösterilir (başka bir yere konabilir);
> bir başlangıç ışınına, sonra bir bitiş ışınına tıklanır, ya da açı yazılır, ya da *Angle* seçeneği kullanılır. Bu
> araç başlangıç ışını yerine doğudan ölçer ve açı henüz yazılamaz (README'ye bakın).
> https://example.invalid/removed-link

## 7. Taşıyın ve geri alın

1. A/2'deki kolonu seçin ve **Taşı**'yı seçin. Başlangıç noktası olarak A/2 kesişimine tıklayın.
2. İmleci sağa götürün, `100` yazın, Enter. Kolon artık akstan 1 m uzakta: **Biçim** bloğunda **Yer** x = 600.
3. Aks düzeni bunu istemiyor: **Geri al** (Ctrl+Z). Kolon A/2'ye, x = 500'e döner.

Taşı, kopyala ve döndür, yer dışında (döndürde bir de **Dönüş** dışında) hiçbir tip ya da örnek değerini
değiştirmez. Bu yüzden birçok elemanda birden güvenle kullanılırlar.

> **BimApp bunun adı…** *Move* aracı (Modify sekmesi): seçin, *Move*, bir başlangıç noktasına tıklayın, sonra
> yeniden tıklayın ya da "type a value for the distance to move the element, and press Enter." *Constrain*
> seçeneği hareketi elemana dik ya da onunla aynı doğrultuda tutar; *Disjoin* önce elemanın birleşimlerini çözer.
> https://example.invalid/removed-link

## 8. Kaydedin ve IFC4 indirin

1. **Kaydet**: proje bir `.json` dosyası olarak iner.
2. **IFC indir**: altı kolon tipleriyle IFC kolonu olarak, akslar adlarıyla yazılır.

## Ne öğrendiniz

- Yüklenebilir bir aile kitaplıktan projeye gelir; sistem ailesi hep oradadır.
- Kolonlar aks kesişimlerine oturur, çünkü kesişimler yakalanır; yükseklikleri iki seviyeden gelir.
- Kopyala tipi ve değerleri korur, yalnız yeri değiştirir; yazılan uzaklık kopyayı tam yerine koyar.
- Döndür seçtiğiniz bir merkez çevresinde döndürür; taşırken uzaklığı yazın, yanlışsa Geri al.

Sırada: tarifler (2-nasil-yapilir.md), parametreler (3-basvuru.md), neden (4-aciklama.md) ve BimApp ayna görevi
(5-ayna-gorevi.md).
