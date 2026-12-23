// /yerlestir/: the embed generator. Shows the code in a compu.tr editor (embed.js) and writes the
// two ways to put it in a page: the script with a <pre>, and an iframe whose address holds the code.
// "Deneyin" is where the embed is made: files written in its editor (added, renamed, deleted, hidden),
// and for a terminal its command, task, step buttons and expected result. The preview and both
// snippets are exactly that project. Terminal: a <div class="computr" data-mode="terminal">
// (embed/terminal; an iframe holds only the files and the command).
import { encodeShare, decodeShare, packHidden, cleanPath } from "/app/files.js";

const $ = (id) => document.getElementById(id);
// The page in Turkish or English (the buttons at the top; ?lang=, else the IDE's choice, else the
// browser's): the generator's texts, the samples, and which half of the page's text shows.
const S = {
  tr: {
    doc_title: "Sitenize yerleştirin - compu.tr",
    doc_desc: "Java ve C kodunu web sitenizde çalıştırılabilir bir editörle, komut satırı alıştırmalarını gerçek bir terminalle gösterin: bir satırlık betik ya da iframe ile, ücretsiz ve kurulumsuz.",
    g_title: "Deneyin", g_mode: "Tür", g_mode_editor: "Editör", g_mode_terminal: "Terminal", g_lang: "Dil", g_ui: "Arayüz",
    g_theme: "Tema", g_theme_auto: "Sayfaya uygun", g_theme_light: "Açık", g_theme_dark: "Koyu",
    g_file: "Dosya adı", g_cmd: "Hazır komut", g_task: "Görev", g_optional: "(isteğe bağlı)", g_files: "Dosyalar",
    g_files_hint: "Gizlediğiniz dosyalar derlenir ve çalışır ama sekmesi görünmez: okur yalnızca kendi yazacağı dosyayla uğraşır (yardımcı sınıflar, testleri çalıştıran <code>main</code>). Sayfaya paketlenmiş olarak yazılırlar.",
    g_expect: "Beklenen çıktı", g_expect_hint: "(isteğe bağlı: doğru komutun yazdırması gereken)",
    g_script: "Betikle", g_recommended: "(önerilen)",
    g_script_p: "Kodunuz sayfada <code>&lt;pre&gt;</code> olarak kalır: JavaScript çalışmasa da okunur, arama motorları ve ekran okuyucular görür. Betik onu çalışan bir editörle gösterir.",
    g_iframe: "iframe ile", g_iframe_p: "Betik eklenemeyen yerler için (bazı blog platformları, wiki'ler, LMS sayfaları). Kod, bağlantının içindedir.",
    g_frame_note: "Görev ve beklenen çıktı yalnızca betikle çalışır.",
    copy: "Kopyala", copied: "Kopyalandı", hidden: "gizli", shown: "sekmesi görünür",
    code_label: "Kod", file_label: "Dosyanın içeriği", expect_label: "Beklenen çıktı",
    g_preview: "Önizleme: okurlarınız bunu görecek",
    g_ai: "computrai komutu açık (tarayıcıda çalışan küçük dil modelleri; alıştırmalarda kapalı tutun)",
    syntax: "Sözdizimi hatası: kod burada eksik ya da bir parantez veya noktalı virgül eksik.", src_syntax: "sözdizimi", src_compiler: "derleyici",
    b_hint: "Dosyaları burada yazın: önizleme ve aşağıdaki kodlar tam olarak bunu sayfanıza koyar.",
    b_name: "Dosya adı", b_hidden: "Gizli (derlenir ve çalışır, sekmesi görünmez)", b_delete: "Sil", b_add: "+ Dosya", b_add_title: "Yeni dosya ekle",
    b_bad_name: "Geçersiz dosya adı", b_taken: "Bu adda bir dosya var", b_steps: "Adım düğmeleri", b_step_label: "Etiket", b_step_cmd: "Komut",
    b_step_add: "+ Adım", b_step_remove: "Adımı kaldır", b_expect: "Beklenen sonuç", b_expect_none: "Yok", b_expect_out: "Bir komutun çıktısı",
    b_access: "Okuyabilen komutlar", b_access_title: "Boş: hiçbir komut okuyamaz (yalnızca gcc ve java kullanır). Örnek: wc grep sort; ./* öğrencinin programları. İçeriği yazdıran bir komut (cat, sort) içeriği gösterir.",
    b_expect_file: "Bir dosyanın içeriği", b_last_shown: "En az bir dosya görünür kalmalı: okur kodu onun sekmesinde yazar.",
    b_all_hidden: "Bütün dosyalar gizli: terminalde hiç dosya görünmez, okur kodunu kendisi yazar; gcc gizli dosyaları kendiliğinden bağlar.", new_java: "Yeni", new_c: "yeni", new_txt: "dosya", hidden_tab: "gizli",
  },
  en: {
    doc_title: "Embed in your site - compu.tr",
    doc_desc: "Show Java and C code in your site with an editor that runs it, and command-line exercises with a real terminal: one line of script or an iframe, free, nothing to install.",
    g_title: "Try it", g_mode: "Kind", g_mode_editor: "Editor", g_mode_terminal: "Terminal", g_lang: "Language", g_ui: "Interface",
    g_theme: "Theme", g_theme_auto: "Like the page", g_theme_light: "Light", g_theme_dark: "Dark",
    g_file: "File name", g_cmd: "Prepared command", g_task: "Task", g_optional: "(optional)", g_files: "Files",
    g_files_hint: "Files you hide are compiled and run but have no tab: readers work only on the file they write (helper classes, a <code>main</code> that runs the tests). They are written into the page packed.",
    g_expect: "Expected output", g_expect_hint: "(optional: what the right command prints)",
    g_script: "With the script", g_recommended: "(recommended)",
    g_script_p: "Your code stays in the page as a <code>&lt;pre&gt;</code>: readable without JavaScript, and by search engines and screen readers. The script shows it in an editor that runs it.",
    g_iframe: "With an iframe", g_iframe_p: "For places where scripts are not allowed (some blog platforms, wikis, LMS pages). The code is inside the link.",
    g_frame_note: "The task and the expected output work only with the script.",
    copy: "Copy", copied: "Copied", hidden: "hidden", shown: "tab shown",
    code_label: "Code", file_label: "The file's text", expect_label: "Expected output",
    g_preview: "Preview: what your readers will see",
    g_ai: "The computrai command is on (small language models in the browser; keep it off for exercises)",
    syntax: "Syntax error: the code is not complete here, or a bracket or semicolon is missing.", src_syntax: "syntax", src_compiler: "compiler",
    b_hint: "Write the files here: the preview and the code below put exactly this into your page.",
    b_name: "File name", b_hidden: "Hidden (compiled and run, no tab)", b_delete: "Delete", b_add: "+ File", b_add_title: "Add a file",
    b_bad_name: "Not a valid file name", b_taken: "There is a file with this name", b_steps: "Step buttons", b_step_label: "Label", b_step_cmd: "Command",
    b_step_add: "+ Step", b_step_remove: "Remove the step", b_expect: "Expected result", b_expect_none: "None", b_expect_out: "A command's output",
    b_access: "Commands that may read it", b_access_title: "Empty: no command may read it (only gcc and java use it). E.g. wc grep sort; ./* the student's programs. A command that prints the content (cat, sort) shows it.",
    b_expect_file: "A file's text", b_last_shown: "At least one file stays in view: the reader writes the code in its tab.",
    b_all_hidden: "Every file is hidden: the terminal shows none, the reader writes the code; gcc links the hidden files in itself.", new_java: "New", new_c: "new", new_txt: "file", hidden_tab: "hidden",
  },
};
const SAMPLES = {
  tr: {
    java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("Adınız: ");
        String ad = sc.nextLine();
        System.out.println("Merhaba, " + ad + "!");
    }
}`,
    c: `#include <stdio.h>

