---
title: İlk sınıfınız
summary: Bir Ogrenci sınıfı yazın, ondan nesneler yapın, metodunu çağırın.
time: 20 dk
---
Bu öğreticide bir `Ogrenci` sınıfı yazacak ve ondan iki nesne yapacaksınız.

## Programı çalıştırın

Editördeki programı **Çalıştır** ile çalıştırın.

```java computr data-title="Ogrenci"
public class Main {
    static class Ogrenci {
        String ad;
        int not;

        Ogrenci(String ad, int not) {
            this.ad = ad;
            this.not = not;
        }

        boolean gectiMi() {
            return not >= 50;
        }
    }

    public static void main(String[] args) {
        Ogrenci ayse = new Ogrenci("Ayşe", 82);
        Ogrenci can = new Ogrenci("Can", 45);
        System.out.println(ayse.ad + " geçti mi? " + ayse.gectiMi());
        System.out.println(can.ad + " geçti mi? " + can.gectiMi());
    }
}
```

Konsolda iki satır görmelisiniz: Ayşe için `true`, Can için `false`.

## Ne oldu

- `class Ogrenci` bir kalıptır: her öğrencinin bir adı ve bir notu olacağını söyler.
- `new Ogrenci("Ayşe", 82)` bu kalıptan bir **nesne** yapar. Parantezdeki değerleri **yapıcı** (`Ogrenci(String ad, int not)`) alır.
- `ayse.gectiMi()` o nesnenin metodunu çağırır; metot kendi nesnesinin `not` değerine bakar.

## Kendiniz ekleyin

Üçüncü bir öğrenci ekleyin: `Ogrenci deniz = new Ogrenci("Deniz", 50);` ve onun için de bir satır yazdırın. Not tam 50 olduğunda ne yazdırıyor? Neden?

Sınıf ile nesne arasındaki farkın daha ayrıntılı anlatımı: [Sınıf ve nesne](~/aciklama/sinif-ve-nesne).
