---
title: LeCaR, iki uzmandan öğrenmek
summary: LRU ile LFU arasında rastgele seçen, pişman olduğu seçimden öğrenen bir önbellek: ağırlıkların iş yüküne göre nasıl döndüğünü görün.
time: 30 dk
---
Bazı iş yüklerinde LRU, bazılarında **LFU** (en az kullanılanı çıkaran kural) iyidir; hangisinin iyi olduğu zamanla da değişebilir. Vietri ve arkadaşlarının 2018'de önerdiği **LeCaR**, ikisini "uzman" sayar ve hangisine güveneceğini çalışırken öğrenir. Makalenin deyişiyle bunu bir makine öğrenmesi tekniği olan **pişmanlığı en aza indirme** ile yapar.

## Nasıl çalışır

LeCaR şu kurallarla çalışır:

- İki ağırlık vardır, `w_lru` ve `w_lfu`; başta eşittir ve toplamları hep 1'dir.
- Önbellek doluyken bir sayfa çıkarılacaksa LeCaR, LRU'yu `w_lru` olasılıkla, LFU'yu `w_lfu` olasılıkla seçer; seçilen kural kurbanı belirler.
- Her kuralın bir **geçmişi** vardır: o kuralın çıkardığı sayfaların adları.
- İstenen sayfa önbellekte yoksa ama bir geçmişte varsa, o kuralın çıkarması bir **pişmanlık**tır. O zaman öteki kuralın ağırlığı `exp(λ·r)` ile çarpılır ve ağırlıklar yeniden toplamı 1 olacak şekilde ölçeklenir.
- `r = d^t`: `t`, sayfanın geçmişte geçirdiği süre. Yeni çıkarılmış bir sayfanın geri istenmesi daha büyük pişmanlıktır.
- Önerilen parametreler: öğrenme hızı λ = 0,45, indirim d = 0,005^(1/N); N önbelleğin boyu.

## Elle bir pişmanlık adımı

`N = 10` çerçevede `d = 0,005^(1/10) ≈ 0,589` ve `λ = 0,45` olsun. İki ağırlık `0,50 / 0,50` başlarken bir kuralın çıkardığı sayfa `Δt` adım sonra geri istenirse ağırlıklar şöyle kayar:

:::stepper lecar
frames: 10
lam: 0.45
:::

| Geçmişte geçen süre (`Δt`) | Ödül (`r = d^Δt`) | Çarpan (`e^(λ·r)`) | Yeni ağırlıklar (pişman olunan / öteki) |
|---|---|---|---|
| 1 | 0,589 | 1,303 | 0,434 / 0,566 |
| 2 | 0,347 | 1,169 | 0,461 / 0,539 |
| 5 | 0,071 | 1,032 | 0,492 / 0,508 |
| 10 | 0,005 | 1,002 | 0,499 / 0,501 |

Çıkarıldıktan hemen sonra (`Δt = 1`) geri istenen sayfa ağırlığı güçlü biçimde kaydırır (`0,434 / 0,566`); `Δt = 10` adım sonra dönen sayfa ise neredeyse hiç etkilemez (`0,499 / 0,501`).

## Ağırlık güncellemesini yazın

`lecar()`'da pişmanlık bulunan yer hazır: `name` pişman olunan kural, `other` öteki kural, `when` sayfanın çıkarıldığı an, `t` şu anki zaman. Eksik olan üç adımı yazın:

1. Geçmişte geçen süre `t - when` ve indirim faktörü `d` ile ödülü (`r`) hesaplayın.
2. `w[other]` ağırlığını `λ·r` çarpımının üsteliyle (`math.exp`) çarpın.
3. İki ağırlığın (`w['lru']`, `w['lfu']`) toplamı yine `1` olacak biçimde her ikisini toplamlarına bölün.

İş yükü iki evreden oluşuyor, önbellek 10 çerçeve:

- **Evre 1, LFU'ya uygun:** altı sık sayfa, her birinin arasında bir kez okunan bir sayfa. Sık sayfa 12 başvuruda bir döner; 12 > 10 olduğu için LRU onu dönmeden çıkarır, LFU tutar.
- **Evre 2, LRU'ya uygun:** sekiz sayfalık bir pencere dört kez okunur, sonra yenisine geçilir. LFU eski sık sayfaları tutup pencereye yer bırakmaz, LRU pencereyi tutar.

:::terminal data-title="LeCaR" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
lecar() işlevinde pişmanlık güncellemesini yazın: ödülü (r) hesaplayın, öteki politikanın ağırlığını exp(λ·r) ile çarpın ve ağırlıkları toplamı 1 olacak şekilde yeniden ölçekleyin.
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


def lfu(refs, frames):
    cache, faults = (OrderedDict(), 0)
    for p in refs:
        if p in cache:
            cache[p] += 1
            cache.move_to_end(p)
            continue
        faults += 1
        if len(cache) == frames:
            del cache[min(cache, key=lambda k: cache[k])]
        cache[p] = 1
    return faults


