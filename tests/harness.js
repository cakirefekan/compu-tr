// Local test helpers (served by scripts/dev-router.php at /__tests/): build and run a Java project
// in the browser with public/app/project.js, and compare with the output of the real JDK 25.
import * as P from "/app/project.js";

export async function runJava(files, input = "", openPath = "Main.java", { onText, onWaiting, locale } = {}) {
  const t0 = performance.now();
  const main = P.pickMain("java", files, openPath);
  if (!main) return { buildMs: 0, diagnostics: [{ file: null, line: 0, message: "main bulunamadı" }] };
  const b = await P.build("java", files, main);
  const buildMs = Math.round(performance.now() - t0);
  if (!b.ok) return { buildMs, diagnostics: b.diagnostics };
  let out = "";
  const r = P.run("java", b.wasm, { onText: (s, k) => { out += k === "err" ? s.replace(/^/gm, "[err] ") : s; onText?.(s, k); }, onWaiting, locale });
  if (input !== null) { if (input) r.input(input); r.end(); }
  const t1 = performance.now();
  return { buildMs, handle: r, done: r.promise.then(res => ({ res, out, runMs: Math.round(performance.now() - t1) })) };
}

export async function conformance(name) {
  const base = `/__tests/conformance/${name}/`;
  const index = await fetch("/__tests/conformance/index.json").then(r => r.json());
  const t = index.find(x => x.name === name);
  const files = {};
  for (const f of t.files) files[f] = await fetch(base + f).then(r => r.text());
  const input = t.input ? await fetch(base + "input.txt").then(r => r.text()) : "";
  const expected = await fetch(base + "expected.txt").then(r => r.text());
  // the expected output comes from JDK 25 started with en-GB (tests/expect.py)
  const r = await runJava(files, input, "Main.java", { locale: "en-GB" });
  if (r.diagnostics) return { name, buildMs: r.buildMs, pass: false, diagnostics: r.diagnostics };
  const { res, out, runMs } = await r.done;
  let got = out;
  if (res.status === "crash") got += `[exception] ${res.error}\n`;
  const g = got.split("\n"), e = expected.split("\n"), diff = [];
  for (let i = 0; i < Math.max(g.length, e.length); i++) if (g[i] !== e[i]) diff.push({ line: i + 1, got: g[i], expected: e[i] });
  return { name, buildMs: r.buildMs, runMs, status: res.status, pass: diff.length === 0, diff };
}

export { browserLocale } from "/app/project.js";
export const tests = () => fetch("/__tests/conformance/index.json").then(r => r.json());
