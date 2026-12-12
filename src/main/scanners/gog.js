'use strict';
const path = require('path');
const { exists } = require('../lib/fsutil');
const { normalize } = require('../lib/paths');
const { makeGame } = require('./game');

function sizeFromUninstall(uninstall, installPath) {
  const target = normalize(installPath);
  const hit = (uninstall || []).find((u) => u.InstallLocation && normalize(u.InstallLocation) === target);
  return hit && hit.EstimatedSize ? Number(hit.EstimatedSize) * 1024 : null;
}

function toGame(entry, { galaxyClient, uninstall }) {
  const id = entry.gameID || entry.productID || entry.__key;
  if (!id || !entry.path) return null;
  if (entry.dependsOn && String(entry.dependsOn).trim()) return null; // DLC
  const exe = entry.exe || (entry.exeFile ? path.join(entry.path, entry.exeFile) : null);
  let launch;
  if (galaxyClient) {
    launch = { type: 'exe', target: path.join(galaxyClient, 'GalaxyClient.exe'), args: ['/command=runGame', `/gameId=${id}`, `/path=${entry.path}`] };
  } else if (exe) {
    launch = { type: 'exe', target: exe, args: entry.launchParam ? String(entry.launchParam).split(' ').filter(Boolean) : [], cwd: entry.workingDir || entry.path };
  } else {
    launch = null;
  }
  return makeGame({
    store: 'gog',
    storeId: id,
    title: entry.gameName || path.basename(entry.path),
    installPath: entry.path,
    sizeBytes: sizeFromUninstall(uninstall, entry.path),
    executable: exe,
    launch,
    extra: { storeUrl: `https://www.gog.com/game/${id}`, coverLookup: `gog:${id}` },
  });
}

async function scan(ctx) {
  const reg = ctx.registry || {};
  const games = [];
  const galaxyClient = reg.galaxyClient && (await exists(path.join(reg.galaxyClient, 'GalaxyClient.exe'))) ? reg.galaxyClient : null;
  for (const entry of reg.gog || []) {
    const g = toGame(entry, { galaxyClient, uninstall: reg.uninstall });
    if (g) games.push(g);
  }
  return { games, meta: { sources: [
    { label: 'Registro GOG.com\\Games', path: 'HKLM\\SOFTWARE\\WOW6432Node\\GOG.com\\Games', found: (reg.gog || []).length > 0, count: games.length },
    { label: 'GOG Galaxy', path: galaxyClient || 'não instalado', found: Boolean(galaxyClient), count: 0 },
  ], client: { name: 'GOG Galaxy', path: galaxyClient, found: Boolean(galaxyClient) } } };
}

module.exports = { scan, toGame };
