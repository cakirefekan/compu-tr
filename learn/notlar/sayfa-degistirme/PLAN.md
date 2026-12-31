# Sayfa değiştirme algoritmaları: learn eğitimi planı (taslak, 2026-12-31)

Bu not yayımlanmaz. İlk taslak 2026-12-31'de kuruldu, ardından iki eğitime bölündü ve öğrenme yoluna eklendi:

- **Eğitim 1 (orta):** `learn/content/bilgisayar-bilimleri/sayfa-degistirme/` (FIFO, OPT, LRU, Saat, ARC, LeCaR)
- **Eğitim 2 (ileri):** `learn/content/bilgisayar-bilimleri/sayfa-degistirmede-ogrenme/` (Hawkeye, Predictive Marker, Linux, SIEVE ve boyut/rakip karşılaştırması)
- **Öğrenme yolu:** `learn/content/_yollar/sayfa-degistirme.md` (EN: `page-replacement`)

**Kaynağın kaynağı.** Konu, kullanıcının daha önceki bir literatür çalışmasından geliyor. O çalışmanın doğrulanmış
literatür haritası ve kaynak PDF'leri yalnız okundu; hiçbir şey değiştirilmedi.

## Sınırlar

- **O çalışmadan ayrı.** learn'deki metin o çalışmanın metinlerinden bağımsız yazılır; taramanın kayıt kodları siteye
  girmez. Ne zaman yayınlanacağı kullanıcının kararı.
- **Makale sayfası gömülmez.** Okuma uygulaması PDF sayfalarını gömüyor; herkese açık sitede bu yayıncıların
  telif hakkına girer. Makaleler künye ve bağlantıyla anılır, anlatım kendi sözlerimizle olur.
- **Ezberden iddia yok.** Algoritmaların kuralları aşağıdaki "doğrudan okundu" kaynaklardan alındı. Haritadaki
  öteki kaynaklar ancak içerikleri okunarak derse girer.

## Yer ve düzen

- **Yer:** Bilgisayar bilimleri alanında yeni bir eğitim. Önerilen ad "Sayfa değiştirme algoritmaları"
  (EN: "Page replacement algorithms"), düzey orta.
- **Neden ayrı eğitim:** var olan "İşletim sistemleri" eğitimi işler ve sinyallerle ilgili; bu konu ayrı bir
  yol izliyor. İsterseniz onun arkasına ikinci eğitim olarak da bağlanabilir.
- **Araç:** ide.compu.tr terminali, Python 3. Her alıştırmada `sayfa.py`'nin bir işlevi eksik bırakılır; okur
  tamamlar, `python3 ornekler.py` çalıştırır, terminal çıktıyı beklenenle karşılaştırır (`expect`).
- **Doğrulanmadı:** gömülü terminalin `python3` ile çok dosyalı bir projeyi çalıştırdığı canlıda denenmedi;
  kurulumdan önce denenmeli. Benzetimler yalnız standart kitaplığı kullanır.

### Öğreticiler (her biri öncekinin kodunu kullanır)

| # | Başlık | Okurun yaptığı | Beklenen çıktı (ornekler.py) | Kaynak |
|---|---|---|---|---|
| 1 | FIFO ve Belady anomalisi | `fifo()`'yu tamamlar; 3 ve 4 çerçeveyle aynı diziyi çalıştırır | `3 çerçeve: 9 hata` / `4 çerçeve: 10 hata`: çerçeve arttı, hata arttı | Corbató (k = 0 FIFO); anomali için Belady–Nelson–Shedler 1969 yalnız künyeyle |
| 2 | En iyi kural: OPT, ve LRU | `lru()`'yu yazar; OPT hazır verilir | `3 çerçeve: OPT 7, LRU 10` / `4 çerçeve: OPT 6, LRU 8` | OPT tanımı (Belady'nin MIN'i, ders kitabı adlandırması) |
| 3 | Saat: LRU'ya ucuz bir yaklaşım | `clock()`'ta ibrenin döngüsünü yazar | `FIFO 6, Saat 5, LRU 5` | Corbató, "The Multics Paging Algorithm" (k = 1) |
| 4 | ARC: yakınlık ile sıklığı dengelemek | Şekil 4'ün Durum II uyarlamasını (`p` artışı) yazar | `LRU 20, ARC 16, OPT 16`: tarama sıcak kümeyi LRU'da siler, ARC'ta silmez | Megiddo ve Modha 2003, Şekil 4 |
| 5 | LeCaR: iki uzmandan öğrenmek | Algoritma 2'nin ağırlık güncellemesini yazar | `LRU 961, LFU 1326, LeCaR 810` ve `w_lru evre 1 sonunda 0.01, evre 2 sonunda 0.94` | Vietri vd. 2018, Algoritma 1–2 |

**Öğretici 5 için not:** LeCaR seçimini rastgele yapar. Beklenen çıktı sabit tohumla (`seed=1`) alındı.
- Tohum değişince toplam 768 ile 1070 arasında oynadı (beş tohum denendi).
- Derste okurun tohumu değiştirip bunu görmesi bir "deneyin" adımı olabilir.

### Öteki sayfalar

- **Açıklama:**
  - "Klasikten öğrenmeye": her yaklaşım hangi soruya yanıt (FIFO → LRU → yaklaşık LRU → uyarlanabilir → öğrenen).
  - "Neden gelecek bilinmeden en iyisi yapılamaz": OPT'nin rolü.
