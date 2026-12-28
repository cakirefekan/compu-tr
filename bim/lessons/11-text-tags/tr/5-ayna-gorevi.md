---
lesson: 11-text-tags
kind: mirror-task
lang: tr
title: "Ayna görevi: BimApp notlar, etiketler ve numaralar; sonra bir PDF ve iki liste dosyası"
objectives: [3.1.a, 3.1.b, 3.1.c, 3.1.d, 3.1.e, 3.2.a, 3.2.b, 3.2.c, 3.2.d]
minutes: 50
tool: BimApp
export: [pdf, txt]
check: [self, auto]
checker: bim/public/app/check/checks-p2a-b.js (MIRROR_11; expect.json)
---

# Ayna görevi: BimApp notlar, etiketler ve numaralar; sonra bir PDF ve iki liste dosyası

Öğreticinin (1-ogretici.md) ofisini gerçek BimApp kurun, notlarını yazın, kapılarını ve mahallerini etiketleyin,
kapı ve mahal numaralarını etiketlere yazın. Sonra planı PDF olarak (aşağıdaki listeyle siz denetlersiniz) ve iki
listeyi sınırlandırılmış metin olarak (aracın denetleyicisi okur) dışa aktarın.

Her adım ne yapılacağını ve BimApp nasıl davrandığını Vendor yardım sayfasıyla söyler (BimApp 2026 yardımı, 28
Aralık 2026'da açıldı; sources.md). Bu ders Vendor bağımsızdır; BimApp, Vendor ticari markasıdır. BimApp
yoksa bu görevi atlayın; sorular yazılımsız cevaplanır.

## Hedef

| | |
|---|---|
| Duvarlar | eksenlerinde 10 × 6 m'lik bir kutu ve onu bölen, sol duvardan 6 m uzakta bir iç duvar |
| Kapılar | üç: sol mahallin alt duvarında (`D-01`), iç duvarda (`D-02`), sağ mahallin alt duvarında (`D-03`) |
| Mahaller | sol: numara `101`, ad `Office`; sağ: numara `102`, ad `Store` (ya da `Ofis`, `Depo`) |
| Notlar | satır kıran bir genel not; dış kapılara oklu iki not (tek parça, iki parça); bir yazı tipi `L11-NOTE 3.5` |
| Model yazısı | ofisin alt duvarında `OFFICE` |
| Etiketler | her kapıda bir kapı etiketi, her mahalde bir mahal etiketi |
| Dışa aktarılanlar | kat planı `L11-<adınız>.pdf`; `L11-doors-<adınız>.txt` (Mark); `L11-rooms-<adınız>.txt` (Number, Name) |

## Adımlar

1. **Model.** Metrik bir şablon. Kutuyu ve iç duvarı, sonra üç kapıyı (herhangi bir tek kanatlı kapı tipi) yukarıdaki
   `D-01`, `D-02`, `D-03` sırasıyla çizin. Her kapıyı seçin: *Mark*'ı 1, 2, 3'tür; çünkü BimApp "enumerates instances
   within a category by increasing the value by 1".
   Door Instance Properties: https://example.invalid/removed-link

2. **Mahaller, henüz etiketsiz.** Her bölüme *Tag on Placement* seçeneği kapalıyken bir mahal koyun; adlarını `Office`
   ve `Store` yapın. Onları 8. adımda etiketlersiniz.
   Room Tags: https://example.invalid/removed-link

3. **Satır kıran genel bir not (3.1.a).** Kat planında: Annotate sekmesi › *Text*, ok *No Leader*. Planın üstünde
   tıklayıp bir kutu sürükleyin ve `All dimensions in cm. Check on site before ordering doors.` yazın. "The text box
   specifies the width of the text note". Notu seçin ve kutusundaki bir tutamağı sürükleyerek daraltın: satırlar
   yeniden kırılır. Döndürme tutamağıyla çeyrek tur döndürün, sonra geri alın.
   Add a Text Note: https://example.invalid/removed-link
   Edit a Text Note: https://example.invalid/removed-link

4. **Oklu iki not (3.1.d).** Yine *Text*, *One Segment* ok: `D-01` kapısına tıklayın, oku çizin, satır kırmayan bir
   not için bir kez tıklayın, `Main entrance` yazın. Sonra *Two Segments*: `D-03` kapısına, dirseğe, notun yerine
   tıklayın, `Store entrance` yazın. İlk notu seçin ve *Leader* panelinde başka bir bağlantı noktası deneyin (sol orta,
   sağ alt).
   Add a Text Note: https://example.invalid/removed-link

5. **Kendi yazı tipiniz (3.1.c), atanmış (3.1.b).** `Main entrance`'ı seçin. *Edit Type*, *Duplicate*, ad
   `L11-NOTE 3.5`, *OK* (kopya artık o notun tipidir). *Text Size*'ı 3,5 mm, *Text Font*'u başka bir yazı tipi yapın.
   *OK*. Sonra `Store entrance`'ı seçip *Type Selector*'da `L11-NOTE 3.5`'i seçin: yeni boyu ve yazı tipini alır.
   Text Note Type Properties: https://example.invalid/removed-link
   Create a New Family Type in a Project: https://example.invalid/removed-link
   Properties Palette: https://example.invalid/removed-link

6. **Hizalama (3.1.e).** `Main entrance`'ı seçin. Properties paletinde *Horizontal Align*'ı *Center*, *Vertical
   Align*'ı *Bottom* yapın (ya da *Paragraph* panelinin düğmelerini kullanın). Yazının kendi noktası çevresinde
   kaydığını izleyin.
   Text Note Instance Properties: https://example.invalid/removed-link

7. **Model yazısı (3.1.a).** Yazının duracağı çalışma düzlemini belirleyin (sayfanın ilk adımı), sonra Architecture
   sekmesi › Model paneli › *Model Text*; *Edit Text* penceresine `OFFICE` yazın, *OK*, ve ofisin alt duvarına
   yerleştirmek için tıklayın. Bir 3B görünümde bakın.
   Add Model Text: https://example.invalid/removed-link
   Model Text: https://example.invalid/removed-link

8. **Etiketler (3.2.a, 3.2.b, 3.2.c).** Annotate sekmesi › Tag paneli › *Tag by Category*; *Horizontal*, *Leader*
   açık, *Attached End*; `D-01` kapısının üstüne gelip tıklayın (kapı etiketi yüklü değilse BimApp yüklemenizi ister:
   "load the necessary tags for elements that need a tag"). Sonra *Tag All*: *All objects in current view*, kapı
   etiketi kategorisi, *OK*: öteki iki kapı etiket alır. Son olarak Architecture sekmesi › Room & Area › *Tag Room*:
   "Click in a room to place the room tag", her mahale bir kez.
   Tag by Category: https://example.invalid/removed-link
   Tag All Not Tagged: https://example.invalid/removed-link
   Tag a Room: https://example.invalid/removed-link

9. **Etiketlerdeki numaralar (3.2.d).** İlk kapının etiketini seçin; "the tag becomes a control when selected. Click
   the selected tag" ve `D-01` yazın. Sonra `D-02`, `D-03`. Ofisin mahal etiketini seçip numarasına `101`, deponunkine
   `102` yazın. Bir kapıyı ve bir mahali seçin: *Mark* ve *Number* değişmiştir. Bir etikete tıklamak yazmanıza izin
   vermiyorsa label'ı düzenlenebilir değildir: değeri Properties paletinde değiştirin ve bunu öz denetiminize not edin
   (sources.md D).
   About Tag Labels: https://example.invalid/removed-link
   About Door Tags: https://example.invalid/removed-link

10. **Planı PDF olarak dışa aktarın.** Kat planı etkinken: File sekmesi › Export › *PDF Export*, *Current Window*, ad
    `L11-<adınız>.pdf`.
    Export a PDF File: https://example.invalid/removed-link

11. **İki liste, metin olarak.** View sekmesi › Create › Schedules › *Schedule/Quantities*; "Select a component from
    the category list": kapılar, *Schedule building components*, *OK*; *Fields* sekmesinde *Mark*'ı ekleyin. Adı
    `L11 Doors`. Mahaller için *Number* ve *Name* alanlı ikinci bir liste yapın, adı `L11 Rooms`. Her listeyi açıp File
    sekmesi › Export › Reports › *Schedule*; *Export column headers*: *One row*; *Field delimiter*: tab; *Text
    qualifier*: çift tırnak. Listeleri asıl ders 13 öğretir.
    Create a Schedule or Quantity: https://example.invalid/removed-link
    Select Fields for a Schedule: https://example.invalid/removed-link
    Export a Schedule: https://example.invalid/removed-link

12. **Listeleri denetleyin.** Aracın denetim sayfasını açın (bim.compu.tr'de `app/check/?lesson=11`) ve metin
    dosyalarını sırayla bırakın; ya da depoda `node bim/lessons/11-text-tags/check.mjs L11-doors-adiniz.txt tr` (ve
    mahal dosyası). Dosyalar bilgisayarınızdan çıkmaz. Uyarılar (!) görevi geçmenize engel değildir.

13. **PDF'i kendiniz denetleyin**, aşağıdaki listeyle.

## PDF için öz denetim listesi

Her satırı PDF'e bakarak işaretleyin (BimApp PDF'ini denetleyici okumaz: yazıyı yazı olarak tutup tutmadığı bir
sayfada doğrulanmadı, behaviour-map.md §24).

| # | Hedef | PDF'te |
|---|---|---|
| 1 | 3.1.a | genel not plandan dar bir kutuda ve iki ya da daha çok satıra kırılmış |
| 2 | 3.1.a | `OFFICE` (model yazısı) ofisin alt duvarında görünüyor |
| 3 | 3.1.b | `Store entrance`'ın harfleri `Main entrance`'ınkilerle aynı (tek tip) |
| 4 | 3.1.c | bu iki not genel nottan büyük, başka bir yazı tipinde |
| 5 | 3.1.d | `Main entrance`'tan `D-01`'e düz bir ok; `Store entrance`'tan `D-03`'e dirsekli bir ok |
| 6 | 3.1.e | `Main entrance` noktasının üstünde ortalı (oku seçtiğiniz yerden başlıyor) |
| 7 | 3.2.a, 3.2.b | üç kapının her birinde bir etiket var, hiçbirinde iki yok |
| 8 | 3.2.c | her mahalde bir mahal etiketi var |
| 9 | 3.2.d | kapı etiketleri `D-01`, `D-02`, `D-03`; mahal etiketleri `101` ve `102` okunuyor |

## Denetleyicinin baktıkları (iki metin dosyası)

| Denetim | Geçmek için | Geçmiyorsa büyük olasılıkla |
|---|---|---|
| Dosya | dosya başlıklarından kapı ya da mahal listesi olarak ayırt edilir | başka bir liste dışa aktarılmış |
| Okuma | sekme, noktalı virgül, virgül ya da boşlukla ayrılmış bir başlık satırı ve satırlar | başka bir biçimde dışa aktarılmış |
| Sütunlar | kapı listesi: *Mark*; mahal listesi: *Number* ve *Name* | alan eklenmemiş |
| Başlıklar (uyarı) | başlıklar sözcüklerinden bulunur | başlıklar dışa aktarılmamış (*One row*) |
| Satırlar | kapılar: tam olarak `D-01`, `D-02`, `D-03`; mahaller: `101` ve `102` | bir numara etiketine yazılmamış; bir kapı iki kez çizilmiş |
| Değerler | `101` mahalli `Office` (ya da `Ofis`), `102` `Store` (ya da `Depo`) | adlar yer değiştirmiş |
| Atlanan satırlar (uyarı) | yok | dosyada bir başlık ya da grup başlığı satırı |
