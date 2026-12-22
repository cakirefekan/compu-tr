// compu.tr terminal: the computrai command (a shell builtin; the model engine is app/ai/ai.js).
//   computrai "soru"                      asks the default model (the first one downloaded)
//   cat x.c | computrai "ne yapıyor?"     the piped text comes with the question
//   computrai                             a conversation (/bye or Ctrl+D ends it)
//   computrai -m qwen3:0.6b "soru"        another model; computrai run qwen3:0.6b ["soru"] too
//   computrai list | pull M | rm M | help
// Usage from terminal.js: builtins.computrai = (args, io, s) => computrai(args, io, s, { lang })
// (lang: "tr" | "en"). The engine and wllama load only when the command runs.
import { readLine, readAll } from "../sh-streams.js";

const S = {
  tr: {
    help: `computrai: tarayıcınızda çalışan küçük dil modelleri
  computrai "soru"                       varsayılan modele sorar
  cat dosya | computrai "soru"           dosyayı da soruya ekler
  computrai                              sohbet (/bye ya da Ctrl+D ile çıkılır)
  computrai -m MODEL "soru"              başka bir modelle (ya da: computrai run MODEL)
  computrai list                         modeller ve indirilenler
  computrai pull MODEL                   bir modeli indirir (yalnızca bir kez)
  computrai rm MODEL                     indirilen bir modeli siler
Modeller Hugging Face'ten sizin tarayıcınıza iner ve orada kalır; sorular bilgisayarınızdan çıkmaz.
Küçük modellerdir: yanılabilirler. Herhangi bir GGUF da olur: hf:sahip/depo/dosya.gguf\n`,
    none: (m, size) => `computrai: henüz indirilmiş model yok. Örneğin: computrai pull ${m}  (${size})\n`,
    notPulled: (m, size) => `computrai: ${m} indirilmemiş. Önce: computrai pull ${m}${size ? `  (${size})` : ""}\n`,
    unknown: (m) => `computrai: ${m}: bilinmeyen model (computrai list)\n`,
    usage: (c) => `computrai ${c}: model adı gerekli (computrai list)\n`,
    pulling: (m, size, lic, repo) => `${m}: ${[size, lic && `lisans ${lic}`].filter(Boolean).join(", ")}${size || lic ? " " : ""}(huggingface.co/${repo})\n`,
    progress: (p, a, b) => `\rİndiriliyor ${p}%  (${a} / ${b})   `,
    pulled: (m) => `\n${m} indirildi. Sormak için: computrai -m ${m} "soru"\n`,
    already: (m) => `${m} zaten indirilmiş.\n`,
    space: (need, free) => `computrai: tarayıcıda yeterli yer yok (gereken ${need}, boş ${free}).\n`,
    removed: (m) => `${m} silindi.\n`,
    notThere: (m) => `computrai: ${m} indirilmemiş.\n`,
    loading: (m) => `(${m} yükleniyor...)\n`,
    head: ["MODEL", "BOYUT", "", "AÇIKLAMA"], yes: "indirildi",
    chat: (m) => `${m} ile sohbet. Çıkmak için /bye ya da Ctrl+D.\n`,
    failed: (e) => `computrai: ${e}\n`,
    system: "Sen computrai'sin: compu.tr'nin (tarayıcıda çalışan Java/C geliştirme ortamı ve Linux benzeri terminal) içindeki yardımcısın. Kullanıcının dilinde kısa ve açık yanıt ver. Kod gerekiyorsa kısa örnekler ver.",
    piped: "Girdi:",
  },
  en: {
    help: `computrai: small language models that run in your browser
  computrai "question"                   asks the default model
  cat file | computrai "question"        adds the file to the question
  computrai                              a conversation (/bye or Ctrl+D ends it)
  computrai -m MODEL "question"          another model (or: computrai run MODEL)
  computrai list                         models, and which are downloaded
  computrai pull MODEL                   downloads a model (once)
  computrai rm MODEL                     removes a downloaded model
Models come from Hugging Face into your browser and stay there; questions do not leave your computer.
They are small models: they can be wrong. Any GGUF works too: hf:owner/repo/file.gguf\n`,
    none: (m, size) => `computrai: no model downloaded yet. For example: computrai pull ${m}  (${size})\n`,
    notPulled: (m, size) => `computrai: ${m} is not downloaded. First: computrai pull ${m}${size ? `  (${size})` : ""}\n`,
    unknown: (m) => `computrai: ${m}: unknown model (computrai list)\n`,
    usage: (c) => `computrai ${c}: a model name is needed (computrai list)\n`,
    pulling: (m, size, lic, repo) => `${m}: ${[size, lic && `license ${lic}`].filter(Boolean).join(", ")}${size || lic ? " " : ""}(huggingface.co/${repo})\n`,
    progress: (p, a, b) => `\rDownloading ${p}%  (${a} / ${b})   `,
    pulled: (m) => `\n${m} is downloaded. To ask it: computrai -m ${m} "question"\n`,
    already: (m) => `${m} is already downloaded.\n`,
    space: (need, free) => `computrai: not enough room in the browser (needs ${need}, free ${free}).\n`,
    removed: (m) => `${m} removed.\n`,
    notThere: (m) => `computrai: ${m} is not downloaded.\n`,
    loading: (m) => `(loading ${m}...)\n`,
    head: ["MODEL", "SIZE", "", "ABOUT"], yes: "downloaded",
    chat: (m) => `Talking with ${m}. /bye or Ctrl+D ends it.\n`,
    failed: (e) => `computrai: ${e}\n`,
    system: "You are computrai, the assistant inside compu.tr (a Java/C development environment and Linux-like terminal that runs in the browser). Answer briefly and clearly, in the user's language. Give short code examples when needed.",
    piped: "Input:",
  },
};

