---
title: FIFO ve Belady anomalisi
summary: İlk gireni ilk çıkaran algoritmayı yazın; çerçeve sayısı artınca hatanın da arttığı diziyi kendiniz bulun.
time: 20 dk
---
Bilgisayarın belleği (RAM), **çerçeve** denen eşit boylu kutulara bölünür; her çerçeve tek bir sayfa tutar. Bir program bir sayfayı istediğinde:

- Sayfa zaten bir çerçevedeyse bu bir **isabet**tir (hızlıdır).
- Değilse **sayfa hatası** olur ve sayfa diskten getirilir. Bütün çerçeveler doluysa önce biri boşaltılmalıdır.

Bu öğreticide en basit kuralı yazacaksınız: **FIFO** (*first in, first out* — ilk giren, ilk çıkar). Bir market kasası sırası gibi: en önce gelen en önce çıkar; arada bir kez daha görülüp görülmediğine hiç bakılmaz.

### Semboller ve değişkenler

- **`refs`:** Programın sırayla istediği sayfa numaralarının listesi (ör. `[1, 2, 3, 1, 4]`); algoritma bu diziyi baştan sona tek tek işler.
- **`frames`:** RAM'deki çerçeve (yuva) sayısı — belleğin aynı anda tutabileceği en fazla sayfa adedi.
- **`p`:** Döngünün o adımında programın istediği sayfa numarası.
- **`queue`:** Sayfaları belleğe giriş sırasıyla tutan çift uçlu kuyruk (`deque`): sol uç (`popleft()`) en eski ve ilk çıkacak, sağ uç (`append()`) en yeni sayfadır.
- **`inside`:** Şu an bellekte bulunan sayfaların kümesi (`set`). `p in inside` kontrolünü kuyruğu taramadan `O(1)` sürede yapmak için `queue` ile eşzamanlı tutulur.
- **`faults`:** İstenen sayfanın bellekte bulunamadığı (ıska) toplam adım sayısı; algoritmaların başarısını ölçen ana skor.
- **`deque`:** Python'ın iki uçtan `O(1)` sürede ekleme (`append`) ve çıkarma (`popleft`) yapabilen kuyruk yapısı (`collections.deque`).
- **`set`:** Python'ın sıra tutmayan ama üyelik kontrolünü (`in`), eklemeyi (`add`) ve silmeyi (`discard`) ortalama `O(1)` sürede yapan küme yapısı.
- **`O(1)`:** Sabit zaman karmaşıklığı — bellek kaç bin çerçeve olursa olsun işlemin süresi veri büyüdükçe artmaz.

## Elle bir kez

Başvuru dizisi `1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5` ve `3` çerçeve olsun. Adım adım ilerlerken `4` geldiğinde `1`'in, `1` geldiğinde `2`'nin nasıl çıktığına bakın:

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

Dokuz hata. Şimdi aynı diziyi `4` çerçeveyle düşünün: daha çok yer var, hata azalmalı — değil mi?

## FIFO'yu yazın

> **Not:** `fifo()` içinde **iki ayrı yapı** kullanıyoruz, çünkü her biri farklı bir işi hızlı yapar:
> - **`queue` (`deque`, çift uçlu kuyruk):** sayfaların *giriş sırasını* tutar. `queue.popleft()` baştaki en eski sayfayı anında (`O(1)`) çıkarır; `queue.append(p)` yeni sayfayı sona ekler.
> - **`inside` (`set`, küme):** "bu sayfa şu an bellekte mi?" sorusunu kuyruğu baştan sona taramadan anında (`O(1)`) yanıtlar (`p in inside`).
>
> Bir sayfa çıktığında veya eklendiğinde **ikisini birlikte** güncel tutmalıyız (`inside.discard(...)` ve `inside.add(...)`).

`fifo()` başvuru dizisini ve çerçeve sayısını alır, toplam sayfa hatasını döndürür. Eksik olan döngünün yapması gerekenler:

1. İstenen sayfa zaten bellekteyse hata saymadan devam edin.
2. Bellekte yoksa hatayı artırın; bellek doluysa **ilk giren** sayfayı kuyruktan ve üyelik kümesinden birlikte çıkarın.
3. Yeni sayfayı kuyruğun en yeni ucuna ve üyelik kümesine birlikte ekleyin.

