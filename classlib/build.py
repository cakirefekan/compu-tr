#!/usr/bin/env python3
"""Builds compu.tr's additions to TeaVM's Java class library.

TeaVM ships two archives (public/runtime/vendor/teavm/):
  runtime-classlib-teavm.bin  the classes TeaVM compiles to WebAssembly (org.teavm.classlib.java.*,
                              each standing in for a java.* class: TScanner for java.util.Scanner)
  compile-classlib-teavm.bin  the java.* signatures javac compiles user code against
Both are gzipped lists of [u16 name length][name][u32 size][bytes].

Every folder in classlib/modules/ is one module with a module.json:
  "jdk":    OpenJDK sources (package java.*). Taken from the module's jdk/ folder when the module
            changes them, otherwise unchanged from the JDK's lib/src.zip.
  "internal": JDK-internal sources (jdk.internal.*, sun.*): from the module's internal/ folder (a
            compu.tr stand-in, or a changed copy) or unchanged from src.zip. Runtime only.
            "jdk" and "internal" sources are compiled together as a patch of java.base
            (--patch-module), so they type-check exactly as in the JDK, then renamed in the class
            files (tools/Remap.java): a ported class becomes TeaVM's classlib class
            (java.util.Scanner -> org.teavm.classlib.java.util.TScanner), an internal one moves under
            org.teavm.classlib. For the compile library, a changed "jdk" source is used as compiled,
            an unchanged one as the JDK's own class file (with nested classes).
  "generate": generators (gen/*.java run on JDK 25, gen/*.py) writing sources, e.g. Unicode tables
            computed from the JDK itself; a source under org/teavm/ is a runtime ("rt") source, any
            other is compiled with the java.base patch.
  "rt":     sources already in TeaVM's classlib packages, runtime only.
  "linkGaps": {"class java.io.ObjectInputStream": "why"}: accepted gaps of the link check, which
            otherwise fails the build when an added runtime class uses a class or member TeaVM lacks
            (tools/LinkCheck.java).
  "libraryRetarget": ["java/lang/String.toLowerCase()Ljava/lang/String; toLowerCase$orig"]: TeaVM's
            own classes call that method instead (tools/Retarget.java).
  "enumRegistry": true generates the registry of the ported classes' enums (tools/EnumRegistry.java).
  "constantArrays": true turns large array constants of the whole runtime library into data
            (tools/ConstantArrays.java).
  "memoryAccess": true runs tools/MemoryAccess.java on the added runtime classes: VarHandle calls
            are lowered and the field table for VarHandles and Unsafe offsets is generated.
  "jdk" entries may be patterns (java/util/concurrent/*.java); "jdkExclude" removes names or patterns.
  "dropRuntime": prefixes of TeaVM runtime classes removed first (a package whose implementation a
            module replaces as a whole, with the internal classes only that implementation used).
  "api.jdkMembers": {"java/lang/Character": {"members": [...], "inner": [...]}}: declarations of
            JDK 25 members (signatures from the JDK's own class file) added to a compile-library class.
  "mixins": members added to existing runtime classes (tools/Inject.java); "inner" also registers
            nested classes, "rename" lets a mixin method wrap an existing one, "constructors" adds
            constructors that call existing ones ("(newDesc)V|(calledDesc)V|argument numbers"),
            "afterInit" a mixin method every constructor calls before it returns.
  "api":    "fromJdk": real JDK 25 class files copied into the compile library;
            "mixins": members added to existing compile-library classes.
The original archives are kept in classlib/teavm-orig/*.orig on the first run and every build starts from them, so a
build is repeatable and a module can be removed by deleting its folder. BUILD.json lists what the
build added or replaced.

Last, tools/ReleaseApi.java cuts the compile library of each Java version the IDE offers
(compile-classlib-teavm-<N>.bin, api-gaps-<N>.json).

Needs JDK 25. Usage: python3 classlib/build.py
"""
import contextlib, gzip, io, json, os, re, shutil, struct, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.abspath(__file__))
VENDOR = os.path.join(ROOT, "..", "public", "runtime", "vendor", "teavm")
MODULES = os.path.join(ROOT, "modules")
PUBLIC = os.path.normpath(os.path.join(ROOT, "..", "public"))
JAVA_HOME = os.environ.get("JDK25_HOME") or subprocess.run(["/usr/libexec/java_home", "-v", "25"], capture_output=True, text=True).stdout.strip()
JAVAC, JAVA = os.path.join(JAVA_HOME, "bin", "javac"), os.path.join(JAVA_HOME, "bin", "java")
RELEASE = "25"   # class files the in-browser TeaVM reads (it already reads javac 25 output)


