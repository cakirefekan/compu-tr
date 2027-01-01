---
title: Linux'ta iki liste ve geri dönüş mesafesi
summary: Linux çekirdeğinin dosya sayfalarını yönetmek için kullandığı etkin ve etkin olmayan listeleri, gölge girdileri ve geri dönüş mesafesi kuralını kendiniz kurun.
time: 25 dk
---
## Gerçek bir çekirdek nasıl karar verir?

Gerçek bir işletim sistemi çekirdeği, önceki derslerdeki algoritmaların hiçbirini olduğu gibi kullanmaz. Linux'un `mm/workingset.c` dosyası dosya sayfalarını (diskten okunmuş belgeler, kod dosyaları vb.) **iki ayrı liste** ile yönetir:

- **`inactive` (etkin olmayan — bekleme odası):** Yeni gelen her dosya sayfası önce buraya girer. Bellek dolunca kurbanlar da buradan çıkarılır.
- **`active` (etkin — VIP odası):** `inactive`'de beklerken **ikinci kez** istenen sayfa işe yaradığını kanıtlamış sayılır ve buraya terfi eder. `active` boyu üst sınırı olan `active_max`'ı aşarsa en eski sayfaları `inactive`'e iner.

Bu yapı tek başına bile taramalara dayanıklıdır: tek seferlik sayfalar `inactive`'de doğar ve orada ölür; sık kullanılanlar `active`'de korunur.

## Sorun ve Linux'un çözümü: gölge girdi ve `age` sayacı

Bu iki listenin tek bir kör noktası var: program **yeni bir çalışma kümesine** geçtiğinde bu küme `inactive` listesine sığmazsa, sayfalar ikinci kez istenemeden çıkarılır ve `active`'e **hiç çıkamaz**. Linux bunu üç küçük parçayla çözer.

### 1. Kör nokta ve hareket sayacı (`age`)

Somut kör nokta: `c = 4` çerçevede `active` içinde `1, 2` otururken yeni çalışma kümesi `3, 4, 5` gelirse `2` yuvalık `inactive` taşar; `3` ikinci kez istenemeden çıkarıldığı için `active`'e **hiç çıkamaz**.

Neden saniye ölçmüyoruz? Çünkü bir sistem 10 saniye boyunca hiçbir şey yapmayabilir; oysa önemli olan geçen süre değil, **"bu sayfa yokken belleğe ne kadar baskı bindi?"** sorusudur. Bu yüzden Linux duvar saati yerine bir **hareket sayacı (`age` / `nonresident_age`)** tutar ve her **çıkarmada** ile her **`active`'e terfide** `age` sayacını `1` artırır.

### 2. Gölge defter (`shadow`)

