// compu.tr terminal: computrai agent, a small agent that works on the terminal's files with the
// default model (qwen3:1.7b, trained to call tools). The tools go to the model through its own chat
// template and llama.cpp reads its calls back (ai.chatTools); a call written as text
// (<tool_call>{...}</tool_call>, or a bare {"name": ...}) is read too. Tools: list_files, read_file,
// write_file (the change shown as a diff), and run_command (in this terminal's shell; its output
// shown and given back). Writing and running ask first (e/h), unless -y. At most MAX_STEPS steps;
// Ctrl+C stops it. At the end, what it really did is listed, whatever the model says it did.
//   computrai agent "Main.java'daki hatayı bul ve düzelt"
//   computrai agent -y "programı derle ve çalıştır"
// Everything stays in the browser: the commands run in the terminal's own sandbox.
import { readLine, collector, nullSource } from "../sh-streams.js";
import { ExitSignal, ShellError, ParseError } from "../sh-run.js";

const MAX_STEPS = 8;
const MAX_RESULT = 1800;          // characters of a tool's result the model gets back (its context is small)
const MAX_FILE = 4000;            // characters of a file read_file gives
const KEEP_RESULTS = 2;           // the last tool results kept whole; older ones are shortened

const S = {
  tr: {
    system: `Sen computrai agent'sın: compu.tr'nin terminalinde (tarayıcıda çalışan, Linux benzeri; Java ve C derleyicileri var) kullanıcının görevini araçlarla adım adım yapan bir yardımcısın.
Kurallar:
- Her adımda bir araç çağır. Önce list_files ve read_file ile bak.
- Bir değişikliği write_file ile dosyaya YAZ; kodu yalnızca cevabında göstermek yetmez. write_file dosyanın TAMAMINI yazar, satır numarası ekleme.
- Sonra run_command ile derleyip çalıştırarak dene (javac X.java && java X, gcc x.c -o x && ./x).
- Yalnızca görevdeki ve klasördeki dosyalarla çalış.
- Görev bitince araç çağırmadan kısa bir özet yaz. Kullanıcının dilinde yaz.`,
    task: (t, cwd, files) => `Görev: ${t}\n\nŞu anki klasör: ${cwd}\nDosyalar:\n${files}`,
    start: (m, y) => `computrai agent (${m}): en çok ${MAX_STEPS} adım${y ? "" : "; yazmadan ve çalıştırmadan önce sorar"}. Durdurmak için Ctrl+C.\n`,
    step: (n) => `\n── adım ${n} ──\n`,
    ask: "Onaylıyor musunuz? [E/h] ",
    skipped: "atlandı (kullanıcı onaylamadı)",
    declined: "Kullanıcı bu adımı onaylamadı. Başka bir yol dene ya da görevi bitir.",
    list: (p) => `▸ dosyalar: ${p}`,
    read: (p) => `▸ dosya okunuyor: ${p}`,
    write: (p) => `▸ dosya yazılacak: ${p}`,
    run: (c) => `▸ komut: ${c}`,
    noFile: (p) => `${p}: böyle bir dosya yok`,
    isDir: (p) => `${p}: bir klasör`,
    written: (p, n) => `${p} yazıldı (${n} satır)`,
    same: (p) => `${p}: içerik zaten aynı`,
    exit: (c) => `(çıkış kodu ${c})`,
    badCall: "Araç çağrısı okunamadı. <tool_call> içinde geçerli JSON ver: {\"name\": ..., \"arguments\": {...}}",
    unknownTool: (n) => `Böyle bir araç yok: ${n}. Araçlar: list_files, read_file, write_file, run_command.`,
    limit: `\n(computrai agent: ${MAX_STEPS} adım doldu; görev bitmemiş olabilir.)\n`,
    stopped: "\n(durduruldu)\n",
    loading: (m) => `(${m} yükleniyor...)\n`,
    failed: (e) => `computrai agent: ${e}\n`,
    full: "\ncomputrai agent: modelin belleği (bağlamı) doldu; görev bu haliyle çok uzun. Daha küçük bir görevle yeniden deneyin.\n",
    older: "(önceki çıktı kısaltıldı)",
    thinking: "(düşünüyor...)",
    bad: "(araç çağrısı okunamadı; modele söylendi)",
    did: "Ajanın gerçekten yaptıkları:",
    didNothing: "(hiçbir dosya yazılmadı, komut çalıştırılmadı)",
    didWrite: (p) => `yazıldı: ${p}`,
    didRun: (c, code) => `çalıştırıldı: ${c}  (çıkış kodu ${code})`,
    didSkip: (x) => `onaylanmadı: ${x}`,
    usage: `computrai agent: bir görev yazın. Örneğin: computrai agent "Main.java'daki hatayı bul ve düzelt"\n`,
  },
  en: {
    system: `You are computrai agent: a helper that does the user's task step by step with tools in compu.tr's terminal (Linux-like, running in the browser; Java and C compilers are there).
Rules:
- Call one tool each step. Look first with list_files and read_file.
- WRITE a change into the file with write_file; showing the code in your answer is not enough. write_file writes the WHOLE file, without line numbers.
- Then check it with run_command, compiling and running (javac X.java && java X, gcc x.c -o x && ./x).
- Work only with the files of the task and of the folder.
- When the task is done, write a short summary without a tool call. Write in the user's language.`,
    task: (t, cwd, files) => `Task: ${t}\n\nCurrent folder: ${cwd}\nFiles:\n${files}`,
    start: (m, y) => `computrai agent (${m}): at most ${MAX_STEPS} steps${y ? "" : "; asks before writing or running"}. Ctrl+C stops it.\n`,
    step: (n) => `\n── step ${n} ──\n`,
    ask: "Go ahead? [Y/n] ",
    skipped: "skipped (not approved)",
    declined: "The user did not approve this step. Try another way or finish the task.",
    list: (p) => `▸ files: ${p}`,
    read: (p) => `▸ reading: ${p}`,
    write: (p) => `▸ will write: ${p}`,
    run: (c) => `▸ command: ${c}`,
    noFile: (p) => `${p}: no such file`,
    isDir: (p) => `${p}: is a folder`,
    written: (p, n) => `${p} written (${n} lines)`,
    same: (p) => `${p}: already the same`,
    exit: (c) => `(exit code ${c})`,
    badCall: "The tool call could not be read. Give valid JSON in <tool_call>: {\"name\": ..., \"arguments\": {...}}",
    unknownTool: (n) => `No such tool: ${n}. Tools: list_files, read_file, write_file, run_command.`,
    limit: `\n(computrai agent: ${MAX_STEPS} steps used; the task may not be finished.)\n`,
    stopped: "\n(stopped)\n",
    loading: (m) => `(loading ${m}...)\n`,
    failed: (e) => `computrai agent: ${e}\n`,
    full: "\ncomputrai agent: the model's memory (context) is full; the task is too long like this. Try again with a smaller task.\n",
    older: "(earlier output shortened)",
    thinking: "(thinking...)",
    bad: "(the tool call could not be read; the model was told)",
    did: "What the agent really did:",
    didNothing: "(no file written, no command run)",
    didWrite: (p) => `written: ${p}`,
    didRun: (c, code) => `ran: ${c}  (exit code ${code})`,
    didSkip: (x) => `not approved: ${x}`,
    usage: `computrai agent: write a task. For example: computrai agent "find the bug in Main.java and fix it"\n`,
  },
};

