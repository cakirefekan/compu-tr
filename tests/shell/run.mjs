// Tests of the terminal's shell language (public/app/shell.js, sh-run.js) in Node:
//   node tests/shell/run.mjs
// The programs it calls (cat, wc, sort, uniq, tr, head, basename, grep) are small JavaScript
// stand-ins here; in the IDE they are uutils coreutils. Job control (&, wait, kill: scripts/isler.sh)
// needs the terminal itself: run that script in the IDE's Terminal tab (expected output below).
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Shell, ExitSignal } from "../../public/app/sh-run.js";
import { bytesSource, readAll } from "../../public/app/sh-streams.js";

const here = dirname(fileURLToPath(import.meta.url));
const enc = new TextEncoder(), dec = new TextDecoder();
globalThis.performance ??= { now: () => Date.now() };

function makeSys(files) {
  const fs = { files: new Map(), dirs: new Map([["/", 0]]) };
  const norm = (p) => { const o = []; for (const x of p.split("/")) { if (!x || x === ".") continue; if (x === "..") o.pop(); else o.push(x); } return "/" + o.join("/"); };
  const parent = (p) => (p === "/" ? "/" : p.slice(0, p.lastIndexOf("/")) || "/");
  const write = (a, d, append) => {
    const old = append ? fs.files.get(a)?.data ?? new Uint8Array(0) : new Uint8Array(0);
    const n = new Uint8Array(old.length + d.length); n.set(old); n.set(d, old.length);
    fs.files.set(a, { data: n, mtime: Date.now() });
    for (let x = parent(a); x !== "/"; x = parent(x)) fs.dirs.set(x, 0);
  };
  for (const [k, v] of Object.entries(files)) write(k, enc.encode(v));
  const F = {
    abs: (p, cwd) => norm(p.startsWith("/") ? p : cwd + "/" + p), parent,
    isDir: (a) => fs.dirs.has(a), isFile: (a) => fs.files.has(a), read: (a) => fs.files.get(a)?.data ?? null, write,
    list: (dir) => {
      const pre = dir === "/" ? "/" : dir + "/", out = [];
      for (const d of fs.dirs.keys()) if (d !== dir && d.startsWith(pre) && !d.slice(pre.length).includes("/")) out.push([d.slice(pre.length), true]);
      for (const p of fs.files.keys()) if (p.startsWith(pre) && !p.slice(pre.length).includes("/")) out.push([p.slice(pre.length), false]);
      return out.sort();
    },
    mtime: (a) => fs.files.get(a)?.mtime ?? null, size: (a) => fs.files.get(a)?.data.length ?? 0, executable: () => true,
  };
  // stand-ins for coreutils
  const tools = {
    cat: (a, input, rd) => (a.length ? a.map(rd).join("") : input),
    wc: (a, input, rd) => {
      const text = a.filter(x => !x.startsWith("-")).length ? rd(a.find(x => !x.startsWith("-"))) : input;
      if (a.includes("-l")) return String(text.split("\n").length - 1) + "\n";
      if (a.includes("-w")) return String(text.split(/\s+/).filter(Boolean).length) + "\n";
      return String(text.length) + "\n";
    },
    tr: (a, input) => { const un = (x) => x.replace(/\\n/g, "\n"); return input.split(un(a[0])).join(un(a[1])); },
    sort: (a, input) => {
      let lines = input.split("\n"); if (lines[lines.length - 1] === "") lines.pop();
      if (a.some(x => x.includes("n"))) lines.sort((x, y) => parseFloat(x) - parseFloat(y)); else lines.sort();
      if (a.some(x => x.includes("r"))) lines.reverse();
      if (a.some(x => x.includes("u"))) lines = [...new Set(lines)];
      return lines.map(l => l + "\n").join("");
    },
    uniq: (a, input) => {
      const lines = input.split("\n"); if (lines[lines.length - 1] === "") lines.pop();
      const out = [];
      for (const l of lines) { if (out.length && out[out.length - 1][1] === l) out[out.length - 1][0]++; else out.push([1, l]); }
      return out.map(([n, l]) => (a.includes("-c") ? String(n).padStart(7) + " " : "") + l + "\n").join("");
    },
    head: (a, input) => { const n = a[0] === "-n" ? +a[1] : 10; return input.split("\n").slice(0, n).filter((x, i, arr) => i < n).join("\n") + "\n"; },
    basename: (a) => a[0].replace(/\/+$/, "").split("/").pop() + "\n",
    grep: (a, input) => {
      const v = a.includes("-v"), pat = a.find(x => !x.startsWith("-"));
      const re = new RegExp(pat);
      return input.split("\n").filter((l, i, arr) => !(i === arr.length - 1 && l === "")).filter(l => re.test(l) !== v).map(l => l + "\n").join("");
    },
  };
  let out = "";
  const sink = { tty: false, write: (b) => { out += dec.decode(b); } };
  const sys = {
    fs: F, t: (k) => k, tty: { in: bytesSource(""), out: sink, err: sink },
    has: (n) => n in tools, pathOf: (n) => "/bin/" + n,
    external(argv, io, sh) {
      const [n, ...a] = argv;
      if (!tools[n]) return null;
      return (async () => {
        const rd = (f) => dec.decode(F.read(F.abs(f, sh.cwd)) ?? new Uint8Array(0));
        const needsInput = !["basename"].includes(n) && !(n === "cat" && a.length) && !(n === "wc" && a.some(x => !x.startsWith("-")));
        const input = needsInput && io[0] ? dec.decode(await readAll(io[0])) : "";
        await io[1].write(enc.encode(tools[n](a, input, rd)));
        return 0;
      })();
    },
  };
  return { sys, get out() { return out; } };
}

