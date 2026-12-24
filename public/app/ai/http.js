// compu.tr: the page's side of java.net.http (the net-http classlib module; runtime/run-worker.js,
// app/project.js run). A Java program's HttpClient.send comes here as text and gets an answer:
//   http://localhost:11434 (also 127.0.0.1, [::1])  compu.tr AI: a small Ollama API on the language
//       models running in this browser (app/ai/ai.js, the terminal's computrai command), so code
//       written for Ollama runs unchanged. POST /api/chat, POST /api/generate, GET /api/tags,
//       GET /api/ps, GET /api/version, GET / ("Ollama is running"). Models by Ollama's names
//       (qwen3:0.6b) or hf:owner/repo/file.gguf; one that is not downloaded is "not found", as in
//       Ollama, with the computrai pull command that downloads it.
//   /onizle/<folder>/<path> on this page's host, a compu.tr host or localhost (default port)
//       the projects' files as the preview serves them (app/serve.js): GET /onizle/okul/api/ogrenciler
//       gives okul's api/ogrenciler.json, so a JSON file is a read-only API for programs too.
//   another port of this computer  refused (nothing listens there), as on a JVM.
//   any other address  fetched by the browser; the server must allow it (CORS).
// handle(request, signal) -> {status, text}: status is the HTTP status, or negative for a failure
// (-1 refused, -2 timeout, -3 other; text is then the message); text is "name: value" header lines,
// an empty line and the body. The request: method, URL, timeout and connect timeout in ms (-1:
// none), header lines, an empty line, the body.
import * as ai from "./ai.js";

const OLLAMA_PORT = "11434";
const LOCAL = new Set(["localhost", "127.0.0.1", "[::1]", "::1", "0.0.0.0"]);

function parse(req) {
  let pos = 0;
  const line = () => {
    const end = req.indexOf("\n", pos);
    const s = end < 0 ? req.slice(pos) : req.slice(pos, end);
    pos = end < 0 ? req.length : end + 1;
    return s;
  };
  const method = line(), url = line(), timeout = +line(), connectTimeout = +line();
  const headers = [];
  while (pos < req.length) {
    const h = line();
    if (h === "") break;
    const i = h.indexOf(":");
    if (i > 0) headers.push([h.slice(0, i).trim(), h.slice(i + 1).trim()]);
  }
  return { method, url, timeout, connectTimeout, headers, body: req.slice(pos) };
}

const answer = (status, body, type = "application/json; charset=utf-8") =>
  ({ status, text: `content-type: ${type}\n\n${body}` });
const json = (status, value) => answer(status, JSON.stringify(value));
const fail = (status, text) => ({ status, text });

