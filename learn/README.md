# learn.compu.tr

compu.tr'nin araçlarıyla (Java/C editörü ve terminal: ide.compu.tr; 3B modelleme: 3d.compu.tr)
kendi kendine öğrenme sitesi. Kurulum yok, hesap yok: alıştırmalar sayfanın içinde çalışır ve kendini
denetler, ilerleme okurun tarayıcısında saklanır. Tek bir konuya bağlı değildir: her **alan** (bilgisayar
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
  scripts/build.mjs           content/ + site/ -> public/ (git'te değil)
  scripts/markdown.mjs        Markdown dönüştürücü (bağımlılık yok)
  scripts/dev-router.php      yerel önizleme
  tests/build.test.mjs        node --test learn/tests/
```

Adresler klasörlerden gelir: `content/bilgisayar-bilimleri/komut-satiri/ogretici/01-ilk-komutlar.md` →
`/bilgisayar-bilimleri/komut-satiri/ogretici/ilk-komutlar/`. Numara sırayı verir, adreste görünmez.

- `level`: `baslangic`, `orta`, `ileri`, `uzman`. Alan sayfası eğitimleri düzeye göre gruplar.
- `requires: [alan/egitim, ...]`: önkoşullar, başka bir alandan da olabilir. Eğitim sayfası "Önce" ve
  "Bu eğitimden sonra" bağlantılarını bundan yazar.
- `tools: [terminal, ide, 3d]`: kartlarda görünen araçlar.
- `courses` (yollarda): sıralı eğitim listesi.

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

Bir öğreticinin bütün alıştırmaları çözülünce öğretici tamamlanmış sayılır; alıştırması olmayan
öğreticiyi okur sayfa sonundaki düğmeyle işaretler. Ham HTML de olduğu gibi geçer
(`<div class="computr" ...>`), ama içindeki kodda `<` ve `&` kaçırılmalıdır; kapsayıcılar bunu kendisi yapar.

## Yerel çalışma

```bash
node learn/scripts/build.mjs --dev --watch                  # gömmeler yerel sunuculardan
php -S localhost:8098 learn/scripts/dev-router.php          # http://localhost:8098/
php -S localhost:8092 scripts/dev-router.php                # IDE (editör, terminal)
php -S localhost:8095 3d/scripts/dev-router.php             # 3B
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