// the tools, given to the model through its own chat template (llama.cpp reads its calls back)
const fn = (name, description, props, required) => ({ type: "function", function: { name, description, parameters: { type: "object", properties: props, required } } });
const TOOLS = [
  fn("list_files", "List the files in a folder of the terminal.", { path: { type: "string", description: "folder, e.g. ." } }, []),
  fn("read_file", "Read a file's text.", { path: { type: "string" } }, ["path"]),
  fn("write_file", "Write a file's whole new text (the code only).", { path: { type: "string" }, content: { type: "string" } }, ["path", "content"]),
  fn("run_command", "Run a shell command in the terminal, e.g. javac Main.java && java Main", { command: { type: "string" } }, ["command"]),
];
const enc = new TextEncoder(), dec = new TextDecoder();
const DIM = "\x1b[2m", OFF = "\x1b[0m", GREEN = "\x1b[32m", RED = "\x1b[31m", BOLD = "\x1b[1m";
const cut = (s, n) => (s.length > n ? s.slice(0, n) + `\n... (${s.length - n} more characters)` : s);

// a model writes code into JSON strings with real line breaks: escape them inside the strings
function repairJson(t) {
  let out = "", inStr = false, esc = false;
  for (const ch of t) {
    if (inStr) {
      if (esc) { out += ch; esc = false; continue; }
      if (ch === "\\") { out += ch; esc = true; continue; }
      if (ch === '"') { inStr = false; out += ch; continue; }
      out += ch === "\n" ? "\\n" : ch === "\r" ? "" : ch === "\t" ? "\\t" : ch;
    } else { if (ch === '"') inStr = true; out += ch; }
  }
  return out;
}
// a call written without its <tool_call> tags: {"name": ..., "arguments": {...}} at a line's start
function bareCall(text) {
  const i = text.search(/(^|\n)\s*\{\s*"name"\s*:/);
  if (i < 0) return null;
  const start = text.indexOf("{", i);
  let depth = 0, inStr = false, esc = false;
  for (let j = start; j < text.length; j++) {
    const ch = text[j];
    if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return text.slice(start, j + 1);
  }
  return null;
}
// the first tool call in a model's answer: {name, args} | {bad: true} | null (none: the task is done)
function toolCall(text) {
  const m = /<tool_call>\s*([\s\S]*?)\s*(?:<\/tool_call>|$)/.exec(text) || (bareCall(text) && [null, bareCall(text)]);
  if (!m) return null;
  let body = m[1].trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
  try {
    let o;
    try { o = JSON.parse(body); } catch { o = JSON.parse(repairJson(body)); }
    const args = typeof o.arguments === "string" ? JSON.parse(o.arguments) : o.arguments || {};
    return typeof o.name === "string" ? { name: o.name, args } : { bad: true };
  } catch { return { bad: true }; }
}

// a short line diff: the changed middle, with the lines around it
function diff(before, after) {
  const a = before.split("\n"), b = after.split("\n");
  let s = 0;
  while (s < a.length && s < b.length && a[s] === b[s]) s++;
  let ea = a.length - 1, eb = b.length - 1;
  while (ea >= s && eb >= s && a[ea] === b[eb]) { ea--; eb--; }
  const out = [];
  for (let i = Math.max(0, s - 2); i < s; i++) out.push(`${DIM}  ${a[i]}${OFF}`);
  for (let i = s; i <= ea; i++) out.push(`${RED}- ${a[i]}${OFF}`);
  for (let i = s; i <= eb; i++) out.push(`${GREEN}+ ${b[i]}${OFF}`);
  for (let i = ea + 1; i < Math.min(a.length, ea + 3); i++) out.push(`${DIM}  ${a[i]}${OFF}`);
  return out.slice(0, 60).join("\n") + (out.length > 60 ? `\n${DIM}  ...${OFF}` : "");
}

// agent(args, io, s, {lang, AI, model}): args after "agent" ([-y] task...)
export async function agent(args, io, s, { lang = "tr", AI, model }) {
  const T = S[lang] || S.tr;
  const out = (x) => s.out(io, x), err = (x) => s.err(io, x);
  let yes = false;
  while (args[0] === "-y" || args[0] === "--yes") { yes = true; args = args.slice(1); }
  const task = args.join(" ").trim();
  if (!task) { await err(T.usage); return 2; }
  const fs = s.sys.fs;
  const abs = (p) => fs.abs(String(p || "."), s.cwd);
  const interrupted = () => !!(s.ctl?.cancelled || s.ctl?.signal);
  const done = [];          // what really happened (shown at the end, whatever the model says)
  const report = async () => { await err(`\n${DIM}${T.did}\n${done.length ? done.map((x) => "  " + x).join("\n") : "  " + T.didNothing}${OFF}\n`); };

  // the tools
  async function listFiles(p) {
    const a = abs(p);
    if (!fs.isDir(a)) return fs.isFile(a) ? a : T.noFile(p);
    const items = fs.list(a).map(([n, d]) => n + (d ? "/" : ""));
    return items.length ? items.join("\n") : "(empty)";
  }
  function readFile(p) {
    const a = abs(p);
    if (fs.isDir(a)) return T.isDir(p);
    const d = fs.read(a);
    if (!d) return T.noFile(p);
    // the text as it is: a model copies line numbers back into the file it writes
    return cut(dec.decode(d), MAX_FILE);
  }
  async function ask() {
    if (yes) return true;
    await err(T.ask);
    const line = await readLine(io[0]);
    if (line === null) { await err("\n"); return false; }
    return !/^\s*(h|hayır|n|no)\b/i.test(line.text);
  }
  async function writeFile(p, content) {
    const a = abs(p);
    if (typeof content !== "string") return T.badCall;
    if (fs.isDir(a)) return T.isDir(p);
    // "  3| code" on (nearly) every line: line numbers copied from somewhere, not code
    const ls = content.split("\n"), numbered = ls.filter((l) => /^\s*\d+\s*[|:]\s?/.test(l)).length;
    if (numbered >= 2 && numbered >= ls.filter((l) => l.trim()).length * 0.8) content = ls.map((l) => l.replace(/^\s*\d+\s*[|:]\s?/, "")).join("\n");
    if (!content.endsWith("\n")) content += "\n";
    const old = fs.read(a);
    const before = old ? dec.decode(old) : "";
    if (old && before === content) return T.same(p);
    await out(diff(before, content) + "\n");
    if (!(await ask())) { done.push(T.didSkip(p)); return T.declined; }
    fs.write(a, enc.encode(content));
    done.push(T.didWrite(p));
    return T.written(p, content.split("\n").length);
  }
  async function runCommand(cmd) {
    if (typeof cmd !== "string" || !cmd.trim()) return T.badCall;
    if (!(await ask())) { done.push(T.didSkip(cmd)); return T.declined; }
    // in a subshell of this one: its output on the screen and collected for the model
    const col = collector();
    const tee = (sink) => ({ tty: false, write: (b) => { col.write(b); return sink?.write(b); } });
    const sub = s.clone();
    let code;
    try { code = await sub.run(cmd, { 0: nullSource(), 1: tee(io[1]), 2: tee(io[2]) }); }
    catch (e) {
      if (e instanceof ExitSignal) code = e.code;
      else if (e instanceof ParseError || e instanceof ShellError) { await err(`sh: ${e.message}\n`); col.write(enc.encode(`sh: ${e.message}\n`)); code = 2; }
      else throw e;
    }
    const text = col.text();
    done.push(T.didRun(cmd, code));
    return `${cut(text, MAX_RESULT)}\n${T.exit(code)}`;
  }

  const files = await listFiles(".");
  const messages = [
    { role: "system", content: T.system },
    { role: "user", content: T.task(task, s.cwd, cut(files, 800)) },
  ];
  await err(T.start(model, yes));
  if (!AI.isLoaded?.(model)) await err(T.loading(model));

  let callId = 0;
  for (let step = 1; step <= MAX_STEPS; step++) {
    if (interrupted()) { await err(T.stopped); return 130; }
    // the model's context is small: tool results older than the last few are shortened
    for (const x of messages.filter((x) => x.role === "tool").slice(0, -KEEP_RESULTS)) x.content = T.older;
    await out(T.step(step));
    const ac = new AbortController();
    const watch = setInterval(() => { if (interrupted()) ac.abort(); }, 100);
    let text = "", shown = 0, r = null;
    // the text is shown as it comes, up to where a call written as text would start
    const show = async () => {
      let k = text.indexOf("<tool_call>");
      const b = text.search(/(^|\n)\s*\{\s*"name"\s*:/);
      if (b >= 0 && (k < 0 || b < k)) k = b;
      const upto = k >= 0 ? k : Math.max(shown, text.length - 12);
      if (upto > shown) { await out(text.slice(shown, upto)); shown = upto; }
    };
    try {
      r = await AI.chatTools(model, messages, {
        tools: TOOLS, signal: ac.signal, maxTokens: 900, temperature: 0.3,
        onToken: (piece) => { text += piece; show(); if (text.includes("<tool_response>")) ac.abort(); },
      });
    } catch (e) {
      if (!ac.signal.aborted) {
        clearInterval(watch);
        await err(/kv_cache_full|context|n_ctx/i.test(String(e?.message || e)) ? T.full : T.failed(e?.message || e));
        return 1;
      }
    } finally { clearInterval(watch); }
    if (interrupted()) { await err(T.stopped); return 130; }
    // the call: as llama.cpp read it, else one the model wrote as text
    let call = null;
    const tc = r?.toolCalls?.[0];
    if (tc?.name) {
      let args = {};
      try { args = JSON.parse(tc.arguments || "{}"); } catch { try { args = JSON.parse(repairJson(tc.arguments)); } catch { args = null; } }
      call = args ? { name: tc.name, args } : { bad: true };
    } else call = toolCall(text);
    if (!call) { if (text.length > shown) await out(text.slice(shown)); await out("\n"); await report(); return 0; }   // done: its summary
    await out("\n");
    const id = "c" + ++callId;
    const before = text.slice(0, shown).trim();
    messages.push({ role: "assistant", content: before, tool_calls: [{ id, type: "function", function: { name: call.name || "invalid", arguments: JSON.stringify(call.args || {}) } }] });
    let result;
    if (call.bad) { result = T.badCall; await out(`${DIM}${T.bad}${OFF}\n`); }
    else {
      const { name, args: a } = call;
      try {
        if (name === "list_files") { await out(`${BOLD}${T.list(a.path || ".")}${OFF}\n`); result = await listFiles(a.path); await out(`${DIM}${cut(result, 600)}${OFF}\n`); }
        else if (name === "read_file") { await out(`${BOLD}${T.read(a.path)}${OFF}\n`); result = readFile(a.path); }
        else if (name === "write_file") { await out(`${BOLD}${T.write(a.path)}${OFF}\n`); result = await writeFile(a.path, a.content); await out(`${DIM}${result}${OFF}\n`); }
        else if (name === "run_command") { await out(`${BOLD}${T.run(a.command)}${OFF}\n`); result = await runCommand(a.command); }
        else result = T.unknownTool(name);
      } catch (e) {
        if (interrupted()) { await err(T.stopped); return 130; }
        result = String(e?.message || e);
      }
    }
    messages.push({ role: "tool", tool_call_id: id, content: String(result) });
  }
  await err(T.limit);
  await report();
  return 0;
}
