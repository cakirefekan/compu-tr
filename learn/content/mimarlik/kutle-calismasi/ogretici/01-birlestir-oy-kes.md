---
title: Birleştir, oy, kes
summary: İki kutuyu birleştirin, üçüncüsüyle bir avlu oyun ve gövdeyi kesitle içinden görün.
time: 20 dk
---
Bu öğreticide küçük bir yapının kütlesini kuracaksınız: 12 m × 8 m'lik, 6 m yüksekliğinde bir blok, yanında 3 m yüksekliğinde bir kanat ve bloğun ortasında 4 m × 4 m'lik bir avlu. Üç kutuyla başlayıp **Birleştir** ve **Çıkar** ile tek bir gövde elde edeceksiniz. Bu işlemlerin ne yaptığı [Boolean işlemleri](~/aciklama/boolean-islemleri) açıklamasında.

## Bloğu koyun

**Kutu**'ya basın: sahneye 1 m'lik bir kutu gelir ve seçili kalır. Panelde, her değerden sonra **Enter**'a basarak:

- **Ad:** `Blok`
- **Boyut:** X `12`, Y `8`, Z `6`

**Konum** 0, 0, 0 kalsın: kutunun konumu tabanının ortasıdır, yani blok x'te −6 ile 6, y'de −4 ile 4 arasında, zeminden 6 m yükselir. Panelin altında *6 yüz · hacim 576 m³* yazar.

## Kanadı ekleyin

**Kutu**'ya yeniden basın. Yeni kutu bloğun yanına konur. Panelde:

- **Ad:** `Kanat`
- **Boyut:** X `6`, Y `4`, Z `3`
- **Konum:** X `8`, Y `2`, Z `0`

Kanat x'te 5 ile 11, y'de 0 ile 4 arasındadır: bloğun içine 1 m girer.

Şimdi ikisini birleştirin. **Ağaç**'ta **Blok**'a tıklayın, sonra Shift'e basılı tutup **Kanat**'a tıklayın; ikisi birden seçilir. **Birleştir**'e basın. İki kutu tek bir gövde olur ve ilk seçtiğiniz kutunun adını, **Blok**'u alır. Panel *hacim 636 m³* yazar: 576 + 72 − 12. İki kutunun üst üste bindiği 1 m × 4 m × 3 m'lik parça birleşince bir kez sayılır.

## Avluyu oyun

Bir kutu daha koyun:

- **Ad:** `Avlu`
- **Boyut:** X `4`, Y `4`, Z `8`
- **Konum:** X `0`, Y `0`, Z `-1`

Avlu bloğun tam ortasından geçer, altından ve üstünden 1 m taşar. Kesen kutunun delinen gövdeyi aşması iyi bir alışkanlıktır: yüzler tam çakışmaz, sınırın hangi tarafta kalacağı sorusu doğmaz.

Ağaçta önce **Blok**'a, sonra Shift ile **Avlu**'ya tıklayın ve **Çıkar**'a basın. Sıra önemlidir: ilk seçilenden ötekiler çıkarılır. Avlu kaybolur; yerinde bloğu baştan aşağı delen bir boşluk kalır. Panel *hacim 540 m³ · Çıkarma* ve *Kapalı gövde* yazar: gövde hâlâ su geçirmez bir katıdır.


## Kesitle içine bakın

Dışarıdan avlunun yalnız ağzı görünür. İçini görmek için gövdeyi kesin.

1. **Kesit** aracını seçin ve bloğun önünüzdeki uzun yüzüne (güney yüzü) tıklayın. Model o yüze paralel bir düzlemle kesilir; düzlemin önündeki kısım çizilmez.
2. Altta kesit çubuğu açılır: **Y** seçilidir ve kutuda düzlemin yeri yazar (tıkladığınız yere göre, yaklaşık −3,7 m). Kutuya `1` yazıp **Enter**'a basın: düzlem y = 1 m'ye gider, hem avlunun hem kanadın içinden geçer.
3. Sahneyi biraz döndürün. Kesilen yüzler griyle dolar: 6 m'lik bloğun duvarları, ortada 4 m genişliğinde avlu boşluğu, sağda 3 m'lik kanat.
4. Çubuktaki **⇄** düzlemin öbür tarafını gösterir; göz düğmesi kesite dik, düz bakar. **×** kesiti kapatır.

:::compu3d data-title="Kütle" data-height="700" data-tools="box union difference intersection section select delete"
12 × 8 × 6 m'lik Blok'u 6 × 4 × 3 m'lik Kanat'la (konumu 8, 2, 0) birleştirin; ortasından 4 × 4 × 8 m'lik Avlu'yu (konumu 0, 0, -1) çıkarın; sonra gövdeyi y = 1 m'den kesin.
```json
{"unit":"m","objects":[]}
```
```check
count = 1
closed(Blok) = evet
made(Blok) = difference
volume(Blok) = 540 ± 1
size(Blok) = 17 x 8 x 6
section = y
section(y) = 1 ± 0,05
```
:::

Kesit, modele dokunmaz: yalnız nasıl göründüğünü değiştirir. Görevin denetimi gövdeye ve kesitin yerine birlikte bakar; kesit y = 1 m'deyken **Kontrol et**'e basın. Kesiti kapatırsanız denetim düşer. Kesitin mimari çizimdeki yeri [Plan, kesit ve görünüş](/mimarlik/mimari-modelleme/aciklama/plan-kesit-gorunus) açıklamasında.

## Deneyin

Görev bittikten sonra **Kesişim**'i deneyin: bir kutu koyun, bloğun bir köşesiyle kısmen çakıştırın, önce bloğu sonra kutuyu seçip **Kesişim**'e basın. Yalnız iki gövdenin ortak kısmı kalır. Ctrl+Z geri alır.

## Ne öğrendiniz

- Kutunun ölçüleri ve konumu panelden yazılır; konum, tabanının ortasıdır.
- **Birleştir** seçili gövdeleri tek gövde yapar; çakışan kısım bir kez sayılır.
- **Çıkar** ilk seçilen gövdeden ötekileri oyar; kesen gövdeyi delinen gövdeden biraz taşırmak iyi bir alışkanlıktır.
- **Kesit** modeli değiştirmeden içini gösterir; düzlemin yeri kesit çubuğundan yazılır.
