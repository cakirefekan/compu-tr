---
lesson: 18-capstone-projects
kind: explanation
lang: tr
title: "Bitirme projeleri: kanıt, rubrik ve üç değerlendirme yolu"
objectives: [K21.a, K21.b, K21.c]
terms: [room, mark, schedule, sheet, revision, revision-cloud, ifc]
minutes: 25
---

# Bitirme projeleri: kanıt, rubrik ve üç değerlendirme yolu

## Neden yazılı bir brif

Uygulamada iş modelden değil, birinin yazıya dökülmüş ihtiyacından başlar. Ders 17 bunu kendi sözlerimizle anlattı:
kuruluşun, varlığın ve projenin bilgi gereksinimleri birlikte bilgi alışverişi gereksinimlerinin girdileridir; bunlar
bir teslimin hangi bilgiye, ne için, hangi biçimde ihtiyaç duyduğunu söyler. Bir bitirme brifi bu fikrin küçük bir
alıştırmasıdır: bir gereksinim tablosu ve bir bilgi gereksinimleri sayfası, sonra teslim. Bu bir giriştir, standardın
kendisi değil: brifler hiçbir ulusal eki izlemez ve durum kodu kullanmaz.

Her satırın cevapladığı soru bilgi ihtiyacı düzeyidir: amacın gerektirdiğinden ne fazla ne eksik. Her mahali adlı ve
numaralı, mobilyası olmayan bir model Proje 1'i karşılar; mobilyalı ama mahalleri adsız bir model karşılamaz.

## Kanıt bir not değildir

Aracın bitirme denetimi ölçülebileni okur: sayılar, adlar, numaralar, alanlar, işaretler, dolu alanlar, paftalar ve
üstlerindekiler, listelerin metinleri, IFC dışa aktarımı, değişiklik geçmişi. Her denetim tutunca "kanıt tamam" der.
"İyi" demez. Planın işleyip işlemediğini, mahallerin kullanımına uyup uymadığını, çizimlerin okunaklı olup olmadığını
ya da öğrencinin kararlarını anlayıp anlamadığını bilemez. Rubriğin bu satırları bir değerlendiricinindir.

## Rubrik

Rubriğin (dersteki rubric.json) sekiz ölçütü var: brif, model, bilgi, belgeleme, alışveriş, geçmiş, paket ve
kararlar. Her ölçütün 0'dan (yok) 3'e (brifi karşılıyor ve yargı gösteriyor) dört düzeyi ve çapaları var: o düzeydeki
bir işin kısa bir örneği. Her ölçüt otomatik kanıtın neyi kapsadığını ve değerlendiricinin neye baktığını söyler. Altı
ölçütün otomatik kanıtı var (başvuru sayfasındaki denetim kimlikleri); brifin kendi niteliğine ve kararlara yalnız
insanlar bakar. Otomatik kanıtı olan bir ölçütte 2 ve 3 düzeyleri ancak o kanıt tutuyorsa verilir; her çapa bir
öncekinin koşulunu içerir ve iki çapaya birden uyan işe düşük olanı verilir.

## Üç değerlendirme yolu

1. **Yalnız otomatik kanıt.** Kendi kendine öğrenen için. Sonuç bir not değil, "kanıt tamam" rozetidir. Öğrenci
   rubriğin değerlendirici satırlarını kendi işine uygular.
2. **Akran değerlendirmesi.** Başka bir öğrenci paketi rubrikle puanlar. Otomatik kanıt ortaktır; akran zamanını
   değerlendirici satırlarına ayırır. Savunma olmadığı için kararlar ölçütünü portfolyodaki değerlendirmeden ve
   revizyon açıklamalarından puanlar. Akranlar ayrışır; rubriğin çapaları bunu daraltmak içindir.
3. **Kısa savunmalı eğitmen değerlendirmesi.** Eğitmen rubrikle puanlar ve üç ile beş kısa soru sorar (nasıl yapılır
   sayfasında örnekleri var). Savunma kopyaya karşı cevaptır: işi yapan öğrenci bir kapının neden orada olduğunu ve
   revizyon 2'de neyin değiştiğini söyleyebilir.

Hiçbir yol düzeyleri bir sonuca bağlamaz: bu ders bir kural vermez. Bir sonuç gereken eğitmen kuralını değerlendirmeden
önce yazar ve öğrenciye söyler. Hangi yolun kullanılacağı öğrencinin ya da dersin seçimidir. Aynı işe iki değerlendiricinin uyguladığı bir rubrik
satırların çoğunda aynı düzeyi vermeli. Bu rubrikte bu henüz ölçülmedi; ölçülecekse öğrenci işleri üzerinde değil, elle
yapılmış örnek projeler üzerinde ölçülür.

## Değişiklik geçmişi

Tarihli revizyonlar, revizyon bulutları, pafta geçişleri kaydı ve ara kayıtlar işin zamanla ve kararlarla
büyüdüğünü gösterir. Bunlar kanıttır, ispat değil: bir geçmiş uydurulabilir. Eğitmen yolunun savunma eklemesi ve
geçmişin sekiz ölçütten yalnız biri olması bu yüzdendir.

## Varsayılan olarak gizlilik

Her şey öğrencinin bilgisayarında çalışır. Hiçbir şey yüklenmez; denetim sayfası dosyaları tarayıcıda okur. Öğrenci
yazmadıkça hiçbir kişi alanı dolmaz: Çizen baş harfler ya da uydurma bir etiket olabilir; briflerin işverenleri ve
adresleri uydurmadır. Portfolyoda (Dosya › Portfolyo, ders 25) kapaktaki kişisel alanları (ad, okul, iletişim) ve
onlarla yapılmış dosyaları tek eylemde silen bir düğme vardır; antetlerin ve proje bilgilerinin kişi alanlarını ise
varsayılan olarak işaretli ayrı bir kutu boşaltır. İkisi birlikte, dışa aktarmadan önce bütün kişi alanlarını boşaltan
ayarı verir.
Paketleri toplayan bir ders kişisel veri işler; ne kadar sakladığını ve nasıl sildiğini söylemelidir.

## Bitirme projesi neyi gösterir, neyi göstermez

Bitirme projesi bu araçta ve açık BIM kavramlarında yeterliği gösterir: yazılı bir gereksinim tablosuna göre,
belgelenmiş, IFC4 olarak paylaşılmış, geçmişiyle bir model. Uzmanlığı göstermez. Yıllarca gerçek projede çalışmak,
ekip içi koordinasyon, sözleşme ve sorumluluk, ulusal ekler ve firma standartları tarayıcıda öğretilemez. Bu yol bir
sertifika değildir; uzmanlık pratikle gelir.

## Bundan sonrası

Buradaki gereksinim tabloları aracın kendi denetimlerini kullanır. Makinece okunan bilgi gereksinimleri, IDS
(buildingSMART'ın IFC tabanlı bilgi teslim tanımları için bilgisayarın yorumlayabildiği standardı), düzey 2'de gelecek;
henüz yapılmadı. Teslim paketi açık dosyalardan oluşan bir klasördür; ISO 21597-1:2020'nin bağlı belge teslimi için
bilgi kabı değildir, yalnız parçalarını bir arada tutan bir paket fikrini paylaşır.

Ders 15 düzey 1'in son görevi olarak kalır: araçla denetlenen küçük bir ev. Ders 18 onun üstüne yazılı brifler,
artan zorluk, bir rubrik ve üç değerlendirme yolu ekler.
