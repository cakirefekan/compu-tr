---
title: Tahmin ve garanti, Predictive Marker
summary: Tahmine körü körüne uyan önbellek tek bir yanlış tahminle çöker; Predictive Marker tahmini kullanır ama en kötü durumu sınırlar.
time: 30 dk
---
## Kör tahmin neden tek hatada çöker?

Hawkeye'da geçmişten bir öngörücü eğitip geleceği tahmin etmeye çalıştık. Bir yapay zekâ modeli size "her sayfa bir sonraki kez ne zaman gelecek?" sorusunun tahminini veriyorsa, OPT gibi en uzak tahmini atmak çok cazip gelir. Peki model **tek bir yerde** fena yanılırsa?

İki çerçeveli bir önbellek düşünün. İçeride `a` ve `b` var; `c` geliyor, ardından program sonsuza kadar `b, c, b, c, b, c...` diye gidip geliyor. Tahminler tek bir hata dışında **kusursuz**: `a` için "hemen geri gelecek" denmiş, oysa `a` bir daha hiç gelmeyecek.

Tahmine körü körüne uyan kural (**Blind Oracle**), `a`'yı sonsuza dek saklar; `b` ile `c` tek boş çerçevede birbirini çıkarıp durur. Örneğin `b, c` ikilisi `200` kez tekrarlandığında Blind Oracle **`403`** hata yapar; oysa OPT `a`'yı atıp yalnız **`3`** hata yapar.

> **Rekabet oranı nedir?** Bir algoritmanın en kötü dizide yaptığı hata sayısının OPT'ye oranıdır. Oran `2` ise algoritma hiçbir dizide OPT'nin `2` katından fazla hata yapmaz. Blind Oracle'da bu oran **sınırsızdır** (`403 / 3` büyüyüp gider).

Lykouris ve Vassilvitskii (2018) şu soruyu çözer: *"Tahmin iyiyken OPT gibi kazanalım, ama tahmin kötüyken de felakete sürüklenmeyelim!"*

## Önce temel oyun: Marker (evre ve etiketler)

Klasik **Marker** belleği **evre** (tur) halinde yönetir:

- Turun başında hiçbir sayfada etiket yoktur (**işaretsiz**).
- Bir sayfa kullanıldıkça ona bir **etiket** yapıştırılır (**işaretli**). O turda bir daha çıkarılamaz!
- Hata olduğunda kurban yalnız **işaretsiz** sayfalardan rastgele seçilir.
- Bütün sayfalar etiketliyken yeni bir hata olursa **yeni tur** başlar: önceki turdaki sayfalar artık **`stale`** (önceki turdan kalanlar) diye not edilir ve bütün etiketler silinir.

```
[0✓, 1✓, 2✓] (hepsi etiketli) → yeni 3 gelir
→ etiketler silinir: [0, 1, 2],  stale = {0, 1, 2}
```

Tek başına bu kural bile az önceki `a, b, c` felaketini önler: `b` ve `c` etiketlenir etiketlenmez tuzak `a` korumasız kalır ve atılır!

## Domino zinciri benzetmesi: Predictive Marker

**Predictive Marker**, işaretsizlerden kurban seçerken rastgele yerine tahmini kullanır — ama bir **domino zinciri** sayacıyla. Gelen yeni istek **`z`** sayfası olsun.

### 1. Temiz ve bayat sayfalar (domino zinciri)

- **Temiz sayfa (`z not in stale`):** Önceki turda hiç olmayan yepyeni bir sayfa geldi. Yeni bir domino zinciri başlar (boy = **`1`**).
- **Bayat sayfa (`z in stale`):** Bu turda çıkarıldığı için geri dönen bir sayfa geldi! Demek ki önceki çıkarma zinciri bir adım daha uzattı (boy **`+1`**).

Neden "domino zinciri"? Bir taşın düşmesi diğerini devirir:

```
3 (temiz) gelir, 1'i çıkarır  →  zincir "3" başlar (boy = 1)
1 (bayat) döner, 2'yi çıkarır →  aynı zincir "3" uzar (boy = 2)
```

### 2. Güvenlik sibobu: `H_k` eşiği

- **Neden `H_k = 1 + 1/2 + … + 1/k`?** `k` çerçeveli önbellekte bir zincir en fazla `H_k` adım boyunca tahmine güvenir (`k = 3` için `1,83`, `k = 5` için `2,28`). Zincir bu sınırı aşarsa: *"Bu zincirde tahminler art arda yanılıyor, artık şansa dön!"* diyerek **rastgele** bir işaretsiz sayfa seçer.

