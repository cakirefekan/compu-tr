---
title: Kendi deneyinizi kurmak
summary: Hawkeye, Predictive Marker, Linux'un iki listesi ve SIEVE'i kendi diziniz, komut iziniz ve tahminlerinizle nasıl çalıştırırsınız?
---
Bu rehber, iki eğitimdeki tüm algoritmaları kendi verilerinizle nasıl sınayacağınızı gösterir. Aşağıdaki terminalde `sayfa.py`'nin tamamı hazır; komutları elle yazabilir ya da düğmelere basabilirsiniz.

1. Komut iziyle (`pcs`) Hawkeye'ı LRU ve OPT'ye karşı çalıştırın:

   ```sh
   python3 -c "from sayfa import *; r = [i % 6 + 1 if k == 0 else 1000 + i * 2 + k for i in range(200) for k in range(3)]; pcs = [1 if k == 0 else 2 for i in range(200) for k in range(3)]; print('LRU', lru(r, 8), 'Hawkeye', hawkeye(r, pcs, 8), 'OPT', opt(r, 8))"
   ```

2. Doğru tahminlere tek bir yanlış tahmin ekleyip Predictive Marker'ı Blind Oracle ve OPT ile karşılaştırın:

   ```sh
   python3 -c "from sayfa import *; r = ['a', 'b', 'c'] + ['b', 'c'] * 50; p = next_arrivals(r); p[0] = 1; print('OPT', opt(r, 2), 'Blind', marker(r, 2, p, 'blind'), 'Predictive', marker(r, 2, p, 'predictive'))"
   ```

3. Birden çok bellek boyutunda (`4, 8, 12` çerçeve) LRU, ARC, SIEVE ve Linux'un iki listesini karşılaştırın:

   ```sh
   python3 -c "from sayfa import *; r = [x for t in range(10) for x in list(range(1, 7)) * 2 + list(range(100 + t * 15, 115 + t * 15))]; print([(c, lru(r, c), arc(r, c), sieve(r, c), linux2q(r, c)) for c in (4, 8, 12)])"
   ```

Uzun bir dizi için her satırda bir sayfa numarası olan bir dosyadan okuyabilirsiniz: `refs = [int(x) for x in open("dizi.txt")]`.

Rastgele seçim yapan `marker` ve `lecar` işlevlerinde tek bir çalıştırma yerine birkaç `seed` değeri deneyin.

