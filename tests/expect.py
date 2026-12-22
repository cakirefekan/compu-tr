#!/usr/bin/env python3
"""Conformance tests: every folder in tests/conformance/ is a Java program (Main.java and any other
.java files, input.txt as console input). This writes expected.txt with the output of the real
JDK 25 (en_GB locale, UTC, like the browser runtime), and index.json listing the tests, which
tests/run.html runs in the browser and compares.  Usage: python3 tests/expect.py [name ...]"""
import json, os, subprocess, sys, shutil, tempfile

ROOT = os.path.dirname(os.path.abspath(__file__))
CONF = os.path.join(ROOT, "conformance")
JAVA_HOME = os.environ.get("JDK25_HOME") or subprocess.check_output(["/usr/libexec/java_home", "-v", "25"], text=True).strip()
JAVA = os.path.join(JAVA_HOME, "bin")
names = sys.argv[1:] or sorted(n for n in os.listdir(CONF) if os.path.isdir(os.path.join(CONF, n)))
for name in names:
    d = os.path.join(CONF, name)
    srcs = sorted(f for f in os.listdir(d) if f.endswith(".java"))
    with tempfile.TemporaryDirectory() as out:
        subprocess.run([os.path.join(JAVA, "javac"), "-encoding", "UTF-8", "-d", out, *[os.path.join(d, f) for f in srcs]], check=True)
        inp = open(os.path.join(d, "input.txt"), "rb").read() if os.path.exists(os.path.join(d, "input.txt")) else b""
        r = subprocess.run([os.path.join(JAVA, "java"), "-Duser.language=en", "-Duser.country=GB", "-Duser.timezone=UTC",
                            "-Dstdout.encoding=UTF-8", "-cp", out, "Main"], input=inp, capture_output=True, timeout=60)
    text = r.stdout.decode("utf-8")
    if r.returncode != 0:
        text += f"[exit {r.returncode}]\n"
    open(os.path.join(d, "expected.txt"), "w", encoding="utf-8").write(text)
    print(f"{name}: {len(text.splitlines())} lines")
tests = []
for name in sorted(n for n in os.listdir(CONF) if os.path.isdir(os.path.join(CONF, n))):
    d = os.path.join(CONF, name)
    tests.append({"name": name, "files": sorted(f for f in os.listdir(d) if f.endswith(".java")),
                  "input": os.path.exists(os.path.join(d, "input.txt"))})
json.dump(tests, open(os.path.join(CONF, "index.json"), "w"), indent=1)
