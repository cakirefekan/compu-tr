---
title: Saat, LRU'ya ucuz bir yaklaşım
summary: Her sayfaya bir kullanım biti, çerçevelerin etrafında dönen bir ibre: Multics'in ikinci şans algoritmasını elle takip edin, yazın ve LRU'dan nerede ayrıldığını görün.
time: 25 dk
---
LRU her başvuruda sırayı günceller. Corbató, Multics için geliştirilen algoritmayı "FIFO'nun uygulama kolaylığı ve düşük maliyetinde, LRU'nun bir yaklaşığı" diye anlatır. Bugün **Saat** (clock) ya da **ikinci şans** diye bilinen bu algoritmayı önce elle takip edecek, sonra baştan kuracaksınız.

## Nasıl çalışır

Corbató'nun anlattığı düzen:

- Her sayfanın sayfa tablosunda bir **kullanım biti** vardır; sayfaya her başvuruda (yeni yüklenişi dahil) bu bit `1` yapılır.
- Çerçeveler dairesel bir listededir; bir **ibre** sırayla bunları gezer.
- Yeni bir sayfaya yer gerekince ibre baktığı sayfanın bitine bakar: `1` ise sayfayı tutar, `0` ise onu çıkarır. Her iki durumda bit sıfırlanır ve ibre ilerler.

İsabet hiçbir listeyi değiştirmez, yalnız bir biti `1` yapar; LRU'nun her başvurudaki işinden kurtulmanın yolu budur. Biti `1` olan sayfa bir tur daha kalır: ikinci şansını almış olur.

## Elle takip

Başvuru dizisi `1, 2, 3, 4, 2, 1, 4, 2, 5, 4` ve 3 çerçeve olsun. Tabloda her çerçeve `sayfa:bit` olarak yazılır; `→` işareti o adımdan **sonra** ibrenin durduğu çerçeveyi gösterir:

:::stepper clock
refs: 1, 2, 3, 4, 2, 1, 4, 2, 5, 4
frames: 3
:::

| Adım | Başvuru | Çerçeveler (`sayfa:bit`, `→` ibre) | Sonuç | Çıkan |
|---|---|---|---|---|
| 1 | 1 | →1:1 – – | **hata** |  |
| 2 | 2 | →1:1 2:1 – | **hata** |  |
| 3 | 3 | →1:1 2:1 3:1 | **hata** |  |
| 4 | 4 | 4:1 →2:0 3:0 | **hata** | 1 |
| 5 | 2 | 4:1 →2:1 3:0 | isabet |  |
| 6 | 1 | →4:1 2:0 1:1 | **hata** | 3 |
| 7 | 4 | →4:1 2:0 1:1 | isabet |  |
| 8 | 2 | →4:1 2:1 1:1 | isabet |  |
| 9 | 5 | 5:1 →2:0 1:0 | **hata** | 4 |
| 10 | 4 | 5:1 4:1 →1:0 | **hata** | 2 |

Üç kritik ana dikkat edin:

- **Adım 4:** Bütün bitler `1` olduğundan ibre tam tur atıp hepsini sıfırlar ve ilk baktığı `1`'i çıkarır.
- **Adım 5–6 (ikinci şans):** `2` isabet edince liste değişmez, yalnız biti `1` olur. `1` geldiğinde ibre `2`'ye ikinci şans verip (`2:1 → 2:0`) `3`'ü çıkarır; FIFO burada `2`'yi çıkarmıştı.
- **Adım 8–10 (neden *yaklaşık* LRU?):** 8. adımda üç sayfanın da biti `1` olur; LRU en eski `1`'i bildiği için 9. adımda `1`'i çıkarır, oysa tek bitlik Saat hangisinin daha eski olduğunu unuttuğu için ibrenin üstündeki `4`'ü çıkarır ve 10. adımda `4` yeniden istenince hata yapar.

## Saat'i yazın

`clock()`'ta `slots` çerçeveleri, `bits` kullanım bitlerini, `hand` ibrenin yerini, `where` ise her sayfanın hangi çerçevede olduğunu (`sayfa -> indeks`) tutar. `where` gerçek sistemdeki sayfa tablosu gibi davranır; böylece isabette `slots`'u baştan sona taramadan `O(1)` sürede doğrudan çerçevenin bitine ulaşırız. `for p in refs:` döngüsünün içini siz yazın:

1. **İsabet (`p in where`):** sayfanın kullanım bitini (`bits[where[p]]`) `1` yapın ve geçin.
2. **Iska — boş yer varsa (`None in slots`):** ilk boş indeksi (`slots.index(None)`) seçin.
3. **Iska — bellek doluysa:** ibre (`hand`) biti `1` olan sayfaları gördükçe bitini `0` yapıp dairesel olarak ilerlesin (`(hand + 1) % frames`). Biti `0` olan ilk konum `i = hand` kurbandır: eski sayfayı `where`'den silin ve ibreyi bir adım ilerletin.
4. Yeni sayfayı `slots[i]`, `bits[i] = 1` ve `where[p] = i` olarak yerleştirin.

