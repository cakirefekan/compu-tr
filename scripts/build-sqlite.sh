#!/bin/sh
# Builds the terminal's sqlite3 (public/app/vendor/tools/sqlite3.wasm): the SQLite shell for WASI
# (wasm32-wasip1), and copies the browser build of SQLite (public/runtime/vendor/sqlite/) that the
# IDE's SQL runs use (runtime/sql-worker.js). Both are SQLite 3.55.0 (public domain).
#   scripts/build-sqlite.sh [work-dir]
# Downloads (checked against their published hashes): the SQLite sources and the WebAssembly build
# from sqlite.org, and wasi-sdk 35 (the C compiler for WASI) from GitHub.
# WASI has no processes: no system(), no pipes to commands (.once |cmd, .system, .shell fail), no
# extensions to load; the shell's test runner still calls popen, so scripts/tools-compat/sqlite3/
# wasi-compat.h answers it with "no subprocess". No WAL (no shared memory) and no mmap.
set -eu
HERE=$(cd "$(dirname "$0")/.." && pwd)
WORK=${1:-$(mktemp -d)}
VER=3550000
WASI_SDK=35
WASI_SDK_SHA256=257b6c4cf1fa06006418c59e7c53a5ccf7d7020a8f18698ddef5550c17db3109   # arm64-macos
SRC_SHA3=21ba795069fe2197759d1622c281c299e1953c6640c327bc5604e2b0a8367a27            # sqlite-autoconf
WASM_SHA3=68eef3b3770c4ef772997ebd304d1a2eb0e9a6076118f290675c233877013b6a           # sqlite-wasm
case "$(uname -s)-$(uname -m)" in
  Darwin-arm64) SDK_HOST=arm64-macos ;;
  Darwin-x86_64) SDK_HOST=x86_64-macos; WASI_SDK_SHA256= ;;
  Linux-x86_64) SDK_HOST=x86_64-linux; WASI_SDK_SHA256= ;;
  *) echo "no wasi-sdk for $(uname -s)-$(uname -m)"; exit 1 ;;
esac
cd "$WORK"
fetch() { [ -f "$2" ] || curl -fsSL -o "$2" "$1"; }
fetch "https://sqlite.org/2026/sqlite-autoconf-$VER.tar.gz" sqlite-autoconf.tar.gz
fetch "https://sqlite.org/2026/sqlite-wasm-$VER.zip" sqlite-wasm.zip
fetch "https://github.com/WebAssembly/wasi-sdk/releases/download/wasi-sdk-$WASI_SDK/wasi-sdk-$WASI_SDK.0-$SDK_HOST.tar.gz" wasi-sdk.tar.gz
sha3() { openssl dgst -sha3-256 "$1" | awk '{print $NF}'; }
[ "$(sha3 sqlite-autoconf.tar.gz)" = "$SRC_SHA3" ] || { echo "sqlite-autoconf: wrong hash"; exit 1; }
[ "$(sha3 sqlite-wasm.zip)" = "$WASM_SHA3" ] || { echo "sqlite-wasm: wrong hash"; exit 1; }
[ -z "$WASI_SDK_SHA256" ] || [ "$(shasum -a 256 wasi-sdk.tar.gz | awk '{print $1}')" = "$WASI_SDK_SHA256" ] || { echo "wasi-sdk: wrong hash"; exit 1; }
tar xzf sqlite-autoconf.tar.gz
tar xzf wasi-sdk.tar.gz
unzip -qo sqlite-wasm.zip
SDK="$WORK/wasi-sdk-$WASI_SDK.0-$SDK_HOST"
S="$WORK/sqlite-autoconf-$VER"
"$SDK/bin/clang" --target=wasm32-wasip1 --sysroot="$SDK/share/wasi-sysroot" -Oz \
  -include "$HERE/scripts/tools-compat/sqlite3/wasi-compat.h" \
  -DSQLITE_THREADSAFE=0 -DSQLITE_OMIT_LOAD_EXTENSION -DSQLITE_NOHAVE_SYSTEM -DSQLITE_OMIT_POPEN -DSQLITE_MAX_MMAP_SIZE=0 \
  -DSQLITE_OMIT_WAL -DSQLITE_DQS=0 -DSQLITE_DEFAULT_FOREIGN_KEYS=1 -DSQLITE_ENABLE_MATH_FUNCTIONS -DHAVE_READLINE=0 \
  -D_WASI_EMULATED_SIGNAL -D_WASI_EMULATED_GETPID -D_WASI_EMULATED_PROCESS_CLOCKS -D_WASI_EMULATED_MMAN \
  -Wl,--strip-all -o "$HERE/public/app/vendor/tools/sqlite3.wasm" "$S/shell.c" "$S/sqlite3.c" \
  -lwasi-emulated-signal -lwasi-emulated-getpid -lwasi-emulated-process-clocks -lwasi-emulated-mman
mkdir -p "$HERE/public/runtime/vendor/sqlite"
cp "sqlite-wasm-$VER/jswasm/sqlite3.mjs" "sqlite-wasm-$VER/jswasm/sqlite3.wasm" "$HERE/public/runtime/vendor/sqlite/"
echo "built: public/app/vendor/tools/sqlite3.wasm, public/runtime/vendor/sqlite/ (work dir $WORK)"
