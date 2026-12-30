# Pilot: eğitmen rehberi

Bu rehber yalnızca eğitmen içindir. Pilot formu aracın menüsünde yoktur: adresi yalnızca buradadır. Bu bir hukuki
görüş değildir: pilot, aydınlatma metnindeki avukat soruları yanıtlanmadan başlamaz (`aydinlatma-ve-riza.md`,
"Avukatın karar vereceği yerler"; maddeler `legal-requirements.json`).

Kurallar, kısaca:

- **Yalnızca bizim araç:** pilotta yalnızca bim.compu.tr ve dersleri kullanılır. Başka bir programın dosyası istenmez
  ve alınmaz (form da almaz).
- **Yalnızca 18 yaş ve üstü:** ilk oturumda sorun; form da ilk soru olarak sorar.
- **Öğrenci dosyaları depoya hiç girmez:** ne ham, ne temizlenmiş, ne fikstür olarak. Yalnızca sizin şifreli
  cihazınızda durur. İçe aktarma betiği depo içindeki ve herhangi bir git çalışma ağacındaki klasörleri reddeder.
- **Veri öğrencinin bilgisayarında kalır,** öğrenci zip dosyasını size elden verene kadar.
- **Uygulama sınavı gizli kalır:** pilotta kullanılmaz ve bağlantısı verilmez.

## 1. Oturumlar

| Oturum | Ne yapılır | Süre |
|---|---|---|
| Oturum | Ne yapılır | Derslerin süresi | Oturum |
|---|---|---|---|
| 1 | Tanışma; 18 yaş sorusu; aydınlatma metninin basılı kopyası; kodların dağıtılması; form ve aracın açılması; ders 01 | 110 dk | 3 saat |
| 2 | Ders 02 | 95 dk | 2,5 saat |
| 3 | Ders 03 ve 05 | 95 + 75 = 170 dk | 4 saat (arayla) |
| 4 | Ders 06 ve 07 | 80 + 70 = 150 dk | 3,5 saat |
| 5 | İsteğe bağlı ders 16; zip'lerin elden toplanması | 75 dk | 2 saat |
| (isteğe bağlı) | Ders 18, Proje 1: yalnızca ders 01–17'yi bitirmiş öğrenci, birkaç güne bölerek | 575 dk | 8 saatten çok |

"Derslerin süresi" derslerin kendi sayfalarında yazan öğretici + okuma süresidir (`ogrenci-yonergesi.md`). Sorular
için süre verilmemiştir: oturum süresine sorular, sorular ve ara için pay eklendi. Oturumlarda öğrenciye yardım
edebilirsiniz; yardım ettiğiniz yeri kodla kâğıda not edin, çünkü o yer de "takılınan yer"dir (aydınlatma metni bu
notu söyler).

**Ders 18 uyarısı:** Proje 1 ders 01–17'nin hepsini ister (ders 18'in öğreticisi: "Gerekenler: … ders 01–17'de
yaptıklarınız"); listeler, paftalar, etiketler ve revizyonlar ders 11, 13 ve 14'tedir. Bu pilot yalnızca altısını
kapsar. Ders 18'i yalnızca 01–17'yi bitirmiş öğrenciye önerin; yoksa süreleri ve takılınan yerleri eksik dersleri
ölçer. Form ve öğrenci yönergesi de bunu söyler.

## 2. Hazırlık

- **Avukat:** [VERİ SORUMLUSU], [İLETİŞİM], [HUKUKİ SEBEP], [SÜRE] ve [RAPORU OKUYANLAR] kararlaştırılmış olsun;
  VERBİS istisnası doğrulanmış olsun (sorular: `aydinlatma-ve-riza.md`, "Avukatın karar vereceği yerler").
  - Alıntılar için rıza gerekmiyorsa rıza bölümünü formdan kaldırın.
  - Avukat pilotun kendisini açık rızaya dayandırırsa yerel kopyayı `--core-consent` ile yapın: form ikinci bir
    kutu gösterir ve o işaretlenmeden zip kaydedilmez (`aydinlatma-ve-riza.md`, "Seçenek").
