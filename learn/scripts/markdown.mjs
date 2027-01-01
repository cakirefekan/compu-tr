// A small Markdown to HTML converter for learn.compu.tr's pages: no dependency, only what the lessons
// use. Blocks: front matter (--- key: value ---), headings (with ids), paragraphs, lists (nested by
// indent), fenced code, block quotes, tables, horizontal rules and raw HTML blocks (passed through:
// the embeds <div class="computr">, <div class="compu3d">). Inline: `code`, **bold**, *italic*,
// [links](url), ![images](url), <inline html>.
//
// The embeds (learn/README.md has the details):
//   ```java computr data-title="Selam"     one file in an editor of ide.compu.tr (the rest of the line:
//   ```                                     attributes of the block)
//   :::terminal data-cmd="ls"              a terminal of ide.compu.tr; inside it, fences: ```c merhaba.c
//   :::editor java                         (a file; "hidden" after the name hides it), ```expect, ```expect-file ad,
//   :::compu3d data-tools="pushpull"       ```step Etiket; for 3d.compu.tr ```json (the scene), ```check.
//   :::                                    Plain text in the block is its task (data-task).

export function parseFrontMatter(src) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(src);
  if (!m) return { data: {}, body: src };
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(line);
    if (!kv) continue;
    let v = kv[2].trim();
    if (/^\[.*\]$/.test(v)) v = v.slice(1, -1).split(",").map((s) => unquote(s.trim())).filter(Boolean);
    else if (/^-?\d+(\.\d+)?$/.test(v)) v = Number(v);
    else if (v === "true" || v === "false") v = v === "true";
    else v = unquote(v);
    data[kv[1]] = v;
  }
  return { data, body: src.slice(m[0].length) };
}
const unquote = (s) => (/^(["']).*\1$/.test(s) ? s.slice(1, -1) : s);

export const escapeHTML = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ids for headings: Turkish letters to ASCII, everything else to dashes
const TR = { ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u", Ç: "c", Ğ: "g", Ö: "o", Ş: "s", Ü: "u", â: "a", î: "i", û: "u" };
export function slugify(s) {
  return String(s).replace(/[çğıİöşüÇĞÖŞÜâîû]/g, (c) => TR[c]).toLowerCase()
    .replace(/<[^>]*>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "baslik";
}

export function inline(s) {
  const keep = [];
  const stash = (html) => "\u0000" + (keep.push(html) - 1) + "\u0000";
  // code first: nothing inside it is markup
  s = s.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, __, c) => stash("<code>" + escapeHTML(c.trim()) + "</code>"));
  // inline html stays as written (an <abbr>, a <kbd>, a <br>)
  s = s.replace(/<\/?[a-zA-Z][^<>]*>/g, (t) => stash(t));
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, alt, src, title) =>
    stash(`<img src="${escapeHTML(src)}" alt="${escapeHTML(alt)}"${title ? ` title="${escapeHTML(title)}"` : ""} loading="lazy">`));
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, text, href, title) =>
    stash(`<a href="${escapeHTML(href)}"${title ? ` title="${escapeHTML(title)}"` : ""}>`) + text + stash("</a>"));
  s = escapeHTML(s).replace(/&amp;(#?\w+;)/g, "&$1");
  s = s.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*\w])\*(?=\S)([^*]*?\S)\*(?!\w)/g, "$1<em>$2</em>")
    .replace(/(^|[^_\w])_(?=\S)([^_]*?\S)_(?!\w)/g, "$1<em>$2</em>");
  s = s.replace(/ {2,}\n|\\\n/g, "<br>\n");
  for (let i = 0; i < 3 && s.includes("\u0000"); i++) s = s.replace(/\u0000(\d+)\u0000/g, (_, n) => keep[n]);
  return s;
}

const BLOCK_HTML = /^<(div|pre|section|figure|details|aside|table|script|template|iframe|p|ul|ol|blockquote|h[1-6]|hr|nav|dl)\b/i;

