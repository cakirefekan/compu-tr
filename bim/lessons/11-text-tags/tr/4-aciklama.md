---
lesson: 11-text-tags
kind: explanation
lang: tr
title: "Bir not neden bir görünüme aittir, bir etiket neden yalnız bir değer gösterir"
objectives: [3.1.a, 3.1.c, 3.2.a, 3.2.c, 3.2.d]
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
değiştirmez (sources.md A205: "The printed size of the text is defined in the Type Properties").

BimApp de notları için aynısını söyler: "The text is an annotation element and is visible only in the view in which
you place it." (A281).

Notlar IFC dosyasında yoktur: çizimi anlatırlar, IFC ise yapıyı anlatır. Aracın IFC dışa aktarması model yazısını da
şimdilik dışarıda bırakır (bim/docs/ifc-map.md §8). BimApp bazı çizim ögelerini istenirse IFC'ye yazabilir: dışa aktarma
seçeneği *Export 2D plan view elements* "to include 2D elements supported by IFC export (notes and filled regions)."
içindir (A282). Bu, dışa aktarırken verilen bir karardır; notların yapının parçası olmadığını yine gösterir.

## Notların neden tipleri vardır

Her genel not birbirine, her mahal adı birbirine benzediğinde bir çizim takımı daha kolay okunur. Bir yazı tipi, bir
kez yazılmış bu anlaşmadır: yazı tipi, kâğıttaki boy, kalınlık, arka plan. Bir tipi değiştirmek onun bütün notlarını
değiştirir. Birkaç notun başka görünmesi için o notları tek tek değiştirmezsiniz: tipi çoğaltır, kopyaya ne olduğunu
söyleyen bir ad verir, değiştirir ve atarsınız. Duvar tiplerindeki (ders 01) düzenin harflere uygulanmışıdır.
Vendor videosu da aynı şeyi söyler: Text aracıyla konan yazının boyunu değiştirmek için "create a duplicate family,
and make the necessary change" (A205).

## Bir kutu, bir ok, bir hizalama

Bir notun bir noktası vardır (tıkladığınız yer); yazısı bu noktanın çevresine hizalamasıyla yerleşir: sol, orta ya da
sağ; üst, orta ya da alt. Genişliği olmayan bir not her satırı yazdığınız gibi yazar; genişliği olan bir not sözcüklerini
sığdırmak için satır kırar, uzun notların gereksindiği budur. Bir ok, nottan konusu olan şeye giden bir çizgidir; böylece
not yer olan bir yerde durup anlattığı kapıyı gösterebilir.

## Etiket gösterir; eleman tutar

"D-01" okunan bir kapı etiketi numaranın sahibi değildir. Numara kapının **İşaret**'idir, kapının bir değeri; bir liste
onu sıralar, bir IFC dosyası onu yazar. Etiket bu değeri bir görünümde gösteren küçük bir açıklamadır (A211: "Rooms and
room tags are separate but related BimApp components"; A214: kapı etiketi "the value of the door’s Mark property"
gösterir). Bu yüzden:

- bir etiketi silmek kapıyı ve işaretini bırakır;
- bir etikete yazmak değeri elemana yazar (A213: "the tag becomes a control when selected");
- aynı kapının başka bir görünümdeki ikinci etiketi aynı değeri gösterir ve onunla değişir.

## Kapı numaraları neden yalnız uyarır

Kapı işareti insanların seçtiği bir addır: bazı bürolar kapıları mahale göre (101-1, 101-2), bazıları kata göre
numaralar. Aynı işaretli iki kapı çoğu zaman bir yanlıştır, ama her zaman değil; bu yüzden hem bu araç hem BimApp uyarır
ve sürdürmenize izin verir (A215: "BimApp warns you, but allows you to continue using it."). Mahal numarası bir binada bir
mahallin bulunduğu yoldur; BimApp sayfası onun "must be unique" olduğunu söyler, yine de yalnız uyarır (A70). Bu araç
kullanılmış bir mahal numarasını reddeder: bu, P1'den kalan bizim kuralımızdır; bir mahal listesinde aynı numaralı iki
satır olmasın diye.
