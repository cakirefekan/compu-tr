---
title: Saat, LRU'ya ucuz bir yaklaşım
summary: Her sayfaya bir kullanım biti, çerçevelerin etrafında dönen bir ibre: Multics'in ikinci şans algoritmasını elle takip edin, yazın ve LRU'dan nerede ayrıldığını görün.
time: 25 dk
---
## LRU'nun gizli bedeli

LRU güzel çalışır ama pahalı bir alışkanlığı vardır: **her isabette bile** sayfanın listedeki yerini değiştirir. Gerçek bir işlemcide saniyede milyonlarca bellek erişimi olur; her erişimde bağlı liste düğümlerini söküp başa takmak donanım için aşırı pahalıdır.

Corbató, Multics işletim sistemi için bu işi ucuzlatan bir yol anlattı: listeyi hiç yeniden sıralama; onun yerine her çerçevenin yanına **tek bir bitlik lamba** (**kullanım biti**: `0` veya `1`) koy ve çerçeveleri bir **yuvarlak masa** gibi dairesel gez. Bu algoritmaya **Saat** (*clock*) ya da **ikinci şans** denir.

## Yuvarlak masa ve ikinci şans

- Her sayfanın bir **kullanım biti** vardır; sayfaya her erişildiğinde (ilk yüklendiği an dahil) bu bit `1` yapılır. Listede hiçbir yer değiştirilmez!
- Çerçeveler dairesel bir dizidedir; bir **ibre (`hand`)** sırayla koltukları gezer.
- Yeni sayfa için yer gerekince ibre baktığı koltuğun bitine bakar:
  - **`1` ise:** "Bu sayfa yakın zamanda kullanılmış, **ikinci bir şans** ver!" Bitini `0` yapar, sayfayı korur ve bir sonraki koltuğa geçer.
  - **`0` ise:** "İkinci şansında da kimse istememiş." O sayfayı çıkarır, yeni sayfayı bit=`1` ile oraya oturtur ve ibreyi bir adım ilerletir.

### Semboller ve değişkenler

- **`frames`:** Saat çemberindeki koltuk (çerçeve) sayısı; indeksler `0`'dan `frames - 1`'e kadar dairesel döner.
- **`slots`:** Her koltukta hangi sayfanın oturduğunu tutan `frames` uzunluğundaki liste (`koltuk indeksi → sayfa`; boş koltuklar `None`).
- **`bits`:** Her koltuğun ikinci şans (kullanım) biti (`0` veya `1`). Sayfa kullanılınca `1` olur; ibre geçerken `1`'i `0`'a indirip geçer, `0` bulunca o koltuğu boşaltır.
- **`hand`:** Saat ibresinin o an gösterdiği koltuk indeksi (`0..frames - 1`). Her adımda `(hand + 1) % frames` ile dairesel ilerler.
- **`where`:** Hangi sayfanın kaç numaralı koltukta oturduğunu tutan ters sözlük (`sayfa → koltuk indeksi`); isabet kontrolünü `slots`'u taramadan `O(1)` sürede yapar.
- **`p`:** O adımda programın istediği sayfa numarası.
- **`i`:** Yeni sayfanın yerleştirileceği hedef koltuk indeksi (önce boş koltuk varsa onun yeri, yoksa ibrenin kurban seçtiği koltuk).
- **`faults`:** İstenen sayfanın bellekte bulunamadığı toplam adım (ıska) sayısı.
- **`None`:** Python'da "boş değer"; burada henüz hiçbir sayfanın oturmadığı boş bir çerçeveyi işaretler.
- **`O(1)`:** Sabit zaman — `p in where` ve `bits[where[p]] = 1` işlemleri çerçeve sayısı ne kadar büyük olursa olsun tek adımda biter.

**Dairesel ilerleme nasıl yazılır?** İbre son koltuktan (`frames - 1`) sonra `0`'a dönmelidir. Bunu tek bir ifadeyle yaparız:

```python
hand = (hand + 1) % frames
```