> Matematikte `H_k` harmonik sayısı, klasik rastgele Marker'ın beklenen hata sınırının tam karşılığıdır. Bu eşikte rastgeleliğe geçmek, kötü tahminin verdiği zararı her zaman en kötü `4H_k` oranında kilitler.

:::check Hızlı kontrol
q: `k = 3` (`H_3 ≈ 1,83`) iken bir domino zincirinin boyu **`2`** olursa kurban nasıl seçilir?
- Tahmine göre en uzak sayfa çıkarılır
* İşaretsizlerden rastgele bir sayfa seçilir
- İşaretli sayfalardan en eskisi çıkarılır
why: `2 > 1,83` (`chain_len[c_id] > H_k`) olduğu için tahmin güveni kesilir ve güvenli rastgele seçime geçilir.
:::

### Semboller ve değişkenler

- **`k`:** Önbellekteki çerçeve sayısı; her evre en fazla `k` farklı sayfa işaretlenene kadar sürer.
- **`H_k` (`Hk`):** `k`'ıncı harmonik sayı (`1 + 1/2 + … + 1/k`; ör. `k = 3` için `1 + 0.5 + 0.33 ≈ 1.83`). Bir domino zinciri bu eşiği aşınca tahmine güven kesilir ve güvenli rastgele seçime dönülür.
- **`z`:** O adımda programın istediği sayfa numarası.
- **`e`:** Bellek doluyken çıkarılmak üzere seçilen kurban sayfa (`unmarked` içinden ya tahminle en uzak olan ya da rastgele seçilir).
- **`marked`:** İçinde bulunduğumuz evrede en az bir kez istenmiş ve bu evre boyunca dokunulmaz (korunan) sayfaların kümesi.
- **`unmarked`:** Bellekte duran ama bu evrede henüz hiç istenmemiş sayfaların listesi; kurban `e` her zaman bunların arasından seçilir.
- **`stale`:** Bir önceki evreden miras kalan sayfaların kümesi. `z not in stale` ise `z` **temiz** (yeni) sayfadır ve yeni bir zincir başlatır; `z in stale` ise **bayat** sayfadır.
- **`pred[q]`:** Öngörücünün `q` sayfası için ürettiği "bir sonraki geliş zamanı" tahmini — değer ne kadar büyükse sayfa o kadar uzak (çıkarılmaya o kadar aday) sayılır.
- **`c_id`:** Şu an takip edilen aktif domino zincirinin kimliği (zinciri ilk başlatan temiz sayfanın adı).
- **`chain_len`:** Her zincir kimliğinin (`c_id`) şu ana dek kaç adım uzadığını tutan sözlük; `≤ Hk` iken tahmine uyulur, aşınca rastgele seçime geçilir.
- **`chain_of`:** Çıkarılan her kurban sayfanın (`e`) hangi domino zincirinin halkası olduğunu kaydeden sözlük (`chain_of[e] = c_id`); o sayfa geri dönerse zincir buradan sürer.
- **`σ`:** Tahminlere eklenen rastgele hata (gürültü) şiddeti. `σ = 0` hiç şaşmayan kâhin demektir; `σ` büyüdükçe tahminler gerçek geliş zamanından daha çok sapar.
- **`cache`:** Şu an RAM'de tutulan en fazla `k` sayfanın kümesi; yeni bir sayfa gelip bellek dolduğunda buradan bir `unmarked` kurban çıkarılır.
- **`η`:** Öngörücünün başvuru dizisi boyunca yaptığı toplam tahmin hatası; `η = 0` kusursuz kâhin demektir, büyüdükçe garanti sınırı `4H_k` tavanına yaklaşır.

## Evre ve zinciri elle takip

`k = 3` çerçevede `H_3 = 1 + 1/2 + 1/3 ≈ 1,83`. Önce `0, 1, 2` yüklenir; tahminler `0 → 0` (tuzak: bir daha gelmeyecek ama hemen gelecek deniyor), `1 → 500`, `2 → 400`. Ardından `3, 1, 2` gelir. Adım 4 ve 5'te zincirin boyunun nasıl `1 → 2` olup `H_3 = 1,83`'ü aştığına dikkat edin:

:::stepper marker
refs: 0, 1, 2, 3, 1, 2
preds: 0, 500, 400, 0, 500, 400
frames: 3
:::

