---
title: En iyi kural OPT, ve LRU
summary: Geleceği bilen OPT'yi ölçü alın; geçmişe bakan LRU'yu yazıp ona ne kadar yaklaştığını görün.
time: 20 dk
---
Önceki öğreticide FIFO'nun neden çuvalladığını gördük: bir sayfa az önce kullanılmış olsa bile, sırf *en önce girdi* diye onu dışarı attı. Peki ideal dünyada, elimizde bir **kristal küre** olsaydı kimi çıkarırdık?

Yanıt sezgiseldir: **gelecekte en geç kullanılacak** (ya da bir daha hiç kullanılmayacak) sayfayı. Bu kurala **OPT** (ya da Belady'nin **MIN**'i) denir. Gerçek bir işletim sistemi geleceği göremez; OPT bu yüzden gerçekte çalışmaz, bir **ölçü (taban sınır)** olarak kullanılır: aynı dizide hiçbir algoritma OPT'den daha az hata yapamaz.

## Geçmişe bakmak: LRU

Geleceği bilemiyorsak elimizdeki en iyi ipucu geçmiştedir: *az önce kullandığımız sayfayı büyük olasılıkla birazdan yine kullanacağız.* **LRU** (*least recently used* — en uzun süredir kullanılmayan), bu fikri doğrudan uygular:

- Bir sayfaya **isabet** ettiğimizde, onu "en yeni kullanılan" olarak en öne (sıranın sonuna) taşırız.
- Bir **hata** olduğunda ve yer gerektiğinde, en uzun süredir hiç dokunulmamış sayfayı (sıranın başındakini) çıkarırız.

### Semboller ve değişkenler

- **`OPT` (`MIN`):** Gelecekte en geç tekrar istenecek (ya da bir daha hiç istenmeyecek) sayfayı çıkaran ideal kural; gerçek sistemde kurulamaz ama erişilebilecek alt sınır ölçüsüdür.
- **`LRU`:** *Least Recently Used* — en uzun süredir hiç kullanılmamış sayfayı çıkaran kural; "yakın geçmiş yakın geleceğe benzer" varsayımına dayanır.
- **`refs`:** Programın sırayla istediği sayfa numaralarının listesi (başvuru dizisi).
- **`frames`:** Bellekteki çerçeve sayısı — aynı anda RAM'de tutulabilecek en fazla sayfa adedi.
- **`p`:** Döngünün o adımında istenen sayfa numarası.
- **`cache`:** Bellekteki sayfaları kullanım sırasına göre tutan `OrderedDict`: en sol (`last=False`) en eski kullanılmış ve ilk atılacak, en sağ (`move_to_end`) en taze sayfadır.
- **`faults`:** Toplam sayfa hatası (ıska) sayısı; ne kadar düşükse politika o kadar iyi.
- **`OrderedDict`:** Anahtarların eklenme ve taşınma sırasını koruyan Python sözlüğü; `move_to_end(p)` ile güncelleme ve `popitem(last=False)` ile en eskiyi atma `O(1)` sürer.
- **`last=False`:** `cache.popitem(last=False)` çağrısında sondaki (en yeni) yerine baştaki (en eski / en uzun süredir kullanılmayan) öğeyi çıkarır.
- **`O(1)`:** Sabit zaman — `cache` boyu büyüse bile arama, en yeni uca taşıma ve en eskiyi çıkarma tek adımda tamamlanır.

## Elle takip

Belady dizisinde (`1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5`) `3` çerçeveyle LRU ve OPT'yi yan yana izleyelim. Özellikle 4. ve 10. adımlarda OPT'nin geleceği görerek kimi koruduğuna dikkat edin:

:::stepper opt-lru
refs: 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5
frames: 3
:::

