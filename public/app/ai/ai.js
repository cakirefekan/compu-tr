// compu.tr AI: small language models that run in the reader's browser (the terminal's computrai
// command, app/ai/command.js). llama.cpp through wllama (vendor/wllama): WebGPU where the browser
// has it, otherwise WebAssembly on the CPU (several threads, since the page is cross-origin
// isolated). Models are GGUF files from Hugging Face, downloaded by the browser when asked for
// (pull) and kept in its storage (OPFS); compu.tr does not host them. Nothing here loads until
// the command runs.

const WASM = new URL("../vendor/wllama/wasm/wllama.wasm", import.meta.url).href;
const HF = "https://huggingface.co";

// The models computrai knows by a short name (all Apache-2.0). Any GGUF on Hugging Face can be
// named too: hf:owner/repo/file.gguf
export const MODELS = [
  { name: "qwen2.5-coder:0.5b", repo: "Qwen/Qwen2.5-Coder-0.5B-Instruct-GGUF", file: "qwen2.5-coder-0.5b-instruct-q4_k_m.gguf", size: 491400064, license: "Apache-2.0", about: { tr: "kod için, küçük", en: "for code, small" } },
  { name: "qwen2.5-coder:1.5b", repo: "Qwen/Qwen2.5-Coder-1.5B-Instruct-GGUF", file: "qwen2.5-coder-1.5b-instruct-q4_k_m.gguf", size: 1117320768, license: "Apache-2.0", about: { tr: "kod için, daha iyi", en: "for code, better" } },
  { name: "qwen3:0.6b", repo: "Qwen/Qwen3-0.6B-GGUF", file: "Qwen3-0.6B-Q8_0.gguf", size: 639446688, license: "Apache-2.0", about: { tr: "genel, çok dilli", en: "general, multilingual" }, kwargs: { enable_thinking: false } },
  { name: "qwen3:1.7b", repo: "Qwen/Qwen3-1.7B-GGUF", file: "Qwen3-1.7B-Q8_0.gguf", size: 1834426016, license: "Apache-2.0", about: { tr: "genel, çok dilli, daha iyi", en: "general, multilingual, better" }, kwargs: { enable_thinking: false } },
  { name: "qwen2.5:0.5b", repo: "Qwen/Qwen2.5-0.5B-Instruct-GGUF", file: "qwen2.5-0.5b-instruct-q4_k_m.gguf", size: 491400032, license: "Apache-2.0", about: { tr: "genel, küçük", en: "general, small" } },
  { name: "smollm2:360m", repo: "HuggingFaceTB/SmolLM2-360M-Instruct-GGUF", file: "smollm2-360m-instruct-q8_0.gguf", size: 386404992, license: "Apache-2.0", about: { tr: "en küçüğü, yalnızca İngilizce", en: "the smallest, English only" } },
];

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
  const w = new L.Wllama({ default: WASM }, { modelManager: manager, logger: L.LoggerWithoutDebug, suppressNativeLog: true, allowOffline: true });
  await w.loadModel(model, { n_ctx: 4096 });
  engine = w; loaded = m;
  return w;
}

// a chat answer, streamed: messages [{role, content}]; onToken(text) for each piece; signal aborts.
// -> the whole answer
export async function chat(name, messages, { onToken, signal, maxTokens = 512, temperature = 0.6 } = {}) {
  const m = resolve(name);
  if (!m) throw new Error("unknown model");
  const w = await load(m);
  let text = "";
  await w.createChatCompletion({
    messages, stream: true, max_tokens: maxTokens, temperature, abortSignal: signal,
    ...(m.kwargs ? { chat_template_kwargs: m.kwargs } : {}),
    onData: (chunk) => {
      const piece = chunk.choices?.[0]?.delta?.content;
      if (piece) { text += piece; onToken?.(piece); }
    },
  });
  return text;
}

export const isLoaded = (name) => !!engine && loaded?.name === name;
export const gpu = () => !!navigator.gpu;
