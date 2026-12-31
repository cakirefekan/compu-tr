---
title: Sayfa değiştirme algoritmaları
summary: Bellek dolunca hangi sayfa gitmeli? FIFO'dan LRU'ya, ARC'tan öğrenen önbelleklere, öğrenme destekli kurama ve Linux'a, her birini çalıştırarak.
level: orta
tools: [terminal]
order: 11
---
Bir programın kullandığı sayfaların hepsi belleğe sığmaz. Bellek doluyken yeni bir sayfa gerekince işletim sistemi birini çıkarmak zorundadır; hangisini çıkardığı, programın ne kadar sık diske gideceğini belirler. Bu eğitimde sekiz algoritmayı sırayla yazıp çalıştıracak, her birinin neyi çözdüğünü ve neyi çözemediğini sayılarla göreceksiniz: klasik kurallar (FIFO, OPT, LRU, Saat), kendini ayarlayan ARC, öğrenen LeCaR ve Hawkeye, tahmine dayanıp garanti veren Predictive Marker ve Linux'un iki listesi. Son öğreticide aynı algoritmaları farklı bellek boyutlarında ve güçlü bir öğrenmesiz rakibe, SIEVE'e karşı çalıştırıp kazancın neye bağlı olduğunu göreceksiniz. Açıklamalar hepsini tek bir soruyla bağlar: kurban seçimi hangi bilgiye dayanıyor ve o bilgiyi kim üretiyor?

Alıştırmalar sayfadaki terminalde Python 3 ile çalışır. Her öğreticide `sayfa.py`'de bir işlevin bir parçası eksiktir; onu tamamlayıp `python3 ornekler.py` çalıştırırsınız, terminal çıktıyı beklenen sonuçla karşılaştırır. Python okuyabildiğinizi varsayar; ileri bir Python bilgisi gerekmez.
