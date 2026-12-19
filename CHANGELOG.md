# Changelog

## 0.1.0 (αδημοσίευτο — tag μόνο στο Ο3)
- Ο1: Εξαγωγή πυρήνα από intranet@5d0ab704 (envelope, verify, pq, merge, net, wasm, pqtool),
  άθικτη λογική, καρφιτσωμένες εκδόσεις, toolchain pinned, πύλες πριν το commit.
- Ο2: wasm artifact (intranet_core, παγωμένο όνομα), 7 JS modules verbatim,
  rig καταναλωτή με 4 άθικτους ελέγχους Intranet (17 tests), smoke στο artifact,
  eslint/lock-drift/hygiene πύλες, CI με node.
- Ο2-fix: αφαίρεση νεκρού getrandom03 με απόδειξη μη-χρήσης (D11), baseline δηλωμένα.
