# Αποφάσεις

- D1: Το όνομα wasm artifact μένει `intranet_core` (`[lib] name`). Λόγος: tests/pq.test.mjs
  του Intranet, γραμμές 5–6, hardcoded μονοπάτι. Μετονομασία = breaking, μόνο συντονισμένα.
- D2: Exact pins από το lock της πηγής (commit 5d0ab704). Πύλη: gates/lock-drift.sh (baseline).
- D3: merge/net έρχονται μαζί στο crate (δοκιμασμένα, ένα artifact για όλους).
- D4: verify.rs std::fs μένει ως έχει — native εργαλεία, το wasm εξάγει μόνο sha256_hex.
- D5: update/backup = μόνο καθαρή λογική. SAF, atomic replace, rollback μένουν στα Java plugins.
- D6: qr εκτός v0.1.0 — δεν υπάρχει πηγή σε intranet, Orbit-Calendar, rhythmos.
- D7: Το "app":"intranet" στο envelope μένει (wire format, το open() το αγνοεί).
- D8: model.js verbatim ΟΛΟΚΛΗΡΟ, constructors μαζί. Η τομή record.js αναβάλλεται:
  είναι breaking refactor με δικό του red→green, όχι κρυφή μέσα σε βήμα πιστότητας.
  Το domain leakage (album, ocrText κ.λπ.) είναι δηλωμένο χρέος.
- D9: wasm build με RUSTFLAGS --cfg getrandom_backend="wasm_js" (opt-in getrandom 0.3/0.4).
  wasm-bindgen CLI =0.2.130, ίσιο με το crate — αλλιώς σπάει το generated JS.
- D10: rig = προσομοίωση καταναλωτή. Τα 4 test αρχεία του Intranet άθικτα (cmp),
  shims ίδιας μορφής με το Ο3. RED πριν τα js/vendor/shims, GREEN μετά.
- D11: Αφαίρεση getrandom03 (=0.3.4). Απόδειξη μη-χρήσης: cargo unused-deps lint + κανένα grep στο src. Αφαίρεση ΜΟΝΟ του υποδέντρου getrandom 0.3.4 / r-efi 5.3.0 / wasip2 / wit-bindgen (comm πριν/μετά). Baseline δηλωμένα. 14 Rust + 17 άθικτοι JS έλεγχοι πράσινοι μετά.
