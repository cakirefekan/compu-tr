"""Öğreticilerin başvuru dizileri ve beklenen çıktıları. Çalıştırın: python3 ornekler.py

Çıktı, learn'deki alıştırmaların ```expect bloklarına girecek olan metindir. sayfa.py ile aynı klasörde durur.
"""
from sayfa import fifo, lru, lfu, opt, clock, arc, lecar

# Öğretici 1-2: Belady anomalisini gösteren klasik dizi
BELADY = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]

# Öğretici 3: Saat'in FIFO'dan iyi, LRU kadar iyi olduğu kısa bir dizi (3 çerçeve)
SAAT = [1, 1, 2, 3, 4, 2, 1, 2]

# Öğretici 4: dört sayfalık sıcak bir küme, arada bir kez okunan 12 sayfalık tarama (6 çerçeve)
SICAK = [1, 2, 3, 4]
TARAMA = SICAK * 3 + list(range(100, 112)) + SICAK * 3


def lecar_isyuku(n=10, h=6, rounds=60, windows=30):
    """Öğretici 5: önce LFU'ya uygun, sonra LRU'ya uygun iki evre.

    Evre 1: h sık sayfa, her birinin arasında bir kez okunan bir sayfa; sık sayfa 2h başvuruda bir döner,
    2h > n olduğu için LRU onu dönmeden çıkarır, LFU tutar.
    Evre 2: n - 2 sayfalık pencere dört kez okunur, sonra yenisine geçilir; LFU eski sık sayfaları tutup
    pencereye yer bırakmaz, LRU pencereyi tutar.
    """
    hot = list(range(1, h + 1))
    p1, nxt = hot * 3, 10000
    for i in range(rounds * h):
        p1 += [hot[i % h], nxt]
        nxt += 1
    p2, base, k = [], 50000, n - 2
    for w in range(windows):
        p2 += [base + w * k + j for j in range(k)] * 4
    return p1, p2


if __name__ == "__main__":
    print("Öğretici 1: FIFO")
    for f in (3, 4):
        print(f"{f} çerçeve: {fifo(BELADY, f)} hata")
    print("\nÖğretici 2: OPT ve LRU")
    for f in (3, 4):
        print(f"{f} çerçeve: OPT {opt(BELADY, f)}, LRU {lru(BELADY, f)}")
    print("\nÖğretici 3: Saat")
    print(f"FIFO {fifo(SAAT, 3)}, Saat {clock(SAAT, 3)}, LRU {lru(SAAT, 3)}")
    print("\nÖğretici 4: ARC ve tarama")
    print(f"LRU {lru(TARAMA, 6)}, ARC {arc(TARAMA, 6)}, OPT {opt(TARAMA, 6)}")
    print("\nÖğretici 5: LeCaR")
    p1, p2 = lecar_isyuku()
    trace = []
    total = lecar(p1 + p2, 10, trace=trace)
    print(f"LRU {lru(p1 + p2, 10)}, LFU {lfu(p1 + p2, 10)}, LeCaR {total}")
    print(f"w_lru evre 1 sonunda {trace[len(p1) - 1]:.2f}, evre 2 sonunda {trace[-1]:.2f}")
