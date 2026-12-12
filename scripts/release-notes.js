'use strict';
// Imprime as notas de uma versão a partir do CHANGELOG.md (usado pelo workflow de release).
const fs = require('fs');
const path = require('path');
const { extractSection } = require('../src/main/changelog');

const version = (process.argv[2] || require('../package.json').version).replace(/^v/, '');
const md = fs.readFileSync(path.join(__dirname, '..', 'CHANGELOG.md'), 'utf8');
const section = extractSection(md, version);
if (!section) {
  console.error(`CHANGELOG.md não tem uma seção para a versão ${version}.`);
  process.exit(1);
}
const repo = 'https://github.com/proxygameplayss-dotcom/Lua';
process.stdout.write(`${section.body}

---

### Downloads
- **Lua-Setup-${version}.exe**: instalador (recomendado, recebe atualizações automáticas)
- **Lua-Portable-${version}.exe**: versão portátil, sem instalação

Lista completa de mudanças: ${repo}/blob/v${version}/CHANGELOG.md
`);
