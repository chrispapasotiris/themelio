#!/usr/bin/env bash
# Συμφωνία εξαρτήσεων με το καρφιτσωμένο baseline της πηγής. Offline.
set -euo pipefail
cd "$(dirname "$0")/.."
awk '/^name = /{n=$3} /^version = /{v=$3; gsub(/"/,"",n); gsub(/"/,"",v);
     if (n!="intranet-core" && n!="themelio-core") print n, v}' Cargo.lock \
  | sort | diff gates/lock-baseline.txt - >/dev/null \
  || { echo "LOCK-DRIFT: μετατοπίστηκαν εξαρτήσεις"; exit 1; }
echo "LOCK-DRIFT: καμία μετατόπιση"
