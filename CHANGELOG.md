# Changelog

## 0.1.0 (αδημοσίευτο — tag μόνο στο Ο3)
- Ο1: Εξαγωγή πυρήνα από intranet@5d0ab704 (envelope, verify, pq, merge, net, wasm, pqtool),
  άθικτη λογική, καρφιτσωμένες εκδόσεις, toolchain pinned, πύλες πριν το commit.
- Ο2: wasm artifact (intranet_core, παγωμένο όνομα), 7 JS modules verbatim,
  rig καταναλωτή με 4 άθικτους ελέγχους Intranet (17 tests), smoke στο artifact,
  eslint/lock-drift/hygiene πύλες, CI με node.
- Ο2-fix: αφαίρεση νεκρού getrandom03 με απόδειξη μη-χρήσης (D11), baseline δηλωμένα.
- Ο4α: πύλες supply-chain — cargo-audit (RustSec), άδειες, SBOM αναπαραγώγιμο, σάρωση ιστορικού. Ενσωματώθηκαν σε gates/all.sh και CI.
- Ο4α-tripwire: η εξαίρεση RUSTSEC-2026-0620 φυλάγεται με έξι μηχανικούς ελέγχους αντί τριών (D17). Προστέθηκαν pin εκδόσεων, έλεγχος backend/target flags και RUSTC_BOOTSTRAP.
- Ο4α-offline: η πύλη RustSec δουλεύει και χωρίς δίκτυο, με όριο παλαιότητας βάσης 7 ημερών και fail-closed σε κάθε άλλη αποτυχία (D19).
- Ο4α-licenses: διορθώθηκε ο parser αδειών (παλιά σύμβαση slash, προτεραιότητα AND/OR, παρενθέσεις) και προστέθηκαν αυτοέλεγχοι (D20).
- Ο4α-licenses: σωστό WITH στον parser αδειών, ρητή προσθήκη Unicode-3.0, νέοι αυτοέλεγχοι. Καταγράφηκε η υποχρέωση THIRD-PARTY notices για το Ο4b (D21/D22).
- Ο4β-1: redteam harness 12 ομάδων επιθέσεων και αναπαραγώγιμος κατάλογος ειδοποιήσεων τρίτων. Ενσωματώθηκαν σε gates/all.sh και CI (D23/D24).
- Ο4β-2: ζευγος ML-DSA-65 (ιδιωτικο seed 32B εκτος repo σε 0600, δημοσιο committed) και release workflow με αναπαραγωγιμο πακετο και υπογραφη που επαληθευεται πριν το ανεβασμα (D25/D26).
- Ο3-προετοιμασία: committed ARTIFACTS.sha256 με πύλη που κόβει σε drift, μετρημένη αναπαραγωγιμότητα wasm, και καταγραφή των αποφάσεων D27/D28.
- D24-κλείσιμο: ενσωμάτωση πραγματικών κειμένων αδειών στο THIRD-PARTY.md, αποδιπλωμένα κατά sha256, με μηχανική φύλαξη της lock-only εξαίρεσης r-efi (D31).
- Τελικό profile με μετρημένο A/B, γειτονική φύλαξη manifest στο build, ρητή επανεκδοση, νέο pin (D32/D33).
- CI shakeout 1: ντετερμινιστικό lock-drift με LC_ALL=C και ονομαστική αναφορά απόκλισης, clippy --locked, πύλη artifacts στο CI, σωστή μέτρηση bytes στις ειδοποιήσεις (D34).
- Release design: πακέτο από καρφιτσωμένα bytes χωρίς rebuild, επικύρωση μέσω workflow_call του ίδιου CI (D35).
- --locked σε κάθε κλήση cargo που παράγει artifact (D36).
- v0.1.1: το πακέτο περιλαμβάνει το rig/ και επαληθεύεται (16/16 manifest + 17 έλεγχοι) πριν υπογραφεί (D37).
- README για καταναλωτή με άδεια πρώτα και εντολές επαλήθευσης· εσωτερικοί κανόνες στο docs/PROCESS.md (D38).
- Καταγραφή συνόρου combiner (D39) + blocking έλεγχος αναπαραγωγιμότητας σε αλλο μηχανημα.
- D40: remap απόλυτων διαδρομών ώστε το δυαδικό να αναπαράγεται μεταξύ μηχανημάτων· επανέκδοση pin.
