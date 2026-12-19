// SBOM από cargo metadata: SPDX-lite, ταξινομημένο, ελεγμένο για αναπαραγωγιμότητα.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
function build() {
  const meta = JSON.parse(execFileSync('cargo', ['metadata','--locked','--format-version','1'], { encoding:'utf8', maxBuffer: 64*1024*1024 }));
  const packages = meta.packages.map(p => ({
    name: p.name,
    versionInfo: p.version,
    licenseConcluded: p.license || 'NOASSERTION',
    externalRefs: [{ referenceCategory:'PACKAGE-MANAGER', referenceType:'purl', referenceLocator:'pkg:cargo/' + p.name + '@' + p.version }]
  })).sort((a, b) => (a.name + a.versionInfo).localeCompare(b.name + b.versionInfo));
  return JSON.stringify({
    spdxVersion: 'SPDX-2.3',
    dataLicense: 'CC0-1.0',
    name: 'themelio',
    documentNamespace: 'https://github.com/chrispapasotiris/themelio/sbom',
    creationInfo: { creators: ['Tool: themelio-gates'] },
    packages
  }, null, 2) + '\n';
}
const a = build();
const b = build();
if (a !== b) { console.error('SBOM: μη αναπαραγώγιμο'); process.exit(1); }
writeFileSync('SBOM.spdx.json', a);
console.log('SBOM: ' + JSON.parse(a).packages.length + ' πακέτα, αναπαραγώγιμο');
