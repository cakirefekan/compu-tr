---
title: Belady'yi taklit etmek, Hawkeye
summary: Geçmişte OPT'nin ne yapacağını geriye dönük hesaplayıp sayfayı isteyen komuttan öğrenen bir önbellek kurun: tek seferlik sayfaları ayırt edip sık kullanılan kümeyi koruyun.
time: 30 dk
---
## Geleceği göremeyiz ama geçmişe not verebiliriz

İlk eğitimde FIFO'dan ARC ve LeCaR'a kadar hep geçmişe bakan kuralları gördük; OPT ise mükemmeldi ama bir sorunu vardı: *geleceği bilmeyi* ister. Jain ve Lin'in 2016'da önerdiği **Hawkeye** parlak bir ters dönüş yapar:

> Bir sayfa **tekrar istendiği anda**, geçmişte onun iki gelişi arasında OPT'nin o sayfayı tutup tutmayacağını artık *kesin olarak* hesaplayabiliriz!

Yani Hawkeye geleceği tahmin etmeye çalışmak yerine, **geçmişe bakarak bir cevap anahtarı** (eğitim etiketi) üretir. Sonra da şunu öğrenir: *"Bu sayfayı isteyen kod satırı (komut) genellikle tutulmaya değer sayfalar mı getiriyor, yoksa tek seferlik çöp mü?"*

## Önce zihin modeli: üç basit parça

### 1. OPTgen ve `occ` (doluluk zaman çizelgesi)

`c` çerçeveli bir önbellekte, Hawkeye geçmişte önbelleğin `8` katı uzunluğunda bir zaman şeridi tutar: **`occ`**. Bu diziyi bir **sinema salonu rezervasyon defteri** gibi düşünün:

- `occ[j]`, geçmişteki **`j` anında** OPT'nin tutmaya söz verdiği sayfa sayısını tutar (`0` ile `c` arasında). **Dikkat:** `0` yazması "o an RAM boştu" demek *değildir*; "henüz geri döndüğünü gördüğümüz hiçbir sayfaya koltuk sözü vermedik" demektir.
- Yeni bir zaman adımı geldiğinde `occ`'nin sonuna `0` eklenir (pencere `W = 8 * c`'yi aşarsa en eski kayıt soldan silinir; `8×c` sabit bir kural değil, donanımda az yerle %99 doğruluk veren pratik bir seçimdir).
- Şimdi bir `x` sayfası **tekrar istendiğinde** (önceki gelişi `t0`, şimdiki an `t`), `t0` ile `t - 1` arasındaki her ana bakarız:
  - **Hiçbir anda salon dolmamışsa** (hepsi `< c`): OPT `x`'i o süre boyunca bellekte tutabilirdi! Bu bir **OPT isabeti**dir. `t0..t-1` aralığındaki her `occ[j]` değerini `1` artırırız (artık o koltuk `x` için ayrılmıştır).
  - **En az bir anda salon zaten doluysa** (`occ[j] == c`): OPT `x`'i tutamazdı! Bu bir **OPT ıskası**dır; `occ`'ye dokunmayız.

*(Daha çabuk geri dönen sayfalar `t` anına önce ulaşıp koltukları ilk kaptığı için, en geç dönenler kendiliğinden ıska alır — bu da birebir Optimal kuralıdır.)*

**`start = len(occ) - 1 - (t - t0)` ne demek?** Eski kayıtlar soldan silindiği için `t0` anı artık `occ[t0]` konumunda değildir; onu en sağdan (şimdiki andan) geri sayarak buluruz. Şu an **`t = 10`** ve `occ`'de son **`5`** adım (`len(occ) = 5`) var diyelim:

```text
indeks:  0     1     2     3     4
zaman : t=6   t=7   t=8   t=9   t=10 (şimdi)
```

- Sayfa **`t0 = 8`**'de (2 adım önce) geldiyse: `4 - 2 = 2` → `occ[2]` (`t=8`).
- Sayfa **`t0 = 3`**'te (7 adım önce) geldiyse: `4 - 7 = -3 < 0` → listeden çoktan silinmiş!