Çıkarılan sayfa (`victim`) bellekten atıldığında kendisi gider ama adı ve o anki `age` değeri (`E`) `shadow` defterine yazılır: `shadow[victim] = age` (ARC'ın hayalet listesine benzer!).

### 3. Geri dönüş mesafesi (`R - E <= len(active)`)

Atılan sayfa ileride geri geldiğinde sayacın yeni değeri `R` olsun. Aradaki fark **`R - E`**, *"bu sayfa yokken `R - E` kez çıkarma/terfi yaşandı"* demektir.

- **Somut örnek:** `active` listesinde `2` sayfa varken sayfa `3`, `E = 2` ile çıkarılmış ve `R = 4` iken geri gelmiş olsun: **`R − E = 4 − 2 = 2 ≤ len(active) (2)`**. Yani `3` yokken sadece `2` sayfa kadar hareket oldu → *"Eğer `active`'deki yeri `3`'e vermiş olsaydık, `3` hiç çıkmayacaktı!"* Linux bunu görür ve `3`'ü doğrudan **`active`** listesine alır.

:::check Hızlı kontrol
q: `active` listesinde `2` sayfa varken gölge defterdeki bir sayfa geri geliyor ve `R - E = 3` çıkıyor. Nereye yerleşir?
- Doğrudan `active` listesine
* `inactive` listesine
- Bellekten tamamen silinir
why: `3 > len(active)` (`2`) olduğu için sayfa yeterince yakın zamanda dönmemiştir; `inactive` listesine girip kendini yeniden kanıtlaması gerekir.
:::

### Semboller ve değişkenler

- **`c`:** Önbellekteki toplam çerçeve sayısı (`len(inactive) + len(active) ≤ c`).
- **`active_max`:** `active` listesinin ulaşabileceği en yüksek çerçeve sayısı (varsayılan `c // 2`); dolduğunda en eski etkin sayfa `inactive`'e düşürülür.
- **`inactive`:** Yeni gelen veya soğumaya bırakılan sayfaların bekleme listesi (`OrderedDict`: baş en eski / ilk kurban, son en yeni).
- **`active`:** Tekrar istenip kendini kanıtlamış sıcak sayfaların listesi (`OrderedDict`: baş en eski / düşürülecek aday, son en yeni).
- **`age` (`nonresident_age`):** Her sayfa çıkarımında ve `active`'e her terfide `1` artan küresel sayaç; sistemdeki bellek baskısını (olay saatini) ölçer.
- **`shadow`:** Gölge defter (`çıkarılan sayfa → çıkarılma anındaki age değeri`). Sayfa RAM'den atılsa bile çıkarılma anını bu modelde bellek dışında saklar.
- **`victim`:** Bellek doluyken `inactive` başından çıkarılan kurban sayfa; adı ve o anki `age` damgası `shadow[victim]` içine yazılır.
- **`p`:** O adımda programın istediği sayfa numarası.
- **`E`:** Sayfanın daha önce bellekten çıkarıldığı andaki `age` damgası (`shadow.pop(p)` ile okunan eski değer).
- **`R`:** Sayfanın belleğe geri döndüğü şimdiki andaki güncel `age` değeri.
- **`R − E`:** Geri dönüş mesafesi — sayfa yokken yaşanan çıkarma/terfi sayısı. `R − E ≤ len(active)` ise sayfa erken atılmıştır ve doğrudan `active`'e alınır.
- **`OrderedDict`:** Hem `inactive` hem `active` listelerinde baş/son sırasını koruyup `O(1)` sürede arama, taşıma ve `popitem(last=False)` çıkarma sağlayan Python sözlüğü.
- **`popitem(last=False)`:** `inactive` veya `active` listesindeki en eski (baştaki) sayfayı `O(1)` sürede çıkarıp `(sayfa, True)` çifti olarak döndürür.

## Elle takip

`c = 4`, `active_max = 2` olan küçük bir önbellekte `1, 2, 1, 2, 3, 4, 5, 3, 4, 5` dizisini izleyelim. Özellikle 8–10. adımlarda `3` ve `5`'in mesafesinin `2 ≤ len(active)` çıktığında nasıl doğrudan `active`'e sıçradığına bakın:

:::stepper linux
refs: 1, 2, 1, 2, 3, 4, 5, 3, 4, 5
frames: 4
active: 2
:::

| Adım | Başvuru | `inactive` | `active` | `shadow` (`sayfa:E`) | `age` | Ne oldu? |
|---|---|---|---|---|---|---|
| 1–2 | 1, 2 | `1 2` | – | – | 0 | soğuk yükleme |
| 3–4 | 1, 2 | – | `1 2` | – | 2 | 2. erişim → `active` |
| 5–6 | 3, 4 | `3 4` | `1 2` | – | 2 | yeni küme `inactive`'de |
| 7 | 5 | `4 5` | `1 2` | `3:2` | 3 | `3` çıktı (`E=2`) |
| 8 | 3 | `5 1` | `2 3` | `4:3` | 5 | `4` çıktı (`E=3`); `3` için `R−E = 4−2 = 2 ≤ 2` → `active`! `1` indi |
| 9 | 4 | `1 4` | `2 3` | `5:5` | 6 | `5` çıktı (`E=5`); `4` için `R−E = 6−3 = 3 > 2` → `inactive` |
| 10 | 5 | `4 2` | `3 5` | `1:6` | 8 | `1` çıktı (`E=6`); `5` için `R−E = 7−5 = 2 ≤ 2` → `active`! `2` indi |

Adım 8'de `3` ve adım 10'da `5`, mesafe `2 ≤ len(active)` olduğu için doğrudan `active`'e girer ve eski `1, 2`'yi aşağı indirir. Adım 9'da `4`'ün mesafesi `3 > 2` çıktığından `inactive`'de bekler. (Tablodaki `age` sütunu adımın **sonundaki** değeri gösterir; `R − E` hesabındaki `R` ise çıkarmadan hemen sonraki, terfiden önceki ara değerdir — örneğin 8. adımda `R = 4`, adım sonu `age = 5`.)

## Iska dalını ve dengelemeyi yazın

> **Not:** `linux2q()` içinde `inactive` ve `active` birer `OrderedDict`'tir (**baş en eski, son en yeni**):
> - `inactive.popitem(last=False)` → en eski elemanı `(victim, _)` olarak çıkarıp döndürür.
> - `shadow.pop(p)` → `p`'nin gölge değerini (`E`) döndürür ve sözlükten siler. (Dikkat: önce `p in shadow` kontrolü yapın; `and` soldan sağa çalıştığı için `p` yoksa `shadow.pop(p)` hiç çağrılmaz!)

`linux2q()` içinde `active` ve `inactive` isabetleri hazır; karşılaştırma yardımcıları (`lru`, `opt`, `arc`) gizli `yardimcilar.py` dosyasındadır. Eksik olan ıska dalı ve `active_max` dengelemesi:

1. **Bellek doluyken çıkarma:** `inactive` doluysa en eskisini (boşsa `active`'in en eskisini) çıkarın; çıkarılma anındaki `age` değerini gölge deftere yazıp `age`'i `1` artırın.
2. **Gölge defter ve yerleştirme:** Sayfa gölge defterdeyse geri dönüş mesafesini (`R − E`) hesaplayın; `len(active)`'i aşmıyorsa doğrudan `active`'e koyup `age`'i `1` artırın, aksi halde `inactive`'e koyun.
3. **Etkin liste dengelemesi (`else:` bloğunun dışında):** `active` boyu `active_max`'ı aştığı sürece `active`'in en eski sayfasını `inactive`'in en yeni ucuna indirin.

:::terminal data-title="Linux" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
linux2q() işlevinde ıska dalını (çıkarma, gölge girdi, geri dönüş mesafesi kuralı) ve active_max dengelemesini yazın.
```python sayfa.py
from collections import OrderedDict


def linux2q(refs, c, active_max=None):
    if active_max is None:
        active_max = c // 2
    inactive = OrderedDict()   # bekleme listesi: baş en eski, son en yeni
    active = OrderedDict()     # sıcak/etkin liste: baş en eski, son en yeni
    shadow = {}                # gölge defter: çıkarılan sayfa -> çıkarma anındaki age (E)
    age = 0                    # çıkarma ve terfi sayacı (bellek baskısı)
    faults = 0                 # toplam sayfa hatası

    for p in refs:
        if p in active:
            # Hazır: active isabeti — en yeni uca taşı
            active.move_to_end(p)
            continue
        if p in inactive:
            # Hazır: inactive isabeti — active'e terfi ettir ve age artır
            del inactive[p]
            active[p] = True
            age += 1
        else:
            faults += 1
            # TODO: doluysa çıkar ve shadow[victim] = age yaz (+ age += 1);
            # geri dönüş mesafesi <= len(active) ise active'e (+ age += 1), değilse inactive'e koy
            pass
        # TODO: len(active) > active_max olduğu sürece active'in en eskisini inactive'e indir
    return faults
```
```python yardimcilar.py hidden
from collections import OrderedDict
import math


def lru(refs, frames):
    cache, faults = OrderedDict(), 0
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
    cache, faults = set(), 0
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


def arc(refs, c):
    T1, T2, B1, B2 = OrderedDict(), OrderedDict(), OrderedDict(), OrderedDict()
    p, faults = 0.0, 0

    def replace(x):
        if T1 and (len(T1) > p or (x in B2 and len(T1) == p)):
            y, _ = T1.popitem(last=False); B1[y] = True
        else:
            y, _ = T2.popitem(last=False); B2[y] = True

    for x in refs:
        if x in T1 or x in T2:
            (T1 if x in T1 else T2).pop(x); T2[x] = True
            continue
        faults += 1
        if x in B1:
            p = min(p + (1 if len(B1) >= len(B2) else len(B2) / len(B1)), c)
            replace(x); B1.pop(x); T2[x] = True
        elif x in B2:
            p = max(p - (1 if len(B2) >= len(B1) else len(B1) / len(B2)), 0)
            replace(x); B2.pop(x); T2[x] = True
        else:
            if len(T1) + len(B1) == c:
                if len(T1) < c:
                    B1.popitem(last=False); replace(x)
                else:
                    T1.popitem(last=False)
            elif len(T1) + len(B1) < c:
                total = len(T1) + len(T2) + len(B1) + len(B2)
                if total >= c:
                    if total == 2 * c:
                        B2.popitem(last=False)
                    replace(x)
            T1[x] = True
    return faults
```
```python kontrol.py hidden
from sayfa import linux2q

tests = [
    ("Soğuk yükleme [1,2,3,4], c=4", [1, 2, 3, 4], 4, 4, "Her yeni sayfa inactive'e girmeli ve hata sayılmalı."),
    ("Çıkarma ve R−E kontrolü [1,2,3,4,1,2,5,3,4], c=4", [1, 2, 3, 4, 1, 2, 5, 3, 4], 4, 7, "shadow[victim] = age ve age - shadow.pop(p) <= len(active) koşulunu denetleyin."),
    ("Etkin liste dengelemesi [1,2,3,4,1,2,3,4,5,3], c=4", [1, 2, 3, 4, 1, 2, 3, 4, 5, 3], 4, 5, "active_max aşılınca active'in en eskisi inactive'e inmeli (while else: dışında!)."),
    ("Evre değişimi, c=10", list(range(1, 6)) * 4 + list(range(100, 107)) * 30, 10, 19, "Gölge kuralı yoksa 215 hata çıkar."),
]
ok = True
for name, refs, c, exp, hint in tests:
    got = linux2q(refs, c)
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
from sayfa import linux2q
from yardimcilar import lru, arc, opt

# 1. Evre değişimi: 1-5 etkin listeye yerleşir, sonra yedi yeni sayfa 30 tur döner.
refs = list(range(1, 6)) * 4 + list(range(100, 107)) * 30
print(f"Evre değişimi: LRU {lru(refs, 10)}, Linux {linux2q(refs, 10)}")

# 2. Tarama: altı sıcak sayfa iki kez okunur, araya 15 tek seferlik sayfa girer (30 tur).
scan, nxt = [], 100
for _ in range(30):
    scan += list(range(1, 7)) * 2 + list(range(nxt, nxt + 15))
    nxt += 15
print(f"Tarama: LRU {lru(scan, 10)}, Linux {linux2q(scan, 10)}, ARC {arc(scan, 10)}, OPT {opt(scan, 10)}")
```
```expect
Evre değişimi: LRU 12, Linux 19
Tarama: LRU 630, Linux 485, ARC 456, OPT 456
```
:::
:::hint İpucu 1
Bellek doluysa `inactive` dolu olduğu sürece `inactive.popitem(last=False)`, değilse `active.popitem(last=False)` ile kurbanı çıkarıp `shadow[victim] = age` yazın ve `age += 1` yapın.
:::

:::hint İpucu 2
`if p in shadow and age - shadow.pop(p) <= len(active):` doğruysa `active[p] = True` ve `age += 1`; değilse `inactive[p] = True`. En sonda `while len(active) > active_max:` döngüsüyle `active`'in en eskisini `inactive`'e indirin.
:::

:::hint Çözüm
```python
        else:
            faults += 1
            if len(inactive) + len(active) == c:
                victim, _ = inactive.popitem(last=False) if inactive else active.popitem(last=False)
                shadow[victim] = age
                age += 1
            if p in shadow and age - shadow.pop(p) <= len(active):
                active[p] = True
                age += 1
            else:
                inactive[p] = True
        # else: bloğunun dışında (inactive isabetinde de çalışır):
        while len(active) > active_max:
            q, _ = active.popitem(last=False)
            inactive[q] = True
```
:::

## Ne gördünüz

- **Evre değişimi:** Kural eksikken yedi yeni sayfa etkin olmayan listenin beş yerine sığmaz (`215` hata). Kuralla geri dönüş mesafesi kısa çıkan sayfalar doğrudan `active`'e geçer ve eski `1–5`'i iter: **`19` hata**. LRU burada daha iyi (`12`), çünkü yedi sayfa on çerçeveye sığar.
- **Tarama:** İki listenin kazancı taramalardadır. Altı sayfalık sıcak küme ile araya giren `15` tek seferlik sayfa arasında LRU **`630`**, Linux'un iki listesi **`485`**, ARC ve OPT **`456`** hata yapar.

## Modelin sınırları

- Yalnız dosya sayfaları var; çekirdeğin koşulundaki anonim sayfa (bir dosyaya bağlı olmayan, örneğin yığın ve öbek belleği) terimleri yok.
- "Fazla büyük" için bir eşik yorumda verilmiyor; burada etkin liste en çok `5` sayfa.
- Saat yerine sıralı listeler kullanılıyor; gölge girdiler hiç silinmiyor.

## Çok kuşaklı LRU

Linux'un daha yeni **Multi-Gen LRU** yaklaşımı, sayfaları benzer yakınlıktaki **kuşaklara** ayırır.[2] Belge bu yapıyı bir üretici-tüketici modeli olarak anlatır: yaşlandırma (*aging*) genç kuşaklar üretir, çıkarma (*eviction*) ise yaşlı kuşakları tüketir. Dosya tanımlayıcısı üzerinden sık erişilen sayfalar katmanlara ayrılır; PID denetleyicisine benzeyen bir geri besleme döngüsü bu katmanlardaki geri dönüşleri izleyerek anonim sayfaların mı dosya sayfalarının mı çıkarılacağına karar verir.

## Deneyin

`ornekler.py` içinde `linux2q(refs, 10)` ve `linux2q(scan, 10)` çağrılarına önce `active_max=2`, sonra `active_max=8` geçirip karşılaştırın: `active` üst sınırı büyüdükçe **evre değişimi** ile **tarama** arasındaki dengenin nasıl kaydığını görün.

## Ne öğrendiniz

- Linux dosya sayfalarını `inactive` ve `active` iki listede tutar; ikinci erişim sayfayı `active` listesine taşır.
- `age` duvar saati yerine çıkarma/terfi sayısını sayarak bellek baskısını ölçer; çıkan sayfanın yerine gölge girdi (`E`) yazılır.
- Geri dönüş mesafesi (`R - E`) `len(active)`'i geçmiyorsa sayfa hemen etkinleşir; böylece yeni bir çalışma kümesi takılıp kalmaz ve taramalarda LRU'dan belirgin biçimde az hata yapılır.

## Kaynaklar

- [1] Linux, `mm/workingset.c` başlık yorumu ([kaynak](https://raw.githubusercontent.com/torvalds/linux/master/mm/workingset.c)): "Double CLOCK lists", "Refaulting inactive pages", "Implementation" bölümleri.
- [2] Linux, Multi-Gen LRU tasarım belgesi ([docs.kernel.org](https://docs.kernel.org/next/mm/multigen_lru.html)): "Workflow overview", "Aging", "Eviction".
