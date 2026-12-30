---
title: Kat zinciri
summary: Zemin katın yüksekliğini değiştirin; neyin izlediğini görün ve merdiveni kurala geri getirin.
time: 15 dk
---
Bu son öğreticide tek bir sayıyı değiştireceksiniz: zemin katın yüksekliğini. Bu sayıya bağlı olan her şey onu izler: üst kat, duvarlar, mahal, pencereler, çatı, kolonlar ve merdiven. Hangi nesnenin neyi izlediği, bir parametrik modelin zinciridir. Zincir bir kuralı da bozabilir; onu düzeltmek size kalır.

Önceki öğreticiyi bitirdiyseniz sahne sizin evinizle başlar; bitirmediyseniz aynısıyla.

## Zemin katı yükseltin

1. **Ağaç**'ta aşağı kaydırıp **Zemin Kat**'a tıklayın. Panelde **Kattan kata yükseklik** 3 m, **Kat kotu** 0'dır.
2. **Kattan kata yükseklik**'e `3,2` yazıp **Enter**'a basın.

Ne değiştiğine bakın:

- **1. Kat** +3,00'dan +3,20'ye kalktı; içindeki her şey, pencereleri ve çatısıyla birlikte, onunla yükseldi.
- Zemin kattaki duvarlar ve Salon 2,8 m'den 3 m'ye uzadı: üstlerindeki döşemeye kadar uzanırlar.
- Kolonlar 3 m'den 3,2 m'ye uzadı: kat yüksekliğindeydiler.
- Merdivenin çıkışı 3,2 m oldu.
- Üst kattaki duvarlar 2,8 m'de kaldı: onların katı değişmedi.

## Merdiveni kurala getirin

**Plan**'a basın ve merdivenin kesitte taralı görünen ilk basamaklarına tıklayın. Panelde basamak sayısı artık 18'dir: 17 basamakla rıht 18,8 cm olacaktı, araç bu yüzden basamak sayısını 18'e çıkardı. Rıht 17,8 cm'dir, sınırın altında. Ama kolun boyu 4,56 m'de kaldı; 17 basamak derinliğine bölününce her basamak 26,8 cm'ye düştü ve panel bunu en az 27 cm sınırının altında, işaretli gösterir. Araç kolu kendiliğinden uzatmaz: kol uzayınca nereye taşacağına siz karar verirsiniz.

18 rıhtlı bir merdivenin 17 basamağı vardır; her biri en az 27 cm olacaksa kol en az 17 × 0,27 = 4,59 m olmalıdır. **Kol boyu (basamaklar)**'a `4,6` yazıp **Enter**'a basın. Basamak 27,1 cm olur; rıht, basamak ve 2R+G üçü de sınırların içindedir. Kol doğuya doğru 4 cm uzar; doğu duvarına daha 80 cm'den fazla vardır.

:::compu3d data-title="Kat zinciri" data-height="700" data-tools="select" data-from="~/ogretici/tekrar" data-scene="/sahneler/p-ev-4.tr.json"
Zemin Kat'ın kattan kata yüksekliğini 3,2 m yapın; sonra merdivenin kol boyunu 4,6 m yapıp basamağı yeniden sınırın içine getirin.
```check
position(Kat "1. Kat") = 0, 0, 3.2
height(Duvar "Güney Duvar") = 3
height(Mahal "Salon") = 3
height(Duvar "Güney Duvar 2") = 2.8
height(Kolon "Kolon") = 3.2
area(Merdiven) = 4.6 ± 0.02
```
:::

## Ne öğrendiniz

- Bir kat, içindekilerin kotunu ve yüksekliğini taşır: katın yüksekliği değişince üstündekiler kayar, ona uzananlar uzar.
- Zincir yalnız bağlı olanları değiştirir: üst katın duvarları kendi katına bağlıdır.
- Bir değişiklik bir kuralı bozabilir; araç raporlar, karar sizindir.

Burada ders çerçevelerinde öğretilebilen parametrik davranışlar bitiyor. Ölçüleri birbirinden formülle hesaplatmak tam araçta, bir grubun ya da kütüphane öğesinin **Öznitelikler** bölümünde vardır; ders çerçevelerine geldiğinde bu yol yeni bir eğitimle sürecek.
