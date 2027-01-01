---
title: Sayfa değiştirme algoritmaları
summary: Bellek dolunca hangi sayfa çıkarılmalı? FIFO'dan LRU'ya, ARC'tan öğrenen LeCaR'a kadar her algoritmayı yazıp çalıştırarak öğrenin.
level: orta
tools: [terminal]
order: 11
---
Bir programın kullandığı sayfaların hepsi belleğe sığmaz. Bellek doluyken yeni bir sayfa gerekince işletim sistemi birini çıkarmak zorundadır; hangisini çıkardığı, programın ne kadar sık diske gideceğini belirler. Bu eğitimde beş öğreticide algoritmaları sırayla yazıp çalıştıracak, her birinin neyi çözdüğünü ve neyi çözemediğini sayılarla göreceksiniz: klasik kurallar (FIFO, OPT, LRU, Saat), kendini ayarlayan ARC ve iki kural arasında seçmeyi öğrenen LeCaR. Açıklama hepsini tek bir soruyla bağlar: kurban seçimi hangi bilgiye dayanıyor ve o bilgiyi kim üretiyor?

Alıştırmalar sayfadaki terminalde Python 3 ile çalışır. Her öğreticide `sayfa.py`'de bir işlevin bir parçası eksiktir; onu tamamlayıp `python3 ornekler.py` çalıştırırsınız, terminal çıktıyı beklenen sonuçla karşılaştırır. Python okuyabildiğinizi varsayar; ileri bir Python bilgisi gerekmez.

Bir sonraki adım ileri düzeydeki [Sayfa değiştirmede öğrenme](/bilgisayar-bilimleri/sayfa-degistirmede-ogrenme) eğitimidir: Hawkeye, Predictive Marker, Linux'un iki listesi ve kazancı belirleyen koşullar.
