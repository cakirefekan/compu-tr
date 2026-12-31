---
title: Sayfa değiştirme algoritmaları
summary: Bellek dolunca hangi sayfa gitmeli? FIFO'dan LRU'ya, Saat'ten ARC'a ve öğrenen LeCaR'a, her birini çalıştırarak.
level: orta
tools: [terminal]
order: 11
---
Bir programın kullandığı sayfaların hepsi belleğe sığmaz. Bellek doluyken yeni bir sayfa gerekince işletim sistemi birini çıkarmak zorundadır; hangisini çıkardığı, programın ne kadar sık diske gideceğini belirler. Bu eğitimde beş algoritmayı sırayla yazıp aynı başvuru dizileri üzerinde çalıştıracak, her birinin neyi çözdüğünü ve neyi çözemediğini sayılarla göreceksiniz.

Alıştırmalar sayfadaki terminalde Python 3 ile çalışır. Her öğreticide `sayfa.py`'de bir işlevin bir parçası eksiktir; onu tamamlayıp `python3 ornekler.py` çalıştırırsınız, terminal çıktıyı beklenen sonuçla karşılaştırır. Python okuyabildiğinizi varsayar; ileri bir Python bilgisi gerekmez.