int main(void) {
    char ad[50];
    printf("Adınız: ");
    if (scanf("%49s", ad) == 1) printf("Merhaba, %s!\\n", ad);
    return 0;
}`,
    term: "elma\narmut\nelma\nkiraz\nelma\narmut", file: "notlar.txt", cmd: "sort notlar.txt | uniq -c | sort -rn",
    task: "Her meyvenin kaç kez geçtiğini, en çok geçen başta olacak şekilde yazdırın.", expect: "      3 elma\n      2 armut\n      1 kiraz",
  },
  en: {
    java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("Your name: ");
        String name = sc.nextLine();
        System.out.println("Hello, " + name + "!");
    }
}`,
    c: `#include <stdio.h>

int main(void) {
    char name[50];
    printf("Your name: ");
    if (scanf("%49s", name) == 1) printf("Hello, %s!\\n", name);
    return 0;
}`,
    term: "apple\npear\napple\ncherry\napple\npear", file: "notes.txt", cmd: "sort notes.txt | uniq -c | sort -rn",
    task: "Print how many times each fruit appears, the most frequent first.", expect: "      3 apple\n      2 pear\n      1 cherry",
  },
};
let L = document.documentElement.lang === "en" ? "en" : "tr";
const T = (k) => S[L][k];
const sample = (k) => SAMPLES[L][k];
// a field the reader has not changed: it still holds a sample (of either language)
const isSample = (k, v) => Object.values(SAMPLES).some(x => x[k].trim() === String(v).trim());
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (s) => esc(s).replace(/"/g, "&quot;");
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };

