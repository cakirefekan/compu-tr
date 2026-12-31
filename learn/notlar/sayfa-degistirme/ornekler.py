"""Dokuz öğreticinin başvuru dizileri ve beklenen çıktıları. Çalıştırın: python3 ornekler.py

Çıktı, learn'deki alıştırmaların ```expect bloklarına giren sonuçları üretir. sayfa.py ile aynı klasörde durur.
"""
import bisect, random
from sayfa import fifo, lru, lfu, opt, clock, arc, lecar, sieve, hawkeye, marker, next_arrivals, linux2q

# Eğitim 1, Öğretici 1: normal döngü ve Belady anomalisi
NORMAL = [1, 2, 3, 4] * 3
BELADY = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]

# Eğitim 1, Öğretici 2: tarama zayıflığını gösteren 4 çerçevelik dizi
LRU_TARAMA = [1, 2, 3] * 2 + [10, 11, 12, 13] + [1, 2, 3]

# Eğitim 1, Öğretici 3: ikinci şansın FIFO'yu geçtiği, tek bitin LRU'dan ayrıldığı dizi (3 çerçeve)
SAAT = [1, 2, 3, 4, 2, 1, 4, 2, 5, 4]

# Eğitim 1, Öğretici 4: B1 ve B2 isabetleriyle p'yi 0 -> 6 -> 1 oynatan üç evreli ARC yükü (6 çerçeve)
ARC_HOT = [40, 41, 42, 43]
ARC_ISYUKU = [1, 2, 3, 4] * 3 + list(range(20, 26)) * 3 + list(range(30, 36)) * 3 + ARC_HOT * 3
for _s in range(1, 6):
    ARC_ISYUKU += list(range(_s * 100, _s * 100 + 10)) + ARC_HOT * 3


def lecar_isyuku(n=10, h=6, rounds=60, windows=30):
    """Eğitim 1, Öğretici 5: önce LFU'ya uygun, sonra LRU'ya uygun iki evre."""
    hot = list(range(1, h + 1))
    p1, nxt = hot * 3, 10000
    for i in range(rounds * h):
        p1 += [hot[i % h], nxt]
        nxt += 1
    p2, base, k = [], 50000, n - 2
    for w in range(windows):
        p2 += [base + w * k + j for j in range(k)] * 4
    return p1, p2


def hawkeye_isyuku(rounds=600):
    """Eğitim 2, Öğretici 1: komut 1 sığan 6 sayfalık döngü, komut 2 sığmayan 16 sayfalık döngü (8 çerçeve)."""
    refs, pcs = [], []
    for i in range(rounds):
        refs.append(i % 6 + 1)
        pcs.append(1)
        for k in range(2):
            refs.append(100 + (2 * i + k) % 16)
            pcs.append(2)
    return refs, pcs


def tablo(ad, refs, boyutlar, kurallar):
    print(ad)
    for c in boyutlar:
        satir = ", ".join(f"{isim} {f(refs, c)}" for isim, f in kurallar)
        print(f"  {c:>3} çerçeve: {satir}")


