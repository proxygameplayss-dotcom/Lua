'use strict';

/** Extrai do CHANGELOG.md a seção de uma versão ("## [x.y.z] ..."). */
function extractSection(markdown, version) {
  const lines = String(markdown).split(/\r?\n/);
  const v = String(version).replace(/^v/, '');
  const start = lines.findIndex((l) => new RegExp(`^##\\s+\\[?v?${v.replace(/\./g, '\\.')}\\]?(\\s|$)`).test(l));
  if (start < 0) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) if (/^##\s/.test(lines[i])) { end = i; break; }
  return { title: lines[start].replace(/^##\s+/, ''), body: lines.slice(start + 1, end).join('\n').trim() };
}

function compareVersions(a, b) {
  const pa = String(a || '0').replace(/^v/, '').split(/[.-]/).map((x) => parseInt(x, 10) || 0);
  const pb = String(b || '0').replace(/^v/, '').split(/[.-]/).map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  return 0;
}

module.exports = { extractSection, compareVersions };
