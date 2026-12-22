#!/usr/bin/env bash
# Ίδιο crate, ίδια πηγή, wasm. CLI καρφιτσωμένο ίσιο με το crate (=0.2.130).
# Ονόματα αφαιρούνται ΜΕΤΑ το bindgen: το rustc strip σκοτώνει το target_features.
# Remap: οι θέσεις panic των εξαρτήσεων ενσωματώνουν απόλυτο CARGO_HOME, οπότε
# χωρίς remap το δυαδικό διαφέρει ανά μηχάνημα. Ο προορισμός είναι σταθερός.
# Γειτονικη φυλαξη: οποιος χτιζει, επαληθευει το manifest στην ιδια κινηση.
set -euo pipefail
cd "$(dirname "$0")/.."
CH="${CARGO_HOME:-$HOME/.cargo}"
export RUSTFLAGS="--cfg getrandom_backend=\"wasm_js\" --remap-path-prefix=${CH}=/cargo --remap-path-prefix=$(pwd)=/build"
cargo build --release --locked --target wasm32-unknown-unknown -p themelio-core --features wasm
wasm-bindgen --target web --remove-name-section --out-dir vendor/intranet-core \
  target/wasm32-unknown-unknown/release/intranet_core.wasm 2>/tmp/th_bindgen.log
cat /tmp/th_bindgen.log
if grep -q 'custom section is missing' /tmp/th_bindgen.log; then
  echo "BUILD: το bindgen δεν ανιχνευει features — ακυρη ρυθμιση strip"; exit 1
fi
test -s vendor/intranet-core/intranet_core.js || { echo "BUILD: λειπει το JS glue"; exit 1; }
test -s vendor/intranet-core/intranet_core_bg.wasm || { echo "BUILD: λειπει το wasm"; exit 1; }
head -c 4 vendor/intranet-core/intranet_core_bg.wasm | cmp - <(printf '\000asm') \
  || { echo "BUILD: δεν ειναι wasm (μαγικα bytes)"; exit 1; }
if ! bash gates/artifacts.sh; then
  echo "BUILD: τα artifact αλλαξαν — τρεξε gates/artifacts-reissue.sh και ξανακαρφιτσωσε"
  exit 1
fi
echo "BUILD: artifact επαληθευτηκε"