`frames = 3` iken: `0 → 1 → 2 → 0 → 1 → ...` diye saat gibi döner.

## Elle takip

Başvuru dizisi `1, 2, 3, 4, 2, 1, 4, 2, 5, 4` ve `3` çerçeve olsun. Tabloda her çerçeve `sayfa:bit` olarak yazılır; `→` işareti o adımdan **sonra** ibrenin durduğu koltuğu gösterir. Adım 5–6'daki ikinci şansa ve 8–9. adımlarda üç bitin de `1` olmasına dikkat edin:

:::stepper clock
refs: 1, 2, 3, 4, 2, 1, 4, 2, 5, 4
frames: 3
:::

| Adım | Başvuru | Çerçeveler (`sayfa:bit`, `→` ibre) | Sonuç | Çıkan |
|---|---|---|---|---|
| 1 | 1 | →1:1 – – | **hata** |  |
| 2 | 2 | →1:1 2:1 – | **hata** |  |
| 3 | 3 | →1:1 2:1 3:1 | **hata** |  |
| 4 | 4 | 4:1 →2:0 3:0 | **hata** | 1 |
| 5 | 2 | 4:1 →2:1 3:0 | isabet |  |
| 6 | 1 | →4:1 2:0 1:1 | **hata** | 3 |
| 7 | 4 | →4:1 2:0 1:1 | isabet |  |
| 8 | 2 | →4:1 2:1 1:1 | isabet |  |
| 9 | 5 | 5:1 →2:0 1:0 | **hata** | 4 |
| 10 | 4 | 5:1 4:1 →1:0 | **hata** | 2 |

Üç kritik ana dikkat edin:

- **Adım 4:** Bütün bitler `1` olduğundan ibre tam tur atıp hepsini sıfırlar ve ilk baktığı `1`'i çıkarır.
- **Adım 5–6 (ikinci şans):** `2` isabet edince liste değişmez, yalnız biti `1` olur. `1` geldiğinde ibre `2`'ye ikinci şans verip (`2:1 → 2:0`) `3`'ü çıkarır; FIFO burada `2`'yi çıkarmıştı.
- **Adım 8–10 (neden *yaklaşık* LRU?):** 8. adımda üç sayfanın da biti `1` olur; LRU en eski `1`'i bildiği için 9. adımda `1`'i çıkarır, oysa tek bitlik Saat hangisinin daha eski olduğunu unuttuğu için ibrenin üstündeki `4`'ü çıkarır ve 10. adımda `4` yeniden istenince hata yapar.

## Otopark defteri: `slots` varken neden `where` var?

`clock()` içinde hem `slots` hem `where` göreceksiniz. Bu ikisini bir **otopark** gibi düşünün:

- **`slots` (`yer → sayfa`):** Park yerleri listesi. İbre "`2` numaralı yerde hangi sayfa duruyor?" diye sorduğunda `slots[2]` hemen yanıt verir.
- **`where` (`sayfa → yer`):** Kapıdaki kayıt defteri. "`5` numaralı sayfa geldiğinde zaten içeride mi, içerideyse kaçıncı yerde?" diye sorduğunda `p in where` ve `where[p]` **tüm otoparkı tek tek dolaşmadan** (`O(1)`) yanıt verir.

İkisini birlikte güncel tutmayı unutmayın: bir sayfa çıktığında **`del where[slots[i]]`** ile eski sayfayı defterden silmezseniz, o sayfa hâlâ içeride sanılır!

> **Not:** `while bits[hand]:` satırı Python'da `while bits[hand] == 1:` ile aynıdır (`1` doğru, `0` yanlış sayılır). Bit sıfırlarken tek eşittir **`=`** kullanmaya dikkat edin (`bits[hand] = 0`); `==` yalnız karşılaştırma yapar, biti değiştirmez.

## Saat'i yazın

`clock()` işlevindeki döngünün yapması gerekenler (karşılaştırma yardımcıları `fifo()` ve `lru()` gizli `yardimcilar.py` dosyasındadır):

