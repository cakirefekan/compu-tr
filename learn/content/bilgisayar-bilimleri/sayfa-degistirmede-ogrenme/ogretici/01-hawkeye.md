---
title: Belady'yi taklit etmek, Hawkeye
summary: Geçmişte OPT ne yapardı diye hesaplayıp, sayfayı isteyen komuttan bunu öğrenen bir önbellek: bir kez kullanılıp geçen sayfaları tanıyıp sık kümeyi koruyun.
time: 30 dk
---
OPT geleceği bilmeyi ister. Jain ve Lin'in Hawkeye'ı bunu tersinden kurar: geçmiş başvurular için OPT'nin ne yapacağı, sayfa yeniden kullanıldığı anda hesaplanabilir. Hawkeye bu "geçmişteki OPT kararlarından" bir öngörücü eğitir ve yeni sayfanın tutulmaya değer olup olmadığını onunla tahmin eder.[1]

## Üç parça

Makalenin 3. bölümüne göre:

- **OPTgen:** geçmişte, önbelleğin 8 katı uzunluğunda bir pencere tutar. Bir sayfa yeniden istenince, onun önceki kullanımından bu yana geçen sürenin her anında önbellekte kaç sayfanın "yaşadığına" bakar. Hiçbir anda önbellek dolu değilse OPT bu sayfayı tutardı: **OPT isabeti**. Dolu bir an varsa OPT onu tutamazdı: **ıska**.
- **Öngörücü:** sayfayı isteyen komutun (işlemcide yükleme komutunun adresi, PC) 3 bitlik bir sayacıdır. OPT isabetinde son komut olumlu, ıskada olumsuz eğitilir. Sayacın en yüksek biti 1 ise o komutun sayfaları **dost**, değilse **düşman** sayılır.
- **Değiştirme (Tablo 1):** her satırın bir yaşı (RRIP) vardır.
  - Düşman sayfa 7 yaşıyla girer: ilk çıkacaklardandır.
  - Dost sayfa 0 yaşıyla girer ve öteki dost satırlar bir yaşlanır.
  - Çıkarılacak sayfa önce 7 yaşındakilerden, yoksa en yaşlı dosttan seçilir.

Makaleye göre aynı komuttan gelen yüklemeler OPT altında büyük ölçüde aynı davranır: SPEC2006'da bu oran ortalama %90,4'tür. Hawkeye'ın komuta bakmasının nedeni budur.

## Eğitimi yazın

`hawkeye()`'da OPTgen ve değiştirme hazır. Eksik olan, OPTgen'in kararıyla `counter` sözlüğündeki 3 bitlik sayacı eğitmektir. `pc0`, sayfayı en son isteyen komuttur; sözlükte yoksa başlangıç değeri `4` alınır:

1. **OPT isabeti:** `pc0`'ın sayacını `1` artırın; üst sınır `7`.
2. **OPT ıskası:** `pc0`'ın sayacını `1` azaltın; alt sınır `0`.

İş yükü: komut 1 altı sayfalık bir döngüyü okur; her okumasının ardından komut 2 önbelleğe sığmayan on altı sayfalık bir döngüden iki sayfa getirir. Önbellek 8 çerçeve.

:::terminal data-title="Hawkeye" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
hawkeye() işlevinde öngörücünün eğitimini yazın: OPTgen bir isabet bulunca son komutun sayacını bir artırın, ıska bulunca bir azaltın.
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


