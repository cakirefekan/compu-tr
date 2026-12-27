// The preview's server (app/onizle.js), with no page of its own: what an address under /onizle/ answers,
// from the projects in this browser (localStorage). /onizle/<folder>/<path>: folder is the project's name in
// plain letters (F.projectFolders, as in the terminal's home); path names a file as typed, else with .json,
// /index.json, /index.html or .html ("" and "x/": index.html). A json file is an API: GET
// /onizle/okul/api/ogrenciler gives okul's api/ogrenciler.json. GET and HEAD only (the files are the data);
// hidden files (an exercise's) are never served.
//   serve(address, method = "GET") -> {status, ctype, text}
// address: "/onizle/okul/api/ogrenciler", or a whole URL ("https://ide.compu.tr/onizle/...", any origin:
// only its path counts). Errors come as JSON: {"error": "..."} (404 no project or file, 405 another method).
// Also: locate(address) -> {folder, id, p, path} (p null: no such project), fileAt(p, path), typeOf(path).
import * as F from "./files.js";
import { pickUiLang, makeUiT } from "./strings.js";

const TYPES = { html: "text/html", htm: "text/html", css: "text/css", js: "text/javascript", mjs: "text/javascript", json: "application/json",
  txt: "text/plain", csv: "text/csv", md: "text/markdown", xml: "application/xml", svg: "image/svg+xml", yaml: "text/yaml", yml: "text/yaml",
  java: "text/plain", c: "text/plain", h: "text/plain", sql: "text/plain", py: "text/plain" };
export const extOf = (p) => (/\.([^./]+)$/.exec(p)?.[1] || "").toLowerCase();
export const typeOf = (p) => (TYPES[extOf(p)] || "text/plain") + "; charset=utf-8";
const JSON_TYPE = "application/json; charset=utf-8";
let t = null;
const tt = (k, v) => (t ||= makeUiT(pickUiLang()))(k, v);

// the path of an address: "/onizle/..." as it is, a whole URL's path
const pathOfAddress = (a) => { const s = String(a); try { return /^[a-z][\w+.-]*:/i.test(s) ? new URL(s).pathname + new URL(s).search : s; } catch { return s; } };
export function locate(address) {
  const p0 = pathOfAddress(address);
  if (!p0.startsWith("/onizle/")) return null;
  let rest = p0.slice("/onizle/".length).split(/[?#]/)[0];
  try { rest = decodeURIComponent(rest); } catch { }
  const i = rest.indexOf("/");
  const folder = i < 0 ? rest : rest.slice(0, i), path = i < 0 ? "" : rest.slice(i + 1);
  const id = F.projectFolders().byFolder.get(folder);
  const p = id ? F.loadProject(id) : null;
  return p ? { folder, id, p, path } : { folder, id: null, p: null, path };
}
export const shown = (p, x) => p.files[x] !== undefined && !(p.hidden || []).includes(x);
export function fileAt(p, path) {
  const tries = path === "" || path.endsWith("/") ? [path + "index.html"] : [path, path + ".json", path + "/index.json", path + "/index.html", path + ".html"];
  return tries.find(x => shown(p, x)) ?? null;
}
export function serve(address, method = "GET") {
  method = String(method || "GET").toUpperCase();
  const at = locate(address);
  if (!at || !at.p) return { status: 404, ctype: JSON_TYPE, text: JSON.stringify({ error: tt("prev_no_project", { name: at?.folder || "" }) }) };
  const f = fileAt(at.p, at.path);
  if (!f) return { status: 404, ctype: JSON_TYPE, text: JSON.stringify({ error: tt("prev_no_file", { path: at.path }) }) };
  if (method !== "GET" && method !== "HEAD") return { status: 405, ctype: JSON_TYPE, text: JSON.stringify({ error: tt("prev_get_only", { method }) }) };
  return { status: 200, ctype: typeOf(f), text: method === "HEAD" ? "" : at.p.files[f] };
}
