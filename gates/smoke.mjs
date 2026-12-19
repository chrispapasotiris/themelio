// Smoke στο ΙΔΙΟ το artifact που θα καταναλωθεί — όχι μήνυμα επιτυχίας.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import init, * as api from '../vendor/intranet-core/intranet_core.js';
await init({ module_or_path: await readFile(fileURLToPath(new URL('../vendor/intranet-core/intranet_core_bg.wasm', import.meta.url))) });

assert.equal(api.sha256_hex(new TextEncoder().encode('abc')),
  'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');

const s = api.seal('{"a":1}', 'κωδικός');
assert.equal(api.open(s, 'κωδικός'), '{"a":1}');
assert.throws(() => api.open(s, 'λάθος'));

const kp = JSON.parse(api.pq_dsa_keygen());
const msg = new TextEncoder().encode('sha256sums');
const sig = api.pq_dsa_sign(kp.sk, msg);
assert.equal(api.pq_dsa_verify(kp.vk, msg, sig), true);
assert.equal(api.pq_dsa_verify(kp.vk, new TextEncoder().encode('sha256sums!'), sig), false);

const doc = t => JSON.stringify({ creators: [], categories: [],
  items: [{ id: 'a', updatedAt: t, deleted: false }], links: [], collections: [] });
const m = JSON.parse(api.merge_json(doc('2026-01-01T00:00:00Z'), doc('2026-01-02T00:00:00Z')));
assert.equal(m.items[0].updatedAt, '2026-01-02T00:00:00Z');
assert.equal(api.private_ip('8.8.8.8'), false);
console.log('SMOKE: artifact επαληθεύτηκε (hash, envelope, DSA, merge, net)');
