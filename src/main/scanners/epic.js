'use strict';
const fs = require('fs');
const path = require('path');
const { isDir, listDir, exists } = require('../lib/fsutil');
const { normalize } = require('../lib/paths');
const { makeGame } = require('./game');

/**
 * A Epic guarda os jogos instalados em três lugares diferentes. A Lua lê
 * todos e junta o resultado, para não depender de um só:
 *  1. Manifestos  %ProgramData%\Epic\EpicGamesLauncher\Data\Manifests\*.item
 *  2. Lista       %ProgramData%\Epic\UnrealEngineLauncher\LauncherInstalled.dat
 *  3. Pastas      <jogo>\.egstore\*.mancpn (em qualquer unidade)
 * Capas e nomes oficiais vêm do cache do launcher:
 *                 %LocalAppData%\EpicGamesLauncher\Saved\Data\Catalog\catcache.bin
 */

/** Lê JSON aceitando UTF-8 com ou sem BOM e UTF-16. */
function parseJsonBuffer(buf) {
  if (!buf || !buf.length) return null;
  let text;
  if (buf[0] === 0xff && buf[1] === 0xfe) text = buf.subarray(2).toString('utf16le');
  else if (buf[0] === 0xfe && buf[1] === 0xff) text = Buffer.from(buf.subarray(2)).swap16().toString('utf16le');
  else if (buf.length > 1 && buf[1] === 0x00 && buf[0] !== 0x00) text = buf.toString('utf16le');
  else text = buf.toString('utf8');
  text = text.replace(/^\uFEFF/, '').replace(/\0+$/, '').trim();
  try { return JSON.parse(text); } catch { return null; }
}

async function readJson(p) {
  try { return parseJsonBuffer(await fs.promises.readFile(p)); } catch { return null; }
}

function parseManifest(text) {
  const j = typeof text === 'string' ? parseJsonBuffer(Buffer.from(text, 'utf8')) : parseJsonBuffer(text);
  if (!j || !j.AppName) return null;
  return j;
}

const NON_GAME_CATEGORIES = new Set(['engines', 'plugins', 'digitalextras', 'assets']);

function isGame(m) {
  if (m.bIsIncompleteInstall === true) return false;
  if (m.MainGameAppName && m.MainGameAppName !== m.AppName) return false; // DLC
  if (/^UE_\d/i.test(m.AppName)) return false; // Unreal Engine
  const cats = Array.isArray(m.AppCategories) ? m.AppCategories.map((c) => String(c).toLowerCase()) : [];
  if (cats.some((c) => NON_GAME_CATEGORIES.has(c)) && !cats.includes('games')) return false;
  return Boolean(m.InstallLocation);
}

function launchUri({ AppName, CatalogNamespace, CatalogItemId }) {
  if (CatalogNamespace && CatalogItemId) {
    return `com.epicgames.launcher://apps/${encodeURIComponent(CatalogNamespace)}%3A${encodeURIComponent(CatalogItemId)}%3A${encodeURIComponent(AppName)}?action=launch&silent=true`;
  }
  return `com.epicgames.launcher://apps/${encodeURIComponent(AppName)}?action=launch&silent=true`;
}

const IMAGE_PRIORITY = ['DieselGameBoxTall', 'OfferImageTall', 'Thumbnail', 'DieselStoreFrontTall', 'CodeRedemption_340x440', 'DieselGameBox', 'OfferImageWide', 'DieselStoreFrontWide'];

/** Interpreta o catcache.bin (JSON em base64) e devolve id -> { title, cover }. */
function parseCatalogCache(buf) {
  const map = new Map();
  if (!buf || !buf.length) return map;
  let items;
  try { items = JSON.parse(Buffer.from(buf.toString('latin1').trim(), 'base64').toString('utf8').replace(/^\uFEFF/, '')); } catch { return map; }
  if (!Array.isArray(items)) return map;
  for (const it of items) {
    if (!it || !it.id) continue;
    const images = Array.isArray(it.keyImages) ? it.keyImages : [];
    let cover = null;
    for (const type of IMAGE_PRIORITY) {
      const img = images.find((k) => k && k.type === type && k.url);
      if (img) { cover = img.url; break; }
    }
    map.set(it.id, { title: it.title || null, cover, namespace: it.namespace || null });
  }
  return map;
}

// Pastas onde a Epic costuma instalar jogos, em qualquer unidade
const EPIC_FOLDERS = ['Program Files\\Epic Games', 'Program Files (x86)\\Epic Games', 'Epic Games', 'Games\\Epic Games', 'Jogos\\Epic Games', 'Games', 'Jogos'];

async function findEgstoreGames(drives) {
  const out = [];
  for (const d of drives || []) {
    if (d.kind === 'network' || d.kind === 'optical') continue;
    for (const rel of EPIC_FOLDERS) {
      const base = path.join(d.root, rel);
      if (!(await isDir(base))) continue;
      for (const e of await listDir(base)) {
        if (!e.isDirectory()) continue;
        const gameDir = path.join(base, e.name);
        const eg = path.join(gameDir, '.egstore');
        if (!(await isDir(eg))) continue;
        for (const f of await listDir(eg)) {
          if (!f.isFile() || !/\.mancpn$/i.test(f.name)) continue;
          const j = await readJson(path.join(eg, f.name));
          if (j && j.AppName) out.push({ ...j, InstallLocation: gameDir, folderName: e.name });
        }
      }
    }
  }
  return out;
}