- **Yerel kopya:** araç ve form yerel bir kopyadan sunulur, barındırılan bir siteden değil (G-SERVE-LOCAL).
  Depo dışında bir klasöre kopyalayın ve yer tutucuları orada doldurun:
  `node scripts/pilot-form-copy.mjs --out <depo dışında bir klasör> --set "[VERİ SORUMLUSU]=…" --set "[İLETİŞİM]=…" --set "[SÜRE]=…" --set "[HUKUKİ SEBEP]=…" --set "[RAPORU OKUYANLAR]=…"`.
- **Sunmak:** sayfalar bir yerel sunucu ister. Klasördeki `index.html`'i çift tıklayarak (`file://`) açmak işe yaramaz:
  tarayıcı modül betiklerini engeller, sayfa boş kalır. İki yol var; her öğrenci yalnızca birini kullansın (taslak
  adrese bağlıdır: iki yerde çalışan öğrencinin iki ayrı taslağı olur).
  1. **Odada, sizin bilgisayarınızdan (önerilen):** `php -S 0.0.0.0:PORT -t <klasör>`. Öğrenciler aynı odanın
     ağından `http://<bilgisayarınızın adresi>:PORT/` adresini açar. Her oturumda **aynı adres ve port**: adres
     değişirse taslak eski adreste kalır. Form ve araç yazılanları sunucuya göndermez (formun içerik politikası her
     bağlantıyı yasaklar); sunucu yalnızca hangi dosyaların istendiğini, öğrencinin IP adresiyle, terminale yazar.
     Bu çıktıyı kaydetmeyin, oturum bitince sunucuyu kapatın. Sunucuyu yalnızca odanın ağında açın.
  2. **Öğrencinin kendi bilgisayarında:** öğrenci klasörün bir kopyasını alır ve kendi bilgisayarında yerel bir
     sunucu çalıştırabiliyorsa (örneğin `php -S localhost:PORT -t <klasör>`) `http://localhost:PORT/` adresini açar.
     Çalıştıramıyorsa yalnızca oturumlarda, birinci yolla çalışır.
  Araç bağlantısı: [ARAÇ BAĞLANTISI]; form bağlantısı: [FORM BAĞLANTISI] (aynı adresin sonunda `/pilot/`).
  Bu yollardan hangisinin kullanılacağı aydınlatma metninin "Nasıl toplanır" cümlesini değiştirmez (ikisini de
  söyler); birinci yolun istek kayıtları avukat sorusudur (6).
- **Dersler:** 01, 02, 03, 05, 06, 07; isteğe bağlı 16 ve 18 (yalnızca Proje 1). Ders dosyası denetimi:
  `app/check/?lesson=NN` (ders 18 için `?lesson=18.1`).
- **Kodlar:** Ö1 … Ö5 (katılımcı sayısı kadar). Kod listesini (kod ↔ kişi) ve yardım notlarınızı yalnızca kâğıtta
  tutun; hiçbir dosyaya yazmayın. Aydınlatma metni ikisini de söyler. Liste ve notlar dosyalarla birlikte imha edilir.
- **Basılı kopyalar:** doldurulmuş aydınlatma metni (her öğrenciye bir tane) ve öğrenci yönergesi.
- **Şifreli cihaz:** zip'lerin duracağı tek bir şifreli cihaz ve depo dışında bir klasör (örneğin
  `~/pilot-bim/teslim/`).

## 3. Zip'leri elden toplamak

- Öğrenci formun **Zip dosyasını kaydet** düğmesiyle `pilot-<kod>-<tarih>.zip` dosyasını kaydeder ve size **elden**
  verir: USB bellekle ya da aynı odada. E-posta, bulut sürücü, mesajlaşma uygulaması ya da çevrimiçi form yok.
- Zip'i hemen şifreli cihaza alın; USB bellekteki kopyayı silin. Öğrencinin kendi kopyası kendisinde kalır (okunan
  aydınlatma metninin kanıtı zip'in içindedir: `answers.json` ve `aydinlatma-metni.txt`; siz de silinene kadar
  saklarsınız).
- Aynı kodun ikinci zip'i gelirse ikisini de saklayın; içe aktarma en son verileni okur.

