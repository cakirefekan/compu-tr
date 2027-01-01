---
title: ARC, yakınlık ile sıklığı dengelemek
summary: Bir kez görülenler ve en az iki kez görülenler için iki liste, çıkarılanların adlarını tutan iki geçmiş: ARC'ın taramaya nasıl dayandığını görün.
time: 30 dk
---
## LRU neden taramada çuvallar?

LRU'yu ve onun ucuz yaklaşığı Saat'i gördük; ama yakınlığa dayanan bu kuralların ortak bir kör noktası var. Dört çerçeveli bir önbelleğiniz olduğunu düşünün. İçinde programın sürekli kullandığı **sıcak** sayfalar var: `1, 2, 3, 4`. Birden bir dosya baştan sona bir kez okunur ve `100, 101, 102, 103` sayfaları sırayla gelir. Bu sayfalar bir daha hiç istenmeyecektir.

LRU yalnız "en son ne zaman kullanıldı?" sorusuna (**yakınlık**) baktığı için bu tek seferlik taramanın her sayfasını sıcak sayfalardan daha değerli sanır: `100` gelir `1` gider, `101` gelir `2` gider, `102` gelir `3` gider, `103` gelir `4` gider. Tarama bittiğinde bellek tamamen çöple dolmuş, dört sıcak sayfanın tamamı silinmiştir.

Burada iki farklı fikrin çatışmasını görürüz:

- **Yakınlık (recency):** "Az önce kullanıldı, birazdan yine kullanılabilir." Döngüler ve faz geçişlerinde iyi çalışır.
- **Sıklık (frequency):** "Tekrar tekrar kullanıldı, yine lazım olacaktır." Taramalara karşı sıcak sayfaları korur.

Tek başına hiçbiri her iş yükünde kazanmaz; üstelik aynı program içinde zamanla hangisinin daha önemli olduğu değişir. Megiddo ve Modha'nın 2003'te önerdiği **ARC**, bu ikisini ayrı bölmelerde tutar ve aralarındaki dengeyi kendisi ayarlar.

## İki bölme, bir kayar duvar, iki hayalet defter

ARC'ı, `c` kitap sığan bir raf gibi düşünün. Rafın ortasında sağa sola kaydırılabilen bir **bölme duvarı** vardır. Duvarın soldan uzaklığına **`p`** diyelim (`0 ≤ p ≤ c`).

### 1. İki bölme: `T1` ve `T2`

- **`T1` (sol bölme, hedef boy `p`):** Yakın zamanda yalnız **bir kez** görülmüş sayfalar burada durur. Yeni gelen her sayfa ve tek seferlik taramalar önce bu "karantina" bölmesine girer.
- **`T2` (sağ bölme, hedef boy `c - p`):** Yakın zamanda **en az iki kez** görülmüş, yani işe yaradığını kanıtlamış sayfalar burada durur.

**`p` tam olarak ne işe yarar?** `p`, `T1` ile `T2` arasındaki kayar bölme duvarının konumudur:

- **`p` büyürse** duvar sağa kayar: `T1` genişler, `T2` daralır (yakınlığa daha çok yer).
- **`p` küçülürse** duvar sola kayar: `T1` daralır, `T2` genişler (sıklığa daha çok yer).

### 2. Hayalet defterler (`B1`, `B2`)

Peki ARC duvarı ne zaman ve ne tarafa kaydıracağını nasıl bilecek? Bunu bir kütüphanenin **ödünç fiş defteri** gibi düşünün: bir kitap raftan çıkarıldığında kendisi (veri) bellekten gider ama küçük bir fişe yalnız **adı** yazılır. ARC bu iki hayalet defteri tutar:

- **`B1` (hayalet defter 1):** `T1`'den çıkarılmış sayfaların yalnız adları (bellekte değiller).
- **`B2` (hayalet defter 2):** `T2`'den çıkarılmış sayfaların yalnız adları (bellekte değiller).

Bir sayfa istendiğinde RAM'de yoksa ama fişi bu defterlerden birindeyse, ARC "az önce onu erken çıkarmışım!" diye pişman olur:

