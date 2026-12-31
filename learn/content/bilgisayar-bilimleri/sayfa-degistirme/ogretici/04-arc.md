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

## Durum I'i yazın

`arc()` makalenin 4. şeklini birebir izler. Eksik olan Durum I'in iki satırı: sayfayı bulunduğu listeden (`T1` ya da `T2`) çıkarın, sonra `T2[x] = True` ile T2'nin en yeni ucuna koyun. Listeler `OrderedDict`; sonları en yeni.

İş yükü: dört sayfalık sıcak bir küme (1, 2, 3, 4) üç kez okunur, sonra 12 yeni sayfa bir kez taranır, sonra sıcak küme yine üç kez okunur. Önbellek 6 çerçeve.

:::terminal data-title="ARC" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
arc() işlevinde Durum I'i yazın: isabet eden sayfayı bulunduğu listeden çıkarıp T2'nin en yeni ucuna koyun.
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
            # TODO: Durum I (isabet): sayfayı bulunduğu listeden çıkarıp T2'nin en yeni ucuna koy
            pass
            continue
        faults += 1
        if x in B1:
            p = min(p + (1 if len(B1) >= len(B2) else len(B2) / len(B1)), c)
            replace(x)
            B1.pop(x)
            T2[x] = True
        elif x in B2:
            p = max(p - (1 if len(B2) >= len(B1) else len(B1) / len(B2)), 0)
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

hot = [1, 2, 3, 4]
refs = hot * 3 + list(range(100, 112)) + hot * 3
print(f"LRU {lru(refs, 6)}, ARC {arc(refs, 6)}, OPT {opt(refs, 6)}")
```
```expect
LRU 20, ARC 16, OPT 16
```
:::

## Ne gördünüz

Durum I eksikken ARC'ın sonucu LRU'nunkiyle aynıdır, 20 hata: hiçbir sayfa T2'ye geçmez, tarama sıcak kümeyi T1'den siler. Durum I'i yazınca ARC 16 hataya iner; bu iş yükünde OPT de 16 hata yapar.

Fark şuradan gelir: sıcak sayfalar ikinci okunuşta T2'ye geçer. Taramanın sayfaları yalnız bir kez okunduğu için T1'de kalır ve birbirlerini çıkarır; T2'deki sıcak küme yerinde durur. LRU'da ise tek bir sıra vardır ve tarama onu baştan sona yeniler.

## Ne öğrendiniz

- ARC bir kez ve iki kez görülen sayfaları ayrı listelerde tutar.
- Çıkarılan sayfaların adlarını tutan hayalet listeler, iki listenin dengesini (p) ayarlamaya yarar.
- Bir kez okunan sayfalar sık kullanılanları çıkaramadığı için ARC taramaya dayanır.

## Kaynaklar

- N. Megiddo, D. S. Modha, "ARC: A Self-Tuning, Low Overhead Replacement Cache", USENIX FAST '03, Şekil 4; [USENIX PDF](https://www.usenix.org/legacy/events/fast03/tech/full_papers/megiddo/megiddo.pdf).
