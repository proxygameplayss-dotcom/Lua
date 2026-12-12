'use strict';
const path = require('path');

/** Retorna o identificador da unidade de um caminho (ex: "D:" ou "\\\\servidor\\pasta"). */
function driveOf(p, mounts = []) {
  if (!p) return null;
  const m = /^([a-zA-Z]):/.exec(p);
  if (m) return m[1].toUpperCase() + ':';
  const unc = /^\\\\([^\\]+)\\([^\\]+)/.exec(p);
  if (unc) return `\\\\${unc[1]}\\${unc[2]}`;
  // Linux/macOS (uso em desenvolvimento): maior ponto de montagem que contém o caminho
  let best = null;
  for (const mnt of mounts) {
    const root = mnt.endsWith('/') ? mnt : mnt + '/';
    if ((p + '/').startsWith(root) && (!best || mnt.length > best.length)) best = mnt;
  }
  return best;
}

function normalize(p) {
  if (!p) return p;
  return path.win32.normalize(p).replace(/[\\/]+$/, '').toLowerCase();
}

module.exports = { driveOf, normalize };
