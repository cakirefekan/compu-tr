#!/bin/sh
# Builds the terminal's text and file tools for WASI (wasm32-wasip1) into public/app/vendor/tools/:
#   sed.wasm        uutils sed          (Rust, MIT)
#   find.wasm       uutils findutils    (Rust, MIT)      find; xargs is the shell's own (WASI has no exec)
#   diffutils.wasm  uutils diffutils    (Rust, MIT/Apache-2.0)  diff and cmp (first argument)
#   awk.wasm        one-true-awk        (C, the awk of Aho, Weinberger, Kernighan; MIT-style)
#   grep.wasm       FreeBSD grep        (C, BSD-2-Clause)
# Needs rustup, git, curl, bison and a C compiler for the host (maketab). Downloads wasi-sdk (the C
# compiler for WASI), the sources and their Rust crates. The small changes the C programs need are in
# scripts/tools-compat/ (no processes or err(3) under WASI).
#
#   scripts/build-tools.sh [work-dir]
set -eu

TOOLCHAIN=${TOOLCHAIN:-1.92.0}
WASI_SDK=35
WASI_SDK_SHA256=257b6c4cf1fa06006418c59e7c53a5ccf7d7020a8f18698ddef5550c17db3109   # arm64-macos
FINDUTILS="0.11.0 2cb3adea013fbbe4c01750224183c95d8900416f"
DIFFUTILS="v0.6.0 815ed7d8de89a236e5f636749f80a5b061017521"
SED="0.3.0 3b464d115afddedf2271ff7b3d9564aa2103d752"
FREEBSD="releng/14.5 6883ae722e14b743f10db462bb09a58a26dc4743"   # contrib/one-true-awk, usr.bin/grep

ROOT=$(cd "$(dirname "$0")/.." && pwd)
OUT="$ROOT/public/app/vendor/tools"
COMPAT="$ROOT/scripts/tools-compat"
WORK=${1:-"${TMPDIR:-/tmp}/compu-tools"}
mkdir -p "$WORK" "$OUT"
cd "$WORK"

# ---- wasi-sdk ----
case "$(uname -s)-$(uname -m)" in
  Darwin-arm64) SDK_HOST=arm64-macos ;;
  Darwin-x86_64) SDK_HOST=x86_64-macos; WASI_SDK_SHA256= ;;
  Linux-x86_64) SDK_HOST=x86_64-linux; WASI_SDK_SHA256= ;;
  Linux-aarch64) SDK_HOST=arm64-linux; WASI_SDK_SHA256= ;;
  *) echo "no wasi-sdk for this machine" >&2; exit 1 ;;
esac
SDK="$WORK/wasi-sdk-$WASI_SDK.0-$SDK_HOST"
if [ ! -d "$SDK" ]; then
  curl -fsSL -o wasi-sdk.tar.gz "https://github.com/WebAssembly/wasi-sdk/releases/download/wasi-sdk-$WASI_SDK/wasi-sdk-$WASI_SDK.0-$SDK_HOST.tar.gz"
  if [ -n "$WASI_SDK_SHA256" ]; then echo "$WASI_SDK_SHA256  wasi-sdk.tar.gz" | shasum -a 256 -c -; fi
  tar xzf wasi-sdk.tar.gz
fi
CC="$SDK/bin/clang --target=wasm32-wasip1 --sysroot=$SDK/share/wasi-sysroot"

# ---- sources at fixed commits ----
fetch() {   # dir url tag commit
  [ -d "$1" ] || git clone -q --depth 1 --branch "$3" "$2" "$1"
  [ "$(git -C "$1" rev-parse HEAD)" = "$4" ] || { echo "$1: unexpected commit" >&2; exit 1; }
}
set -- $FINDUTILS; fetch findutils https://github.com/uutils/findutils.git "$1" "$2"
set -- $DIFFUTILS; fetch diffutils https://github.com/uutils/diffutils.git "$1" "$2"
set -- $SED; fetch sed https://github.com/uutils/sed.git "$1" "$2"
set -- $FREEBSD
if [ ! -d fbsd ]; then
  git clone -q --depth 1 --filter=blob:none --sparse --branch "$1" https://github.com/freebsd/freebsd-src.git fbsd
  git -C fbsd sparse-checkout set contrib/one-true-awk usr.bin/grep
fi
[ "$(git -C fbsd rev-parse HEAD)" = "$2" ] || { echo "fbsd: unexpected commit" >&2; exit 1; }

# ---- Rust: small and stripped ----
rustup run "$TOOLCHAIN" rustc --version >/dev/null 2>&1 || rustup toolchain install "$TOOLCHAIN" --profile minimal
rustup target add wasm32-wasip1 --toolchain "$TOOLCHAIN"
RUSTC=$(rustup which --toolchain "$TOOLCHAIN" rustc)
export RUSTC CARGO_PROFILE_RELEASE_OPT_LEVEL=z CARGO_PROFILE_RELEASE_STRIP=true CARGO_PROFILE_RELEASE_LTO=true \
  CARGO_PROFILE_RELEASE_CODEGEN_UNITS=1 CARGO_PROFILE_RELEASE_PANIC=abort
