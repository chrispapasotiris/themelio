#!/usr/bin/env bash
# Ρητη επανεκδοση manifest. Αλλαζει το pin — δεν τρεχει αυτοματα ποτε.
set -euo pipefail
cd "$(dirname "$0")/.."
LIST=$(ls vendor/intranet-core/* js/*.js rig/tests/*.test.mjs | LC_ALL=C sort)
sha256sum $LIST > ARTIFACTS.sha256
echo "REISSUE: $(wc -l < ARTIFACTS.sha256) αντικειμενα"
cat ARTIFACTS.sha256
