---
lesson: 12-dimensions-details
kind: tutorial
lang: tr
title: "Bir tasarımı tutan ölçüler ve bir duvar ayrıntısı"
objectives: [K15.a, K15.b, K15.c, K15.d, K17]
terms: [dimension, dimension-type, witness-line, equality, dimension-lock, detail-line, filled-region, masking-region, detail-component, insulation]
minutes: 50
tool: bim.compu.tr
---

# Bir tasarımı tutan ölçüler ve bir duvar ayrıntısı

Bu derste ölçüler ölçmekten fazlasını yapıyor. Altı paralel duvar çiziyor, bir aralığı kilitliyor (*dimension lock*), bir duvar
kaysın diye başka bir aralığı yazıyor ve dört açıklığı eşitliyorsunuz (*equality constraint*). Her türden ölçüyü (*dimension*) koyuyor, kendi ölçü tipinizi (*dimension type*)
yapıyor ve bir ölçünün uzatma çizgilerini (*witness line*) değiştiriyorsunuz. Son olarak çizgiler (*detail line*), taralı bir alan (*filled region*), bir örtü alanı (*masking region*), bir
ayrıntı bileşeni (*detail component*) ve yalıtımla (*insulation*) bir duvar ayrıntısı çiziyorsunuz.

Ölçülere uyun: sonunda ders dosyası denetimi (adım 10) duvarların yerlerini ölçer.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Süre: yaklaşık 50 dakika.

## 1. Altı duvar

1. **Dosya menüsü** › **Yeni proje**; sonra **Dosya menüsü** › **Proje bilgileri…**: **Proje adı** `L12 Ölçüler`, **Uzunluk birimi** **cm**, **Tamam**. **Kat 0** planını gösterin.
2. Proje panelinde **Aileler ve tipler** › **Duvar** altında **Tuğla 19 + sıva 2+2**'nin yanındaki **…** düğmesine basın. **Çoğalt**, ad
   `L12-WALL`, **Tamam**.
3. **Duvar**'ı, **Çizgi** kipini, **Duvar: L12-WALL** tipini seçin. y = 0'dan y = 600'e altı duvarı tek tek
   çizin (her birinden sonra Esc): x = 0, 300, 600, 900, 1200 ve 1300'de. Onları soldan 1'den 6'ya numaralayın.

Altıncı duvar beşinciden 100 cm uzakta. Bu aralık tasarımın kuralıdır: 5. duvara ne olursa olsun 6. duvar ondan 100
cm uzakta kalır.

## 2. Kilitli bir aralık

1. **Ölçü ▸ hizalı**'yı seçin. 5. duvara (ekseni parlar), sonra 6. duvara tıklayın, sonra ölçü çizgisini koymak için
   duvarların üstüne tıklayın (bir tıklamadan önce Tab, imlecin altındaki başvurular arasında dolaşır). **100** okunur.
2. Ölçüyü seçin. Özelliklerinde **Parça 1**'in bir **kilit** kutusu vardır: işaretleyin. Değerin altına küçük, kapalı
   bir kilit çizilir.

Kilitli bir ölçü bir not değil, bir kuraldır: değerinin üstüne yazılamaz ve iki duvar, hangisi taşınırsa taşınsın,
bu aralığı korur.

## 3. Yazılan bir değer bir duvarı kaydırır

1. Yine **Ölçü ▸ hizalı**: 1. duvara, sonra 5. duvara tıklayın ve çizgiyi ilkinin üstüne koyun. **1200** okunur.
2. 1200 ölçüsünü seçin. Özelliklerinde **Parça 1** değeri ve yanında iki duvarından hangisinin kayacağını gösterir:
   ilk seçeneği (ölçünün ikinci başvurusu, 5. duvar) bırakın. Değere `1400` yazın, Enter.
3. 5. duvar 200 cm sağa kayar ve 6. duvar onunla gelir: kilitli 100 tutar. 1. duvar kımıldamadı: yazılan değer
   yanında seçilen elemanı kaydırır.
4. 1400 ölçüsünü seçip onu da kilitleyin.

## 4. Dört eşit açıklık

1. **Ölçü ▸ hizalı**: 1, 2, 3, 4 ve 5. duvarlara sırayla tıklayın, sonra çizgiyi ötekilerin üstüne koyun. Dört
   parçalı tek bir ölçü dizisi: **300, 300, 300, 500**.
