---
title: Tipler ve eşler
summary: Bir pencereyi kendi tipine ayırın, adını verin, sonra bir başkasını onun eşi yapın.
time: 15 dk
---
Bu öğreticide bir pencereyi diğerlerinden ayıracak, sonra başka bir pencereyi onun eşi yapacaksınız. Bir önceki öğreticide altı pencere aynı tipteydi: birini değiştirmek hepsini değiştiriyordu. Gerçek bir evde ise bazı pencereler farklıdır; banyonun ya da merdivenin penceresi daha dardır. Tip, bir nesnenin hangi ölçülerini başkalarıyla paylaştığıdır; eş, aynı tipten bir başka nesnedir.

Önceki öğreticiyi bitirdiyseniz sahne sizin evinizle başlar; bitirmediyseniz aynısıyla.

## Bir pencereyi ayırın

Zemin kattaki pencereleri görmek için görünüm düğmelerinden **Plan**'a basın: araç evi zemin katın 1,2 m yukarısından keser, pencereler duvarlarda görünür.

1. Kuzey Duvar'daki pencereye (planın üst kenarında) tıklayın. Panelde **Yer: Zemin Kat**, **Bağlı: Kuzey Duvar** yazar.
2. **Ad** kutusuna `Küçük pencere` yazıp **Enter**'a basın.
3. **Bu değişiklik:** altında **Yalnız bu pencere** seçili olsun. **Genişlik**'e `0,8` yazıp **Enter**'a basın.

Pencere daralır, açıklığı da. Panelde artık eş sayısı yazmaz: bu pencere kendi tipine ayrıldı. Öteki beş pencere hâlâ birbirinin eşidir.

## Bir başkasını onun eşi yapın

Üst kattaki kuzey penceresi de küçük olsun. Onu elle 0,8 m yapmak yerine Küçük pencere'nin eşi yapın; böylece ikisi bundan sonra birlikte değişir.

1. Plan kesitinin yüksekliğini üst kata çıkarın: plan çubuğundaki **h** kutusuna `4,2` yazıp **Enter**'a basın.
2. Küçük pencere hâlâ seçiliyken **Shift** ile üst kattaki kuzey penceresine tıklayın: iki pencere seçili olur.
3. **Eş yap**'a basın. Sonradan seçilen pencere, ilk seçilenin biçimini ve tipini alır.

:::compu3d data-title="Tipler" data-height="700" data-tools="select twin" data-from="~/ogretici/olcu-degisir" data-scene="/sahneler/p-ev-1.tr.json"
Zemin kattaki kuzey penceresini yalnız kendisi için 0,8 m yapıp adını Küçük pencere koyun; sonra üst kattaki kuzey penceresini onun eşi yapın.
```check
twins(Pencere "Küçük pencere") = 2
twins(Pencere "Pencere") = 4
length(Pencere "Küçük pencere") >= 0.8
length(Pencere "Küçük pencere") <= 0.9
count(Pencere) = 6
```
:::

**Eş yap**, ayrılmış kopyaları yeniden bağlamanın da yoludur: bir nesneyi yanlışlıkla kendi tipine ayırdıysanız, onu yeniden eşlerinden birinin eşi yapın.

## Ne öğrendiniz

- Bir tip, nesnelerin paylaştığı ölçülerdir; aynı tipteki nesneler eştir.
- "Yalnız bu" ile yapılan değişiklik nesneyi kendi tipine ayırır.
- **Eş yap**, seçilen nesneleri ilk seçilenin tipine bağlar.