function fileName(lang, code) {
  if (lang === "c") return "main.c";
  const m = /\bpublic\s+(?:final\s+|abstract\s+)*(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/.exec(code) || /\b(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/.exec(code);
  return (m ? m[1] : "Main") + ".java";
}

// ---------- the project being made ----------
// files: path -> text (in order); hidden: paths with no tab in the embed; pristine: still a sample
const proj = { files: {}, hidden: new Set(), access: {}, active: null, name: "", release: null, pristine: true };
let steps = [];             // [{label, cmd}]: the terminal's step buttons
const mode = () => $("genMode").value;
const terminal = () => mode() === "terminal";
function sampleProject() {
  const files = {};
  if (terminal()) files[sample("file")] = sample("term") + "\n";
  else { const code = sample($("genLang").value) + "\n"; files[fileName($("genLang").value, code)] = code; }
  Object.assign(proj, { files, hidden: new Set(), access: {}, active: Object.keys(files)[0] || null, pristine: true });
}
const paths = () => Object.keys(proj.files);
// the files with a tab, and the hidden ones that count. An editor keeps at least one tab (if every
// file were hidden, none would be); a terminal may hide them all (the reader writes the code there,
// and gcc links the hidden files in).
const shown = () => { const v = paths().filter(p => !proj.hidden.has(p)); return v.length || terminal() ? v : paths(); };
const hiddenList = () => (shown().length === paths().length ? [] : paths().filter(p => proj.hidden.has(p)));
// the commands that may read each hidden file, in a terminal: {path: [patterns]}
const accessOf = (hidden) => (terminal() ? Object.fromEntries(hidden.filter(p => proj.access[p]?.trim()).map(p => [p, proj.access[p].trim().split(/[\s,]+/)])) : {});
const packOf = async (hidden) => (hidden.length ? packHidden(Object.fromEntries(hidden.map(p => [p, proj.files[p]])), accessOf(hidden)) : "");

// ---------- the editor: tabs, the file's name, hidden, delete ----------
let cm = null, cmPath = null;
const codeLang = (p) => (/\.(c|h)$/i.test(p) ? "c" : /\.java$/i.test(p) ? "java" : null);
function renderTabs() {
  const box = $("bTabs");
  box.textContent = "";
  for (const p of paths()) {
    const b = el("button", { type: "button", className: "b-tab" + (proj.hidden.has(p) ? " hid" : ""), textContent: p, title: p });
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(p === proj.active));
    if (proj.hidden.has(p)) b.append(el("small", { textContent: " · " + T("hidden_tab") }));
    b.onclick = () => select(p);
    box.append(b);
  }
  const add = el("button", { type: "button", className: "b-add", textContent: T("b_add"), title: T("b_add_title") });
  add.onclick = addFile;
  box.append(add);
  const has = !!proj.active;
  $("bFile").hidden = !has;
  if (has) {
    if (document.activeElement !== $("bName")) $("bName").value = proj.active;
    $("bHidden").checked = proj.hidden.has(proj.active);
    // a hidden file in a terminal: the commands that may still read it
    $("bAccessBox").hidden = !(terminal() && proj.hidden.has(proj.active));
    $("bAccessBox").title = T("b_access_title");
    if (document.activeElement !== $("bAccess")) $("bAccess").value = proj.access[proj.active] || "";
    // an editor's last file in view stays in view
    const last = !terminal() && !proj.hidden.has(proj.active) && paths().filter(p => !proj.hidden.has(p)).length === 1;
    $("bHidden").disabled = last;
    $("bHidden").closest("label").title = last ? T("b_last_shown") : "";
    $("bNote").textContent = last && paths().length > 1 ? T("b_last_shown") : terminal() && paths().length && paths().every(p => proj.hidden.has(p)) ? T("b_all_hidden") : "";
    $("bDelete").disabled = !terminal() && paths().length < 2;
  }
}
async function showFile() {
  const p = proj.active;
  if (!p) { $("bEd").hidden = true; $("bTxt").hidden = true; return; }
  const lang = codeLang(p), text = proj.files[p];
  if (lang) {
    if (!cm) {
      const { createEditor } = await import("/runtime/vendor/editor/editor.js");
      if (cm) return showFile();
      cm = createEditor($("bEd"), {
        doc: text, language: lang, getFiles: () => proj.files, ariaLabel: T("code_label"),
        labels: { syntax: T("syntax"), syntaxSource: T("src_syntax"), compilerSource: T("src_compiler") },
        libraryUrls: { java: "/runtime/vendor/teavm/compile-classlib-teavm.bin", c: "/runtime/vendor/xcc/sysroot.bin" },
        onChange: (v) => { if (cmPath && cmPath in proj.files) { proj.files[cmPath] = v; edited(); } },
      });
    } else if (cmPath !== p || cm.getValue() !== text) cm.setValue(text, lang);
    cmPath = p;
    $("bEd").hidden = false; $("bTxt").hidden = true;
  } else {
    cmPath = null;
    if ($("bTxt").value !== text) $("bTxt").value = text;
    $("bTxt").setAttribute("aria-label", `${T("file_label")}: ${p}`);
    $("bTxt").hidden = false; $("bEd").hidden = true;
  }
}
function select(p) { proj.active = p; $("bErr").textContent = ""; renderTabs(); showFile(); }
$("bTxt").addEventListener("input", () => { if (proj.active) { proj.files[proj.active] = $("bTxt").value; edited(); } });
$("bTxt").addEventListener("keydown", (e) => { if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); document.execCommand("insertText", false, "    "); } });
function edited() { proj.pristine = false; later(); }
// a new file: a class in Java, a .c in C, a text file in a terminal (its name is then selected to change)
function addFile() {
  const lang = $("genLang").value;
  const [base, ext] = terminal() ? [T("new_txt"), ".txt"] : lang === "c" ? [T("new_c"), ".c"] : [T("new_java"), ".java"];
  let name = base + ext;
  for (let i = 2; name in proj.files; i++) name = base + i + ext;
  const cls = name.replace(/\.java$/, "");
  proj.files[name] = ext === ".java" ? `public class ${cls} {\n}\n` : ext === ".c" ? "" : "";
  proj.active = name;
  edited(); renderTabs(); showFile();
  $("bName").focus(); $("bName").select();
}
function renameTo(raw) {
  const from = proj.active, to = cleanPath(raw);
  $("bErr").textContent = "";
  if (!from || to === from) { $("bName").value = from || ""; return; }
  if (!to) { $("bErr").textContent = T("b_bad_name"); return; }
  if (to in proj.files) { $("bErr").textContent = T("b_taken"); return; }
  // the same order, the new name in the old one's place
  proj.files = Object.fromEntries(Object.entries(proj.files).map(([p, t]) => [p === from ? to : p, t]));
  if (proj.hidden.delete(from)) proj.hidden.add(to);
  if (from in proj.access) { proj.access[to] = proj.access[from]; delete proj.access[from]; }
  if (cmPath === from) cmPath = to;
  proj.active = to;
  edited(); renderTabs(); showFile();
}
$("bName").addEventListener("change", () => renameTo($("bName").value));
$("bName").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); renameTo($("bName").value); } else if (e.key === "Escape") { $("bName").value = proj.active || ""; $("bErr").textContent = ""; } });
$("bHidden").addEventListener("change", () => {
  if (!proj.active) return;
  if ($("bHidden").checked) proj.hidden.add(proj.active); else proj.hidden.delete(proj.active);
  edited(); renderTabs();
});
$("bAccess").addEventListener("input", () => { if (proj.active) { proj.access[proj.active] = $("bAccess").value; edited(); } });
$("bDelete").addEventListener("click", () => {
  const p = proj.active;
  if (!p || (!terminal() && paths().length < 2)) return;
  const i = paths().indexOf(p);
  delete proj.files[p];
  proj.hidden.delete(p);
  delete proj.access[p];
  proj.active = paths()[Math.min(i, paths().length - 1)] || null;
  edited(); renderTabs(); showFile();
});