const mb = (n, lang) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.round(n / 1e6)} MB`).replace(".", lang === "tr" ? "," : ".");

// an AbortSignal that fires when the shell is interrupted (Ctrl+C), and a stop() for the watcher
function interruptSignal(s) {
  const ac = new AbortController();
  const timer = setInterval(() => { if (s.ctl?.cancelled || s.ctl?.signal) ac.abort(); }, 100);
  return { signal: ac.signal, stop: () => clearInterval(timer), interrupted: () => ac.signal.aborted };
}

export async function computrai(args, io, s, { lang = "tr" } = {}) {
  const T = S[lang] || S.tr;
  const AI = await import("./ai.js");
  const out = (x) => s.out(io, x), err = (x) => s.err(io, x);
  args = [...args];
  const sub = args[0];

  if (sub === "help" || sub === "-h" || sub === "--help") { await out(T.help); return 0; }

  if (sub === "list" || sub === "ls") {
    const got = await AI.downloaded(), have = new Set(got.map((m) => m.name));
    const rows = AI.MODELS.map((m) => [m.name, mb(m.size, lang), have.has(m.name) ? T.yes : "", m.about[lang] || m.about.en]);
    for (const d of got) if (!AI.MODELS.some((m) => m.name === d.name)) rows.push([d.name, d.size ? mb(d.size, lang) : "", T.yes, ""]);
    const w = [0, 1, 2].map((i) => Math.max(T.head[i].length, ...rows.map((r) => r[i].length)));
    await out([T.head, ...rows].map((r) => r.map((c, i) => (i < 3 ? c.padEnd(w[i]) : c)).join("  ").trimEnd()).join("\n") + "\n");
    return 0;
  }

  if (sub === "pull") {
    const name = args[1];
    if (!name) { await err(T.usage("pull")); return 2; }
    const m = AI.resolve(name);
    if (!m) { await err(T.unknown(name)); return 1; }
    if ((await AI.downloaded()).some((d) => d.name === name)) { await out(T.already(name)); return 0; }
    const free = await AI.freeSpace();
    if (m.size && free !== null && free < m.size * 1.05) { await err(T.space(mb(m.size, lang), mb(free, lang))); return 1; }
    await err(T.pulling(name, m.size ? mb(m.size, lang) : "", m.license, m.repo));
    const intr = interruptSignal(s);
    let last = -1;
    try {
      await AI.pull(name, {
        signal: intr.signal,
        onProgress: ({ loaded, total }) => {
          const p = total ? Math.floor((loaded / total) * 100) : 0;
          if (p !== last) { last = p; err(T.progress(p, mb(loaded, lang), mb(total || m.size || 0, lang))); }
        },
      });
    } catch (e) {
      if (intr.interrupted()) { await err("\n"); return 130; }
      await err("\n" + T.failed(e?.message || e)); return 1;
    } finally { intr.stop(); }
    await err(T.pulled(name));
    return 0;
  }

  if (sub === "rm") {
    if (!args[1]) { await err(T.usage("rm")); return 2; }
    let code = 0;
    for (const name of args.slice(1)) {
      if (await AI.remove(name)) await out(T.removed(name));
      else { await err(T.notThere(name)); code = 1; }
    }
    return code;
  }

  // a question or a conversation: [run MODEL] [-m MODEL] [-n MAX_TOKENS] [text...]
  let model = null, maxTokens = 512;
  if (sub === "run") { args.shift(); model = args.shift(); if (!model) { await err(T.usage("run")); return 2; } }
  while (args.length) {
    if ((args[0] === "-m" || args[0] === "--model") && args[1]) { model = args[1]; args.splice(0, 2); }
    else if (args[0] === "-n" && /^\d+$/.test(args[1] || "")) { maxTokens = +args[1]; args.splice(0, 2); }
    else if (args[0] === "--") { args.shift(); break; }
    else break;
  }
  const have = await AI.downloaded();
  if (!model) {
    const first = AI.MODELS.find((m) => have.some((d) => d.name === m.name)) || have[0];
    if (!first) { const m = AI.MODELS[0]; await err(T.none(m.name, mb(m.size, lang))); return 1; }
    model = first.name;
  }
  const m = AI.resolve(model);
  if (!m) { await err(T.unknown(model)); return 1; }
  if (!have.some((d) => d.name === model)) { await err(T.notPulled(model, m.size ? mb(m.size, lang) : "")); return 1; }

  const stdin = io[0];
  const interactive = !args.length && stdin?.tty;
  const messages = [{ role: "system", content: T.system }];

  const answer = async () => {
    const intr = interruptSignal(s);
    let lastChar = "\n";
    try {
      if (!AI.isLoaded?.(model)) await err(T.loading(model));
      await AI.chat(model, messages, {
        signal: intr.signal, maxTokens,
        onToken: (piece) => { lastChar = piece.slice(-1); out(piece); },
      }).then((text) => messages.push({ role: "assistant", content: text }));
    } catch (e) {
      if (!intr.interrupted()) { await err((lastChar === "\n" ? "" : "\n") + T.failed(e?.message || e)); return 1; }
    } finally { intr.stop(); }
    if (lastChar !== "\n") await out("\n");
    return intr.interrupted() ? 130 : 0;
  };

  if (!interactive) {
    let question = args.join(" ");
    if (stdin && !stdin.tty) {
      const piped = new TextDecoder().decode(await readAll(stdin)).trimEnd();
      if (piped) question = question ? `${question}\n\n${T.piped}\n${piped}` : piped;
    }
    if (!question.trim()) { await out(T.help); return 2; }
    messages.push({ role: "user", content: question });
    return answer();
  }

  await err(T.chat(model));
  for (;;) {
    await err(">>> ");
    const line = await readLine(stdin);
    if (line === null) { await err("\n"); return 0; }
    const q = line.text.trim();
    if (!q) continue;
    if (q === "/bye" || q === "/exit") return 0;
    messages.push({ role: "user", content: q });
    const code = await answer();
    if (code !== 0) return code;
  }
}
