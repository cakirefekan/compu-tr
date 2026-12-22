// /yerlestir/: the embed generator. Shows the code in a compu.tr editor (embed.js) and writes the
// two ways to put it in a page: the script with a <pre>, and an iframe whose address holds the code.
// Terminal mode: a file (its name and text), a command at the prompt, a task and the expected output
// make a <div class="computr" data-mode="terminal"> (embed/terminal; an iframe holds only the files
// and the command).
import { encodeShare, decodeShare, packHidden } from "/app/files.js";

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

function fileName(lang, code) {
  if (lang === "c") return "main.c";
  const m = /\bpublic\s+(?:final\s+|abstract\s+)*(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/.exec(code) || /\b(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/.exec(code);
  return (m ? m[1] : "Main") + ".java";
}

let timer = 0, lastLang = "java", lastMode = "editor";
let shared = null;          // {name, files, active, lang, release, hidden} from #p= (several files), else null
const hiddenSet = new Set(); // the shared project's files with no tab (packed into data-hidden-pack)
// the hidden files packed into one attribute: the page's source shows no code for them
const packOf = async (files, hidden) => (hidden.length ? packHidden(Object.fromEntries(hidden.map(p => [p, files[p]]))) : "");
// the list of a shared project's files, each with "hidden" (no tab in the embed)
function renderFiles() {
  const list = $("genFileList");
  list.textContent = "";
  $("genFiles").hidden = !shared;
  if (!shared) return;
  for (const p of Object.keys(shared.files)) {
    const box = document.createElement("input");
    box.type = "checkbox"; box.checked = hiddenSet.has(p);
    box.addEventListener("change", () => { if (box.checked) hiddenSet.add(p); else hiddenSet.delete(p); vis.textContent = box.checked ? T("hidden") : T("shown"); update(); });
    const name = document.createElement("code"); name.textContent = p;
    const vis = document.createElement("span"); vis.className = "vis"; vis.textContent = box.checked ? T("hidden") : T("shown");
    const label = document.createElement("label");
    label.append(box, name, vis);
    list.append(label);
  }
}
// the files with a tab: all, if every one is hidden
const shownOf = (paths) => { const v = paths.filter(p => !hiddenSet.has(p)); return v.length ? v : paths; };
const hiddenOf = (paths) => (shownOf(paths).length === paths.length ? [] : paths.filter(p => hiddenSet.has(p)));
async function update() {
  if ($("genMode").value === "terminal") return updateTerminal();
  const lang = shared ? shared.lang : $("genLang").value, ui = $("genUi").value, theme = $("genTheme").value;
  let files, name;
  if (shared) { files = shared.files; name = shownOf(Object.keys(files)).includes(shared.active) ? shared.active : shownOf(Object.keys(files))[0]; }
  else { const code = $("genCode").value.replace(/\s+$/, "") + "\n"; name = fileName(lang, code); files = { [name]: code }; }
  const paths = Object.keys(files), several = paths.length > 1;
  const hidden = hiddenOf(paths);
  const pack = await packOf(files, hidden);
  const release = lang === "java" && shared?.release ? shared.release : null;
  const opts = `data-lang="${lang}"${ui !== "tr" ? ` data-ui="${ui}"` : ""}${theme ? ` data-theme="${theme}"` : ""}${release ? ` data-release="${release}"` : ""}${shared?.name ? ` data-title="${attr(shared.name)}"` : ""}`;
  const body = (p) => esc(files[p].replace(/\s+$/, ""));
  $("snipJs").textContent = `<script src="https://compu.tr/embed.js" async></script>\n\n` + (several
    ? `<div class="computr" ${opts}${pack ? ` data-hidden-pack="${pack}"` : ""}>\n${paths.filter(p => !hidden.includes(p)).map(p => `<pre data-file="${attr(p)}">${body(p)}</pre>`).join("\n")}\n</div>`
    : `<pre class="computr" ${opts}><code>${body(name)}</code></pre>`);
  const data = await encodeShare({ name: shared?.name || "", files, active: name, lang, release, hidden });
  const q = `lang=${lang}&ui=${ui}${theme ? `&theme=${theme}` : ""}${release ? `&release=${release}` : ""}`;
  const lines = Math.max(...shownOf(paths).map(p => files[p].split("\n").length));
  const h = Math.round(Math.min(520, Math.max(150, 51 + lines * 19.5))) + 220;
  $("snipFrame").textContent = `<iframe src="https://compu.tr/embed/?${q}#p=${data}" title="${attr((ui === "tr" ? "Kod düzenleyici: " : "Code editor: ") + paths.join(", "))}" loading="lazy" allow="cross-origin-isolated; clipboard-write" style="width:100%;height:${h}px;border:1px solid #8884;border-radius:6px"></iframe>`;
  // the preview: a new block each time, as on a page
  const block = document.createElement(several ? "div" : "pre");
  block.className = "computr";
  block.dataset.lang = lang; block.dataset.ui = ui; if (theme) block.dataset.theme = theme; if (release) block.dataset.release = release;
  if (shared?.name) block.dataset.title = shared.name;
  if (several) for (const p of paths.filter(x => !hidden.includes(x))) { const pre = document.createElement("pre"); pre.dataset.file = p; pre.textContent = files[p]; block.append(pre); }
  if (pack) block.dataset.hiddenPack = pack;
  else block.textContent = files[name];
  $("genPreview").replaceChildren(block);
  window.computr?.mount(block);
}
// ---------- terminal ----------
async function updateTerminal() {
  const ui = $("genUi").value, theme = $("genTheme").value;
  const cmd = $("genCmd").value.trim(), task = $("genTask").value.trim();
  const expect = $("genExpect").value.replace(/\s+$/, "");
  let files = {};
  if (shared) files = shared.files;
  else {
    const name = $("genFile").value.trim().replace(/^\/+/, "");
    if (name) files[name] = $("genCode").value.replace(/\s+$/, "") + "\n";
  }
  const paths = Object.keys(files);
  const opts = ` data-mode="terminal"${ui !== "tr" ? ` data-ui="${ui}"` : ""}${theme ? ` data-theme="${theme}"` : ""}${cmd ? ` data-cmd="${attr(cmd)}"` : ""}${task ? ` data-task="${attr(task)}"` : ""}${shared?.name ? ` data-title="${attr(shared.name)}"` : ""}`;
  const hidden = shared ? hiddenOf(paths) : [];
  const pack = await packOf(files, hidden);
  const parts = paths.filter(p => !hidden.includes(p)).map(p => `<pre data-file="${attr(p)}">${esc(files[p].replace(/\s+$/, ""))}</pre>`);
  if (expect) parts.push(`<pre data-expect>${esc(expect)}</pre>`);
  $("snipJs").textContent = `<script src="https://compu.tr/embed.js" async></script>\n\n<div class="computr"${opts}${pack ? ` data-hidden-pack="${pack}"` : ""}>\n${parts.join("\n")}${parts.length ? "\n" : ""}</div>`;
  const data = await encodeShare({ name: shared?.name || "", files, active: shownOf(paths)[0] || "", lang: shared?.lang || "c", hidden });
  const q = `ui=${ui}${theme ? `&theme=${theme}` : ""}${cmd ? `&cmd=${encodeURIComponent(cmd)}` : ""}`;
  const code = shownOf(paths).some(p => /\.(c|h|sh|java)$/i.test(p));
  const lines = Math.max(1, ...shownOf(paths).map(p => files[p].split("\n").length));
  const h = code ? Math.round(35 + Math.min(320, Math.max(110, 16 + lines * 19.5)) + 230) : 340;
  $("snipFrame").textContent = `<iframe src="https://compu.tr/embed/terminal?${q}#p=${data}" title="Terminal${paths.length ? ": " + attr(paths.join(", ")) : ""}" loading="lazy" allow="cross-origin-isolated; clipboard-write" style="width:100%;height:${h}px;border:1px solid #8884;border-radius:6px"></iframe>`;
  $("frameNote").hidden = !(task || expect);
  // the preview, as on a page
  const block = document.createElement("div");
  block.className = "computr";
  block.dataset.mode = "terminal"; block.dataset.ui = ui; if (theme) block.dataset.theme = theme;
  if (cmd) block.dataset.cmd = cmd;
  if (task) block.dataset.task = task;
  for (const p of paths.filter(x => !hidden.includes(x))) { const pre = document.createElement("pre"); pre.dataset.file = p; pre.textContent = files[p]; block.append(pre); }
  if (pack) block.dataset.hiddenPack = pack;
  if (expect) { const pre = document.createElement("pre"); pre.setAttribute("data-expect", ""); pre.textContent = expect; block.append(pre); }
  $("genPreview").replaceChildren(block);
  window.computr?.mount(block);
}
function setMode() {
  const mode = $("genMode").value, term = mode === "terminal";
  // the sample text follows the mode while it is untouched
  const kind = (m) => (m === "terminal" ? "term" : $("genLang").value);
  if (!shared && isSample(kind(lastMode), $("genCode").value)) $("genCode").value = sample(kind(mode));
  lastMode = mode;
  $("genTerm").hidden = !term; $("genExpectBox").hidden = !term;
  $("genFile").closest("label").hidden = !!shared;      // a shared project brings its own files
  $("genLang").closest("label").hidden = term;
  $("genCode").setAttribute("aria-label", term ? T("file_label") : T("code_label"));
  if (!term) $("frameNote").hidden = true;
  if (term && !$("genExpect").value && isSample("cmd", $("genCmd").value)) $("genExpect").value = sample("expect");
}
$("genMode").addEventListener("change", () => { setMode(); update(); });
for (const id of ["genFile", "genCmd", "genTask", "genExpect"]) $(id).addEventListener("input", () => later());
const later = () => { clearTimeout(timer); timer = setTimeout(update, 600); };
$("genCode").value = sample("java");
for (const [id, k] of [["genFile", "file"], ["genCmd", "cmd"], ["genTask", "task"]]) $(id).value = sample(k);
$("genCode").addEventListener("input", later);
$("genCode").addEventListener("keydown", (e) => { if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); document.execCommand("insertText", false, "    "); } });
$("genLang").addEventListener("change", () => {
  const lang = $("genLang").value;
  if (isSample(lastLang, $("genCode").value)) $("genCode").value = sample(lang);
  lastLang = lang;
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
// a project from compu.tr's Share dialog: /yerlestir/#p=...
const m = /^#p=([A-Za-z0-9_-]+)$/.exec(location.hash);
if (m) {
  try {
    shared = await decodeShare(m[1]);
    $("genLang").value = shared.lang;
    lastLang = shared.lang;
    if (Object.keys(shared.files).length === 1) { $("genCode").value = shared.files[shared.active] || Object.values(shared.files)[0]; shared = null; }
    else { $("genCode").hidden = true; $("genLang").disabled = true; for (const p of shared.hidden || []) hiddenSet.add(p); renderFiles(); }
  } catch { shared = null; }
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
  $("genCode").setAttribute("aria-label", $("genMode").value === "terminal" ? T("file_label") : T("code_label"));
  if (!uiChosen) $("genUi").value = l;
  if (first) return;
  // the samples the reader has not changed, in the new language
  const code = $("genMode").value === "terminal" ? "term" : $("genLang").value;
  if (!shared && isSample(code, $("genCode").value)) $("genCode").value = sample(code);
  for (const [id, k] of [["genFile", "file"], ["genCmd", "cmd"], ["genTask", "task"], ["genExpect", "expect"]]) if (isSample(k, $(id).value)) $(id).value = sample(k);
  try { localStorage.setItem("computr:ui-lang", l); } catch { }
  const q = new URLSearchParams(location.search);
  q.set("lang", l);
  history.replaceState(null, "", location.pathname + "?" + q + location.hash.replace(/^#(en|terminal(-en)?)$/, ""));
  if (was !== l) { renderFiles(); update(); }
}
for (const b of document.querySelectorAll("[data-page-lang]")) b.addEventListener("click", () => applyLang(b.dataset.pageLang));
applyLang(L, true);
// /yerlestir/?mode=terminal: the generator starts with a terminal
if (new URLSearchParams(location.search).get("mode") === "terminal" && !shared) { $("genMode").value = "terminal"; setMode(); }
update();