// ai: false where the page has computrai off: nothing listens at compu.tr AI's address either
export async function handle(text, signal, { ai = true } = {}) {
  const r = parse(text);
  let url;
  try { url = new URL(r.url); } catch { return fail(-3, "compu.tr: invalid URL " + r.url); }
  const local = LOCAL.has(url.hostname);
  const port = url.port || (url.protocol === "https:" ? "443" : "80");
  if (url.pathname.startsWith("/onizle/") && (url.host === self.location?.host || /(^|\.)compu\.tr$/.test(url.hostname) || (local && !url.port))) {
    const { serve } = await import("../serve.js");
    const a = serve(url.pathname + url.search, r.method);
    return { status: a.status, text: `content-type: ${a.ctype}\ncontent-length: ${new TextEncoder().encode(a.text).length}\n\n${a.text}` };
  }
  if (local && (port !== OLLAMA_PORT || !ai)) return fail(-1, "Connection refused");
  // the request's own timeout: the answer is given up (and the model stopped) after it
  const stop = new AbortController();
  const onAbort = () => stop.abort();
  signal?.addEventListener("abort", onAbort);
  let timer = 0;
  const timedOut = new Promise((resolve) => {
    if (r.timeout > 0) timer = setTimeout(() => { stop.abort(); resolve(fail(-2, "request timed out")); }, r.timeout);
  });
  try {
    const work = local ? ollama(r, url, stop.signal) : fetched(r, url, stop.signal);
    return await Promise.race([work, timedOut]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

// ---------- another address: the browser fetches it ----------
const FORBIDDEN = new Set(["accept-charset", "accept-encoding", "connection", "content-length", "cookie", "date", "host", "keep-alive", "origin", "referer", "te", "trailer", "transfer-encoding", "upgrade", "user-agent", "via"]);
async function fetched(r, url, signal) {
  const headers = new Headers();
  for (const [k, v] of r.headers) if (!FORBIDDEN.has(k.toLowerCase())) headers.append(k, v);
  let res;
  try {
    res = await fetch(url, {
      method: r.method, headers, signal, credentials: "omit", redirect: "manual",
      body: r.method === "GET" || r.method === "HEAD" ? undefined : r.body,
    });
  } catch (e) {
    if (signal.aborted) throw e;
    return fail(-3, `compu.tr: cannot reach ${url.origin} (the browser fetches it, so the server must allow it: CORS)`);
  }
  const body = r.method === "HEAD" ? "" : await res.text();
  const lines = [];
  res.headers.forEach((v, k) => lines.push(`${k}: ${v}`));
  return { status: res.status, text: lines.join("\n") + "\n\n" + body };
}

// ---------- http://localhost:11434: Ollama's API on compu.tr AI ----------
async function ollama(r, url, signal) {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const get = r.method === "GET" || r.method === "HEAD";
  if (path === "/") return get ? answer(200, "Ollama is running", "text/plain; charset=utf-8") : answer(405, "405 method not allowed", "text/plain");
  const routes = { "/api/chat": "POST", "/api/generate": "POST", "/api/tags": "GET", "/api/ps": "GET", "/api/version": "GET" };
  if (!routes[path]) return answer(404, "404 page not found", "text/plain");
  if ((routes[path] === "GET") !== get) return answer(405, "405 method not allowed", "text/plain");
  if (path === "/api/version") return json(200, { version: "0.0.0-computr" });
  if (path === "/api/tags") {
    const models = (await ai.downloaded()).map((m) => ({ name: m.name, model: m.name, size: m.size || 0, details: { format: "gguf" } }));
    return json(200, { models });
  }
  if (path === "/api/ps") {
    const models = (await ai.downloaded()).filter((m) => ai.isLoaded(m.name)).map((m) => ({ name: m.name, model: m.name, size: m.size || 0 }));
    return json(200, { models });
  }
  let q;
  try { q = JSON.parse(r.body); } catch (e) { return json(400, { error: "invalid character in request body: " + e.message }); }
  if (!q || typeof q !== "object" || Array.isArray(q)) return json(400, { error: "request body must be a JSON object" });
  if (typeof q.model !== "string" || !q.model) return json(400, { error: "model is required" });
  let messages;
  if (path === "/api/chat") {
    if (q.messages != null && !Array.isArray(q.messages)) return json(400, { error: "messages must be an array" });
    messages = (q.messages || []).map((m) => ({ role: String(m?.role ?? "user"), content: String(m?.content ?? "") }));
  } else {
    messages = [];
    if (typeof q.system === "string" && q.system) messages.push({ role: "system", content: q.system });
    messages.push({ role: "user", content: String(q.prompt ?? "") });
  }
  return generate(q, messages, path === "/api/chat", signal);
}

const notFound = (name) => json(404, { error: `model "${name}" not found, try pulling it first (compu.tr: computrai pull ${name})` });

async function generate(q, messages, chat, signal) {
  const name = q.model;
  const m = ai.resolve(name);
  if (!m) return notFound(name);
  if (!(await ai.downloaded()).some((d) => d.name === m.name)) return notFound(name);
  const o = q.options && typeof q.options === "object" ? q.options : {};
  const temperature = Number.isFinite(o.temperature) ? Math.max(0, o.temperature) : 0.8;
  const maxTokens = Number.isFinite(o.num_predict) && o.num_predict > 0 ? Math.min(o.num_predict, 4096) : 2048;
  const stops = (Array.isArray(o.stop) ? o.stop : typeof o.stop === "string" ? [o.stop] : []).filter((s) => typeof s === "string" && s);
  // think: true lets a thinking model think (its thoughts come back apart); false or unset: the
  // model's own setting in compu.tr (Qwen3 without thinking)
  const kwargs = q.think === true ? { enable_thinking: true } : q.think === false ? { enable_thinking: false } : undefined;
  const started = performance.now();
  const gen = new AbortController();
  const onAbort = () => gen.abort();
  signal.addEventListener("abort", onAbort);
  let text = "", pieces = 0, stopped = false;
  try {
    await ai.chat(m.name, messages, {
      signal: gen.signal, maxTokens, temperature, kwargs,
      onToken: (piece) => {
        if (stopped) return;
        pieces++;
        text += piece;
        // Ollama's options.stop: the answer ends before the first stop sequence
        for (const s of stops) {
          const i = text.indexOf(s);
          if (i >= 0) { text = text.slice(0, i); stopped = true; gen.abort(); return; }
        }
      },
    });
  } catch (e) {
    if (signal.aborted) throw e;
    if (!stopped) {
      if (e?.code === "NOT_PULLED") return notFound(name);
      if (e?.code === "TOO_BIG") return json(500, { error: `model requires more system memory (${(e.need / 2 ** 30).toFixed(1)} GiB) than this device gives a browser page` });
      return json(500, { error: String(e?.message || e) });
    }
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
  // a thinking answer: the thoughts apart, as Ollama gives them with think: true
  let thinking = "";
  if (q.think === true) {
    const t = /^\s*<think>([\s\S]*?)(<\/think>|$)/.exec(text);
    if (t) { thinking = t[1].trim(); text = text.slice(t[0].length).replace(/^\s+/, ""); }
  }
  const ns = Math.round((performance.now() - started) * 1e6);
  const base = { model: name, created_at: new Date().toISOString() };
  const doneReason = !stopped && pieces >= maxTokens ? "length" : "stop";
  const stats = { done: true, done_reason: doneReason, total_duration: ns, load_duration: 0, prompt_eval_count: 0, prompt_eval_duration: 0, eval_count: pieces, eval_duration: ns };
  const message = { role: "assistant", content: text, ...(thinking ? { thinking } : {}) };
  if (q.stream === false) {
    return json(200, chat ? { ...base, message, ...stats } : { ...base, response: text, ...(thinking ? { thinking } : {}), ...stats });
  }
  // stream (Ollama's default): one JSON object a line, then the last one with done: true
  const lines = [];
  if (thinking) lines.push(chat ? { ...base, message: { role: "assistant", content: "", thinking }, done: false } : { ...base, response: "", thinking, done: false });
  if (text) lines.push(chat ? { ...base, message: { role: "assistant", content: text }, done: false } : { ...base, response: text, done: false });
  lines.push(chat ? { ...base, message: { role: "assistant", content: "" }, ...stats } : { ...base, response: "", ...stats });
  return answer(200, lines.map((l) => JSON.stringify(l)).join("\n") + "\n", "application/x-ndjson");
}
