'use strict';
const path = require('path');
const fs = require('fs');
const xml = require('../lib/xml');
const { parseGamingRoot } = require('../lib/gamingroot');
const { packageFamilyName } = require('../lib/publisher-id');
const { exists, isDir, readText, listDir } = require('../lib/fsutil');
const { runPowerShell } = require('../platform/powershell');
const { makeGame } = require('./game');

/** Interpreta o MicrosoftGame.config de um jogo do app Xbox / Game Pass. */
function parseGameConfig(text) {
  if (!text) return null;
  const identity = xml.tagAttributes(text, 'Identity');
  if (!identity || !identity.Name) return null;
  const visuals = xml.tagAttributes(text, 'ShellVisuals') || {};
  const executables = xml.allTagAttributes(text, 'Executable').filter((e) => e.Name);
  return {
    name: identity.Name,
    publisher: identity.Publisher || null,
    version: identity.Version || null,
    displayName: visuals.DefaultDisplayName || null,
    logo: visuals.Square480x480Logo || visuals.Square150x150Logo || visuals.StoreLogo || null,
    executables,
    storeId: xml.tagText(text, 'StoreId'),
    titleId: xml.tagText(text, 'TitleId'),
  };
}

function cleanName(s) {
  if (!s || /^ms-resource:/i.test(s)) return null;
  return s.trim();
}

async function readManifestDisplayName(contentDir) {
  const text = await readText(path.join(contentDir, 'appxmanifest.xml')) || await readText(path.join(contentDir, 'AppxManifest.xml'));
  if (!text) return null;
  return cleanName(xml.tagText(text, 'DisplayName'));
}

async function gameFromContentDir(contentDir, folderName, pfnHint) {
  const cfg = parseGameConfig(await readText(path.join(contentDir, 'MicrosoftGame.config')));
  if (!cfg) return null;
  const title = cleanName(cfg.displayName) || (await readManifestDisplayName(contentDir)) || folderName || cfg.name;
  const exe = cfg.executables[0];
  const appId = (exe && exe.Id) || 'Game';
  const pfn = pfnHint || (cfg.publisher ? packageFamilyName(cfg.name, cfg.publisher) : null);
  let cover = null;
  if (cfg.logo) {
    const p = path.join(contentDir, cfg.logo);
    if (await exists(p)) cover = p;
  }
  return makeGame({
    store: 'xbox',
    storeId: cfg.name,
    title,
    installPath: contentDir,
    executable: exe ? path.join(contentDir, exe.Name) : null,
    launch: pfn ? { type: 'appx', target: `${pfn}!${appId}` } : (exe ? { type: 'exe', target: path.join(contentDir, exe.Name) } : null),
    cover,
    extra: {
      packageFamilyName: pfn,
      storeUrl: cfg.storeId ? `https://www.microsoft.com/store/productId/${cfg.storeId}` : null,
      version: cfg.version,
    },
  });
}

async function gamingRootsForDrive(root) {
  const roots = new Set();
  try {
    const buf = await fs.promises.readFile(path.join(root, '.GamingRoot'));
    for (const rel of parseGamingRoot(buf)) roots.add(/^[a-zA-Z]:/.test(rel) ? rel : path.join(root, rel));
  } catch { /* sem .GamingRoot */ }
  const def = path.join(root, 'XboxGames');
  if (await isDir(def)) roots.add(def);
  return [...roots];
}

const APPX_SCRIPT = String.raw`
$out = @()
foreach ($p in @(Get-AppxPackage)) {
  if ($p.IsFramework -or $p.IsResourcePackage -or -not $p.InstallLocation) { continue }
  if (Test-Path (Join-Path $p.InstallLocation 'MicrosoftGame.config')) {
    $out += [ordered]@{ name = $p.Name; pfn = $p.PackageFamilyName; location = $p.InstallLocation }
  }
}
$app = Get-AppxPackage Microsoft.GamingApp | Select-Object -First 1
ConvertTo-Json -InputObject ([ordered]@{ games = @($out); app = $(if ($app) { [string]$app.InstallLocation } else { $null }) }) -Depth 4 -Compress
`;

async function scan(ctx) {
  const games = new Map();
  const roots = [];
  for (const d of ctx.drives || []) {
    if (d.kind === 'network' || d.kind === 'optical') continue;
    roots.push(...(await gamingRootsForDrive(d.root)));
  }
  for (const r of roots) {
    for (const e of await listDir(r)) {
      if (!e.isDirectory()) continue;
      const folder = path.join(r, e.name);
      const contentDir = (await exists(path.join(folder, 'Content', 'MicrosoftGame.config'))) ? path.join(folder, 'Content') : folder;
      const g = await gameFromContentDir(contentDir, e.name);
      if (g && !games.has(g.storeId)) games.set(g.storeId, g);
    }
  }

  let client = { name: 'App Xbox', path: null, found: false };
  const sources = roots.map((r) => ({ label: 'Pasta de jogos Xbox', path: r, found: true, count: [...games.values()].filter((g) => g.installPath.startsWith(r)).length }));
  if (!roots.length) sources.push({ label: 'Pasta de jogos Xbox', path: '.GamingRoot / XboxGames', found: false, count: 0 });
  // Pacotes instalados pela Microsoft Store fora das pastas XboxGames
  if (process.platform === 'win32' && ctx.useAppx !== false) {
    try {
      const res = await runPowerShell(APPX_SCRIPT, { timeoutMs: 45000 });
      const pkgs = res && !Array.isArray(res) && 'games' in res ? res.games : res;
      if (res && res.app) client = { name: 'App Xbox', path: res.app, found: true };
      sources.push({ label: 'Pacotes da Microsoft Store', path: 'Get-AppxPackage', found: true, count: Array.isArray(pkgs) ? pkgs.length : pkgs ? 1 : 0 });
      for (const p of Array.isArray(pkgs) ? pkgs : pkgs ? [pkgs] : []) {
        const existing = games.get(p.name);
        if (existing) {
          if (existing.launch && existing.launch.type === 'appx' && p.pfn) {
            existing.launch.target = `${p.pfn}!${existing.launch.target.split('!')[1]}`;
            existing.extra.packageFamilyName = p.pfn;
          }
          continue;
        }
        const g = await gameFromContentDir(p.location, null, p.pfn);
        if (g) games.set(g.storeId, g);
      }
    } catch (e) {
      ctx.warn && ctx.warn('xbox', 'Consulta de pacotes da Microsoft Store falhou: ' + e.message);
    }
  }
  return { games: [...games.values()], meta: { sources, client } };
}

module.exports = { scan, parseGameConfig, gamingRootsForDrive };
