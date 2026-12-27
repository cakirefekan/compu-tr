---
title: Derleyici ne yapar?
summary: Yazdığınız metinden işlemcinin çalıştırdığı komutlara giden yol.
---
İşlemci C bilmez. Yalnızca kendi makine komutlarını çalıştırır: "bu iki sayıyı topla", "şu adresteki değeri oku", "eşitse şuraya atla". Derleyici, sizin yazdığınız metni bu komutlara çevirir.

## Aşamalar

1. **Ön işlemci** `#include` ve `#define` satırlarını işler; `#include <stdio.h>` yerine `printf`'in bildirimini koyar.
2. **Derleyici** metni ayrıştırır, kurallara uyup uymadığına bakar (eksik `;` burada yakalanır) ve makine koduna çevirir.
3. **Bağlayıcı** (linker) sizin kodunuzu, `printf` gibi hazır fonksiyonların kodlarıyla birleştirip tek bir çalıştırılabilir dosya yapar.

`gcc merhaba.c -o merhaba` bu üç aşamayı birden yapar ve sonucu `merhaba` adlı dosyaya yazar.

## Tarayıcıda nasıl oluyor?

Sayfadaki terminal gerçek bir işlemciye değil, tarayıcınızın WebAssembly sanal makinesine derler. Programınız taklit edilmez: makine kodu yerine WebAssembly komutlarına çevrilir ve tarayıcı onları gerçekten çalıştırır. Kurallar ve hata mesajları masaüstündeki bir C derleyicisininkine çok yakındır.

## Derlemek ile yorumlamak

Python gibi diller çoğunlukla **yorumlanır**: program satır satır okunup çalıştırılır. C ise önce bütünüyle derlenir, sonra çalışır. Derlemek bir kerelik bir bekleme ister ama hataların bir kısmını program çalışmadan yakalar ve ortaya çıkan program hızlı çalışır. Java ikisinin arasındadır: önce bir ara koda derlenir, o kod da çalışırken makine koduna çevrilir.
