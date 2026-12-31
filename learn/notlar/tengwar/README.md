# Türkçe (yazımsal) Tengwar kipi, taslak v0.2

Kararlar ve kaynakları: [../tengwar-turkce-kip.md](../tengwar-turkce-kip.md). Bu klasör yayımlanmaz.

- `turkish.jsonc`: Tecendil kip dosyası biçiminde Türkçe kip (arnog/tecendil-js'teki modes/README.md'ye göre).
- `sinama.tsv`: 200 sözcük. Her satırda sözcük, neyi sınadığı ve beklenen çıktı var:
  - ğ'nin üç yeri, şapkalı ünlüler, ikiz ünsüzler, genizsiller, yan yana ünlüler;
  - ünlüyle başlayan ve biten sözcükler, büyük İ/I, kesme işareti, yabancı harfler.

  Sözcükler hermitdave/FrequencyWords Türkçe 50k listesinden seçildi (CC BY-SA 4.0); birkaçı elle eklendi.
- `kip.py`: kipin kurallarını uygulayan başvuru dönüştürücüsü; beklenen sütunu o yazar
  (`python3 kip.py --tablo sinama.tsv`). Tecendil'in kendi motoru değildir.

## Tecendil'de denemek

1. tecendil.com'u masaüstü tarayıcıda açın.
2. `turkish.jsonc` dosyasını pencereye sürükleyin.
3. Mode menüsünde **Türkçe (yazımsal)** belirir. Tecendil kipte bir yanlış görürse uyarı gösterir.
4. Sözcükleri yazıp çıktıyı `sinama.tsv`'nin üçüncü sütunuyla karşılaştırın.

2026-12-31'de kullanıcı v0.1'i Tecendil'e yükledi:
- Tecendil yalnız "gerekmeyebilir" uyarıları verdi: a, e, i, o, u ve aa, öö, üü. Bunlar v0.2'de çıkarıldı;
  `kip.py` onları Tecendil'in kendi kuralı olarak ekler.
- kâğıt, saat, İstanbul, Iğdır, anne, öğretmen ve değil, Telcontar ile beklenen çıktıyla örtüştü
  (ekran görüntüsünden okundu).
- Listenin geri kalanı Tecendil'de denenmedi.

Beklenen farklar:
- Tecendil, üstüne ünlü gelen silme ve esse'yi kendiliğinden ters biçimde (nuquerna) çizer; `kip.py` çizmez.
- Taşıyıcının nereye konacağı Tecendil'in kendi kuralıdır; farklı çıkarsa Tecendil'inki geçerlidir ve
  kip ona göre düzeltilir.

Kipi Tecendil'e (tecendil-js'e PR ya da e-posta) göndermek kullanıcının kararıdır.
