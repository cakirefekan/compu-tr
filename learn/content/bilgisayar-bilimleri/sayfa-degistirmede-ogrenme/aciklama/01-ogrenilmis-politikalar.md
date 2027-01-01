---
title: Öğrenilmiş politikalar nerede?
summary: Donanım önbellekleri, içerik dağıtım ağları ve büyük dil modellerinin KV önbelleğinde öğrenilmiş ve sezgisel çıkarma politikaları nasıl kullanılıyor?
---
> **Not:** Bu sayfa bir **ileri okuma haritasıdır**; derslerdeki algoritmaların gerçek dünyada (donanım, CDN, yapay zekâ ve Linux çekirdeği) nerede karşımıza çıktığını özetler. Sayılar makalelerin kendi ölçümleridir ve her biri farklı bir düzenekte alınmıştır; birbiriyle doğrudan karşılaştırılamaz.

Öğrenilmiş bir model kurban seçiminde ancak tahmini yeterince hızlı ve yeterince doğruysa işe yarar.

## Donanım önbellekleri: Hawkeye ve Mockingjay

- **Hawkeye** son düzey önbellekte geçmiş OPT kararlarını yeniden kurar ve komut başına bir sayaçla "dost/düşman" öğrenir.[1] SPEC2006'da LRU'ya göre ıskayı %17,0 azaltır. Bütçesi 16 yollu 2 MB'lık bir önbellek için yaklaşık 28 KB'tır. Ayrıntı: [Belady'yi taklit etmek, Hawkeye](~/ogretici/hawkeye).
- **Mockingjay** "dost/düşman" gibi ikili bir karar yerine yeniden kullanım mesafesini öğrenir ve tahmini en uzak olanı çıkarır. Tek çekirdekte LRU'ya göre IPC (saat döngüsü başına komut sayısı) kazancı %5,7'dir; Belady'nin MIN'i %6,0'dır.[2]

## İçerik dağıtım ağları: LRB ve HALP

- **LRB** (Learning Relaxed Belady), OPT'yi birebir değil gevşetilmiş biçimde taklit eder. Bir sonraki isteği belli bir eşiğin, "Belady sınırı"nın ötesinde olan herhangi bir nesneyi çıkarmak yeterlidir.[3]
  - Model, bir sonraki isteğe kalan sürenin logaritmasını tahmin eden bir gradyan artırma (GBM — çok sayıda küçük karar ağacını birleştiren model) regresyonudur.
  - Özellikler: son 32 istek arası süre, 10 üstel sönümlü sayaç, boyut ve tür.
  - Çıkarmada 64 rastgele aday tahmin edilir, en uzak olanı çıkar.
  - Altı üretim izinde, tipik bir CDN önbelleğine (Bloom süzgeçli LRU — "bu nesne daha önce görüldü mü?" diye az bellekle bakan hızlı süzgeç) göre geniş alan ağı (WAN) trafiğini ortalama %4–25 azaltır.
- **HALP** YouTube'un CDN'inde DRAM katmanında çalışır.[4]
  - Sezgisel bir kural (pratikte LRU) kuyruğunun sonundan dört aday seçer.
  - Tek gizli katmanlı bir sinir ağı, adayları ikili karşılaştırmalarla sıralar: "ikisinden hangisi önce yeniden istenecek?"
  - Makaleye göre 2022 başından beri üretimde. Yoğun saatlerde bayt ıskasını ortalama %9,1 azaltırken %1,8 işlemci ek yükü getirir.
  - Makale Predictive Marker'ın bu tasarıma ilham verdiğini yazar.

## Büyük dil modellerinin KV önbelleği

Bir dil modeli yanıt üretirken önceki her token için bir anahtar-değer (KV) çifti saklar. Bellek dolunca hangisinin atılacağı yeni bir sayfa değiştirme problemidir. Burada da OPT'den ilham alınır, ama makaleler farklı yollar seçer:

- **H2O** biriken dikkat puanı yüksek **baskın** (*heavy hitter*) tokenları ve en yeni tokenları tutar, bütçeyi ikisine eşit böler.[5] Makale Belady'nin kuralının KV önbelleğine doğrudan uygulanamadığını yazar: üretim sıralıdır ve önemli bir KV'yi atmak sonraki her adımı bozabilir. Bellek kullanımını benzer doğrulukla 5–10 kat azalttığını bildirir.
- **StreamingLLM** ilk birkaç tokenın, anlamca önemsiz olsalar bile, dikkat "havuzu" (*attention sink* — modelin boşta kalan dikkat ağırlığını park ettiği sabit çıpa) işlevi gördüğünü gösterir.[6] İlk dört tokenı ve kayan bir pencereyi tutarak modellerin 4 milyon token ve ötesini ince ayarsız işleyebildiğini bildirir.
- **vLLM**'in otomatik önek önbelleği, aynı öneki paylaşan isteklerin KV bloklarını yeniden kullanır. Kullanılmayan bloklar arasında LRU ile çıkarır.[7]
- **Marconi** hibrit (dikkat ve durum uzayı katmanlı) modeller için çıkarma puanını yakınlık ile "kazandırılan hesap / kapladığı bellek" toplamı olarak tanımlar. α = 0'da LRU'ya döner.[8]

## İşletim sistemi sayfalaması

Linux çekirdeği bugün kendi kendini ayarlayan kurallara dayanır: iki liste, gölge girdiler ve çok kuşaklı LRU. Öğrenilmiş kurban seçimi ise çekirdeğe yeni yeni giriyor:

- **cache_ext** (SOSP 2025), uygulamaların çekirdeği değiştirmeden Linux sayfa önbelleğine kendi çıkarma politikalarını eBPF ile (çekirdekte denetlenerek çalıştırılan küçük programlar) kurmasını sağlar.[9]
- **LearnedCache**, bunun üzerinde iş yüküne göre eğitilen küçük bir algılayıcıyla (*perceptron* — en basit tek katmanlı doğrusal sınıflandırıcı) adayların yakında yeniden kullanılıp kullanılmayacağını tahmin eden, tek yazarlı bir ön baskıdır (2026).[10]

Buradaki en büyük engel **gecikme bütçesidir**. Yukarıdaki sistemlerde tek bir tahmin mikrosaniyeler sürer: LRB'de 64 aday için 30 µs, HALP'te bir karşılaştırma 720 ns. Her sayfa erişiminde ya da sayfa hatasında çalışacak bir çekirdek kuralı için bu ciddi bir ek yüktür.

## Kaynaklar

- [1] Jain, A., Lin, C., "Back to the Future: Leveraging Belady's Algorithm for Improved Cache Replacement", ISCA 2016, §4.2, Tablo 3–4.
- [2] Shah, I., Jain, A., Lin, C., "Effective Mimicry of Belady's MIN Policy", IEEE HPCA 2022, Tablo I.
- [3] Song, Z., Berger, D. S., Li, K., Lloyd, W., "Learning Relaxed Belady for Content Distribution Network Caching", USENIX NSDI '20, §3.1–3.2, §4.3–4.4, §6.4.
- [4] Song, Z. vd., "HALP: Heuristic Aided Learned Preference Eviction Policy for YouTube Content Delivery Network", USENIX NSDI '23, özet, §3.1–3.2, §5.3–5.4, §6.
- [5] Zhang, Z. vd., "H2O: Heavy-Hitter Oracle for Efficient Generative Inference of Large Language Models", NeurIPS 2023, §3.2, Tanım 4.3, §5.1.
- [6] Xiao, G. vd., "Efficient Streaming Language Models with Attention Sinks" (StreamingLLM), ICLR 2024, §1, §3.2, §4.
- [7] vLLM, "Automatic Prefix Caching" tasarım belgesi, "Eviction (LRU)".
- [8] Pan, R. vd., "Marconi: Prefix Caching for the Era of Hybrid LLMs", MLSys 2025, §4.2.
- [9] Zussman, T. vd., "cache_ext: Customizing the Page Cache with eBPF", ACM SOSP 2025 ([arXiv 2502.02750](https://arxiv.org/abs/2502.02750)), özet.
- [10] Qi, Z., "LearnedCache: eBPF-Integrated Perceptron-Based Eviction Policies for the Linux Page Cache", ön baskı ([arXiv 2605.26168](https://arxiv.org/abs/2605.26168)), özet.