1. **İsabet:** Sayfa zaten bir koltuktaysa kullanım bitini `1` yapıp hata saymadan devam edin.
2. **Iska ve boş koltuk:** Hata sayısını artırın. Boş koltuk varsa ilk boş yere geçin; yoksa ibreyi dairesel döndürerek `bit = 1` olanlara `0` verip geçin, ilk `0` bulduğunuz koltuktaki eski sayfayı defterden (`where`) silip ibreyi bir adım daha ilerletin.
3. **Yerleştirme:** Seçilen koltuğa yeni sayfayı `bit = 1` ile yazıp `where` defterini güncelleyin.

:::terminal data-title="Saat" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
clock() işlevinin döngüsünü tamamlayın: isabette biti 1 yapın; ıskada boş yer yoksa ibreyle biti 1 olanları sıfırlayıp geçin, ilk 0 bitli sayfayı çıkarıp yenisini yerleştirin ve ibreyi ilerletin.
```python sayfa.py
def clock(refs, frames):
    slots = [None] * frames   # park yerleri: indeks -> sayfa (boşsa None)
    bits = [0] * frames       # kullanım bitleri: 0 veya 1
    hand = 0                  # ibrenin şu an baktığı koltuk indeksi
    where = {}                # otopark defteri: sayfa -> indeks (O(1) arama)
    faults = 0                # toplam sayfa hatası

    for p in refs:
        # TODO: isabette kullanım bitini 1 yap; ıskada hata say, boş yer yoksa ibreyi döndür,
        # eski sayfayı where'den sil ve ibreyi ilerlet; yeni sayfayı bit=1 ile yerleştir
        pass
    return faults
```
```python yardimcilar.py hidden
from collections import OrderedDict, deque


def fifo(refs, frames):
    queue, inside, faults = (deque(), set(), 0)
    for p in refs:
        if p in inside:
            continue
        faults += 1
        if len(queue) == frames:
            inside.discard(queue.popleft())
        queue.append(p)
        inside.add(p)
    return faults


def lru(refs, frames):
    cache, faults = (OrderedDict(), 0)
    for p in refs:
        if p in cache:
            cache.move_to_end(p)
            continue
        faults += 1
        if len(cache) == frames:
            cache.popitem(last=False)
        cache[p] = True
    return faults
```
```python kontrol.py hidden
from sayfa import clock

tests = [
    ("Soğuk yükleme [1,2,3], 3 çerçeve", [1, 2, 3], 3, 3, "Boş koltuklara yerleştirirken hata sayın."),
    ("Dairesel dönüş ve where temizliği [1,2,3,4,1], 3 çerçeve", [1, 2, 3, 4, 1], 3, 5, "Eski sayfa where'den silinmeli ve ibre % frames ile dönmeli."),
    ("İkinci şans (elle takip dizisi), 3 çerçeve", [1, 2, 3, 4, 2, 1, 4, 2, 5, 4], 3, 7, "İsabette bits[where[p]] = 1 yapılıyor mu? ('==' değil '=') 8 çıkıyorsa ikinci şans verilmiyor."),
    ("Belady 4 çerçeve", [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], 4, 10, "İbrenin kurbanı çıkardıktan sonra bir adım ilerlediğini denetleyin."),
]
ok = True
for name, refs, frames, exp, hint in tests:
    got = clock(refs, frames)
    if got == exp:
        print(f"✓ {name}: {got}")
    else:
        print(f"✗ {name}: beklenen {exp}, gelen {got} — {hint}")
        ok = False
if ok:
    print("\nTüm küçük iz testleri geçti! Şimdi 'Çalıştır' ile tam deneyi sınayın.")
```
```step Küçük izi sına
python3 kontrol.py
```
```python ornekler.py
from sayfa import clock
from yardimcilar import fifo, lru

# 1. İkinci şans ve LRU'ya yaklaşım testi (elle takip ettiğimiz dizi)
refs = [1, 2, 3, 4, 2, 1, 4, 2, 5, 4]
print(f"İkinci şans ve yaklaşım: FIFO {fifo(refs, 3)}, Saat {clock(refs, 3)}, LRU {lru(refs, 3)}")

# 2. Belady dizisi: Saat anomaliden kurtulabiliyor mu?
belady = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
for frames in (3, 4):
    print(f"Belady ({frames} çerçeve): FIFO {fifo(belady, frames)}, Saat {clock(belady, frames)}, LRU {lru(belady, frames)}")
```
```expect
İkinci şans ve yaklaşım: FIFO 8, Saat 7, LRU 6
Belady (3 çerçeve): FIFO 9, Saat 9, LRU 10
Belady (4 çerçeve): FIFO 10, Saat 10, LRU 8
```
:::
:::hint İpucu 1
Önce `if p in where:` ile isabeti yakalayın: `bits[where[p]] = 1` yapıp `continue` edin. Iskada `faults += 1` yapmayı ve boş çerçeve (`None in slots`) durumunu unutmayın.
:::

