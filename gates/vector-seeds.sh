#!/usr/bin/env bash
# Το fixture περιέχει πεδία με ονόματα sk/ss. Επιτρέπονται ΜΟΝΟ τα δημοσιευμένα
# συνθετικά seeds. Αν καποτε παραχθει απο πραγματικα κλειδια, κοβει πριν το commit.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PY'
import json, sys
d = json.load(open('rig/kat/handshake-v2.json', encoding='utf-8'))
s = d['seeds_public_not_secret']
want = {
    'mlkem_recipient_seed': bytes(range(64)).hex(),
    'encapsulation_m': 'a5' * 32,
    'x25519_sender_sk': '11' * 32,
    'x25519_recipient_sk': '22' * 32,
}
bad = [k for k, v in want.items() if s.get(k) != v]
if bad:
    print('VECTOR-SEEDS: ΜΗ αναμενομενα seeds — πιθανο πραγματικο κλειδι:', bad)
    sys.exit(1)
print('VECTOR-SEEDS: μονο τα δημοσιευμενα συνθετικα seeds')
PY
