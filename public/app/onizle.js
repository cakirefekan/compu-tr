// The preview of a project's web pages: /onizle/#<folder>/<path> (folder: the project's name in plain
// letters, as in the terminal's home: F.projectFolders).
//
// The page runs in a sandboxed frame (no allow-same-origin): its scripts get an origin of their own, so they
// cannot read or change the IDE's projects (localStorage) even when the page came with a shared link. That
// frame has no service worker, so this page is its server:
// - the page's own stylesheets and scripts are put into it (classic scripts inline; module scripts and the
//   imports between them through an import map of data: URLs);
// - its fetch() and XMLHttpRequest of addresses under /onizle/ are asked here (postMessage) and answered from
//   the projects: a json file is an API (fetch("veri.json"), fetch("api/ogrenciler") finds ogrenciler.json),
//   any project's files by their address (/onizle/<folder>/<path>). GET only: the files are the data;
// - a link to another page of the project opens it here; other links open in a new tab;
// - localStorage and sessionStorage are kept in memory for the page's visit (its origin has none).
// A change saved in the IDE (another tab: the storage event) shows at once.
import * as F from "./files.js";
import { pickUiLang, makeUiT } from "./strings.js";
import * as S from "./serve.js";

const ui = pickUiLang(), t = makeUiT(ui);
document.documentElement.lang = ui;
const $ = (id) => document.getElementById(id);
const BASE = location.origin + "/onizle/";
const frame = $("frame"), view = $("view");
$("reload").textContent = t("prev_reload");
$("reload").title = t("prev_reload_t");

// the lookup: an address under /onizle/ -> a project's file (app/serve.js, also what the IDE's other parts use)
const locate = (url) => (url.startsWith(BASE) ? S.locate(url) : null);
const { shown, fileAt, extOf } = S;
const answer = (url, method) => S.serve(url, method);