// ---------- the terminal's command, task, steps and expected result ----------
function renderSteps() {
  const box = $("bSteps");
  box.textContent = "";
  steps.forEach((st, i) => {
    const label = el("input", { type: "text", value: st.label, placeholder: T("b_step_label"), spellcheck: false });
    const cmd = el("input", { type: "text", value: st.cmd, placeholder: T("b_step_cmd"), spellcheck: false, className: "mono" });
    label.setAttribute("aria-label", `${T("b_step_label")} ${i + 1}`); cmd.setAttribute("aria-label", `${T("b_step_cmd")} ${i + 1}`);
    label.oninput = () => { st.label = label.value; later(); };
    cmd.oninput = () => { st.cmd = cmd.value; later(); };
    const rm = el("button", { type: "button", textContent: "×", title: T("b_step_remove") });
    rm.setAttribute("aria-label", T("b_step_remove"));
    rm.onclick = () => { steps.splice(i, 1); renderSteps(); update(); };
    box.append(el("div", { className: "b-step" }, label, cmd, rm));
  });
}
$("bStepAdd").addEventListener("click", () => { steps.push({ label: "", cmd: "" }); renderSteps(); $("bSteps").lastChild?.querySelector("input")?.focus(); });
function expectKind() {
  const k = $("bExpectKind").value;
  $("bExpectFileBox").hidden = k !== "file";
  $("genExpect").hidden = !k;
}
$("bExpectKind").addEventListener("change", () => { expectKind(); update(); });

