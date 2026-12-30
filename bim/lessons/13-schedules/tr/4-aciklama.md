---
lesson: 13-schedules
kind: explanation
lang: tr
title: "Bir liste neden tuttuğunuz bir tablo değil, modelin bir görünüşüdür"
objectives: [K16.a, K16.b, K16.c]
terms: [schedule, field, filter, sort-group, itemize, grand-total, cell]
minutes: 10
tool: bim.compu.tr
---

# Bir liste neden tuttuğunuz bir tablo değil, modelin bir görünüşüdür

## Aynı kapılar, bir kez sayılmış

Kâğıttaki bir kapı listesi birinin elle güncel tuttuğu bir tablodur: planın her değişikliği tablonun bir
değişikliğidir ve ikisi birbirinden uzaklaşır. Bir modelde kapılar zaten oradadır; her birinin tipi, genişliği, katı
ve işareti vardır. Bir liste onları yalnız okur ve satırlara dizer: bir liste "a tabular display of information,
extracted from the properties of the elements". Eskiyemeyeceği bundandır: "All schedules update
automatically when you modify the model."

## Alanlar, süzgeçler, sıralama: üç soru

Bir listeyi kurmak üç soruyu cevaplamaktır.

- **Her eleman hakkında ne bilmek istiyorum?** Alanlar: işaret, tip, genişlik, kat. Sıraları sütunların sırasıdır
 .
- **Hangi elemanlar?** Süzgeçler: yalnız Kat 0, yalnız 90 cm'den geniş kapılar. Bütün süzgeçler sağlanmalıdır, en çok
  sekiz tanedir ve metin büyük harfler dahil tam karşılaştırılır. Bu yüzden "kat 0" süzgeci "Kat 0"ı kaçırır.
- **Hangi sırayla, nasıl gruplu?** Sıralama satırları dizer; bir başlık, bir altlık ve boş bir satır bir grubun nerede
  bitip ötekinin nerede başladığını gösterir.

## Her elemana bir satır, ya da her türe bir satır

Bir sipariş listesi (doğramacı her tipten kaç kapı yapmalı?) ile bir yerleştirme listesi (hangi kapı hangi boşluğa?)
başka satırlar ister. *Itemize every instance* bu seçimdir. Açıkken her kapı bir satırdır. Kapalıyken sıralama
değerleri aynı olan satırlar bir satırda birleşir ve bir **Adet** kaç elemanı temsil ettiğini söyler. Sıralanacak
bir şey yoksa her şey tek satıra iner: bir sıralama alanı söylemedikçe liste "aynı"nın ne demek olduğunu bilemez.

Birleşmiş bir satır yalnız bütün elemanlarının paylaştığı bir değeri gösterebilir. Genişlik bir tip değeridir, bu
yüzden tek tipli bir satırın tek genişliği vardır; işaret bir örnek değeridir ve üç kapılı bir satırın üç işareti olur;
sipariş listesinin işareti dışarıda bırakması bundandır.

## Tablo üzerinden modele yazmak

Bir liste aynı zamanda düzenleme yeridir. Bir hücreye bir işaret yazmak onu o pencereye yazar, sanki pencerenin
özelliklerine yazmışsınız gibi; sonraki liste, etiket ya da IFC dışa aktarması onu gösterir. Bir kapı tipinin satırına
bir genişlik yazmak tipe yazar; böylece o tipteki bütün kapılar, süzgecin gizledikleri de, değişir: bir tipe yapılan
değişiklik onun bütün örneklerine ulaşır. Bu güçlüdür ve yanlışlıkla kolayca yapılır; araç önce sorar ve kaç
elemanın değişeceğini söyler.

## Neden metne aktarılır

Bir liste en çok çizimin dışında işe yarar: bir maliyet hesabında, bir tedarikçiye siparişte, bir ihtiyaç programıyla
karşılaştırmada. Sınırlandırılmış metin her hesap tablosunun okuduğu en yalın biçimdir ve araç onu yazar. Bu dersin
denetleyicisinin okuduğu da odur.
