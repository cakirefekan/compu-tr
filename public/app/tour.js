// compu.tr IDE: a tour of the page, step by step. Each step lights up a part of the page and says
// what it does and how to use it; İleri / Geri (or the arrow keys) move through it, Esc ends it.
// It opens from the menu bar (Kullanım kılavuzu) and is offered once, on the first visit.
// Usage (ide.js): startTour(ctx) with ctx = {ui(), ws(), narrow(), setView(v), showPanelTab(tab),
// setPanel(on), showSide(on), closePopup(), run(), panel() -> {on, tab}}

const S = {
  tr: {
    next: "İleri", back: "Geri", done: "Bitir", close: "Kılavuzu kapat", tryIt: "Dene", of: "{i} / {n}",
    offer_title: "compu.tr'ye hoş geldiniz",
    offer_text: "Sayfanın bölümlerini ve nasıl kullanıldıklarını adım adım gösteren kısa bir kullanım kılavuzu ister misiniz? İstediğiniz an kapatabilirsiniz; sonra üst menüdeki Kullanım kılavuzu düğmesinden yeniden açabilirsiniz.",
    offer_ok: "Kılavuzu başlat", offer_no: "Şimdi değil",
    steps: {
      intro: ["compu.tr", "Kurulum gerektirmeyen bir Java, C, Python ve SQL geliştirme ortamı: kodunuz kendi tarayıcınızda derlenir ve çalışır. Bu kılavuz sayfanın her bölümünü sırayla gösterir."],
      ws: ["Diller", "Java, C, Python ve SQL ayrı çalışma alanlarıdır; her birinin kendi projeleri, örnekleri ve ayarları vardır. Buradan birinden ötekine geçersiniz."],
      menus: ["Menüler", "Dosya: yeni proje, sınıf ya da dosya; zip olarak indirme ve yükleme. Düzen: geri al, bul, biçimlendir. Görünüm: paneller, diyagramlar, tema ve yazı tipi. Çalıştır: hangi main'in çalışacağı ve Java sürümü. Örnekler: hazır programlar. Yardım: kısayollar."],
      menus_narrow: ["Menü", "Bütün menüler burada: yeni proje ve dosyalar, zip olarak indirme ve yükleme, tema ve yazı tipi, diyagramlar, hazır örnekler, kısayollar ve arayüz dili."],
      files_java: ["Paketler ve sınıflar", "Projenin dosyaları. Bir dosyaya tıklayınca düzenleyicide açılır; sağ tıklayarak (telefonda basılı tutarak) yeniden adlandırabilir, silebilir ya da yeni sınıf ve paket ekleyebilirsiniz. Projeler tarayıcınızda saklanır."],
      files_c: ["Dosyalar", "Projenin .c ve .h dosyaları. Bir dosyaya tıklayınca düzenleyicide açılır; sağ tıklayarak (telefonda basılı tutarak) yeniden adlandırabilir, silebilir ya da yeni dosya ekleyebilirsiniz. Projeler tarayıcınızda saklanır."],
      files_narrow: ["Dosyalar", "Bu düğme projenin dosya listesini açar. Bir dosyaya dokununca düzenleyicide açılır. Projeler tarayıcınızda saklanır."],
      editor_java: ["Düzenleyici", "Yazdıklarınız kendiliğinden kaydedilir. Hatalı satırlar işaretlenir. Ctrl+Boşluk tamamlar; Ctrl (Mac'te Cmd) basılıyken bir isme tıklayınca tanımına gidersiniz, String gibi Java sınıflarında da kaynağı ya da belgesi açılır."],
      editor_c: ["Düzenleyici", "Yazdıklarınız kendiliğinden kaydedilir. Hatalı satırlar işaretlenir. Ctrl+Boşluk tamamlar; Ctrl (Mac'te Cmd) basılıyken bir isme tıklayınca tanımına gidersiniz."],
      editor_py: ["Düzenleyici", "Yazdıklarınız kendiliğinden kaydedilir. Hatalı satırlar işaretlenir. Ctrl+Boşluk tamamlar; bir ismin üzerinde durunca ne olduğu görünür. Ctrl (Mac'te Cmd) basılıyken bir isme tıklayınca tanımına gidersiniz; numpy gibi kütüphanelerde kaynağı açılır."],
      run: ["Çalıştır", "Programı derler ve çalıştırır (Ctrl+Enter, Mac'te Cmd+Enter). Yanındaki kare düğme çalışan programı durdurur. Denemek için Dene'ye basın."],
      target_java: ["Hangi main, hangi sürüm", "Projede birden çok main varsa hangisinin çalışacağını buradan seçersiniz. Java sürümünü de seçebilirsiniz: kodunuz o sürümün kurallarına göre derlenir."],
      target_c: ["Hangi main", "Projede birden çok main varsa hangisinin çalışacağını buradan seçersiniz."],
      console: ["Konsol", "Programın çıktısı burada görünür. Program girdi beklediğinde alttaki kutuya yazıp Enter'a basın; Ctrl+D girdiyi bitirir. Bir hatanın dosya ve satırına tıklayınca o satıra gidersiniz."],
      problems: ["Sorunlar", "Bütün dosyalardaki hatalar ve uyarılar bir arada. Birine tıklayınca o satıra gidersiniz."],
      terminal: ["Terminal", "Proje klasörünüzde çalışan Linux benzeri bir terminal: ls, cat, grep gibi komutlar, javac ve java, C için gcc, Python için python3. help bütün komutları listeler. computrai ile tarayıcınızda çalışan küçük bir dil modeline soru sorabilirsiniz."],
      terminal_touch: ["Terminal", "Proje klasörünüzde çalışan Linux benzeri bir terminal: ls, cat, grep gibi komutlar, javac ve java, C için gcc, Python için python3. help bütün komutları listeler. Telefonda klavyenin üstünde ok tuşları, Tab, Ctrl-C, Kopyala ve Yapıştır çıkar."],
      diagrams_java: ["Diyagramlar", "Kodunuzdan çizilir: sınıf diyagramı, akış şeması, sıra diyagramı, çağrı grafiği ve paket diyagramı. Akış şeması ve sıra diyagramı imlecin olduğu metodu gösterir."],
      diagrams_c: ["Diyagramlar", "Kodunuzdan çizilir: akış şeması, sıra diyagramı, çağrı grafiği ve daha fazlası. Akış şeması ve sıra diyagramı imlecin olduğu fonksiyonu gösterir."],
      outline: ["Anahat", "Açık dosyadaki sınıfların, metotların ve alanların listesi; birine tıklayınca oraya gidersiniz."],
      outline_c: ["Anahat", "Açık dosyadaki fonksiyonların ve yapıların listesi; birine tıklayınca oraya gidersiniz."],
      format: ["Biçimlendir", "Kodun girintisini ve boşluklarını düzenler (Shift+Alt+F, Mac'te Shift+Option+F)."],
      share: ["Paylaş", "Projenin dosyalarını taşıyan bir bağlantı oluşturur; bağlantıyı açan kişi kodun bir kopyasını görür. Kod bir sunucuya gönderilmez, bağlantının içindedir. Kendi sayfanıza yerleştirmek için: ide.compu.tr/yerlestir"],
      status: ["Durum çubuğu", "Derleyicinin durumu, hata ve uyarı sayısı, imlecin yeri ve girinti ayarı. Çoğuna tıklayarak ilgili ayarı değiştirebilirsiniz. Lisanslar da burada."],
      lang: ["Arayüz dili", "Türkçe ya da İngilizce. Derleyicinin hata mesajları da seçtiğiniz dilde gösterilir."],
      end: ["Hazırsınız", "Örnekler menüsünden hazır bir programı açabilir ya da kendi kodunuzu yazabilirsiniz. Kısayollar Yardım menüsünde. Bu kılavuzu üst menüdeki Kullanım kılavuzu düğmesinden yeniden açabilirsiniz."],
    },
  },
  en: {
    next: "Next", back: "Back", done: "Done", close: "Close the guide", tryIt: "Try it", of: "{i} / {n}",
    offer_title: "Welcome to compu.tr",
    offer_text: "Would you like a short guide that shows the parts of the page and how to use them, step by step? You can close it at any time, and open it again later from User guide in the menu bar.",
    offer_ok: "Start the guide", offer_no: "Not now",
    steps: {
      intro: ["compu.tr", "A Java, C, Python and SQL development environment with nothing to install: your code is compiled and run in your own browser. This guide shows each part of the page in turn."],
      ws: ["Languages", "Java, C, Python and SQL are separate workspaces, each with its own projects, examples and settings. Switch between them here."],
      menus: ["Menus", "File: a new project, class or file; download and upload as zip. Edit: undo, find, format. View: panels, diagrams, theme and font. Run: which main runs, and the Java version. Examples: ready-made programs. Help: shortcuts."],
      menus_narrow: ["Menu", "All the menus are here: new projects and files, zip download and upload, theme and font, diagrams, ready-made examples, shortcuts and the interface language."],
      files_java: ["Packages and classes", "The project's files. Click one to open it in the editor; right-click (on a phone, touch and hold) to rename or delete it, or to add a class or package. Projects are kept in your browser."],
      files_c: ["Files", "The project's .c and .h files. Click one to open it in the editor; right-click (on a phone, touch and hold) to rename or delete it, or to add a file. Projects are kept in your browser."],
      files_narrow: ["Files", "This button opens the project's file list. Touch a file to open it in the editor. Projects are kept in your browser."],
      editor_java: ["Editor", "What you type is saved by itself. Lines with errors are marked. Ctrl+Space completes; click a name with Ctrl (Cmd on a Mac) held to go to its definition, and on Java classes such as String to open their source or documentation."],
      editor_c: ["Editor", "What you type is saved by itself. Lines with errors are marked. Ctrl+Space completes; click a name with Ctrl (Cmd on a Mac) held to go to its definition."],
      editor_py: ["Editor", "What you type is saved by itself. Lines with errors are marked. Ctrl+Space completes; rest the pointer on a name to see what it is. Click a name with Ctrl (Cmd on a Mac) held to go to its definition; in libraries such as numpy, their source opens."],
      run: ["Run", "Compiles and runs the program (Ctrl+Enter, Cmd+Enter on a Mac). The square button next to it stops a running program. Press Try it to see it."],
      target_java: ["Which main, which version", "If the project has more than one main, choose here which one runs. You can choose the Java version too: your code is compiled by that version's rules."],
      target_c: ["Which main", "If the project has more than one main, choose here which one runs."],
      console: ["Console", "The program's output shows here. When the program waits for input, type it in the box below and press Enter; Ctrl+D ends the input. Click an error's file and line to go to that line."],
      problems: ["Problems", "Errors and warnings from all files in one list. Click one to go to its line."],
      terminal: ["Terminal", "A Linux-like terminal in your project's folder: commands such as ls, cat and grep, javac and java, gcc for C and python3 for Python. help lists every command. With computrai you can ask a small language model that runs in your browser."],
      terminal_touch: ["Terminal", "A Linux-like terminal in your project's folder: commands such as ls, cat and grep, javac and java, gcc for C and python3 for Python. help lists every command. On a phone, arrow keys, Tab, Ctrl-C, Copy and Paste show above the keyboard."],
      diagrams_java: ["Diagrams", "Drawn from your code: class diagram, flowchart, sequence diagram, call graph and package diagram. The flowchart and the sequence diagram show the method the cursor is in."],
      diagrams_c: ["Diagrams", "Drawn from your code: flowchart, sequence diagram, call graph and more. The flowchart and the sequence diagram show the function the cursor is in."],
      outline: ["Outline", "The classes, methods and fields of the open file; click one to go there."],
      outline_c: ["Outline", "The functions and structs of the open file; click one to go there."],
      format: ["Format", "Tidies the code's indentation and spacing (Shift+Alt+F, Shift+Option+F on a Mac)."],
      share: ["Share", "Makes a link that carries the project's files; whoever opens it gets a copy of the code. The code is not sent to a server: it is in the link. To put it in your own page: ide.compu.tr/yerlestir"],
      status: ["Status bar", "The compiler's state, the number of errors and warnings, the cursor's place and the indentation. Click most of them to change the setting. The licenses are here too."],
      lang: ["Interface language", "Turkish or English. The compiler's error messages are shown in the language you choose too."],
      end: ["You're ready", "Open a ready-made program from the Examples menu, or write your own. The shortcuts are in the Help menu. You can open this guide again from User guide in the menu bar."],
    },
  },
};