def read_archive(path):
    data = gzip.decompress(open(path, "rb").read())
    out, i = {}, 0
    while i < len(data):
        n = struct.unpack(">H", data[i:i + 2])[0]; i += 2
        name = data[i:i + n].decode(); i += n
        size = struct.unpack(">I", data[i:i + 4])[0]; i += 4
        out[name] = data[i:i + size]; i += size
    return out


def write_archive(path, entries):
    buf = io.BytesIO()
    for name in sorted(entries):
        nb, data = name.encode(), entries[name]
        buf.write(struct.pack(">H", len(nb))); buf.write(nb); buf.write(struct.pack(">I", len(data))); buf.write(data)
    with gzip.open(path, "wb", compresslevel=9) as f:
        f.write(buf.getvalue())


ORIGINALS = os.path.join(ROOT, "teavm-orig")   # TeaVM's archives as downloaded (not served)


def original(name):
    path = os.path.join(VENDOR, name)
    orig = os.path.join(ORIGINALS, name + ".orig")
    if not os.path.exists(orig):
        os.makedirs(ORIGINALS, exist_ok=True)
        shutil.copy2(path, orig)
    return path, read_archive(orig)


def run(cmd, what):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"{what} failed:\n{r.stdout}{r.stderr}")


def javac(args, what):
    run([JAVAC, "-nowarn", "-encoding", "UTF-8", "-Xlint:none", *args], what)


def write_tree(entries, directory):
    for name, data in entries.items():
        if name.endswith(".class"):
            p = os.path.join(directory, name)
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, "wb") as f:
                f.write(data)


def read_classes(directory):
    out = {}
    for d, _, files in os.walk(directory):
        for f in files:
            if f.endswith(".class"):
                p = os.path.join(d, f)
                out[os.path.relpath(p, directory).replace(os.sep, "/")] = open(p, "rb").read()
    return out


def load_modules():
    mods = []
    for name in sorted(os.listdir(MODULES)):
        spec = os.path.join(MODULES, name, "module.json")
        if os.path.isfile(spec):
            m = json.load(open(spec, encoding="utf-8"))
            m["name"], m["dir"] = name, os.path.join(MODULES, name)
            mods.append(m)
    # COMPU_BUILD_SKIP=a,b leaves modules out, with every module that requires them (debugging)
    skip = set(filter(None, os.environ.get("COMPU_BUILD_SKIP", "").split(",")))
    while True:
        more = {m["name"] for m in mods if m["name"] not in skip and skip & set(m.get("requires", []))}
        if not more:
            break
        skip |= more
    mods = [m for m in mods if m["name"] not in skip]
    names = {m["name"] for m in mods}
    for m in mods:
        for r in m.get("requires", []):
            if r not in names:
                sys.exit(f"module {m['name']} requires {r}, which is missing")
    return mods


SRC_ZIP = os.path.join(JAVA_HOME, "lib", "src.zip")
_zip = None


def jdk_source(module, folder, path):
    """A JDK source: the module's own (changed) copy, else the original from src.zip."""
    own = os.path.join(module["dir"], folder, path)
    if os.path.exists(own):
        return open(own, encoding="utf-8").read(), True
    global _zip
    if _zip is None:
        import zipfile
        _zip = zipfile.ZipFile(SRC_ZIP)
    return _zip.read("java.base/" + path).decode("utf-8"), False


def expand_jdk(module):
    """The module's "jdk" list with patterns (java/util/concurrent/*.java: the files of that folder
    in src.zip) expanded, less "jdkExclude" (names or patterns)."""
    import fnmatch
    global _zip
    out = []
    for path in module.get("jdk", []):
        if "*" not in path:
            out.append(path)
            continue
        if _zip is None:
            import zipfile
            _zip = zipfile.ZipFile(SRC_ZIP)
        folder = os.path.dirname(path)
        for n in sorted(_zip.namelist()):
            rel = n[len("java.base/"):]
            if n.startswith("java.base/") and os.path.dirname(rel) == folder and fnmatch.fnmatch(os.path.basename(rel), os.path.basename(path)):
                out.append(rel)
    excl = module.get("jdkExclude", [])
    return [p for p in out if not any(p == e or fnmatch.fnmatch(p, e) for e in excl)]


def is_teavm_class(internal):
    """A class TeaVM substitutes for a java.* one (org/teavm/classlib/java/util/TScanner$1)."""
    if not internal.startswith("org/teavm/classlib/java"):
        return False
    top = internal.split("$")[0]
    return top.rsplit("/", 1)[1].startswith("T")


DROPPED = set()   # TeaVM classes the build removed (the link check also checks their users)


