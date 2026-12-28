// A headless Chrome of its own for the browser checks here: page(work) runs work({run, send}) and closes it.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";


const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
export const sleep = (ms) => new Promise(r => setTimeout(r, ms));
export async function page(work) {
  const dir = mkdtempSync(join(tmpdir(), "bench-"));
  const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--no-first-run", "--enable-unsafe-swiftshader", "--window-size=1440,900", "about:blank"], { stdio: "ignore" });
  let ws;
  try {
    const portFile = join(dir, "DevToolsActivePort");
    for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
    await sleep(100);
    const port = readFileSync(portFile, "utf8").split("\n")[0];
    ws = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === "page").webSocketDebuggerUrl);
    await new Promise(r => ws.addEventListener("open", r));
    let id = 0; const wait = new Map();
    ws.addEventListener("message", (e) => { const m = JSON.parse(e.data), w = m.id && wait.get(m.id); if (w) { wait.delete(m.id); m.error ? w[1](new Error(m.error.message)) : w[0](m.result); } });
    const send = (method, params = {}) => new Promise((a, b) => { wait.set(++id, [a, b]); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (code) => { const r = await send("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true, replMode: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    await send("Page.enable"); await send("Runtime.enable");
    await work({ run, send, pid: chrome.pid, ws });
  } finally {
    try { ws && ws.close(); } catch { /* gone already */ }
    const gone = new Promise(r => chrome.on("exit", r)); chrome.kill(); await gone;
    try { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch { /* the system clears it */ }
  }
}
