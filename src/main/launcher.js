'use strict';
const { spawn } = require('child_process');
const fs = require('fs');

const ALLOWED_URI = /^(steam|com\.epicgames\.launcher|battlenet|goggalaxy):\/\//i;

function spawnDetached(cmd, args = [], cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd: cwd || undefined, detached: true, stdio: 'ignore', windowsHide: false });
    child.once('error', reject);
    child.once('spawn', () => { child.unref(); resolve(); });
  });
}

/** Inicia um jogo pelo método da loja de origem. */
async function launchGame(game, shell) {
  const l = game && game.launch;
  if (!l || !l.target) throw new Error('Este jogo não tem um método de início conhecido. Abra-o pela loja de origem.');
  if (l.type === 'uri') {
    if (!ALLOWED_URI.test(l.target)) throw new Error('Endereço de início não permitido.');
    await shell.openExternal(l.target);
    return;
  }
  if (l.type === 'appx') {
    if (!/^[\w.-]+_[a-z0-9]{13}![\w.-]+$/i.test(l.target)) throw new Error('Identificador de app inválido.');
    await spawnDetached('explorer.exe', [`shell:AppsFolder\\${l.target}`]);
    return;
  }
  if (l.type === 'exe') {
    if (!fs.existsSync(l.target)) throw new Error('Executável não encontrado: ' + l.target);
    await spawnDetached(l.target, Array.isArray(l.args) ? l.args : [], l.cwd);
    return;
  }
  throw new Error('Tipo de início desconhecido.');
}

module.exports = { launchGame, ALLOWED_URI };
