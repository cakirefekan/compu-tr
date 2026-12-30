---
title: TAKS ve KAKS
summary: Bir parsele ne kadar bina yapılabileceğini belirleyen iki oran ve bina yüksekliği.
---
Bir parsel satın almak, üzerine istediğiniz büyüklükte bina yapabileceğiniz anlamına gelmez. İmar planı her parsel için birkaç sınır koyar. Türkiye'de bunların en önemlileri iki orandır.

## TAKS: taban alanı katsayısı

TAKS, binanın zemine oturduğu alanın (taban alanı) parsel alanına oranıdır. 500 m²'lik bir parselde TAKS 0,30 ise taban alanı en çok 150 m² olabilir. TAKS parselin ne kadarının açık kalacağını belirler: bahçe, ışık, hava.

## KAKS: kat alanı katsayısı (emsal)

KAKS, bütün katların toplam alanının parsel alanına oranıdır; günlük dilde **emsal** denir. Aynı parselde KAKS 1,20 ise toplam inşaat alanı en çok 600 m² olabilir. TAKS 0,30 ile bu, 150 m²'lik dört kata denk gelir. KAKS bir parselin ne kadar yoğun kullanılacağını belirler.

Hangi alanların KAKS'a sayılmadığı (bodrumdaki otopark, sığınak, bazı balkonlar gibi) yönetmelikte ayrıca tanımlanır; bu yüzden hesap her zaman yürürlükteki yönetmeliğe göre yapılır.

## Çekme mesafeleri ve yükseklik

Bina parselin sınırına kadar gelemez: ön, yan ve arka bahçe **çekme mesafeleri** binanın oturabileceği alanı daraltır. **Hmax** binanın en çok ne kadar yükselebileceğini söyler. Bir binanın biçimi çoğu zaman bu dört sınırın kesiştiği yerde ortaya çıkar: TAKS tabanı, çekme mesafeleri tabanın yerini, KAKS ve Hmax kat sayısını belirler.

## Modelde

3d.compu.tr'de bir **Parsel** çizip çekme mesafelerini, TAKS, KAKS ve Hmax sınırlarını girdiğinizde panel tasarımın her değişikliğinde bunları hesaplar ve sınırı aşanı söyler. Ders sayfalarındaki denetimler de aynı hesapları kullanır: `taks() <= parsel`, `kaks() <= parsel`.
