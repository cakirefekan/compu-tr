---
title: Linux'ta iki liste ve geri dönüş mesafesi
summary: Linux'un dosya sayfaları için tuttuğu etkin ve etkin olmayan listeleri, çıkan sayfanın gölge girdisini ve geri dönüş mesafesini kendiniz kurun.
time: 25 dk
---
Gerçek bir çekirdek önceki eğitimdeki algoritmaların hiçbirini olduğu gibi kullanmaz. Linux'un `mm/workingset.c` dosyasının başındaki yorum, dosya sayfaları için nasıl karar verdiğini anlatır. Bu öğreticide onun sadeleştirilmiş bir modelini önce elle takip edecek, sonra kuracaksınız.[1]

## İki liste

Linux çekirdeği dosya sayfalarını şu kurallarla yönetir:

- Her bellek düğümünde (NUMA düğümü) dosya sayfaları için iki saat listesi vardır: **etkin olmayan** (inactive) ve **etkin** (active).
- Yeni sayfa etkin olmayan listenin en yeni ucundan girer; geri kazanım en eski ucundan yapılır.
- Etkin olmayan listedeyken birden çok erişilen sayfa etkin listeye geçer.
- Etkin liste fazla büyürse sonundaki sayfalar etkin olmayan listeye iner.

Bir kez okunup bırakılan sayfalar etkin olmayan listede kalır ve oradan çıkar; sık kullanılanlar etkin listede korunur. Bu, ARC'ın iki listesine benzer bir taramaya dayanıklılık sağlar.

## Gölge girdi ve geri dönüş mesafesi

İki listenin bir sorunu var: yeni bir çalışma kümesi etkin olmayan listeye sığmazsa, sayfaları ikinci kez erişilemeden çıkar ve etkin listeye hiç geçemez. Linux bunu şöyle çözer:

- Her çıkarma ve her etkinleştirme bir sayacı bir artırır (`nonresident_age`).
- Çıkan sayfanın boşalan yerine sayacın o anki değeri (E) yazılır: **gölge girdi**.
- Sayfa geri gelince sayaç R ise, aradaki fark **geri dönüş mesafesi**dir: R − E.
- Bu mesafe etkin listenin boyunu geçmiyorsa sayfa, etkin listenin yeri kendisine verilseydi önbellekte kalabilirdi. Linux onu hemen etkin listeye alır. Dosya sayfaları için etkinleştirme koşulu (anonim sayfa terimleri olmadan): R − E ≤ etkin liste.

## Elle takip

`c = 4`, `active_max = 2` olan küçük bir önbellekte `1, 2, 1, 2, 3, 4, 5, 3, 4, 5` dizisini izleyelim:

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

Adım 8'de `3` ve adım 10'da `5`, mesafe `2 ≤ len(active)` olduğu için doğrudan `active`'e girer ve eski `1, 2`'yi aşağı indirir. Adım 9'da `4`'ün mesafesi `3 > 2` çıktığından `inactive`'de bekler.

## Iska dalını ve dengelemeyi yazın

`linux2q()`'da `active` ve `inactive` isabetleri hazır (`OrderedDict`'te son en yeni, baş en eski uçtur). Eksik olan ıska (`else:`) dalı ve etkin liste dengelemesi:

1. **Bellek doluysa (`len(inactive) + len(active) == c`):** `inactive` doluysa en eskisini (`popitem(last=False)`), değilse `active`'in en eskisini çıkarın; `shadow[victim] = age` yazıp `age`'i `1` artırın.
2. **Gölge girdi denetimi:** `p` sayfası `shadow`'daysa gölge değerini (`E`) `.pop(p)` ile okuyup silin. `age - E <= len(active)` ise sayfayı doğrudan `active`'e koyup `age`'i `1` artırın; değilse `inactive`'e koyun.
3. **Etkin liste dengelemesi:** `len(active) > active_max` olduğu sürece `active`'in en eskisini çıkarıp `inactive`'in sonuna ekleyin.

