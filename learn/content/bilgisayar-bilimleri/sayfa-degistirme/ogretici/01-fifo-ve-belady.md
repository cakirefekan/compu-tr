---
title: FIFO ve Belady anomalisi
summary: İlk gireni ilk çıkaran algoritmayı yazın; çerçeve sayısı artınca hatanın da arttığı diziyi kendiniz bulun.
time: 20 dk
---
Bellek, **çerçeve** denen eşit parçalara bölünür; her çerçeve bir sayfa tutar. Program bir sayfaya başvurduğunda sayfa bir çerçevedeyse bu bir **isabet**tir; değilse **sayfa hatası** olur ve sayfa diskten getirilir. Çerçeveler doluysa önce biri boşaltılmalıdır. Bu öğreticide en basit kuralı yazacaksınız: **FIFO**, ilk gireni ilk çıkarır.

## Elle bir kez

Başvuru dizisi 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5 ve 3 çerçeve olsun. FIFO'da çerçeveler bir kuyruktur: yeni sayfa sona girer, çıkan hep baştakidir.

:::stepper fifo
refs: 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5
frames: 3
:::

| Başvuru | Çerçeveler (eskiden yeniye) | Sonuç | Çıkan |
|---|---|---|---|
| 1 | 1 | **hata** |  |
| 2 | 1 2 | **hata** |  |
| 3 | 1 2 3 | **hata** |  |
| 4 | 2 3 4 | **hata** | 1 |
| 1 | 3 4 1 | **hata** | 2 |
| 2 | 4 1 2 | **hata** | 3 |
| 5 | 1 2 5 | **hata** | 4 |
| 1 | 1 2 5 | isabet |  |
| 2 | 1 2 5 | isabet |  |
| 3 | 2 5 3 | **hata** | 1 |
| 4 | 5 3 4 | **hata** | 2 |
| 5 | 5 3 4 | isabet |  |

Dokuz hata. Şimdi aynı diziyi 4 çerçeveyle düşünün: daha çok yer var, hata azalmalı, değil mi?

## FIFO'yu yazın

`fifo()` başvuru dizisini ve çerçeve sayısını alır, hata sayısını döndürür. Kuyruk için `deque`, "çerçevede mi?" sorusu için bir küme (`set`) hazır. Eksik olan döngü:

1. Sayfa kümede varsa isabettir, geçin.
2. Yoksa hatayı sayın. Kuyruk doluysa baştakini çıkarın (`queue.popleft()`) ve kümeden silin.
3. Yeni sayfayı kuyruğun sonuna ve kümeye ekleyin.

:::terminal data-title="FIFO" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
sayfa.py'deki fifo() işlevini tamamlayın: sayfa çerçevelerde yoksa hata sayın; çerçeveler doluysa ilk gireni çıkarın.
```python sayfa.py
from collections import OrderedDict, deque
import math, random


def fifo(refs, frames):
    queue, inside, faults = (deque(), set(), 0)
    # TODO: her p için: çerçevelerde yoksa hata say; kuyruk doluysa baştakini çıkar; yeniyi ekle
    pass
    return faults
```
```python ornekler.py
from sayfa import fifo

normal = [1, 2, 3, 4] * 3
belady = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
for frames in (3, 4):
    print(f"{frames} çerçeve: döngü {fifo(normal, frames)}, Belady {fifo(belady, frames)}")
```
```expect
3 çerçeve: döngü 12, Belady 9
4 çerçeve: döngü 4, Belady 10
```
:::
:::hint İpucu 1
Her `p` için önce `if p in inside:` ile isabeti atlayın (`continue`). Yoksa hatayı sayıp yer açmanız gerekir.
:::

:::hint İpucu 2
`len(queue) == frames` ise `queue.popleft()` ile çıkan sayfayı alıp `inside.discard(...)` ile kümeden silin; sonra yeni sayfayı hem `queue.append(p)` hem `inside.add(p)` ile ekleyin.
:::

:::hint Çözüm
```python
for p in refs:
    if p in inside:
        continue
    faults += 1
    if len(queue) == frames:
        inside.discard(queue.popleft())
    queue.append(p)
    inside.add(p)
```
:::

## Belady anomalisi

Dört sayfalık normal döngüde beklendiği gibi çerçeve sayısı 3'ten 4'e çıkınca hata `12`'den `4`'e düşüyor. Belady dizisinde ise tersine `9`'dan `10`'a çıkıyor. 4 çerçevenin tablosu nedenini gösterir:

| Başvuru | Çerçeveler (eskiden yeniye) | Sonuç | Çıkan |
|---|---|---|---|
| 1 | 1 | **hata** |  |
| 2 | 1 2 | **hata** |  |
| 3 | 1 2 3 | **hata** |  |
| 4 | 1 2 3 4 | **hata** |  |
| 1 | 1 2 3 4 | isabet |  |
| 2 | 1 2 3 4 | isabet |  |
| 5 | 2 3 4 5 | **hata** | 1 |
| 1 | 3 4 5 1 | **hata** | 2 |
| 2 | 4 5 1 2 | **hata** | 3 |
| 3 | 5 1 2 3 | **hata** | 4 |
| 4 | 1 2 3 4 | **hata** | 5 |
| 5 | 2 3 4 5 | **hata** | 1 |

Üç kritik ana dikkat edin:

- **Adım 5–6:** `1` ve `2` erken isabet eder ama FIFO giriş sırasını güncellemez.
- **Adım 7:** `5` gelince en erken giren `1`, yeni kullanılmış olmasına rağmen çıkarılır.
- **Adım 8–12:** Bu tek çıkarma art arda beş hatayı tetikler; toplamda 3 çerçevedeki `9` yerine `10` hata çıkar.

Bu davranışa, onu 1969'da yayımlayan Belady, Nelson ve Shedler'den dolayı **Belady anomalisi** denir.

Corbató, Multics'in algoritmasını bir aile olarak tanımlar: her sayfanın son `k` dönemdeki kullanımını tutan `k` bitlik yazmaçta `k = 0` FIFO'dur. Yani FIFO, kullanım bilgisini hiç tutmayan uçtur. Sonraki öğreticide o bilgiyi kullanan kuralı yazacaksınız.

## Ne öğrendiniz

- Sayfa hatası, başvurulan sayfanın hiçbir çerçevede olmamasıdır; çerçeveler doluysa biri çıkarılır.
- FIFO giriş sırasına bakar, kullanıma bakmaz.
- FIFO'da çerçeve eklemek hatayı azaltmayabilir, artırabilir bile: Belady anomalisi.

## Kaynaklar

- L. A. Belady, R. A. Nelson, G. S. Shedler, Communications of the ACM 12(6), 1969.
- F. J. Corbató, "A Paging Experiment with the Multics System", bölüm 19, s. 217–228; [Multicians kopyası](https://multicians.org/paging-experiment.pdf).