:::terminal data-title="Deneme" data-height="560"
```python sayfa.py
from collections import OrderedDict, deque
import math, random

def fifo(refs, frames):
    """İlk giren ilk çıkar."""
    queue, inside, faults = deque(), set(), 0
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
    """En uzun süredir kullanılmayanı çıkar."""
    cache, faults = OrderedDict(), 0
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
    """En az kullanılanı çıkar; sıklık önbellekteyken sayılır, eşitlikte en eski başvurulan çıkar."""
    cache, faults = OrderedDict(), 0                             # sayfa -> sıklık; sırası yakınlık
    for p in refs:
        if p in cache:
            cache[p] += 1; cache.move_to_end(p)
            continue
        faults += 1
        if len(cache) == frames:
            del cache[min(cache, key=lambda k: cache[k])]
        cache[p] = 1
    return faults

def opt(refs, frames):
    """Gelecekte en geç kullanılacak olanı çıkar (gelecek bilinirse en az hata)."""
    cache, faults = set(), 0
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
            cache.discard(max(sorted(cache), key=next_use))   # eşitlikte küçük numara: sonuç her seferinde aynı
        cache.add(p)
    return faults

def clock(refs, frames):
    """Saat (ikinci şans): Multics'in k = 1 kullanım biti algoritması."""
    slots, bits, hand, where, faults = [None] * frames, [0] * frames, 0, {}, 0
    for p in refs:
        if p in where:
            bits[where[p]] = 1                 # başvuru kullanım bitini açar
            continue
        faults += 1
        if None in slots:                      # boş çerçeve varsa ibreyi beklemeden doldur
            i = slots.index(None)
        else:
            while bits[hand]:                  # biti 1 olanı tut, bitini sıfırla, ilerle
                bits[hand] = 0
                hand = (hand + 1) % frames
            i = hand
            del where[slots[i]]
            hand = (hand + 1) % frames
        slots[i], bits[i], where[p] = p, 1, i  # yeni sayfa başvurulduğu için biti 1
    return faults

def arc(refs, c):
    """ARC(c), Megiddo ve Modha 2003, Şekil 4."""
    T1, T2, B1, B2 = OrderedDict(), OrderedDict(), OrderedDict(), OrderedDict()   # sonda MRU, başta LRU
    p, faults = 0.0, 0

    def replace(x):
        nonlocal T1, T2
        if T1 and (len(T1) > p or (x in B2 and len(T1) == p)):
            y, _ = T1.popitem(last=False); B1[y] = True
        else:
            y, _ = T2.popitem(last=False); B2[y] = True

    for x in refs:
        if x in T1 or x in T2:                                   # Durum I: isabet
            (T1 if x in T1 else T2).pop(x); T2[x] = True
            continue
        faults += 1
        if x in B1:                                              # Durum II
            p = min(p + (1 if len(B1) >= len(B2) else len(B2) / len(B1)), c)
            replace(x); B1.pop(x); T2[x] = True
        elif x in B2:                                            # Durum III
            p = max(p - (1 if len(B2) >= len(B1) else len(B1) / len(B2)), 0)
            replace(x); B2.pop(x); T2[x] = True
        else:                                                    # Durum IV
            if len(T1) + len(B1) == c:                           # A
                if len(T1) < c:
                    B1.popitem(last=False); replace(x)
                else:
                    T1.popitem(last=False)
            elif len(T1) + len(B1) < c:                          # B
                total = len(T1) + len(T2) + len(B1) + len(B2)
                if total >= c:
                    if total == 2 * c:
                        B2.popitem(last=False)
                    replace(x)
            T1[x] = True
    return faults

def lecar(refs, n, lam=0.45, seed=1, trace=None):
    """LeCaR(LRU, LFU), Vietri vd. 2018, Algoritma 1 ve 2.

    Makalenin verdiği değerler: öğrenme hızı λ = 0,45, unutma katsayısı d = 0,005^(1/N), ağırlıklar başta eşit.
    Makalenin açık bıraktığı yerler, bu taslağın seçimi:
    - Geçmiş "önbellek kadar" girdi tutar; taslak her politikanın geçmişini N // 2 ile sınırlar.
    - Algoritma 1'de sayfa geçmişten UPDATEWEIGHT'ten önce silinir; ağırlık hangi geçmişte bulunduğuna göre
      güncellenir, taslak önce bakıp sonra siler.
    - LFU'da sıklık sayılır; çıkarılan sayfanın sıklığı geçmişte saklanır ve sayfa geri gelirse kaldığı yerden
      sürer (sıfırlanırsa geri gelen sık sayfa en düşük sıklıkla girer ve LFU onu hemen çıkarır).
      Eşitlikte en eski başvurulan çıkar.
    - Politika seçimi rastgeledir; aynı sonuç için tohum sabit (seed).
    """
    rng = random.Random(seed)
    d = 0.005 ** (1 / n)
    w = {"lru": 0.5, "lfu": 0.5}
    cache = OrderedDict()                                        # sayfa -> sıklık; sırası yakınlık (sonda en yeni)
    hist = {"lru": OrderedDict(), "lfu": OrderedDict()}          # sayfa -> (çıkarıldığı an, sıklığı)
    cap, faults = max(1, n // 2), 0
    for t, q in enumerate(refs):
        if q in cache:
            cache[q] += 1; cache.move_to_end(q)
        else:
            faults += 1
            freq = 0
            for name, other in (("lru", "lfu"), ("lfu", "lru")):
                if q in hist[name]:                              # bu politikanın çıkardığı sayfa geri istendi: pişmanlık
                    when, freq = hist[name].pop(q)
                    r = d ** (t - when)
                    w[other] *= math.exp(lam * r)
                    w["lru"], w["lfu"] = w["lru"] / (w["lru"] + w["lfu"]), w["lfu"] / (w["lru"] + w["lfu"])
                    break
            if len(cache) == n:
                action = "lru" if rng.random() < w["lru"] else "lfu"
                if action == "lru":
                    victim = next(iter(cache))
                else:
                    victim = min(cache, key=lambda k: cache[k])  # ilk en küçük: eşitlikte en eski
                if len(hist[action]) >= cap:
                    hist[action].popitem(last=False)
                hist[action][victim] = (t, cache.pop(victim))
            cache[q] = freq + 1
        if trace is not None:
            trace.append(w["lru"])
    return faults

def sieve(refs, c):
    """SIEVE, Zhang vd. 2024 (NSDI), Algoritma 1.

    Tek bir FIFO kuyruğu (baş en yeni, kuyruk en eski), sayfa başına bir "ziyaret edildi" biti ve bir ibre.
    İsabette yalnız bit 1 olur. Iskada ibre kuyruk ucundan başa doğru yürür: biti 1 olanın bitini
    sıfırlayıp geçer, biti 0 olan ilk sayfayı çıkarır. İbre çıkarmadan sonra kaldığı yerden sürer;
    yeni sayfa hep başa girer.
    """
    queue, visited, hand, faults = [], {}, None, 0    # queue[0] kuyruk ucu (en eski), queue[-1] baş (en yeni)
    for x in refs:
        if x in visited:
            visited[x] = 1
            continue
        faults += 1
        if len(queue) == c:
            i = 0 if hand is None else hand
            while visited[queue[i]] == 1:
                visited[queue[i]] = 0
                i = i + 1 if i + 1 < len(queue) else 0
            del visited[queue.pop(i)]
            hand = i if i < len(queue) else None
        queue.append(x)
        visited[x] = 0
    return faults

def hawkeye(refs, pcs, c, trace=None):
    """Hawkeye'ın sadeleştirilmiş hâli: Jain ve Lin, ISCA 2016, §3.1 (OPTgen), §3.3 (öngörücü), §3.4 ve Tablo 1.

    refs[i] sayfası pcs[i] komutuyla istenir. Makaleden: OPTgen geçmişi önbelleğin 8 katı; bir başvurunun
    OPT kararı sayfanın bir sonraki kullanımında belli olur; kullanım aralığındaki doluluk her yerde c'den
    küçükse OPT isabetidir ve aralık bir artırılır, değilse ıskadır ve hiçbir şey değişmez. Öngörücü komut
    başına 3 bitlik sayaçtır; OPT isabetinde son komut olumlu, ıskada olumsuz eğitilir; yüksek bit 1 ise
    "dost". Değiştirme Tablo 1: düşmana RRIP 7, dosta 0; dost ıskada öteki satırlar (RRIP < 6 ise) yaşlanır;
    önce RRIP 7, yoksa en yüksek RRIP çıkar; çıkan dostun komutu bir azaltılır.
    Makalenin vermediği ya da bu sadeleştirmede değiştirilenler:
    - Tek bir küme (tam ilişkili önbellek), örnekleme yok, zaman dilimi 1 erişim.
    - Sayaçlar bir artıp bir azalır, 0 ile 7 arasında kalır, başta 4'tür (makale adım ve başlangıç değeri vermez).
    - Geçmiş penceresinin dışında kalan yeniden kullanım eğitilmez.
    """
    W = 8 * c
    occ = deque()                 # occ[j]: zaman (t - len(occ) + 1 + j) için örtüşen yaşam aralığı sayısı
    last = {}                     # sayfa -> (son erişim zamanı, son komut)
    counter = {}                  # komut -> 0..7
    cache = OrderedDict()         # sayfa -> [rrip, son komut]
    faults = 0
    for t, (x, pc) in enumerate(zip(refs, pcs)):
        occ.append(0)
        if len(occ) > W:
            occ.popleft()
        if x in last:
            t0, pc0 = last[x]
            start = len(occ) - 1 - (t - t0)
            if start >= 0:
                if all(occ[j] < c for j in range(start, len(occ) - 1)):
                    for j in range(start, len(occ) - 1):
                        occ[j] += 1
                    counter[pc0] = min(7, counter.get(pc0, 4) + 1)
                else:
                    counter[pc0] = max(0, counter.get(pc0, 4) - 1)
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

def marker(refs, k, predictions=None, mode="random", seed=1):
    """Marker ailesi: Lykouris ve Vassilvitskii, ICML 2018, §3.2 ve Algoritma 1.

    mode="random": klasik Marker (işaretsizlerden rastgele çıkarır).
    mode="blind": tahmine körü körüne uyar, önbellekte tahmini en uzak olanı çıkarır (makalenin deneylerindeki
    Blind Oracle).
    mode="predictive": Predictive Marker. Temiz sayfa gelince yeni bir zincir başlar ve işaretsizlerden tahmini en
    uzak olan çıkar. Bayat sayfa gelince zincirinin boyu bir artar; boy H_k'yi geçmediyse yine tahmine göre,
    geçtiyse rastgele işaretsiz bir sayfa çıkar.
    predictions[i]: i. başvurudaki sayfanın bir sonraki geliş zamanı için tahmin.
    Makalenin vermediği: eşit tahminde hangisinin çıkacağı; burada en küçük sayfa numarası.
    """
    rng = random.Random(seed)
    Hk = sum(1 / j for j in range(1, k + 1))
    cache, marked, stale = set(), set(), set()
    pred, chain_len, chain_of = {}, {}, {}
    faults = 0
    for i, z in enumerate(refs):
        if predictions is not None:
            pred[z] = predictions[i]
        if z in cache:
            marked.add(z)
            continue
        faults += 1
        if len(cache) < k:
            cache.add(z)
            marked.add(z)
            continue
        if mode == "blind":
            e = max(sorted(cache), key=lambda q: pred[q])
        else:
            if len(marked) == k:                       # yeni evre
                marked, stale, chain_len, chain_of = set(), set(cache), {}, {}
            unmarked = sorted(cache - marked)
            if mode == "random":
                e = rng.choice(unmarked)
            else:
                if z not in stale:                     # temiz: yeni zincir
                    c_id = z
                    chain_len[c_id] = 1
                else:                                  # bayat: hangi zincirin temsilcisi?
                    c_id = chain_of.get(z, z)
                    chain_len[c_id] = chain_len.get(c_id, 0) + 1
                if chain_len[c_id] <= Hk:
                    e = max(unmarked, key=lambda q: pred[q])
                else:
                    e = rng.choice(unmarked)
                chain_of[e] = c_id                     # çıkan sayfa zincirin yeni temsilcisi
        cache.discard(e)
        cache.add(z)
        marked.add(z)
    return faults

def next_arrivals(refs):
    """Her başvurudaki sayfanın bir sonraki geliş zamanı; hiç gelmeyecekse n (makaledeki y_i)."""
    n, nxt, out = len(refs), {}, [0] * len(refs)
    for i in range(n - 1, -1, -1):
        out[i] = nxt.get(refs[i], n)
        nxt[refs[i]] = i
    return out

def linux2q(refs, c, active_max=None):
    """Linux'un dosya sayfaları için iki saat listesi, mm/workingset.c başlık yorumuna göre sadeleştirilmiş.

    Yeni sayfa etkin olmayan listenin başına girer; çıkarma o listenin sonundan yapılır. Etkin olmayan listede
    ikinci kez erişilen sayfa etkin listeye geçer; etkin liste fazla büyürse sonu etkin olmayan listeye iner.
    Her çıkarma ve her etkinleştirme bir sayacı (nonresident_age) bir artırır. Çıkan sayfanın yerine sayacın o
    anki değeri (E) gölge girdi olarak yazılır. Sayfa geri geldiğinde sayaç R ise geri dönüş mesafesi R - E'dir;
    bu, etkin listenin boyunu geçmiyorsa sayfa hemen etkin listeye girer.
    Bu sadeleştirmenin seçimleri: yalnız dosya sayfaları (anon terimleri yok); "fazla büyük" eşiği verilmediği
    için etkin liste en çok c // 2 tutulur; saat yerine sıralı listeler kullanılır; gölge girdiler hiç silinmez.
    """
    if active_max is None:
        active_max = c // 2
    inactive, active, shadow = OrderedDict(), OrderedDict(), {}   # sonda en yeni
    age, faults = 0, 0
    for p in refs:
        if p in active:
            active.move_to_end(p)
            continue
        if p in inactive:                              # ikinci erişim: etkin listeye
            del inactive[p]
            active[p] = True
            age += 1
        else:
            faults += 1
            if len(inactive) + len(active) == c:
                victim, _ = inactive.popitem(last=False) if inactive else active.popitem(last=False)
                shadow[victim] = age
                age += 1
            if p in shadow and age - shadow.pop(p) <= len(active):
                active[p] = True                       # geri dönüş mesafesi yeterince kısa: hemen etkin
                age += 1
            else:
                inactive[p] = True
        while len(active) > active_max:                # etkin liste fazla büyüdü: sonu etkin olmayana iner
            q, _ = active.popitem(last=False)
            inactive[q] = True
    return faults
```
```step Hawkeye / komut izi
python3 -c "from sayfa import *; r = [i % 6 + 1 if k == 0 else 1000 + i * 2 + k for i in range(200) for k in range(3)]; pcs = [1 if k == 0 else 2 for i in range(200) for k in range(3)]; print('LRU', lru(r, 8), 'Hawkeye', hawkeye(r, pcs, 8), 'OPT', opt(r, 8))"
```
```step Gürültülü tahmin
python3 -c "from sayfa import *; r = ['a', 'b', 'c'] + ['b', 'c'] * 50; p = next_arrivals(r); p[0] = 1; print('OPT', opt(r, 2), 'Blind', marker(r, 2, p, 'blind'), 'Predictive', marker(r, 2, p, 'predictive'))"
```
```step Boyut eğrisi
python3 -c "from sayfa import *; r = [x for t in range(10) for x in list(range(1, 7)) * 2 + list(range(100 + t * 15, 115 + t * 15))]; print([(c, lru(r, c), arc(r, c), sieve(r, c), linux2q(r, c)) for c in (4, 8, 12)])"
```
:::