:::terminal data-title="Saat" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
clock() işlevinin döngüsünü tamamlayın: isabette biti 1 yapın; ıskada boş yer yoksa ibreyle biti 1 olanları sıfırlayıp geçin, ilk 0 bitli sayfayı çıkarıp yenisini yerleştirin ve ibreyi ilerletin.
```python sayfa.py
from collections import OrderedDict, deque
import math, random


def fifo(refs, frames):
    queue, inside, faults = (deque(), set(), 0)
    for p in refs:
        if p in inside:
            continue
        faults += 1
        if len(queue) == frames:
            inside.discard(queue.popleft())
        queue.append(p)
        inside.add(p)
    return faults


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


def clock(refs, frames):
    slots, bits, hand, where, faults = ([None] * frames, [0] * frames, 0, {}, 0)
    for p in refs:
        # TODO: isabette kullanım bitini 1 yap; ıskada hata say, boş yer yoksa ibreyi döndür,
        # eski sayfayı where'den sil ve ibreyi ilerlet; yeni sayfayı bit=1 ile yerleştir
        pass
    return faults
```
```python ornekler.py
from sayfa import fifo, lru, clock

refs = [1, 2, 3, 4, 2, 1, 4, 2, 5, 4]
print(f"İkinci şans ve yaklaşım: FIFO {fifo(refs, 3)}, Saat {clock(refs, 3)}, LRU {lru(refs, 3)}")

belady = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
for frames in (3, 4):
    print(f"Belady ({frames} çerçeve): FIFO {fifo(belady, frames)}, Saat {clock(belady, frames)}, LRU {lru(belady, frames)}")
```
```expect
İkinci şans ve yaklaşım: FIFO 8, Saat 7, LRU 6
Belady (3 çerçeve): FIFO 9, Saat 9, LRU 10
Belady (4 çerçeve): FIFO 10, Saat 10, LRU 8
```
:::
:::hint İpucu 1
Önce `if p in where:` ile isabeti yakalayın: `bits[where[p]] = 1` yapıp `continue` edin. Iskada `faults += 1` yapmayı ve boş çerçeve (`None in slots`) durumunu unutmayın.
:::

:::hint İpucu 2
Bellek doluysa `while bits[hand]:` döngüsünde `bits[hand] = 0` (`==` değil `=`) ve `hand = (hand + 1) % frames` yapın. Döngü bitince `i = hand`, `del where[slots[i]]`, `hand = (hand + 1) % frames`; en sonda `slots[i], bits[i], where[p] = p, 1, i`.
:::

:::hint Çözüm
```python
if p in where:
    bits[where[p]] = 1
    continue
faults += 1
if None in slots:
    i = slots.index(None)
else:
    while bits[hand]:
        bits[hand] = 0
        hand = (hand + 1) % frames
    i = hand
    del where[slots[i]]
    hand = (hand + 1) % frames
slots[i], bits[i], where[p] = (p, 1, i)
```
:::

## Ne gördünüz

- **İlk dizide (`FIFO 8, Saat 7, LRU 6`):** Saat, 2'ye verdiği ikinci şans sayesinde FIFO'yu geçiyor. Ama 8. adımdan sonra bütün bitler `1` olduğu için kimin daha eski olduğunu unutuyor ve 9. adımda `1` yerine `4`'ü çıkararak LRU'nun bir hata gerisinde kalıyor.
- **Belady dizisinde (`9 → 10`):** 1. ve 2. öğreticiden tanıdık bu dizide LRU `10 → 8` düşerken **Saat de FIFO gibi Belady anomalisi yaşıyor (`9 → 10`)**. Tek bitlik Saat tam bir yığın sırası tutmadığı için çerçeve eklemek daha az hatayı garanti etmez.

Corbató bu algoritmayı bir aile olarak tanımlar: her sayfa için son `k` dönemin kullanımını tutan `k` bitlik bir yazmaçta `k = 0`, kullanım bilgisini hiç tutmayan FIFO'dur; `k = 1`, Multics'in kullandığı ve burada yazdığınız Saat'tir; `k` büyüdükçe algoritma LRU'ya yaklaşır ama her sayfa için daha çok bit ve tarama gerekir.

## Ne öğrendiniz

- Saat, isabette listeyi yeniden sıralamak yerine tek bir kullanım bitini `1` yaparak LRU'nun maliyetini düşürür.
- Biti `1` olan sayfaya ikinci şans verdiği için FIFO'dan iyi sonuç verebilir.
- Tek bit, hepsi `1` olan sayfalar arasındaki yakınlık sırasını unutur: bu yüzden LRU'nun ancak bir yaklaşığıdır ve FIFO gibi Belady anomalisine açık kalır.

## Kaynaklar

- F. J. Corbató, "A Paging Experiment with the Multics System", "The Multics Paging Algorithm" bölümü; [Multicians kopyası](https://multicians.org/paging-experiment.pdf).
