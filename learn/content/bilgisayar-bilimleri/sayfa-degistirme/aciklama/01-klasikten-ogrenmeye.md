---
title: Klasikten öğrenmeye
summary: Her yeni sayfa değiştirme algoritması, bir öncekinin hangi sorusuna yanıt olarak doğdu.
---
Sayfa değiştirme algoritmalarının tarihi, bir sorular zinciri gibi okunabilir. Her algoritma bir öncekinin çözemediği bir duruma yanıttır; ama yanıt hep bir bedelle gelir.

## Ölçü: OPT

Gelecekte en geç kullanılacak sayfayı çıkaran kural, bir başvuru dizisinde en az hatayı verir. Gerçek bir sistem geleceği bilmediği için bu kural uygulanamaz. Değeri başka yerdedir: bir algoritmanın ne kadar iyi olduğunu "OPT'ye ne kadar yakın" diye ölçmeyi sağlar. Bu eğitimdeki her öğretici sonuçları OPT'nin yanında verir.

## FIFO: en basit kural, ama kör

İlk gireni ilk çıkarmak için hiçbir kullanım bilgisi gerekmez. Bedeli, kullanılan sayfayla kullanılmayanı ayıramamaktır. Çerçeve eklemenin hatayı artırabildiği Belady anomalisi bunun en çarpıcı sonucudur.

## LRU: geçmiş, geleceğin tahmini

Yakın zamanda kullanılan sayfanın yine kullanılacağını varsaymak çoğu programda iyi çalışır. Bedeli iki türlüdür. Her başvuruda sıranın güncellenmesi gerekir. Bir kez okunan çok sayıda sayfa, örneğin bir tarama, sık kullanılan sayfaları siler.

## Saat: aynı fikir, daha ucuza

Multics'te kullanılan algoritma, her sayfaya bir kullanım biti ve dairesel listede dönen bir ibreyle LRU'ya yaklaşır. İsabette yalnız bir bit değişir. Corbató aynı ailenin bir ucunun FIFO, öbür ucunun LRU olduğunu gösterir. Saat, LRU'nun maliyet sorununu çözer; tarama sorununu çözmez.

## ARC: yakınlık mı, sıklık mı?

Yalnız yakınlığa bakmak taramaya, yalnız sıklığa bakmak değişen bir çalışma kümesine yenik düşer. ARC sayfaları bir kez ve iki kez görülenler diye iki listeye ayırır. Çıkardığı sayfaların adlarını da tutar ve bu "hayalet" geçmişe bakarak iki liste arasındaki dengeyi kendisi ayarlar. Ayarlanacak bir parametre bırakmaz.

## LeCaR: hangi kurala güvenmeli?

ARC dengeyi kendi kuralıyla kurar. LeCaR ise LRU'yu ve LFU'yu iki uzman sayar ve hangisine güveneceğini, pişman olduğu çıkarmalardan öğrenir. Bunu bir makine öğrenmesi tekniği olan pişmanlığı en aza indirmeyle yapar. Bedeli rastgeleliktir: aynı iş yükünde sonuç çalıştırmadan çalıştırmaya değişir.

## Gerçek sistemlerde

Bu algoritmaların sadeleştirilmiş biçimleri gerçek çekirdeklerde de görülür:

- Linux'un `mm/workingset.c` dosyasının başındaki yorum, dosya sayfaları için iki saat listesi tuttuğunu yazar: etkin olmayan ve etkin liste. Etkin olmayan listedeyken birden çok erişilen sayfa etkin listeye geçer.
- Linux'un çok kuşaklı LRU'su (Multi-Gen LRU) belgesinde, bellek sıkışıkken sayfa geri kazanımını iyileştiren başka bir LRU uygulaması olarak anlatılır.

Bunlar bu eğitimdeki algoritmaların birebir aynısı değildir; ama aynı soruya, "hangi sayfa gitmeli?" sorusuna verilmiş yanıtlardır.

## Kaynaklar

- F. J. Corbató, "A Paging Experiment with the Multics System", "The Multics Paging Algorithm"; [Multicians kopyası](https://multicians.org/paging-experiment.pdf).
- N. Megiddo, D. S. Modha, "ARC: A Self-Tuning, Low Overhead Replacement Cache", USENIX FAST '03; [USENIX PDF](https://www.usenix.org/legacy/events/fast03/tech/full_papers/megiddo/megiddo.pdf).
- G. Vietri vd., "Driving Cache Replacement with ML-based LeCaR", USENIX HotStorage '18; [USENIX PDF](https://files.usenix.org/s3fs-public/cdn/hotstorage18-paper-vietri.pdf).