// ---------- the snippets and the preview ----------
async function update() {
  if (terminal()) return updateTerminal();
  const lang = $("genLang").value, ui = $("genUi").value, theme = $("genTheme").value;
  const files = proj.files, all = paths(), hidden = hiddenList(), visible = all.filter(p => !hidden.includes(p));
  const pack = await packOf(hidden);
  const release = lang === "java" ? proj.release : null;
  const opts = `data-lang="${lang}"${ui !== "tr" ? ` data-ui="${ui}"` : ""}${theme ? ` data-theme="${theme}"` : ""}${release ? ` data-release="${release}"` : ""}${proj.name ? ` data-title="${attr(proj.name)}"` : ""}`;
  const body = (p) => esc(files[p].replace(/\s+$/, ""));
  // one file whose name the embed would give it anyway: a plain <pre>; else a <div> of files
  const single = all.length === 1 && fileName(lang, files[all[0]]) === all[0];
  $("snipJs").textContent = `<script src="https://ide.compu.tr/embed.js" async></script>\n\n` + (single
    ? `<pre class="computr" ${opts}><code>${body(all[0])}</code></pre>`
    : `<div class="computr" ${opts}${pack ? ` data-hidden-pack="${pack}"` : ""}>\n${visible.map(p => `<pre data-file="${attr(p)}">${body(p)}</pre>`).join("\n")}\n</div>`);
  const active = visible.includes(proj.active) ? proj.active : visible[0];
  const data = await encodeShare({ name: proj.name, files, active, lang, release, hidden });
  const q = `lang=${lang}&ui=${ui}${theme ? `&theme=${theme}` : ""}${release ? `&release=${release}` : ""}`;
  const lines = Math.max(1, ...visible.map(p => files[p].split("\n").length));
  const h = Math.round(Math.min(520, Math.max(150, 51 + lines * 19.5))) + 220;
  $("snipFrame").textContent = `<iframe src="https://ide.compu.tr/embed/?${q}#p=${data}" title="${attr((ui === "tr" ? "Kod düzenleyici: " : "Code editor: ") + visible.join(", "))}" loading="lazy" allow="cross-origin-isolated; clipboard-write" style="width:100%;height:${h}px;border:1px solid #8884;border-radius:6px"></iframe>`;
  $("frameNote").hidden = true;
  const block = el(single ? "pre" : "div", { className: "computr" });
  block.dataset.lang = lang; block.dataset.ui = ui; if (theme) block.dataset.theme = theme; if (release) block.dataset.release = release;
  if (proj.name) block.dataset.title = proj.name;
  if (single) block.textContent = files[all[0]];
  else for (const p of visible) { const pre = el("pre", { textContent: files[p] }); pre.dataset.file = p; block.append(pre); }
  if (pack && !single) block.dataset.hiddenPack = pack;
  mountPreview(block);
}
async function updateTerminal() {
  const ui = $("genUi").value, theme = $("genTheme").value;
  const cmd = $("genCmd").value.trim(), task = $("genTask").value.trim();
  const kind = $("bExpectKind").value, expect = $("genExpect").value.replace(/\s+$/, "");
  const expectFile = kind === "file" ? cleanPath($("bExpectFile").value) : null;
  const files = proj.files, all = paths(), hidden = hiddenList(), visible = all.filter(p => !hidden.includes(p));
  const pack = await packOf(hidden);
  const st = steps.filter(x => x.cmd.trim());
  const ai = $("genAi").checked;
  const opts = ` data-mode="terminal"${ai ? ` data-ai="true"` : ""}${ui !== "tr" ? ` data-ui="${ui}"` : ""}${theme ? ` data-theme="${theme}"` : ""}${cmd ? ` data-cmd="${attr(cmd)}"` : ""}${task ? ` data-task="${attr(task)}"` : ""}${proj.name ? ` data-title="${attr(proj.name)}"` : ""}`;
  const parts = visible.map(p => `<pre data-file="${attr(p)}">${esc(files[p].replace(/\s+$/, ""))}</pre>`);
  for (const x of st) parts.push(`<pre data-step="${attr(x.label.trim())}">${esc(x.cmd.trim())}</pre>`);
  if (kind === "out" && expect) parts.push(`<pre data-expect>${esc(expect)}</pre>`);
  if (expectFile && expect) parts.push(`<pre data-expect-file="${attr(expectFile)}">${esc(expect)}</pre>`);
  $("snipJs").textContent = `<script src="https://ide.compu.tr/embed.js" async></script>\n\n<div class="computr"${opts}${pack ? ` data-hidden-pack="${pack}"` : ""}>\n${parts.join("\n")}${parts.length ? "\n" : ""}</div>`;
  const data = await encodeShare({ name: proj.name, files, active: visible[0] || "", lang: "c", hidden, access: accessOf(hidden) });
  const q = `ui=${ui}${theme ? `&theme=${theme}` : ""}${cmd ? `&cmd=${encodeURIComponent(cmd)}` : ""}${ai ? "&ai=1" : ""}`;
  const code = visible.some(p => /\.(c|h|sh|java)$/i.test(p));
  const lines = Math.max(1, ...visible.map(p => files[p].split("\n").length));
  const h = code ? Math.round(35 + Math.min(320, Math.max(110, 16 + lines * 19.5)) + 230) : 340;
  $("snipFrame").textContent = `<iframe src="https://ide.compu.tr/embed/terminal?${q}#p=${data}" title="Terminal${visible.length ? ": " + attr(visible.join(", ")) : ""}" loading="lazy" allow="cross-origin-isolated; clipboard-write" style="width:100%;height:${h}px;border:1px solid #8884;border-radius:6px"></iframe>`;
  $("frameNote").hidden = !(task || st.length || (kind && expect));
  const block = el("div", { className: "computr" });
  block.dataset.mode = "terminal"; block.dataset.ui = ui; if (theme) block.dataset.theme = theme;
  if (ai) block.dataset.ai = "true";
  if (cmd) block.dataset.cmd = cmd;
  if (task) block.dataset.task = task;
  for (const p of visible) { const pre = el("pre", { textContent: files[p] }); pre.dataset.file = p; block.append(pre); }
  for (const x of st) { const pre = el("pre", { textContent: x.cmd.trim() }); pre.dataset.step = x.label.trim(); block.append(pre); }
  if (kind === "out" && expect) { const pre = el("pre", { textContent: expect }); pre.setAttribute("data-expect", ""); block.append(pre); }
  if (expectFile && expect) { const pre = el("pre", { textContent: expect }); pre.dataset.expectFile = expectFile; block.append(pre); }
  if (pack) block.dataset.hiddenPack = pack;
  mountPreview(block);
}
// the preview: a new block each time, as on a page (the old frame goes)
function mountPreview(block) {
  $("genPreview").replaceChildren(block);
  window.computr?.mount(block);
}
let timer = 0;
const later = () => { clearTimeout(timer); timer = setTimeout(update, 700); };

