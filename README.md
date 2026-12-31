# compu.tr

Tarayıcıda çalışan hafif bir Java, C, Python ve SQL IDE'si. Kurulum yok, hesap yok, sunucu yok: kod
öğrencinin kendi tarayıcısında derlenir ve çalışır; site çevrimdışı da açılır. Hedef, Eclipse
kurmakta zorlanan öğrencilere gerçek bir geliştirme ortamı vermek.

IDE https://ide.compu.tr adresindedir. https://compu.tr, IDE'yi ve 3B modelleme aracını
(https://3d.compu.tr, `3d/`) tanıtan açılış sayfasıdır (`home/`). https://learn.compu.tr (`learn/`) bu
araçlarla, Diátaxis'e göre düzenlenmiş, birden çok alanı kapsayan kendi kendine öğrenme sitesidir. IDE'nin compu.tr'de olduğu
dönemden kalan bağlantılar (`compu.tr/?lang=java#p=...`, `compu.tr/embed.js`, `compu.tr/embed/...`)
çalışmaya devam eder: açılış sayfası onları aynı sorgu ve hash ile ide.compu.tr'ye götürür.

## Mimari

```
public/                 yayımlanan site (statik; Cloudflare Workers static assets)
  index.html, app/      IDE arayüzü (app/project.js: projeyi derleme ve çalıştırma)
  app/notebook.js       Jupyter defterleri (.ipynb, nbformat 4): hücreler, çıktılar (grafik, HTML tablo, Markdown);
                        Markdown: app/vendor/marked, HTML'in temizlenmesi: app/vendor/dompurify
  runtime/              tarayıcıdaki derleyiciler ve çalıştırıcılar (worker'lar)
    engine.js           Java: derleyici worker'ı, çalıştırma
    c-engine.js         C: derleyici worker'ı, çalıştırma
    py-engine.js        Python: hazır bekleyen yorumlayıcı worker'ı, sözdizimi denetimi
    py-worker.js        Python: CPython 3.14 (Pyodide) ile çalıştırma; girdi, dosyalar, asyncio, time.sleep;
                        Jupyter defterlerinin çekirdeği (IPython, hücreler arasında kalır; py-engine.js kernel())
                        Kod tamamlama: betikte jedi (projenin .py dosyaları, yüklü paketler), defterde IPython'un
                        tamamlayıcısı (hücrelerin oluşturduğu nesneler; çekirdek yokken ya da meşgulken jedi)
                        Tanıma gitme ve üzerine gelince açıklama (jedi): projenin dosyaları, kütüphanelerin kaynağı
                        salt okunur bir sekmede (standart kütüphane, numpy, pandas...)
    stdin-channel.js    konsol girdisi kanalı (SharedArrayBuffer + Atomics.wait)
    vendor/teavm/       OpenJDK 25 javac + TeaVM (Java -> WebAssembly) ve sınıf kütüphanesi
    vendor/pyodide/     Pyodide 314.0.8 (CPython 3.14 ve standart kütüphanesi; npm paketinden değiştirilmeden)
      packages/         Pyodide'in ~290 paketi (numpy, pandas, matplotlib...; ~340 MB): git'te değil, yayımlamada
                        scripts/fetch-pyodide.py indirir ve SHA-256'larını denetler; program import edince yüklenir
    vendor/xcc/         xcc C derleyicisi (WebAssembly) ve libc
    vendor/editor/      CodeMirror 6 editörü (editor/ klasöründen üretilir)
  sw.js                 dosyaları tarayıcıda saklar: sonraki ziyaretler yerel kopyadan, çevrimdışı da açılır
  sw-manifest.json      dosyaların özetleri (scripts/build-site.py üretir; wrangler deploy önce onu çalıştırır)
classlib/               TeaVM'in Java sınıf kütüphanesine eklenen modüller (aşağıda)
editor/                 editörün kaynağı (IDE benzeri tamamlama dahil)
scripts/dev-router.php  yerel önizleme (gerekli güvenlik başlıklarıyla)
home/                   compu.tr: açılış sayfası, kendi Worker'ı (home/wrangler.jsonc)
  public/index.html     IDE'yi, 3d'yi ve learn'ü tanıtır; eski IDE bağlantılarını ide.compu.tr'ye götürür
  public/embed.js       eski adresi kullanan sayfalar için: ide.compu.tr/embed.js'i aynı ayarlarla yükler
  public/embed/         eski <iframe> gömmelerini ide.compu.tr'deki aynı çerçeveye götürür
  public/sw.js          IDE'nin compu.tr'de sakladığı eski kopyayı siler
  scripts/dev-router.php  yerel önizleme (php -S localhost:8097 home/scripts/dev-router.php)
3d/                     3d.compu.tr: 3B modelleme aracı, kendi Worker'ı (3d/README.md)
learn/                  learn.compu.tr: dersler (Markdown -> statik site), kendi Worker'ı (learn/README.md)
brand/                  compu.tr işareti; node brand/sync.mjs kopyalarını ve sitelerin simgelerini yazar
```

Yayımlama sırası:
1. ide.compu.tr'yi gömen sitelerin CSP'sine eklemek: cakirefekan.com'un alıştırma sayfaları yalnızca
   `https://compu.tr`'ye izin veriyor (`script-src`, `frame-src`; onlinepage `src/JavaLabs.php`).
   compu.tr/embed.js artık betiği ve çerçeveleri ide.compu.tr'den yüklediği için, bu adım yayımlanmadan
   o sayfalardaki editörler ve terminaller açılmaz.
2. IDE: bu klasörde `npx --yes wrangler@4 deploy` (ide.compu.tr).
3. `3d/` (açılış sayfası ona bağlantı veriyor).
4. `home/`: compu.tr açılış sayfasına geçer; eski bağlantılar ide.compu.tr'ye gider.
5. `learn/` (IDE'nin ve 3d'nin gömmelerini kullanır): önce zone'a learn.compu.tr DNS kaydı.

### Java nasıl çalışıyor

1. **Derleme:** OpenJDK 25'in kendi `javac`'ı (WebAssembly'ye derlenmiş hali) kodu derler. Dil
   kuralları ve hata mesajları JDK 25 ile aynıdır.
2. **Çalıştırma:** TeaVM, bytecode'u WebAssembly'ye çevirir. Kod taklit edilmez, gerçekten çalışır.
3. **Kütüphane:** TeaVM'in `java.*` sınıfları kendi yazdığı, JDK'nın bir alt kümesi olan bir
   uyarlamadır. compu.tr bunu `classlib/` modülleriyle değiştirir: sanal makineye bağlı çekirdek
   dışında OpenJDK 25'in kendi kaynağını, paket paket ve mümkünse değiştirmeden kullanır. Davranış
   böylece gerçek Java ile aynı olur.
4. **Konsol:** `System.in` gerçektir: program `Scanner.nextLine()`'da durur, kullanıcı yazana kadar
   bekler (sayfa çapraz köken yalıtımlıdır: COOP + COEP). C'de `scanf` aynı şekilde bekler.
5. **Yerel ayar:** programın varsayılan yerel ayarını (`Locale.getDefault()`) kullanıcı seçer;
   seçmezse tarayıcının dili kullanılır, tıpkı bir JVM'in bilgisayarın dilini alması gibi
   (`project.js`: `run(..., { locale })`, `browserLocale()`; deneme sayfasında seçici). Sayıların ve
   tarihlerin yazılışını, `Scanner`'ın ondalık ayırıcısını ve argümansız `toLowerCase()`'i bu
   belirler (Türkçe varsayılanla `"TITLE".toLowerCase()` "tıtle" olur, JDK'daki gibi);
   kütüphanenin kendi iç çağrıları JDK'daki gibi yerel ayardan bağımsız kalır.
   `Locale.setDefault` her zaman önceliklidir. Uygunluk testleri `en-GB` ile çalışır.

### Paketler ve modüller

Projeler klasör ağacıdır (`com/ornek/Main.java`), `package` satırları korunur; `main`'i olan her
sınıf çalıştırılabilir (paketli adıyla). Java 25'in sınıfsız `void main()` dosyaları da çalışır.
`module-info.java` projede durur ama derlemeye katılmaz: tarayıcıdaki derleyicinin modül sistemi yok.

## computrai (terminalde küçük dil modelleri)

Terminalin `computrai` komutu (`computrai "soru"`, `cat x.c | computrai "ne yapıyor?"`, `computrai`
ile sohbet, `computrai list | pull | rm`) okurun tarayıcısında çalışan küçük dil modelleri kullanır.

- `public/app/ai/ai.js`: motor (model kataloğu, indirme, sohbet); `public/app/ai/command.js`: komut.
  Terminal (`terminal.js`) komutu ilk kullanıldığında yükler.
- `public/app/vendor/wllama/`: wllama 4.1.0 (llama.cpp'nin WebAssembly hali; WebGPU varsa onu kullanır),
  MIT; `NOTICE.txt` kaynağı ve sürümü yazar.
- Modelleri compu.tr barındırmaz: okurun tarayıcısı Hugging Face'ten indirir ve tarayıcıda (OPFS) saklar;
  her modelin kendi lisansı vardır.
- IDE'de açık; gömülü terminallerde kapalıdır, blokta `data-ai="true"` ile açılır.
- Deneme: `tests/ai.html` (1 MB'lık deneme modeliyle).

## Başka sitelere yerleştirme

compu.tr editörü başka sitelere de konabilir (rehber ve kod üreticisi: `/yerlestir/`):

```html
<script src="https://ide.compu.tr/embed.js" async></script>
<pre class="computr" data-lang="java"><code>public class Main { ... }</code></pre>
```

- `public/embed.js`: sayfadaki `pre.computr` / `div.computr` bloklarını bulur, her birinin önüne bir
  `/embed/` çerçevesi koyar ve dosyaları ona `postMessage` ile verir; kod sayfada kalır.
- `public/embed/` + `public/app/embed.js`: çerçevenin içi (düzenleyici, Çalıştır, konsol,
  "compu.tr'de aç"). Betik kullanılamayan yerlerde doğrudan `<iframe src="https://ide.compu.tr/embed/#p=...">`
  (paylaşım bağlantısıyla aynı biçim).
- Konsol girdisi: çerçeve izole olabiliyorsa (`Document-Isolation-Policy`, ya da izole bir sayfada
  `allow="cross-origin-isolated"`) canlı; olamıyorsa program girdi isteyince durur, her satırdan
  sonra o ana kadarki girdiyle aynı tohum ve saatle yeniden çalışır (`project.js` `run({replay})`).
- Gizli dosyalar: `<pre data-file="banka/Main.java" data-hidden>` derlenir ve çalışır ama sekmesi
  görünmez (okur yalnızca kendi yazacağı dosyayla uğraşır; yardımcı sınıflar ya da testleri çalıştıran
  `main` gözden uzak durur). Paylaşım bağlantısında isteğe bağlı `h` alanı (`files.js`), IDE'de
  `project.hidden`: dosya ağacında, sekmelerde, diyagramlarda, çalıştırma listesinde ve terminalin
  klasöründe görünmez. Yalnızca derleyiciler kullanır: terminalin `gcc`'si gizli `.c`'leri bağlar (main'i
  olmayanları her zaman, main'i olanı adı verilen dosyalarda main yoksa), `javac`/`java` gizli `.java`'ları
  görür (`java banka.Main` gizli sınıfı çalıştırır). Gizli ≠ sır: dosyalar sayfanın kaynağında ve
  bağlantıda durur. `/yerlestir/` gizli dosyaları bloğa `data-hidden-pack="..."` olarak paketler
  (paylaşım bağlantısının biçimi, `files.js` `packHidden`/`unpackHidden`): sayfa kaynağında kodları
  açıkça görünmez. Terminalde gizli bir dosyayı yalnızca seçilen komutlar okuyabilir:
  `<pre data-file="veri.txt" data-hidden data-access="wc sort">` (bağlantıda/pakette `x` alanı): dosya
  çekirdeğe bu erişimle girer, sayfanın kopyasına girmez; `wc -l veri.txt` çalışır, `cat veri.txt` ve
  `ls` onu görmez, kabuk `< veri.txt`'yi programın kendisine açtırır. İçeriği yazdıran bir komuta (`cat`,
  `sort`) ya da `./*`'a izin vermek içeriği gösterir. Yerel deneme: `tests/embed-hidden.html`.
- Başlıklar `public/_headers`'ta: yalnızca `/embed/` başka sitelerde gösterilebilir.
- Yazarken IDE'nin yardımı (`public/app/embed-assist.js`, iki gömmede de): her düzenlemeden kısa süre
  sonra derleyici denetimi ve hata işaretleri (Java, C, Python); Ctrl/Cmd+tık, F3 ya da F12 ile tanıma
  gitme (gömmenin kendi dosyalarında; gizli bir dosyadaki tanım açılmaz, C'de görünen başlıktaki
  bildirime gidilir); Python'da jedi ile tamamlama ve fareyle üstüne gelince tanım. Python ve derleyici
  ilk düzenlemeyle, çalıştırmayla ya da tanıma gitmeyle yüklenir, sayfa açılışında değil. Yerel deneme:
  `tests/embed-assist.html`.
- Taslaklar: okurun gömmede yazdığı kod (sekmesi olan dosyalar; gizli dosyalar asla) her düzenlemeden
  kısa süre sonra çerçeveden `computr:draft` iletisiyle sayfaya gelir; `public/embed.js` onu okurun kendi
  tarayıcısında, sayfanın localStorage'ında tutar (anahtar: sayfa yolu + bloğun sırası + dosya adları).
  Sayfa yeniden açılınca geri gelir; "Sıfırla" (Java/C gömmesinde kod değişince görünür) taslağı siler.
  Taslak `data-from` ile taşınan koda üstün gelir. Hiçbir sunucuya gönderilmez.

Terminal de konabilir (kabuk, coreutils, sed/awk/grep/find, gcc; borular, işler, sinyaller):

```html
<div class="computr" data-mode="terminal" data-cmd="sort notlar.txt | uniq -c">
<pre data-file="notlar.txt">elma
armut
elma</pre>
</div>
```

- `public/embed/terminal.html` + `public/app/embed-term.js`: IDE'nin terminali (`terminal.js`), dosyalar
  çerçevenin belleğinde. `data-cmd` istemde yazılı gelir, Enter'a basılınca çalışır; "Sıfırla" dosyaları
  ilk haline döndürür; "compu.tr'de aç" dosyaları IDE'de terminal paneli açık olarak açar
  (`?panel=terminal&cmd=...#p=...`).
- Dosyalar arasında kod varsa (`.c`, `.h`, `.sh`, `.java`) terminalin üstünde bir düzenleyici durur ve
  Çalıştır (Ctrl+Enter) komutunu terminale yazıp çalıştırır: açık sekme betikse `sh betik.sh`, yoksa
  `gcc <sekmedeki program ve main'i olmayan .c dosyaları> -o ad && ./ad`. `data-run` başka bir komut
  verir, `data-editor="false"` düzenleyiciyi kaldırır. Çalışan bir program önce Ctrl+C alır.
- Çekirdek izole bir sayfa ister: Chrome'da `Document-Isolation-Policy` ile çerçevenin içinde çalışır;
  izole edemeyen tarayıcılarda (Firefox, Safari) çerçeve terminali compu.tr'de açmayı önerir.
- Alıştırma: `data-task` (görev metni), `<pre data-step="etiket">komut</pre>` (komutu çalıştıran düğme),
  `<pre data-expect>` (bir komutun yazdırması gereken çıktı; satır başı/sonu boşlukları ve renkler
  sayılmaz) ya da `<pre data-expect-file="ad">` (komuttan sonra dosyada olması gereken). Doğru sonuçta
  çerçeve "✓ Doğru!" der ve blokta `computr:check` olayı (`detail.ok`) tetiklenir. Rehber:
  `/yerlestir/?mode=terminal`. iframe ile yalnızca dosyalar ve hazır komut taşınır.
- Yerel deneme: `tests/terminal-exercise.html` (aynı kaynak, izole sayfa) ve `tests/embed-host-terminal.html` (`http://127.0.0.1:<port>/__tests/embed-host-terminal.html`).
- Adım adım alıştırma, okurun kendi dosyalarıyla: terminal bloğunda `data-from="previous"` (sayfada önceki blok)
  ya da `data-from="#kimlik"`. O bloğun alıştırması doğru çözülünce bu terminal okurun oradaki dosyalarıyla
  başlar (aynı adlı kendi dosyalarının yerine; gizli dosyaları kendisinindir); okur burada bir dosyayı
  değiştirdiyse ya da komut çalıştırdıysa dokunulmaz, "Sıfırla" taşınan dosyalara döner. `computr:check`
  olayının `detail.files`'ı dosyaları sayfaya da verir. Yerel deneme: `tests/terminal-carry.html`.

## Sınıf kütüphanesi modülleri (`classlib/`)

`python3 classlib/build.py` (JDK 25 gerekir) `classlib/modules/*/module.json`'daki her modülü
derler ve TeaVM'in iki arşivine işler:

- `runtime-classlib-teavm.bin`: TeaVM'in WebAssembly'ye derlediği sınıflar
  (`org.teavm.classlib.java.util.TScanner`, `java.util.Scanner`'ın yerini tutar);
- `compile-classlib-teavm.bin`: javac'ın kullanıcı kodunu derlerken gördüğü `java.*` API'si.

Modül alanları:

| Alan | Anlamı |
|---|---|
| `jdk` | OpenJDK kaynakları (`java.*`). Modül değiştirdiyse kendi `jdk/` klasöründen, değiştirmediyse JDK'nın `lib/src.zip`'inden olduğu gibi alınır. Bir paketin tamamı için kalıp yazılabilir (`java/util/concurrent/*.java`, `jdkExclude` ile istisnalar) |
| `internal` | JDK iç kaynakları (`jdk.internal.*`, `sun.*`): modülün `internal/` klasöründen (compu.tr'nin yazdığı bir yedek ya da değiştirilmiş kopya) ya da `src.zip`'ten olduğu gibi |
| `rt` | TeaVM'in kendi düzeninde yazılmış, yalnızca çalışma zamanına giren kaynaklar (`org.teavm.classlib.java.*.T*`) |
| `generate` | derleme sırasında kaynak üreten betikler (`gen/*.java` JDK 25'te, `gen/*.py`); örneğin Unicode tabloları JDK'nın kendisine sorularak üretilir |
| `mixins` | var olan TeaVM sınıflarına eklenen ya da değiştirilen üyeler; `rename` ile var olan bir metot sarmalanır (`Thread.start`), `constructors` ile var olan kuruculara devreden kurucular eklenir |
| `memoryAccess` | `Unsafe`/`VarHandle` ile alan erişimini TeaVM'e indiren bytecode geçişi (aşağıda) |
| `dropRuntime` | önce kaldırılan TeaVM sınıfları (bir paketin uygulaması bütünüyle değiştirildiğinde) |
| `linkGaps` | bağlantı denetiminin kabul edilen boşlukları, gerekçesiyle (`used-by <kalıp>`: yalnızca o sınıfların kullandıkları) |
| `api.fromJdk` | javac'ın görmesi için gerçek JDK 25 class dosyaları (`Ad*` iç sınıflarıyla) |
| `api.jdkMembers` | javac'ın gördüğü bir sınıfa JDK 25 class dosyasından alınan üye bildirimleri |
| `api.mixins` | javac'ın gördüğü sınıflara eklenen imzalar |
| `requires` | bağımlı olunan modüller |

**Derleme akışı** (`classlib/build.py`, araçlar `classlib/tools/`, hepsi JDK 25'in ClassFile API'siyle):

1. `jdk` ve `internal` kaynakları birlikte, JDK'nın `java.base` modülüne yama olarak derlenir
   (`--patch-module`): tipler gerçek JDK'daki gibi birebir uyuşur, kaynak metnine dokunulmaz.
2. `Remap.java` class dosyalarını TeaVM'in adlarına taşır (`java.util.Scanner` ->
   `org.teavm.classlib.java.util.TScanner`, `jdk.internal.*` -> `org.teavm.classlib.jdk.internal.*`)
   ve JVM'e özel ipucu açıklamalarını (`@Contended`, `@Stable`...) çıkarır.
3. `rt` ve üretilen kaynaklar derlenir; `Inject.java` mixin'leri işler.
4. `MemoryAccess.java`: `VarHandle` çağrıları TeaVM'in derleyebileceği çağrılara iner,
   `MethodHandles.lookup()` çağıran sınıfı açıkça alır, adı derleme anında belli alanlar (neredeyse
   hepsi) doğrudan alan numarasına çevrilir ve alan tablosu (`FieldTable`) üretilir.
5. TeaVM'in yerine koyma düzeni dışındaki sınıflarda `T*` başvuruları Java adlarına çevrilir
   (TeaVM `java.*`'yı `T*` sınıflarıyla yalnızca kendi sınıflarında eşler; başka yerde `T*` adı ayrı,
   ikinci bir sınıf olurdu).
6. Derleme kütüphanesine JDK 25 class dosyaları ve bildirimleri eklenir; `ModuleExports.java` yeni
   paketleri `java.base`'in `module-info`'suna ekler (javac yalnızca dışa aktarılan paketleri görür).
7. **Bağlantı denetimi** (`LinkCheck.java`): eklenen her sınıfın ve değiştirilen sınıfları kullanan
   her TeaVM sınıfının her komutu kütüphanede aranır (sınıf, metot, alan, yakalanan tip). TeaVM eksik
   bir şeyle karşılaşınca çoğu zaman mesaj vermeden çöktüğü için eksik varsa derleme durur. Java
   serileştirme kancaları (`readObject`/`writeObject`) atlanır: TeaVM'de serileştirme yok.

Hata ayıklama: `COMPU_BUILD_KEEP=<klasör>` ara dosyaları saklar, `COMPU_BUILD_SKIP=a,b` modülleri
(ve onlara bağlı olanları) dışarıda bırakır.

Asıl arşivler ilk derlemede `classlib/teavm-orig/*.orig` olarak saklanır (yayına girmez); her derleme onlardan başlar. Bir modülü
kaldırmak için klasörünü silmek yeter. `classlib/BUILD.json` neyin eklendiğini ya da
değiştirildiğini listeler.

Şu anki modüller:

| Modül | Köken | Ne yapar |
|---|---|---|
| `console-stdin` | compu.tr | `System.in` sayfanın konsolunu okur, program gerçekten bekler |
| `scanner` | OpenJDK 25 | `java.util.Scanner` (TeaVM'de yoktu); taşıma farkları `module.json`'da |
| `regex` | OpenJDK 25, değişmeden | `java.util.regex` bütünüyle; TeaVM'in eski motoru (Java 7+ yazımını bilmiyordu) kaldırıldı |
| `spliterators` | OpenJDK 25, değişmeden | `Spliterators` ve iç sınıfları (`Scanner.tokens()`, `findAll()` bunlarla çalışır) |
| `unicode-character` | OpenJDK 25 + JDK 25 verisi | `Character.UnicodeBlock`/`UnicodeScript`/`Subset`, emoji özellikleri, `isMirrored`, `getDirectionality`, `getName`/`codePointOf` (ad listesi ilk kullanımda yüklenir: `public/runtime/data/unicode-names.txt`) |
| `text-normalizer` | compu.tr, API OpenJDK 25 | `java.text.Normalizer` (tarayıcının Unicode normalleştirmesi); regex'in ihtiyaç duyduğu birleşim sınıfları JDK 25 verisinden |
| `locale-category` | compu.tr, API OpenJDK 25 | `Locale.Category`, `Locale.getDefault(Category)` |
| `fix-decimalformat-affixes` | compu.tr | `DecimalFormat` önek/sonekleri JDK'daki gibi `""` (TeaVM `null` veriyordu) |
| `collections` | OpenJDK 25, değişmeden | `java.util.Collections` (ve yardımcısı `Comparators`): değiştirilemez, senkronize, denetimli, boş ve tekil koleksiyonlar JDK'daki sınıf adları ve davranışlarıyla (TeaVM'inkiler anonim sınıflardı); `List.sort` JDK'daki varsayılan uygulama |
| `concurrent` | OpenJDK 25, değişmeden | `java.util.concurrent`, `.atomic`, `.locks` paketlerinin tamamı: executor'lar ve thread havuzları, `Future`/`CompletableFuture`, `ForkJoinPool`, `CountDownLatch`, `CyclicBarrier`, `Semaphore`, `Phaser`, `Exchanger`, engelleyen ve eşzamanlı kuyruklar, haritalar, kilitler ve koşullar, atomikler ve `LongAdder` |
| `vm-access` | compu.tr | OpenJDK kodunun JVM'den istediği alan düzeyinde atomik erişim ve bekleme: `jdk.internal.misc.Unsafe` (üretilmiş, bütün erişim çeşitleri), `VarHandle` (alan ve dizi elemanı), `Lookup.findVarHandle`, TeaVM thread'leri üzerinde `park`/`unpark` |
| `jdk-internal` | OpenJDK 25 + compu.tr | taşınan kodun dayandığı JDK iç sınıfları: açıklamalar ve arayüzler değişmeden; `SharedSecrets`, `JavaLangAccess`, thread kapsayıcıları, `CleanerFactory`, `VM` kullanılan kadarıyla |
| `thread-api` | OpenJDK 25 + compu.tr | `Thread.State`/`getState`, `ThreadGroup`, `getAllStackTraces`, `onSpinWait` (diğer thread'lere sıra verir), nanosaniyeli `sleep`; `ExceptionInInitializerError`, `IllegalThreadStateException`; `Math.multiplyHigh`, `Class.getGenericInterfaces`... |
| `thread-local` | compu.tr | `ThreadLocal` (TeaVM'inki, `get()` çağrılır çağrılmaz tarayıcı derleyicisini çökertiyordu) |
| `locale-data` | compu.tr, veri JDK 25 (CLDR) | JDK'nın 1.378 yerel ayarı için sayı simgeleri ve kalıpları, ay ve gün adları, tarih/saat kalıpları, hafta verisi, dil/ülke adları, para birimi simgeleri; JDK 25'ten üretilir (`public/runtime/data/locale/`, yerel ayar başına üst yerel ayara göre yalnızca farklar, toplam 2,2 MB) ve program bir yerel ayarı ilk kullandığında yüklenir. Ayrıca Türkçe/Azerice büyük-küçük harf kuralları (`"TITLE".toLowerCase(tr)` -> "tıtle") ve `Locale.forLanguageTag`, `getISOLanguages`, `getISOCountries` |
| `random` | OpenJDK 25, değişmeden | `java.util.Random`: JDK'nın algoritmaları, yani aynı tohum JVM'deki sayıları verir (`new Random(42)`, `Collections.shuffle(list, rnd)`) |
| `stream` | OpenJDK 25, değişmeden (iki dosya düzeltildi) | `java.util.stream` paketinin tamamı (sıralı ve paralel akışlar, ilkel akışlar, `Collectors`, `Gatherers`), `RandomGenerator`, `StringJoiner`, `Int/Long/DoubleSummaryStatistics`; TeaVM'in kendi stream uygulaması kaldırıldı. `String`, `CharSequence`, `Collection`, `Arrays`, `BitSet`, `BufferedReader` akışlarını JDK'daki gibi kurar. `GathererOp` ve `StreamOpFlag`'de TeaVM derleyici hatalarını aşmak için birer küçük değişiklik (dosyalarda "compu.tr:" notu) |
| `class-api` | compu.tr | `Class.getSimpleName` JDK kuralıyla (TeaVM'inki yerel ve adsız sınıflarda çöküyordu), `getGenericInterfaces`, `descriptorString` |
| `enum-registry` | compu.tr | taşınan sınıfların enum'ları için derleme anında üretilen kayıt: `EnumSet`/`EnumMap` sabitlerini buradan alır (`tools/EnumRegistry.java`) |
| `compact-data` | compu.tr | kütüphanedeki büyük dizi sabitleri (Unicode, sayı tabloları) tek bir dize olarak saklanır, çalışma anında açılır (`tools/ConstantArrays.java`); davranış değişmez, derlenecek kod küçülür |

**Thread'ler.** TeaVM'in thread'leri yeşil thread'lerdir: tek çekirdekte çalışır, bir thread
beklediğinde (`sleep`, `wait`, `join`, `park`, girdi) sıra başkasına geçer. Bu yüzden bir
karşılaştır-ve-yaz (CAS) atomiktir ve `Unsafe`/`VarHandle`'ın bellek sırası çeşitleri aynıdır.
Program bir JVM'deki gibi biter: `main` döndükten sonra daemon olmayan bütün thread'ler beklenir
(başlatıcı), daemon thread'ler beklenmez; `System.exit(n)` çıkış kodunu taşır, `main`'den çıkan bir
istisna 1 ile bitirir.

## Testler

`tests/conformance/<ad>/` her biri bir Java programı (`Main.java`, varsa `input.txt`).
`python3 tests/expect.py` programları bu bilgisayardaki gerçek JDK 25'te çalıştırıp beklenen çıktıyı
(`expected.txt`) yazar. Geliştirme sunucusunda (`php -S localhost:8092 scripts/dev-router.php`):

- `http://localhost:8092/__tests/run.html`: her testi tarayıcıda derleyip çalıştırır ve çıktıyı JDK 25'inkiyle satır satır karşılaştırır;
- `http://localhost:8092/__tests/playground.html`: kod yazıp çalıştırmak için deneme sayfası (gerçek, bekleyen konsol girdisiyle).

`/__tests/` yalnızca geliştirme sunucusunda vardır, yayına girmez.

Jupyter defterlerinin dosya biçimi (`public/app/nbformat.js`): `node tests/notebook-format.test.mjs`. Jupyter'in kendisinin
çalıştırıp kaydettiği bir defteri (`tests/notebook/jupyter.ipynb`, `tests/notebook/make-fixture.py` üretir) okuyup yazar: bayt
bayt aynı çıkmalı, bir düzenleme yalnızca kendi satırlarını değiştirmeli. Bilgisayarda Jupyter varsa (ya da `NBFORMAT_PYTHON`
onun Python'unu gösteriyorsa) yazılan her dosya Jupyter'in kendi şemasıyla da denetlenir (`nbformat.validate`).

## Yol haritası

Sıra, öğrencilerin en çok karşılaşacağı eksiklere göredir.

Yapıldı: `java.util.regex`, `Scanner.tokens()`/`findAll()`, uygunluk testleri, Unicode,
`Normalizer`, `Unsafe`/`VarHandle` uyarlaması ve `java.util.concurrent` (uygunluk testi
`tests/conformance/concurrency` JDK 25 ile birebir).

**Yön: sınıf sınıf değil, paket paket OpenJDK.** java.base'deki yaklaşık 1.600 kaynak dosyanın
yaklaşık dörtte üçü saf Java'dır (JVM'e özel `native` metot, `Unsafe`, `VarHandle` kullanmaz) ve
`Unsafe`/`VarHandle` artık uyarlandığı için kalanın çoğu da alınabilir. TeaVM yalnızca sanal makineye
bağlı çekirdekte kalır (`Object`, `String`, `Class`, `Throwable`, diziler, `Thread`, `System`,
yansıtma): bunlar TeaVM derleyicisinin kendi içinde özel işlenir.

1. **Yerel ayarlar, ikinci aşama:** veri JDK 25'in kendisinden geliyor ve
   `tests/conformance/locale-*` testleri JDK ile birebir (birden çok karakterli yüzde ve eksi
   işaretleri dahil: Arapça "٪؜", "؜-"). Kalan farklar TeaVM'in `java.text`/`Locale` sınıflarından:
   `Locale`'da betik (zh-Hant) ve uzantılar, saat dilimi adları. Hedef: OpenJDK'nın `java.text` ve
   `java.util.Locale`'ını aynı veriyle, JDK'nın yerel ayar sağlayıcı katmanının
   (`sun.util.locale.provider`) compu.tr uyarlamasıyla almak.
2. **TeaVM derleyici hataları:** büyük programlarda TeaVM bazen geçersiz WebAssembly üretiyor
   ya da bir döngüyü yanlış derliyor; bulunanlar kaynakta küçük değişikliklerle aşıldı
   (`GathererOp`, `StreamOpFlag`). Teşhis araçları: `node tests/bench/wasm-validate.mjs Dosya.java`
   (geçersiz modülde hatalı fonksiyonun adı), `tests/bench/wasm-dis.mjs`. Bilinen sınır: TeaVM,
   kütüphanenin bazı iç sınıflarının adını programda tutmuyor (`getSimpleName()` boş;
   `tests/conformance/class-names`).
3. **`java.time`:** TeaVM bunu ThreeTen kütüphanesiyle (`org.threeten.bp`) karşılıyor; JDK 25 ile
   karşılaştıran testler yazılacak, farklar varsa OpenJDK'nın `java.time`'ı alınacak.
4. **Yarış durumları:** yeşil thread'ler sıkı bir döngünün ortasında yer değiştirmez, bu yüzden
   `counter++` yarışı hiç görünmez. Döngülere otomatik "sıra ver" noktaları eklenecek.
5. **Derleme süresi:** ölçüm `node tests/bench/compile-bench.mjs [Dosya.java]` (tarayıcı sekmesinin
   kısılmasından ve başka sayfalardan bağımsız), boyut dökümü `node tests/bench/wasm-size.mjs
   Dosya.java`. Süre neredeyse tamamen TeaVM'de (javac 5-50 ms) ve programın eriştiği kütüphane
   koduyla orantılı. Yapılanlar: derleyici açılır açılmaz arka planda tipik bir programla ısıtılır
   (ilk derleme yarıya iner), çıktıda ad bölümü yok (%40 küçük), büyük dizi sabitleri veri olarak
   saklanır. Scanner kullanan tipik bir öğrenci programı: önce 1,7-2,1 sn ve 830 KB, şimdi
   0,7 sn ve 505 KB; "Merhaba" 0,5 sn'den 0,07 sn'ye (Node, aynı makine). Sırada: regex'in
   `\p{...}` için erişilebilir kıldığı Unicode tablolarının yalnızca kullanıldığında yüklenmesi,
   hata mesajlarındaki `String.format`'ın (Formatter + BigDecimal) gereksiz yere çekilmesi.
6. **Dosyalar:** projedeki dosyalar programa sanal disk olarak görünür (`new File("veri.txt")`).
7. **`java.security` / `javax.crypto`:** `MessageDigest`, HMAC, AES, RSA, `SecureRandom` (OpenJDK).
8. **`java.lang.classfile`:** class dosyası okuma/üretme (OpenJDK); üretilen sınıf çalıştırılamaz.
9. **`java.lang.foreign`:** `MemorySegment`/`Arena` kısmı; yerel çağrı (`Linker`) tarayıcıda yok.
10. **Önceki LTS sürümleri (8, 11, 17, 21):** dil seviyesi `-source N`; API, JDK 25'in `ct.sym`'indeki
   o sürümün imzalarına göre süzülür.
11. **IDE arayüzü:** proje ve dosya ağacı, sekmeler, konsol, paylaşma (bağlantı), zip, örnekler,
    çevrimdışı mod; Türkçe ve İngilizce.
12. **C:** xcc yerine (ya da yanında) tarayıcıda Clang + wasi-libc.

Yapılamayanlar (TeaVM'in önceden derleme mimarisi): çalışma anında sınıf yükleme, tam yansıtma,
`MethodHandles` ile dinamik çağrı, sanal thread'ler, gerçek paralel thread'ler (yeşil thread'ler tek çekirdekte sırayla çalışır).

## Lisanslar

- compu.tr'nin kendi kodu: Apache-2.0.
- OpenJDK'dan alınanlar (tarayıcıdaki javac; `classlib/` içinde taşınan ya da `src.zip`'ten
  derlenen sınıflar; JDK 25'ten üretilen Unicode tabloları): GPL-2.0 + Classpath Exception.
  - Bu dosyalar ziyaretçinin tarayıcısına gönderildiği için dağıtılmış sayılır. Lisansları
    korunmalı ve kaynakları, compu.tr'deki değişiklikleriyle birlikte, herkese açık olmalıdır.
  - Yayına girmeden önce bu depo (en az `classlib/` ve `public/runtime/`) açık kaynak
    yayınlanacak ve siteden kaynağa bağlantı verilecek.
  - Classpath Exception sayesinde öğrencilerin yazdığı programlar bu lisansa tabi değildir.
- Yerel ayar verisi (`public/runtime/data/locale/`): Unicode CLDR, JDK 25'in taşıdığı haliyle;
  Unicode License v3.
- TeaVM: Apache-2.0. xcc: MIT. CodeMirror: MIT.
- Pyodide (`public/runtime/vendor/pyodide/`): MPL-2.0; içindeki CPython 3.14 ve standart kütüphanesi: PSF License 2.0.
- Terminal komutları (`public/app/vendor/coreutils/`): uutils coreutils 0.13.0, MIT; içindeki Rust
  paketleri MIT, Apache-2.0, Unicode-3.0 ve benzeri izin veren lisanslarla (liste `NOTICE.txt`'te).
  `scripts/build-coreutils.sh` ile yeniden derlenir.
- Terminal araçları (`public/app/vendor/tools/`): uutils sed 0.3.0, findutils 0.11.0 (find) ve diffutils
  0.6.0 (diff, cmp), MIT (diffutils MIT ya da Apache-2.0); awk: one-true-awk (Lucent, MIT tarzı); grep: FreeBSD
  grep (BSD-2-Clause); FreeBSD releng/14.5'ten. `scripts/build-tools.sh` ile wasi-sdk 35 ve Rust ile yeniden
  derlenir; C araçlarının WASI uyarlamaları `scripts/tools-compat/` altında. Ayrıntılar `NOTICE.txt`'te.
- Terminal ekranı (`public/app/vendor/xterm/`): xterm.js 6.0.0 ve eklentileri (fit, unicode11), MIT; sürümler ve paket özetleri `NOTICE.txt`'te.
- `fork` için (`public/app/vendor/binaryen/`): Binaryen 132.0.0 (tarayıcı sürümü), Apache-2.0; yalnızca `fork` kullanan bir program çalışınca yüklenir.

Ayrıntılar `public/runtime/vendor/*/NOTICE.txt` dosyalarında.
