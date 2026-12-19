# Θεμέλιο

Κοινή βιβλιοθήκη-πλατφόρμα. Δεν γράφεται νέος κώδικας λογικής — εξάγεται ώριμος
από το Intranet (commit 5d0ab704). Ίδιος Rust πυρήνας native και wasm.

## Παγωμένη επιφάνεια v0.1.0
Rust/wasm: seal/open, seal_key/open_key, sha256_hex, merge_json, private_ip, sync_token,
pq_kem_*, pq_x_*, pq_hybrid_key, pq_dsa_*, pqtool CLI.
JS (js/): model, store, memory-adapter, backup, crypto, wasm, updatedigest — verbatim.
Καμία αλλαγή υπογραφής, ονόματος artifact, wire format.

## Κατανάλωση (αφού δημιουργηθεί tag — όχι branch)
Cargo: themelio-core = { git = "https://github.com/chrispapasotiris/themelio", tag = "v0.1.0" }
npm: "themelio": "github:chrispapasotiris/themelio#v0.1.0"

## Ορισμός ολοκλήρωσης
Το Intranet καταναλώνει Θεμέλιο και ΟΛΟΙ οι υπάρχοντες έλεγχοί του περνούν ΧΩΡΙΣ αλλαγή.
Αν χρειαστεί αλλαγή ελέγχου, άλλαξε συμπεριφορά και έγινε λάθος.

## Πύλες
bash gates/all.sh — υγιεινή πρώτη, fmt, fmt check, clippy -D warnings, cargo test --locked,
lock-drift, node --check, eslint, build-wasm, 17 άθικτοι έλεγχοι Intranet, smoke στο artifact.
Όχι push χωρίς ρητή εντολή.

## Κατάσταση
Ο1: πυρήνας Rust. Ο2: wasm artifact + JS + rig καταναλωτή (RED→GREEN αποδείχθηκε).
Ο3: κατανάλωση στο πραγματικό Intranet. Ο4: cargo-audit, άδειες, SBOM, release με pqtool.