// a raw HTML block runs until its first tag is closed (so a <div class="computr"> may hold <pre>s with
// blank lines in them)
function rawBlock(lines, i) {
  const name = BLOCK_HTML.exec(lines[i].trim())[1].toLowerCase();
  if (name === "hr") return { html: lines[i], next: i + 1 };
  const open = new RegExp("<" + name + "\\b", "gi"), close = new RegExp("</" + name + "\\s*>", "gi");
  let depth = 0, j = i;
  for (; j < lines.length; j++) {
    depth += (lines[j].match(open) || []).length - (lines[j].match(close) || []).length;
    if (depth <= 0) break;
  }
  return { html: lines.slice(i, j + 1).join("\n"), next: j + 1 };
}

function fence(lang, rest, code) {
  const attrs = rest.replace(/^computr\b\s*/, "");
  if (/^computr\b/.test(rest)) {
    return `<pre class="computr" data-lang="${escapeHTML(lang)}"${attrs ? " " + attrs : ""}><code>${escapeHTML(code)}</code></pre>`;
  }
  return `<pre class="code"${lang ? ` data-lang="${escapeHTML(lang)}"` : ""}><code>${escapeHTML(code)}</code></pre>`;
}

// a :::terminal / :::editor / :::compu3d block: its fences become the parts the embed reads
function container(kind, head, body) {
  let lang = "";
  if (kind === "editor") { const m = /^([\w+#-]+)\s*/.exec(head); if (m) { lang = m[1]; head = head.slice(m[0].length); } }
  const parts = [], task = [];
  for (let i = 0; i < body.length; i++) {
    const m = /^(`{3,}|~{3,})\s*(\S*)\s*(.*)$/.exec(body[i].trim());
    if (!m) { if (body[i].trim()) task.push(body[i].trim()); continue; }
    let j = i + 1;
    while (j < body.length && !body[j].trim().startsWith(m[1])) j++;
    const code = body.slice(i + 1, j).join("\n") + (kind === "compu3d" ? "" : "\n");
    const [tag, rest] = [m[2], m[3].trim()];
    i = j;
    if (kind === "compu3d") {
      if (tag === "json") parts.push(`<script type="application/json" data-scene>${code.trim().replace(/<\//g, "<\\/")}</script>`);
      else if (tag === "check") parts.push(`<pre data-check>${escapeHTML(code.trim())}</pre>`);
      else throw new Error(`:::compu3d içinde bilinmeyen blok: ${tag} (json ya da check)`);
      continue;
    }
    if (tag === "expect") parts.push(`<pre data-expect>${escapeHTML(code)}</pre>`);
    else if (tag === "expect-file") parts.push(`<pre data-expect-file="${escapeHTML(rest)}">${escapeHTML(code)}</pre>`);
    else if (tag === "step") parts.push(`<pre data-step="${escapeHTML(rest)}">${escapeHTML(code.replace(/\n$/, ""))}</pre>`);
    else {
      // a file: ```c merhaba.c [hidden] [access="wc sort"]
      const f = /^(\S+)\s*(.*)$/.exec(rest);
      if (!f) throw new Error(`:::${kind} içinde dosya adı olmayan blok (\`\`\`${tag} ad.uzantı)`);
      const opts = f[2], hidden = /\bhidden\b/.test(opts), access = /access="([^"]*)"/.exec(opts);
      parts.push(`<pre data-file="${escapeHTML(f[1])}"${hidden ? " data-hidden" : ""}${access ? ` data-access="${escapeHTML(access[1])}"` : ""}>${escapeHTML(code)}</pre>`);
    }
  }
  const taskAttr = task.length && !/\bdata-task=/.test(head) ? ` data-task="${escapeHTML(task.join(" "))}"` : "";
  const open = kind === "compu3d" ? `<div class="compu3d"` : kind === "terminal" ? `<div class="computr" data-mode="terminal"` : `<div class="computr" data-lang="${escapeHTML(lang || "java")}"`;
  return `${open}${head ? " " + head : ""}${taskAttr}>\n${parts.join("\n")}\n</div>`;
}

function table(rows) {
  const cells = (r) => r.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
  const head = cells(rows[0]), align = cells(rows[1]).map((a) => (/^:-+:$/.test(a) ? "center" : /-+:$/.test(a) ? "right" : ""));
  const td = (tag, c, k) => `<${tag}${align[k] ? ` style="text-align:${align[k]}"` : ""}>${inline(c)}</${tag}>`;
  return `<div class="table"><table>\n<thead><tr>${head.map((c, k) => td("th", c, k)).join("")}</tr></thead>\n<tbody>\n`
    + rows.slice(2).map((r) => `<tr>${cells(r).map((c, k) => td("td", c, k)).join("")}</tr>`).join("\n") + `\n</tbody></table></div>`;
}

function list(lines, i, indent) {
  const ordered = /^\s*\d+[.)]\s/.test(lines[i]);
  const start = ordered ? parseInt(lines[i], 10) : 1;
  const items = [];
  let j = i;
  while (j < lines.length) {
    const line = lines[j];
    const m = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(line);
    if (m && m[1].length === indent) { items.push([m[3]]); j++; continue; }
    if (m && m[1].length > indent && items.length) {
      const sub = list(lines, j, m[1].length);
      items[items.length - 1].push("\u0001" + sub.html);
      j = sub.next;
      continue;
    }
    if (line.trim() && items.length && /^\s+/.test(line) && !m) { items[items.length - 1].push(line.trim()); j++; continue; }
    if (!line.trim() && j + 1 < lines.length && /^(\s*)([-*+]|\d+[.)])\s+/.exec(lines[j + 1]) && /^(\s*)/.exec(lines[j + 1])[1].length >= indent) { j++; continue; }
    break;
  }
  const li = items.map((parts) => {
    const text = parts.filter((p) => !p.startsWith("\u0001")).join("\n"), subs = parts.filter((p) => p.startsWith("\u0001")).map((p) => p.slice(1));
    return `<li>${inline(text)}${subs.join("")}</li>`;
  }).join("\n");
  const tag = ordered ? "ol" : "ul";
  return { html: `<${tag}${ordered && start !== 1 ? ` start="${start}"` : ""}>\n${li}\n</${tag}>`, next: j };
}

// md: the page's text without its front matter. Returns { html, headings: [{ level, text, id }] }
export function markdown(md) {
  const lines = md.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n");
  const out = [], headings = [], ids = new Set();
  let i = 0;
  while (i < lines.length) {
    const line = lines[i], t = line.trim();
    if (!t) { i++; continue; }
    let m;
    if ((m = /^:::(terminal|editor|compu3d|hint|stepper|check)\b\s*(.*)$/.exec(t))) {
      let j = i + 1;
      while (j < lines.length && lines[j].trim() !== ":::") j++;
      if (j >= lines.length) throw new Error(`:::${m[1]} kapanmadı (tek başına ::: satırı)`);
      if (m[1] === "hint") {
        const label = m[2].trim() || "İpucu";
        const isSol = /^(çözüm|solution|tam çözüm|full solution)\b/i.test(label);
        const inner = markdown(lines.slice(i + 1, j).join("\n")).html;
        out.push(`<details class="hint${isSol ? " hint-sol" : ""}"><summary>${inline(label)}</summary><div class="hint-body">\n${inner}\n</div></details>`);
      } else if (m[1] === "check") {
        const label = m[2].trim() || "Hızlı kontrol";
        let q = "", why = "";
        const opts = [];
        for (const row of lines.slice(i + 1, j)) {
          const r = row.trim();
          if (!r) continue;
          if (/^q\s*:\s*/i.test(r)) q = r.replace(/^q\s*:\s*/i, "");
          else if (/^why\s*:\s*/i.test(r)) why = r.replace(/^why\s*:\s*/i, "");
          else if (/^\*\s+/.test(r)) opts.push(`<button type="button" class="mc-opt" data-ok="1">${inline(r.replace(/^\*\s+/, ""))}</button>`);
          else if (/^-\s+/.test(r)) opts.push(`<button type="button" class="mc-opt">${inline(r.replace(/^-\s+/, ""))}</button>`);
        }
        out.push(`<div class="mcheck"><div class="mc-head">${inline(label)}</div>${q ? `<p class="mc-q">${inline(q)}</p>` : ""}<div class="mc-opts">${opts.join("")}</div><p class="mc-fb" hidden></p>${why ? `<p class="mc-why" hidden>${inline(why)}</p>` : ""}</div>`);
      } else if (m[1] === "stepper") {
        const head = m[2].trim();
        const algo = (/^([\w-]+)/.exec(head) || [, ""])[1];
        if (!algo) throw new Error(":::stepper içinde algoritma adı yok");
        const attrs = [`data-algo="${escapeHTML(algo)}"`];
        for (const row of lines.slice(i + 1, j)) {
          const kv = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(row.trim());
          if (kv) attrs.push(`data-${escapeHTML(kv[1])}="${escapeHTML(kv[2].trim())}"`);
        }
        out.push(`<div class="stepper" ${attrs.join(" ")}></div>`);
      } else {
        out.push(container(m[1], m[2].trim(), lines.slice(i + 1, j)));
      }
      i = j + 1;
      continue;
    }
    if ((m = /^(`{3,}|~{3,})\s*([\w+#.-]*)\s*(.*)$/.exec(t))) {
      const end = m[1];
      let j = i + 1;
      while (j < lines.length && !lines[j].trim().startsWith(end)) j++;
      out.push(fence(m[2], m[3], lines.slice(i + 1, j).join("\n")));
      i = j + 1;
      continue;
    }
    if ((m = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(t))) {
      const level = m[1].length;
      let text = m[2], id;
      const explicit = /\s*\{#([\w-]+)\}$/.exec(text);
      if (explicit) { id = explicit[1]; text = text.slice(0, explicit.index); }
      id = id || slugify(text);
      let k = id, n = 2;
      while (ids.has(k)) k = id + "-" + n++;
      ids.add(k);
      headings.push({ level, text: inline(text).replace(/<[^>]+>/g, ""), id: k });
      out.push(`<h${level} id="${k}">${inline(text)}</h${level}>`);
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) { out.push("<hr>"); i++; continue; }
    if (BLOCK_HTML.test(t)) { const r = rawBlock(lines, i); out.push(r.html); i = r.next; continue; }
    if (/^>/.test(t)) {
      const q = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) q.push(lines[i++].replace(/^\s*>\s?/, ""));
      // > **Not:** ... and > **Dikkat:** ... (and English equivalents) become notes the page draws with a colour
      const kind = /^\*\*(Not|İpucu|Dikkat|Uyarı|Note|Tip|Caution|Warning)[:：]?\*\*/i.exec(q[0] || "");
      const NOTE_MAP = { not: "not", note: "not", ipucu: "ipucu", tip: "ipucu", dikkat: "dikkat", uyari: "dikkat", caution: "dikkat", warning: "dikkat" };
      const cls = kind ? ` class="note note-${NOTE_MAP[slugify(kind[1])] || slugify(kind[1])}"` : "";
      out.push(`<blockquote${cls}>\n${markdown(q.join("\n")).html}\n</blockquote>`);
      continue;
    }
    if (/^\|/.test(t) && i + 1 < lines.length && /^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?$/.test(lines[i + 1].trim())) {
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i].trim())) rows.push(lines[i++]);
      out.push(table(rows));
      continue;
    }
    if (/^([-*+]|\d+[.)])\s+/.test(t)) {
      const r = list(lines, i, /^(\s*)/.exec(line)[1].length);
      out.push(r.html);
      i = r.next;
      continue;
    }
    const p = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|`{3,}|~{3,}|:::|>|([-*+]|\d+[.)])\s+|\|)/.test(lines[i].trim()) && !BLOCK_HTML.test(lines[i].trim())) p.push(lines[i++]);
    if (!p.length) p.push(lines[i++]);
    out.push(`<p>${inline(p.join("\n"))}</p>`);
  }
  return { html: out.join("\n"), headings };
}
