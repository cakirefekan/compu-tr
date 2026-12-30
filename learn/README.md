# learn.compu.tr

compu.tr'nin araçlarıyla (Java/C editörü ve terminal: ide.compu.tr; 3B modelleme: 3d.compu.tr)
kendi kendine öğrenme sitesi. Kurulum yok, hesap yok: alıştırmalar sayfanın içinde çalışır ve kendini
denetler, ilerleme okurun tarayıcısında saklanır. Türkçe (`/`) ve İngilizce (`/en/`) iki sitedir. Tek bir konuya bağlı değildir: her **alan** (bilgisayar
bilimleri, mimarlık, ...) kendi **eğitimlerini** taşır, **yollar** farklı alanlardan eğitimleri bir
uzmanlığa doğru sıralar.

Her eğitim [Diátaxis](https://diataxis.fr)'e göre dört bölüme ayrılır:

| Klasör | Bölüm | Ne için | Yazarken |
|---|---|---|---|
| `ogretici/` | Öğreticiler | Öğrenirken, yaparak | Okuru adım adım götürün; her adımda ne göreceğini söyleyin; açıklamaya girmeyin, bağlantı verin. Sırayla izlenir (dosya adındaki numara). |
| `nasil/` | Nasıl yapılır | Çalışırken, yaparak | Tek bir işi bitiren tarif. Temelleri bildiğini varsayın; adımlar, başka bir şey yok. |
| `basvuru/` | Başvuru | Çalışırken, bilgi | Eksiksiz, kuru, düzenli: tablolar, söz dizimi. Öğretmeyin, yorumlamayın. |
| `aciklama/` | Açıklamalar | Öğrenirken, kavrayış | Neden ve nasıl; tarih, bağlam, seçenekler. Adım adım talimat vermeyin. |

## Yapı

```
learn/
  content/                    dersler (Markdown)
    <alan>/_alan.md           alan: title, summary, order
    <alan>/<egitim>/_egitim.md  eğitim: title, summary, level, requires, tools, order
    <alan>/<egitim>/<bölüm>/NN-<ad>.md  sayfa: title, summary, time (öğreticilerde)
    _yollar/<yol>.md          yol: title, summary, level, courses, order
  site/                       olduğu gibi kopyalanan dosyalar: style.css, learn.js (ilerleme), _headers, icon.svg
  site/sahneler/              3B derslerin sahneleri (<ad>.tr.json, <ad>.en.json; scripts/scenes.mjs yazar)
  scripts/build.mjs           content/ + site/ -> public/ (git'te değil)
  scripts/markdown.mjs        Markdown dönüştürücü (bağımlılık yok)
  scripts/scenes.mjs          mimari derslerin sahneleri, 3d.compu.tr'nin kendi koduyla (ölçülü duvarlar, katlar)
  scripts/dev-router.php      yerel önizleme
  tests/build.test.mjs        node learn/scripts/scenes.mjs                                # 3B sahneleri yeniden yazar
node --test learn/tests/
```

Adresler klasörlerden gelir: `content/bilgisayar-bilimleri/komut-satiri/ogretici/01-ilk-komutlar.md` →
`/bilgisayar-bilimleri/komut-satiri/ogretici/ilk-komutlar/`. Numara sırayı verir, adreste görünmez.

- `level`: `baslangic`, `orta`, `ileri`, `uzman`. Alan sayfası eğitimleri düzeye göre gruplar.
- `requires: [alan/egitim, ...]`: önkoşullar, başka bir alandan da olabilir. Eğitim sayfası "Önce" ve
  "Bu eğitimden sonra" bağlantılarını bundan yazar.
- `tools: [terminal, ide, 3d]`: kartlarda görünen araçlar.
- `courses` (yollarda): sıralı eğitim listesi.

## İki dil

Her dosyanın yanında İngilizce ikizi durabilir: `01-ilk-komutlar.en.md`, `_egitim.en.md`, `_alan.en.md`,
`_yollar/<yol>.en.md`. İkizin kendi `title`, `summary`, `time` ve metni vardır; `slug:` ile kendi adresi
olur (`/en/computer-science/command-line/tutorials/first-commands/`; bölümler `tutorials`, `how-to`,
`reference`, `explanation`). Sıra, düzey, önkoşul ve araçlar Türkçe dosyadan okunur. İkizi olmayan
sayfa İngilizce sitede Türkçe metniyle, bir notla görünür.

Bağlantılar her iki dilde de Türkçe sayfalara yazılır (`~/aciklama/boru-nedir`,
`/bilgisayar-bilimleri/isletim-sistemleri/`); İngilizce sayfada derleme onları İngilizce adreslere çevirir.
`#bölüm` bağlantısı için başlığa iki dilde aynı kimliği verin: `## Açıklıklar {#acikliklar}`.

İlerleme Türkçe adreslerle saklanır, iki dilde ortaktır. Dil düğmesi seçimi `computr:ui-lang`'da saklar
(compu.tr ve IDE ile ortak); bu seçim İngilizce olan okur kök adresten `/en/`'e gider. Gömülü editör,
terminal ve 3B sahne arayüz dilini sayfanın dilinden alır. Alıştırmalardaki dosyalar ve beklenen çıktılar
ikizde o dilde yazılır; 3B denetimlerinde tür adları iki dilde de geçer (`count(Window, host = "South
Wall")`), nesne adları sahnenin dilindedir.

Yeni bir alan: `content/<alan>/_alan.md`. Yeni bir eğitim: onun altında bir klasör ve `_egitim.md`;
boş bölüm klasörleri gerekmez. Derleme şunlarda durur: kırık bir sayfa bağlantısı (ya da `#bölüm`),
bilinmeyen bir önkoşul ya da düzey, dört bölümden biri olmayan bir klasör.

## Yazmak

Sayfalar Markdown'dır: başlıklar, listeler, tablolar, kod blokları, `> **İpucu:**` / `> **Dikkat:**` /
`> **Not:**` notları. Aynı eğitimin bir sayfasına `~/` ile bağlanın: `[Boru nedir?](~/aciklama/boru-nedir)`.
Başka bir eğitime site kökünden: `/bilgisayar-bilimleri/c-ile-programlama/`.

### Alıştırmalar

Tek dosyalık bir Java ya da C editörü (çalıştırılır, denetlenmez):

````md
```java computr data-title="Selam"
public class Main { public static void main(String[] a) { System.out.println("Selam"); } }
```
````

Terminal alıştırması: blokların içindeki düz metin görevdir; `expect` ya da `expect-file` doğru sonucu
verir, terminal doğruyu görünce "✓ Doğru!" der ve sayfa alıştırmayı çözülmüş sayar.

````md
:::terminal
merhaba.c'yi değiştirip ekrana Merhaba, compu! yazdırın.
```c merhaba.c
#include <stdio.h>
int main(void) { printf("Merhaba, dünya!\n"); }
```
```step Dosyaya bakın
cat merhaba.c
```
```expect
Merhaba, compu!
```
:::
````

- Dosya: ` ```<dil> <ad> ` (ardından `hidden`: derlenir ama sekmesi görünmez; `access="wc sort"`: yalnızca
  bu komutlar okuyabilir). Kod dosyası varsa terminalin üstünde düzenleyici ve Çalıştır durur.
- ` ```step Etiket `: komutu çalıştıran düğme. ` ```expect `: bir komutun çıktısı. ` ```expect-file ad `:
  komuttan sonra dosyada olması gereken.
- `:::terminal` satırına yazılanlar bloğun öznitelikleridir: `data-cmd="ls"` (istemde hazır komut),
  `data-run`, `data-editor="false"` (kök README'deki "Başka sitelere yerleştirme").
- Terminalin sağında (dar çerçevede üstünde) salt okunur bir dosya listesi durur: klasördeki dosyalar ve boyutları,
  her komuttan sonra güncellenir; gizli dosyalar görünmez. Dosyası olmayan bir terminalde `data-files="false"`
  ile kapatın ("İşler ve sinyaller" öyle).
- Birden çok dosyalı bir Java projesi: `:::editor java`, içinde ` ```java com/ornek/Main.java ` blokları.

3B alıştırma (3d.compu.tr; denetimler `3d/README.md`'de, "Gömmek"):

````md
:::compu3d data-ui="tr" data-tools="pushpull"
Kutunun üst yüzünü çekerek yüksekliğini 3 yapın.
```json
{"objects": [{"name": "Kutu", "box": [2, 2, 2]}]}
```
```check
height(Kutu) = 3
```
:::
````

Büyük ya da ölçülü nesneli bir sahne bir dosyadan da gelebilir: `:::compu3d data-scene="/sahneler/ev-duvarlar.tr.json"`
(json bloğu olmadan). Derleme, dersin yüklediği sahne dosyası yoksa durur. Mimari derslerin sahnelerini
`node learn/scripts/scenes.mjs` yazar: duvarlar 3d.compu.tr'nin Duvar aracının yapacağı gibi tarifleri ve
birleşimleriyle üretilir, her sahne iki dilde nesne adlarıyla yazılır. Mimari eğitimin beş öğreticisi tek bir
odadan geçer (eksenlerden 6 m × 4 m, 25 cm dış duvar, 2,8 m): bir ölçüyü değiştirmek derslerin sayılarını ve
denetimlerini de değiştirmek demektir; betik kütle hacimlerini yazar.

Mimari modellemenin son öğreticisi (parsel) ve parametrik modelleme eğitimi `site/sahneler/p-ev*.tr.json` hazır sahneleriyle
açılır (`p-ev` beşinci öğreticinin sonu). Bunlar canlı araçta elle yapılmış derslerin sonlarıdır: her biri bir öğreticinin doğru bitmiş hali, araçtan alınmış haliyle. İngilizceleri
`node learn/scripts/scene-en.mjs` yazar (nesne adları aracın İngilizce adlarıyla).

Üstünde bir araç olan (3B sahne, editör ya da terminal) bir ders geniş ekranda (64rem ve üstü) iki sütundur:
yönergeler solda, araç sağda ekran yüksekliğinde ve yapışık. Her araç, önceki sahneden sonraki ilk `##` başlığından kendisine kadarki metnin
yanında durur; ondan sonraki metin de yanında kalır (dar ekranda sayfa eski sırasıyla alt alta). Dar ekran için
ağaç ve özellikler paneliyle çalışılan bir alıştırmada gömmeyi büyütün: `data-height="700"`. Bir derste
yalnız `data-tools`'ta adı geçen araçlar açıktır; silmek için `delete`, kat eklemek için `addstorey` de yazılır.

### Adım adım, okurun kendi çalışmasıyla

Bir alıştırma bir öncekinin bittiği yerden başlayabilir: `:::compu3d data-from="previous"` (sayfadaki önceki
alıştırma), `data-from="~/ogretici/zeminden-hacme"` (bu eğitimdeki o sayfanın son alıştırması) ya da
`data-from="/mimarlik/mimari-modelleme/ogretici/tip-kat-ve-cati"` (başka bir eğitimin sayfası, Türkçe adresiyle). Önceki alıştırma doğru
çözülünce bu blok yazarın sahnesi yerine okurun oradaki sahnesiyle (terminalde dosyalarıyla) başlar; okur bu
blokta bir şey değiştirdiyse dokunulmaz. Sayfa içinde bunu gömmeler o anda yapar; `learn.js` okurun başarılı
çalışmasını tarayıcıda saklar, böylece sonraki ziyarette ve sonraki öğreticide de zincir sürer. Önceki adımı
çözmemiş okur yazarın sahnesiyle başlar; o sahne önceki adımın doğru bitmiş hali olmalı. Taşınan sahnede
nesnelerin adı okurunkidir: böyle bir bloğun denetimleri ya türle ya da `*` ile yazılır (`volume(*)`,
`count(Duvar)`), ya da adları okura bir önceki adımda verdirir (mimari eğitimde duvarlar 3. öğreticide
yönlerine göre adlandırılır, 4. öğretici onları adla bulur).

Bir öğreticinin bütün alıştırmaları çözülünce öğretici tamamlanmış sayılır; alıştırması olmayan
öğreticiyi okur sayfa sonundaki düğmeyle işaretler. Ham HTML de olduğu gibi geçer
(`<div class="computr" ...>`), ama içindeki kodda `<` ve `&` kaçırılmalıdır; kapsayıcılar bunu kendisi yapar.

## Yerel çalışma

```bash
node learn/scripts/build.mjs --dev --watch                  # gömmeler yerel sunuculardan
php -S localhost:8098 learn/scripts/dev-router.php          # http://localhost:8098/
php -S localhost:8092 scripts/dev-router.php                # IDE (editör, terminal)
php -S localhost:8095 3d/scripts/dev-router.php             # 3B
node learn/scripts/scenes.mjs                                # 3B sahneleri yeniden yazar
node --test learn/tests/
```

## Başlıklar ve tarayıcılar

Ders sayfaları çapraz köken yalıtımlıdır (COOP + COEP, `site/_headers`). Gömme çerçeveleri
`allow="cross-origin-isolated"` ile yapıldığı için yalıtım onlara geçer: terminalin çekirdeği ve
bekleyen konsol girdisi (`Scanner`, `scanf`) Firefox ve Safari'de de sayfanın içinde çalışır. Bunun bedeli:
derslerdeki resimler bu siteden ya da CORP gönderen bir siteden gelmelidir.

## Yayımlamak

1. Zone'a `learn.compu.tr` DNS kaydı (AAAA `100::`, proxied), 3d.compu.tr'deki gibi.
2. `learn/` klasöründe `npx --yes wrangler@4 deploy`: wrangler önce `node scripts/build.mjs`'i çalıştırır.
