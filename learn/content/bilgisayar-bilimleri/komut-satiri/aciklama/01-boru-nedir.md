---
title: Boru nedir?
summary: Unix'in "küçük araçlar" fikri ve | işaretinin arkasında olanlar.
---
`sort notlar.txt | uniq -c` yazdığınızda iki ayrı program aynı anda çalışmaya başlar. Aralarında, işletim sisteminin tuttuğu küçük bir bellek alanı vardır: **boru** (pipe).

## Bir uçtan yazılır, öbür uçtan okunur

Her programın bir standart çıktısı ve bir standart girdisi vardır. Normalde çıktı ekrana gider, girdi klavyeden gelir. Kabuk `|` işaretini görünce soldaki programın çıktısını borunun yazma ucuna, sağdakinin girdisini okuma ucuna bağlar. Programların hiçbiri bunu bilmez: `uniq` klavyeden mi yoksa `sort`'tan mı okuduğunun farkında değildir.

## Neden bu kadar önemli

1970'lerde Unix'i yazanlar her programın tek bir işi iyi yapmasını ve metin alıp metin vermesini istedi. Borular bu küçük programları, hiçbiri ötekini tanımadan birleştirmeyi mümkün kıldı. Bugün de veri işleyen birçok sistem aynı fikirle kurulur: küçük, birbirine bağlanan adımlar.

## Akarak çalışır

Boru bütün çıktının bitmesini beklemez. `sort` yazdıkça `uniq` okur; boru dolarsa yazan bekler, boşalırsa okuyan bekler. Bu yüzden çok büyük dosyalar da borulardan geçebilir: hiçbir aşama bütün veriyi aynı anda bellekte tutmak zorunda değildir. (`sort` istisnadır: sıralamak için hepsini görmesi gerekir.)

## Bir sonraki adım

Programların aynı anda çalışması, beklemesi ve birbirine sinyal göndermesi işletim sistemlerinin konusudur. Bu konuya [İşletim sistemleri](/bilgisayar-bilimleri/isletim-sistemleri/) eğitimi girer.
