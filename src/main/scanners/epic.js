'use strict';
const path = require('path');
const { readText, listDir, isDir } = require('../lib/fsutil');
const { makeGame } = require('./game');

function parseManifest(text) {
  let j;
  try { j = JSON.parse(text); } catch { return null; }
  if (!j || !j.AppName) return null;
  return j;
}

function isGame(m) {
  if (m.bIsIncompleteInstall) return false;
  if (m.MainGameAppName && m.MainGameAppName !== m.AppName) return false; // DLC
  const cats = Array.isArray(m.AppCategories) ? m.AppCategories.map(String) : [];
  if (cats.length && !cats.includes('games')) return false; // ex: Unreal Engine, plugins
  return Boolean(m.InstallLocation);
}

function launchUri(m) {
  if (m.CatalogNamespace && m.CatalogItemId) {
    return `com.epicgames.launcher://apps/${encodeURIComponent(m.CatalogNamespace)}%3A${encodeURIComponent(m.CatalogItemId)}%3A${encodeURIComponent(m.AppName)}?action=launch&silent=true`;
  }
  return `com.epicgames.launcher://apps/${encodeURIComponent(m.AppName)}?action=launch&silent=true`;
}

async function scan(ctx) {
  const programData = (ctx.env && (ctx.env.PROGRAMDATA || ctx.env.ProgramData)) || 'C:\\ProgramData';
  const dirs = [path.join(programData, 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests')];
  if (ctx.registry && ctx.registry.epicLauncher) dirs.unshift(path.join(ctx.registry.epicLauncher, 'Manifests'));

  const games = new Map();
  for (const dir of dirs) {
    if (!(await isDir(dir))) continue;
    for (const e of await listDir(dir)) {
      if (!e.isFile() || !/\.item$/i.test(e.name)) continue;
      const m = parseManifest(await readText(path.join(dir, e.name)));
      if (!m || !isGame(m) || games.has(m.AppName)) continue;
      games.set(m.AppName, makeGame({
        store: 'epic',
        storeId: m.AppName,
        title: m.DisplayName || m.AppName,
        installPath: m.InstallLocation,
        sizeBytes: m.InstallSize,
        executable: m.LaunchExecutable ? path.join(m.InstallLocation, m.LaunchExecutable) : null,
        launch: { type: 'uri', target: launchUri(m) },
        extra: { version: m.AppVersionString || null, namespace: m.CatalogNamespace || null },
      }));
    }
  }
  return { games: [...games.values()], meta: { manifests: dirs } };
}

module.exports = { scan, parseManifest, isGame, launchUri };
