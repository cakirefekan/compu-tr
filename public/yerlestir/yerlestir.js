// /yerlestir/: the embed generator. Shows the code in a compu.tr editor (embed.js) and writes the
// two ways to put it in a page: the script with a <pre>, and an iframe whose address holds the code.
// Terminal mode: a file (its name and text), a command at the prompt, a task and the expected output
// make a <div class="computr" data-mode="terminal"> (embed/terminal; an iframe holds only the files
// and the command).
import { encodeShare, decodeShare } from "/app/files.js";

const $ = (id) => document.getElementById(id);
const SAMPLE = {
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
};
const TERM_SAMPLE = "elma\narmut\nelma\nkiraz\nelma\narmut";
const TERM_EXPECT = "      3 elma\n      2 armut\n      1 kiraz";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (s) => esc(s).replace(/"/g, "&quot;");

function fileName(lang, code) {
  if (lang === "c") return "main.c";
  const m = /\bpublic\s+(?:final\s+|abstract\s+)*(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/.exec(code) || /\b(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/.exec(code);
  return (m ? m[1] : "Main") + ".java";
}

let timer = 0, lastLang = "java", lastMode = "editor";
let shared = null;          // {name, files, active, lang, release, hidden} from #p= (several files), else null
const hiddenSet = new Set(); // the shared project's files with no tab (data-hidden)
// the list of a shared project's files, each with "gizli" (no tab in the embed)
function renderFiles() {
  const list = $("genFileList");
  list.textContent = "";
  $("genFiles").hidden = !shared;
  if (!shared) return;
  for (const p of Object.keys(shared.files)) {
    const box = document.createElement("input");
    box.type = "checkbox"; box.checked = hiddenSet.has(p);
    box.addEventListener("change", () => { if (box.checked) hiddenSet.add(p); else hiddenSet.delete(p); vis.textContent = box.checked ? "gizli" : "sekmesi görünür"; update(); });
    const name = document.createElement("code"); name.textContent = p;
    const vis = document.createElement("span"); vis.className = "vis"; vis.textContent = box.checked ? "gizli" : "sekmesi görünür";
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
  const release = lang === "java" && shared?.release ? shared.release : null;
  const opts = `data-lang="${lang}"${ui !== "tr" ? ` data-ui="${ui}"` : ""}${theme ? ` data-theme="${theme}"` : ""}${release ? ` data-release="${release}"` : ""}${shared?.name ? ` data-title="${attr(shared.name)}"` : ""}`;
  const body = (p) => esc(files[p].replace(/\s+$/, ""));
  $("snipJs").textContent = `<script src="https://compu.tr/embed.js" async></script>\n\n` + (several
    ? `<div class="computr" ${opts}>\n${paths.map(p => `<pre data-file="${attr(p)}"${hidden.includes(p) ? " data-hidden" : ""}>${body(p)}</pre>`).join("\n")}\n</div>`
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
  if (several) for (const p of paths) { const pre = document.createElement("pre"); pre.dataset.file = p; if (hidden.includes(p)) pre.setAttribute("data-hidden", ""); pre.textContent = files[p]; block.append(pre); }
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
  const parts = paths.map(p => `<pre data-file="${attr(p)}"${hidden.includes(p) ? " data-hidden" : ""}>${esc(files[p].replace(/\s+$/, ""))}</pre>`);
  if (expect) parts.push(`<pre data-expect>${esc(expect)}</pre>`);
  $("snipJs").textContent = `<script src="https://compu.tr/embed.js" async></script>\n\n<div class="computr"${opts}>\n${parts.join("\n")}${parts.length ? "\n" : ""}</div>`;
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
  for (const p of paths) { const pre = document.createElement("pre"); pre.dataset.file = p; if (hidden.includes(p)) pre.setAttribute("data-hidden", ""); pre.textContent = files[p]; block.append(pre); }
  if (expect) { const pre = document.createElement("pre"); pre.setAttribute("data-expect", ""); pre.textContent = expect; block.append(pre); }
  $("genPreview").replaceChildren(block);
  window.computr?.mount(block);
}
function setMode() {
  const mode = $("genMode").value, term = mode === "terminal";
  // the sample text follows the mode while it is untouched
  const sample = (m) => (m === "terminal" ? TERM_SAMPLE : SAMPLE[$("genLang").value]);
  if (!shared && $("genCode").value.trim() === sample(lastMode).trim()) $("genCode").value = sample(mode);
  lastMode = mode;
  $("genTerm").hidden = !term; $("genExpectBox").hidden = !term;
  $("genFile").closest("label").hidden = !!shared;      // a shared project brings its own files
  $("genLang").closest("label").hidden = term;
  $("genCode").setAttribute("aria-label", term ? "Dosyanın içeriği" : "Kod");
  if (!term) $("frameNote").hidden = true;
  if (term && !$("genExpect").value && $("genCmd").value === "sort notlar.txt | uniq -c | sort -rn") $("genExpect").value = TERM_EXPECT;
}
$("genMode").addEventListener("change", () => { setMode(); update(); });
for (const id of ["genFile", "genCmd", "genTask", "genExpect"]) $(id).addEventListener("input", () => later());
const later = () => { clearTimeout(timer); timer = setTimeout(update, 600); };
$("genCode").value = SAMPLE.java;
$("genCode").addEventListener("input", later);
$("genCode").addEventListener("keydown", (e) => { if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); document.execCommand("insertText", false, "    "); } });
$("genLang").addEventListener("change", () => {
  const lang = $("genLang").value;
  if ($("genCode").value.trim() === SAMPLE[lastLang].trim()) $("genCode").value = SAMPLE[lang];
  lastLang = lang;
  update();
});
$("genUi").addEventListener("change", update);
$("genTheme").addEventListener("change", update);
for (const b of document.querySelectorAll("[data-copy]")) {
  b.addEventListener("click", async () => {
    const text = $(b.dataset.copy).textContent;
    try { await navigator.clipboard.writeText(text); } catch { const r = document.createRange(); r.selectNodeContents($(b.dataset.copy)); getSelection().removeAllRanges(); getSelection().addRange(r); document.execCommand("copy"); }
    const was = b.textContent; b.textContent = "Kopyalandı"; setTimeout(() => { b.textContent = was; }, 1500);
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
// /yerlestir/?mode=terminal: the generator starts with a terminal
if (new URLSearchParams(location.search).get("mode") === "terminal" && !shared) { $("genMode").value = "terminal"; setMode(); }
update();