const $ = (s) => document.querySelector(s);
const shown = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden";
const touch = () => matchMedia("(pointer: coarse)").matches;

// the steps for the page as it is now: [key, element (or null: no light), prepare(ctx), try(ctx)?]
// (the bottom panel is always there: its steps bring it into view, on a phone too)
function steps(ctx) {
  const java = ctx.ws() === "java", n = ctx.narrow();
  const code = () => { ctx.showSide(false); if (n) ctx.setView("code"); };
  const panel = (tab) => () => { ctx.showSide(false); if (n) ctx.setView("output"); ctx.showPanelTab(tab); };
  const list = [
    ["intro", null, code],
    ["ws", ".top .seg.ws", code],
    [n ? "menus_narrow" : "menus", "#menubar", code],
    n ? ["files_narrow", "#filesBtn", code] : [java ? "files_java" : "files_c", "#side", code],
    [java ? "editor_java" : ctx.ws() === "py" ? "editor_py" : "editor_c", ".editor-wrap", code],
    ["run", "#runBtn", code, () => ctx.run()],
    [java ? "target_java" : "target_c", java && shown($("#javaVerBox")) ? ["label.run-target:not(.java-ver)", "#javaVerBox"] : "label.run-target:not(.java-ver)", code],
    ["console", "#panel", panel("console")],
    ["problems", "#panel", panel("problems")],
    [touch() ? "terminal_touch" : "terminal", "#panel", panel("terminal")],
    [java ? "diagrams_java" : "diagrams_c", "#tbUml", code],
    [java ? "outline" : "outline_c", "#tbOutline", code],
    ["format", "#formatBtn", code],
    ["share", "#shareBtn", code],
    ["status", ".statusbar", code],
    ["lang", "#uiLangSeg", code],
    ["end", null, code],
  ];
  // a part the page does not show now (a narrow screen hides some) is left out
  return list.filter(([, sel]) => !sel || sel === "#panel" || [].concat(sel).some((s) => shown($(s))));
}