| Adım | Sayfa | Tür | İşaretsizler (`unmarked`) | Zincir ve seçim | Önbellek (sonrası) |
|---|---|---|---|---|---|
| 1–3 | 0, 1, 2 | soğuk | – | hepsi işaretlenir | `0, 1, 2` |
| 4 | 3 | temiz (yeni evre) | `0, 1, 2` | boy `1 ≤ 1,83` → tahmin en uzak `1`'i çıkarır | `0, 2, 3` |
| 5 | 1 | bayat (`3` zinciri) | `0, 2` | boy `2 > 1,83` → rastgele seçim `0`'ı çıkarır | `1, 2, 3` |
| 6 | 2 | isabet | – | `2` önbellekte kaldı; işaretlenir | `1, 2, 3` |

`H_3` sınırı olmasaydı 5. adımda yine kötü tahmine uyulacak, tuzak `0` tutulup `2` çıkarılacak ve 6. adımda bir hata daha çıkacaktı.

## Zincir takibini ve seçimi yazın

> **Not:** Kullanacağınız iki kısa Python ifadesi:
> - **`max(unmarked, key=lambda q: pred[q])`** → `unmarked` listesindeki her sayfa `q` için `pred[q]` değerine bakar ve tahmini **en büyük** (en uzak) olan sayfayı döndürür.
> - **`chain_of.get(z, z)`** → `z` sayfası bir zincirin temsilcisiyse o zincirin kimliğini (`c_id`), değilse kendi adını döndürür.

`marker()` içinde evre sıfırlama ve işaretleme hazır; karşılaştırma yardımcıları (`opt()` ve `next_arrivals()`) gizli `yardimcilar.py` dosyasındadır. Predictive `else:` bloğunda şu an Blind Oracle gibi davranan tek satırı silip şu dört davranışı yazın:

1. **Temiz sayfa (`z not in stale`):** Sayfa kendi adıyla yeni bir domino zinciri başlatır (uzunluğu `1`).
2. **Bayat sayfa (`z in stale`):** Sayfanın daha önce çıkarıldığı zinciri bulup uzunluğunu `1` artırın.
3. **Kurban seçimi (yalnız `unmarked` içinden!):** Zincir boyu harmonik eşiği (`Hk`) aşmıyorsa tahmini en uzak sayfayı; aşıyorsa rastgele bir `unmarked` sayfayı seçin.
4. **Zincir kaydı:** Çıkarılan kurbanı (`e`) bu aktif zincire bağlayın ki geri dönerse zincir kaldığı yerden sürsün.

`ornekler.py` üç durumu birden sınar: tek yanlış tahmin (`k = 2`), kusursuz tahmin (`k = 5`, tutarlılık) ve düşmanca kötü tahmin (`k = 5`, `H_k` ile rastgeleliğe dönüş).