:::hint İpucu 2
Bellek doluysa `while bits[hand]:` döngüsünde `bits[hand] = 0` (`==` değil `=`) ve `hand = (hand + 1) % frames` yapın. Döngü bitince `i = hand`, `del where[slots[i]]`, `hand = (hand + 1) % frames`; en sonda `slots[i], bits[i], where[p] = (p, 1, i)`.
:::

:::hint Çözüm
```python
if p in where:
    bits[where[p]] = 1
    continue
faults += 1
if None in slots:
    i = slots.index(None)
else:
    while bits[hand]:
        bits[hand] = 0
        hand = (hand + 1) % frames
    i = hand
    del where[slots[i]]
    hand = (hand + 1) % frames
slots[i], bits[i], where[p] = (p, 1, i)
```
:::

## Ne gördünüz

- **İlk dizide (`FIFO 8, Saat 7, LRU 6`):** Saat, `2`'ye verdiği ikinci şans sayesinde FIFO'yu geçiyor. Ama 8. adımdan sonra bütün bitler `1` olduğu için kimin daha eski olduğunu unutuyor ve 9. adımda `1` yerine `4`'ü çıkararak LRU'nun bir hata gerisinde kalıyor.
- **Belady dizisinde (`9 → 10`):** 1. ve 2. öğreticiden tanıdık bu dizide LRU `10 → 8` düşerken **Saat de FIFO gibi Belady anomalisi yaşıyor (`9 → 10`)**. Tek bitlik Saat tam bir yığın sırası tutmadığı için çerçeve eklemek daha az hatayı garanti etmez.

Corbató bu algoritmayı bir aile olarak tanımlar: her sayfa için son `k` dönemin kullanımını tutan `k` bitlik bir yazmaçta `k = 0`, kullanım bilgisini hiç tutmayan FIFO'dur; `k = 1`, Multics'in kullandığı ve burada yazdığınız Saat'tir; `k` büyüdükçe algoritma LRU'ya yaklaşır ama her sayfa için daha çok bit ve tarama gerekir.

## Deneyin

`3` çerçevede **Saat'in FIFO'dan en az `2` hata daha az** yaptığı bir dizi kurup `ornekler.py`'de deneyin. Ardından `4` çerçeveyle karşılaştırıp Saat'in `bit = 1` kuralı sayesinde hangi sayfayı kurtardığını izleyin.

## Ne öğrendiniz

- Saat, isabette listeyi yeniden sıralamak yerine tek bir kullanım bitini `1` yaparak LRU'nun maliyetini düşürür.
- `slots` (yer → sayfa) ve `where` (sayfa → yer) birlikte tutulur; böylece isabet araması `O(1)` olur.
- Tek bit, hepsi `1` olan sayfalar arasındaki yakınlık sırasını unutur: bu yüzden LRU'nun ancak bir yaklaşığıdır ve FIFO gibi Belady anomalisine açık kalır.

## Kaynaklar

- F. J. Corbató, "A Paging Experiment with the Multics System", "The Multics Paging Algorithm" bölümü; [Multicians kopyası](https://multicians.org/paging-experiment.pdf).