- **Başvuru:**
  - "Algoritmalar bir bakışta": karar kuralı, tuttuğu bilgi, kaynak.
  - "Terimler": sayfa hatası, çerçeve, çalışma kümesi, ıska oranı, tarama.
- **Nasıl yapılır:**
  - "Kendi başvuru dizinizi denemek".
  - "Bir iz dosyasından ıska oranı eğrisi çıkarmak" (çerçeve sayısına göre hata).

## Benzetimler (bu klasörde)

- `sayfa.py`: FIFO, LRU, LFU, OPT, Saat, ARC, LeCaR. Her işlev başvuru dizisi ve çerçeve sayısı alır, hata
  sayısını döndürür.
- `ornekler.py`: beş öğreticinin dizileri ve beklenen çıktıları.
- **Sınamalar** (bu oturumda çalıştırıldı):
  - 3.000 rastgele dizide hiçbir algoritma OPT'nin altına inmedi.
  - Çerçeve sayısı farklı sayfa sayısına eşitken hepsi yalnız ilk başvurularda hata verdi.
  - 5.000 rastgele çalıştırmada ARC'ın değişmezleri bozulmadı: |T1|+|T2| ≤ c, |T1|+|B1| ≤ c, toplam ≤ 2c,
    0 ≤ p ≤ c, listeler ayrık.

### LeCaR'da makalenin açık bıraktıkları (taslağın seçimi, derste açıkça söylenmeli)

1. **Geçmişin boyu:** makale geçmişin "önbellekteki girdi sayısı kadar" olduğunu söylüyor (ARC gibi). Taslak
   her politikanın geçmişini N/2 ile sınırladı.
2. **Algoritma 1'deki sıra:** sayfa geçmişten UPDATEWEIGHT'ten önce siliniyor, ama ağırlık hangi geçmişte
   bulunduğuna göre güncelleniyor. Taslak önce bakıyor, sonra siliyor.
3. **LFU'da sıklık:** çıkarılan sayfanın sıklığı geçmişte saklanıp geri gelince sürdürülüyor.
   - Sıfırlanırsa, geri gelen sık sayfa en düşük sıklıkla girer ve LFU onu hemen çıkarır.
   - O zaman LFU'ya uygun evrede ağırlıklar öğrenmiyor; bu oturumda denendi, w_lru 0,34–0,60 arasında gidip geldi.
4. **İndirim:** d = 0,005^(1/N) küçük önbellekte çok sert: N = 4'te geçmişte 7 adım kalan sayfanın ödülü yaklaşık
   0,0001. Bu yüzden öğretici N = 10 kullanıyor.

## Kaynaklar

### Doğrudan okundu (kurallar buradan)

| Kaynak | Ne alındı | Kopya |
|---|---|---|
| F. J. Corbató, "A Paging Experiment with the Multics System", bölüm 19, s. 217–228 | FIFO (k = 0) ve Saat (k = 1): kullanım biti, dairesel liste, ibre | [Multicians](https://multicians.org/paging-experiment.pdf) |
| N. Megiddo, D. S. Modha, "ARC: A Self-Tuning, Low Overhead Replacement Cache", USENIX FAST '03 | ARC'ın tam algoritması (Şekil 4, s. 123) | [USENIX PDF](https://www.usenix.org/legacy/events/fast03/tech/full_papers/megiddo/megiddo.pdf) (bu oturumda indirildi) |
| G. Vietri vd., "Driving Cache Replacement with ML-based LeCaR", USENIX HotStorage '18 | Algoritma 1–2, λ = 0,45, d = 0,005^(1/N), eşit başlangıç ağırlıkları | [USENIX PDF](https://files.usenix.org/s3fs-public/cdn/hotstorage18-paper-vietri.pdf) |

### Künyesi doğrulanmış, derse girerse içeriği okunacak (literatür haritasından)

- **L. A. Belady, "A study of replacement algorithms for a virtual-storage computer"**, IBM Systems Journal 5(2):
  78–101, 1966, DOI 10.1147/sj.52.0078. Açık tam metin yok; yalnız künyeyle anılır.
- **Belady, Nelson, Shedler**, CACM 12(6), 1969. Anomali; açık tam metin yok.
- **LRU-K:** O'Neil, O'Neil, Weikum, SIGMOD '93, DOI 10.1145/170035.170081.
- **2Q:** Johnson, Shasha, VLDB '94.
- **CAR/CART:** Bansal, Modha, USENIX FAST '04.
- **S3-FIFO:** Yang vd., SOSP '23, DOI 10.1145/3600006.3613147.
- **SIEVE:** Zhang vd., NSDI '24.
- **Linux:**
  - Multi-Gen LRU tasarım belgesi (docs.kernel.org).
  - `mm/workingset.c` başlık yorumu (çift CLOCK listesi, refault mesafesi).
- **Öğrenen önbellekler:**
  - LRB (Song vd., NSDI '20);
  - Hawkeye (Jain, Lin, ISCA '16);
  - CACHEUS: harita yalnız açıklamasını veriyor, künyesi yeniden bakılmalı.

## Açık sorular

1. Eğitim ne zaman yayınlanacak?
2. Ayrı bir eğitim mi, "İşletim sistemleri"nin ikinci eğitimi mi?
3. Gömülü terminalde `python3` ile çok dosyalı proje canlıda denenmeli.
4. Öğretici 5'in iş yükü yapay. İsterseniz haritadaki açık izlerden (F10: Alibaba blok izleri, Wikimedia) küçük
   bir parça kullanılabilir; lisansları önce okunmalı.
