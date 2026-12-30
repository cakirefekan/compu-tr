---
lesson: 15-capstone
kind: tutorial
lang: tr
title: "Düzey 1 son görevi: katlardan pafta takımına küçük bir ev, IFC4, bir liste ve bir PDF olarak denetlenir"
objectives: [K09.a, K05.a, K05.b, K12.c, K01.a, K01.b, K03.a, K03.d, K12.a, K02.a, K02.b, K07.a, K03.b, K04, K03.c, K01.c, K10.b, K10.g, K11.a, K13.a, K14.a, K14.c, K14.d, K15.a, K16.a, K16.b, K18.a, K18.b]
terms: [grid, wall, floor, roof, door, window, room, section, schedule, sheet, dimension, ifc]
minutes: 180
tool: bim.compu.tr
export: [ifc, txt, pdf]
check: [auto, auto, auto]
checker: bim/public/app/check/checks-p2b.js (TASK_15)
---

# Düzey 1 son görevi: katlardan pafta takımına küçük bir ev, IFC4, bir liste ve bir PDF olarak denetlenir

Bir ev, baştan sona bir kez: katlar ve akslar (*grid line*), duvarlar (*wall*), bir döşeme (*floor*), kapılar (*door*) ve bir pencere (*window*), bir mahal (*room*), bir asma tavan,
mobilya, duvarları bağlanmış bir beşik çatı (*roof*) (modelleme); bir kesit (*section*), bir kırpma ve bir ölçek (gösterim); bir not,
etiketler ve numaralar, bir ölçü (*dimension*), bir kapı listesi (*schedule*), anteti doldurulmuş iki pafta (*sheet*) (belgeleme). Sonunda üç dosya dışa
aktarırsınız ve ders dosyası denetimi üçünü de okur.

Her adım daha önceki bir derste yaptığınız bir adımdır; her biri o dersi ve adımını söyler. Burada yeni bir şey yok:
bir adım açık değilse söylediği dersi açın ve önce orada yapın. Acele etmeden çalışın; amaç, bir kattan basılmış bir
paftaya bütün zincirin birlikte durduğunu görmektir.

Gerekenler: bim.compu.tr açık bir tarayıcı sekmesi. Süre: aralarla yaklaşık 3 saat (her aradan önce **Dosya menüsü** › **Dosyaya kaydet**).

## Hedef

| | |
|---|---|
| Katlar | 0'da Kat 0 ve 300 cm'de Kat 1 |
| Akslar | 1 ve 2, 800 cm arayla; A ve B, 600 cm arayla |
| Duvar tipi | `L15-EXT`, **Duvar: Tuğla 19 + sıva 2+2**'nin bir kopyası |
| Duvarlar | `L15-EXT` tipinde dört duvar, aks çizgilerinde (eksenleri), Kat 0'dan Kat 1'e |
| Döşeme | Kat 0'da, duvarlardan |
| Kapılar | güney duvarında `L15-D90` tipi (**Tek kanatlı kapı: 90 × 210 cm**'nin kopyası), kuzey duvarında `L15-D80` (**80 × 210 cm**'nin); işaretleri etiketlerine yazılmış `D-01` (L15-D90) ve `D-02` (L15-D80) |
| Pencere | doğu duvarında **Sabit pencere: 120 × 150 cm** |
| Mahal | `Salon`, bir mahal etiketiyle |
| Asma tavan | mahalden, alt yüzü Kat 0'ın 260 cm üstünde |
| Mobilya | Kat 0'da bir masa, Kat 1'de bir kutu |
| Çatı | duvarlardan, eğim 30°, saçak 50 cm; iki kısa (600 cm) kenar eğim vermez: beşik çatı; iki kısa duvarın üstü ona bağlı |
| Görünümler | 1:100'de, eve kırpılmış Kat 0 planı; evin içinden bir kesit; planda `L15 NOT` notu ve 1 aksından 2 aksına hizalı bir ölçü |
| Liste | `L15 Kapılar`: İşaret ve Aile ve tip, her örnek ayrı satırda, İşaret'e göre sıralı |
| Paftalar | `A101` "Zemin kat" (plan ve kapı listesi) ve `A102` "Kesit" (kesit), A3 yatay; İşveren `L15 İşveren`, Proje numarası `L15-001`; ikisinde de Çizen sizin baş harfleriniz |
| Dışa aktarmalar | IFC4 (*Industry Foundation Classes*) modeli, metin olarak kapı listesi, tek PDF olarak iki pafta |

## Modelleme

1. **Proje, katlar (K09.a).** **Dosya menüsü** › **Yeni proje**; sonra **Dosya menüsü** › **Proje bilgileri…**: **Proje adı** `L15 Ev`, **Uzunluk birimi** **cm**, **Tamam**.
   **Katlar ve akslar**: projede 0'da Kat 0 ve 300'de Kat 1 vardır. Ders 01, adım 1–2.
2. **Akslar (K05.a, K05.b).** **Kat 0** planında **Aks**: x = 0 ve x = 800'de iki dikey aks, y = 0 ve y = 600'de iki
   yatay aks. Yatayları **Ad**'larında `A` (y = 0) ve `B` (y = 600) yapın. Ders 01, adım 3.
