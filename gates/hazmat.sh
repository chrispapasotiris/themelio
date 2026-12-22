#!/usr/bin/env bash
# Το encapsulate_deterministic είναι hazmat. Επιτρέπεται ΜΟΝΟ στη γεννήτρια
# διανυσμάτων και στους ελέγχους. Σε διαδρομή παραγωγής κόβει.
set -euo pipefail
cd "$(dirname "$0")/.."
HITS=$(grep -rln 'encapsulate_deterministic' rust/themelio-core/src rust/themelio-core/tests 2>/dev/null \
  | grep -v 'src/bin/katgen.rs' | grep -v '^rust/themelio-core/tests/' || true)
if [ -n "$HITS" ]; then
  echo "HAZMAT: encapsulate_deterministic εκτος γεννητριας/ελεγχων:"; echo "$HITS"; exit 1
fi
echo "HAZMAT: μονο σε γεννητρια και ελεγχους"