2. Seçin ve özelliklerinde **Eşit aralık (EQ)**'yu işaretleyin. 2, 3 ve 4. duvarlar x = 350, 700 ve 1050'ye kayar
   ve parçalar **EQ** okunur. 1. ve 5. duvarlar yerinde kalır: araç iç duvarları ilk ile son
   arasına dağıtır.
3. 1. duvarı seçip **Taşı** ile 100 cm sola taşıyın. 5. ve 6. duvarlar gelir (kilitler), 2, 3 ve 4. duvarlar da
   gelir; dört açıklık eşit kalır. **Geri al**.

Eşitlik açılınca hangi duvarların kaydığı ve bir kısıtı bozacak bir taşımaya ne olduğu bu aracın kurallarıdır
(bim/docs/p2a-spec.md §5.3).

## 5. Öteki türler

1. **Doğrusal.** **Ölçü ▸ doğrusal**: 1. duvara, sonra 6. duvara tıklayın ve duvarların altına koyun. 1500 okunur:
   planın yatayı boyunca uzaklık. Sonra 1. duvarın üst ucuna ve alt ucuna tıklayın (uç parlayana dek Tab) ve soluna
   koyun: 600, planın düşeyi boyunca. Doğrusal ölçü, başvuruları hangisine dikse yatay ya da düşey boyunca ölçer.
2. **Açı.** **Çizgi ▸ Çizgi**'yi, **İnce** tipini seçin: (0, -300)'den (300, -300)'e (Esc), sonra (0, -300)'den
   (260, -150)'ye çizin. **Ölçü ▸ açı**: ilk çizgiye, sonra ikinciye, sonra yayın yerine tıklayın. 30° okunur.
3. **Yarıçap ve çap.** **Çizgi ▸ daire**: merkeze (700, -250), sonra (800, -250)'ye tıklayın: yarıçap 100.
   **Ölçü ▸ dairesel**: daireye, sonra ölçünün yerine tıklayın: R 100. **Ölçü ▸ çap**: Ø 200.

## 6. Kendi ölçü tipiniz

1. 1500 ölçüsünü seçip **Tipi düzenle…**'ye basın. **Ölçü** ailesinin tipi **Çentik** (**ok**, **eğik çizgi**,
   **nokta**), **Çizgi kalınlığı**, **Uzatma çizgisi taşması (mm)**, **Yazı boyu (mm)**, **Yazı tipi**,
   **Ondalık basamak** ve **Birim** gösterir.
2. **Çoğalt**, ad `L12-DIM`, **Tamam**. **Çentik**'i **eğik çizgi**, **Yazı boyu (mm)**'yu `3` yapın. **Uygula**.
3. 1500 ve 600 ölçülerini seçip **Tip**'te `L12-DIM`'i seçin: ikisi de eğik çizgi ve daha büyük rakam alır.
   Öteki ölçüler oklarını korur.

## 7. Uzatma çizgileri

1. **Ölçü ▸ hizalı**, 2. duvardan 3. duvara, duvarların altına: 350. (Kilitli değil: yalnız ölçer.)
2. Seçin, **Uzatma çizgileri ▸ ekle**'yi seçin ve 4. duvara tıklayın: ölçünün artık iki parçası var, 350 ve 350.
3. **Uzatma çizgileri ▸ sil**, 3. duvardaki uzatma çizgisine tıklayın: yine tek parça, 700. (Ölçünün özellikleri de
   **Uzatma çizgileri**'ni her birinin **sil**'iyle listeler.)
4. **Uzatma çizgileri ▸ taşı**: 4. duvardaki uzatma çizgisine, sonra 5. duvara tıklayın: 1050.
5. Yine **Uzatma çizgileri ▸ taşı**: 2. duvardaki uzatma çizgisine tıklayın, 2. duvarın üstüne gelip sol yüzü
   parlayana dek Tab'a basın, tıklayın: başvuru duvarın ekseninden yüzüne geçer ve değer duvar kalınlığının yarısı
   (11,5 cm) kadar değişir. (Sonrası için daha kısa yol: ölçü seçiliyken her uzatma çizgisinin ortasında bir daire
   vardır; tıklamak duvar başvurusunu eksen → iç yüz → dış yüz çevirir, sürüklemek başka bir başvuruya bırakır. Her
   değerin altındaki kare yazıyı taşır; **Ölçü yazılarını yerine koy** geri koyar.)

