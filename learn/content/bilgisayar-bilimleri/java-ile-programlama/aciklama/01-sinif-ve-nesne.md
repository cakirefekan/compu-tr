---
title: Sınıf ve nesne
summary: Kalıp ile ondan yapılanlar arasındaki fark ve neden ayrı tutulduğu.
---
Bir mimari proje bir binanın nasıl olacağını anlatır, ama içinde oturulmaz. Aynı projeden birçok bina yapılabilir; her birinin kendi sakinleri, kendi boyalı duvarları olur. Sınıf projedir, nesneler binalardır.

## Durum ve davranış

Bir nesnenin iki yüzü vardır. **Durumu** alanlarında durur (`ad`, `not`) ve her nesnede ayrıdır. **Davranışı** metotlarıdır (`gectiMi`) ve bütün nesneler aynı kodu paylaşır; ama kod çalışırken hep kendi nesnesinin durumuna bakar. `this` o nesnedir.

## Neden böyle?

Büyük programlarda zorluk, birbirine bağlı çok sayıda verinin tutarlı kalmasıdır. Sınıflar veriyi ve onu değiştirebilen kodu bir araya koyar: bir öğrencinin notunu yalnızca `Ogrenci`'nin metotları değiştirirse, notun 0 ile 100 arasında kalması tek bir yerde denetlenir. Bu fikre **kapsülleme** denir.

## Bellekte

`new` her çağrıldığında bellekte (öbekte, heap) yeni bir alan ayrılır. `ayse` değişkeni nesnenin kendisini değil, o alanın yerini tutar. Bu yüzden `Ogrenci b = ayse;` yeni bir öğrenci yapmaz: iki değişken aynı nesneyi gösterir.
