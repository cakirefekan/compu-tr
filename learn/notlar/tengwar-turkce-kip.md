# Türkçe Tengwar kipi: Gemini taslağının doğrulaması (2026-12-31)

Bu not yayımlanmaz (`learn/content` dışında). Bir Türkçe Tengwar dersinin kararlarına zemin olsun diye yazıldı.

## Kaynaklar ve sınırı

- **Ek E (Yüzüklerin Efendisi) doğrudan okunmadı.** Kitabın serbest bir kopyası yok; Ek E'ye dayanan iki
  topluluk kaynağı (Amanyë Tenceli, Tolkien Gateway) bu ağdan açılmadı. Aşağıdaki "doğrulandı"lar Ek E'nin
  kendisine değil, yayımlanmış kip dosyalarına ve kodlama belgelerine dayanır.
- **Tecendil kip dosyaları** (arnog/tecendil-js, MIT lisansı, GitHub API ile okundu, 2026-12-31): Macarca,
  Almanca (yazımsal), Rumence, Lehçe, İngilizce, Quenya, Sindarin. Türkçe kip yok.
  - Macarca kip: Füzessy Tamás ve Radványi Balázs'ın çalışmasına dayanır, Kiss-Rédey Marcell uyarlamış.
- **Everson, ConScript Unicode Registry Tengwar sayfası** (evertype.com/standards/csur/tengwar.html):
  harf ve işaret adları, sıralama, Quenya ve Sindarin tipi ünlü yerleşimi.
- **Alcarin Tengwar yazı tipi** (Tosche/Alcarin-Tengwar): SIL Open Font License 1.1 (depodaki OFL.txt);
  web font dosyaları depoda. Karakter haritası depodaki README'de.
- **Sözcük listesi:** hermitdave/FrequencyWords, Türkçe 50k (OpenSubtitles 2018; içerik CC BY-SA 4.0).
  Yalnız sayım için kullanıldı, dağıtılmadı. Altyazı dili konuşma diline yakın; şapkalı harfler az yazılmış olabilir.

## Satır satır

"Emsal" sütunu, aynı harfi aynı tengwa ile yazan yayımlanmış kipleri gösterir.

| Harf | Taslak | Durum | Emsal ya da not |
|---|---|---|---|
| t | tinco | doğru | bütün kipler |
| p | parma | doğru | bütün kipler |
| ç | calma | doğru | İngilizce ch, Macarca cs → calma |
| k | quesse | doğru | Macarca k |
| d | ando | doğru | Macarca d |
| b | umbar | doğru | Macarca b |
| c | anga | doğru | İngilizce j, Macarca dzs → anga |
| g | ungwe | doğru | Macarca g |
| f | formen | doğru; not yanlış | "tehta gelse de çizgi indirilmez" notu anlamsız, silinmeli |
| ş | harma | doğru | İngilizce sh, Almanca sch, Rumence ş → harma |
| v | ampa | doğru; not yanlış | aynı anlamsız not |
| j | anca | doğru | İngilizce zh, Macarca zs → anca |
| n | númen | doğru | |
| m | malta | doğru | |
| y | anna | doğru | Macarca j, Almanca j (/j/) → anna |
| r | rómen / óre | iki emsal var | Quenya kipi: ünlü önünde rómen, öteki yerlerde óre. Macarca: her yerde rómen |
| l | lambe | doğru | |
| s | silme, üstüne ünlü gelince ters biçim | doğru | Almanca kip: silme "tengwar ile kendiliğinden nuquerna olur" |
| z | esse | doğru | İngilizce z, Macarca z → esse |
| h | hyarmen | doğru | |
| ğ | açık karar | bkz. karar 2 | |

- **"Seri / Derece" sütunu:** doğrudan doğrulanmadı. Everson'ın sıralaması (dörtlü altı sıra) taslağın
  derecelerini destekliyor. Ama r için yazılan "Ek Harf / 6" karışık: óre 6. sıranın birinci harfi, rómen ek harf.