let active = null;

export function startTour(ctx) {
  if (active) return;
  const T = S[ctx.ui()] || S.tr;
  ctx.closePopup();
  const before = ctx.panel();
  let list = steps(ctx), i = 0;

  const shade = document.createElement("div");
  shade.className = "tour-shade";
  const hole = document.createElement("div");
  hole.className = "tour-hole";
  const card = document.createElement("div");
  card.className = "tour-card";
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-labelledby", "tourTitle");
  card.innerHTML = `<div class="tour-top"><span class="tour-count"></span><button type="button" class="tour-x"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div>
<h2 id="tourTitle"></h2><p></p>
<div class="tour-btns"><button type="button" class="btn plain tour-back"></button><span class="grow"></span><button type="button" class="btn tour-try"></button><button type="button" class="btn primary tour-next"></button></div>`;
  const q = (s) => card.querySelector(s);
  q(".tour-x").title = T.close; q(".tour-x").setAttribute("aria-label", T.close);
  q(".tour-back").textContent = T.back; q(".tour-try").textContent = T.tryIt;
  document.body.append(shade, hole, card);

  function target() {
    const sel = list[i][1];
    if (!sel) return null;
    const els = [].concat(sel).map((s) => $(s)).filter(shown);
    if (!els.length) return null;
    const rs = els.map((e) => e.getBoundingClientRect());
    const r = { left: Math.min(...rs.map((x) => x.left)), top: Math.min(...rs.map((x) => x.top)), right: Math.max(...rs.map((x) => x.right)), bottom: Math.max(...rs.map((x) => x.bottom)) };
    return { ...r, width: r.right - r.left, height: r.bottom - r.top };
  }
  function place() {
    const r = target(), vw = innerWidth, vh = innerHeight, pad = 4, gap = 10;
    hole.hidden = !r;
    card.classList.toggle("center", !r);
    if (!r) { card.style.left = card.style.top = ""; return; }
    const hl = Math.max(2, r.left - pad), ht = Math.max(2, r.top - pad);
    Object.assign(hole.style, { left: hl + "px", top: ht + "px", width: Math.min(vw - 2, r.right + pad) - hl + "px", height: Math.min(vh - 2, r.bottom + pad) - ht + "px" });
    const cw = card.offsetWidth, ch = card.offsetHeight;
    const clampX = (x) => Math.min(Math.max(8, x), vw - cw - 8), clampY = (y) => Math.min(Math.max(8, y), vh - ch - 8);
    let top, left = clampX(r.left);
    if (vh - r.bottom - gap >= ch + 8) top = r.bottom + gap;                                   // below
    else if (r.top - gap >= ch + 8) top = r.top - gap - ch;                                    // above
    else if (vw - r.right - gap >= cw + 8) { left = r.right + gap; top = clampY(r.top); }     // beside
    else if (r.left - gap >= cw + 8) { left = r.left - gap - cw; top = clampY(r.top); }
    else top = Math.max(8, vh - ch - 12);                                                      // over it, at the bottom
    card.style.left = left + "px"; card.style.top = top + "px";
  }
  async function show(k) {
    i = Math.max(0, Math.min(list.length - 1, k));
    const [key, , prep, tryIt] = list[i];
    prep?.(ctx);
    const [title, text] = T.steps[key];
    q(".tour-count").textContent = T.of.replace("{i}", i + 1).replace("{n}", list.length);
    q("h2").textContent = title;
    q("p").textContent = text;
    q(".tour-back").hidden = i === 0;
    q(".tour-try").hidden = !tryIt;
    q(".tour-next").textContent = i === list.length - 1 ? T.done : T.next;
    // the page draws what prep opened before the light moves to it
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (!active) return;
    place();
    q(".tour-next").focus({ preventScroll: true });
  }
  function end() {
    if (!active) return;
    active = null;
    removeEventListener("resize", onResize);
    removeEventListener("keydown", onKey, true);
    shade.remove(); hole.remove(); card.remove();
    // the panel as it was before the tour
    if (before.on) ctx.showPanelTab(before.tab); else ctx.setPanel(false);
    if (ctx.narrow()) ctx.setView("code");
  }
  const onResize = () => { list = steps(ctx); show(Math.min(i, list.length - 1)); };
  function onKey(e) {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(); }
    else if (e.key === "ArrowRight" && !e.target.closest?.("input, textarea, .cm-editor")) { e.preventDefault(); next(); }
    else if (e.key === "ArrowLeft" && !e.target.closest?.("input, textarea, .cm-editor")) { e.preventDefault(); if (i > 0) show(i - 1); }
    else if (e.key === "Tab") {   // the focus stays in the card
      const bs = [...card.querySelectorAll("button")].filter((b) => !b.hidden);
      const k = bs.indexOf(document.activeElement);
      e.preventDefault();
      bs[(k + (e.shiftKey ? -1 : 1) + bs.length) % bs.length]?.focus();
    }
  }
  const next = () => (i === list.length - 1 ? end() : show(i + 1));
  q(".tour-next").addEventListener("click", next);
  q(".tour-back").addEventListener("click", () => show(i - 1));
  q(".tour-x").addEventListener("click", end);
  q(".tour-try").addEventListener("click", () => { const f = list[i][3]; end(); f?.(ctx); });
  addEventListener("resize", onResize);
  addEventListener("keydown", onKey, true);
  active = { end };
  show(0);
}

// the first visit: a question whether to take the tour (asked once)
export function offerTour(ctx, dialog) {
  const T = S[ctx.ui()] || S.tr;
  return dialog({ title: T.offer_title, text: T.offer_text, ok: T.offer_ok, cancelText: T.offer_no })
    .then((v) => { if (v !== null) startTour(ctx); });
}
