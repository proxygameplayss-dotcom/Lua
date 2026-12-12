'use strict';
const fs = require('fs');
const path = require('path');

// Executáveis que não são o jogo em si
const BAD_EXE = /(unins|uninstall|crash|setup|redist|vc_?redist|dxsetup|directx|agent|errorreport|bugreport|helper|updater|repair|easyanticheat|battleye|vulkan|dotnet|install|prereq|cefprocess|subprocess|webhelper|reporter)/i;

/**
 * Procura o executável principal na pasta do jogo.
 * prefer: lista de expressões, em ordem de preferência (ex: /^Play/i).
 */
async function findMainExe(dir, { prefer = [/launcher/i], subdirs = ['', '_retail_', 'x86_64', 'Binaries\\Win64', 'bin', 'bin\\x64'] } = {}) {
  if (!dir) return null;
  for (const sub of subdirs) {
    const d = sub ? path.join(dir, sub) : dir;
    let entries = [];
    try { entries = await fs.promises.readdir(d, { withFileTypes: true }); } catch { continue; }
    const exes = entries.filter((e) => e.isFile() && /\.exe$/i.test(e.name) && !BAD_EXE.test(e.name)).map((e) => path.join(d, e.name));
    if (!exes.length) continue;
    for (const re of prefer) {
      const hit = exes.find((x) => re.test(path.basename(x)));
      if (hit) return hit;
    }
    // sem preferência: o maior executável costuma ser o jogo
    let best = exes[0];
    let bestSize = -1;
    for (const x of exes) {
      try { const s = (await fs.promises.stat(x)).size; if (s > bestSize) { best = x; bestSize = s; } } catch { /* ignora */ }
    }
    return best;
  }
  return null;
}

module.exports = { findMainExe, BAD_EXE };
