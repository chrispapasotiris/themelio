// Πύλη αδειών από cargo metadata.
// SPDX προτεραιότητα: WITH (μέρος του αναγνωριστικού) > AND > OR. Παρενθέσεις σεβαστές.
// Παλιά σύμβαση MIT/Apache-2.0 = διπλή άδεια, ισοδύναμο με OR.
// Αυτοέλεγχοι πριν τον έλεγχο πακέτων. Άγνωστο ή μη αναλύσιμο = fail.
import { execFileSync } from 'node:child_process';

const ALLOW = new Set([
  'mit', 'apache-2.0', 'bsd-2-clause', 'bsd-3-clause', 'isc', 'cc0-1.0', 'unlicense', 'mit-0',
  'unicode-3.0'
]);

function tokenize(s) {
  const out = [];
  let cur = '';
  for (const ch of s) {
    if (ch === '(' || ch === ')') { if (cur) { out.push(cur); cur = ''; } out.push(ch); }
    else if (/\s/.test(ch)) { if (cur) { out.push(cur); cur = ''; } }
    else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}

function evaluate(expr) {
  const toks = tokenize(String(expr).replace(/\s*\/\s*/g, ' OR '));
  let i = 0;
  const kw = k => toks[i] !== undefined && toks[i].toLowerCase() === k;
  function factor() {
    const t = toks[i];
    if (t === undefined) throw new Error('ελλιπής έκφραση');
    if (t === '(') { i++; const v = orExpr(); if (toks[i] !== ')') throw new Error('μη κλειστή παρένθεση'); i++; return v; }
    if (t === ')') throw new Error('κενή παρένθεση');
    const low = t.toLowerCase();
    if (low === 'or' || low === 'and' || low === 'with') throw new Error('μη αναμενόμενος τελεστής ' + t);
    if (/^(licenseref|documentref)/i.test(t)) throw new Error('μη SPDX αναφορά ' + t);
    i++;
    let id = low;
    if (kw('with')) {
      i++;
      const m = toks[i];
      if (m === undefined || m === '(' || m === ')') throw new Error('ελλιπές WITH');
      const ml = m.toLowerCase();
      if (ml === 'or' || ml === 'and' || ml === 'with') throw new Error('ελλιπές WITH');
      i++;
      id = low + ' with ' + ml;
    }
    return ALLOW.has(id);
  }
  function andTerm() { let v = factor(); while (kw('and')) { i++; const r = factor(); v = v && r; } return v; }
  function orExpr() { let v = andTerm(); while (kw('or')) { i++; const r = andTerm(); v = v || r; } return v; }
  const v = orExpr();
  if (i !== toks.length) throw new Error('υπόλοιπο έκφρασης: ' + toks.slice(i).join(' '));
  return v;
}

const CASES = [
  ['MIT/Apache-2.0', true],
  ['MIT OR Apache-2.0', true],
  ['MIT AND GPL-3.0', false],
  ['(MIT OR Apache-2.0) AND GPL-3.0', false],
  ['(MIT OR GPL-3.0) AND Apache-2.0', true],
  ['GPL-3.0-only', false],
  ['(MIT OR Apache-2.0) AND Unicode-3.0', true],
  ['Unicode-3.0 AND GPL-3.0', false],
  ['Apache-2.0 WITH LLVM-exception', false],
  ['Apache-2.0 WITH LLVM-exception OR Apache-2.0 OR MIT', true]
];
for (const [expr, want] of CASES) {
  let got;
  try { got = evaluate(expr); } catch { got = 'throw'; }
  if (got !== want) { console.error('ΑΥΤΟΕΛΕΓΧΟΣ PARSER ΑΠΕΤΥΧΕ: ' + expr + ' -> ' + got + ', αναμενόταν ' + want); process.exit(1); }
}
console.log('ΑΔΕΙΕΣ: αυτοέλεγχοι parser εντάξει');

const meta = JSON.parse(execFileSync('cargo', ['metadata','--locked','--format-version','1'], { encoding:'utf8', maxBuffer: 64*1024*1024 }));
const members = new Set(meta.workspace_members);
const bad = [];
let n = 0;
for (const p of meta.packages) {
  if (members.has(p.id)) continue;
  n++;
  if (!p.license) { bad.push(p.name + ' ' + p.version + ': χωρίς SPDX πεδίο'); continue; }
  let ok;
  try { ok = evaluate(p.license); } catch (e) { bad.push(p.name + ' ' + p.version + ': ' + p.license + ' (' + e.message + ')'); continue; }
  if (!ok) bad.push(p.name + ' ' + p.version + ': ' + p.license);
}
if (bad.length) {
  console.error('ΑΔΕΙΕΣ ΕΚΤΟΣ ΛΙΣΤΑΣ:');
  for (const b of bad) console.error('  ' + b);
  process.exit(1);
}
console.log('ΑΔΕΙΕΣ: ' + n + ' εξαρτήσεις εντός λίστας');
