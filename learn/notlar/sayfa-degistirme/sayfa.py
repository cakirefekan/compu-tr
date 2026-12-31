"""Sayfa değiştirme benzetimleri: learn'deki "Sayfa değiştirme algoritmaları" eğitiminin alıştırma taslakları.

Her işlev bir başvuru dizisini (sayfa numaraları) ve çerçeve sayısını alır, sayfa hatası (ıska) sayısını döndürür.
Kurallar kaynaklardan:
- FIFO ve Saat: Corbató, "A Paging Experiment with the Multics System" (1969), "The Multics Paging Algorithm":
  k = 0 FIFO'dur; Multics k = 1 kullanır. Kullanım biti başvuruda 1 olur; ibre gezdiği sayfanın bitine bakar,
  1 ise sayfayı tutar, 0 ise değiştirir; her iki durumda bit sıfırlanır ve ibre ilerler.
- OPT: gelecekte en geç kullanılacak (ya da hiç kullanılmayacak) sayfayı çıkarır (Belady'nin MIN'i).
- ARC: Megiddo ve Modha, FAST 2003, Şekil 4, birebir.
- LeCaR: Vietri vd., HotStorage 2018, Algoritma 1 ve 2; makalenin açık bıraktığı yerler işlevin içinde not edildi.
Python 3, yalnız standart kitaplık.
"""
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

    Makalenin verdiği değerler: öğrenme hızı λ = 0,45, indirim d = 0,005^(1/N), ağırlıklar başta eşit.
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


if __name__ == "__main__":
    belady = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
    print("Belady dizisi:", belady)
    for f in (3, 4):
        print(f"  {f} çerçeve: FIFO {fifo(belady, f)}, LRU {lru(belady, f)}, OPT {opt(belady, f)}, Saat {clock(belady, f)}")