- **Ünlüler:** a üç nokta, e eğik çizgi, i nokta, o sağa kıvrım, u sola kıvrım. Macarca ve Quenya kipleriyle aynı.
  - "Yüzük yazıtında o/u ters" iddiası okunan hiçbir kaynakta yok. Derse girmemeli.
- **İkiz ünsüz:** altta çizgi doğru (Macarca tt, kk, ll). Ama Macarca nn ve mm'yi üstte dalgayla (tilde) yazar;
  taslak bunu söylemiyor.
- **Genizsil çizgi:** nt, nd, mp, mb için üstte dalga Macarca kiple aynı. nk ve ng emsalsiz ama tutarlı.
  "Kelime sonunda kullanılmaz" kuralı boş: işaret sonraki ünsüzün üstüne konduğu için sözcük sonunda zaten yeri yok.
- **Taşıyıcılar:** kısa ünlü için kısa taşıyıcı, uzun için uzun taşıyıcı doğru. Macarca uzun ünlüler uzun taşıyıcıyla yazılır.
- **Abartılı ya da yanlış iddialar** (doğrulanmadı, kanıtsız, derse girmemeli):
  - "Ek E Genel Mod matrisi"; Ek E'de "Genel Mod" adlı bir kip bulunduğunu gösteren bir kaynak okunmadı.
  - "Önceki amatör denemelerin hatalarından arındırılmış".
  - ğ için "[ɣ] tarihsel değer"; İngilizce kipte unque, /g/ diye okunan yazımdaki gh içindir.
  - ü için "Sindarin /y/ standardı".

## Dört karar: ölçüm ve öneri

### 1. ı, ö, ü

Sıklık, sözcük geçişlerine göre: ı %16,2, ö %4,3, ü %5,6. ı çok sık; kolay okunan, ayrı bir işaret olmalı.

| Ünlü | Öneri | Emsal | Alcarin'de |
|---|---|---|---|
| ö | çift eğik çizgi (double acute) | Macarca ö, Almanca ö | U+E048 |
| ü | üstte iki nokta | Macarca ü, Almanca ü | U+E042 |
| ı | yanta işareti (yanta above) | Rumence î ve â, aynı ses [ɨ] | U+E055 |

- **ı için alttaki noktaya karşı:** taslağın önerdiği alttaki nokta, İngilizce kipte sessiz son e için
  kullanılıyor ("ce$" kuralı); karışır.
- **Tam kip (ünlüler ayrı harf):** okunaklıdır, ama ünlüleri ünsüzlerin üstüne işaretle yazan yapıdan (tehtar)
  çıkar ve hiçbir emsale dayanmaz.

### 2. ğ

Sözcük geçişlerinde ğ'nin %85,5'i iki ünlü arasında (değil, olduğu), %13,4'ü ünsüz önünde (doğru, bağlı),
%1,1'i sözcük sonunda (dağ, sağ).

- **Öneri:** yazımsal, ğ = unque.
- **Emsal:** İngilizce kip, yazımdaki gh için unque kullanıyor. ğ'nin eski Türk harfleriyle yazımı gh'ye
  benzetilebilir, ama bunu derste iddia etmeyelim; yalnız "kipin seçimi" diye sunalım.
- **Gerekçe:** Türkçe yazımdan Tengwar'a ve geri bire bir döner, denetimi kolay yazılır.
- **Neden sesçil değil:** ğ'yi yazmayıp ünlüyü uzatan sesçil seçenek, iki ünlü arasındaki %85'lik çoğunlukta
  kural istisnası üretir.

### 3. Ünlünün yeri

Taşıyıcı gereken ünlü oranı (ğ harf sayıldığında):

| Düzen | Türe göre | Geçişe göre |
|---|---|---|
| Ünlü sonraki ünsüzün üstünde (Sindarin tipi, Macarca ve Almanca kipler) | %13,9 | %19,8 |
| Ünlü önceki ünsüzün üstünde (Quenya tipi) | %7,9 | %11,1 |