// ---------- the choices ----------
let lastMode = "editor";
function setMode() {
  const term = terminal();
  if (proj.pristine) { sampleProject(); }
  // from a terminal with every file hidden to an editor: the file in view comes back into view
  if (!term && paths().length && paths().every(p => proj.hidden.has(p))) proj.hidden.delete(proj.active || paths()[0]);
  lastMode = mode();
  $("genTerm").hidden = !term;
  $("genLang").closest("label").hidden = term;
  if (term && !$("bExpectKind").value && !$("genExpect").value && isSample("cmd", $("genCmd").value)) { $("bExpectKind").value = "out"; $("genExpect").value = sample("expect"); }
  expectKind();
  renderTabs(); showFile();
}
$("genMode").addEventListener("change", () => { setMode(); update(); });
for (const id of ["genCmd", "genTask", "genExpect", "bExpectFile"]) $(id).addEventListener("input", () => later());
$("genAi").addEventListener("change", update);
$("genLang").addEventListener("change", () => {
  if (proj.pristine) { sampleProject(); renderTabs(); showFile(); }
  else if (cm && cmPath) cm.setValue(proj.files[cmPath], codeLang(cmPath));
  update();
});
let uiChosen = false;      // the embed's interface follows the page's language until chosen
$("genUi").addEventListener("change", () => { uiChosen = true; update(); });
$("genTheme").addEventListener("change", update);
for (const b of document.querySelectorAll("[data-copy]")) {
  b.addEventListener("click", async () => {
    const text = $(b.dataset.copy).textContent;
    try { await navigator.clipboard.writeText(text); } catch { const r = document.createRange(); r.selectNodeContents($(b.dataset.copy)); getSelection().removeAllRanges(); getSelection().addRange(r); document.execCommand("copy"); }
    b.textContent = T("copied"); setTimeout(() => { b.textContent = T("copy"); }, 1500);
  });
}
for (const [id, k] of [["genCmd", "cmd"], ["genTask", "task"]]) $(id).value = sample(k);
sampleProject();
// a project from compu.tr's Share dialog (/yerlestir/#p=...): its files, hidden ones included
const m = /^#p=([A-Za-z0-9_-]+)$/.exec(location.hash);
if (m) {
  try {
    const s = await decodeShare(m[1]);
    $("genLang").value = s.lang;
    Object.assign(proj, { files: s.files, hidden: new Set(s.hidden || []), access: Object.fromEntries(Object.entries(s.access || {}).map(([p, l]) => [p, l.join(" ")])), active: s.active in s.files ? s.active : Object.keys(s.files)[0], name: s.name, release: s.release, pristine: false });
  } catch { /* the sample stays */ }
}