:::terminal data-title="FIFO" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
sayfa.py'deki fifo() işlevini tamamlayın: sayfa çerçevelerde yoksa hata sayın; çerçeveler doluysa ilk gireni çıkarın.
```python sayfa.py
from collections import deque


def fifo(refs, frames):
    queue = deque()   # giriş sırasını tutar: sol en eski, sağ en yeni
    inside = set()    # hızlı arama için bellekteki sayfalar
    faults = 0        # toplam sayfa hatası
    # TODO: her p için: çerçevelerde yoksa hata say; kuyruk doluysa baştakini çıkar; yeniyi ekle
    pass
    return faults
```
```python kontrol.py hidden
from sayfa import fifo

tests = [
    ("Soğuk yükleme [1,2,3], 3 çerçeve", [1, 2, 3], 3, 3, "Her yeni sayfa bir sayfa hatasıdır."),
    ("İsabette hata sayma [1,2,1,2], 2 çerçeve", [1, 2, 1, 2], 2, 2, "Bellekte zaten olan sayfa (inside) hata sayılmamalı."),
    ("İlk giren çıkar [1,2,3,1,4], 3 çerçeve", [1, 2, 3, 1, 4], 3, 4, "4 gelince 1 çıkmalı; queue ve inside birlikte güncellenmeli."),
    ("Belady 3 çerçeve", [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], 3, 9, "Kuyruk sırasını ve dolu kontrolünü gözden geçirin."),
    ("Belady 4 çerçeve", [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], 4, 10, "FIFO isabette sırayı değiştirmez."),
]
ok = True
for name, refs, frames, exp, hint in tests:
    got = fifo(refs, frames)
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
from sayfa import fifo

# 1. Normal 4 sayfalık döngü: 4 çerçeveye tam sığar
normal = [1, 2, 3, 4] * 3

# 2. Belady dizisi: 3 ve 4 çerçeveyle beklenmedik bir terslik çıkar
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
Her `p` için önce `if p in inside:` ile isabeti atlayın (`continue`). Yoksa `faults += 1` yapıp yer açmanız gerekir.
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

Dört sayfalık normal döngüde beklendiği gibi çerçeve sayısı 3'ten 4'e çıkınca hata `12`'den `4`'e düşüyor. Belady dizisinde ise tersine **`9`'dan `10`'a çıkıyor**. 4 çerçevenin tablosu nedenini gösterir:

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

- **Adım 5–6:** `1` ve `2` yeniden kullanılır ama FIFO bu bilgiyi çöpe atar, giriş sırasını güncellemez.
- **Adım 7:** `5` gelince en erken giren `1`, az önce kullanılmış olmasına rağmen çıkarılır.
- **Adım 8–12:** Bu tek yanlış karar art arda beş hatayı tetikler; toplamda 3 çerçevedeki `9` yerine `10` hata çıkar.

Bu şaşırtıcı davranışa, onu 1969'da yayımlayan Belady, Nelson ve Shedler'den dolayı **Belady anomalisi** denir. Sorunun kökü basittir: FIFO sayfaların *ne zaman kullanıldığına* hiç bakmaz. Sonraki öğreticide kullanım bilgisini kullanan iki kuralı (OPT ve LRU) yazacaksınız.

## Deneyin

Örnektekilerden farklı, `10–14` başvuruluk kendi **Belady dizinizi** bulun: `ornekler.py` içine yeni bir `dizi = [...]` ekleyip `fifo(dizi, 4) > fifo(dizi, 3)` veren bir sıra yakalamaya çalışın. İpucu: `3` çerçevenin döngüyle senkron tuttuğu bir sayfayı `4` çerçeve tam kritik anda dışarı atsın.

## Ne öğrendiniz

- Sayfa hatası, başvurulan sayfanın hiçbir çerçevede olmamasıdır; çerçeveler doluysa biri çıkarılır.
- FIFO sırayı `deque` ile, hızlı üyelik kontrolünü `set` ile tutar; giriş sırasına bakar, kullanıma bakmaz.
- FIFO'da çerçeve eklemek hatayı azaltmayabilir, artırabilir bile: Belady anomalisi.

## Kaynaklar

- L. A. Belady, R. A. Nelson, G. S. Shedler, Communications of the ACM 12(6), 1969.
- F. J. Corbató, "A Paging Experiment with the Multics System", bölüm 19, s. 217–228; [Multicians kopyası](https://multicians.org/paging-experiment.pdf).