if __name__ == "__main__":
    print("Eğitim 1 — Öğretici 1: FIFO")
    for f in (3, 4):
        print(f"{f} çerçeve: döngü {fifo(NORMAL, f)}, Belady {fifo(BELADY, f)}")

    print("\nEğitim 1 — Öğretici 2: OPT ve LRU")
    for f in (3, 4):
        print(f"Belady ({f} çerçeve): OPT {opt(BELADY, f)}, LRU {lru(BELADY, f)}")
    print(f"Tarama (4 çerçeve): OPT {opt(LRU_TARAMA, 4)}, LRU {lru(LRU_TARAMA, 4)}")

    print("\nEğitim 1 — Öğretici 3: Saat")
    print(f"İkinci şans ve yaklaşım: FIFO {fifo(SAAT, 3)}, Saat {clock(SAAT, 3)}, LRU {lru(SAAT, 3)}")
    for f in (3, 4):
        print(f"Belady ({f} çerçeve): FIFO {fifo(BELADY, f)}, Saat {clock(BELADY, f)}, LRU {lru(BELADY, f)}")

    print("\nEğitim 1 — Öğretici 4: ARC ve uyarlama")
    print(f"LRU {lru(ARC_ISYUKU, 6)}, ARC {arc(ARC_ISYUKU, 6)}, OPT {opt(ARC_ISYUKU, 6)}")

    print("\nEğitim 1 — Öğretici 5: LeCaR")
    p1, p2 = lecar_isyuku()
    trace = []
    total = lecar(p1 + p2, 10, trace=trace)
    print(f"LRU {lru(p1 + p2, 10)}, LFU {lfu(p1 + p2, 10)}, LeCaR {total}")
    print(f"w_lru evre 1 sonunda {trace[len(p1) - 1]:.2f}, evre 2 sonunda {trace[-1]:.2f}")

    print("\nEğitim 2 — Öğretici 1: Hawkeye")
    hr, hp = hawkeye_isyuku()
    print(f"LRU {lru(hr, 8)}, Hawkeye {hawkeye(hr, hp, 8)}, OPT {opt(hr, 8)}")

    print("\nEğitim 2 — Öğretici 2: Predictive Marker")
    refs1 = ["a", "b", "c"] + ["b", "c"] * 200
    pred1 = next_arrivals(refs1)
    pred1[0] = 1
    print(f"Tek yanlış (k=2): OPT {opt(refs1, 2)}, Blind Oracle {marker(refs1, 2, pred1, 'blind')}, Predictive Marker {marker(refs1, 2, pred1, 'predictive')}")
    refs2, bad = [100, 1, 2, 3, 4], [0, 5000, 4000, 3000, 2000]
    for r in range(1, 41):
        refs2.append(100 + r); bad.append(0)
        for p, pr in [(1, 5000), (2, 4000), (3, 3000), (4, 2000)]:
            refs2.append(p); bad.append(pr)
    good = next_arrivals(refs2)
    print(f"Doğru tahmin (k=5): OPT {opt(refs2, 5)}, Marker {marker(refs2, 5, mode='random')}, Predictive Marker {marker(refs2, 5, good, 'predictive')}")
    print(f"Kötü tahmin (k=5): OPT {opt(refs2, 5)}, Blind Oracle {marker(refs2, 5, bad, 'blind')}, Predictive Marker {marker(refs2, 5, bad, 'predictive')}")

    print("\nEğitim 2 — Öğretici 3: Linux iki liste")
    lrefs = list(range(1, 6)) * 4 + list(range(100, 107)) * 30
    print(f"Evre değişimi: LRU {lru(lrefs, 10)}, Linux {linux2q(lrefs, 10)}")
    lscan, _ln = [], 100
    for _ in range(30):
        lscan += list(range(1, 7)) * 2 + list(range(_ln, _ln + 15))
        _ln += 15
    print(f"Tarama: LRU {lru(lscan, 10)}, Linux {linux2q(lscan, 10)}, ARC {arc(lscan, 10)}, OPT {opt(lscan, 10)}")

    print("\nEğitim 2 — Öğretici 4: Kazanç neye bağlı (SIEVE)")
    srefs, spcs, new = [], [], 1000
    for i in range(200):
        srefs.append(i % 6 + 1); spcs.append(1)
        for _ in range(2):
            srefs.append(new); spcs.append(2); new += 1
    tablo("Döngü ve akış", srefs, (4, 8, 16, 18),
          [("LRU", lru), ("SIEVE", sieve), ("Hawkeye", lambda r, c: hawkeye(r, spcs, c)), ("OPT", opt)])
    tablo("İki evre", p1 + p2, (10, 20, 40),
          [("LRU", lru), ("ARC", arc), ("SIEVE", sieve), ("LeCaR", lecar)])
    rng = random.Random(1)
    cum, s = [], 0.0
    for i in range(1, 501):
        s += 1 / i ** 0.8
        cum.append(s)
    zrefs = [bisect.bisect_left(cum, rng.random() * s) + 1 for _ in range(3000)]
    tablo("Zipf", zrefs, (10, 50, 100),
          [("LRU", lru), ("ARC", arc), ("SIEVE", sieve), ("LeCaR", lecar)])