:::check Hızlı kontrol
q: `c = 2` çerçeveli önbellekte `[t0, t - 1]` aralığındaki doluluklar `[1, 2, 1]` ise bu bir OPT isabeti midir?
- Evet, ortalama doluluk 2'nin altında
* Hayır, en az bir anda doluluk `c = 2`'ye ulaştığı için OPT ıskasıdır
- Belirsiz, `occ`'nin ilk elemanı belirler
why: Tek bir adımda bile önbellek tamamen doluysa (`occ[j] == c`), OPT o sayfayı aralık boyunca kesintisiz saklayamaz; `occ` güncellenmez.
:::

### 2. Öngörücü (komut başına `0..7` güven sayacı)

**Önce şunu netleştirelim:** "Sayaç eğitmek" bir yapay sinir ağı çalıştırmak *değildir*. Her kod satırının (`pc`) **`0` ile `7` arasında basit bir karne (güven) puanı** vardır ve herkes **`4`** puanla ("şimdilik dost") başlar.

Bir programdaki her bellek erişimini yapan kod satırının bir kimlik numarası vardır (*program counter*):

```text
pc = 1:  tablo[i % 6]   → hep aynı 6 sayfayı okur (sık döner)
pc = 2:  log[i]         → her seferinde yeni bir kayıt okur (tek seferlik)
```