:::terminal data-title="Linux" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
linux2q() işlevinde ıska dalını (çıkarma, gölge girdi, geri dönüş mesafesi kuralı) ve active_max dengelemesini yazın.
```python sayfa.py
from collections import OrderedDict, deque
import math, random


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
            cache.discard(max(sorted(cache), key=next_use))   # eşitlikte küçük numara: sonuç her seferinde aynı
        cache.add(p)
    return faults


def arc(refs, c):
    T1, T2, B1, B2 = OrderedDict(), OrderedDict(), OrderedDict(), OrderedDict()   # sonda MRU, başta LRU
    p, faults = 0.0, 0

    def replace(x):
        nonlocal T1, T2
        if T1 and (len(T1) > p or (x in B2 and len(T1) == p)):
            y, _ = T1.popitem(last=False); B1[y] = True
        else:
            y, _ = T2.popitem(last=False); B2[y] = True

    for x in refs:
        if x in T1 or x in T2:                                   # Durum I: isabet
            (T1 if x in T1 else T2).pop(x); T2[x] = True
            continue
        faults += 1
        if x in B1:                                              # Durum II
            p = min(p + (1 if len(B1) >= len(B2) else len(B2) / len(B1)), c)
            replace(x); B1.pop(x); T2[x] = True
        elif x in B2:                                            # Durum III
            p = max(p - (1 if len(B2) >= len(B1) else len(B1) / len(B2)), 0)
            replace(x); B2.pop(x); T2[x] = True
        else:                                                    # Durum IV
            if len(T1) + len(B1) == c:                           # A
                if len(T1) < c:
                    B1.popitem(last=False); replace(x)
                else:
                    T1.popitem(last=False)
            elif len(T1) + len(B1) < c:                          # B
                total = len(T1) + len(T2) + len(B1) + len(B2)
                if total >= c:
                    if total == 2 * c:
                        B2.popitem(last=False)
                    replace(x)
            T1[x] = True
    return faults


def linux2q(refs, c, active_max=None):
    if active_max is None:
        active_max = c // 2
    inactive, active, shadow = (OrderedDict(), OrderedDict(), {})
    age, faults = (0, 0)
    for p in refs:
        if p in active:
            active.move_to_end(p)
            continue
        if p in inactive:
            del inactive[p]
            active[p] = True
            age += 1
        else:
            faults += 1
            # TODO: doluysa çıkar ve gölge girdi yaz; p'nin geri dönüş mesafesi <= len(active) ise active'e, değilse inactive'e koy;
            # sonra len(active) > active_max olduğu sürece active'in en eskisini inactive'e indir
            pass
    return faults
```
```python ornekler.py
from sayfa import lru, arc, opt, linux2q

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
if len(inactive) + len(active) == c:
    victim, _ = inactive.popitem(last=False) if inactive else active.popitem(last=False)
    shadow[victim] = age
    age += 1
if p in shadow and age - shadow.pop(p) <= len(active):
    active[p] = True
    age += 1
else:
    inactive[p] = True
while len(active) > active_max:
    q, _ = active.popitem(last=False)
    inactive[q] = True
```
:::

## Ne gördünüz

- **Evre değişimi:** Kural eksikken yedi yeni sayfa etkin olmayan listenin beş yerine sığmaz (215 hata). Kuralla geri dönüş mesafesi kısa çıkan sayfalar doğrudan `active`'e geçer ve eski `1–5`'i iter: **19 hata**. LRU burada daha iyi (`12`), çünkü yedi sayfa on çerçeveye sığar.
- **Tarama:** İki listenin kazancı taramalardadır. Altı sayfalık sıcak küme ile araya giren 15 tek seferlik sayfa arasında LRU **630**, Linux'un iki listesi **485**, ARC ve OPT **456** hata yapar.

## Modelin sınırları

- Yalnız dosya sayfaları var; çekirdeğin koşulundaki anonim sayfa (bir dosyaya bağlı olmayan, örneğin yığın ve öbek belleği) terimleri yok.
- "Fazla büyük" için bir eşik yorumda verilmiyor; burada etkin liste en çok 5 sayfa.
- Saat yerine sıralı listeler kullanılıyor; gölge girdiler hiç silinmiyor.

## Çok kuşaklı LRU

Linux'un daha yeni Multi-Gen LRU'su, sayfaları benzer yakınlıktaki **kuşaklara** ayırır.[2] Yaşlandırma (aging) genç kuşaklar üretir; çıkarma (eviction) yaşlı kuşakları tüketir. Belge ikisini bir üretici-tüketici modeli olarak anlatır. Dosya tanımlayıcısıyla birçok kez erişilen sayfalar katmanlara ayrılır. PID denetleyicisine benzer bir geri besleme döngüsü, katmanlardaki geri dönüşleri izleyerek anonim sayfaların mı dosya sayfalarının mı çıkarılacağına karar verir.

## Ne öğrendiniz

- Linux dosya sayfalarını etkin ve etkin olmayan iki listede tutar; ikinci erişim sayfayı etkin listeye taşır.
- Çıkan sayfanın yerine bir sayaç değeri, gölge girdi, yazılır.
- Geri dönüş mesafesi etkin listeyi geçmiyorsa sayfa hemen etkinleşir; böylece yeni bir çalışma kümesi takılıp kalmaz ve taramalarda LRU'dan belirgin biçimde az hata yapılır.

## Kaynaklar

- [1] Linux, `mm/workingset.c` başlık yorumu ([kaynak](https://raw.githubusercontent.com/torvalds/linux/master/mm/workingset.c)): "Double CLOCK lists", "Refaulting inactive pages", "Implementation" bölümleri.
- [2] Linux, Multi-Gen LRU tasarım belgesi ([docs.kernel.org](https://docs.kernel.org/next/mm/multigen_lru.html)): "Workflow overview", "Aging", "Eviction".
