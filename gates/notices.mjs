// Ειδοποιήσεις τρίτων: πραγματικά κείμενα αδειών από τα τοπικά crates,
// αποδιπλωμένα κατά sha256. Fail-closed σε κείμενο που λείπει.
// Τα lock-only (δεν μεταγλωττίζονται στους στόχους μας) ελέγχονται μηχανικά.
import { execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';

const TARGETS = ['x86_64-unknown-linux-gnu', 'wasm32-unknown-unknown'];
const LOCK_ONLY = new Set(['r-efi']);
const OPTS = { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 };

function build() {
  const m = JSON.parse(execFileSync('cargo', ['metadata','--locked','--format-version','1'], OPTS));
  const members = new Set(m.workspace_members);
  const graphs = TARGETS.map(t => execFileSync('cargo', ['tree','--locked','--target',t,'-e','normal'], OPTS)).join('\n');
  const rows = [];
  const texts = new Map();
  for (const p of m.packages) {
    if (members.has(p.id)) continue;
    const dir = dirname(p.manifest_path);
    const files = readdirSync(dir, { withFileTypes: true })
      .filter(e => e.isFile() && /LICENSE|COPYING|NOTICE/i.test(e.name))
      .map(e => e.name).sort();
    if (files.length === 0) {
      if (!LOCK_ONLY.has(p.name)) throw new Error('χωρίς κείμενο άδειας: ' + p.name + ' ' + p.version);
      if (graphs.includes(p.name)) throw new Error('lock-only εξαίρεση μέσα στο build graph: ' + p.name);
      rows.push([p.name, p.version, p.license || 'NOASSERTION', '', 'lock-only, δεν μεταγλωττίζεται']);
      continue;
    }
    const ids = [];
    for (const f of files) {
      const body = readFileSync(join(dir, f), 'utf8');
      const id = createHash('sha256').update(body).digest('hex').slice(0, 12);
      if (!texts.has(id)) texts.set(id, { body, files: new Set(), pkgs: new Set() });
      texts.get(id).files.add(f);
      texts.get(id).pkgs.add(p.name + ' ' + p.version);
      ids.push(id);
    }
    rows.push([p.name, p.version, p.license || 'NOASSERTION', ids.join(' '), '']);
  }
  rows.sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1]));
  const out = [
    '# Ειδοποιήσεις τρίτων',
    '',
    'Παράγεται από το Cargo.lock μέσω cargo metadata. Τα κείμενα αδειών διαβάζονται',
    'από τα τοπικά crates και ενσωματώνονται αυτούσια, αποδιπλωμένα κατά sha256.',
    'Όσα δεν μεταγλωττίζονται για τους στόχους μας αναφέρονται ως lock-only και',
    'ελέγχεται μηχανικά ότι δεν εμφανίζονται στα build graphs.',
    '',
    '| Πακέτο | Έκδοση | Άδεια | Κείμενα | Σημείωση |',
    '| --- | --- | --- | --- | --- |'
  ];
  for (const r of rows) out.push('| ' + r.join(' | ') + ' |');
  for (const id of [...texts.keys()].sort()) {
    const t = texts.get(id);
    out.push('', '## Κείμενο ' + id, '',
      'Αρχεία: ' + [...t.files].sort().join(', '),
      'Πακέτα: ' + [...t.pkgs].sort().join(', '), '', '```', t.body.trimEnd(), '```');
  }
  return out.join('\n') + '\n';
}

const a = build();
const b = build();
if (a !== b) { console.error('NOTICES: μη αναπαραγώγιμο'); process.exit(1); }
writeFileSync('THIRD-PARTY.md', a);
const uniq = (a.match(/^## Κείμενο /gm) || []).length;
console.log('NOTICES: ' + uniq + ' μοναδικά κείμενα, ' + Buffer.byteLength(a, 'utf8') + ' bytes, αναπαραγώγιμο');
