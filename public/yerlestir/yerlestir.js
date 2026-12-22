// /yerlestir/: the embed generator. Shows the code in a compu.tr editor (embed.js) and writes the
// two ways to put it in a page: the script with a <pre>, and an iframe whose address holds the code.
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
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (s) => esc(s).replace(/"/g, "&quot;");

function fileName(lang, code) {
  if (lang === "c") return "main.c";
  const m = /\bpublic\s+(?:final\s+|abstract\s+)*(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/.exec(code) || /\b(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/.exec(code);
  return (m ? m[1] : "Main") + ".java";
}

let timer = 0, lastLang = "java";
let shared = null;          // {name, files, active, lang, release} from #p= (several files), else null
async function update() {
  const lang = shared ? shared.lang : $("genLang").value, ui = $("genUi").value, theme = $("genTheme").value;
  let files, name;
  if (shared) { files = shared.files; name = shared.active; }
  else { const code = $("genCode").value.replace(/\s+$/, "") + "\n"; name = fileName(lang, code); files = { [name]: code }; }
  const paths = Object.keys(files), several = paths.length > 1;
  const release = lang === "java" && shared?.release ? shared.release : null;
  const opts = `data-lang="${lang}"${ui !== "tr" ? ` data-ui="${ui}"` : ""}${theme ? ` data-theme="${theme}"` : ""}${release ? ` data-release="${release}"` : ""}${shared?.name ? ` data-title="${attr(shared.name)}"` : ""}`;
  const body = (p) => esc(files[p].replace(/\s+$/, ""));
  $("snipJs").textContent = `<script src="https://compu.tr/embed.js" async></script>\n\n` + (several
    ? `<div class="computr" ${opts}>\n${paths.map(p => `<pre data-file="${attr(p)}">${body(p)}</pre>`).join("\n")}\n</div>`
    : `<pre class="computr" ${opts}><code>${body(name)}</code></pre>`);
  const data = await encodeShare({ name: shared?.name || "", files, active: name, lang, release });
  const q = `lang=${lang}&ui=${ui}${theme ? `&theme=${theme}` : ""}${release ? `&release=${release}` : ""}`;
  const lines = Math.max(...paths.map(p => files[p].split("\n").length));
  const h = Math.round(Math.min(520, Math.max(150, 51 + lines * 19.5))) + 220;
  $("snipFrame").textContent = `<iframe src="https://compu.tr/embed/?${q}#p=${data}" title="${attr((ui === "tr" ? "Kod düzenleyici: " : "Code editor: ") + paths.join(", "))}" loading="lazy" allow="cross-origin-isolated; clipboard-write" style="width:100%;height:${h}px;border:1px solid #8884;border-radius:6px"></iframe>`;
  // the preview: a new block each time, as on a page
  const block = document.createElement(several ? "div" : "pre");
  block.className = "computr";
  block.dataset.lang = lang; block.dataset.ui = ui; if (theme) block.dataset.theme = theme; if (release) block.dataset.release = release;
  if (shared?.name) block.dataset.title = shared.name;
  if (several) for (const p of paths) { const pre = document.createElement("pre"); pre.dataset.file = p; pre.textContent = files[p]; block.append(pre); }
  else block.textContent = files[name];
  $("genPreview").replaceChildren(block);
  window.computr?.mount(block);
}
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
    else { $("genCode").hidden = true; $("genLang").disabled = true; }
  } catch { shared = null; }
}
update();
