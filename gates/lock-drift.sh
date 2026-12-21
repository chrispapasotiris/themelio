#!/usr/bin/env bash
# Συμφωνία εξαρτήσεων με το καρφιτσωμένο baseline. Offline, ντετερμινιστικό.
# LC_ALL=C υποχρεωτικό: η ταξινόμηση αλλιώς αλλάζει μεταξύ μηχανημάτων.
set -euo pipefail
cd "$(dirname "$0")/.."
pairs() {
  awk '/^name = /{n=$3} /^version = /{v=$3; gsub(/"/,"",n); gsub(/"/,"",v);
       if (n!="intranet-core" && n!="themelio-core") print n, v}' Cargo.lock | LC_ALL=C sort
}
if ! pairs | diff gates/lock-baseline.txt - > /tmp/th_lockdiff.txt; then
  echo "LOCK-DRIFT: αποκλιση απο το baseline"
  cat /tmp/th_lockdiff.txt
  exit 1
fi
echo "LOCK-DRIFT: καμία μετατόπιση"