:::terminal data-title="Predictive Marker" data-height="640" data-cmd="python3 ornekler.py" data-run="python3 ornekler.py"
marker() işlevinde Predictive Marker'ın zincir takibini ve kurban seçimini yazın: temiz sayfada yeni zincir başlatın, bayat sayfada zinciri uzatın; boy H_k'yi geçmediyse tahmine göre, geçtiyse rastgele işaretsiz bir sayfa çıkarın.
```python sayfa.py
import random


def marker(refs, k, predictions=None, mode='random', seed=1):
    rng = random.Random(seed)
    Hk = sum(1 / j for j in range(1, k + 1))   # rastgeleliğe dönüş eşiği (1 + 1/2 + ... + 1/k)
    cache = set()        # önbellekteki sayfalar
    marked = set()       # bu evrede kullanılan (korunan) sayfalar
    stale = set()        # önceki evrede önbellekte olan sayfalar
    pred = {}            # sayfa -> tahmin edilen sonraki geliş zamanı
    chain_len = {}       # zincir kimliği -> o zincirin uzunluğu
    chain_of = {}        # çıkarılan sayfa -> ait olduğu zincir kimliği
    faults = 0           # toplam sayfa hatası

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
        if mode == 'blind':
            e = max(sorted(cache), key=lambda q: pred[q])
        else:
            # Hazır: bütün sayfalar işaretliyse yeni evre başlat
            if len(marked) == k:
                marked, stale, chain_len, chain_of = (set(), set(cache), {}, {})
            unmarked = sorted(cache - marked)
            if mode == 'random':
                e = rng.choice(unmarked)
            else:
                # TODO: temiz sayfada yeni zincir başlat, bayat sayfada zinciri uzat;
                # zincir boyu <= Hk ise unmarked'dan tahmini en uzak olanı, değilse rastgele birini çıkar;
                # chain_of[e] = c_id ile zincirin temsilcisini güncelle. Şimdilik Blind Oracle gibi davranıyor:
                e = max(sorted(cache), key=lambda q: pred[q])
        cache.discard(e)
        cache.add(z)
        marked.add(z)
    return faults
```
```python yardimcilar.py hidden
import math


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


def next_arrivals(refs):
    n, nxt, out = (len(refs), {}, [0] * len(refs))
    for i in range(n - 1, -1, -1):
        out[i] = nxt.get(refs[i], n)
        nxt[refs[i]] = i
    return out
```
```python kontrol.py hidden
from sayfa import marker
from yardimcilar import next_arrivals

ok = True
# 1. Tek yanlış tahmin (k = 2)
r1 = ["a", "b", "c"] + ["b", "c"] * 20
p1 = next_arrivals(r1); p1[0] = 1
g1 = marker(r1, 2, p1, "predictive")
if g1 == 4:
    print(f"✓ Tek yanlış tahmin (k=2): {g1}")
else:
    print(f"✗ Tek yanlış tahmin (k=2): beklenen 4, gelen {g1} — seçim yalnız unmarked içinden yapılmalı (43 ise hala Blind Oracle gibi çalışıyor).")
    ok = False

# 2. Kusursuz tahmin (k = 3)
rp = [1, 2, 3, 4] * 4
pp = next_arrivals(rp)
gp = marker(rp, 3, pp, "predictive")
if gp == 8:
    print(f"✓ Kusursuz tahmin (k=3): {gp}")
else:
    print(f"✗ Kusursuz tahmin (k=3): beklenen 8, gelen {gp} — tahmin kullanırken pred[q] en büyük olanı seçin.")
    ok = False

# 3. Düşmanca tahmin (k = 5, 10 evre)
r2, bad = [100, 1, 2, 3, 4], [0, 5000, 4000, 3000, 2000]
for rnd in range(1, 11):
    r2.append(100 + rnd); bad.append(0)
    for pg, pr in [(1, 5000), (2, 4000), (3, 3000), (4, 2000)]:
        r2.append(pg); bad.append(pr)
g2 = marker(r2, 5, bad, "predictive", seed=1)
if g2 == 44:
    print(f"✓ Kötü tahmin / H_k dönüşü (k=5): {g2}")
else:
    print(f"✗ Kötü tahmin (k=5): beklenen 44, gelen {g2} — chain_len[c_id] <= Hk eşiği ve chain_of[e] = c_id kaydını kontrol edin.")
    ok = False
if ok:
    print("\nTüm küçük iz testleri geçti! Şimdi 'Çalıştır' ile tam deneyi sınayın.")
```
```step Küçük izi sına
python3 kontrol.py
```
```python ornekler.py
from sayfa import marker
from yardimcilar import opt, next_arrivals

# 1. k = 2; tek bir yanlış tahmin: "a hemen geri gelecek"
refs1 = ["a", "b", "c"] + ["b", "c"] * 200
pred1 = next_arrivals(refs1)
pred1[0] = 1
print(f"Tek yanlış (k=2): OPT {opt(refs1, 2)}, Blind Oracle {marker(refs1, 2, pred1, 'blind')}, Predictive Marker {marker(refs1, 2, pred1, 'predictive')}")

# 2-3. k = 5; 40 evre: her evrede bir temiz sayfa ve 1..4
refs2, bad = [100, 1, 2, 3, 4], [0, 5000, 4000, 3000, 2000]
for r in range(1, 41):
    refs2.append(100 + r); bad.append(0)
    for p, pr in [(1, 5000), (2, 4000), (3, 3000), (4, 2000)]:
        refs2.append(p); bad.append(pr)
good = next_arrivals(refs2)
print(f"Doğru tahmin (k=5): OPT {opt(refs2, 5)}, Marker {marker(refs2, 5, mode='random')}, Predictive Marker {marker(refs2, 5, good, 'predictive')}")
print(f"Kötü tahmin (k=5): OPT {opt(refs2, 5)}, Blind Oracle {marker(refs2, 5, bad, 'blind')}, Predictive Marker {marker(refs2, 5, bad, 'predictive')}")
```
```expect
Tek yanlış (k=2): OPT 3, Blind Oracle 403, Predictive Marker 4
Doğru tahmin (k=5): OPT 45, Marker 93, Predictive Marker 45
Kötü tahmin (k=5): OPT 45, Blind Oracle 202, Predictive Marker 156
```
:::
:::hint İpucu 1
Temiz sayfada (`z not in stale`) yeni bir zincir başlar; bayat sayfada mevcut zincir `chain_of.get(z, z)` ile bulunup `chain_len` içinde `1` uzatılır.
:::

