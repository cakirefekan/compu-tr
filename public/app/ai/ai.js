// compu.tr AI: small language models that run in the reader's browser (the terminal's computrai
// command, app/ai/command.js). llama.cpp through wllama (vendor/wllama): WebGPU where the browser
// has it, otherwise WebAssembly on the CPU (several threads, since the page is cross-origin
// isolated). Models are GGUF files from Hugging Face, downloaded by the browser when asked for
// (pull) and kept in its storage (OPFS); compu.tr does not host them. Nothing here loads until
// the command runs.

const WASM = new URL("../vendor/wllama/wasm/wllama.wasm", import.meta.url).href;
const HF = "https://huggingface.co";

// The models computrai knows by a short name (all Apache-2.0). kv: bytes of KV cache per token of
// context (layers x KV heads x head size x 2 x 2 bytes), for the memory a model needs. Any GGUF on Hugging Face can be
// named too: hf:owner/repo/file.gguf
export const MODELS = [
  { name: "qwen2.5-coder:0.5b", kv: 12288, repo: "Qwen/Qwen2.5-Coder-0.5B-Instruct-GGUF", file: "qwen2.5-coder-0.5b-instruct-q4_k_m.gguf", size: 491400064, license: "Apache-2.0", about: { tr: "kod için, küçük", en: "for code, small" } },
  { name: "qwen2.5-coder:1.5b", kv: 28672, repo: "Qwen/Qwen2.5-Coder-1.5B-Instruct-GGUF", file: "qwen2.5-coder-1.5b-instruct-q4_k_m.gguf", size: 1117320768, license: "Apache-2.0", about: { tr: "kod için, daha iyi", en: "for code, better" } },
  { name: "qwen3:0.6b", kv: 114688, repo: "Qwen/Qwen3-0.6B-GGUF", file: "Qwen3-0.6B-Q8_0.gguf", size: 639446688, license: "Apache-2.0", about: { tr: "genel, çok dilli", en: "general, multilingual" }, kwargs: { enable_thinking: false } },
  { name: "qwen3:1.7b", kv: 114688, repo: "Qwen/Qwen3-1.7B-GGUF", file: "Qwen3-1.7B-Q8_0.gguf", size: 1834426016, license: "Apache-2.0", about: { tr: "genel, çok dilli, daha iyi", en: "general, multilingual, better" }, kwargs: { enable_thinking: false }, nctx: 8192 },
  { name: "qwen2.5:0.5b", kv: 12288, repo: "Qwen/Qwen2.5-0.5B-Instruct-GGUF", file: "qwen2.5-0.5b-instruct-q4_k_m.gguf", size: 491400032, license: "Apache-2.0", about: { tr: "genel, küçük", en: "general, small" } },
  { name: "smollm2:360m", kv: 40960, repo: "HuggingFaceTB/SmolLM2-360M-Instruct-GGUF", file: "smollm2-360m-instruct-q8_0.gguf", size: 386404992, license: "Apache-2.0", about: { tr: "en küçüğü, yalnızca İngilizce", en: "the smallest, English only" } },
];