| Adım | Başvuru | LRU çerçeveler (eskiden yeniye) | LRU | OPT çerçeveler | OPT |
|---|---|---|---|---|---|
| 1 | 1 | 1 | **hata** | 1 | **hata** |
| 2 | 2 | 1 2 | **hata** | 1 2 | **hata** |
| 3 | 3 | 1 2 3 | **hata** | 1 2 3 | **hata** |
| 4 | 4 | 2 3 4 | **hata** (çıkan: 1) | 1 2 4 | **hata** (çıkan: 3) |
| 5 | 1 | 3 4 1 | **hata** (çıkan: 2) | 1 2 4 | isabet |
| 6 | 2 | 4 1 2 | **hata** (çıkan: 3) | 1 2 4 | isabet |
| 7 | 5 | 1 2 5 | **hata** (çıkan: 4) | 1 2 5 | **hata** (çıkan: 4) |
| 8 | 1 | 2 5 1 | isabet | 1 2 5 | isabet |
| 9 | 2 | 5 1 2 | isabet | 1 2 5 | isabet |
| 10 | 3 | 1 2 3 | **hata** (çıkan: 5) | 2 3 5 | **hata** (çıkan: 1) |
| 11 | 4 | 2 3 4 | **hata** (çıkan: 1) | 3 4 5 | **hata** (çıkan: 2) |
| 12 | 5 | 3 4 5 | **hata** (çıkan: 2) | 3 4 5 | isabet |

İki kritik an farkı açıklıyor:

- **Adım 4:** OPT ileriye bakıp `3`'ün ancak 10. adımda gerekeceğini görür; `1` ve `2`'yi koruyarak 5. ve 6. adımlarda iki hata kurtarır.
- **Adım 10:** OPT bir daha hiç gerekmeyecek `1`'i çıkarıp `5`'i saklar (12. adım isabet); LRU ise en eski gördüğü `5`'i çıkarır.

## LRU'nun kör noktası: tarama

LRU'nun da önemli bir zayıflığı vardır. Örneğin `4` çerçevede sıcak `1, 2, 3` sayfalarını tekrar tekrar okurken, bir dosya taraması gibi tek seferlik `10, 11, 12, 13` sayfaları gelirse hepsi "en yeni" görünür ve sıcak sayfaları belleğin dışına iter. Aşağıdaki testteki `Tarama` satırı bunu doğrudan ölçecek (ARC öğreticisinde bu sorunu çözeceğiz).

## LRU'yu yazın

> **Not:** Python'un `OrderedDict`'i (sıralı sözlük) anahtarları eklenme sırasına göre tutar ve her işlemi anında (`O(1)`) yapar. Sıranın **başı en eski**, **sonu en yeni** elemandır:
> - `cache.move_to_end(p)` → `p`'yi olduğu yerden alıp **en yeni** uca (sona) taşır.
> - `cache.popitem(last=False)` → `last=False` "sonu değil, **başı**" demektir; en eski sayfayı çıkarıp siler.
> - `cache[p] = True` → yeni sayfayı sona ekler (değer olan `True` önemli değildir, yalnız anahtarların sırasını kullanıyoruz).

`lru()` işlevindeki eksik döngünün yapması gerekenler (karşılaştırma yardımcısı `opt()` gizli `yardimcilar.py` dosyasındadır):

1. İstenen sayfa bellekteyse hata saymadan onu **en yeni kullanılan** uca taşıyın.
2. Bellekte yoksa hatayı artırın; bellek doluysa **en uzun süredir kullanılmayan** (en eski) sayfayı çıkarın.
3. Yeni sayfayı önbelleğin en yeni ucuna ekleyin.