Gelecekte **`log[999]`** ilk kez istendiğinde bu adresi daha önce hiç görmemişizdir; ama onu **`pc = 2`** satırının istediğini biliriz. Hawkeye bu yüzden **sayfa adresini değil, onu çağıran kod satırının huyunu** öğrenir (SPEC2006'da aynı komutun OPT kararı ortalama **%90,4** oranında tutarlıdır).

```text
  0   1   2   3  |  4   5   6   7
  ─── düşman ─── | ──── dost ────
   (ilk çıkar)      (4: başlangıç)
```

**Eğitim gelecek kararı nasıl etkiler? (3 adımlık döngü):**

```text
1. İlk geliş:     pc = 2, log[0] getirir              → puan 4 (≥ 4, şimdilik dost)
2. Geçmiş yargı:  log[0] döner ama sığmaz (OPT ıskası) → puan 4 → 3 (artık düşman!)
3. Gelecek karar: pc = 2 yeni log[1] getirir          → puan 3 (< 4) → baştan yaş 7 (ilk çıkar)!
```

Puanın **`0..7` arasında kilitlenmesi** (`min(7, ...)` / `max(0, ...)`) de bu yüzden önemlidir: üst sınır `7` olmasa çok eski başarılar puanı yüzlere şişirirdi; oysa `7`'de kilitlendiği için bir komut huy değiştirince yalnızca 4 ıska (`7 → 6 → 5 → 4 → 3`) onu düşman tarafına çevirmeye yeter.

**Neden `pc` değil de `pc0` eğitilir?** İki farklı satır aynı sayfaya erişirse yargılanan karar "bu sayfayı *önceki* gelişinde RAM'de tutmalı mıydık?" sorusudur:

```text
t = 2:  pc = 2 satırı X'i RAM'e getirir  (yargılanan karar: "X'i tutalım mı?")
t = 10: pc = 5 satırı X'i tekrar ister   (karar şimdi belli olur → puan pc0 = 2'ye yazılır!)
```

**Sayaç tam olarak hangi iki yerde değişir?** (Adım adım izleyicide şaşırmamak için:)

1. **OPTgen (sizin yazacağınız):** Sayfa tekrar döndüğünde `pc0` için **OPT isabeti → `+1`** (en çok `7`), **OPT ıskası → `-1`** (en az `0`).
2. **Zorunlu çıkarma (RRIP kodunda hazır):** Bellek doluyken hiç `7` yaşlı düşman yoksa mecburen bir *dost* sayfa atılır; onu getiren komutun puanı **`-1`** düşer (*"dost sandık ama yer yetmedi"*).

:::check Hızlı kontrol
q: `x` sayfası daha önce `pc0 = 2` komutuyla getirilmiş, şimdi `pc = 1` komutuyla tekrar istenmişse OPTgen kararında hangi sayaç eğitilir?
* `counter[pc0]` (yani `2`)
- `counter[pc]` (yani `1`)
- İkisi birden
why: OPTgen'in yargıladığı karar "o sayfayı *önceki* gelişinde bellekte tutmalı mıydık?" sorusudur; bu yüzden eğitilen komut `pc0`'dır.
:::

### 3. Yerleştirme ve çıkarma (RRIP, `0..7` yaş)

Bellekteki her sayfanın `0` (yeni/korunan) ile `7` (kovulmaya hazır) arasında bir yaşı vardır:

```text
  0  1  2  3  4  5  6  |  7
  ──── dost (kalıcı) ─ | düşman (ilk kurban)
```

- **Düşman** sayfa **`7` yaşıyla** girer → yer gerekince ilk o atılır.
- **Dost** sayfa **`0` yaşıyla** girer; öteki dost sayfalar bir yaşlanır, ama en çok **`6`**'ya kadar (böylece dostlar asla düşmanların `7` yaşıyla karışmaz).
- Yer gerekince önce `7` yaşlılardan biri atılır; hiç `7` yoksa en yaşlı dost seçilir ve *"tahminimiz yanılmış"* diye onu getiren komutun sayacı `-1` azaltılır. *(Bu bölüm kodda hazır.)*

### Semboller ve değişkenler

- **`c`:** Önbellekteki toplam çerçeve sayısı; OPTgen'in bir sayfa aralığını belleğe sığdırıp sığdıramayacağını test ettiği tavan.
- **`W`:** OPTgen'in geriye dönük baktığı geçmiş penceresi uzunluğu (`8 * c`); bundan eski gelişler artık pencere dışındadır.
- **`t`:** Başvuru dizisindeki şimdiki adım numarası; her yeni başvuruda `occ` dizisinin sonuna yeni bir `0` eklenir.
- **`t0`:** Aynı sayfanın en son bir önceki kez istendiği adım numarası; OPTgen `[t0, t - 1]` aralığını inceler.
- **`occ`:** OPTgen'in doluluk zaman çizelgesi — `occ[j]`, geçmişteki `j` adımında ideal `OPT`'nin bellekte tuttuğu sayfa sayısını gösterir (`≤ c`).
- **`start`:** Geçmişteki `t0` adımının kayan `occ` listesindeki güncel indeksi (`len(occ) - 1 - (t - t0)`); negatifse `t0` pencere `W` dışına düşmüştür.
- **`j`:** `range(start, len(occ) - 1)` aralığında gezen döngü indeksi; sayfanın bellekte beklemesi gereken her geçmiş adımı tek tek yoklar.
- **`pc`:** Sayfayı **şu an** isteyen makine komutunun adresi (*program counter*); Hawkeye davranışı sayfa adresine değil komuta göre öğrenir.
- **`pc0`:** Aynı sayfayı **bir önceki sefer** (`t0` anında) istemiş olan komutun adresi; OPTgen karar verince öngörücüde eğitilen komut budur.
- **`counter`:** Her komut (`pc`) için `0` ile `7` arasında kilitli kalan (`0`'ın altına inmez, `7`'yi geçmez) güven puanı; `4`'ten başlar. `≥ 4` önbellek dostu (kalıcı), `< 4` önbellek düşmanı (geçici) tahmini verir.
- **`RRIP`:** *Re-Reference Interval Prediction* — her önbellek satırının `0..7` arası yaşı (`0` en genç/korunan, `7` ilk çıkarılacak kurban).

## OPTgen'i elle takip

`c = 2` çerçeveli küçük bir önbellekte `1, 2, 9, 1, 2, 8, 9, 1` dizisini izleyelim. Komut `1` sıcak `1, 2` sayfalarını, komut `2` ise arada geçen `9, 8` sayfalarını istiyor; tüm sayaçlar **`4`** ile başlıyor. Adım adım ilerlerken özellikle `t = 3, 4` ve `t = 6`'da `occ` çubuklarının nasıl değiştiğine bakın:

:::stepper hawkeye
refs: 1, 2, 9, 1, 2, 8, 9, 1
pcs: 1, 1, 2, 1, 1, 2, 2, 1
frames: 2
:::

| t | Sayfa | Komut (PC) | `occ` (adım sonrası) | Karar ve sayaç |
|---|---|---|---|---|
| 0 | 1 | 1 | `[0]` | ilk geliş (`PC1: 4, PC2: 4`) |
| 1 | 2 | 1 | `[0, 0]` | ilk geliş (`PC1: 4, PC2: 4`) |
| 2 | 9 | 2 | `[0, 0, 0]` | ilk geliş; dost `1` çıkarıldı → `PC1: 4→3` |
| 3 | 1 | 1 | `[1, 1, 1, 0]` | OPT isabeti (`PC1: 3→4`); dost `2` çıkarıldı → `PC1: 4→3` |
| 4 | 2 | 1 | `[1, 2, 2, 1, 0]` | OPT isabeti (`PC1: 3→4`); dost `9` çıkarıldı → `PC2: 4→3` (düşman!) |
| 5 | 8 | 2 | `[1, 2, 2, 1, 0, 0]` | ilk geliş (`8` yaş `7` ile girer); dost `1` çıkarıldı → `PC1: 4→3` |
| 6 | 9 | 2 | `[1, 2, 2, 1, 0, 0, 0]` | OPT ıskası (`t=2` dolu) → `PC2: 3→2`; yaş `7` olan `8` çıkarıldı (ceza yok) |
| 7 | 1 | 1 | `[1, 2, 2, 2, 1, 1, 1, 0]` | OPT isabeti (`PC1: 3→4`, dost!); yaş `7` olan `9` çıkarıldı → **`PC1: 4, PC2: 2`** |

İki kritik ana dikkat edin:

- **`t = 4 → 5`:** `PC 2`'nin puanı zorunlu çıkarmayla **`3`'e (düşman)** iner; bu yüzden `t = 5`'te yeni gelen `8` sayfası baştan **`7` yaşıyla** (ilk çıkarılacak) girer.
- **`t = 6 → 7`:** `9`'un önceki gelişinden bu yana `occ[2] = 2` (ve `occ[1]`) dolduğu için OPT ıskası gelir (`PC 2: 3→2`). Artık yaş `7` kurbanlar (`8` ve `9`) ceza yazdırmadan çıkarıldığı için `PC 1` yeniden **`4`'e (dost)** toparlanır — sonuç `kontrol.py` ile birebir aynıdır (`{1: 4, 2: 2}`).

## OPTgen ve eğitimi yazın

> **Not:** Burada kullanacağınız iki kısa Python özelliği:
> - **`all(occ[j] < c for j in range(start, len(occ) - 1))`** → aralıktaki **bütün** doluluklar `c`'den küçükse `True`, en az biri doluysa `False` döner.
> - **`counter.get(pc0, 4)`** → `pc0` sözlükte varsa değerini, henüz hiç görülmemişse varsayılan **`4`** değerini verir.

`hawkeye()` içinde RRIP yerleştirme/çıkarma bölümü hazır; karşılaştırma yardımcıları (`lru()` ve `opt()`) gizli `yardimcilar.py` dosyasındadır. `if start >= 0:` bloğunda yapmanız gerekenler:

1. `start` ile son adım arasındaki tüm `occ` dilimlerinin kapasite `c`'nin altında kalıp kalmadığını denetleyin.
2. **OPT isabeti (hepsi `< c`):** aynı aralıktaki her `occ` hücresini `1` artırın ve `pc0` komutunun güven puanını `7`'yi geçmeyecek şekilde `+1` eğitin.
3. **OPT ıskası (en az biri dolu):** `occ`'ye dokunmayın; `pc0` komutunun güven puanını `0`'ın altına inmeyecek şekilde `-1` eğitin.

İş yükü (`c = 8` çerçeve): komut `1`, `6` sayfalık bir döngüyü okur; her okumasının ardından komut `2`, önbelleğe sığmayan `16` sayfalık bir döngüden iki sayfa getirir.

:::terminal data-title="Hawkeye" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
hawkeye() işlevinde OPTgen denetimini ve öngörücü eğitimini yazın: aralıktaki doluluklar c'den küçükse occ'yi artırıp pc0 sayacını +1, değilse -1 eğitin.
```python sayfa.py
from collections import OrderedDict, deque


def hawkeye(refs, pcs, c, trace=None):
    W = 8 * c                # geçmiş pencere uzunluğu (önbelleğin 8 katı)
    occ = deque()            # doluluk zaman çizelgesi (rezervasyon defteri)
    last = {}                # sayfa -> (son geliş zamanı t0, son isteyen komut pc0)
    counter = {}             # komut (pc) -> 0..7 güven sayacı (başlangıç 4)
    cache = OrderedDict()    # önbellek: sayfa -> [RRIP yaşı 0..7, pc]
    faults = 0               # toplam sayfa hatası

    for t, (x, pc) in enumerate(zip(refs, pcs)):
        occ.append(0)
        if len(occ) > W:
            occ.popleft()
        if x in last:
            t0, pc0 = last[x]
            start = len(occ) - 1 - (t - t0)
            if start >= 0:
                # TODO: OPTgen aralığı (start..len(occ)-1) hep c'den küçükse occ'yi artır ve pc0 sayacını +1 eğit;
                # değilse pc0 sayacını -1 eğit (0..7 arası, başlangıç 4)
                pass
        last[x] = (t, pc)

        # Hazır: RRIP yerleştirme ve çıkarma (düşman -> yaş 7, dost -> yaş 0)
        friendly = counter.get(pc, 4) >= 4
        if x in cache:
            cache[x] = [0 if friendly else 7, pc]
        else:
            faults += 1
            if len(cache) == c:
                victim = next((k for k, v in cache.items() if v[0] == 7), None)
                if victim is None:
                    victim = max(cache, key=lambda k: cache[k][0])
                    vpc = cache[victim][1]
                    counter[vpc] = max(0, counter.get(vpc, 4) - 1)
                del cache[victim]
            if friendly:
                for v in cache.values():
                    if v[0] < 6:
                        v[0] += 1
            cache[x] = [0 if friendly else 7, pc]
        if trace is not None:
            trace.append(dict(counter))
    return faults
```
```python yardimcilar.py hidden
from collections import OrderedDict
import math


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
from sayfa import hawkeye

ok = True
# 1. Elle takip edilen küçük iz (c = 2)
tr_s = []
f_s = hawkeye([1, 2, 9, 1, 2, 8, 9, 1], [1, 1, 2, 1, 1, 2, 2, 1], 2, trace=tr_s)
if f_s == 8 and tr_s[-1] == {1: 4, 2: 2}:
    print(f"✓ Elle takip izi (c=2): hata={f_s}, sayaçlar={tr_s[-1]}")
else:
    print(f"✗ Elle takip izi (c=2): beklenen hata=8 ve sayaçlar={{1: 4, 2: 2}}, gelen hata={f_s}, sayaçlar={tr_s[-1]} — pc yerine pc0 eğitildiğini ve occ artışını kontrol edin.")
    ok = False

# 2. 60 turluk c = 8 mini deney + 0..7 değişmez kontrolü
refs, pcs = [], []
for i in range(60):
    refs.append(i % 6 + 1); pcs.append(1)
    for k in range(2):
        refs.append(100 + (2 * i + k) % 16); pcs.append(2)
tr = []
f = hawkeye(refs, pcs, 8, trace=tr)
out_of_bounds = any(v < 0 or v > 7 for step in tr for v in step.values())
if out_of_bounds:
    print("✗ Sayaç değişmezi bozuldu: bir counter değeri [0, 7] dışına çıktı (min(7, ...) / max(0, ...) ekleyin).")
    ok = False
elif f == 132:
    print(f"✓ 60 turluk deney (c=8): hata={f}, PC 1={tr[-1].get(1)}, PC 2={tr[-1].get(2)}")
else:
    print(f"✗ 60 turluk deney (c=8): beklenen 132, gelen {f} — final sayaçlar={tr[-1]} (180 civarıysa OPTgen eğitimi hiç çalışmıyordur).")
    ok = False
if ok:
    print("\nTüm küçük iz testleri geçti! Şimdi 'Çalıştır' ile tam deneyi sınayın.")
```
```step Küçük izi sına
python3 kontrol.py
```
```python ornekler.py
from sayfa import hawkeye
from yardimcilar import lru, opt

refs, pcs = [], []
for i in range(600):
    refs.append(i % 6 + 1)                     # komut 1: 6 sayfalık sıcak döngü
    pcs.append(1)
    for k in range(2):
        refs.append(100 + (2 * i + k) % 16)    # komut 2: önbelleğe sığmayan 16 sayfalık döngü
        pcs.append(2)

print(f"LRU {lru(refs, 8)}, Hawkeye {hawkeye(refs, pcs, 8)}, OPT {opt(refs, 8)}")
```
```expect
LRU 1800, Hawkeye 1212, OPT 1127
```
:::
:::hint İpucu 1
`all(occ[j] < c for j in range(start, len(occ) - 1))` doğruysa geçmişte hiçbir anda önbellek dolmamıştır: bu bir OPT isabetidir.
:::

:::hint İpucu 2
İsabet dalında aynı `range(...)` üzerinde her `occ[j]`'yi `1` artırın ve `counter[pc0] = min(7, counter.get(pc0, 4) + 1)` yapın. `else:` dalında `occ`'ye dokunmadan `counter[pc0] = max(0, counter.get(pc0, 4) - 1)` yapın.
:::

:::hint Çözüm
```python
if all((occ[j] < c for j in range(start, len(occ) - 1))):
    for j in range(start, len(occ) - 1):
        occ[j] += 1
    counter[pc0] = min(7, counter.get(pc0, 4) + 1)
else:
    counter[pc0] = max(0, counter.get(pc0, 4) - 1)
```
:::

## Ne gördünüz

| Kural | Hata |
|---|---|
| LRU | 1800 |
| ARC | 1800 |
| Hawkeye (eğitimsiz) | 1793 |
| Hawkeye (yalnız OPT isabeti) | 1332 |
| Hawkeye | 1212 |
| OPT | 1127 |

- Döngü ve araya giren sayfalar birlikte 8 çerçeveye sığmadığı için LRU ve ARC her başvuruda hata yapar (`1800`).
- OPTgen eğitimi olmadan yalnız çıkarma sırasındaki azaltma çalışır; iki komutun da sayacı `0`'a (düşman / RRIP `7`) iner ve Hawkeye onları ayırt edemez (`1793` hata).
- Yalnız OPT isabeti yazılırsa komut `2`'nin sığmayan döngüsü ıska eğitimi almaz (`1332` hata).
- İki dal birlikte yazılınca komut `1` OPT isabetleri alıp dost kalır (sayaç `7`), komut `2`'nin sayfaları OPT ıskalarıyla düşman olur (sayaç `0`); Hawkeye `1212` hataya iner. OPT ikinci döngünün bir bölümünü de tutarak `1127` hata yapar.

Makalenin kendi sonuçları SPEC2006 üzerindedir: tek çekirdekte LRU'ya göre ıska %17,0 azalır ve %8,4 hızlanma elde edilir. OPTgen, OPT'nin geçmiş kararlarını %99 doğrulukla kurar; öngörücü OPT'nin gelecek kararlarını %81 doğrulukla tahmin eder.

## Sadeleştirmenin sınırları

Bu benzetim makalenin mekanizmasını izler ama küçültür:

- Tek bir küme var. Makalede her kümenin ayrı bir doluluk vektörü vardır ve yalnız 64 rastgele küme örneklenir.
- Sayaçların adımı ve başlangıç değeri makalede yok. Burada bir artıp bir azalıyor, 4'ten başlıyor.
- Pencere dışına düşen yeniden kullanım eğitilmiyor.

## Mockingjay: "dost/düşman" yerine "ne zaman?"

Aynı ekibin **Mockingjay**'i (2022), ikili "dost/düşman" kararı yerine her satırın **yeniden kullanım mesafesini** tahmin edip en uzak olanı çıkarır. Makale ikili sınıflandırmanın iki zayıflığına işaret eder: küçük bir hata sınıfı tamamen tersine çevirir ve aynı sınıftaki satırlar arasında yeniden LRU'ya düşülür. Ölçümlere göre tek çekirdekte LRU'ya kıyasla IPC (saat döngüsü başına komut sayısı) kazancı Hawkeye için %4,5, Mockingjay için %5,7, Belady'nin MIN'i için %6,0'dır.[2]

## Deneyin

`ornekler.py` içinde komut `1`'in sıcak döngü boyunu `6`'dan **`9`'a** çıkarın (`i % 9 + 1`) ve `trace = []` geçirip son sayaca bakın. Döngü artık `8` çerçeveye sığmadığı için komut `1`'in de `OPT` ıskaları alıp **düşman (`< 4`)** tarafına düştüğünü görün!

## Ne öğrendiniz

- OPT'nin geçmişteki kararı, sayfa yeniden kullanıldığında `occ` (doluluk zaman çizelgesi) ile hesaplanabilir; bu bir öğrenme etiketidir.
- Hawkeye bu etiketlerden, sayfayı isteyen komut (`pc`) başına bir `0..7` sayacı öğrenir.
- Dost (`≥ 4`) ve düşman (`< 4`) tahmini, satırın hangi yaşla gireceğini belirler; düşmanlar önce çıkar.

## Kaynaklar

- [1] Jain, A., Lin, C., "Back to the Future: Leveraging Belady's Algorithm for Improved Cache Replacement", ISCA 2016, §3.1–3.4, Tablo 1, §4.2–4.3.
- [2] Shah, I., Jain, A., Lin, C., "Effective Mimicry of Belady's MIN Policy", IEEE HPCA 2022, Tablo I, §I, §IV-B.
