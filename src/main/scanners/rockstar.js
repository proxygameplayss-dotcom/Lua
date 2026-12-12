'use strict';
const path = require('path');
const { isDir } = require('../lib/fsutil');
const { normalize } = require('../lib/paths');
const { findMainExe } = require('../lib/exe');
const { makeGame } = require('./game');

/**
 * Rockstar Games Launcher (GTA V, Red Dead Redemption 2, etc.).
 * Fontes: chaves HKLM\SOFTWARE\(WOW6432Node\)Rockstar Games\<jogo> (InstallFolder*)
 * e entradas de desinstalação com Publisher "Rockstar Games".
 * Jogos da Steam ou da Epic que também aparecem aqui são descartados na
 * junção final (mesma pasta), ficando com a loja de origem.
 */
const KEY_TITLES = {
  gtav: 'Grand Theft Auto V', 'gta v': 'Grand Theft Auto V', 'gta5': 'Grand Theft Auto V',
  'gtav enhanced': 'Grand Theft Auto V Enhanced', 'gta v enhanced': 'Grand Theft Auto V Enhanced',
  rdr2: 'Red Dead Redemption 2', 'red dead redemption 2': 'Red Dead Redemption 2',
  rdr: 'Red Dead Redemption', lanoire: 'L.A. Noire', 'l.a. noire': 'L.A. Noire',
  'max payne 3': 'Max Payne 3', gtaiv: 'Grand Theft Auto IV', 'gta iv': 'Grand Theft Auto IV',
  bully: 'Bully: Scholarship Edition',
};
const IGNORE = /(launcher|social club|socialclub|rockstar games services|rockstar service)/i;
const FOLDER_KEYS = ['InstallFolder', 'InstallFolderEpic', 'InstallFolderEgs', 'InstallFolderSteam', 'InstallLocation'];

/**
 * Loja onde o jogo foi comprado. Jogos da Rockstar comprados na Epic ou na
 * Steam ficam no registro da Rockstar com InstallFolderEpic/InstallFolderSteam;
 * sem essa pista, o nome da pasta (ex: D:\EpicGames\...) também indica.
 */
function originStore(c) {
  const vias = c.vias || new Set([c.via]);
  if (vias.has('InstallFolderEpic') || vias.has('InstallFolderEgs')) return 'epic';
  if (vias.has('InstallFolderSteam')) return 'steam';
  const p = String(c.path).toLowerCase();
  if (/[\\/]epic ?games[\\/]/.test(p + '\\') || /[\\/]\.egstore/.test(p)) return 'epic';
  if (/[\\/]steamapps[\\/]/.test(p)) return 'steam';
  return 'rockstar';
}

function titleFor(name) {
  const k = String(name || '').toLowerCase().trim();
  return KEY_TITLES[k] || name;
}

async function scan(ctx) {
  const reg = ctx.registry || {};
  const candidates = [];
  for (const k of reg.rockstar || []) {
    if (IGNORE.test(k.__key || '')) continue;
    for (const f of FOLDER_KEYS) {
      if (k[f]) candidates.push({ title: titleFor(k.__key), path: k[f], via: f });
    }
  }
  const uninstall = (reg.uninstall || []).filter((u) => /rockstar/i.test(u.Publisher || '') && u.InstallLocation && !IGNORE.test(u.DisplayName || ''));
  for (const u of uninstall) candidates.push({ title: u.DisplayName, path: u.InstallLocation, via: 'uninstall', fromUninstall: true });

  const byPath = new Map();
  const viaOf = (c) => new Set([c.via]);
  for (const c of candidates) {
    const p = String(c.path).replace(/["]/g, '').trim().replace(/[\\/]+$/, '');
    if (!p) continue;
    const key = normalize(p);
    const prev = byPath.get(key);
    // o nome da entrada de desinstalação é o mais fiel
    if (!prev) byPath.set(key, { ...c, path: p, vias: viaOf(c) });
    else {
      prev.vias.add(c.via);
      if (c.fromUninstall && !prev.fromUninstall) prev.title = c.title;
    }
  }

  const games = [];
  for (const c of byPath.values()) {
    if (!(await isDir(c.path))) continue;
    const exe = await findMainExe(c.path, { prefer: [/^play/i, /^gta5\.exe$/i, /^rdr2\.exe$/i, /launcher/i] });
    const store = originStore(c);
    games.push(makeGame({
      store,
      storeId: c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      title: c.title,
      installPath: c.path,
      executable: exe,
      launch: exe ? { type: 'exe', target: exe, cwd: c.path } : null,
      extra: { source: c.via, viaRockstar: true },
    }));
  }
  return {
    games,
    meta: { client: { name: 'Rockstar Games Launcher', path: reg.rockstarLauncher || null, found: Boolean(reg.rockstarLauncher) }, sources: [
      { label: 'Registro Rockstar Games', path: 'HKLM\\SOFTWARE\\WOW6432Node\\Rockstar Games', found: (reg.rockstar || []).length > 0, count: (reg.rockstar || []).length },
      { label: 'Registro (desinstalação)', path: 'Publisher = Rockstar Games', found: uninstall.length > 0, count: uninstall.length },
      { label: 'Rockstar Games Launcher', path: reg.rockstarLauncher || 'não encontrado', found: Boolean(reg.rockstarLauncher), count: 0 },
    ] },
  };
}

module.exports = { scan, titleFor, originStore };
