---
lesson: 11-text-tags
kind: explanation
lang: tr
title: "Bir not neden bir görünüme aittir, bir etiket neden yalnız bir değer gösterir"
objectives: [K13.a, K13.c, K14.a, K14.c, K14.d]
terms: [text-note, text-type, leader, model-text, tag, tag-all, room-tag, mark]
minutes: 10
tool: bim.compu.tr
---

# Bir not neden bir görünüme aittir, bir etiket neden yalnız bir değer gösterir

## Bir çizimdeki iki tür sözcük

Bir plandaki bazı sözcükler yapı hakkındadır: bir duvara boyanmış "OFİS", bir kapının üstündeki tabelanın harfleri.
Uzayda bir yerleri ve santimetre cinsinden bir boyları vardır; her yandan görünürler. Bu model yazısıdır: modelin bir
elemanı, bir seviyede, planlarda ve 3B'de çizilir.

Bir plandaki sözcüklerin çoğu çizim hakkındadır: "Bütün ölçüler cm", okuyla "Ana giriş". Bir ölçekteki bir kâğıt için
yazılırlar. Bu bir yazı notudur: yazıldığı görünüme aittir, başka hiçbir yere değil; boyu harflerinin kâğıttaki boyudur.
Ölçek 1:100'den 1:50'ye geçince duvarlar iki kat büyük çizilir; not harflerini korur, çünkü okuyanın gözü ölçekle boy
değiştirmez. Bu basılı boyu not değil, notun tipi belirler.

Notlar IFC dosyasında yoktur: çizimi anlatırlar, IFC ise yapıyı anlatır. Aracın IFC dışa aktarması model yazısını da
şimdilik dışarıda bırakır (bim/docs/ifc-map.md §8).

## Notların neden tipleri vardır

Her genel not birbirine, her mahal adı birbirine benzediğinde bir çizim takımı daha kolay okunur. Bir yazı tipi, bir
kez yazılmış bu anlaşmadır: yazı tipi, kâğıttaki boy, kalınlık, arka plan. Bir tipi değiştirmek onun bütün notlarını
değiştirir. Birkaç notun başka görünmesi için o notları tek tek değiştirmezsiniz: tipi çoğaltır, kopyaya ne olduğunu
söyleyen bir ad verir, değiştirir ve atarsınız. Duvar tiplerindeki (ders 01) düzenin harflere uygulanmışıdır.

## Bir kutu, bir ok, bir hizalama

Bir notun bir noktası vardır (tıkladığınız yer); yazısı bu noktanın çevresine hizalamasıyla yerleşir: sol, orta ya da
sağ; üst, orta ya da alt. Genişliği olmayan bir not her satırı yazdığınız gibi yazar; genişliği olan bir not sözcüklerini
sığdırmak için satır kırar, uzun notların gereksindiği budur. Bir ok, nottan konusu olan şeye giden bir çizgidir; böylece
not yer olan bir yerde durup anlattığı kapıyı gösterebilir.

## Etiket gösterir; eleman tutar

"D-01" okunan bir kapı etiketi numaranın sahibi değildir. Numara kapının **İşaret**'idir, kapının bir değeri; bir liste
onu sıralar, bir IFC dosyası onu yazar. Etiket bu değeri bir görünümde gösteren küçük bir açıklamadır: bir mahal ve mahal
etiketi ayrı ama bağlıdır, kapı etiketi de kapının İşaret'ini gösterir. Bu yüzden:

- bir etiketi silmek kapıyı ve işaretini bırakır;
- bir etikete yazmak değeri elemana yazar: etiket elemanın değerine açılan bir kapıdır;
- aynı kapının başka bir görünümdeki ikinci etiketi aynı değeri gösterir ve onunla değişir.

## Kapı numaraları neden yalnız uyarır

Kapı işareti insanların seçtiği bir addır: bazı bürolar kapıları mahale göre (101-1, 101-2), bazıları kata göre
numaralar. Aynı işaretli iki kapı çoğu zaman bir yanlıştır, ama her zaman değil; bu yüzden araç uyarır ve sürdürmenize
izin verir. Mahal numarası bir binada bir mahallin bulunduğu yoldur; bu yüzden tek olmalıdır. Bu araç
kullanılmış bir mahal numarasını reddeder; bir mahal listesinde aynı numaralı iki
satır olmasın diye.