def drop(archive, stem):
    for name in [n for n in archive if n == stem + ".class" or n.startswith(stem + "$")]:
        del archive[name]
        DROPPED.add(name)


def inject(tools, target_bytes, mixin_class, inners, tmp, extra=()):
    t, o = os.path.join(tmp, "target.class"), os.path.join(tmp, "out.class")
    with open(t, "wb") as f:
        f.write(target_bytes)
    run([JAVA, "-cp", tools, "Inject", t, mixin_class, o, *[f"inner={x}" for x in inners], *extra], "inject")
    return open(o, "rb").read()


def main():
    mods = load_modules()
    for m in mods:
        m["jdk"] = expand_jdk(m)
    rt_path, rt = original("runtime-classlib-teavm.bin")
    cp_path, cp = original("compile-classlib-teavm.bin")
    rt0, cp0 = set(rt), set(cp)
    report = {"modules": [{k: m.get(k) for k in ("name", "title", "origin", "license")} for m in mods], "runtime": {}, "api": {}}

    keep = os.environ.get("COMPU_BUILD_KEEP")   # a folder to keep the intermediate files in (debugging)
    if keep:
        shutil.rmtree(keep, ignore_errors=True)
        os.makedirs(keep)
    with (contextlib.nullcontext(keep) if keep else tempfile.TemporaryDirectory()) as tmp:
        d = lambda *p: os.path.join(tmp, *p)
        tools = d("tools")
        javac(["--add-exports", "java.base/jdk.internal.classfile.components=ALL-UNNAMED", "-d", tools,
               *[os.path.join(ROOT, "tools", t + ".java") for t in ("Inject", "JrtCopy", "LinkCheck", "MemoryAccess", "Remap", "ModuleExports", "ConstantArrays", "Retarget", "EnumRegistry")]], "tools")
        for m in mods:
            for prefix in m.get("dropRuntime", []):
                for name in [n for n in rt if n.startswith(prefix)]:
                    del rt[name]
                    DROPPED.add(name)

        # ---- runtime, 1: OpenJDK and JDK-internal sources, compiled as a patch of java.base,
        # renamed into TeaVM's class library
        patch, ported, unchanged, srcs = [], [], [], []

        def write_patch(rel, text):
            p = d("patchsrc", rel)
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, "w", encoding="utf-8") as f:
                f.write(text)
            patch.append(p)

        for m in mods:
            for path in m.get("jdk", []):
                text, changed = jdk_source(m, "jdk", path)
                if not changed:
                    unchanged.append(path)
                write_patch(path, text)
                ported.append(path[:-5])
                folder, name = os.path.split(path[:-5])
                drop(rt, f"org/teavm/classlib/{folder}/T{name}")
            for path in m.get("internal", []):
                write_patch(path, jdk_source(m, "internal", path)[0])
            srcs += [os.path.join(m["dir"], "rt", p) for p in m.get("rt", [])]
            for g in m.get("generate", []):
                out = d("gen", m["name"])
                os.makedirs(out, exist_ok=True)
                script = os.path.join(m["dir"], g["run"])
                gargs = [a.replace("{public}", PUBLIC) for a in g.get("args", [])]
                if script.endswith(".java"):
                    run([JAVA, *g.get("javaOptions", []), script, out, *gargs], f"generator {g['run']}")
                else:
                    run([sys.executable, script, out, SRC_ZIP, *gargs], f"generator {g['run']}")
                for r, _, fs in os.walk(out):
                    for f in fs:
                        if f.endswith(".java"):
                            p = os.path.join(r, f)
                            if os.path.relpath(p, out).startswith("org" + os.sep + "teavm"):
                                srcs.append(p)
                            else:
                                write_patch(os.path.relpath(p, out), open(p, encoding="utf-8").read())
        if patch:
            javac(["-source", RELEASE, "-target", RELEASE, "--patch-module", "java.base=" + d("patchsrc"), "-d", d("patchout"), *patch], "OpenJDK sources")
            with open(d("ported.txt"), "w") as f:
                f.write("\n".join(ported) + "\n")
            run([JAVA, "--add-exports", "java.base/jdk.internal.classfile.components=ALL-UNNAMED", "-cp", tools, "Remap",
                 d("patchout"), d("patchmap"), d("ported.txt")], "renaming")
            for name, data in read_classes(d("patchmap")).items():
                report["runtime"][name] = "replaced" if name in rt0 else "added"
                rt[name] = data

        # ---- runtime, 2: sources written for TeaVM's class library (rt, generated)
        write_tree(rt, d("rtcp"))
        if srcs:
            javac(["--release", RELEASE, "-cp", d("rtcp"), "-d", d("rtout"), *srcs], "runtime sources")
            for name, data in read_classes(d("rtout")).items():
                report["runtime"][name] = "replaced" if name in rt0 else "added"
                rt[name] = data
        # ---- runtime mixins (members added to existing classes)
        write_tree(rt, d("rtcp2"))
        for m in mods:
            for mx in m.get("mixins", []):
                out = d("mix", m["name"])
                # string concatenation inline: a mixin's code is copied into another class, without invokedynamic
                javac(["--release", RELEASE, "-XDstringConcat=inline", "-cp", d("rtcp2"), "-d", out, os.path.join(m["dir"], mx["source"])], f"mixin {mx['source']}")
                mixin = os.path.join(out, os.path.dirname(mx["target"]), os.path.basename(mx["source"])[:-5] + ".class")
                target = mx["target"] + ".class"
                extra = [f"rename={r}" for r in mx.get("rename", [])] + [f"ctor={c}" for c in mx.get("constructors", [])]
                extra += [f"afterInit={mx['afterInit']}"] if mx.get("afterInit") else []
                rt[target] = inject(tools, rt[target], mixin, mx.get("inner", []), tmp, extra + [f"cp={d('rtcp2')}"])
                report["runtime"][target] = "members added"

        # ---- memory access lowering (VarHandle calls, field table) on the added runtime classes
        if any(m.get("memoryAccess") for m in mods):
            write_tree(rt, d("malib"))
            write_tree({n: b for n, b in rt.items() if n in report["runtime"]}, d("manew"))
            run([JAVA, "-cp", tools, "MemoryAccess", d("malib"), d("manew"), d("maout")], "memory access lowering")
            for name, data in read_classes(d("maout")).items():
                report["runtime"].setdefault(name, "added")
                rt[name] = data

        # ---- Java names in the added classes outside TeaVM's substitution (see tools/Remap.java)
        raw = {n: b for n, b in rt.items() if n in report["runtime"] and n.endswith(".class") and not is_teavm_class(n[:-6])}
        if raw:
            write_tree(raw, d("rawin"))
            run([JAVA, "--add-exports", "java.base/jdk.internal.classfile.components=ALL-UNNAMED", "-cp", tools, "Remap",
                 "--java-names", d("rawin"), d("rawout")], "Java names")
            for name, data in read_classes(d("rawout")).items():
                rt[name] = data

        # ---- registry of the ported classes' enums (tools/EnumRegistry.java)
        if any(m.get("enumRegistry") for m in mods) and patch:
            run([JAVA, "-cp", tools, "EnumRegistry", d("patchmap"), d("enumreg")], "enum registry")
            for name, data in read_classes(d("enumreg")).items():
                rt[name] = data

        # ---- calls of TeaVM's own classes pointed at other methods ("libraryRetarget", tools/Retarget.java):
        # the original classes only, not the ported ones (they keep the JDK's behaviour)
        rules = [r for m in mods for r in m.get("libraryRetarget", [])]
        if rules:
            ours = set(report["runtime"])
            # (TeaVM's java.* classes and its java.time, ThreeTen; not its build-time tools)
            write_tree({n: b for n, b in rt.items() if n.endswith(".class") and (n not in ours or report["runtime"].get(n) == "members added")
                        and n.startswith(("org/teavm/classlib/java/", "org/threeten/"))
                        and n[:-6] not in {x for m in mods for x in m.get("libraryRetargetExclude", [])}}, d("rtin"))
            with open(d("retarget.txt"), "w") as f:
                f.write("\n".join(rules) + "\n")
            run([JAVA, "-cp", tools, "Retarget", d("rtin"), d("rtret"), d("retarget.txt")], "retarget")
            for name, data in read_classes(d("rtret")).items():
                report["runtime"].setdefault(name, "calls retargeted")
                rt[name] = data

        # ---- large array constants as data, in the whole runtime library (tools/ConstantArrays.java)
        if any(m.get("constantArrays") for m in mods):
            write_tree(rt, d("cain"))
            run([JAVA, "-cp", tools, "ConstantArrays", d("cain"), d("caout")], "array constants")
            for name, data in read_classes(d("caout")).items():
                report["runtime"].setdefault(name, "compacted")
                rt[name] = data

        # ---- compile library (what javac sees): OpenJDK sources, real JDK classes, API mixins
        changed = {p[:-5] for m in mods for p in m.get("jdk", []) if p not in unchanged}
        for name, data in read_classes(d("patchout")).items() if patch else []:
            name = name.replace("java.base/", "", 1)
            if name.split("$")[0][:-6] in changed or name[:-6] in changed:
                p = d("apiout", name)
                os.makedirs(os.path.dirname(p), exist_ok=True)
                with open(p, "wb") as f:
                    f.write(data)
        for m in mods:
            for p in m.get("jdk", []):
                drop(cp, p[:-5])
        from_jdk = [c for m in mods for c in m.get("api", {}).get("fromJdk", [])] + [p[:-5] + "*" for p in unchanged]
        if from_jdk:
            run([JAVA, "-cp", tools, "JrtCopy", d("apiout"), *from_jdk], "copy JDK classes")
        for n, b in read_classes(d("apiout")).items():
            n = n.replace("java.base/", "")
            report["api"][n] = "replaced" if n in cp0 else "added"
            cp[n] = b
        for m in mods:
            for mx in m.get("api", {}).get("mixins", []):
                src = os.path.join(m["dir"], mx["source"])
                out = d("apimix", m["name"])
                javac(["-source", RELEASE, "-target", RELEASE, "--patch-module", "java.base=" + os.path.dirname(src), "-d", out, src], f"API mixin {mx['source']}")
                found = [os.path.join(r, f) for r, _, fs in os.walk(out) for f in fs if f == os.path.basename(src)[:-5] + ".class"]
                target = mx["target"] + ".class"
                cp[target] = inject(tools, cp[target], found[0], mx.get("inner", []), tmp)
                report["api"][target] = "members added"

        # members of JDK 25 classes the compile library lacks, declared from the JDK's class file
        for m in mods:
            for cls, spec in m.get("api", {}).get("jdkMembers", {}).items():
                jdk = d("jdkmembers", m["name"])
                run([JAVA, "-cp", tools, "JrtCopy", jdk, cls], "copy JDK class")
                cp[cls + ".class"] = inject(tools, cp[cls + ".class"], os.path.join(jdk, cls + ".class"), spec.get("inner", []), tmp,
                                            ["only=" + ",".join(spec["members"]), "stub"])
                report["api"][cls + ".class"] = "members added"

        # every package of the compile library exported by java.base's module-info (javac sees only those)
        if "module-info.class" in cp:
            pkgs = sorted({n.rsplit("/", 1)[0] for n in cp if n.endswith(".class") and "/" in n and n.startswith("java")})
            with open(d("module-info.class"), "wb") as f:
                f.write(cp["module-info.class"])
            run([JAVA, "-cp", tools, "ModuleExports", d("module-info.class"), d("module-info.out"), *pkgs], "module exports")
            cp["module-info.class"] = open(d("module-info.out"), "rb").read()

        # ---- link check: everything the added runtime classes use must exist in the runtime library
        write_tree(rt, d("linklib"))
        write_tree({n: b for n, b in rt.items() if n in report["runtime"]}, d("linknew"))
        os.makedirs(d("linknew"), exist_ok=True)
        gaps = {g: why for m in mods for g, why in m.get("linkGaps", {}).items()}
        with open(d("linkgaps.txt"), "w", encoding="utf-8") as f:
            f.write("\n".join(gaps) + "\n")
        # also TeaVM's own classes that use a class the build replaced
        with open(d("replaced.txt"), "w") as f:
            gone = {n for n, how in report["runtime"].items() if how == "replaced"} | (DROPPED - set(rt))
            f.write("\n".join(n[:-6] for n in sorted(gone) if n.endswith(".class")) + "\n")
        r = subprocess.run([JAVA, "-cp", tools, "LinkCheck", d("linklib"), d("linkgaps.txt"), "--users-of=" + d("replaced.txt"), d("linknew")],
                           capture_output=True, text=True)
        if r.returncode != 0:
            sys.exit("link check failed (a module uses what TeaVM's library lacks; port it or list it in linkGaps):\n" + r.stdout + r.stderr)
        report["linkGaps"] = gaps

    for name in set(cp) - cp0:
        report["api"].setdefault(name, "added")
    write_archive(rt_path, rt)
    write_archive(cp_path, cp)
    # the compile libraries of the Java versions the IDE offers, cut from the new compile library
    # (tools/ReleaseApi.java; the IDE's Java version choice)
    releases = os.path.join(ROOT, "tools", "ReleaseApi.java")
    if os.path.exists(releases):
        run([JAVA, releases, cp_path, VENDOR, "8", "11", "17", "21", "25"], "per-release compile libraries")
    with open(os.path.join(ROOT, "BUILD.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, sort_keys=True)
        f.write("\n")
    print(f"{len(mods)} modules; runtime: {len(report['runtime'])} classes, api: {len(report['api'])} classes (classlib/BUILD.json)")


if __name__ == "__main__":
    main()
