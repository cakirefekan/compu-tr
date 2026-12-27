---
title: Ölçü değişir, model izler
summary: Çatının biçimini ve eğimini, pencerelerin genişliğini değiştirin; model kendini yeniden kurar.
time: 15 dk
---
Bu öğreticide, mimari modelleme eğitiminde yaptığınız iki katlı evin iki şeyini ölçüyle değiştireceksiniz: çatıyı ve pencereleri. Hiçbir şeyi silip yeniden çizmeyeceksiniz. Değiştirdiğiniz bir sayıdır; çatının kirişleri, duvardaki açıklıklar ve pencerenin kasası o sayıdan yeniden kurulur. Parametrik modelleme budur: şekli değil, şekli üreten ölçüleri düzenlemek.

Mimari modelleme eğitiminin son öğreticisini bitirdiyseniz sahne sizin evinizle başlar; bitirmediyseniz aynısıyla.

## Çatıyı değiştirin

Çatıya tıklayın (üstten bakınca evin tamamını o örter). Panelde **Ölçüler** altında çatının biçimini, eğimini ve saçağını görürsünüz: araç 18° eğimli bir kırma çatı koymuştu.

1. **Çatı biçimi**'ni **Beşik** yapın.
2. **Eğim**'e `30` yazıp **Enter**'a basın.

Çatı yeniden kurulur: iki yana eğimli yüzler, uçlarda üçgen alınlar, içindeki mertekler ve aşıklar yeni eğime göre. Yan görünüşe (**Yan**) bakın: mahya yükseldi.

## Pencereleri genişletin

Ağaçta bir pencereye tıklayın. Panelde **Tip 6 eş** yazar: evdeki altı pencere aynı tiptedir, çünkü hepsi kütüphaneden aynı ölçülerle geldi, üst kattakiler de "Katı üste kopyala" ile çoğaldı.

1. **Bu değişiklik:** altında **Aynı tipteki 6 pencere**'yi seçin.
2. **Genişlik**'e `1,4` yazıp **Enter**'a basın.

Altı pencere birlikte 1,4 m olur; altısının duvardaki açıklığı da genişler. Yalnız birini değiştirseydiniz o pencere kendi tipine ayrılırdı: bunu sonraki öğreticide yapacaksınız.

:::compu3d data-title="Ölçüler" data-height="700" data-tools="select" data-from="/mimarlik/mimari-modelleme/ogretici/tip-kat-ve-cati" data-scene="/sahneler/p-ev.tr.json"
Çatıyı beşik yapıp eğimini 30° yapın; altı pencerenin genişliğini birlikte 1,4 m yapın.
```check
twins(Pencere "Pencere") = 6
length(Pencere) >= 1.4
length(Pencere) <= 1.5
height(Çatı) = 7.93 ± 0.05
```
:::

## Ne öğrendiniz

- Ölçülü bir nesnede değiştirdiğiniz şey sayılardır; geometri o sayılardan yeniden üretilir.
- Aynı tipteki nesneler bir ölçüyü paylaşır: değişikliği hepsine uygulamak bir seçimdir.
- Bir pencerenin açıklığı duvarda ayrıca çizilmez: pencere değişince açıklık da değişir.