def lecar(refs, n, lam=0.45, seed=1, trace=None):
    rng = random.Random(seed)
    d = 0.005 ** (1 / n)
    w = {'lru': 0.5, 'lfu': 0.5}
    cache = OrderedDict()
    hist = {'lru': OrderedDict(), 'lfu': OrderedDict()}
    cap, faults = (max(1, n // 2), 0)
    for t, q in enumerate(refs):
        if q in cache:
            cache[q] += 1
            cache.move_to_end(q)
        else:
            faults += 1
            freq = 0
            for name, other in (('lru', 'lfu'), ('lfu', 'lru')):
                if q in hist[name]:
                    when, freq = hist[name].pop(q)
                    # TODO: ödülü (r) hesapla, w[other]'ı exp(λ·r) ile çarp ve ağırlıkları yeniden ölçekle (toplam 1)
                    break
            if len(cache) == n:
                action = 'lru' if rng.random() < w['lru'] else 'lfu'
                if action == 'lru':
                    victim = next(iter(cache))
                else:
                    victim = min(cache, key=lambda k: cache[k])
                if len(hist[action]) >= cap:
                    hist[action].popitem(last=False)
                hist[action][victim] = (t, cache.pop(victim))
            cache[q] = freq + 1
        if trace is not None:
            trace.append(w['lru'])
    return faults
```
```python ornekler.py
from sayfa import lru, lfu, lecar

hot = list(range(1, 7))
refs, new = hot * 3, 10000
for i in range(60 * 6):
    refs += [hot[i % 6], new]
    new += 1
phase1 = len(refs)
for w in range(30):
    refs += [50000 + w * 8 + j for j in range(8)] * 4
trace = []
total = lecar(refs, 10, trace=trace)
print(f"LRU {lru(refs, 10)}, LFU {lfu(refs, 10)}, LeCaR {total}")
print(f"w_lru evre 1 sonunda {trace[phase1 - 1]:.2f}, evre 2 sonunda {trace[-1]:.2f}")
```
```expect
LRU 961, LFU 1326, LeCaR 810
w_lru evre 1 sonunda 0.01, evre 2 sonunda 0.94
```
:::
:::hint İpucu 1
Geçmişte geçen süre `t - when` olduğuna göre ödül `d` üssü bu süredir. Öteki kuralın anahtarı hazır: `other`.
:::

:::hint İpucu 2
Önce `w[other] *= math.exp(lam * r)` yapın; ardından toplamı `w['lru'] + w['lfu']` olarak alıp iki ağırlığı da bu toplama bölerek yeniden ölçekleyin.
:::

:::hint Çözüm
```python
r = d ** (t - when)
w[other] *= math.exp(lam * r)
w['lru'], w['lfu'] = (w['lru'] / (w['lru'] + w['lfu']), w['lfu'] / (w['lru'] + w['lfu']))
```
:::

## Ne gördünüz

Güncelleme eksikken ağırlıklar 0,50'de kalır: LeCaR iki kural arasında yazı tura atar ve 1063 hata yapar. Güncellemeyle:

- Evre 1'in sonunda `w_lru` 0,01'e iner: LRU'nun çıkardığı sık sayfalar hemen geri istendi, LeCaR LFU'ya güvenmeyi öğrendi.
- Evre 2'nin sonunda `w_lru` 0,94'e çıkar: bu kez LFU'nun çıkardığı pencere sayfaları geri istendi.
- Toplamda LeCaR 810 hata yapar: LRU'dan (961) de LFU'dan (1326) da az.

## Deneyin

LeCaR seçimini rastgele yapar; `ornekler.py`'deki `lecar(refs, 10, trace=trace)` çağrısına `seed=2` ekleyip yeniden çalıştırın. Toplam değişir: bu sayfayı hazırlarken beş tohumda 768 ile 1070 arasında oynadı. Tek bir çalıştırmaya bakarak iki algoritmayı karşılaştırmak bu yüzden yanıltıcı olabilir.

## Makalenin açık bıraktıkları

Bu sayfadaki `lecar()` makalenin algoritmasını izler; makalenin söylemediği yerlerde şu seçimler yapıldı:

- Makale geçmişin önbellekteki girdi sayısı kadar olduğunu söyler; burada her kuralın geçmişi N/2 girdi tutar.
- LFU'da çıkarılan sayfanın sıklığı geçmişte saklanır, sayfa geri gelirse kaldığı yerden sürer. Sıfırlanırsa geri gelen sık sayfa en düşük sıklıkla girer, LFU onu hemen yine çıkarır ve evre 1'de öğrenme bozulur.
- Eşit sıklıkta en eski başvurulan çıkar.

## Ne öğrendiniz

- LeCaR iki kuralı uzman sayar ve kurbanı ağırlıklarına göre rastgele seçtiği kurala bıraktırır.
- Bir kuralın çıkardığı sayfa geri istenince öteki kuralın ağırlığı artar.
- Ağırlıklar iş yükü değiştikçe döner; rastgelelik yüzünden sonuç çalıştırmadan çalıştırmaya değişir.

## Kaynaklar

- G. Vietri, L. V. Rodriguez, W. A. Martinez, S. Lyons, J. Liu, R. Rangaswami, M. Zhao, G. Narasimhan, "Driving Cache Replacement with ML-based LeCaR", USENIX HotStorage '18, Algoritma 1 ve 2; [USENIX PDF](https://files.usenix.org/s3fs-public/cdn/hotstorage18-paper-vietri.pdf).
