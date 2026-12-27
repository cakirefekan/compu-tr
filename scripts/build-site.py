#!/usr/bin/env python3
"""Prepares public/ for publishing (wrangler deploy runs it first: "build" in wrangler.jsonc).

1. public/sw-manifest.json: every served file with a short hash of its bytes, and the "core" files
   the service worker (public/sw.js) keeps from the first visit on (see CORE). A kept file is
   fetched again only when its hash changes.
2. <link rel="modulepreload"> for a page's whole static import graph, between the markers
   <!-- modulepreload --> ... <!-- /modulepreload --> of public/index.html: the browser asks for all
   the modules at once instead of one import level after another.
0. Pyodide's packages, which are not in git: scripts/fetch-pyodide.py puts them in
   public/runtime/vendor/pyodide/packages/ (downloaded and checked only when one is missing or changed).
Run it again after changing files; it changes nothing when nothing changed."""
import hashlib, json, os, re, subprocess, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public")
SKIP_DIRS = {"__tests"}
SKIP_FILES = {"_headers", "sw-manifest.json", "sw.js", ".DS_Store"}

# What a visit needs, by the workspace it opens: entry points (their static imports are followed)
# and files loaded without an import. The page asks the service worker for "common" and its own
# language once it has started; the terminal's programs (coreutils, the tools, Binaryen) and the
# other Java versions are kept the first time they are used.
CORE = {
    "common": {"entries": ["/app/ide.js"],
               "files": ["/index.html", "/app/ide.css", "/app/icon.svg", "/app/fonts/JetBrainsMono-wght.woff2",
                         "/app/fonts/JetBrainsMono-Italic-wght.woff2", "/runtime/vendor/editor/format.js"]},
    "java": {"entries": ["/runtime/compile-worker.js", "/runtime/run-worker.js"],
             "files": ["/runtime/vendor/teavm/compiler.wasm", "/runtime/vendor/teavm/compile-classlib-teavm.bin",
                       "/runtime/vendor/teavm/runtime-classlib-teavm.bin", "/runtime/data/locale/index.txt"]},
    "c": {"entries": ["/runtime/c-compile-worker.js", "/runtime/c-run-worker.js"],
          "files": ["/runtime/vendor/xcc/cc.wasm", "/runtime/vendor/xcc/sysroot.bin"]},
    "py": {"entries": ["/runtime/py-worker.js"],
           "files": ["/runtime/vendor/pyodide/pyodide.asm.mjs", "/runtime/vendor/pyodide/pyodide.asm.wasm",
                     "/runtime/vendor/pyodide/python_stdlib.zip", "/runtime/vendor/pyodide/pyodide-lock.json",
                     "/runtime/vendor/editor/editor-web-langs.js"]},
    "sql": {"entries": ["/runtime/sql-worker.js"],
            "files": ["/runtime/vendor/sqlite/sqlite3.wasm"]},
}

IMPORT_RE = re.compile(r"""(?:^|[;\s}])(?:import|export)\s*(?:[\w$*{}\s,]+?\s*from\s*)?["']([^"']+)["']""", re.M)


def files():
    out = {}
    for d, dirs, names in os.walk(ROOT):
        dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
        for n in names:
            if n in SKIP_FILES or n.endswith(".orig"):
                continue
            p = os.path.join(d, n)
            url = "/" + os.path.relpath(p, ROOT).replace(os.sep, "/")
            out[url] = hashlib.sha256(open(p, "rb").read()).hexdigest()[:16]
    return out


def resolve(base, spec):
    if spec.startswith("/"):
        path = spec
    elif spec.startswith("."):
        path = os.path.normpath(os.path.join(os.path.dirname(base), spec)).replace(os.sep, "/")
    else:
        return None                       # a bare name: not ours
    return path.split("?")[0].split("#")[0]


def graph(entry, known):
    seen, todo = [], [entry]
    while todo:
        u = todo.pop()
        if u in seen or u not in known:
            continue
        seen.append(u)
        src = open(os.path.join(ROOT, u.lstrip("/")), encoding="utf-8", errors="replace").read()
        # only static imports (dynamic import() loads later, when it is needed)
        for spec in IMPORT_RE.findall(src):
            r = resolve(u, spec)
            if r and r.endswith((".js", ".mjs")):
                todo.append(r)
    return seen


def main():
    subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "fetch-pyodide.py")], check=True)
    known = files()
    core = {}
    for group, spec in CORE.items():
        urls = set(f for f in spec["files"] if f in known)
        missing = [f for f in spec["files"] if f not in known]
        if missing:
            raise SystemExit(f"core files missing: {missing}")
        for e in spec["entries"]:
            urls.update(graph(e, known))
        core[group] = sorted(urls)
    version = hashlib.sha256(json.dumps(known, sort_keys=True).encode()).hexdigest()[:16]
    manifest = {"version": version, "files": known, "core": core}
    path = os.path.join(ROOT, "sw-manifest.json")
    text = json.dumps(manifest, separators=(",", ":"), sort_keys=True)
    old = open(path).read() if os.path.exists(path) else ""
    if text != old:
        open(path, "w").write(text)
    # modulepreload for the IDE page
    page = os.path.join(ROOT, "index.html")
    html = open(page, encoding="utf-8").read()
    mods = [m for m in graph("/app/ide.js", known)]
    block = "<!-- modulepreload: scripts/build-site.py -->\n" + "".join(f'<link rel="modulepreload" href="{m}">\n' for m in mods) + "<!-- /modulepreload -->"
    new = re.sub(r"<!-- modulepreload[^>]*-->.*?<!-- /modulepreload -->", lambda _: block, html, flags=re.S)
    if new == html and "<!-- modulepreload" not in html:
        raise SystemExit("index.html has no <!-- modulepreload --> markers")
    if new != html:
        open(page, "w", encoding="utf-8").write(new)
    sizes = ", ".join(f"{g} {len(u)} files {sum(os.path.getsize(os.path.join(ROOT, x.lstrip('/'))) for x in u) / 1e6:.1f} MB" for g, u in core.items())
    print(f"manifest {version}: {len(known)} files; core: {sizes}; {len(mods)} modules preloaded")


main()