async function scan(ctx) {
  const env = ctx.env || {};
  const programData = env.PROGRAMDATA || env.ProgramData || 'C:\\ProgramData';
  const localAppData = env.LOCALAPPDATA || env.LocalAppData || null;
  const sources = [];

  // 1. Manifestos
  const manifestDirs = [...new Set([
    ctx.registry && ctx.registry.epicLauncher ? path.join(ctx.registry.epicLauncher, 'Manifests') : null,
    path.join(programData, 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests'),
  ].filter(Boolean).map((p) => p))];
  const entries = new Map(); // AppName -> dados combinados
  const skipped = new Set();
  for (const dir of manifestDirs) {
    const found = await isDir(dir);
    let count = 0;
    let invalid = 0;
    if (found) {
      for (const e of await listDir(dir)) {
        if (!e.isFile() || !/\.item$/i.test(e.name)) continue;
        const m = await readJson(path.join(dir, e.name));
        if (!m || !m.AppName) { invalid++; continue; }
        if (!isGame(m)) { skipped.add(m.AppName); continue; }
        if (!entries.has(m.AppName)) { entries.set(m.AppName, { ...m, fromManifest: true }); count++; }
      }
    }
    sources.push({ label: 'Manifestos', path: dir, found, count });
    if (invalid && ctx.warn) ctx.warn('epic', `${invalid} manifesto(s) da Epic não puderam ser lidos em ${dir}.`);
  }

  // 2. LauncherInstalled.dat
  const datPath = path.join(programData, 'Epic', 'UnrealEngineLauncher', 'LauncherInstalled.dat');
  const dat = await readJson(datPath);
  let datCount = 0;
  for (const it of (dat && Array.isArray(dat.InstallationList) ? dat.InstallationList : [])) {
    const appName = it.AppName || it.ArtifactId;
    if (!appName || skipped.has(appName) || /^UE_\d/i.test(appName) || !it.InstallLocation) continue;
    const prev = entries.get(appName);
    if (prev) {
      prev.CatalogNamespace = prev.CatalogNamespace || it.NamespaceId;
      prev.CatalogItemId = prev.CatalogItemId || it.ItemId;
      continue;
    }
    if (!(await exists(it.InstallLocation))) continue;
    entries.set(appName, { AppName: appName, InstallLocation: it.InstallLocation, CatalogNamespace: it.NamespaceId, CatalogItemId: it.ItemId, AppVersionString: it.AppVersion });
    datCount++;
  }
  sources.push({ label: 'LauncherInstalled.dat', path: datPath, found: Boolean(dat), count: datCount });

  // 3. Pastas .egstore em todas as unidades
  let egCount = 0;
  for (const it of await findEgstoreGames(ctx.drives)) {
    if (skipped.has(it.AppName) || /^UE_\d/i.test(it.AppName)) continue;
    const prev = entries.get(it.AppName);
    if (prev) {
      prev.CatalogNamespace = prev.CatalogNamespace || it.CatalogNamespace;
      prev.CatalogItemId = prev.CatalogItemId || it.CatalogItemId;
      prev.folderName = prev.folderName || it.folderName;
      continue;
    }
    entries.set(it.AppName, it);
    egCount++;
  }
  sources.push({ label: 'Pastas .egstore nas unidades', path: EPIC_FOLDERS.join(', '), found: true, count: egCount });

  // Cache do catálogo: capas e nomes oficiais
  let catalog = new Map();
  if (localAppData) {
    const catPath = path.join(localAppData, 'EpicGamesLauncher', 'Saved', 'Data', 'Catalog', 'catcache.bin');
    try { catalog = parseCatalogCache(await fs.promises.readFile(catPath)); } catch { /* sem cache */ }
    sources.push({ label: 'Catálogo (capas)', path: catPath, found: catalog.size > 0, count: catalog.size });
  }

  // DLCs instalados na mesma pasta do jogo principal: fica só o principal
  const byLocation = new Map();
  for (const m of entries.values()) {
    const k = normalize(m.InstallLocation);
    const prev = byLocation.get(k);
    if (!prev || (m.fromManifest && !prev.fromManifest)) byLocation.set(k, m);
  }

  const games = [];
  for (const m of byLocation.values()) {
    const cat = m.CatalogItemId ? catalog.get(m.CatalogItemId) : null;
    const title = m.DisplayName || (cat && cat.title) || m.folderName || path.basename(m.InstallLocation) || m.AppName;
    games.push(makeGame({
      store: 'epic',
      storeId: m.AppName,
      title,
      installPath: m.InstallLocation,
      sizeBytes: m.InstallSize,
      executable: m.LaunchExecutable ? path.join(m.InstallLocation, m.LaunchExecutable) : null,
      launch: { type: 'uri', target: launchUri(m) },
      cover: cat && cat.cover ? cat.cover : null,
      extra: { version: m.AppVersionString || null, namespace: m.CatalogNamespace || null },
    }));
  }
  return { games, meta: { sources } };
}

module.exports = { scan, parseManifest, parseJsonBuffer, parseCatalogCache, isGame, launchUri, findEgstoreGames };