3. **Duvar tipi (K12.c).** Proje panelinde **Aileler ve tipler** › **Duvar** altında **Tuğla 19 + sıva 2+2**'nin yanındaki **…**'ya basın:
   **Çoğalt**, ad `L15-EXT`, **Tamam**, **Uygula** (katmanları kalsın). Ders 01, adım 4.
4. **Duvarlar (K01.a, K01.b).** **Duvar**, **Çizgi** kipi, **Duvar: L15-EXT**. Aks kesişimlerine A/1 → B/1 → B/2 → A/2
   → A/1 diye tıklayın. Bir duvarı seçin: **Konum çizgisi** duvar ortası, **Alt seviye** Kat 0, **Üst seviye** Kat 1.
   Ders 01, adım 5.
5. **Döşeme (K03.a, K03.d).** **Döşeme**, **Duvarlardan** kipi: duvarlardan birine tıklayın. Ders 01, adım 6.
6. **Kapılar ve pencere (K12.a, K02.a, K02.b).** Proje panelinde **Aileler ve tipler** › **Kapı** altında **Tek kanatlı kapı**'nın **90 × 210
   cm**'sinin yanındaki **…**: **Çoğalt**, `L15-D90`. **80 × 210 cm**'nin yanındaki: **Çoğalt**, `L15-D80`. **Kapı**'yı
   seçin: güney duvarına (A aksı) x = 400 yakınına bir `L15-D90`, kuzey duvarına (B aksı) x = 200 yakınına bir
   `L15-D80`. **Pencere**, **Sabit pencere: 120 × 150 cm**, doğu duvarına (2 aksı); örnek parametrelerinde **Denizlik
   yüksekliği**'ni okuyun. Ders 01, adım 7; ders 13, adım 2 (iki kapı tipi).
7. **Mahal (K07.a).** **Mahal**, **Yerleştirirken etiketle**'yi kaldırın, duvarların içine tıklayın; **Ad** `Salon`.
   Ders 01, adım 8.
8. **Asma tavan (K03.b).** **Kat 0** planında **Asma tavan**, **Mahalden (tıkla)** kipi, **Asma tavan: Asma 2**;
   mahalin içine tıklayın. Seçin: **Seviyeden yükseklik** 260. Ders 02, adım 5.
9. **Mobilya (K04).** **Bileşen**, **Masa: 160 × 80 cm**, mahalin içine tıklayın. Proje panelinde **Aileler ve tipler** › **Kitaplıktan yükle…**
   altında **Bileşen: Kutu**'ya tıklayın; **Kat 1** planına bir **Kutu: 60 × 60 cm** koyun. Ders 02, adım 6.
10. **Çatı (K03.c, K03.d).** **Kat 0** planında **Çatı**, **Duvarlardan** kipi, **Çatı: Ahşap 20**; planın üstünde
    **Eğim** 30 ve **Saçak** 50; bir duvara tıklayın. Çatıyı seçip **Biçim** grubunda iki kısa kenarda (doğu ve batı)
    **Eğim verir**'i kaldırın. **3B**'de: beşik çatı. Ders 03, adım 2–3.
11. **Bağlama (K01.c).** Doğu ve batı duvarlarını seçin; **Bağlantılar** grubunda **Üstü şuna bağlı**'yı çatı yapın.
    Kuzey ve güney duvarları 300 cm'de kalır. Ders 03, adım 4.

## Gösterim

12. **Bir kesit (K10.b).** **Kat 0** planında **Kesit**: (400, −200)'e, sonra (400, 800)'e tıklayın. **Kesit 1**
    kendi sekmesinde açılır: çatı kesilir, beşik duvarları ona kadar yükselir. Ders 09, adım 3.
13. **Kırpma ve ölçek (K10.g, K11.a).** **Kat 0**'ı açın. Hiçbir şey seçili değilken **Ölçek**'in 1:100 olduğuna bakın.
    Görünüm çipinde **Kırpma** ve **Çerçeve**'yi işaretleyin; kutunun kenarına tıklayıp köşelerini, evi biraz payla
    çevreleyene dek içeri sürükleyin. Ders 09, adım 8; ders 10, adım 1.

## Belgeleme

14. **Bir not, etiketler, numaralar (K13.a, K14.a, K14.c, K14.d).** **Kat 0**'da: **Yazı ▸ tıkla**, araç seçeneklerindeki (çizimin altında)
    **Metin** kutusuna `L15 NOT` yazın ve evin içine tıklayın. **Etiket**, her kapıya tıklayın. **Mahal etiketi**,
    mahalin içine tıklayın. Güney kapısının etiketine çift tıklayın: **Etiketteki değerler**, **İşaret** `D-01`,
    **Tamam**; kuzey kapısınınkine: `D-02`. Ders 11, adım 2, 4, 6 ve 7.
15. **Bir ölçü (K15.a).** **Ölçü ▸ hizalı**: 1 aksına, sonra 2 aksına tıklayın ve çizgiyi evin altına koyun. 800
    okunur; yeni bir değer yazmayın. Ders 12, adım 2.