def hawkeye(refs, pcs, c, trace=None):
    W = 8 * c
    occ = deque()
    last = {}
    counter = {}
    cache = OrderedDict()
    faults = 0
    for t, (x, pc) in enumerate(zip(refs, pcs)):
        occ.append(0)
        if len(occ) > W:
            occ.popleft()
        if x in last:
            t0, pc0 = last[x]
            start = len(occ) - 1 - (t - t0)
            if start >= 0:
                if all((occ[j] < c for j in range(start, len(occ) - 1))):
                    for j in range(start, len(occ) - 1):
                        occ[j] += 1
                    pass  # TODO: OPT isabeti: son komutun sayacını bir artır (en çok 7)
                else:
                    pass  # TODO: OPT ıskası: son komutun sayacını bir azalt (en az 0)
        last[x] = (t, pc)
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
```python ornekler.py
from sayfa import lru, opt, hawkeye

refs, pcs = [], []
for i in range(600):
    refs.append(i % 6 + 1)          # komut 1: altı sayfalık bir döngü
    pcs.append(1)
    for k in range(2):
        refs.append(100 + (2 * i + k) % 16)  # komut 2: sığmayan on altı sayfalık döngü
        pcs.append(2)
print(f"LRU {lru(refs, 8)}, Hawkeye {hawkeye(refs, pcs, 8)}, OPT {opt(refs, 8)}")
```
```expect
LRU 1800, Hawkeye 1212, OPT 1127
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

- Döngü ve araya giren sayfalar birlikte 8 çerçeveye sığmadığı için LRU ve ARC her başvuruda hata yapar (1800).
- OPTgen eğitimi olmadan yalnız çıkarma sırasındaki azaltma çalışır; iki komutun da sayacı 0'a (düşman / RRIP 7) iner ve Hawkeye onları ayırt edemez (1793 hata).
- Yalnız OPT isabeti yazılırsa komut 2'nin sığmayan döngüsü ıska eğitimi almaz (1332 hata).
- İki dal birlikte yazılınca komut 1 OPT isabetleri alıp dost kalır (sayaç 7), komut 2'nin sayfaları OPT ıskalarıyla düşman olur (sayaç 0); Hawkeye 1212 hataya iner. OPT ikinci döngünün bir bölümünü de tutarak 1127 hata yapar.

Makalenin kendi sonuçları SPEC2006 üzerindedir: tek çekirdekte LRU'ya göre ıska %17,0 azalır ve %8,4 hızlanma elde edilir. OPTgen, OPT'nin geçmiş kararlarını %99 doğrulukla kurar; öngörücü OPT'nin gelecek kararlarını %81 doğrulukla tahmin eder.

## Sadeleştirmenin sınırları

Bu benzetim makalenin mekanizmasını izler ama küçültür:

- Tek bir küme var. Makalede her kümenin ayrı bir doluluk vektörü vardır ve yalnız 64 rastgele küme örneklenir.
- Sayaçların adımı ve başlangıç değeri makalede yok. Burada bir artıp bir azalıyor, 4'ten başlıyor.
- Pencere dışına düşen yeniden kullanım eğitilmiyor.

## Mockingjay: evet-hayır yerine "ne zaman"

Aynı ekibin Mockingjay'i (2022), ikili "dost/düşman" kararının yerine her satırın **yeniden kullanım mesafesini** öğrenir ve tahmini en uzak olanı çıkarır. Makale ikili sınıflamanın iki zayıflığını gösterir: küçük bir hata sınıfı tersine çevirir, aynı sınıftakiler arasında da LRU'ya dönülür. Makalenin tablosuna göre tek çekirdekte LRU'ya göre IPC (saat döngüsü başına komut) kazancı Hawkeye için %4,5, Mockingjay için %5,7, Belady'nin MIN'i için %6,0'dır.[2]

## Ne öğrendiniz

- OPT'nin geçmişteki kararı, sayfa yeniden kullanıldığında hesaplanabilir; bu bir öğrenme etiketidir.
- Hawkeye bu etiketlerden, sayfayı isteyen komut başına bir sayaç öğrenir.
- Dost ve düşman tahmini, satırın hangi yaşla gireceğini belirler; düşmanlar önce çıkar.

## Kaynaklar

- [1] Jain, A., Lin, C., "Back to the Future: Leveraging Belady's Algorithm for Improved Cache Replacement", ISCA 2016, §3.1–3.4, Tablo 1, §4.2–4.3.
- [2] Shah, I., Jain, A., Lin, C., "Effective Mimicry of Belady's MIN Policy", IEEE HPCA 2022, Tablo I, §I, §IV-B.
