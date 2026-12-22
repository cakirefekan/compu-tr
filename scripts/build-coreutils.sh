#!/bin/sh
# Builds public/app/vendor/coreutils/coreutils.wasm: uutils coreutils compiled to WASI (wasm32-wasip1)
# for the IDE's terminal (public/app/terminal.js). Needs rustup (https://rustup.rs) and git; downloads
# the Rust target, the coreutils source and its crates (crates.io).
#
#   scripts/build-coreutils.sh [work-dir]
set -eu

VERSION=0.13.0
COMMIT=07b76df463390fd56856725201ae52df5df0a063
TOOLCHAIN=${TOOLCHAIN:-1.92.0}
# the commands the terminal offers (terminal.js COREUTILS)
FEATURES=cat,cp,echo,head,tail,ls,mkdir,mv,rm,rmdir,pwd,sort,uniq,wc,tr,cut,touch,seq,tee,basename,dirname,printf,true,false,test,date,sleep,nl,tac,paste,expr,fold,od,yes,comm,join,expand,unexpand,fmt,factor,shuf,split,base64,printenv,realpath,tsort,numfmt

ROOT=$(cd "$(dirname "$0")/.." && pwd)
OUT="$ROOT/public/app/vendor/coreutils"
WORK=${1:-"${TMPDIR:-/tmp}/compu-coreutils"}

rustup run "$TOOLCHAIN" rustc --version >/dev/null 2>&1 || rustup toolchain install "$TOOLCHAIN" --profile minimal
rustup target add wasm32-wasip1 --toolchain "$TOOLCHAIN"

# cargo finds this rustc also where rustup's proxies are not on PATH (Homebrew's rustup)
RUSTC=$(rustup which --toolchain "$TOOLCHAIN" rustc)
export RUSTC

mkdir -p "$WORK"
if [ ! -d "$WORK/coreutils" ]; then
  git clone --depth 1 --branch "$VERSION" https://github.com/uutils/coreutils.git "$WORK/coreutils"
fi
cd "$WORK/coreutils"
[ "$(git rev-parse HEAD)" = "$COMMIT" ] || { echo "unexpected commit $(git rev-parse HEAD)" >&2; exit 1; }

rustup run "$TOOLCHAIN" cargo build --locked --profile release-small --target wasm32-wasip1 --no-default-features --features "$FEATURES"

mkdir -p "$OUT"
cp target/wasm32-wasip1/release-small/coreutils.wasm "$OUT/coreutils.wasm"
cp LICENSE "$OUT/LICENSE"
cp LICENSE "$ROOT/public/licenses/uutils-coreutils-MIT.txt"
{
  echo "coreutils.wasm: uutils coreutils $VERSION (https://github.com/uutils/coreutils, MIT, see LICENSE),"
  echo "commit $COMMIT, built for wasm32-wasip1 with $(rustup run "$TOOLCHAIN" rustc --version | cut -d' ' -f1-2) by scripts/build-coreutils.sh:"
  echo
  echo "  cargo build --locked --profile release-small --target wasm32-wasip1 --no-default-features \\"
  echo "    --features $FEATURES"
  echo
  echo "It also contains these Rust crates (crates.io), under the licenses given by each crate"
  echo "(texts: https://spdx.org/licenses/):"
  echo
  rustup run "$TOOLCHAIN" cargo tree --locked --target wasm32-wasip1 --no-default-features --features "$FEATURES" -e normal --prefix none -f '{p} | {l}' \
    | grep -v "proc-macro\|^uu_\|^coreutils \|^uucore\|^uutils" | sed 's/ (\*)//; s/ (.*) | / | /' | sort -u \
    | awk -F' \\| ' '{printf "  %-34s %s\n", $1, $2}'
} > "$OUT/NOTICE.txt"
ls -l "$OUT/coreutils.wasm"
