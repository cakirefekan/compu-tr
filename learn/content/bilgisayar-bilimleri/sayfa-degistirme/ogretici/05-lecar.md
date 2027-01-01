---
title: LeCaR, iki uzmandan öğrenmek
summary: LRU ile LFU arasında rastgele seçen, pişman olduğu seçimden öğrenen bir önbellek: ağırlıkların iş yüküne göre nasıl döndüğünü görün.
time: 30 dk
---
## Tek bir kural neden hep kazanamaz?

Önceki öğreticide **ARC**, yakınlık ile sıklığı tek bir önbelleği iki bölmeye ayırarak ve elle tasarlanmış kurallarla dengelemişti. Farklı bir yaklaşım da iki basit sabit kuralı — **LRU** (en uzun süredir kullanılmayanı çıkarır) ve **LFU** (*least frequently used* — en az sıklıkla kullanılanı çıkarır) — ayrı ayrı tutmaktır. İki kural arasındaki yarış iş yüküne göre tersine döner:

- **Sık küme + araya giren çöpler:** `10` çerçevede `6` sık sayfa her `12` adımda bir dönerse (`12 > 10`), LRU sık sayfaları dönemeden atar; **LFU** kazanır.
- **Pencere değişimi (yeni evre):** Program tamamen yeni bir `8` sayfalık kümeye geçtiğinde, LFU eski sık sayfaların yüksek sayaçlarına aşık olup yeni kümeye yer açmaz; **LRU** kazanır.

Vietri ve arkadaşlarının 2018'de önerdiği **LeCaR**, "hangisini seçmeliyim?" sorusunu baştan sabit yanıtlamak yerine iki kuralı **iki danışman (uzman)** gibi yan yana çalıştırır ve hangisinin sözünü dinleyeceğini çalışırken öğrenir.

## İki danışman ve pişmanlık defteri

Zihninizde üç küçük adım olarak kurun:

### 1. İki danışman ve rastgele seçim

- **Güven ağırlıkları (`w['lru']` ve `w['lfu']`):** İki danışmana duyduğunuz güven yüzdesi. İkisi de `%50` (`0.5 / 0.5`) ile başlar ve toplamları **her zaman `1`** kalır.
- **Kurban seçimi:** Bellek dolduğunda yazı tura atarsınız — ama hileli bir parayla: `rng.random()` her seferinde `0.0` ile `1.0` arasında rastgele bir ondalık sayı üretir ve bu sayı `w['lru']` eşiğiyle karşılaştırılır (`rng.random() < w['lru']`).

```text
0.0 ──────────────────── 0.70 ───────── 1.0
  LRU seçilir (%70)            LFU (%30)
```

Sayı `0.70`'in altına düşerse (örneğin `0.42 < 0.70`) **LRU**, üstüne çıkarsa (örneğin `0.85 ≥ 0.70`) **LFU** seçilir.

:::check Hızlı kontrol
q: `w['lru'] = 0.70` iken `rng.random()` **`0.82`** üretirse kurbanı kim seçer?
- LRU
* LFU
- İkisi de yarı yarıya
why: `0.82 < 0.70` yanlış (`False`) olduğundan `else` dalı çalışır ve LFU seçilir.
:::

### 2. Pişmanlık defteri ve unutma katsayısı

- **Pişmanlık defterleri (`hist['lru']`, `hist['lfu']`):** Her danışmanın kovduğu sayfaların adını ve kovulma zamanını (`when`) ayrı bir deftere not edersiniz.
- Şimdi kritik an: bir sayfa istendiğinde RAM'de yoksa ama **`hist['lru']` defterindeyse**, LRU'nun onu erken kovduğu ortaya çıkar — buna **pişmanlık** denir.

**Formülün özeti:**