# findutils' regex crate (oniguruma) is C: wasi-sdk compiles it
export CC_wasm32_wasip1="$SDK/bin/clang" AR_wasm32_wasip1="$SDK/bin/llvm-ar" CFLAGS_wasm32_wasip1="--sysroot=$SDK/share/wasi-sysroot"
for p in findutils diffutils sed; do
  (cd "$p" && rustup run "$TOOLCHAIN" cargo build --locked --release --target wasm32-wasip1)
done
cp findutils/target/wasm32-wasip1/release/find.wasm "$OUT/find.wasm"
cp diffutils/target/wasm32-wasip1/release/diffutils.wasm "$OUT/diffutils.wasm"
cp sed/target/wasm32-wasip1/release/sed.wasm "$OUT/sed.wasm"

# ---- awk ----
rm -rf awk && cp -R fbsd/contrib/one-true-awk awk
(
  cd awk
  bison -d awkgram.y
  cc -o maketab maketab.c && ./maketab awkgram.tab.h > proctab.c
  $CC -O2 -I"$COMPAT/awk" -D_WASI_EMULATED_SIGNAL -D_WASI_EMULATED_PROCESS_CLOCKS -mllvm -wasm-enable-sjlj -o awk.wasm \
    awkgram.tab.c b.c main.c parse.c proctab.c tran.c lib.c run.c lex.c "$COMPAT/awk/wasi-stubs.c" \
    -lwasi-emulated-signal -lwasi-emulated-process-clocks -lsetjmp -lm
)
cp awk/awk.wasm "$OUT/awk.wasm"

# ---- grep ----
rm -rf grep && cp -R fbsd/usr.bin/grep grep
(
  cd grep
  $CC -O2 -D_GNU_SOURCE -I"$COMPAT/grep" -include "$COMPAT/grep/freebsd.h" -include "$COMPAT/grep/regex-startend.h" \
    -D_WASI_EMULATED_MMAN -D_WASI_EMULATED_SIGNAL -o grep.wasm grep.c file.c util.c queue.c "$COMPAT/grep/err.c" \
    -lwasi-emulated-mman -lwasi-emulated-signal
)
cp grep/grep.wasm "$OUT/grep.wasm"

# ---- licences and notice ----
cp findutils/LICENSE "$OUT/LICENSE-findutils"
cp diffutils/LICENSE-MIT "$OUT/LICENSE-diffutils-MIT"
cp diffutils/LICENSE-APACHE "$OUT/LICENSE-diffutils-APACHE"
cp sed/LICENSE "$OUT/LICENSE-sed"
cp fbsd/contrib/one-true-awk/LICENSE "$OUT/LICENSE-awk"
sed -n '/SPDX-License-Identifier/,/SUCH DAMAGE/p' fbsd/usr.bin/grep/grep.c > "$OUT/LICENSE-grep"
crates() {   # the Rust crates a tool contains, with their licences
  (cd "$1" && rustup run "$TOOLCHAIN" cargo tree --locked --target wasm32-wasip1 -e normal --prefix none -f '{p} | {l}') \
    | grep -v "proc-macro" | sed 's/ (\*)//; s/ (.*) | / | /' | sort -u | awk -F' \\| ' '{printf "    %-32s %s\n", $1, $2}'
}
{
  echo "The terminal's text and file tools, built for WASI (wasm32-wasip1) by scripts/build-tools.sh"
  echo "with $(rustup run "$TOOLCHAIN" rustc --version | cut -d' ' -f1-2) and wasi-sdk $WASI_SDK."
  echo
  echo "sed.wasm        uutils sed $(echo $SED | cut -d' ' -f1) (https://github.com/uutils/sed, commit $(echo $SED | cut -d' ' -f2)), MIT: LICENSE-sed"
  echo "find.wasm       uutils findutils $(echo $FINDUTILS | cut -d' ' -f1) (https://github.com/uutils/findutils, commit $(echo $FINDUTILS | cut -d' ' -f2)), MIT: LICENSE-findutils"
  echo "                (with the Oniguruma regex library, BSD-2-Clause)"
  echo "diffutils.wasm  uutils diffutils $(echo $DIFFUTILS | cut -d' ' -f1) (https://github.com/uutils/diffutils, commit $(echo $DIFFUTILS | cut -d' ' -f2)), MIT or Apache-2.0: LICENSE-diffutils-*"
  echo "awk.wasm        one-true-awk from FreeBSD $(echo $FREEBSD | cut -d' ' -f1) contrib/one-true-awk (commit $(echo $FREEBSD | cut -d' ' -f2)), LICENSE-awk"
  echo "grep.wasm       FreeBSD grep from $(echo $FREEBSD | cut -d' ' -f1) usr.bin/grep (same commit), BSD-2-Clause: LICENSE-grep"
  echo
  echo "awk and grep are built with the files in scripts/tools-compat/ (no processes under WASI: awk's"
  echo "system() and pipes to commands fail; err(3) for grep)."
  echo "Both link wasi-libc (https://github.com/WebAssembly/wasi-libc; MIT, Apache-2.0 and others)."
  echo
  for p in findutils diffutils sed; do echo "Rust crates in $p:"; crates "$p"; echo; done
} > "$OUT/NOTICE.txt"
ls -l "$OUT"
