'use strict';

const path = require('path');
const { createHash } = require('crypto');
const { listDir } = require('../lib/fsutil');
const { normalize } = require('../lib/paths');
const { makeGame } = require('./game');

const ignored = /^(?:windows|system volume information|program files(?: \(x86\))?|programdata|users|appdata|\.git|\.venv|node_modules|__macosx|lib|renpy|steamapps|xboxgames|\$.*)$/i;

async function identify(dir, entries) {
  const folders = new Map(entries.filter((e) => e.isDirectory()).map((e) => [e.name.toLowerCase(), e.name]));
  if (!folders.has('game') || !folders.has('renpy') || !folders.has('lib')) return null;
  const launchers = entries.filter((e) => e.isFile() && /\.exe$/i.test(e.name) &&
    !/^(?:renpy|pythonw?|unins.*|setup|crashpad_handler|launcher)\.exe$/i.test(e.name));
  const preferred = launchers.filter((e) => !/-32\.exe$/i.test(e.name));
  const exes = preferred.length ? preferred : launchers;
  if (!exes.length) return null;
  const gameDir = path.join(dir, folders.get('game'));
  const scripts = await listDir(gameDir);
  const hasScript = (list) => list.some((e) => e.isFile() && /\.(rpa|rpyc?|rpymc?)$/i.test(e.name));
  if (!hasScript(scripts)) {
    const nested = scripts.filter((e) => e.isDirectory() && !e.isSymbolicLink()).slice(0, 32);
    let found = false;
    for (const e of nested) {
      if (hasScript(await listDir(path.join(gameDir, e.name)))) { found = true; break; }
    }
    if (!found) return null;
  }
  const name = exes.find((e) => entries.some((x) => x.name === e.name.slice(0, -4) + '.py'))?.name ||
    (exes.length === 1 ? exes[0].name : null);
  if (!name) return null;
  const exe = path.join(dir, name);
  const title = name.slice(0, -4).replace(/-32$/, '').replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').trim();
  return makeGame({
    store: 'renpy', storeId: createHash('sha256').update(normalize(dir)).digest('hex').slice(0, 20),
    title, installPath: dir, executable: exe, launch: { type: 'exe', target: exe, cwd: dir },
    extra: { engine: "Ren'Py" },
  });
}

// Procurar apenas em locais de jogos e de downloads. Nunca executar scripts
// para descobrir o nome, nem seguir atalhos, links ou junções.
async function scan({ env = {}, drives = [], deepDriveScan, renpyRoots, warn }) {
  const roots = new Map();
  const add = (p, depth) => { if (p) roots.set(normalize(p), { dir: p, depth }); };
  if (renpyRoots) {
    for (const p of renpyRoots) add(p, 4);
  } else {
    for (const home of [env.USERPROFILE, env.OneDrive].filter(Boolean)) {
      for (const folder of ['Downloads', 'Desktop', 'Documents', 'Games', 'Jogos', 'Visual Novels']) {
        add(path.join(home, folder), deepDriveScan ? 3 : 1);
      }
    }
    for (const d of drives) {
      if (!d.root || ['network', 'optical'].includes(d.kind) || ['network', 'optical'].includes(d.category)) continue;
      if (deepDriveScan && d.root !== '/') add(d.root, 1);
      for (const f of ['Games', 'Jogos', 'Visual Novels', 'VN', 'RenPy', 'Downloads', 'Itch']) add(path.join(d.root, f), deepDriveScan ? 4 : 1);
    }
  }
  const queue = [...roots.values()];
  const visited = new Set();
  const games = [];
  for (let i = 0; i < queue.length; i++) {
    if (visited.size >= 4500) { warn?.('renpy', 'Limite de pastas atingido. Use Adicionar jogo para pastas fora da busca.'); break; }
    const { dir, depth } = queue[i];
    const key = normalize(dir);
    if (visited.has(key)) continue;
    visited.add(key);
    const entries = await listDir(dir);
    const hit = await identify(dir, entries);
    if (hit) { games.push(hit); continue; }
    if (!depth) continue;
    for (const e of entries) {
      if (!e.isDirectory() || e.isSymbolicLink() || ignored.test(e.name)) continue;
      if (queue.length < 10000) queue.push({ dir: path.join(dir, e.name), depth: depth - 1 });
    }
  }
  return { games, meta: { sources: [{ label: 'Visual novels', path: 'Pastas locais com game, renpy e lib', found: games.length > 0, count: games.length }] } };
}

module.exports = { scan, identify };
