# 3d.compu.tr: dil sayfa yenilenmeden değişir

Hedef: Ayarlar'da ya da turun ilk kartında dil (TR / EN) değişince görünen her yazı hemen öbür dile geçer, bim gibi.
Sayfa yenilenmez; sahne, seçim, açık panel ve menü, kullanılan araç, kamera, geri alma geçmişi, turun yeri ve sayfa
içindeki çerçeveler olduğu gibi kalır. Değişim örnek evde 300 ms'nin altında biter; dinleyici, eleman ya da bellek
bırakmaz.

Durum: **yapıldı**. Düzenek (`app/i18n-live.js`), kabuk (`main.js`, `ui.js`, `dock.js`, `features.js`) ve üç gruptaki
bütün modüller yerinde değişiyor; `I.pending()` sayfa açılışında boş. `main.js` dil için sayfayı hiç yenilemez;
yeniden yükleme yalnız 3B görünüm kaybında (`again`, `keep.js`) kalır. Bir modül ileride `live` olmadan eklenirse
konsola "language: not yet in place" yazılır ve eski sözleri yeniden çizilene kadar kalır (`tests/live.test.mjs` bunu
önler: her FEATURES modülü `live = true`).

## Yazıların bugün nereden geldiği (adım 1'in haritası)

| Nerede | Nasıl aranıyor | Yerinde değişme |
|---|---|---|
| `public/index.html` `<title>`, `description`, `og:*`, `noscript` | sabit Türkçe (arama motorları için), noscript iki dilli | değişmez (bugün de dil değişince değişmiyordu). `project.js` başlığı projenin adına çevirir: ad veridir |
| `public/embed/index.html`, `embed.js` | çerçevenin dili sayfanın `data-ui`'sinden; çerçevede dil seçimi yok | ders sayfası dil değiştirmez; çerçevede `ctx.setLang` çağrılırsa o da yerinde değişir (rozet "compu.tr'de aç" dahil) |
| `404.html`, `licenses/` | ayrı sayfalar | uygulama değil, kapsam dışı |
| Üst çubuk, araç çubuğu, görünüm çubuğu, kesit çubuğu, panel başlıkları, durum satırı (`ui.js` şablonu) | `S[ui]`, `TIPS[ui][k][0]` (strings.js) şablona bir kez yazılıyordu | **yapıldı**: `data-t*` işaretleri, `I.apply` |
| Menüler, kütüphane, Aç…, stil kılavuzu, pafta menüsü, "Başka kata", Taşıyıcı menüsü (`ui.js`) | açılırken `s` okunarak çiziliyor | **yapıldı**: açık olan yerinde yeniden doldurulur, odak ve arama korunur |
| Taşıyıcı paneli, yapım süreci şeridi, görev şeridi ve kontrol sonucu, seçim çubuğu, kat çipleri, ipucu kartı ve araç satırı, özellikler ve özet, ağaç (yedek), kırıntı yolu (`ui.js`) | her çizimde `s` | **yapıldı**: `relabel()` aynı işlevleri yeniden çağırır |
| Bildirimler (toast) | çağrıldığı anda metin | **yapıldı**: metni ve düğmesi işlev olabilir `() => ...`: izler; düz metinli olan dil değişince kapanır |
| İpuçları (`data-tip`) | gösterilirken `tips[k]` | kendiliğinden doğru (`tips` canlı); açık olan kapanır |
| Dock başlıkları ve rota düğmeleri (`dock.js`) | `add` anında | `dock.retitle(id, {title, tip})`, `dock.setCloseLabel`; Taşıyıcı ve Teslim kabukta **yapıldı**, ötekiler modüllerin işi |
| Komut arama listesi | modüllerin `commands.push({title, group})` | başlıklar getter olmalı (`get title() { ... }`); kabuğunkiler **yapıldı** |
| `editor.js` (kuzey okunun title'ı, yakalama etiketi, ölçü etiketleri, plan üstündeki oda ve aks etiketleri) | `opts.t(k)`, `opts.ui` her çizimde | `opts.ui` artık getter; kabuk `ed.invalidate()` çağırır. Kalıcı ölçü etiketi çizimde dili karşılaştırır (Grup A, **yapıldı**) |
| Modül panelleri (project, setup, outliner, views, palette, audit, lists, sheets, exchange, context, tour, film) | `mount` anında `const { ui } = ctx; w = WORDS[ui]` | **yapıldı**: üç grup (aşağıda) |
| SVG / PDF / IFC / DXF / CSV / MP4 dışa aktarımları (`plansvg`, `elevsvg`, `sitesvg`, `tablesvg`, `sheetframe`, `pdf`, `ifc`, `export`, `schedule`, `quantity`) | `lang` parametresi | dışa aktarım başladığı andaki dilde kalır (kural); yalnız panelde gösterilen önizlemeler yeniden çizilir |
| Sahnedeki adlar ("Duvar 3", "Zemin Kat", "İnsan (ölçek)"), proje adı | o anki dilde üretilip veriye yazılır | **çevrilmez**: okurun verisidir |
| Ders görevi ve kontrol metinleri | dersin kendisinden | çevrilmez; kontrol sonuçları `evaluate(..., ui)` ile yeniden çizilir (yapıldı) |

## API (`public/app/i18n-live.js`)

```js
import * as I from "./i18n-live.js";
I.initLang(v)                     // sayfanın ilk dili (main.js)
I.lang()                          // "tr" | "en": şu anki dil; çizerken okuyun, saklamayın
I.live(WORDS)                     // {tr, en} tablosunun hep şu anki dili okuyan görünümü: const w = I.live(WORDS); w.title
I.addTable(name, src)             // src {tr, en} ya da (key, lang) => metin; "s" = strings.js S (ui.js ekler)
I.word("name:key")                // tablodan metin; "key" = "s:key". Kabuğun tabloları: s, tips (adı), tool (adı, parantezsiz), ui
I.apply(root)                     // işaretli elemanlara yazıyı yeniden koyar:
                                  //   data-t (metin), data-t-title, data-t-placeholder, data-t-aria, data-t-tipraw, data-t-label
I.onLangChange(fn, { order, el }) // -> unsubscribe(); fn(lang, önceki); artan order sırasıyla, eşitse geliş sırasıyla.
                                  //    el verilirse el sayfadan çıkınca kendiliğinden düşer (sızıntı yok)
I.setLang(v, { root })            // dili koyar, <html lang>, apply(root), sonra geri çağrılar. -> { changed, ms, ran }
I.ORDER                           // state -100 (değişkenler), shell 0 (ui.js), panel 10 (modüller), layout 100
I.markPending(name) / I.markLive(name) / I.pending()   // hazır olmayan parçalar (features.js işaretler)
I.subscribers()                   // tutulan geri çağrı sayısı (sızıntı denetimi)
```

Modüllerin gördüğü `ctx` (ui.js): `ctx.ui`, `ctx.s`, `ctx.tips` artık **getter** (o anki dil); `ctx.lang()`,
`ctx.onLang(fn, {order, el})`; `ctx.dock.retitle(id, {title, tip})`; `ctx.toast(() => metin, { action: { label: () => ..., run } })`.
`main.js` `switchLang`: her zaman `liveLang(v)` (bekleyen varsa konsola adı yazılır): tercih saklanır, adresteki `?ui=`
güncellenir, `I.setLang(v, { root: #app })`; geçen süre `compu3dTest.lastLang`'ta. 3B görünüm kaybolunca yapılan yeniden
yükleme (`again`) dille ilgisizdir ve kalır.

## Bir modülü canlı yapmak (her grup için aynı kurallar)

1. `mount` anında `ui`, `s`, `WORDS[ui]` saklamayın. Çizerken `ctx.ui` / `ctx.s` okuyun ya da `const w = I.live(WORDS)`.
2. Durağan işaretlemeye `data-t="ad:anahtar"` (modül tablosunu `I.addTable("ad", WORDS)` ile ekleyin); bileşik metinler
   (sayılı, `{n}` dolgulu) için yeniden çizim.
3. Bir kez: `ctx.onLang(redraw, { order: I.ORDER.panel, el: kökEleman })`. `redraw` aynı durumla çizer: sekme, kaydırma,
   açık `<details>`, odaktaki alan, arama kutusundaki yazı, seçili satır korunur. Paneli yeniden kurmayın; içini
   yeniden çizin. Dinleyiciler kök elemanda (olay yetkisi) kalsın: her çizimde yeni dinleyici eklenmesin.
4. Dock başlığı: `ctx.dock.retitle(id, { title, tip })`; rozet metni de (sayı dışında söz varsa) yeniden.
5. Komutlar: `get title()`, `get group()`. Özellik bölümleri (`ctx.sections`) zaten çizimde çağrılır.
6. Toast'lar: kalması gereken (eylemli, uzun) toast'larda metin ve düğme işlev olsun.
7. Sahnedeki adlara ve proje adına dokunmayın (veri). Dışa aktarımlar başladıkları dilde biter; süren iş durmaz.
8. Bitince modülden `export const live = true;`. `langcheck.mjs` canlı bölümlerinde "info ... modules not yet live: <ad> N"
   satırında o modül kalmamalı; artık eski dilde kalan söz FAIL olur.
9. Testler: tüm `3d/tests/*.test.mjs`; `langcheck` (canlı bölümler dahil); kendi modülünüzün bench'i (aşağıda); `memory`
   ("+10 language changes" satırında callbacks / elements / listeners sabit). core/ ve bim/ değişmez.

## Üç grup (dosyalar ayrık; hiçbir dosya iki grupta değil)

Kabuk (yapıldı, liderin): `app/i18n-live.js`, `app/main.js`, `app/ui.js`, `app/dock.js`, `app/features.js`,
`app/strings.js` (değişmedi), `app/keep.js` (3B görünüm kaybı için kalır), `tests/i18n-live.test.mjs`,
`tests/bench/langcheck.mjs`, `tests/bench/stale.mjs`, `tests/bench/memory.mjs`.

### Grup A: proje, kurulum, ağaç, görünümler, editör (yapıldı)

| Dosya | İş |
|---|---|
| `app/project.js` | Proje paneli, başlangıç kartı, adın yanındaki kayıt durumu (`c3-prj-state`, "Bu tarayıcıda kaydedildi 12:36" saatle), ad alanının etiketi ve ipucu, Projelerim listesi; `document.title` (ad veridir) |
| `app/session.js` | `say()` notlarının metni çizimde okunsun; `words` main.js'te getter (yapıldı): yeni projenin adı veridir |
| `app/store.js` | sözü yok: denetle |
| `app/setup.js`, `app/bay.js`, `app/make.js` | Yeni bina kur / Aks sistemi paneli ve önizlemesi; make.js'in ürettiği adlar veridir |
| `app/outliner.js` | ağaç: satır ipuçları, "Aç ya da kapat", sayaç başlıkları ("45 öğenin hepsini seç"), arama kutusu; açık dallar, kaydırma, arama korunur |
| `app/views.js` | Göster / Görünümler düğmeleri ve panelleri, süzgeç çipleri |
| `app/context.js` | sağ tık menüsü (açıksa yerinde), pano toast'ları |
| `app/editor.js` | kalıcı etiketler: kuzey oku `title`, plan oda / aks etiketleri, ölçü etiketi, ondalık ayırıcı; gerekirse `ed.relabel()`; `opts.ui` getter (yapıldı) |
| `app/library.js`, `app/kinds.js`, `app/classify.js`, `app/materials.js`, `app/recipes.js`, `app/scene.js`, `app/hosts.js`, `app/planpick.js`, `app/wallnet.js`, `app/wells.js`, `app/clash.js`, `app/link.js`, `app/mark.js` | saf ya da sözsüz: `lang` parametresiyle çağrıldıklarını doğrula, değişiklik beklenmez |
| core kabuk dosyaları `app/boolean.js`, `app/curve.js`, `app/dxf.js`, `app/dxfout.js`, `app/mesh.js`, `app/mp4.js`, `app/plan2d.js`, `app/roofplan.js`, `app/shape.js`, `app/units.js`, `app/zip.js` | yalnız `export *`: dokunulmaz |

Bench: `langcheck`, `example`, `recut`, `glloss`, `embedpanel`.

### Grup B: denetim, listeler, komut arama, öznitelikler, film (yapıldı)

| Dosya | İş |
|---|---|
| `app/audit.js` (+ `audit.css`) | Denetim paneli: bulgular, İmar özeti, rozetler, dock başlığı ve rota ipucu; açık bulgu ve kaydırma korunur |
| `app/rules.js`, `app/checks.js`, `app/areas.js` | saf (`env.lang`, `evaluate(..., ui)`): bulgu metinleri yeniden çizimde yeni dilde; doğrula |
| `app/lists.js` (+ `lists.css`) | Listeler paneli: sekmeler, tablo başlıkları, kat seçici, CSV düğmeleri; seçili sekme ve kat korunur |
| `app/schedule.js`, `app/quantity.js`, `app/tablesvg.js` | saf (`lang`): liste tabloları ve metraj; doğrula |
| `app/palette.js` (+ `palette.css`) | Komut ara ve Kısayollar: açıksa yerinde, aranan yazı korunur; tüm modüllerin komut başlıklarının getter olduğunu denetler |
| `app/attrpanel.js`, `app/attrs.js` | "Öznitelikler" katı: ui.js `drawProps` yeniden çizer (`lang: ui` canlı); formül uyarıları ve `drivenNote` doğrula |
| `app/film.js` | yapım süreci videosunun penceresi: açıksa yerinde; yapılan video başladığı dilde biter. film.js yüklenince `I.markLive("film")` der; ui.js onu artık bekletmez |

Bench: `langcheck`, `formulas`, `coats`, `filmcheck`, `bench`.

### Grup C: paftalar, teslim, tur (yapıldı)

| Dosya | İş |
|---|---|
| `app/sheets.js` (+ `sheets.css`) | Pafta paneli: takım listesi, önizlemeler (SVG yeniden çizilir), kağıt ve ölçek seçicileri; seçili pafta korunur |
| `app/sheetframe.js`, `app/plansvg.js`, `app/elevsvg.js`, `app/sitesvg.js`, `app/pdf.js` | saf (`lang`): önizleme yeni dilde, dışa aktarım başladığı dilde; doğrula |
| `app/exchange.js` (+ `exchange.css`), `app/ifc.js`, `app/export.js` | Teslim paneli ve "Teslim" adı (kabuk `names.out` ile verir), dosya satırları, klasör; süren iş durmaz |
| `app/tour.js` (+ `tour.css`), `app/tour-words.js` | tanıtım turu: açık kart aynı adımda yeni dilde yeniden çizilir; ilk karttaki dil seçimi artık yerinde (`ctx.setLang`), tur kapanmaz ve baştan başlamaz; `tour-resume` kaydı yalnız yeniden yüklemede yazılsın (yerinde değişimde kalırsa iki dakika içindeki bir yenileme turu geri getirir). tourcheck'in "in place" bölümünde kartın dili de denetlenir |
| `app/styles.js` | üslup kılavuzlarının verisi (`tr` / `en`): ui.js stil kutusu yerinde yeniden doldurur (yapıldı); doğrula |

Bench: `langcheck`, `tourcheck` (yavaş: 600 s), `pdfcheck`, `embedpanel`.

## Son adım (yapıldı)

`main.js`'te dil için yeniden yükleme yolu, işin sorulduğu onay ve `compu3d:langlive` kaldırıldı (yalnız `again`, 3B
görünüm kaybı, kalır); `ui.js`'teki `I.markPending("film")` silindi; `tests/live.test.mjs` her FEATURES modülünün
`live = true` olduğunu ve `switchLang`'ın dil için yenilemediğini denetler; `langcheck.mjs` ve `tourcheck.mjs`'te
yeniden yüklemeli turlar ve "a job running: asked" bölümü yerinde karşılıklarıyla değişti (işaret `window`'da kalır,
`performance.timeOrigin` aynı); README'deki `keep.js` satırı ve "Dil değişince" bölümü güncellendi. Çerçevenin
"compu.tr'de aç" rozeti de yerinde değişir.

## Ölçümler (bu dalda, 1440x900, örnek ev)

- Değişim: 10–32 ms (langcheck: masaüstü ve telefon, her iki yön; 10 gidiş-dönüş en yavaşı 12 ms).
- 10 değişim sonra: geri çağrı 3 → 3, eleman 942 → 942, dinleyici 180 → 180, DOM düğümü 1406 → 1406, yığın +0,2–0,4 MB.
- `memory.mjs` b5a4916 ile bu dal: bütün satırlar aynı (yığın, GPU, RSS; fark ölçüm gürültüsü kadar).