async function run(script, { files = {}, input = "", args = [] } = {}) {
  const env = makeSys(files);
  const sh = new Shell(env.sys, { name: "sh", args });
  sh.setVar("HOME", "/", { exported: true });
  sh.setVar("IFS", " \t\n");
  sh.setVar("LANG", "tr_TR.UTF-8");
  let code;
  try { code = await sh.runScript(script, { 0: bytesSource(input), 1: env.sys.tty.out, 2: env.sys.tty.err }); }
  catch (e) { code = e instanceof ExitSignal ? e.code : "error: " + e.message; }
  return { out: env.out, code };
}

const read = (f) => readFileSync(join(here, "scripts", f), "utf8");
const files = {
  "/notlar/a.txt": "bir\niki\n", "/notlar/b.txt": "üç\ndört\nbeş\n", "/notlar/c.md": "x\n",
  "/metin.txt": "elma armut elma kiraz elma armut\n",
};
const cases = [
  ["dosyalar.sh", {}, "a.txt              2 satır\nb.txt              3 satır\ntoplam: 5 satır\n"],
  ["kelimeler.sh", {}, "      3 elma\n      2 armut\n      1 kiraz\nfarklı kelime: 3\n"],
  ["menu.sh", { input: "1\n2\n50\n3\n500\nx\nq\n" },
    "1) bakiye  2) yatır  3) çek  q) çıkış\nbakiye: 100\n" + "1) bakiye  2) yatır  3) çek  q) çıkış\n".repeat(2) +
    "yetersiz bakiye\n1) bakiye  2) yatır  3) çek  q) çıkış\ngeçersiz seçim: x\n1) bakiye  2) yatır  3) çek  q) çıkış\ngüle güle\n"],
  ["fonksiyonlar.sh", {}, "asallar: 2 3 5 7 11 13 17 19 (8 tane)\n5! = 120\nmetin.txt var\nson kod: 2\n"],
];
// the language itself: [script, expected output]
const small = [
  ["x=5; echo $((x * 2 + 1))", "11\n"],
  ["for ((i=0;i<3;i++)); do printf '%d,' $i; done; echo", "0,1,2,\n"],
  ["case abc.c in *.java) echo java;; *.c) echo c;; esac", "c\n"],
  ["f() { local x=$1; return 3; }; f 7; echo $? ${x:-unset}", "3 unset\n"],
  ["cat <<EOF\nHello $((1+1))\nEOF", "Hello 2\n"],
  ["arr=(a b \"c d\"); echo ${#arr[@]} ${arr[2]}", "3 c d\n"],
  ["s=dosya.tar.gz; echo ${s%.*} ${s##*.} ${#s} ${s/a/A}", "dosya.tar gz 12 dosyA.tar.gz\n"],
  ["[[ abc =~ ^a(b)c$ ]] && echo ${BASH_REMATCH[1]}", "b\n"],
  ["set -e; false; echo no", ""],
  ["echo {1..3} {a,b}", "1 2 3 a b\n"],
  ["x=0; echo hi | while read l; do x=1; done; echo $x", "0\n"],
  ["OPTIND=1; set -- -a -b v f; while getopts 'ab:' o; do echo \"$o${OPTARG:+=$OPTARG}\"; done", "a\nb=v\n"],
  ["trap 'echo bye' EXIT; echo hi", "hi\nbye\n"],
  ["s=istanbul; echo ${s^^}", "İSTANBUL\n"],
  ["printf '%5.1f|%-3s|%x\\n' 3.14159 ab 255", "  3.1|ab |ff\n"],
];
let fail = 0, n = 0;
for (const [name, opts, want] of cases) {
  n++;
  const r = await run(read(name), { files, ...opts });
  if (r.out !== want) { fail++; console.log(`FAIL ${name}\n  got  ${JSON.stringify(r.out)} (${r.code})\n  want ${JSON.stringify(want)}`); }
}
for (const [src, want] of small) {
  n++;
  const r = await run(src, { files });
  if (r.out !== want) { fail++; console.log(`FAIL ${JSON.stringify(src)}\n  got  ${JSON.stringify(r.out)} (${r.code})\n  want ${JSON.stringify(want)}`); }
}
console.log(`${n - fail}/${n} passed`);
console.log(`(scripts/isler.sh, in the IDE terminal, prints: kısa iş bitti / kısa işin kodu: 0 / uzun işin kodu: 143 (143 = SIGTERM) / INT yakalandı / betik sürüyor)`);
process.exit(fail ? 1 : 0);