:::terminal data-title="LRU" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
sayfa.py'deki lru() işlevini yazın: isabette sayfayı en yeni yapın; ıskada hata sayın ve çerçeveler doluysa en uzun süredir kullanılmayanı çıkarın.
```python sayfa.py
from collections import OrderedDict


def lru(refs, frames):
    cache = OrderedDict()   # sıralı sözlük: baş en eski, son en yeni sayfa
    faults = 0              # toplam sayfa hatası
    # TODO: her p için: isabette en yeni yap; ıskada hata say, doluysa en eski kullanılanı çıkar, yeniyi ekle
    pass
    return faults
```
```python yardimcilar.py hidden
import math


def opt(refs, frames):
    cache, faults = (set(), 0)
    for i, p in enumerate(refs):
        if p in cache:
            continue
        faults += 1
        if len(cache) == frames:
            def next_use(q):
                for j in range(i + 1, len(refs)):
                    if refs[j] == q:
                        return j
                return math.inf
            cache.discard(max(sorted(cache), key=next_use))
        cache.add(p)
    return faults
```
```python kontrol.py hidden
from sayfa import lru

tests = [
    ("Soğuk yükleme [1,2,3], 3 çerçeve", [1, 2, 3], 3, 3, "Her yeni sayfa bir hatadır."),
    ("İsabette yenileme [1,2,1,3,1], 2 çerçeve", [1, 2, 1, 3, 1], 2, 3, "İsabet olan 1 en yeni uca taşınmalı (move_to_end); 4 geliyorsa FIFO gibi davranıyor."),
    ("Çıkarma sırası [1,2,3,2,4,1], 3 çerçeve", [1, 2, 3, 2, 4, 1], 3, 5, "Dolu bellekte sondaki değil baştaki (en eski) sayfa çıkmalı."),
    ("Belady 3 çerçeve", [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], 3, 10, "En uzun süredir kullanılmayan sayfanın çıktığını denetleyin."),
    ("Belady 4 çerçeve", [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], 4, 8, "LRU'da 4 çerçeve 3 çerçeveden iyi olmalıdır."),
]
ok = True
for name, refs, frames, exp, hint in tests:
    got = lru(refs, frames)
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
from sayfa import lru
from yardimcilar import opt

# 1. Belady dizisi (3 ve 4 çerçeve): LRU'da anomali var mı?
belady = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
for frames in (3, 4):
    print(f"Belady ({frames} çerçeve): OPT {opt(belady, frames)}, LRU {lru(belady, frames)}")

# 2. Tarama: sıcak 1, 2, 3'ün arasına tek seferlik 10..13 girer
tarama = [1, 2, 3] * 2 + [10, 11, 12, 13] + [1, 2, 3]
print(f"Tarama (4 çerçeve): OPT {opt(tarama, 4)}, LRU {lru(tarama, 4)}")
```
```expect
Belady (3 çerçeve): OPT 7, LRU 10
Belady (4 çerçeve): OPT 6, LRU 8
Tarama (4 çerçeve): OPT 7, LRU 10
```
:::
:::hint İpucu 1
`p in cache` ise isabettir: `cache.move_to_end(p)` ile sırayı yenileyip `continue` ile sonraki başvuruya geçin.
:::

:::hint İpucu 2
Iska olduğunda `faults += 1`. `len(cache) == frames` ise `cache.popitem(last=False)` ile baştaki (en eski) sayfayı silin; ardından `cache[p] = True` ile yeni sayfayı sona ekleyin.
:::

:::hint Çözüm
```python
for p in refs:
    if p in cache:
        cache.move_to_end(p)
        continue
    faults += 1
    if len(cache) == frames:
        cache.popitem(last=False)
    cache[p] = True
```
:::

## Ne gördünüz

| İş yükü | Çerçeve | FIFO | LRU | OPT |
|---|---|---|---|---|
| Belady | 3 | 9 | 10 | 7 |
| Belady | 4 | 10 | 8 | 6 |
| Tarama | 4 | 10 | 10 | 7 |

- Belady dizisinde LRU, 3 çerçevede FIFO'dan bile kötü; 4 çerçevede hatası azaldı (`10 → 8`), FIFO'daki anomali burada yok.
- **Tarama (4 çerçeve):** Tek seferlik `10, 11, 12, 13` sayfaları sıcak `1, 2, 3`'ü önbellekten tamamen siler; LRU `10`, OPT `7` hata yapar. Bu zayıflık ARC öğreticisinde çözülecek.
- OPT bütün testlerde en alttadır: geçmişe bakan kural, geleceği bilen kuralın ancak yaklaşığıdır.

LRU'nun bir bedeli de var: **her başvuruda, isabette bile**, sırayı güncellemek gerekir. Sonraki öğreticide bunu ucuzlatan yaklaşımı (Saat) yazacaksınız.

## Deneyin

`4` çerçevede **LRU'nun %100 hata** yaptığı (`10` başvuruda `10` hata), ama **OPT'nin en fazla `5` hata** yaptığı bir `dizi` kurup `ornekler.py`'de sınayın. (İpucu: `5` sayfalık bir döngü LRU'yu nasıl kilitler?)

## Ne öğrendiniz

- OPT gelecekte en geç kullanılacak sayfayı çıkarır; gerçekleştirilemez, ama ölçüdür.
- LRU geçmişi geleceğin tahmini sayar ve en uzun süredir kullanılmayanı çıkarır.
- LRU her isabette sırayı günceller (maliyetli) ve tek seferlik taramalarda sıcak sayfaları kaybeder.