// Phones and tablets: the browser gives a page far less memory than a computer does, and closes it
// (iOS Safari: "A problem repeatedly occurred") when a model does not fit. There a model runs with a
// shorter context, and only if what it needs (weights + KV cache + work space) stays under a budget.
const ua = typeof navigator === "undefined" ? "" : navigator.userAgent || "";
export const PHONE = /iPhone|iPad|iPod|Android/.test(ua) ||
  (typeof navigator !== "undefined" && navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const PHONE_CTX = 2048, PHONE_BUDGET = 1.2e9, WORK = 150e6;
export const ctxFor = (m) => (PHONE ? Math.min(m.nctx || 4096, PHONE_CTX) : m.nctx || 4096);
// bytes a model needs in memory (size: its file's, when known); a model of unknown size is let through
export const memoryNeed = (m, size = m.size) => (size ? size + (m.kv ? m.kv * ctxFor(m) : size * 0.25) + WORK : 0);
export const fits = (m, size = m.size) => !PHONE || memoryNeed(m, size) <= PHONE_BUDGET;

// computrai's own model: questions without -m use it, and only it runs the agent (computrai agent;
// Qwen3 is trained to call tools). The others can be downloaded and asked with -m.
export const DEFAULT = "qwen3:1.7b";

// a model by its short name or as hf:owner/repo/file.gguf -> {name, repo, file, url, size?, ...} or null
export function resolve(name) {
  let m = MODELS.find((k) => k.name === name);
  if (!m) {
    const hf = /^hf:([\w.-]+\/[\w.-]+)\/(.+\.gguf)$/i.exec(name || "");
    if (hf) m = { name, repo: hf[1], file: hf[2], license: null, about: null };
  }
  return m ? { ...m, url: `${HF}/${m.repo}/resolve/main/${m.file}` } : null;
}

let lib = null, manager = null;
async function wllama() {
  lib ||= import("../vendor/wllama/index.js");
  const L = await lib;
  manager ||= new L.ModelManager({ allowOffline: true, logger: L.LoggerWithoutDebug });
  return L;
}

// the models in the browser's storage: [{name, url, size}] (a model not in MODELS by its hf: name)
export async function downloaded() {
  await wllama();
  const out = [];
  for (const m of await manager.getModels()) {
    if (m.validate() !== "valid") continue;
    const known = MODELS.find((k) => resolve(k.name).url === m.url);
    const hf = /^https:\/\/huggingface\.co\/([^/]+\/[^/]+)\/resolve\/[^/]+\/(.+)$/.exec(m.url);
    out.push({ name: known ? known.name : hf ? `hf:${hf[1]}/${hf[2]}` : m.url, url: m.url, size: m.size });
  }
  return out;
}

// free space in the browser's storage (bytes), or null if the browser does not say
export async function freeSpace() {
  try { const e = await navigator.storage.estimate(); return e.quota - e.usage; } catch { return null; }
}

// download a model into the browser. onProgress({loaded, total}); signal: an AbortSignal
export async function pull(name, { onProgress, signal } = {}) {
  const m = resolve(name);
  if (!m) throw new Error("unknown model");
  await wllama();
  try { await navigator.storage.persist?.(); } catch { /* the browser may keep it anyway */ }
  await manager.downloadModel(m.url, { progressCallback: onProgress, signal });
}

export async function remove(name) {
  const m = resolve(name);
  await wllama();
  const found = m && (await manager.getModels()).find((x) => x.url === m.url);
  if (!found) return false;
  if (loaded?.name === name) await unload();
  await found.remove();
  return true;
}

// one model is loaded at a time, and stays loaded for the next question
let engine = null, loaded = null;
async function unload() {
  const e = engine;
  engine = null; loaded = null;
  if (e) try { await e.exit(); } catch { /* already gone */ }
}
async function load(m) {
  if (loaded?.name === m.name && engine) return engine;
  await unload();
  const L = await wllama();
  const model = (await manager.getModels()).find((x) => x.url === m.url && x.validate() === "valid");
  if (!model) { const e = new Error("not downloaded"); e.code = "NOT_PULLED"; throw e; }
  if (!fits(m, model.size)) { const e = new Error("too big for this device"); e.code = "TOO_BIG"; e.need = memoryNeed(m, model.size); throw e; }
  const w = new L.Wllama({ default: WASM }, { modelManager: manager, logger: L.LoggerWithoutDebug, suppressNativeLog: true, allowOffline: true });
  // the agent's model gets a longer context (files and command output go into it): for qwen3:1.7b
  // at 8192 the KV cache is about 0.9 GB; phones get a shorter context (ctxFor)
  await w.loadModel(model, { n_ctx: ctxFor(m) });
  engine = w; loaded = m;
  return w;
}

// a chat answer, streamed: messages [{role, content}]; onToken(text) for each piece; signal aborts.
// -> the whole answer
// kwargs: the chat template's options over the model's own (the agent turns Qwen3's thinking on)
export async function chat(name, messages, { onToken, signal, maxTokens = 512, temperature = 0.6, kwargs } = {}) {
  const m = resolve(name);
  if (!m) throw new Error("unknown model");
  const w = await load(m);
  let text = "";
  await w.createChatCompletion({
    messages, stream: true, max_tokens: maxTokens, temperature, abortSignal: signal,
    ...(m.kwargs || kwargs ? { chat_template_kwargs: { ...m.kwargs, ...kwargs } } : {}),
    onData: (chunk) => {
      const piece = chunk.choices?.[0]?.delta?.content;
      if (piece) { text += piece; onToken?.(piece); }
    },
  });
  return text;
}

// a chat answer with tools (OpenAI-style [{type: "function", function: {name, description,
// parameters}}]): the model's own chat template gives it the tools and llama.cpp reads its calls.
// -> {text, toolCalls: [{name, arguments (a JSON string)}]}
export async function chatTools(name, messages, { tools, onToken, signal, maxTokens = 700, temperature = 0.3, kwargs } = {}) {
  const m = resolve(name);
  if (!m) throw new Error("unknown model");
  const w = await load(m);
  let text = "";
  const calls = [];
  await w.createChatCompletion({
    messages, tools, stream: true, max_tokens: maxTokens, temperature, abortSignal: signal,
    ...(m.kwargs || kwargs ? { chat_template_kwargs: { ...m.kwargs, ...kwargs } } : {}),
    onData: (chunk) => {
      const d = chunk.choices?.[0]?.delta || {};
      if (d.content) { text += d.content; onToken?.(d.content); }
      for (const tc of d.tool_calls || []) {
        const i = tc.index ?? calls.length;
        calls[i] ||= { name: "", arguments: "" };
        if (tc.function?.name) calls[i].name += tc.function.name;
        if (tc.function?.arguments) calls[i].arguments += tc.function.arguments;
      }
    },
  });
  return { text, toolCalls: calls.filter(Boolean) };
}

export const isLoaded = (name) => !!engine && loaded?.name === name;
export const gpu = () => !!navigator.gpu;
