---
lesson: 09-views
kind: explanation
lang: tr
title: "Bir modelin neden çok görünümü vardır"
objectives: [K10.a, K10.b, K10.c, K10.d, K10.e, K10.f, K10.g, K10.h]
terms: [floor-plan, ceiling-plan, section, elevation, callout, drafting-view, view-3d, camera, section-box, crop-region, duplicate-view]
minutes: 10
tool: bim.compu.tr
---

# Bir modelin neden çok görünümü vardır

## Çizimler modele sorulan sorulardır

Çizim masasında plan, kesit ve görünüş ayrı çizimlerdir ve onları birbirine uygun tutmak sizin işinizdir. Bir modelde
bunlar sorulara cevaptır: "bu katın 1,2 m üstünde ne kesiliyor?", "bu çizginin karşısında, şu derinliğe kadar ne
görünüyor?", "bu duvar dışarıdan nasıl görünüyor?". Cevap her seferinde tek modelden hesaplanır. Bir duvarı taşıyın,
onu gören her görünüm değişir. Çizmek yerine modellemenin ana nedeni budur.

## Neyin görünüme, neyin modele ait olduğu

Görünüm nasıl bakılacağını tutar: nereden (bir kat, bir çizgi, bir kamera), ne kadar uzağa (bir aralık, bir derinlik,
bir kırpma), hangi ölçekte, hangi biçemde. Duvarları tutmaz. Bu yüzden bir görünüm binadan hiçbir şey kaybetmeden
silinebilir ve bir katın iki planı aynı duvarları farklı gösterebilir. Notlar istisnadır: bir etiket ya da ölçü
çizildiği görünüme aittir, çünkü binanın değil o çizimin parçasıdır.

## Planlar aşağı, tavan planları yukarı bakar

Kat planı bir yükseklikte kesilir ve aşağı bakar: döşemeyi ve üstünde duranı görürsünüz. Tavan planı aşağı yukarı aynı
yükseklikte kesilir ve yukarı bakar: tavanları ve onlardan sarkanı görürsünüz. Onu ayna görüntüsü
yerine planın yerleşiminde çizmek, planla karşılaştırarak okumayı kolay tutar.

## Kesitler keser, görünüşler kesmez

Kesit binanın içinden bir düzlem geçirir; düzlemin kestiğini kalın, ötesindekini ince, seçtiğiniz derinliğe kadar
gösterir. Görünüş dışarıda durur ve bakar: hiçbir şey kesilmez. İkisi de düşey çizimlerdir; kat seviyeleri ve akslar
üzerlerinde çizilir, yükseklikler burada denetlenir.

## Ayrıntı çerçeveleri, çizim görünümleri ve düşüncenin ölçeği

Ayrıntı çerçevesi aynı modele, katmanların ve birleşimlerin önem kazandığı bir ölçekte daha yakından bakmaktır; üst
görünümünün içinde yaşar, o gidince gider. Bazı ayrıntılar modellemeye değmez: standart bir damlalık, tipik bir
derz. Çizim görünümü onları yalnız çizgi olarak tutar ve bir başvuru çerçevesi uygulandığı yerden onu gösterir.

## Kırpma ve kopyalar: bir çizim, birkaç pafta

Büyük bir plan bir paftaya sığmaz. Kırpma bir görünümün çizdiğini sınırlar; bağlı görünümler bir planı aynı ayarları
ve notları koruyan parçalara böler, ölçeği bir kez değiştirmek her parçayı değiştirir. Varlık nedenleri budur:
büyük bir kat planı daha küçük parçalara kırpılır ve her parça kendi paftasına yerleştirilir. Bir bağlı yeniden
bölünemez: bütün
parçalar tek bir ana görünüme bağlıdır, ortak ayarların durduğu tek bir yer olur. Yalın kopya aynı
ayarlardan yeni bir çizim başlatır; açıklamalı kopya aynı notlarla başlatır. Ondan sonra kendi yollarına giderler.
