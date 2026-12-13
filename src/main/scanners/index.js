'use strict';
const path = require('path');
const { isDir } = require('../lib/fsutil');
const { driveOf } = require('../lib/paths');
const drives = require('./drives');
const steam = require('./steam');
const epic = require('./epic');
const gog = require('./gog');
const battlenet = require('./battlenet');
const xbox = require('./xbox');
const renpy = require('./renpy');
const rockstar = require('./rockstar');
const { normalize } = require('../lib/paths');

const STORES = {
  steam: { name: 'Steam', scanner: steam },
  epic: { name: 'Epic Games', scanner: epic },
  gog: { name: 'GOG', scanner: gog },
  battlenet: { name: 'Battle.net', scanner: battlenet },
  xbox: { name: 'Xbox', scanner: xbox },
  rockstar: { name: 'Rockstar Games', scanner: rockstar },
  renpy: { name: "Ren'Py", scanner: renpy },
};

// Pastas comuns de bibliotecas Steam em outras unidades (inclusive HDs externos)
const STEAM_LIBRARY_GUESSES = [
  'SteamLibrary', 'Steam', 'Program Files (x86)\\Steam', 'Program Files\\Steam',
  'Games\\SteamLibrary', 'Games\\Steam', 'Jogos\\SteamLibrary', 'Jogos\\Steam',
];

async function findSteamLibrariesOnDrives(driveList) {
  const found = [];
  for (const d of driveList) {
    if (d.kind === 'network' || d.kind === 'optical') continue;
    for (const g of STEAM_LIBRARY_GUESSES) {
      const p = path.join(d.root, g);
      if (await isDir(path.join(p, 'steamapps'))) found.push(p);
    }
  }
  return found;
}

/**
 * Faz a varredura completa: unidades, registro e todas as lojas.
 * deps permite substituir partes nos testes.
 */
async function scanAll({ env = process.env, deepDriveScan = true, deps = {} } = {}) {
  const started = Date.now();
  const warnings = [];
  const warn = (store, message) => warnings.push({ store, message });

  const listDrives = deps.listDrives || drives.listDrives;
  const readRegistry = deps.readRegistry || (process.platform === 'win32' ? require('../platform/registry').readRegistrySnapshot : async () => ({}));

  let driveList = [];
  try { driveList = await listDrives(); } catch (e) { warn('drives', 'Falha ao listar unidades: ' + e.message); }

  let registry = {};
  try { registry = await readRegistry(); } catch (e) { warn('registry', 'Falha ao ler o registro: ' + e.message); }

  const extraLibraries = deepDriveScan ? await findSteamLibrariesOnDrives(driveList) : [];
  const ctx = { env, registry, deepDriveScan, drives: driveList, extraLibraries, warn, ...(deps.ctx || {}) };

  const storeIds = Object.keys(STORES);
  const results = await Promise.allSettled(storeIds.map((id) => STORES[id].scanner.scan(ctx)));
  const games = [];
  const stores = {};
  results.forEach((r, i) => {
    const id = storeIds[i];
    if (r.status === 'fulfilled') {
      games.push(...r.value.games);
      stores[id] = { name: STORES[id].name, count: r.value.games.length, meta: r.value.meta || {} };
    } else {
      warn(id, r.reason && r.reason.message ? r.reason.message : String(r.reason));
      stores[id] = { name: STORES[id].name, count: 0, error: true };
    }
  });

  // O mesmo jogo pode aparecer em duas lojas (ex: GTA V da Steam também fica
  // no registro da Rockstar). Fica a loja que vem primeiro na lista STORES.
  const unique = [];
  const seenPaths = new Set();
  for (const g of games) {
    const p = g.installPath ? normalize(g.installPath) : null;
    if (p && seenPaths.has(p)) continue;
    if (p && g.store === 'renpy' && [...seenPaths].some((dir) => p.startsWith(dir + '\\'))) continue;
    if (p) seenPaths.add(p);
    unique.push(g);
  }

  // contagem final por loja (um jogo da Epic pode vir do leitor da Rockstar)
  for (const id of Object.keys(stores)) stores[id].count = unique.filter((g) => g.store === id).length;

  const mounts = driveList.map((d) => d.root);
  for (const g of unique) g.drive = driveOf(g.installPath, mounts);
  for (const st of Object.values(stores)) {
    if (st.meta && st.meta.client && st.meta.client.path) st.meta.client.drive = driveOf(st.meta.client.path, mounts);
  }

  return { games: unique, drives: driveList, stores, warnings, scannedAt: Date.now(), durationMs: Date.now() - started };
}

module.exports = { scanAll, STORES, findSteamLibrariesOnDrives };
