// Επιθέσεις στη δική μας επιφάνεια. Κάθε ομάδα είναι πραγματικός τρόπος κατάχρησης.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import init, * as api from '../vendor/intranet-core/intranet_core.js';
import { sealBackup, openBackup } from '../js/backup.js';
import { Store } from '../js/store.js';
import { memoryAdapter } from '../js/memory-adapter.js';
import { createCreator } from '../js/model.js';
import { releaseAssetDigest } from '../js/updatedigest.js';

await init({ module_or_path: await readFile(fileURLToPath(new URL('../vendor/intranet-core/intranet_core_bg.wasm', import.meta.url))) });
const te = new TextEncoder();
const b64 = b => Buffer.from(b).toString('base64');
let n = 0;
const ok = name => { n++; console.log('  ok ' + name); };

const s = api.seal('{"a":1}', 'κωδικός');

for (const f of ['m', 't', 'p']) {
  const v = JSON.parse(s);
  v[f] = f === 'm' ? 8 : f === 't' ? 0 : 2;
  assert.throws(() => api.open(JSON.stringify(v), 'κωδικός'));
}
ok('υποβάθμιση παραμέτρων KDF απορρίπτεται');

const stripped = JSON.parse(s);
delete stripped.enc;
assert.equal(api.open(JSON.stringify(stripped), 'κωδικός'), JSON.stringify(stripped));
await assert.rejects(() => openBackup(JSON.stringify(stripped)));
const confused = JSON.parse(s);
confused.enc = true;
assert.throws(() => api.open(JSON.stringify(confused), 'κωδικός'));
ok('αφαίρεση enc περνά ως plaintext στο wasm αλλά κόβεται στο backup');

for (const f of ['salt', 'iv', 'ct']) {
  const v = JSON.parse(s);
  delete v[f];
  assert.throws(() => api.open(JSON.stringify(v), 'κωδικός'));
  const w = JSON.parse(s);
  w[f] = '!!!not-base64!!!';
  assert.throws(() => api.open(JSON.stringify(w), 'κωδικός'));
}
const longIv = JSON.parse(s);
longIv.iv = b64(new Uint8Array(13));
assert.throws(() => api.open(JSON.stringify(longIv), 'κωδικός'));
ok('ελλιπή πεδία, κακό base64 και λάθος μήκος IV απορρίπτονται');

const k = b64(new Uint8Array(32).fill(7));
const ks = api.seal_key('{"a":1}', k);
assert.equal(api.open_key(ks, k), '{"a":1}');
assert.throws(() => api.open_key(ks, b64(new Uint8Array(32).fill(8))));
assert.throws(() => api.open_key(s, k));
assert.throws(() => api.seal_key('{"a":1}', b64(new Uint8Array(16))));
ok('ξένο σχήμα, λάθος κλειδί και λάθος μήκος κλειδιού απορρίπτονται');

const kp = JSON.parse(api.pq_dsa_keygen());
const msg = te.encode('SHA256SUMS');
const sig = api.pq_dsa_sign(kp.sk, msg);
assert.equal(api.pq_dsa_verify(kp.vk, msg, sig), true);
assert.equal(api.pq_dsa_verify(kp.vk, msg, b64(new Uint8Array(3309))), false);
assert.equal(api.pq_dsa_verify(' garbage ', msg, sig), false);
assert.equal(api.pq_dsa_verify(JSON.parse(api.pq_dsa_keygen()).vk, msg, sig), false);
assert.equal(api.pq_dsa_verify(kp.vk, msg, sig.slice(0, sig.length - 4)), false);
ok('πλαστή, κομμένη και ξένη υπογραφή απορρίπτονται');

const a = JSON.parse(api.pq_kem_keygen());
const enc = JSON.parse(api.pq_kem_encaps(a.ek));
assert.equal(api.pq_kem_decaps(a.dk, enc.ct), enc.ss);
assert.notEqual(api.pq_kem_decaps(JSON.parse(api.pq_kem_keygen()).dk, enc.ct), enc.ss);
assert.throws(() => api.pq_kem_encaps('not-base64'));
ok('λάθος decapsulation key δεν δίνει το ίδιο μυστικό');

