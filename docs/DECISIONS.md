# Αποφάσεις

- D1: Το όνομα wasm artifact μένει `intranet_core` (`[lib] name`). Λόγος: tests/pq.test.mjs
  του Intranet, γραμμές 5–6, hardcoded μονοπάτι. Μετονομασία = breaking, μόνο συντονισμένα.
- D2: Exact pins από το lock της πηγής (commit 5d0ab704). Πύλη: gates/lock-drift.sh.
- D3: merge/net έρχονται μαζί στο crate (δοκιμασμένα, ένα artifact για όλους).
- D4: verify.rs std::fs μένει ως έχει — native εργαλεία, το wasm εξάγει μόνο sha256_hex.
- D5: update/backup = μόνο καθαρή λογική. SAF, atomic replace, rollback μένουν στα Java plugins.
- D6: qr εκτός v0.1.0 — δεν υπάρχει πηγή σε intranet, Orbit-Calendar, rhythmos.
- D7: Το "app":"intranet" στο envelope μένει (wire format, το open() το αγνοεί).
  Γενίκευση μόνο με νέο έλεγχο που αποτυγχάνει πριν.
