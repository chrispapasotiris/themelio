#!/usr/bin/env bash
# Ίδιο crate, ίδια πηγή, wasm. CLI καρφιτσωμένο ίσιο με το crate (=0.2.130).
set -euo pipefail
cd "$(dirname "$0")/.."
RUSTFLAGS='--cfg getrandom_backend="wasm_js"' \
  cargo build --release --target wasm32-unknown-unknown -p themelio-core --features wasm
wasm-bindgen --target web --out-dir vendor/intranet-core \
  target/wasm32-unknown-unknown/release/intranet_core.wasm
test -s vendor/intranet-core/intranet_core.js || { echo "BUILD: λείπει το JS glue"; exit 1; }
test -s vendor/intranet-core/intranet_core_bg.wasm || { echo "BUILD: λείπει το wasm"; exit 1; }
head -c 4 vendor/intranet-core/intranet_core_bg.wasm | cmp - <(printf '\000asm') \
  || { echo "BUILD: το αρχείο δεν είναι wasm (μαγικά bytes)"; exit 1; }
echo "BUILD: artifact επαληθεύτηκε"