:::hint İpucu 2
Seçim **yalnız `unmarked`** listesinden yapılır (bütün `cache`'ten değil!): `chain_len[c_id] <= Hk` ise `max(unmarked, key=lambda q: pred[q])`, değilse `rng.choice(unmarked)`. En sonda çıkarılan `e` için `chain_of[e] = c_id`.
:::

:::hint Çözüm
```python
if z not in stale:
    c_id = z
    chain_len[c_id] = 1
else:
    c_id = chain_of.get(z, z)
    chain_len[c_id] = chain_len.get(c_id, 0) + 1
if chain_len[c_id] <= Hk:
    e = max(unmarked, key=lambda q: pred[q])
else:
    e = rng.choice(unmarked)
chain_of[e] = c_id
```
:::

## Ne gördünüz

- **Tek yanlış tahmin (`k = 2`):** Blind Oracle `403` hata yaparken OPT `3`, Predictive Marker `4` hata yapar. İşaretli sayfanın o evrede çıkarılmaması `a`'nın sonsuza kadar kalmasını önler.
- **Doğru tahmin (`k = 5`):** Tahminler kusursuzken Predictive Marker OPT'yi yakalar (`45` hata); rastgele seçen klasik Marker `93` hata yapar.
- **Kötü tahmin (`k = 5`):** `H_5 ≈ 2,28` sınırı konmadan hep işaretsizlerden tahmine göre seçilirse `205` hata çıkar. Zincir uzayınca rastgeleliğe geçmek hatayı `156`'ya çeker.

## Kanıtlanan sınırlar

Makaleden (η tahminlerin toplam mutlak hatası, OPT en iyi hata sayısı, k çerçeve):

- Tahminler kusursuzsa Predictive Marker'ın oranı `2`'dir.
- ℓ1 hatası için oran en çok `min(2 + 2√(4·η/OPT + 1), 4H_k)`'dir.
- Yani tahmin kötüleştikçe oran yavaşça artar ama hiçbir zaman `4H_k`'yi geçmez. Klasik Marker'ın oranı `2H_k − 1`'dir.

Yeni çalışmalar bu dengeyi iyileştirir. Örneğin Guard, kusursuz tahminde `1` oranını koruyup en kötü durumu `2H_(k−1) + 2`'ye bağlayan bir çerçeve önerir.[2]

## Gerçek verilerle deneyler

Makalenin deneyleri BrightKite ve CitiBike verileri üzerinde yapılır ve tahmin için yayımlanmış bir tekrar tüketim modeli (PLECO) kullanılır. BrightKite'ta oranlar şöyledir: Blind Oracle `2,049`; LRU `1,280`; Marker `1,310`; Predictive Marker `1,266`. Makale bu deneylerde rastgeleliğe geçişin kapalı tutulduğunu ayrıca not eder.

Zipf'e benzer bir iş yükünde tahminlere bağımsız rastgele gürültü eklediğimizde ise ortalamada Blind Oracle, Predictive Marker'ın önünde kaldı: `σ = 0`'da `1,00`'e karşı `1,44`, `σ = 10`'da `1,34`'e karşı `1,60`. Yani Predictive Marker'ın asıl gücü ortalamada değil garantide yatar: yukarıdaki gibi tuzak bir dizide asla çökmez.

## Deneyin

`marker()` içindeki `Hk` eşiğini geçici olarak **`0`** (hep rastgele Marker) ve **`100`** (asla vazgeçmeyen Blind Oracle) yapıp `ornekler.py`'yi çalıştırın: **doğru tahmin** (*tutarlılık*) ile **kötü tahmin** (*sağlamlık*) arasındaki takası sayılarda doğrudan görün (sonra eski hâline getirin!).

## Ne öğrendiniz

- Tahmine körü körüne uymak, tek bir yanlış tahminde sınırsız kötü olabilir.
- Predictive Marker tahmini yalnız işaretsiz sayfalar arasında ve domino zinciri `H_k`'yi geçmediği sürece kullanır; geçince rastgeleliğe döner.
- Öğrenme destekli algoritmalar iki ölçüyle değerlendirilir: tahmin kusursuzken oran (**tutarlılık**) ve tahmin ne kadar kötü olursa olsun oran (**sağlamlık**).

## Kaynaklar

- [1] Lykouris, T., Vassilvitskii, S., "Competitive Caching with Machine Learned Advice", ICML 2018 ([arXiv 1802.05399](https://arxiv.org/abs/1802.05399)), §3.1–3.3, Algoritma 1, Sonuç 1, §4 Tablo 2.
- [2] Chen, P. vd., "Robustifying Learning-Augmented Caching Efficiently without Compromising 1-Consistency" (Guard), NeurIPS 2025 ([arXiv 2507.16242](https://arxiv.org/abs/2507.16242)), özet.
