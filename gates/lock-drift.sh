#!/usr/bin/env bash
# Συμφωνία εξαρτήσεων: καμία μετατόπιση εκδόσεων πέρα από τη μετονομασία ρίζας.
set -euo pipefail
pairs() {
  awk '/^name = /{n=$3} /^version = /{v=$3; gsub(/"/,"",n); gsub(/"/,"",v);
       if (n!="intranet-core" && n!="themelio-core") print n, v}' "$1" | sort
}
diff <(pairs "$1") <(pairs "$2") >/dev/null || { echo "LOCK-DRIFT: μετατοπίστηκαν εξαρτήσεις"; exit 1; }
echo "LOCK-DRIFT: καμία μετατόπιση"
