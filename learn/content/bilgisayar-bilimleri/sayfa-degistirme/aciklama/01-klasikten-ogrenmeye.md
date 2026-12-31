---
title: Kurban seçimi hangi bilgiye dayanıyor?
summary: Sayfa değiştirme algoritmalarını tek bir soruyla okumak: çıkarılacak sayfayı seçen bilgi nedir ve o bilgiyi kim üretir?
---
Bu eğitimdeki ve devamı olan [Sayfa değiştirmede öğrenme](/bilgisayar-bilimleri/sayfa-degistirmede-ogrenme) eğitimindeki algoritmaları tek bir soruyla sıraya koymak mümkün: **kurban seçimi hangi bilgiye dayanıyor ve bu bilgiyi kim üretiyor?** Her yeni yaklaşım, kararı daha zengin bir bilgiye dayandırır; bunun bedeli de hep bir yerden ödenir.

## Eksen

| Kararın dayandığı bilgi | Bilgiyi kim üretir | Örnek |
|---|---|---|
| Giriş sırası | sabit kural | FIFO |
| Sayfa başına tek bir kullanım biti | sabit kural | Saat (Corbató'nun k = 1'i) |
| Tam yakınlık sırası | sabit kural | LRU |
| Yakınlık ve sıklık, çıkarılanların geçmişi | kendini ayarlayan kural | ARC, Linux'un iki listesi |
| İki kuraldan hangisinin daha iyi olduğu | çevrimiçi öğrenme | LeCaR |
| Geleceğin tahmini | öğrenilmiş model | Hawkeye, LRB, HALP |
| Tahmin ve kötü tahmine karşı garanti | öğrenilmiş model ve kuramsal sınır | Predictive Marker, Guard |
| Geleceğin kendisi | yok; yalnız çevrimdışı | OPT |

Tablo yukarıdan aşağı okunduğunda bir hedef görünür: OPT'nin bildiği geleceğe yaklaşmak. Yapay zekâ destekli yaklaşımlar bu geleceği tahmin ederek LRU ile OPT arasındaki boşluğu kapatmaya çalışır.

## Sabit kurallar: FIFO, Saat, LRU

Bu kurallar hiçbir şey öğrenmez; kararı bir insanın yazdığı kural verir.

- **FIFO** yalnız giriş sırasına bakar. Bedeli, çerçeve eklemenin hatayı artırabildiği Belady anomalisidir.
- **LRU** yakınlığa bakar. Her başvuruda sırayı günceller ve bir kez okunan çok sayıda sayfa, örneğin bir tarama, sık kullanılanları siler.
- **Saat**, Multics'te kullanılan algoritmadır; sayfa başına tek bir bitle LRU'ya ucuza yaklaşır. Corbató aynı ailenin bir ucunun FIFO, öbür ucunun LRU olduğunu gösterir.[1]

## Kendini ayarlayan kurallar: ARC ve Linux

Bu kurallar kendi geçmişlerinden bir parametre ayarlar ama yine bir insanın yazdığı kurala bağlıdır.

- **ARC** sayfaları bir kez ve iki kez görülenler diye ikiye ayırır. Çıkardığı sayfaların adlarını tutar ve bu "hayalet" geçmişe bakarak iki liste arasındaki dengeyi kendisi kurar.[2]
- **Linux** dosya sayfalarını etkin ve etkin olmayan iki listede tutar. Çıkan sayfanın gölge girdisi, geri dönüş mesafesi hesaplanarak sayfanın hemen etkinleştirilip etkinleştirilmeyeceğine karar verdirir.[3]

## Öğrenen kurallar

- **LeCaR** iki sabit kuralı, LRU'yu ve LFU'yu, uzman sayar. Hangisine güveneceğini pişman olduğu çıkarmalardan çevrimiçi öğrenir.[4]
- **Hawkeye** geçmişteki OPT kararlarını yeniden kurar ve sayfayı isteyen komuttan "bu sayfa tutulmaya değer mi" diye öğrenir.[5] LRB ve HALP aynı fikri içerik dağıtım ağlarının (CDN) önbelleklerine taşır; ayrıntısı [Öğrenilmiş politikalar nerede?](/bilgisayar-bilimleri/sayfa-degistirmede-ogrenme/aciklama/ogrenilmis-politikalar) açıklamasında.

## Kuram: tahmin ne kadar güvenilir?

Tahmine dayanan bir kural tahmin kadar iyidir. Lykouris ve Vassilvitskii, tahmine körü körüne uyan kuralın tek bir yanlış tahminde sınırsız kötü olabileceğini gösterir. Önerdikleri Predictive Marker tahmin kusursuzken 2, ne kadar kötü olursa olsun en çok 4H_k oranını garanti eder.[6] Daha yeni çalışmalar, örneğin Guard, bu iki ucu birlikte iyileştirmeye çalışır.[7]

## Bedeller

Eksenin her basamağı bir bedel getirir:

- **Maliyet:** LRU'nun sıra güncellemesi, ARC'ın hayalet listeleri, öğrenilmiş modellerin eğitimi ve tahmini.
- **Gecikme bütçesi:** bir tahmin, bir sayfa hatasını beklemekten daha uzun sürmemelidir. Bu iki eğitimdeki makaleler öğrenilmiş kurban seçimini donanım önbelleklerinde (Hawkeye) ve CDN'lerde (LRB, HALP) gösterir. Linux'un bugünkü sayfa değiştirmesi ise kendini ayarlayan kurallara dayanır.
- **Garanti:** tahmin kötüleşince ne olacağı. Predictive Marker gibi algoritmalar bunu kuramsal bir sınırla bağlar.

## Kaynaklar

- [1] Corbató, F. J., "A Paging Experiment with the Multics System", bölüm 19; [Multicians kopyası](https://multicians.org/paging-experiment.pdf).
- [2] Megiddo, N., Modha, D. S., "ARC: A Self-Tuning, Low Overhead Replacement Cache", USENIX FAST '03 ([PDF](https://www.usenix.org/legacy/events/fast03/tech/full_papers/megiddo/megiddo.pdf)).
- [3] Linux, `mm/workingset.c` başlık yorumu ([kaynak](https://raw.githubusercontent.com/torvalds/linux/master/mm/workingset.c)).
- [4] Vietri, G. vd., "Driving Cache Replacement with ML-based LeCaR", USENIX HotStorage '18 ([PDF](https://files.usenix.org/s3fs-public/cdn/hotstorage18-paper-vietri.pdf)).
- [5] Jain, A., Lin, C., "Back to the Future: Leveraging Belady's Algorithm for Improved Cache Replacement", ISCA 2016.
- [6] Lykouris, T., Vassilvitskii, S., "Competitive Caching with Machine Learned Advice", ICML 2018 ([arXiv 1802.05399](https://arxiv.org/abs/1802.05399)).
- [7] Chen, P. vd., "Robustifying Learning-Augmented Caching Efficiently without Compromising 1-Consistency" (Guard), NeurIPS 2025 ([arXiv 2507.16242](https://arxiv.org/abs/2507.16242)).