- Fiş **`B1`'deyse:** `T1` dar kalmış demektir → duvarı sağa kaydır (**`p` büyür**).
- Fiş **`B2`'deyse:** `T2` dar kalmış demektir → duvarı sola kaydır (**`p` küçülür**).

:::check Hızlı kontrol
q: İstenen bir sayfa RAM'de yok ama hayalet defter `B1`'de bulunursa duvar `p` nasıl değişir?
* `p` büyür (`T1` genişler)
- `p` küçülür (`T2` genişler)
- `p` değişmez
why: `B1` isabeti, `T1`'den çıkarılmış bir sayfanın erken atıldığını gösterir; bu yüzden `T1` için hedef boy olan `p` artırılır.
:::

### 3. Adım boyu ve dört durum

**Adım boyu neden `len(B2) / len(B1)`?** Her pişmanlıkta `p`'yi `1` değiştirmek yerine ARC iki hayalet defterin boyunu karşılaştırır. `B1` küçülürken `B2` büyümüşse (`len(B1) < len(B2)`), küçük olan `B1`'deki tek bir isabet bile "`T1`'i gerçekten çok kısmışız" anlamına gelen **daha güçlü bir sinyaldir**. Bu yüzden `p` en az `1` değil `len(B2) / len(B1)` kadar büyür (elbette `c`'yi geçmeyecek şekilde `min(..., c)` ile sınırlandırılır). Örneğin `len(B1) = 2, len(B2) = 6` iken bir `B1` isabeti `p`'yi **`6 / 2 = 3`** büyütür; tersi durumda (`len(B1) = 6, len(B2) = 2`) `p` yalnız **`1`** büyür. `B2` isabetinde de aynı mantık simetrik çalışır: `len(B2) < len(B1)` ise adım `len(B1) / len(B2)` olur, değilse `1` (`max(..., 0)` ile sıfırın altına inmez).

Her başvuruda dört durumdan biri gerçekleşir:

1. **Durum I (isabet — `T1` ya da `T2`'de):** Sayfa zaten RAM'de. En az ikinci kez görüldüğü için bulunduğu listeden çıkarılır ve `T2`'nin en yeni ucuna taşınır.
2. **Durum II (hayalet isabeti — `B1`'de):** RAM'de yok ama `T1`'den çıkarılmış. `p` büyütülür, `replace(x)` ile yer açılır, sayfa `B1`'den silinip `T2`'nin en yeni ucuna konur.
3. **Durum III (hayalet isabeti — `B2`'de):** RAM'de yok ama `T2`'den çıkarılmış. `p` küçültülür, `replace(x)` ile yer açılır, sayfa `B2`'den silinip `T2`'nin en yeni ucuna konur.
4. **Durum IV (hiç görülmemiş yeni sayfa):** Ne RAM'de ne hayalet defterlerde var. Yeni sayfa `T1`'e girer; gerekiyorsa eski kayıtlar temizlenir. (Bu kısım kodda hazır.)

### Semboller ve değişkenler

- **`c`:** Önbellekteki toplam RAM çerçevesi sayısı (`len(T1) + len(T2) ≤ c`); `T1` ve `T2` bu toplam bütçeyi paylaşır.
- **`T1`:** RAM'de tutulan ve yakın zamanda **yalnız bir kez** görülmüş sayfaların listesi (en eski sol, en yeni sağ); "yakınlık" bölmesi.
- **`T2`:** RAM'de tutulan ve **en az iki kez** istenmiş sıcak sayfaların listesi (en eski sol, en yeni sağ); "sıklık" bölmesi.
- **`B1`:** Yakın zamanda `T1`'den çıkarılmış sayfaların yalnız adlarını tutan hayalet defter (RAM harcamaz); buradaki bir isabet "`T1`'i fazla küçülttük" sinyalidir.
- **`B2`:** Yakın zamanda `T2`'den çıkarılmış sayfaların yalnız adlarını tutan hayalet defter (RAM harcamaz); buradaki bir isabet "`T2`'yi fazla küçülttük" sinyalidir.
- **`p`:** Kayar bölme duvarının hedef konumu (`0 ≤ p ≤ c`) — `T1` için hedeflenen çerçeve sayısı. `B1` isabetinde büyür, `B2` isabetinde küçülür.
- **`x`:** O adımda programın istediği sayfa numarası.
- **`step`:** Hayalet isabetinde `p`'nin kaç birim kaydırılacağı: rakip hayalet defter daha büyükse oranı kadar (`≥ 1`), aksi halde `1` adım kayar.
- **`replace(x)`:** Bellek doluyken yeni sayfaya yer açan yardımcı işlev; `len(T1)` hedef `p`'yi aşıyorsa kurbanı `T1`'den (`B1`'e), değilse `T2`'den (`B2`'ye) çıkarır.
- **`OrderedDict`:** `T1`, `T2`, `B1` ve `B2` listelerini temsil eden Python sıralı sözlüğü; `O(1)` sürede arama, silme (`pop`) ve en eski öğeyi çıkarma (`popitem(last=False)`) sağlar.
- **`popitem(last=False)`:** Bir `OrderedDict`'in en eski (sol) ucundaki öğeyi `O(1)` sürede çıkarıp döndürür.

## Elle takip

`c = 2` çerçeveli küçük bir önbellekte `1, 2, 1, 3, 2, 1, 4, 5, 1` dizisi dört durumun tamamını gösterir. Adım adım ilerlerken özellikle `1`'in `T1`'den `T2`'ye çıkışına ve `p` duvarının 5–6. adımlarda nasıl hareket ettiğine bakın:

:::stepper arc
refs: 1, 2, 1, 3, 2, 1, 4, 5, 1
frames: 2
:::

| Adım | Başvuru | Durum | T1 | T2 | B1 | B2 | p |
|---|---|---|---|---|---|---|---|
| 1 | 1 | IV (yeni) | 1 | – | – | – | 0 |
| 2 | 2 | IV (yeni) | 1 2 | – | – | – | 0 |
| 3 | 1 | I (isabet) | 2 | 1 | – | – | 0 |
| 4 | 3 | IV (yeni) | 3 | 1 | 2 | – | 0 |
| 5 | 2 | II (B1) | 3 | 2 | – | 1 | 1 |
| 6 | 1 | III (B2) | – | 2 1 | 3 | – | 0 |
| 7 | 4 | IV (yeni) | 4 | 1 | 3 | 2 | 0 |
| 8 | 5 | IV (yeni) | 5 | 1 | 4 | 2 | 0 |
| 9 | 1 | I (isabet) | 5 | 1 | 4 | 2 | 0 |

Üç kritik ana dikkat edin:

- **Adım 3:** `1` ikinci kez görülünce `T1`'den `T2`'nin en yeni ucuna geçer.
- **Adım 5–6:** `B1`'de bulunan `2`, `p`'yi `0 → 1` büyütür (`len(B1) = 1 >= len(B2) = 0`, adım `1`). Hemen ardından `B2`'de bulunan `1`, `p`'yi `1 → 0` küçültür (`len(B2) = 1 >= len(B1) = 0`, adım `1`).
- **Adım 7–9 (taramaya dayanıklılık):** `p = 0` olduğu için `T1` boş kalmalıdır; 7. adımda `replace(4)` `T2`'deki en eski `2`'yi `B2`'ye çıkarıp `4`'ü `T1`'e alır. 8. adımda `5` geldiğinde ise `len(T1) = 1 > p = 0` olduğundan `T1`'deki `4` çıkarılır — `T2`'deki sıcak `1`'e dokunulmaz ve 9. adımda isabet eder.

## Durum I, II ve III'ü yazın

> **Not:** `sayfa.py` içindeki listelerin hepsi `OrderedDict` (sıralı sözlük) kullanır. Sıranın **başı en eski**, **sonu en yeni** elemandır:
> - `T1.pop(x)` → `x` sayfasını listeden çıkarır.
> - `T2[x] = True` → `x` sayfasını `T2`'nin **en yeni** ucuna ekler.
> - `T1.popitem(last=False)` → en eski elemanı çıkarıp döndürür (bunu hazır `replace(x)` içinde göreceksiniz).

`arc()` içinde `replace(x)` ve Durum IV hazır; karşılaştırma yardımcıları (`lru()` ve `opt()`) gizli `yardimcilar.py` dosyasındadır. Sizin yazacağınız üç çekirdek kural:

1. **Durum I (isabet — `T1` ya da `T2`):** İkinci kez görülen sayfayı bulunduğu listeden çıkarıp `T2`'nin en yeni ucuna taşıyın.
2. **Durum II (hayalet `B1` isabeti):** `T1` küçük kalmıştır. İki hayalet defterin oranına göre adım boyunu hesaplayıp `p`'yi `c`'yi geçmeyecek biçimde büyütün.
3. **Durum III (hayalet `B2` isabeti):** `T2` küçük kalmıştır. Simetrik adım boyunu hesaplayıp `p`'yi `0`'ın altına düşmeyecek biçimde küçültün.

İş yükü üç bölümden oluşur (`c = 6` çerçeve):

- Dört sayfalık sıcak küme (`1–4`) üç kez okunur ve `T2`'ye yerleşir.
- İki farklı altı sayfalık döngü (`20–25` ve `30–35`) üçer kez okunur; bunlar `B1`'de isabet edip `p`'yi büyütür.
- Yeni bir dört sayfalık sıcak küme (`40–43`) ile her biri on yeni sayfadan oluşan beş tarama arka arkaya gelir; taramalarda `B2` isabetleri `p`'yi küçültüp sıcak kümeyi korur.

:::terminal data-title="ARC" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
arc() işlevinde Durum I (isabette T2'ye taşıma), Durum II (B1 isabetinde p artışı) ve Durum III'ü (B2 isabetinde p azalışı) yazın.
```python sayfa.py
from collections import OrderedDict
import math


def arc(refs, c):
    T1 = OrderedDict()  # 1 kez görülenler (önbellekte)
    T2 = OrderedDict()  # en az 2 kez görülenler (önbellekte)
    B1 = OrderedDict()  # T1'den çıkarılanların adları (hayalet)
    B2 = OrderedDict()  # T2'den çıkarılanların adları (hayalet)
    p = 0.0             # T1'in hedef boyu (kayar bölme duvarı)
    faults = 0          # toplam sayfa hatası

    # Hazır: kurban seçip ilgili hayalet deftere (B1/B2) taşır
    def replace(x):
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
            # Hazır: Durum IV — hiç görülmemiş yeni sayfa T1'e girer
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
from sayfa import arc

tests = [
    ("Durum I (isabette T2'ye taşıma) [1,2,1,3,1], c=2", [1, 2, 1, 3, 1], 2, 3, "İsabet olan 1 T1'den çıkarılıp T2'nin en yeni ucuna konmalı."),
    ("Elle takip dizisi (Durum I+II+III), c=2", [1, 2, 1, 3, 2, 1, 4, 5, 1], 2, 7, "B1 isabetinde p artmalı, B2 isabetinde p azalmalı."),
    ("B1 büyümesi [1,2,3]*3, c=2", [1, 2, 3, 1, 2, 3, 1, 2, 3], 2, 9, "Durum II adım boyu ve min(..., c) sınırını kontrol edin."),
    ("B2 tarama koruması [1,2,1,2,3,4,1,5,6,1], c=2", [1, 2, 1, 2, 3, 4, 1, 5, 6, 1], 2, 7, "Durum III p'yi küçültüp sıcak 1'i T2'de korumalı."),
]
ok = True
for name, refs, c, exp, hint in tests:
    got = arc(refs, c)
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
from sayfa import arc
from yardimcilar import lru, opt

# 1. Bölüm: sıcak küme (1-4) T2'ye yerleşir
# 2. Bölüm: 6 sayfalık iki döngü (20-25, 30-35) B1 isabetiyle p'yi büyütür
hot = [40, 41, 42, 43]
refs = [1, 2, 3, 4] * 3 + list(range(20, 26)) * 3 + list(range(30, 36)) * 3 + hot * 3

# 3. Bölüm: sıcak küme (40-43) ile 10 sayfalık beş tarama arka arkaya gelir
for s in range(1, 6):
    refs += list(range(s * 100, s * 100 + 10)) + hot * 3

print(f"LRU {lru(refs, 6)}, ARC {arc(refs, 6)}, OPT {opt(refs, 6)}")
```
```expect
LRU 90, ARC 80, OPT 70
```
:::
:::hint İpucu 1
Durum I'de sayfa `T1` veya `T2`'dedir: `(T1 if x in T1 else T2).pop(x)` ile bulunduğu listeden çıkarıp `T2[x] = True` ile `T2`'nin en yeni ucuna ekleyin.
:::

:::hint İpucu 2
Durum II (`x in B1`): `step` değeri `1 if len(B1) >= len(B2) else len(B2) / len(B1)` olsun; `p = min(p + step, c)`. Durum III (`x in B2`): simetrik olarak `step` değeri `1 if len(B2) >= len(B1) else len(B1) / len(B2)` olsun; `p = max(p - step, 0)`.
:::

:::hint Çözüm
```python
# Durum I:
(T1 if x in T1 else T2).pop(x)
T2[x] = True

# Durum II (if x in B1:):
p = min(p + (1 if len(B1) >= len(B2) else len(B2) / len(B1)), c)

# Durum III (elif x in B2:):
p = max(p - (1 if len(B2) >= len(B1) else len(B1) / len(B2)), 0)
```
:::

## Ne gördünüz

| Durum | Hata |
|---|---|
| LRU | 90 |
| ARC (Durum I eksik) | 90 |
| ARC (`p` hiç uyarlanmıyor) | 86 |
| ARC (yalnız Durum II yazılı) | 135 |
| ARC (Durum I, II ve III yazılı) | 80 |
| OPT | 70 |

- Durum I eksikken hiçbir sayfa `T2`'ye geçmez; ARC LRU'ya düşer (90 hata).
- Durum II ve III eksikken `p` baştan sona `0`'da kalır: 86 hata.
- Yalnız Durum II yazılırsa `B1` isabetleri `p`'yi `6`'ya çıkarır ama `B2` isabetleri geri indirmeyince taramalar `T2`'deki sıcak kümeyi siler: 135 hata, LRU'dan bile kötü.
- Üçü birlikte yazılınca `p`, altı sayfalık döngülerde `6`'ya çıkar, taramalarda `1`'e iner; `40..43` sıcak kümesi `T2`'de korunur ve ARC 80 hataya düşer (LRU 90, OPT 70).

## Deneyin

`arc()` içinde geçici olarak **Durum III'teki `p` azaltmasını** yorum satırına alıp `ornekler.py`'yi çalıştırın: yalnız `B1` büyümesinin hatayı `80`'den `135`'e nasıl fırlattığını kendiniz görün (sonra geri açmayı unutmayın!).

## Ne öğrendiniz

- ARC bir kez ve en az iki kez görülen sayfaları ayrı bölmelerde (`T1`, `T2`) tutar; `p` bu iki bölme arasındaki kayar duvarın yeridir.
- Hayalet defterler (`B1`, `B2`) çıkarılan sayfaların yalnız adlarını saklayarak duvarın hangi yöne ve ne kadar kayacağını belirler.
- Tek seferlik tarama sayfaları sık kullanılanları çıkaramadığı için ARC taramaya dayanır.

## Kaynaklar

- N. Megiddo, D. S. Modha, "ARC: A Self-Tuning, Low Overhead Replacement Cache", USENIX FAST '03, Şekil 4; [USENIX PDF](https://www.usenix.org/legacy/events/fast03/tech/full_papers/megiddo/megiddo.pdf).
