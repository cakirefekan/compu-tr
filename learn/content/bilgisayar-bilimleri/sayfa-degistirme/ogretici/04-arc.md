---
title: ARC, yakınlık ile sıklığı dengelemek
summary: Bir kez görülenler ve en az iki kez görülenler için iki liste, çıkarılanların adlarını tutan iki geçmiş: ARC'ın taramaya nasıl dayandığını görün.
time: 30 dk
---
LRU'nun bir zayıflığı var: bir kez okunup bir daha hiç kullanılmayacak sayfalar (bir dosyanın baştan sona taranması gibi) belleği doldurur ve sık kullanılan sayfaları çıkarır. Megiddo ve Modha'nın 2003'te önerdiği **ARC**, sayfaları yakınlığa ve sıklığa göre iki listeye ayırır ve aralarındaki dengeyi kendisi ayarlar.

## Dört liste ve bir hedef

ARC, c çerçeveli bir önbellek için makalenin 4. şeklindeki düzeni kullanır:

- **T1:** yakın zamanda yalnız bir kez görülen sayfalar (önbellekte).
- **T2:** yakın zamanda en az iki kez görülen sayfalar (önbellekte).
- **B1, B2:** T1'den ve T2'den çıkarılmış sayfaların yalnız adları (önbellekte değil). Bunlar bir "hayalet" geçmiştir.
- **p:** T1'in hedef boyu. Hayalet listelerden birinde bulunan bir sayfa istenince ARC bunu "o listeyi kısa tuttum" diye okur ve p'yi o yöne kaydırır.

Her başvuruda dört durumdan biri olur:

1. **Durum I:** sayfa T1'de ya da T2'de: isabet. Sayfa T2'nin en yeni ucuna taşınır. İkinci kez görülen sayfa böylece "sık" listesine geçer.
2. **Durum II:** sayfa B1'de: T1 kısa kalmış, p büyür; sayfa T2'ye girer.
3. **Durum III:** sayfa B2'de: T2 kısa kalmış, p küçülür; sayfa T2'ye girer.
4. **Durum IV:** sayfa hiçbir yerde yok: yeni sayfa T1'e girer; gerekiyorsa listelerden biri kısaltılır.

## p'yi uyarlamayı yazın

`arc()` makalenin 4. şeklini izler; Durum I (isabette sayfayı T2'nin en yeni ucuna taşıma) hazır. Eksik olan, hayalet listelerdeki iki isabette hedef boy `p`'nin güncellenmesi:

- **Durum II (`x in B1`):** T1 kısa kalmış, `p` büyür. Adım boyu, `len(B1) >= len(B2)` ise `1`, değilse `len(B2) / len(B1)` olur. `p` bu adım kadar artırılır, ama `c`'yi geçemez (`min`).
- **Durum III (`x in B2`):** T2 kısa kalmış, `p` küçülür. Adım boyu, `len(B2) >= len(B1)` ise `1`, değilse `len(B1) / len(B2)` olur. `p` bu adım kadar azaltılır, ama `0`'ın altına inemez (`max`).

İş yükü üç bölümden oluşur (önbellek 6 çerçeve):

1. Dört sayfalık bir sıcak küme (1–4) üç kez okunur (`T2`'ye yerleşir).
2. Ardından iki farklı altı sayfalık döngü (20–25 ve 30–35) üçer kez okunur; bunlar `B1`'de isabet edip `p`'yi büyütür.
3. Son olarak yeni bir dört sayfalık sıcak küme (40–43) ile her biri on yeni sayfadan oluşan beş tarama arka arkaya gelir; taramalarda `B2` isabetleri `p`'yi küçültüp sıcak kümeyi korur.

:::terminal data-title="ARC" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
arc() işlevinde Durum II ve Durum III'teki p güncellemesini yazın: B1 isabetinde p'yi c'ye kadar artırın, B2 isabetinde 0'a kadar azaltın.
```python sayfa.py
from collections import OrderedDict, deque
import math, random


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


def arc(refs, c):
    T1, T2, B1, B2 = (OrderedDict(), OrderedDict(), OrderedDict(), OrderedDict())
    p, faults = (0.0, 0)

    def replace(x):
        nonlocal T1, T2
        if T1 and (len(T1) > p or (x in B2 and len(T1) == p)):
            y, _ = T1.popitem(last=False)
            B1[y] = True
        else:
            y, _ = T2.popitem(last=False)
            B2[y] = True
    for x in refs:
        if x in T1 or x in T2:
            (T1 if x in T1 else T2).pop(x)
            T2[x] = True
            continue
        faults += 1
        if x in B1:
            # TODO: Durum II (B1 isabeti): p'yi c'yi geçmeyecek şekilde artır
            replace(x)
            B1.pop(x)
            T2[x] = True
        elif x in B2:
            # TODO: Durum III (B2 isabeti): p'yi 0'ın altına inmeyecek şekilde azalt
            replace(x)
            B2.pop(x)
            T2[x] = True
        else:
            if len(T1) + len(B1) == c:
                if len(T1) < c:
                    B1.popitem(last=False)
                    replace(x)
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
```python ornekler.py
from sayfa import lru, opt, arc

hot = [40, 41, 42, 43]
refs = [1, 2, 3, 4] * 3 + list(range(20, 26)) * 3 + list(range(30, 36)) * 3 + hot * 3
for s in range(1, 6):
    refs += list(range(s * 100, s * 100 + 10)) + hot * 3
print(f"LRU {lru(refs, 6)}, ARC {arc(refs, 6)}, OPT {opt(refs, 6)}")
```
```expect
LRU 90, ARC 80, OPT 70
```
:::

## Ne gördünüz

| Durum | Hata |
|---|---|
| LRU | 90 |
| ARC (`p` hiç uyarlanmıyor) | 86 |
| ARC (yalnız Durum II yazılı) | 135 |
| ARC (Durum II ve III yazılı) | 80 |
| OPT | 70 |

- İki güncelleme de eksikken `p` baştan sona `0`'da kalır: 86 hata.
- Yalnız Durum II yazılırsa `B1` isabetleri `p`'yi `6`'ya çıkarır ama `B2` isabetleri geri indirmeyince taramalar `T2`'deki sıcak kümeyi siler: 135 hata, LRU'dan bile kötü.
- İkisi birlikte yazılınca `p`, altı sayfalık döngülerde `6`'ya çıkar, taramalarda `1`'e iner; `40..43` sıcak kümesi `T2`'de korunur ve ARC 80 hataya düşer (LRU 90, OPT 70).

## Ne öğrendiniz

- ARC bir kez ve iki kez görülen sayfaları ayrı listelerde tutar.
- Çıkarılan sayfaların adlarını tutan hayalet listeler, iki listenin dengesini (p) ayarlamaya yarar.
- Bir kez okunan sayfalar sık kullanılanları çıkaramadığı için ARC taramaya dayanır.

## Kaynaklar

- N. Megiddo, D. S. Modha, "ARC: A Self-Tuning, Low Overhead Replacement Cache", USENIX FAST '03, Şekil 4; [USENIX PDF](https://www.usenix.org/legacy/events/fast03/tech/full_papers/megiddo/megiddo.pdf).