## 4. İçe aktarma ve anonimleştirme

```
node scripts/pilot-import.mjs --out ~/pilot-bim/sonuc --received 2027-01-11 --pilot-end 2027-02-01 --keep-days 30 ~/pilot-bim/teslim
```

- Betik yalnızca sizin bilgisayarınızda çalışır ve ağa hiçbir istek yapmaz. `--out` depo içindeyse ya da bir git
  çalışma ağacındaysa reddeder.
- Her dosyada kişi alanlarını (çizen, kontrol eden, tasarlayan, onaylayan, hazırlayan, işveren, adres, kuruluş,
  revizyonu veren ve alan), IFC başlığının yazar ve kuruluş alanlarını ve proje adını **yeniden** temizler (öğrenci
  formda işareti kaldırmış olsa da). Kişi alanları `***` olur, proje adı `L01`, `L18` gibi bir etikete döner.
- Temizledikten sonra hâlâ kişisel görünen bir şey (bir e-posta adresi, bir dosya yolu) kalırsa dosyayı yazmaz ve
  denetlemez; özette yalnızca **nerede** olduğunu yazar, değerini yazmaz. Dosyayı elle temizleyip yeniden
  çalıştırın ya da hiç kullanmayın.
- PDF sayfalarındaki yazı temizlenemez: antette bir ad görürseniz o PDF'i kullanmayın.
- Yazdıkları: `<kod>/answers.json` (yalnızca formun yazdığı alanlar), `<kod>/import.json` (özetin gereği: süreler,
  denetimler, dosya sorunları; dosya içeriği yok), `<kod>/<ders>/` altındaki temizlenmiş dosyalar, `ozet.md` (klasördeki
  bütün kodlardan), `teslim-kaydi.json` (kod başına teslim tarihi ve en geç silme tarihi; `--pilot-end` ve
  `--keep-days` birlikte verilir, `--keep-days` en çok 90).
- Zip'te formun yazmadığı bir dosya varsa (örneğin bir fotoğraf) okunmaz ve yazılmaz; özet yalnızca kaç tane ve hangi
  türde olduğunu söyler.

## 5. Dosyaları nerede tutmalı

- Yalnızca şifreli cihazınızda, depo dışındaki klasörde. **Hiçbir zaman depoda**, bulut sürücüde, e-postada ya da bir
  mesajlaşma uygulamasında değil.
- Öğrenci dosyası test dosyası (fikstür) yapılmaz. Denetleyicinin bir hatasını göstermek için gereken dosyayı siz
  araçta, kendi ölçülerinizle yeniden yapın.
- Pilot raporu sayılar ve kimliksiz özetler taşır. Alıntı yalnızca rıza kutusunu işaretleyenlerden ve kodsuz:
  `ozet.md` alıntıyı kodla gösterir, rapora koyarken kodu silin. Beş kişilik bir grupta bir alıntı yine de yazanı
  belli edebilir: yazanı ele veren bir ayrıntı (bir olay, bir yer) varsa alıntıyı kullanmayın.

## 6. Silmek

- Pilot raporu yazılınca, en geç pilot bitiminden [SÜRE] sonra (üç ayı geçmez) her şeyi silin: zip'ler, `sonuc`
  klasörü, kâğıtlar ve kod listesi.
- Bir öğrenci isterse ya da süre dolunca: `node scripts/pilot-import.mjs --out ~/pilot-bim/sonuc --delete Ö3`. Bu,
  kodun klasörünü siler, `ozet.md`'yi o kod olmadan yeniden yazar, `teslim-kaydi.json`'da kodu silindi diye işaretler
  ve `silme-kaydi.csv`'ye bir satır ekler (tarih, kod, ne silindi; ad yok). Silindi diye işaretli bir kod, zip'i
  klasörde kalsa da bir daha okunmaz. Zip'i, kâğıttaki satırını ve notlarını ayrıca silin. Silme kaydını en az üç yıl
  saklayın.