// relative imports of a module, as absolute addresses (a data: module has no address of its own to resolve them)
const IMPORT = /(\bimport\s*(?:[\w*{}\s,$]+\s*from\s*)?|\bexport\s*(?:[\w*{}\s,$]+\s*)from\s*|\bimport\s*\(\s*)(["'])(\.{1,2}\/[^"']+)\2/g;
const absImports = (code, url) => code.replace(IMPORT, (m, pre, q, spec) => pre + q + new URL(spec, url).href + q);

// the script put first into the page: its fetch, XMLHttpRequest, storage and links
const shim = (page) => `(() => {
  const BASE = ${JSON.stringify(BASE)}, PAGE = ${JSON.stringify(page)};
  let n = 0; const wait = new Map();
  addEventListener("message", (e) => { const d = e.data; if (e.source === parent && d && d.type === "computr:res") { const w = wait.get(d.n); if (w) { wait.delete(d.n); w(d); } } });
  const ask = (url, method) => new Promise((res) => { const k = ++n; wait.set(k, res); parent.postMessage({ type: "computr:req", n: k, url, method }, "*"); });
  const abs = (u) => new URL(u, document.baseURI).href;
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    init = init || {};
    const url = abs(typeof input === "string" || input instanceof URL ? String(input) : input.url);
    if (!url.startsWith(BASE)) return realFetch(input, init);
    const method = String(init.method || (input && input.method) || "GET").toUpperCase();
    const r = await ask(url, method);
    return new Response(r.status === 204 || method === "HEAD" ? null : r.text, { status: r.status, headers: { "Content-Type": r.ctype } });
  };
  const RealXHR = window.XMLHttpRequest;
  window.XMLHttpRequest = function () {
    const x = new RealXHR(), self = this;
    let mine = null, hdrs = {};
    const ev = (name) => { const f = self["on" + name]; if (typeof f === "function") f.call(self, new Event(name)); (self._l[name] || []).forEach(g => g.call(self, new Event(name))); };
    this._l = {};
    this.readyState = 0; this.status = 0; this.responseText = ""; this.response = ""; this.responseType = "";
    this.addEventListener = (k, f) => { (self._l[k] = self._l[k] || []).push(f); x.addEventListener(k, f); };
    this.open = (method, url, ...rest) => { const a = abs(url); if (a.startsWith(BASE)) { mine = { method: String(method).toUpperCase(), url: a }; self.readyState = 1; ev("readystatechange"); } else { mine = null; x.open(method, url, ...rest); } };
    this.setRequestHeader = (k, v) => { if (!mine) x.setRequestHeader(k, v); };
    this.getResponseHeader = (k) => (mine ? (String(k).toLowerCase() === "content-type" ? hdrs.ctype : null) : x.getResponseHeader(k));
    this.getAllResponseHeaders = () => (mine ? "content-type: " + hdrs.ctype + "\\r\\n" : x.getAllResponseHeaders());
    this.abort = () => { if (!mine) x.abort(); };
    this.send = (body) => {
      if (!mine) { ["readyState", "status", "responseText", "response"].forEach(k => Object.defineProperty(self, k, { get: () => x[k], configurable: true }));
        x.onreadystatechange = () => ev("readystatechange"); x.onload = () => ev("load"); x.onerror = () => ev("error"); x.onloadend = () => ev("loadend");
        x.responseType = self.responseType; x.send(body); return; }
      ask(mine.url, mine.method).then((r) => {
        hdrs = r; self.status = r.status; self.statusText = r.status === 200 ? "OK" : "";
        self.responseText = r.text; self.response = self.responseType === "json" ? (() => { try { return JSON.parse(r.text); } catch { return null; } })() : r.text;
        self.readyState = 4; ev("readystatechange"); ev("load"); ev("loadend");
      });
    };
  };
  const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(String(k)) ? m.get(String(k)) : null), setItem: (k, v) => { m.set(String(k), String(v)); },
    removeItem: (k) => { m.delete(String(k)); }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } }; };
  for (const k of ["localStorage", "sessionStorage"]) { try { window[k].length; } catch { try { Object.defineProperty(window, k, { value: mem(), configurable: true }); } catch {} } }
  document.addEventListener("click", (e) => {
    const a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
    const url = abs(a.getAttribute("href"));
    if (url.split("#")[0] === PAGE && url.includes("#")) return;           // a place on this page
    e.preventDefault();
    if (url.startsWith(BASE)) parent.postMessage({ type: "computr:nav", url }, "*");
    else window.open(url, "_blank", "noopener");
  });
  const tell = (msg, line, src) => parent.postMessage({ type: "computr:error", msg: String(msg), line: line || 0, src: src || "" }, "*");
  // errors: the page's, a script or stylesheet that did not load (capture: they do not bubble), console.error
  addEventListener("error", (e) => {
    if (e.target && e.target !== window && e.target.tagName) { tell("load: " + (e.target.src || e.target.href || e.target.tagName.toLowerCase())); return; }
    tell(e.message || e.error || e, e.lineno, e.filename);
  }, true);
  const ce = console.error.bind(console);
  console.error = (...a) => { ce(...a); tell(a.map(x => (x && x.message) || String(x)).join(" ")); };
  addEventListener("unhandledrejection", (e) => parent.postMessage({ type: "computr:error", msg: String(e.reason && e.reason.message || e.reason), line: 0, src: "" }, "*"));
})();`;

// a page of the project, ready for the frame
function pageDoc(at, file) {
  const dir = file.includes("/") ? file.slice(0, file.lastIndexOf("/") + 1) : "";
  const root = BASE + at.folder + "/", base = root + dir, page = root + file;
  const doc = new DOMParser().parseFromString(at.p.files[file], "text/html");
  const imports = {};
  for (const [f, text] of Object.entries(at.p.files)) {
    if (!shown(at.p, f) || !/\.(m?js)$/i.test(f)) continue;
    imports[root + f] = "data:text/javascript;charset=utf-8," + encodeURIComponent(absImports(text, root + f));
  }
  for (const l of doc.querySelectorAll('link[rel~="stylesheet"][href]')) {
    const url = new URL(l.getAttribute("href"), base).href, r = url.startsWith(BASE) ? answer(url, "GET") : null;
    if (!r || r.status !== 200) continue;
    const st = doc.createElement("style");
    if (l.media) st.media = l.media;
    st.textContent = r.text;
    l.replaceWith(st);
  }
  for (const sc of doc.querySelectorAll("script[src]")) {
    const url = new URL(sc.getAttribute("src"), base).href;
    if (!url.startsWith(BASE)) continue;
    const r = answer(url, "GET");
    sc.removeAttribute("src");
    if (r.status !== 200) { sc.textContent = `console.error(${JSON.stringify(t("prev_no_file", { path: url.slice(root.length) }))});`; continue; }
    sc.textContent = sc.type === "module" ? `import ${JSON.stringify(url)};` : r.text;
  }
  const head = doc.head;
  const im = doc.createElement("script"); im.type = "importmap"; im.textContent = JSON.stringify({ imports });
  const sh = doc.createElement("script"); sh.textContent = shim(page);
  const b = doc.createElement("base"); b.href = base;
  head.prepend(b, sh, im);
  if (!doc.querySelector("meta[charset]")) { const m = doc.createElement("meta"); m.setAttribute("charset", "utf-8"); head.prepend(m); }
  return "<!DOCTYPE html>\n" + doc.documentElement.outerHTML;
}

// what the address shows: a page in the frame, another file as text (with how a page fetches it), a folder's files
let cur = null;                      // {folder, id, file}
function showErr(msg) { $("err").hidden = !msg; $("err").textContent = msg || ""; }
function setAddr(folder, path) {
  const a = $("addr");
  a.replaceChildren("/onizle/", Object.assign(document.createElement("b"), { textContent: folder + "/" + path }));
  a.title = BASE + folder + "/" + path;
}
function render() {
  showErr("");
  const h = decodeURIComponent(location.hash.slice(1));
  const at = locate(BASE + h);
  const folder = at?.folder || "", path = at?.path || "";
  setAddr(folder, path);
  if (!at || !at.p) { cur = null; return showView(t("prev_no_project", { name: folder }), null); }
  document.title = `${at.p.name} - ${t("prev_title")}`;
  const file = fileAt(at.p, path);
  cur = { folder, id: at.id, file };
  if (!file) return listing(at);
  if (/\.html?$/i.test(file)) {
    view.hidden = true; frame.hidden = false;
    frame.title = at.p.name;
    frame.srcdoc = pageDoc(at, file);
    return;
  }
  // a data file: as it is, with its address for a page's fetch
  const url = "/onizle/" + folder + "/" + file;
  const box = document.createElement("div");
  const p = document.createElement("p");
  p.append(t("prev_api_use") + " ", Object.assign(document.createElement("code"), { textContent: `fetch("${file}")` }), " " + t("prev_api_or") + " ", Object.assign(document.createElement("code"), { textContent: `fetch("${url}")` }));
  let text = at.p.files[file];
  if (extOf(file) === "json") { try { text = JSON.stringify(JSON.parse(text), null, 2); } catch (e) { showErr(t("prev_bad_json", { msg: e.message })); } }
  box.append(p, Object.assign(document.createElement("pre"), { textContent: text }));
  showView(file, box);
}
function showView(title, body) {
  frame.hidden = true; frame.removeAttribute("srcdoc");
  view.hidden = false;
  view.replaceChildren(Object.assign(document.createElement("h1"), { textContent: title }), ...(body ? [body] : []));
}
// a folder with no index.html: its files, each a link
function listing(at) {
  const pre = at.path && !at.path.endsWith("/") ? at.path + "/" : at.path;
  const files = Object.keys(at.p.files).filter(f => shown(at.p, f) && f.startsWith(pre)).sort();
  const ul = document.createElement("ul");
  for (const f of files) {
    const li = document.createElement("li");
    li.append(Object.assign(document.createElement("a"), { href: "#" + at.folder + "/" + f, textContent: f.slice(pre.length) }));
    ul.append(li);
  }
  const box = document.createElement("div");
  box.append(Object.assign(document.createElement("p"), { textContent: files.length ? t("prev_list_hint") : t("prev_empty") }), ul);
  showView(`${at.p.name}/${pre}`, box);
}

addEventListener("message", (e) => {
  if (e.source !== frame.contentWindow || !e.data) return;
  const d = e.data;
  if (d.type === "computr:req") { const r = answer(String(d.url), String(d.method || "GET").toUpperCase()); e.source.postMessage({ type: "computr:res", n: d.n, ...r }, "*"); }
  else if (d.type === "computr:nav") { const u = String(d.url); if (u.startsWith(BASE)) location.hash = u.slice(BASE.length); }
  else if (d.type === "computr:error") { const src = String(d.src || ""); showErr(d.msg + (d.line && !src.startsWith("data:") ? ` (${t("prev_line", { n: d.line })})` : "")); }
});
addEventListener("hashchange", render);
$("reload").addEventListener("click", render);
// saved in the IDE (another tab): the page again
let again = 0;
addEventListener("storage", (e) => {
  if (!cur || (e.key !== "computr:project:" + cur.id && e.key !== "computr:projects")) return;
  clearTimeout(again); again = setTimeout(render, 250);
});
render();