- **Sözcük başı ve sonu:** sözcük geçişlerinin %44,6'sı ünlüyle biter, %23,5'i ünlüyle başlar.
- **Everson'ın tanımı:** Quenya tipi, sözcüklerin ünlüyle bitme eğiliminde olduğu dillerde kullanılır.
- **Öneri:** Quenya tipi. Tecendil'de `tehtarFollow: false` demek; Lehçe klasik kip de böyle.
- **Bedeli:** Macarca ve Almanca kip okuyucusunun alışkanlığına ters.

### 4. â, î, û

50.000 sözcükte 131 şapkalı sözcük türü var; sözcük geçişlerinin binde 1,5'i. 93'ünde şapka k, g, l'den sonra:
hâlâ, hikâye, kâğıt, rüzgâr.

- **Öneri:** şapkalı ünlü, ünlü işaretinin uzun taşıyıcı üstüne konmasıyla yazılsın. Macarca kip uzun ünlüleri
  böyle yazar. Kural yazıma bire bir bağlansın: "şapkalı harf", "uzun ünlü" değil.
- **TDK'daki iki işlev:** TDK'da şapka iki iş görür. kâr, lâle'de önceki ünsüzün inceldiğini, âmin gibi
  sözcüklerde uzunluğu gösterir; resmî, askerî'deki î ise ilgi ekidir. Bunları ayrı işaretlerle ayırmak
  sözlük ister ve bu kadar az sözcük için gereksiz.
- **Taslağın hatası:** "yalnız uzunluk" seçeneği TDK'yı yanlış özetliyor.

## Taslakta olmayanlar

- **Yan yana iki ünlü** (saat, aile; sözcük geçişlerinin %1,4'ü): Macarca kipteki gibi ikinci ünlü kısa
  taşıyıcıya konabilir.
- **Ünlüyle başlayan sözcük:** Quenya tipinde ilk ünlü kısa taşıyıcıya konur.
- **Rakam ve noktalama:** Tecendil bunları kendisi işler. Bir derste ayrıca öğretilmeli mi, karar verilmedi.

## Riskler

- **Tolkien Estate:** Dan Smith'in Tengwar yazı tipi sayfasında (acondia.com/fonts/tengwar) bugün yalnız
  "Tolkien Estate'in isteğiyle kaldırıldı" yazıyor. Kaldırmanın kapsamı ve gerekçesi bilinmiyor. Tecendil ve
  Alcarin yayında. Yazı sistemini öğreten bir ders bir yazı tipi dağıtımı değil, ama karar sizin.
- **Yazı tipi:** Alcarin Tengwar OFL 1.1 (sitede kullanılabilir). Tengwar Telcontar GPL ile dağıtılıyor;
  web'e gömmek için uygun değil sayılmalı.
- **Ek E doğrudan okunmadığı için** harflerin ses değerleri topluluk kiplerinin uzlaşımına dayanıyor.

## Adlar (kullanıcının kararı, 2026-12-31)

| Ne | Türkçe | İngilizce |
|---|---|---|
| Eğitim | Türkçeyi Tengwar ile yazmak | Writing Turkish in Tengwar |
| Kip | Türkçe (yazımsal) | Turkish (orthographic) |
| Alan | Yazı sistemleri | Writing systems |

Tolkien ve Yüzüklerin Efendisi adları eğitimin, kipin ve alanın başlığına girmez; yazının kaynağını anlatan
metinde anılabilir. Kip yayına girerken v1.0 olur.

## Sonraki adım (önerilen)

1. Yapıldı: [tengwar/turkish.jsonc](tengwar/turkish.jsonc), 200 sözcüklük [tengwar/sinama.tsv](tengwar/sinama.tsv) ve
   başvuru dönüştürücüsü [tengwar/kip.py](tengwar/kip.py). Tecendil'de elle sürüklenip denenmeli; yukarı akışa
   göndermek kullanıcının kararı.
2. learn'de "Diller ve yazılar" alanında bir Tengwar eğitimi ve Alcarin ile çalışan küçük bir alıştırma aracı.