- Bir başvuruyu (görmek, düzeltmek, silmek) en geç otuz gün içinde sonuçlandırın; kural olarak ücretsizdir (Kanun
  m.13/2'deki ücret istisnası avukat sorusudur, 7).
- Bir öğrenci alıntı rızasını geri alırsa: o andan sonra yazılan raporda onun alıntısı olmaz; `answers.json`'da
  `consent.quotes`'u `false` yapın ve içe aktarmayı yeniden çalıştırın.

## 7. Sonuçları okumak

`ozet.md` sizin çalışma dosyanızdır; depoya girmez.

- **Süre ve tahmin:** her dersin tablosunda öğretici ve okuma dakikaları tahminin yanında. `*` dakikayı öğrencinin
  kendisinin yazdığını gösterir (saat değil). Tahminden %30'dan çok sapan bir ders, dersin süresinin ya da bir adımının
  düzeltilmesi gerektiğini gösterebilir.
- **Takılınan yerler:** bölüm ve adım numarasıyla. Aynı adımda iki kişi takıldıysa o adım yeniden yazılmalıdır.
- **Denetleyici:** öğrencinin seçtiği sonuç ile denetleyicinin dosyada yeniden bulduğu sonuç yan yana. "**farklı**"
  satırlarında dosyaya kendiniz bakın: öğrenci işi doğru yaptı ama denetim hata dediyse **yanlış pozitif** (yanlış
  alarm), iş eksik ama denetim geçti dediyse **yanlış negatif** (kaçırma). Öğrencinin "denetim yanlış dedi" notu da
  burada. Ders 16'nın dosya denetimi yoktur.
- **Sorular:** soru puanı düşük olan bir derste hangi sorunun belirsiz olduğunu öğrencinin yorumundan bulun.
- **Arayüz:** genel yorumlar ve "takıldım" satırları; aracın bir düğmesi ya da sözcüğü bulunamadıysa not edin.

## 8. Pilot raporu şablonu

```
# BIM yolu pilotu: rapor ([TARİH])

Katılımcı: [n] (hepsi 18+). Dersler: 01, 02, 03, 05, 06, 07; isteğe bağlı 16: [n] kişi, 18 (Proje 1; 01–17'yi bitirenler): [n] kişi.
Oturum: [n]. Bu rapor yalnızca sayılar ve kimliksiz özetler taşır.

## Süre ve tahmin (dakika)
| Ders | Tahmin (öğretici + okuma) | Ortalama | En kısa - en uzun | Fark | Not |
|---|---|---|---|---|---|
| 01 | 60 + 50 = 110 | | | | |
| 02 | 50 + 45 = 95 | | | | |
| 03 | 50 + 45 = 95 | | | | |
| 05 | 45 + 30 = 75 | | | | |
| 06 | 50 + 30 = 80 | | | | |
| 07 | 40 + 30 = 70 | | | | |
| 16 | 45 + 30 = 75 | | | | |
| 18 | 480 + 95 = 575 | | | | |

## Takılınan yerler
| Ders | Bölüm, adım | Kaç kişi | Ne oldu | Ne değişecek |
|---|---|---|---|---|

## Denetleyici: yanlış pozitifler ve yanlış negatifler
| Ders | Denetim satırı | Denetleyici | Doğrusu | Yanlış pozitif / negatif | Düzeltme |
|---|---|---|---|---|---|

## Soruların niteliği
| Ders | Soru | Yanlış sayısı | Sorun (belirsiz, çok kolay, yanıtı ele veriyor, yanlış kaynak) | Ne değişecek |
|---|---|---|---|---|

## Arayüz sorunları
| Yer | Ne oldu | Kaç kişi | Ne değişecek |
|---|---|---|---|

## Zorluk (1-5, ortalama)
| Ders | Ortalama | Not |
|---|---|---|

## Kararlar
- Derslerde değişecekler:
- Araçta değişecekler:
- Denetleyicide değişecekler:

## Veriler
- Zip: [n]. Bekletilen dosya (kişisel görünen alan kaldı): [n].
- Alıntılar yalnızca rıza verenlerden, kodsuz.
- Silme: [tarih]'te zip'ler, sonuç klasörü, kâğıtlar ve kod listesi silindi (silme-kaydi.csv).
```