for (const ip of ['169.254.169.254', '0.0.0.0', '8.8.8.8', '172.32.0.1', '192.169.1.1', '::ffff:192.168.1.1', '192.168.1.1:80', '2130706433', '']) {
  assert.equal(api.private_ip(ip), false, ip);
}
for (const ip of ['10.0.0.1', '172.16.0.1', '192.168.0.1', '127.0.0.1', '::1', 'fd00::1']) {
  assert.equal(api.private_ip(ip), true, ip);
}
ok('link-local, cloud metadata και mapped IPv6 δεν θεωρούνται τοπικοί');

const seen = new Set();
for (let i = 0; i < 200; i++) {
  const t = api.sync_token();
  assert.equal(t.length, 8);
  assert.match(t, /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/);
  seen.add(t);
}
assert.ok(seen.size > 190);
ok('token: σταθερό μήκος, χωρίς αμφίσημους χαρακτήρες, μη επαναλαμβανόμενο');

assert.throws(() => api.merge_json('{}', '{}'));
assert.throws(() => api.merge_json('not json', '{}'));
const doc = t => JSON.stringify({ creators: [], categories: [], items: [{ id: 'a', updatedAt: t, deleted: false }], links: [], collections: [] });
const merged = JSON.parse(api.merge_json(doc('2026-01-01T00:00:00Z'), doc('2026-01-02T00:00:00Z')));
assert.equal(merged.items[0].updatedAt, '2026-01-02T00:00:00Z');
ok('merge: ελλιπές ή κακό JSON απορρίπτεται, το νεότερο κερδίζει');

const rel = d => ({ tag_name: 'v1.0.0', assets: [{ name: 'a.tar.gz', state: 'uploaded', digest: d }] });
assert.equal(releaseAssetDigest(rel('sha256:' + 'AB'.repeat(32)), 'v1.0.0', 'a.tar.gz'), 'ab'.repeat(32));
assert.equal(releaseAssetDigest(rel('  sha256:' + 'ab'.repeat(32) + '  '), 'v1.0.0', 'a.tar.gz'), 'ab'.repeat(32));
for (const d of ['sha256:' + 'ab'.repeat(31), 'sha512:' + 'ab'.repeat(32), 'ab'.repeat(32), 'sha256:' + 'zz'.repeat(32), undefined]) {
  assert.throws(() => releaseAssetDigest(rel(d), 'v1.0.0', 'a.tar.gz'));
}
assert.throws(() => releaseAssetDigest({ tag_name: 'v1.0.0', assets: [{ name: 'a.tar.gz', state: 'pending', digest: 'sha256:' + 'ab'.repeat(32) }] }, 'v1.0.0', 'a.tar.gz'));
ok('digest: λάθος μήκος, αλγόριθμος ή κατάσταση απορρίπτονται');

const st = await new Store(memoryAdapter()).load();
await assert.rejects(() => st.upsert('nope', {}));
await assert.rejects(() => st.delete('creators', 'missing'));
await assert.rejects(() => st.restoreSnapshot('missing'));
const c = await st.upsert('creators', createCreator({ username: 'x' }));
await st.delete('creators', c.id);
assert.equal(st.live('creators').length, 0);
await st.undoDelete('creators', c.id);
assert.equal(st.live('creators').length, 1);
ok('store: άγνωστος πίνακας, εγγραφή και snapshot απορρίπτονται');

const good = JSON.parse(await sealBackup({ creators: [], categories: [], items: [] }));
await assert.rejects(() => openBackup(JSON.stringify({ ...good, sha256: 'ab'.repeat(32) })));
await assert.rejects(() => openBackup(JSON.stringify({ ...good, payload: 123 })));
await assert.rejects(() => openBackup(JSON.stringify({ app: 'other', payload: good.payload, sha256: good.sha256 })));
ok('backup: αλλοιωμένο checksum, μη string payload και ξένη εφαρμογή απορρίπτονται');

console.log('REDTEAM: ' + n + ' ομάδες επιθέσεων απορρίφθηκαν');
