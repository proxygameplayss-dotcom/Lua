'use strict';
const path = require('path');
const vdf = require('../lib/vdf');
const { exists, isDir, readText, listDir } = require('../lib/fsutil');
const { normalize } = require('../lib/paths');
const { makeGame } = require('./game');

// Ferramentas e componentes que a Steam instala mas que não são jogos.
const EXCLUDED_APPIDS = new Set([
  '228980', // Steamworks Common Redistributables
  '1070560', '1391110', '1628350', // Steam Linux Runtime
  '1493710', '1826330', '2180100', '2348590', '2805730', '3658110', // Proton
  '961940', '930400', '858280', '1054830', '1113280', '1245040', '1420170', '1580130', '1887720',
]);

function isTool(appid, name) {
  if (EXCLUDED_APPIDS.has(String(appid))) return true;
  return /^(Proton\b|Steam Linux Runtime|Steamworks Common Redistributables)/i.test(name || '');
}

/** Extrai os caminhos das bibliotecas (formato novo e antigo do libraryfolders.vdf). */
function parseLibraryFolders(text) {
  const root = vdf.parse(text);
  const lf = vdf.get(root, 'libraryfolders') || {};
  const out = [];
  for (const [k, v] of Object.entries(lf)) {
    if (!/^\d+$/.test(k)) continue;
    if (typeof v === 'string') out.push(v);
    else if (v && typeof v === 'object' && vdf.get(v, 'path')) out.push(vdf.get(v, 'path'));
  }
  return out.map((p) => p.replace(/\\\\/g, '\\'));
}

function parseAppManifest(text) {
  const root = vdf.parse(text);
  const st = vdf.get(root, 'AppState');
  if (!st) return null;
  return {
    appid: vdf.get(st, 'appid'),
    name: vdf.get(st, 'name'),
    installdir: vdf.get(st, 'installdir'),
    sizeOnDisk: Number(vdf.get(st, 'SizeOnDisk')) || null,
    stateFlags: Number(vdf.get(st, 'StateFlags')) || 0,
    lastPlayed: Number(vdf.get(st, 'LastPlayed')) || null,
    lastUpdated: Number(vdf.get(st, 'LastUpdated')) || null,
    buildId: vdf.get(st, 'buildid') || null,
  };
}

async function localCover(steamPath, appid) {
  if (!steamPath) return null;
  const candidates = [
    path.join(steamPath, 'appcache', 'librarycache', `${appid}_library_600x900.jpg`),
    path.join(steamPath, 'appcache', 'librarycache', String(appid), 'library_600x900.jpg'),
  ];
  for (const c of candidates) if (await exists(c)) return c;
  return null;
}

function steamCovers(appid) {
  return [
    `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appid}/library_600x900.jpg`,
    `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/library_600x900.jpg`,
    `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`,
  ];
}

/**
 * ctx.registry.steam: caminhos do registro
 * ctx.extraLibraries: bibliotecas encontradas varrendo as unidades
 */
async function scan(ctx) {
  const reg = (ctx.registry && ctx.registry.steam) || {};
  const steamCandidates = [reg.steamPath, reg.installPath, ...(ctx.steamPathHints || [])]
    .filter(Boolean)
    .map((p) => p.replace(/\//g, path.sep === '\\' ? '\\' : '/'));

  let steamPath = null;
  for (const c of steamCandidates) if (await isDir(path.join(c, 'steamapps'))) { steamPath = c; break; }

  const libraries = new Map();
  const addLib = (p) => { if (p) libraries.set(normalize(p), p); };
  if (steamPath) {
    addLib(steamPath);
    const text = await readText(path.join(steamPath, 'steamapps', 'libraryfolders.vdf'))
      || await readText(path.join(steamPath, 'config', 'libraryfolders.vdf'));
    if (text) parseLibraryFolders(text).forEach(addLib);
  }
  (ctx.extraLibraries || []).forEach(addLib);

  const games = new Map();
  const sources = [{ label: 'Cliente Steam', path: steamPath || steamCandidates.join(', ') || 'não encontrado no registro', found: Boolean(steamPath), count: libraries.size }];
  for (const lib of libraries.values()) {
    const before = games.size;
    const steamapps = path.join(lib, 'steamapps');
    for (const e of await listDir(steamapps)) {
      if (!e.isFile() || !/^appmanifest_\d+\.acf$/i.test(e.name)) continue;
      const text = await readText(path.join(steamapps, e.name));
      if (!text) continue;
      const m = parseAppManifest(text);
      if (!m || !m.appid || isTool(m.appid, m.name)) continue;
      // StateFlags 4 = totalmente instalado; outros bits indicam atualização em andamento
      const installed = (m.stateFlags & 4) === 4;
      const installPath = path.join(steamapps, 'common', m.installdir || '');
      const covers = steamCovers(m.appid);
      const local = await localCover(steamPath, m.appid);
      games.set(m.appid, makeGame({
        store: 'steam',
        storeId: m.appid,
        title: m.name,
        installPath,
        sizeBytes: m.sizeOnDisk,
        launch: { type: 'uri', target: `steam://rungameid/${m.appid}` },
        cover: local || covers[0],
        coverFallbacks: local ? covers : covers.slice(1),
        lastPlayed: m.lastPlayed ? m.lastPlayed * 1000 : null,
        extra: {
          library: lib,
          updating: !installed,
          storeUrl: `https://store.steampowered.com/app/${m.appid}`,
          lastUpdated: m.lastUpdated ? m.lastUpdated * 1000 : null,
        },
      }));
    }
    sources.push({ label: 'Biblioteca', path: lib, found: await isDir(steamapps), count: games.size - before });
  }
  return { games: [...games.values()], meta: { sources, client: { name: 'Steam', path: steamPath, found: Boolean(steamPath) } } };
}

module.exports = { scan, parseLibraryFolders, parseAppManifest };
