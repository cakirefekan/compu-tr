# Alıştırma editörü (CodeMirror 6)

`content/java-labs/vendor/editor/editor.js` bu klasördeki `src/`'den üretilir: CodeMirror 6, Java/C
renklendirme, yazarken sözdizimi işaretleri, derleyici hataları ve IDE benzeri tamamlama.

Tamamlamada sabit bir liste yok:
- `src/library.js` derleyicilerin gerçek kütüphanesini okur: Java'da `vendor/teavm/compile-classlib-teavm.bin`
  içindeki class dosyaları (javac'ın derlediği API; public üyeler, kalıtım, jenerik imzalar), C'de
  `vendor/xcc/sysroot.bin` içindeki başlıklar (prototipler, makrolar, typedef'ler). Arşivler ilk
  tamamlamada bir kez indirilir (service worker önbelleğinde durur).
- `src/completions.js` her istekte öğrencinin bütün dosyalarını okur (sınıflar, metotlar, alanlar,
  fonksiyonlar, struct'lar, değişkenler) ve `x.` / `p->` için tipi bildirimlerden bulur
  (`List<String> names` → `names.get(0).` String üyeleri). İçe aktarılmamış Java sınıfları ve dahil
  edilmemiş C başlıklarındaki fonksiyonlar da önerilir; seçilince `import` / `#include` satırı eklenir.
  `sout`, `main`, `fori` gibi kısa kalıplar ve anahtar kelimeler dilin kendisidir.

Editöre `getFiles` (lab'ın dosyaları) ve `libraryUrls` (`{java, c}`) uygulamadan (`app.js`) verilir.

Kaynağın ilk hâli not dosyası klasöründeki `practice_devtest/editor-build/src/`'den alındı; site
kopyası artık burada gelişiyor. Paketler (`package.json`, sürümler sabit) o klasörün
`node_modules`'unda kurulu; derlemek için:

```bash
G=".../gradebook_…/practice_devtest/editor-build"
NODE_PATH="$G/node_modules" "$G/node_modules/.bin/esbuild" src/editor.js --bundle --format=esm --minify \
  --outfile=../../content/java-labs/vendor/editor/editor.js
```

`npm ci` ile buraya kurulursa `NODE_PATH` gerekmez. `format.js` (biçimlendirme) ayrı bir pakettir
ve bu derlemeye dahil değildir.
