'use strict';
const path = require('path');
const { exists } = require('./fsutil');

/**
 * Localiza o aplicativo de uma loja (Steam, Epic, Battle.net...), que pode
 * estar em um disco diferente dos jogos. Ordem: registro de desinstalação,
 * depois as pastas comuns em todas as unidades.
 */
async function findClient({ name, uninstall = [], displayName, drives = [], relPaths = [], exe }) {
  const reg = uninstall.find((u) => displayName.test(u.DisplayName || '') && u.InstallLocation);
  if (reg) return { name, path: reg.InstallLocation.replace(/[\\/]+$/, ''), found: true };
  for (const d of drives) {
    if (d.kind === 'network' || d.kind === 'optical') continue;
    for (const rel of relPaths) {
      const dir = path.join(d.root, rel);
      if (await exists(path.join(dir, exe))) return { name, path: dir, found: true };
    }
  }
  return { name, path: null, found: false };
}

module.exports = { findClient };
