'use strict';
/**
 * Horas jogadas e conquistas da Steam, lidas dos arquivos locais do cliente:
 *  - userdata/<conta>/config/localconfig.vdf: Playtime (minutos) e LastPlayed por jogo
 *  - userdata/<conta>/config/librarycache/<appid>.json: conquistas (nAchieved / nTotal)
 * Usa a conta que entrou por último no computador (arquivo modificado mais recentemente).
 */
const fs = require('fs');
const path = require('path');
const vdf = require('../lib/vdf');
const { readText, listDir } = require('../lib/fsutil');

function findKey(obj, key) {
  if (!obj || typeof obj !== 'object') return undefined;
  const k = Object.keys(obj).find((x) => x.toLowerCase() === key.toLowerCase());
  return k === undefined ? undefined : obj[k];
}

/** Extrai { appid: { minutes, lastPlayed } } do localconfig.vdf. */
function parseLocalConfig(text) {
  const root = vdf.parse(text);
  let node = findKey(root, 'UserLocalConfigStore');
  for (const k of ['Software', 'Valve', 'Steam']) node = findKey(node, k);
  const apps = findKey(node, 'apps') || {};
  const out = {};
  for (const [appid, v] of Object.entries(apps)) {
    if (!/^\d+$/.test(appid) || !v || typeof v !== 'object') continue;
    const minutes = Number(findKey(v, 'Playtime')) || 0;
    const last = Number(findKey(v, 'LastPlayed')) || 0;
    if (minutes || last) out[appid] = { minutes, lastPlayed: last ? last * 1000 : null };
  }
  return out;
}

/** Conquistas do cache da biblioteca da Steam (lista de pares [chave, { data }]). */
function parseLibraryCache(text) {
  let json;
  try { json = JSON.parse(text); } catch { return null; }
  const entries = Array.isArray(json) ? json : Object.entries(json || {});
  for (const e of entries) {
    if (!Array.isArray(e) || e[0] !== 'achievements') continue;
    const d = e[1] && (e[1].data || e[1]);
    const total = Number(d && d.nTotal) || 0;
    if (!total) return null;
    return { achieved: Math.min(total, Number(d.nAchieved) || 0), total };
  }
  return null;
}

async function newestUser(steamPath) {
  const base = path.join(steamPath, 'userdata');
  const users = (await listDir(base)).map((e) => e.name).filter((d) => /^\d+$/.test(d) && d !== '0');
  let best = null;
  for (const u of users) {
    const file = path.join(base, u, 'config', 'localconfig.vdf');
    try {
      const st = await fs.promises.stat(file);
      if (!best || st.mtimeMs > best.mtime) best = { dir: path.join(base, u), mtime: st.mtimeMs };
    } catch { /* conta sem configuração */ }
  }
  return best && best.dir;
}

async function readSteamStats(steamPath) {
  if (!steamPath) return {};
  const userDir = await newestUser(steamPath);
  if (!userDir) return {};
  const text = await readText(path.join(userDir, 'config', 'localconfig.vdf'));
  const out = text ? parseLocalConfig(text) : {};
  const cacheDir = path.join(userDir, 'config', 'librarycache');
  for (const f of (await listDir(cacheDir)).map((e) => e.name)) {
    const m = /^(\d+)\.json$/.exec(f);
    if (!m) continue;
    const ach = parseLibraryCache(await readText(path.join(cacheDir, f)) || '');
    if (ach) out[m[1]] = { minutes: 0, lastPlayed: null, ...out[m[1]], ...ach };
  }
  return out;
}

module.exports = { readSteamStats, parseLocalConfig, parseLibraryCache };
