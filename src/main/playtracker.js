'use strict';
/**
 * Mede o tempo de jogo: a cada minuto olha os programas abertos e vê quais
 * estão rodando de dentro da pasta de um jogo da biblioteca. Funciona para
 * qualquer loja, mesmo quando o jogo é aberto fora da Lua.
 */
const { runPowerShell } = require('./platform/powershell');

const SCRIPT = `@(Get-Process | Where-Object { $_.Path } | ForEach-Object { $_.Path }) | Sort-Object -Unique | ConvertTo-Json -Compress`;

// Programas que moram na pasta do jogo mas não são o jogo (launchers, anti-cheat, relatórios de erro)
const IGNORE = /(crashreport|crashhandler|unitycrashhandler|easyanticheat|battleye|beservice|launcher|redist|vcredist|dxsetup|uninst|updater|helper)/i;

const norm = (p) => String(p || '').replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase();

/** Quais jogos têm processo aberto, dada a lista de caminhos dos programas. */
function matchRunning(paths, games) {
  const procs = paths.map(norm).filter((p) => p && !IGNORE.test(p.split('\\').pop()));
  const running = [];
  // pastas mais longas primeiro: um jogo dentro da pasta de outro fica com o mais específico
  const sorted = games.filter((g) => g.installPath && g.available !== false)
    .map((g) => ({ id: g.id, dir: norm(g.installPath) }))
    .filter((g) => g.dir.length > 3)
    .sort((a, b) => b.dir.length - a.dir.length);
  const taken = new Set();
  for (const p of procs) {
    const hit = sorted.find((g) => p.startsWith(g.dir + '\\'));
    if (hit && !taken.has(hit.id)) { taken.add(hit.id); running.push(hit.id); }
  }
  return running;
}

function createPlayTracker({ getGames, onTick, intervalMs = 60000 }) {
  let timer = null;
  let last = Date.now();
  let busy = false;
  let running = [];

  async function tick() {
    if (busy) return;
    busy = true;
    try {
      const now = Date.now();
      const elapsed = Math.min((now - last) / 1000, (intervalMs / 1000) * 2);
      last = now;
      const out = await runPowerShell(SCRIPT, { timeoutMs: 20000 }).catch(() => null);
      const paths = Array.isArray(out) ? out : out ? [out] : [];
      const ids = matchRunning(paths, getGames());
      // quem já estava aberto ganha o intervalo inteiro; quem acabou de abrir, metade (estimativa)
      const credit = ids.map((id) => [id, running.includes(id) ? elapsed : elapsed / 2]);
      running = ids;
      onTick({ running: ids, credit });
    } finally {
      busy = false;
    }
  }

  return {
    start() {
      if (process.platform !== 'win32' || timer) return;
      last = Date.now();
      timer = setInterval(tick, intervalMs);
      setTimeout(tick, 15000);
    },
    stop() { clearInterval(timer); timer = null; },
    running: () => running,
    tick,
  };
}

module.exports = { createPlayTracker, matchRunning };
