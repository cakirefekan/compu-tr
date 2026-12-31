---
title: Linux'ta iki liste ve geri dönüş mesafesi
summary: Linux'un dosya sayfaları için tuttuğu etkin ve etkin olmayan listeleri, çıkan sayfanın gölge girdisini ve geri dönüş mesafesini kendiniz kurun.
time: 25 dk
---
Gerçek bir çekirdek önceki eğitimdeki algoritmaların hiçbirini olduğu gibi kullanmaz. Linux'un `mm/workingset.c` dosyasının başındaki yorum, dosya sayfaları için nasıl karar verdiğini anlatır. Bu öğreticide onun sadeleştirilmiş bir modelini kuracaksınız.[1]

## İki liste

Yoruma göre:

- Her bellek düğümünde (NUMA düğümü) dosya sayfaları için iki saat listesi vardır: **etkin olmayan** (inactive) ve **etkin** (active).
- Yeni sayfa etkin olmayan listenin başından girer; geri kazanım o listenin sonundan yapılır.
- Etkin olmayan listedeyken birden çok erişilen sayfa etkin listeye geçer.
- Etkin liste fazla büyürse sonundaki sayfalar etkin olmayan listeye iner.

Bir kez okunup bırakılan sayfalar etkin olmayan listede kalır ve oradan çıkar; sık kullanılanlar etkin listede korunur. Bu, ARC'ın iki listesine benzer bir taramaya dayanıklılık sağlar.

## Gölge girdi ve geri dönüş mesafesi

İki listenin bir sorunu var: yeni bir çalışma kümesi etkin olmayan listeye sığmazsa, sayfaları ikinci kez erişilemeden çıkar ve etkin listeye hiç geçemez. Linux bunu şöyle çözer:

- Her çıkarma ve her etkinleştirme bir sayacı bir artırır (`nonresident_age`).
- Çıkan sayfanın boşalan yerine sayacın o anki değeri (E) yazılır: **gölge girdi**.
- Sayfa geri gelince sayaç R ise, aradaki fark **geri dönüş mesafesi**dir: R − E.
- Bu mesafe etkin listenin boyunu geçmiyorsa sayfa, etkin listenin yeri kendisine verilseydi önbellekte kalabilirdi. Linux onu hemen etkin listeye alır. Yorumun dosya sayfaları için yazdığı koşul (anonim sayfa terimleri olmadan): R − E ≤ etkin liste.

## Kuralı yazın

`linux2q()`'da listeler, sayaç ve gölge girdiler hazır. Eksik olan etkinleştirme koşulu: `p` sayfası `shadow` sözlüğündeyse gölge değerini (`E`) `.pop(p)` ile okuyup silin ve güncel `age` değerinden (`R`) çıkarın. Elde edilen mesafe `len(active)` değerini geçmiyorsa (`<=`) sayfa doğrudan etkin listeye alınır.

İş yükü: önce 1–5 dört kez okunur ve etkin listeye yerleşir; sonra yedi yeni sayfa 30 tur döner. Önbellek 10 çerçeve; etkin liste en çok 5.

:::terminal data-title="Linux" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
linux2q() işlevinde geri dönüş mesafesi kuralını yazın: gölge girdisi olan sayfanın mesafesi etkin listenin boyunu geçmiyorsa sayfayı doğrudan etkin listeye koyun.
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
            if len(inactive) + len(active) == c:
                victim, _ = inactive.popitem(last=False) if inactive else active.popitem(last=False)
                shadow[victim] = age
                age += 1
            # TODO: gölge girdisi olan sayfanın geri dönüş mesafesi (age - E) etkin listeyi geçmiyorsa doğrudan etkin listeye koy
            if False:
                active[p] = True
                age += 1
            else:
                inactive[p] = True
        while len(active) > active_max:
            q, _ = active.popitem(last=False)
            inactive[q] = True
    return faults
```
```python ornekler.py
from sayfa import lru, linux2q

# Önce 1-5 dört kez okunur ve etkin listeye yerleşir; sonra yedi yeni sayfa 30 tur döner.
refs = list(range(1, 6)) * 4 + list(range(100, 107)) * 30
print(f"Evre değişimi: LRU {lru(refs, 10)}, Linux {linux2q(refs, 10)}")
```
```expect
Evre değişimi: LRU 12, Linux 19
```
:::

## Ne gördünüz

Kural eksikken yeni yedi sayfa etkin olmayan listenin beş yerine sığmaz: her biri ikinci kez gelmeden çıkar, 215 hata. Kuralla geri gelen sayfaların mesafesi kısa çıkar, etkin listeye geçerler ve eski 1–5'i iterler: 19 hata.

Bu iş yükünde LRU daha iyi (12 hata), çünkü yedi sayfa on çerçeveye sığar. İki listenin kazancı taramalardadır. Altı sayfalık bir sıcak küme iki kez okunup araya 15 sayfalık bir tarama girdiğinde, bu benzetimde LRU 630, iki liste 485, ARC ve OPT 456 hata yapar.

## Modelin sınırları

- Yalnız dosya sayfaları var; çekirdeğin koşulundaki anonim sayfa (bir dosyaya bağlı olmayan, örneğin yığın ve öbek belleği) terimleri yok.
- "Fazla büyük" için bir eşik yorumda verilmiyor; burada etkin liste en çok 5 sayfa.
- Saat yerine sıralı listeler kullanılıyor; gölge girdiler hiç silinmiyor.

## Çok kuşaklı LRU

Linux'un daha yeni Multi-Gen LRU'su, sayfaları benzer yakınlıktaki **kuşaklara** ayırır.[2] Yaşlandırma (aging) genç kuşaklar üretir; çıkarma (eviction) yaşlı kuşakları tüketir. Belge ikisini bir üretici-tüketici modeli olarak anlatır. Dosya tanımlayıcısıyla birçok kez erişilen sayfalar katmanlara ayrılır. PID denetleyicisine benzer bir geri besleme döngüsü, katmanlardaki geri dönüşleri izleyerek anonim sayfaların mı dosya sayfalarının mı çıkarılacağına karar verir.

## Ne öğrendiniz

- Linux dosya sayfalarını etkin ve etkin olmayan iki listede tutar; ikinci erişim sayfayı etkin listeye taşır.
- Çıkan sayfanın yerine bir sayaç değeri, gölge girdi, yazılır.
- Geri dönüş mesafesi etkin listeyi geçmiyorsa sayfa hemen etkinleşir; böylece yeni bir çalışma kümesi takılıp kalmaz.

## Kaynaklar

- [1] Linux, `mm/workingset.c` başlık yorumu ([kaynak](https://raw.githubusercontent.com/torvalds/linux/master/mm/workingset.c)): "Double CLOCK lists", "Refaulting inactive pages", "Implementation" bölümleri.
- [2] Linux, Multi-Gen LRU tasarım belgesi ([docs.kernel.org](https://docs.kernel.org/next/mm/multigen_lru.html)): "Workflow overview", "Aging", "Eviction".
