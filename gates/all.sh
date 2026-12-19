#!/usr/bin/env bash
# Πύλες Ο1 (Rust). Οι JS πύλες (lint, node tests, build, smoke, επιθέσεις)
# μπαίνουν στο Ο2 — δεν προσποιούμαστε ότι υπάρχουν.
set -euo pipefail
cd "$(dirname "$0")/.."
bash gates/hygiene.sh
cargo fmt --all
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace --locked