// ---------- the page's language ----------
function applyLang(l, first = false) {
  const was = L;
  L = l;
  document.documentElement.lang = l;
  document.title = T("doc_title");
  document.querySelector('meta[name="description"]')?.setAttribute("content", T("doc_desc"));
  for (const n of document.querySelectorAll("[data-i18n]")) n.textContent = T(n.dataset.i18n);
  for (const n of document.querySelectorAll("[data-i18n-html]")) n.innerHTML = T(n.dataset.i18nHtml);
  for (const b of document.querySelectorAll("[data-page-lang]")) b.setAttribute("aria-pressed", String(b.dataset.pageLang === l));
  $("genExpect").setAttribute("aria-label", T("expect_label"));
  if (!uiChosen) $("genUi").value = l;
  if (first) return;
  // what the author has not changed, in the new language
  if (proj.pristine) sampleProject();
  for (const [id, k] of [["genCmd", "cmd"], ["genTask", "task"], ["genExpect", "expect"]]) if (isSample(k, $(id).value)) $(id).value = sample(k);
  try { localStorage.setItem("computr:ui-lang", l); } catch { }
  const q = new URLSearchParams(location.search);
  q.set("lang", l);
  history.replaceState(null, "", location.pathname + "?" + q + location.hash.replace(/^#(en|terminal(-en)?)$/, ""));
  if (was !== l) {
    if (cm) { cm.view.destroy(); cm = null; cmPath = null; $("bEd").textContent = ""; }
    renderTabs(); renderSteps(); showFile(); update();
  }
}
for (const b of document.querySelectorAll("[data-page-lang]")) b.addEventListener("click", () => applyLang(b.dataset.pageLang));
applyLang(L, true);
// /yerlestir/?mode=terminal: the generator starts with a terminal
if (new URLSearchParams(location.search).get("mode") === "terminal") $("genMode").value = "terminal";
setMode();
update();
