#!/usr/bin/env python3
"""Puts Pyodide's packages (numpy, pandas, scipy, matplotlib, ...) in public/runtime/vendor/pyodide/packages/.

They are not in git (about 340 MB): scripts/build-site.py runs this before every deploy. Every package
pyodide-lock.json lists is kept, but the packages' own test files ("-tests"). A file already there with the
right SHA-256 is left alone; when any is missing, Pyodide's release archive is downloaded from GitHub once
(337 MB, streamed: never written to disk whole) and the missing files are taken out of it. Each file must
have the SHA-256 that pyodide-lock.json (committed, from the npm package) gives it, and the archive the
SHA-256 GitHub publishes, or nothing is kept and the script fails, which stops the deploy.
Files there that the lock file does not list are removed.

Run it by hand to fetch them for the local preview: python3 scripts/fetch-pyodide.py"""
import hashlib, json, os, sys, tarfile, urllib.error, urllib.request

VERSION = "314.0.8"                     # the version of public/runtime/vendor/pyodide/
ARCHIVE = f"https://github.com/pyodide/pyodide/releases/download/{VERSION}/pyodide-{VERSION}.tar.bz2"
ARCHIVE_SHA256 = "ce4ac9b450c22b1cee278ddda7c12ee5b83acb1f967d0675fff189be6739e574"
MAX_FILE = 25 * 1024 * 1024             # Cloudflare's limit for one static file

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "runtime", "vendor", "pyodide")
DEST = os.path.join(ROOT, "packages")


def sha256_of(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


class Hashing:
    """A stream that hashes what is read from it (the archive, checked once it has all been read)."""
    def __init__(self, raw):
        self.raw, self.hash, self.read_bytes = raw, hashlib.sha256(), 0

    def read(self, n=-1):
        data = self.raw.read(n)
        self.hash.update(data)
        self.read_bytes += len(data)
        return data


def main():
    lock = json.load(open(os.path.join(ROOT, "pyodide-lock.json")))
    if lock["info"].get("version", VERSION) != VERSION:
        raise SystemExit(f"pyodide-lock.json is for Pyodide {lock['info']['version']}, this script for {VERSION}")
    want = {p["file_name"]: p["sha256"] for name, p in lock["packages"].items() if not name.endswith("-tests")}
    os.makedirs(DEST, exist_ok=True)

    for name in sorted(os.listdir(DEST)):
        if name not in want:
            os.remove(os.path.join(DEST, name))
            print(f"pyodide: removed {name} (not in the lock file)")
    missing = {f for f in want if not (os.path.isfile(os.path.join(DEST, f)) and sha256_of(os.path.join(DEST, f)) == want[f])}
    if not missing:
        print(f"pyodide: {len(want)} packages, all there")
        return

    print(f"pyodide: {len(missing)} of {len(want)} packages missing; downloading {ARCHIVE}")
    written = []
    try:
        with urllib.request.urlopen(ARCHIVE) as response:
            stream = Hashing(response)
            with tarfile.open(fileobj=stream, mode="r|bz2") as tar:
                for member in tar:
                    name = member.name.rsplit("/", 1)[-1]
                    if not member.isfile() or name not in missing:
                        continue
                    if member.size > MAX_FILE:
                        raise SystemExit(f"pyodide: {name} is {member.size} bytes, over Cloudflare's 25 MiB")
                    data = tar.extractfile(member).read()
                    if hashlib.sha256(data).hexdigest() != want[name]:
                        raise SystemExit(f"pyodide: {name} does not have the SHA-256 of pyodide-lock.json")
                    tmp = os.path.join(DEST, name + ".part")
                    with open(tmp, "wb") as f:
                        f.write(data)
                    os.replace(tmp, os.path.join(DEST, name))
                    written.append(name)
                    missing.discard(name)
            while stream.read(1 << 20):          # the rest of the archive, for its hash
                pass
        if stream.hash.hexdigest() != ARCHIVE_SHA256:
            raise SystemExit(f"pyodide: the archive does not have the SHA-256 GitHub publishes ({stream.read_bytes} bytes read)")
        if missing:
            raise SystemExit(f"pyodide: not in the archive: {', '.join(sorted(missing))}")
    except BaseException:
        for name in written:                     # nothing from an archive that failed its check stays
            os.remove(os.path.join(DEST, name))
        raise
    total = sum(os.path.getsize(os.path.join(DEST, f)) for f in want)
    print(f"pyodide: {len(written)} packages written; {len(want)} packages, {total / 1e6:.0f} MB")


if __name__ == "__main__":
    try:
        main()
    except urllib.error.URLError as e:
        sys.exit(f"pyodide: could not download the packages: {e}")