Bu araçta bir uzatma çizgisi iki tıklamayla taşınır ve başvuruyu Tab seçer (bim/docs/p2a-spec.md §11).

## 8. Bir duvar ayrıntısı

1. **Yeni çizim görünümü…**: **Ad** `L12 Duvar ayrıntısı`, **Ölçek** 10, **Yap**. Boş açılır: bir çizim görünümü model
   göstermez, yalnız içine çizdiğinizi.
2. **Çizgi ▸ Çizgi**, **Kalın** tipi: 23 cm arayla iki düşey çizgi, (0, 0)'dan (0, 100)'e ve (23, 0)'dan (23, 100)'e: duvarın
   yüzleri.
3. **Taralı alan ▸ Dikdörtgen**, **Çapraz tarama** tipi: (2, 0)'dan (21, 100)'e bir dikdörtgen. Çapraz taramayla
   dolar: tuğla. Seçin: **Alan**'ı 0,19 m², salt okunur.
4. **Yalıtım**: araç seçeneklerinde **Genişlik** `10`; (35, 0)'a, sonra (35, 100)'e tıklayın. Bir sıra ilmek görünür. Seçip
   **Kabarma oranı (1/x)**'i `2` yapın: ilmekler yuvarlaklaşır.
5. **Ayrıntı bileşeni**, **Kesme çizgisi: 20 cm** tipi: (-10, 100)'e, sonra (50, 100)'e tıklayın: ayrıntının üstü
   kesik gösterilir.
6. **Örtü ▸ Dikdörtgen**: (24, 40)'tan (34, 60)'a bir dikdörtgen. Altındakini (yalıtımın bir parçasını) gizler, kendi
   çerçevesi yoktur. Bir not için yer: içine **Yazı ▸ tıkla**, `Buhar kesici`, (34, 50)'ye tek parça bir
   **Ok çizgisi** ile.
7. Görünümün ölçeğini 1:5 yapın: çizgiler, tarama ve kesik çizgisi modelle büyür; yazı kâğıttaki boyunu korur.

## 9. Bir kısıt kazayla silinmez

**Kat 0** planına dönün, kilitli 100 ölçüsünü seçip Delete'e basın. Araç kısıtını da kaldırıp kaldırmayacağını sorar;
**Vazgeç** deyin. Kilit ya da EQ taşıyan bir ölçüyü silmek her zaman sorar, görünmeyen bir kural kalmasın diye.

## 10. Kaydedin, IFC ve PDF

**Dosya menüsü** › **Dosyaya kaydet** ve **Dosya menüsü** › **IFC indir**: altı duvar dosyada 0, 350, 700, 1050, 1400 ve 1500 cm'dedir. Ölçüler ve ayrıntı öğeleri
yoktur: görünümlerine aittirler (bim/docs/ifc-map.md §8). Plan etkinken **Dosya menüsü** › **Görünümleri PDF indir…**; sonra çizim görünümü için de aynısı.

Ders dosyası denetimini (`app/check/?lesson=12`) açın ve IFC dosyasını üzerine bırakın: ölçülerinizin belirlediği
duvar yerlerini (yazılan 14 m, kilitli 100 cm, eşit açıklıklar) ölçer. Kırmızı bir satır yeniden yapılacak adımı
söyler; dosya bilgisayarınızdan çıkmaz. PDF'ler denetlenmez: ölçüler IFC'de yoktur.

## Ne öğrendiniz

- Bir ölçü ölçer; kilitli bir ölçü ya da bir EQ dizisi aynı zamanda modelin koruduğu bir kuraldır.
- Bir ölçünün değerini yazmak seçtiğiniz elemanı kaydırır; bir kilit başka bir elemanı onunla birlikte tutar.
- Beş tür: hizalı, yatay-dikey, açı, yarıçap, çap.
- Bir ölçü tipi bütün ölçülerinin ok ucunu, rakam boyunu ve yazı tipini belirler.
- Uzatma çizgileri ölçünün başvurularıdır: ekleyin, silin, taşıyın ya da bir duvarda eksen ile yüzler arasında geçin.
- Ayrıntı çizmek çizimdir: bir görünüme ait, modelle ölçeklenen çizgiler, alanlar, bileşenler ve yalıtım.

Sonra: tarifler (2-nasil-yapilir.md), parametreler (3-basvuru.md), neden (4-aciklama.md).