16. **Kapı listesi (K16.a, K16.b).** **Listeler** › **Yeni liste…**, **Kategori** **Kapı**, **Ad** `L15 Kapılar`,
    **Tamam**. **Listeyi düzenle…**: **Alanlar** altında yalnız **İşaret** ve **Aile ve tip** kalsın; **Sırala / grupla**'da
    **Sıralama ekle**, **sırala** **İşaret**; **Her örneği ayrı satırda göster** işaretli kalsın. İki satır: D-01
    L15-D90, D-02 L15-D80. Ders 13, adım 4 ve 6.
17. **Paftalar ve antet (K18.a, K18.b).** **Proje bilgileri**: **İşveren** `L15 İşveren`, **Proje numarası**
    `L15-001`, **Tamam**. **Yeni pafta**: **A3 yatay**, **İçine konacak görünüm** **Yok (sonra Görünüm koy…)**, **Pafta numarası** `A101`, **Pafta adı** `Zemin kat`, **Yap**;
    sonra `A102`, `Kesit`. **A101**'de Proje panelinden **Kat 0**'ı paftaya sürükleyin ve **Liste koy…** ile `L15 Kapılar`'ı
    koyun; planın görünüm penceresini seçip **Paftadaki başlık**'a `L15 PLAN` yazın. **A102**'de **Görünüm koy…**
    **Kesit 1**. Her paftada **Çizen** alanına çift tıklayıp baş harflerinizi yazın. Ders 14, adım 2–5 ve 7.

## Dışa aktarma ve denetim

18. **IFC4.** **Dosya menüsü** › **Dosyaya kaydet**, sonra **Dosya menüsü** › **IFC indir**. Ders 01, adım 12.
19. **Metin olarak liste.** `L15 Kapılar`'ı açıp **TXT olarak ver**'e basın. Ders 13, adım 8.
20. **Tek PDF olarak paftalar.** Bir paftada soldaki **PDF indir**: **Hepsini seç**, **Tek dosya**, **PDF indir**. Ders 14, adım 10.
21. **Denetim.** Ders dosyası denetimini (`app/check/?lesson=15`) açın ve üç dosyayı sırayla üzerine bırakın.
    Denetimi dosyaya göre seçer. Uyarılar (!) geçmenizi durdurmaz; kırmızı bir satır neye yeniden bakacağınızı söyler.
    Dosyalar bilgisayarınızdan çıkmaz. Sonra PDF açıkken aşağıdaki listeyi gözden geçirin.

## Sizin denetlediğiniz PDF

- [ ] Plan 1, 2, A ve B akslarını bu adlarla gösteriyor.
- [ ] Kapı etiketleri `D-01` (güney) ve `D-02` (kuzey) okuyor; mahalin bir mahal etiketi var.
- [ ] Planda `L15 NOT` ve 1 ile 2 aksları arasında 800'lük bir ölçü var.
- [ ] Plan eve kırpılmış ve başlığı 1:100'de `L15 PLAN` okuyor.
- [ ] A102 kesiti, içinde kesilmiş çatıyla gösteriyor.
- [ ] A101 iki satırlı kapı listesini taşıyor: D-01 ve D-02.
- [ ] İki antet de `L15 İşveren` ve `L15-001`'i, Çizen olarak da baş harflerinizi gösteriyor.

## Denetimin okudukları

| Dosya | Denetim | Geçmek için | Geçmiyorsa en olası neden |
|---|---|---|---|
| IFC | katlar | 0 ve 300 cm'de katlar | bir kat eksik ya da başka yükseklikte |
| IFC | döşemeler | en az bir döşeme (çatılar sayılmaz) | döşeme yok |
| IFC | asma tavan | bir asma tavan, alt yüzü katının 260 cm üstünde | asma tavan yok; başka bir yükseklik |
| IFC | mobilya | her katta bir tane olmak üzere en az iki parça | iki parça da bir katta |
| IFC | çatı | bir çatı; 30°'lik beşik (uyarı) | dört kenar da hâlâ eğim veriyor |
| IFC | bağlı duvarlar | 300 cm'lik iki duvar, çatıya yükselen iki duvar (400–560 cm) | kısa duvarlar bağlanmamış; uzunlar da bağlanmış |
| TXT | satırlar, değerler, sıra | `D-01` `L15-D90`, `D-02` `L15-D80`, bu sırayla | işaretler yazılmamış; tipler yer değiştirmiş; İşaret'e göre sıralı değil |
| PDF | sayfalar, boy | 2 sayfa (hata); her biri 420 × 297 mm (uyarı) | her paftaya ayrı dosya; başka bir kâğıt |

## Ne yaptınız

- Tek bir model her çizimi besledi: plan, kesit, liste ve paftalar aynı duvarları ve kapıları okudu.
- Bir yerdeki değişiklik (bir etikete yazılan işaret, kaldırılan bir eğim kenarı) her görünümde, listede ve dosyada
  göründü.
- Dışa aktarmalar araç açılmadan denetlendi: IFC'nin, liste metninin ve PDF'in söylediği, bir meslektaşın, bir maliyet
  uzmanının ya da bir baskıcının sizden alacağıdır.