- `r = d ** (t - when)` — sayfa kovulduktan ne kadar çabuk geri dönerse `r` o kadar büyük olur (`d = 0.005 ** (1 / N)`, `N` adımda `0.005`'e erir).
- `w[other] *= math.exp(lam * r)` — hata yapmayan **rakip** danışmanın ağırlığı büyütülür.
- Toplam `1` kalsın diye iki ağırlık da güncel toplamlarına bölünür.

### 3. Tasarımın "Neden?"i

1. **Neden hep büyük ağırlıklı danışmanı değil de *rastgele* seçiyoruz?**
   - **Aradaki karışımı kurabilmek (ya hep ya hiç değil):** Gerçek programlar çoğu zaman ne saf LRU ne saf LFU'dur — örneğin %70 LRU + %30 LFU karışımı gerekebilir. "Büyük ağırlıklı olan kazansın" kuralı ya %100 LRU ya %100 LFU seçer; aradaki oranı hiç üretemez. Olasılıksal seçimde `w['lru'] = 0.70` iken 10 çıkarmadan ~7'si LRU, ~3'ü LFU olur.
   - **`0.51 / 0.49` uçurumunu önlemek:** İki danışmana güven neredeyse eşitken küçük bir oynama kesin kuralda davranışı bir anda %100 öteki uca fırlatır; rastgele seçimde %51'den %49'a yumuşak geçer.
   - **Doğal bedeli ve `seed`:** Kurban seçimi kura ile yapıldığı için aynı dizide farklı çalıştırmalar farklı hata sayıları üretir. Aşağıdaki 2. grafikte **`🎲 Yeni kura`** düğmesine basarak aynı dizide hata sayısının nasıl oynadığını — ama eğrinin her seferinde Evre 1'de LFU'ya, Evre 2'de LRU'ya döndüğünü — doğrudan görebilirsiniz. Kodda `seed=1` vermemizin tek nedeni bu deneyin tekrarlanabilir olmasıdır.
2. **Neden `r = d ** (t - when)` ve `d = 0.005 ** (1 / N)`?**
   Sayfa kovulduktan **`1` adım sonra** geri istenirse bu bariz, büyük bir hatadır; **`N` adım sonra** (belleğin tamamı kadar süre geçince) geri istenirse neredeyse önemsizdir. `d`, her geçen adımda puanı küçülten **unutma katsayısıdır** (`0 < d < 1`). `N` adım sonra puanın **`0.005`**'e (%0,5 — pratikte sıfır) düşmesini istediğimiz için `d^N = 0.005` denklemini çözeriz ve `d = 0.005 ** (1 / N)` buluruz (`N = 10` için `d ≈ 0.59`: `1` adımda `0.59`, `2` adımda `0.59² ≈ 0.35`, `10` adımda `0.59¹⁰ = 0.005`).
3. **Neden `w[other] *= math.exp(lam * r)` (pişman olanı değil *ötekini* büyütmek)?**
   İki ağırlığın toplamı `1` olduğuna göre, **rakip danışmanın ağırlığını büyütmek = hata yapan danışmanın ağırlığını küçültmek** demektir. `exp(λ·r)` her zaman `1`'den büyük yumuşak bir çarpandır: `r = 0` ise çarpan `1` (değişiklik yok), `r` büyükse güçlü bir artış olur.
4. **Neden iki ağırlığı toplamlarına bölüyoruz?**
   `w[other]` büyüyünce `w['lru'] + w['lfu']` artık `1`'i aşar (örneğin `0.50 + 0.65 = 1.15`). İkisini tekrar olasılık yapabilmek için her birini bu toplama böleriz (**normalleştirme**): `0.50 / 1.15 ≈ 0.43`, `0.65 / 1.15 ≈ 0.57`.

:::check Hızlı kontrol
q: Aranan sayfa `hist['lru']` defterinde yakalandığında hangi ağırlık `math.exp(lam * r)` ile çarpılır?
* `w['lfu']` (rakip danışman)
- `w['lru']` (hata yapan danışman)
- İkisi de aynı sayıyla
why: İki ağırlığın toplamı `1` tutulduğu için rakip danışmanı (`other = 'lfu'`) büyütmek, hatalı danışmanın (`name = 'lru'`) payını küçültür.
:::

### Semboller ve değişkenler

- **`w`:** İki danışmana duyulan güven olasılıklarını tutan sözlük (`w['lru']` ve `w['lfu']`); ikisi de `0.5` ile başlar ve her adımda toplamları `1` kalır.
- **`w['lru']` (`w_lru`):** LRU danışmanına duyulan güven ağırlığı (`0..1`; `0.5` ile başlar). Yükseldikçe önbellek kurban seçerken daha sık LRU'yu dinler (`w['lru'] + w['lfu'] = 1`).
- **`w['lfu']`:** LFU danışmanına duyulan güven ağırlığı (`0..1`; `0.5` ile başlar). Sık tekrarlanan küçük kümelerde büyüyerek önbelleği LFU'ya kaydırır.
- **`hist`:** Her danışmanın çıkardığı sayfaları ve çıkarılma adımını (`(when, freq)`) saklayan pişmanlık defterleri (`hist['lru']`, `hist['lfu']`).
- **`hist['lru']`:** LRU danışmanının bellekten çıkardığı sayfaların pişmanlık defteri. İstenen bir sayfa burada bulunursa LRU'nun onu erken attığı anlaşılır ve `w['lfu']` büyütülür.
- **`hist['lfu']`:** LFU danışmanının bellekten çıkardığı sayfaların pişmanlık defteri. İstenen bir sayfa burada bulunursa LFU'nun onu erken attığı anlaşılır ve `w['lru']` büyütülür.
- **`t`:** Başvuru dizisindeki şimdiki adım numarası (`0, 1, 2, ...`).
- **`when`:** Geri istenen sayfanın bir danışman tarafından bellekten çıkarıldığı geçmiş adım numarası.
- **`Δt`:** Sayfanın çıkarıldıktan sonra bellek dışında geçirdiği adım sayısı (`t - when`); ne kadar küçükse çıkarılma kararı o kadar büyük bir hataydı.
- **`N` (`n`):** Önbelleğin çerçeve sayısı; unutma katsayısı `d` (tam `N` adım sonra pişmanlığı sıfırlayacak şekilde) ve pişmanlık defteri boyu (`N // 2`) buna göre ayarlanır.
- **`d`:** Unutma katsayısı (`0` ile `1` arasında bir sayı; ör. `N = 10` için `≈ 0.59`). Sayfa dışarıda kaldığı her adım pişmanlık puanı bir kez daha `d` ile çarpılır (`1` adım: `0.59`, `2` adım: `0.35`, `10` adım: `0.005` — pratikte sıfır). `N` adım sonra tam `%0,5` (`0.005`) kalsın diye `d^N = 0.005` çözülerek `d = 0.005 ** (1 / N)` bulunur.
- **`r`:** Pişmanlık puanı (`0` ile `1` arası, `r = d ** (t - when)`). Sayfa kovulduktan `1` adım sonra geri istenirse puan yüksek (`≈ 0.59` → büyük hata), `N` adım sonra dönerse neredeyse sıfırdır (`0.005` → önemsiz).
- **`lam` (`λ`):** Öğrenme hızı (varsayılan `0.45`): tek bir pişmanlıkta ağırlıkların ne kadar sert döneceğini ayarlar — küçükse temkinli ve yavaş, büyükse hızlı ama dalgalı öğrenir.
- **`name`:** Pişmanlık defterinde geri dönen sayfayı yakaladığımız, yani hatalı çıkarma yapan danışmanın adı (`'lru'` veya `'lfu'`).
- **`other`:** Hatayı yapmayan rakip danışmanın adı (`name == 'lru'` ise `'lfu'`, tersiyse `'lru'`); güncellemede `w[other]` büyütülür.
- **`cap`:** Her pişmanlık defterinin (`hist['lru']`, `hist['lfu']`) en fazla tutabileceği kayıt sayısı (`max(1, n // 2)`).
- **`rng`:** Sabit tohumla (`seed`) başlatılan rastgele sayı üreteci (`random.Random(seed)`); her çıkarmada `rng.random()` ile `0..1` arası bir sayı üretir, `w['lru']`'dan küçükse LRU, değilse LFU seçilir.
- **`seed`:** Rastgele sayı üretecinin başlangıç tohumu (varsayılan `1`). Rastgele seçim yüzünden sonuç çalıştırmadan çalıştırmaya değişir; sabit `seed` aynı dizide her seferinde aynı sonucu üretip deneyi tekrarlanabilir kılar.
- **`math.exp(x)`:** `e^x` üstel işlevi (`e ≈ 2.718`). Burada `x = λ·r ≥ 0` olduğu için sonuç hep `≥ 1` çıkar: `r = 0` iken `1` (değişiklik yok), `r` büyüdükçe rakip danışmanın ağırlığını yumuşakça büyüten bir çarpan üretir.

## Elle bir pişmanlık adımı

`N = 10` çerçevede `d = 0,005^(1/10) ≈ 0,589` ve `λ = 0,45` olsun. İki ağırlık `0,50 / 0,50` başlarken kaydırıcıyla `Δt` (kovulduktan kaç adım sonra geri istendiği) değerini değiştirip ağırlıkların nasıl tepki verdiğini görün. İkinci paneldeki **`🎲 Yeni kura`** düğmesiyle de aynı iş yükünde farklı rastgele çekilişlerin (`seed`) eğriyi ve hata sayısını nasıl oynattığını deneyebilirsiniz:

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

> **Not:** Python'da üs alma operatörü **`**`**'dir (`d ** (t - when)` — `^` değil!). `e^x` hesabı için `math.exp(x)` kullanılır. Parantezlere dikkat edin: `t - when` parantez içinde olmalı.

`lecar()` içinde pişmanlık yakalandığında `name` (hata yapan), `other` (rakip), `when` (çıkarılma adımı) ve `t` (şimdiki adım) hazır; karşılaştırma yardımcıları (`lru()` ve `lfu()`) gizli `yardimcilar.py` dosyasındadır. Eksik olan üç davranış:

1. Geçen süre (`t - when`) ve unutma katsayısı `d` ile pişmanlık puanını (`r`) hesaplayın.
2. Rakip danışmanın ağırlığını `r` ve öğrenme hızı `lam` ile üstel biçimde büyütün.
3. İki ağırlık toplamı yine **`1`** olacak şekilde ikisini de güncel toplamlarına bölerek ölçekleyin (dikkat: iki satırda ayrı ayrı bölerseniz ilk satır toplamı değiştirir!).

İş yükü iki evreden oluşur (`n = 10` çerçeve):

- **Evre 1 (LFU'ya uygun):** `6` sık sayfa (`1..6`), her birinin arasında tek seferlik yeni bir sayfa. Sık sayfa `12` başvuruda bir döner; `12 > 10` olduğu için LRU onu dönmeden çıkarır, LFU tutar.
- **Evre 2 (LRU'ya uygun):** `8` sayfalık bir pencere dört kez okunur, sonra yeni bir pencereye geçilir. LFU eski sık sayfaları bırakmadığı için pencereye yer kalmaz; LRU pencereyi tutar.

:::terminal data-title="LeCaR" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
lecar() işlevinde pişmanlık güncellemesini yazın: ödülü (r) hesaplayın, öteki politikanın ağırlığını exp(λ·r) ile çarpın ve ağırlıkları toplamı 1 olacak şekilde yeniden ölçekleyin.
```python sayfa.py
from collections import OrderedDict
import math
import random


def lecar(refs, n, lam=0.45, seed=1, trace=None):
    rng = random.Random(seed)                      # rastgele seçim için sabit tohum
    d = 0.005 ** (1 / n)                           # unutma katsayısı (N adımda 0.005'e düşer)
    w = {'lru': 0.5, 'lfu': 0.5}                   # güven ağırlıkları (toplamı hep 1)
    cache = OrderedDict()                          # önbellek: sayfa -> erişim sıklığı
    hist = {'lru': OrderedDict(), 'lfu': OrderedDict()}  # her danışmanın pişmanlık defteri
    cap = max(1, n // 2)                           # her defterin en büyük boyu
    faults = 0                                     # toplam sayfa hatası

    for t, q in enumerate(refs):
        if q in cache:
            # Hazır: isabet — sıklığı artır ve en yeni uca taşı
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
            # Hazır: doluysa ağırlığa göre bir danışman seçip kurbanı defterine yaz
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
```python yardimcilar.py hidden
from collections import OrderedDict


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
```
```python kontrol.py hidden
from sayfa import lecar

ok = True
tiny = [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 2]
tr = []
lecar(tiny, 4, seed=1, trace=tr)

if not tr:
    print("✗ trace boş döndü — lecar() sonundaki trace.append satırını silmeyin.")
    ok = False
else:
    if any(not (0 < v < 1) for v in tr):
        print("✗ Ağırlık değişmezi bozuldu: w['lru'] (0, 1) aralığının dışına çıktı — normalleştirmeyi kontrol edin.")
        ok = False
    elif abs(tr[5] - 0.5) < 1e-6:
        print(f"✗ İlk pişmanlıkta (t=5) ağırlık değişmedi (hala {tr[5]:.4f}) — r ve w[other] güncellemesini kontrol edin.")
        ok = False
    elif abs(tr[5] - 0.47012) > 0.002:
        print(f"✗ İlk pişmanlıkta (t=5) beklenen w_lru ≈ 0.4701, gelen {tr[5]:.4f} — 't - when' parantezine veya tek seferde normalleştirmeye bakın.")
        ok = False
    else:
        print(f"✓ İlk pişmanlık (t=5): w_lru = {tr[5]:.4f}")

# Evre uyarlanması
hot = list(range(1, 7))
refs, new = hot * 3, 10000
for i in range(60 * 6):
    refs += [hot[i % 6], new]
    new += 1
p1 = len(refs)
for w in range(30):
    refs += [50000 + w * 8 + j for j in range(8)] * 4
full_tr = []
lecar(refs, 10, trace=full_tr)
if full_tr[p1 - 1] < 0.15:
    print(f"✓ Evre 1 (LFU'ya dönüş): w_lru = {full_tr[p1 - 1]:.2f}")
else:
    print(f"✗ Evre 1 sonunda w_lru < 0.15 bekleniyordu, gelen {full_tr[p1 - 1]:.2f}")
    ok = False
if full_tr[-1] > 0.80:
    print(f"✓ Evre 2 (LRU'ya dönüş): w_lru = {full_tr[-1]:.2f}")
else:
    print(f"✗ Evre 2 sonunda w_lru > 0.80 bekleniyordu, gelen {full_tr[-1]:.2f}")
    ok = False
if ok:
    print("\nTüm küçük iz testleri geçti! Şimdi 'Çalıştır' ile tam deneyi sınayın.")
```
```step Küçük izi sına
python3 kontrol.py
```
```python ornekler.py
from sayfa import lecar
from yardimcilar import lru, lfu

# Evre 1 (LFU'ya uygun): 6 sık sayfa + araya tek seferlik sayfalar
hot = list(range(1, 7))
refs, new = hot * 3, 10000
for i in range(60 * 6):
    refs += [hot[i % 6], new]
    new += 1
phase1 = len(refs)

# Evre 2 (LRU'ya uygun): kayan 8 sayfalık pencereler (4'er kez okunur)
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
Geçmişte geçen süre `t - when` olduğuna göre ödül `r = d ** (t - when)`. Öteki danışmanın anahtarı hazır: `other`.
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

Güncelleme eksikken ağırlıklar `0,50`'de kalır: LeCaR iki kural arasında yazı tura atar ve `1063` hata yapar. Güncellemeyle:

- Evre 1'in sonunda `w_lru` `0,01`'e iner: LRU'nun çıkardığı sık sayfalar hemen geri istendi, LeCaR LFU'ya güvenmeyi öğrendi.
- Evre 2'nin sonunda `w_lru` `0,94`'e çıkar: bu kez LFU'nun çıkardığı pencere sayfaları geri istendi.
- Toplamda LeCaR `810` hata yapar: LRU'dan (`961`) de LFU'dan (`1326`) da az.

## Deneyin

LeCaR seçimini rastgele yapar; `ornekler.py`'deki `lecar(refs, 10, trace=trace)` çağrısına `seed=2` ekleyip yeniden çalıştırın. Toplam değişir: bu sayfayı hazırlarken beş tohumda `768` ile `1070` arasında oynadı. Tek bir çalıştırmaya bakarak iki algoritmayı karşılaştırmak bu yüzden yanıltıcı olabilir.

## Makalenin açık bıraktıkları

Bu sayfadaki `lecar()` makalenin algoritmasını izler; makalenin söylemediği yerlerde şu seçimler yapıldı:

- Makale geçmişin önbellekteki girdi sayısı kadar olduğunu söyler; burada her kuralın geçmişi `N/2` girdi tutar.
- LFU'da çıkarılan sayfanın sıklığı geçmişte saklanır, sayfa geri gelirse kaldığı yerden sürer. Sıfırlanırsa geri gelen sık sayfa en düşük sıklıkla girer, LFU onu hemen yine çıkarır ve evre 1'de öğrenme bozulur.
- Eşit sıklıkta en eski başvurulan çıkar.

## Ne öğrendiniz

- LeCaR iki kuralı (LRU ve LFU) uzman sayar ve kurbanı güven ağırlıklarına göre rastgele seçtiği uzmana bıraktırır.
- Bir uzmanın çıkardığı sayfa geri istenince öteki uzmanın ağırlığı `exp(λ·d^(t-when))` ile çarpılır ve ağırlıklar toplam `1` olacak biçimde ölçeklenir.
- Ağırlıklar iş yükü değiştikçe döner; rastgelelik yüzünden sonuç çalıştırmadan çalıştırmaya değişir.

## Kaynaklar

- G. Vietri, L. V. Rodriguez, W. A. Martinez, S. Lyons, J. Liu, R. Rangaswami, M. Zhao, G. Narasimhan, "Driving Cache Replacement with ML-based LeCaR", USENIX HotStorage '18, Algoritma 1 ve 2; [USENIX PDF](https://files.usenix.org/s3fs-public/cdn/hotstorage18-paper-vietri.pdf).
