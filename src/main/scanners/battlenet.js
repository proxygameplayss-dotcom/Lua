'use strict';
const path = require('path');
const fs = require('fs');
const pb = require('../lib/protobuf');
const { exists, readText } = require('../lib/fsutil');
const { normalize } = require('../lib/paths');
const { makeGame } = require('./game');
const { findMainExe: findExe } = require('../lib/exe');
const { findClient } = require('../lib/clients');

// Chave: uid ou código do produto (minúsculo). uri: código usado em battlenet://
const KNOWN = {
  prometheus: { name: 'Overwatch 2', uri: 'Pro' }, pro: { name: 'Overwatch 2', uri: 'Pro' },
  wow: { name: 'World of Warcraft', uri: 'WoW' },
  wow_classic: { name: 'World of Warcraft Classic', uri: 'WoWC' }, wowc: { name: 'World of Warcraft Classic', uri: 'WoWC' },
  diablo3: { name: 'Diablo III', uri: 'D3' }, d3: { name: 'Diablo III', uri: 'D3' },
  fenris: { name: 'Diablo IV', uri: 'Fen' }, fen: { name: 'Diablo IV', uri: 'Fen' },
  osi: { name: 'Diablo II: Resurrected', uri: 'OSI' },
  anbs: { name: 'Diablo Immortal', uri: 'ANBS' },
  hs_beta: { name: 'Hearthstone', uri: 'WTCG' }, wtcg: { name: 'Hearthstone', uri: 'WTCG' },
  heroes: { name: 'Heroes of the Storm', uri: 'Hero' }, hero: { name: 'Heroes of the Storm', uri: 'Hero' },
  s2: { name: 'StarCraft II', uri: 'S2' }, sc2: { name: 'StarCraft II', uri: 'S2' },
  s1: { name: 'StarCraft: Remastered', uri: 'S1' }, scr: { name: 'StarCraft: Remastered', uri: 'S1' },
  w3: { name: 'Warcraft III: Reforged', uri: 'W3' },
  gryphon: { name: 'Warcraft Rumble', uri: 'GRY' }, gry: { name: 'Warcraft Rumble', uri: 'GRY' },
  viper: { name: 'Call of Duty: Black Ops 4', uri: 'VIPR' }, vipr: { name: 'Call of Duty: Black Ops 4', uri: 'VIPR' },
  odin: { name: 'Call of Duty: Modern Warfare (2019)', uri: 'ODIN' },
  zeus: { name: 'Call of Duty: Black Ops Cold War', uri: 'ZEUS' },
  fore: { name: 'Call of Duty: Vanguard', uri: 'FORE' },
  lazarus: { name: 'Call of Duty', uri: 'LAZR' }, lazr: { name: 'Call of Duty', uri: 'LAZR' },
  auks: { name: 'Call of Duty', uri: 'AUKS' },
  wlby: { name: 'Crash Bandicoot 4: It\u2019s About Time', uri: 'WLBY' },
  rtro: { name: 'Blizzard Arcade Collection', uri: 'RTRO' },
};

// Título exato do artigo na Wikipédia em inglês, usado para buscar a capa
const WIKI = {
  'Overwatch 2': 'Overwatch 2', 'World of Warcraft': 'World of Warcraft', 'World of Warcraft Classic': 'World of Warcraft Classic',
  'Diablo III': 'Diablo III', 'Diablo IV': 'Diablo IV', 'Diablo II: Resurrected': 'Diablo II: Resurrected', 'Diablo Immortal': 'Diablo Immortal',
  'Hearthstone': 'Hearthstone', 'Heroes of the Storm': 'Heroes of the Storm', 'StarCraft II': 'StarCraft II: Wings of Liberty',
  'StarCraft: Remastered': 'StarCraft: Remastered', 'Warcraft III: Reforged': 'Warcraft III: Reforged', 'Warcraft Rumble': 'Warcraft Rumble',
  'Call of Duty: Black Ops 4': 'Call of Duty: Black Ops 4', 'Call of Duty: Modern Warfare (2019)': 'Call of Duty: Modern Warfare (2019 video game)',
  'Call of Duty: Black Ops Cold War': 'Call of Duty: Black Ops Cold War', 'Call of Duty: Vanguard': 'Call of Duty: Vanguard',
  'Crash Bandicoot 4: It\u2019s About Time': 'Crash Bandicoot 4: It\'s About Time', 'Blizzard Arcade Collection': 'Blizzard Arcade Collection',
};

const IGNORED = new Set(['agent', 'battle.net', 'bna', 'bts', 'catalogs']);

// Onde a Battle.net costuma instalar jogos, a partir da raiz de cada unidade
const ROOT_GUESSES = ['', 'Games', 'Jogos', 'Program Files (x86)', 'Program Files', 'Battle.net', 'BattleNet', 'Blizzard', 'Blizzard Games',
  'Games\\Battle.net', 'Games\\BattleNet', 'Games\\Blizzard', 'Jogos\\Battle.net', 'Jogos\\BattleNet', 'Program Files (x86)\\Battle.net',
  'Program Files (x86)\\Blizzard', 'Program Files\\Blizzard'];

const escRe = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A pasta tem o .build.info dos jogos da Blizzard (com o código do produto, quando dado)? */
async function hasBuildInfo(dir, codes = []) {
  const txt = await readText(path.join(dir, '.build.info'));
  if (txt == null) return false;
  const list = codes.filter(Boolean);
  if (!list.length) return true;
  return list.some((c) => new RegExp(`(^|\\|)${escRe(c)}(\\||\\s*$)`, 'im').test(txt));
}

/**
 * A pasta registrada pela Battle.net às vezes fica para trás (jogo movido de
 * pasta ou de disco) e guarda só alguns arquivos. Os jogos da Blizzard têm um
 * .build.info na raiz: sem ele, a Lua procura a pasta de verdade nas unidades.
 */
async function locateInstall(installPath, codes = [], drives = []) {
  if (await exists(path.join(installPath, '.build.info'))) return { path: installPath, verified: true };
  const name = String(installPath).replace(/[\\/]+$/, '').split(/[\\/]/).pop();
  if (!name) return { path: installPath, verified: false };
  const seen = new Set([normalize(installPath)]);
  for (const d of drives || []) {
    if (!d || !d.root || d.kind === 'network' || d.kind === 'optical' || d.category === 'network' || d.category === 'optical') continue;
    for (const g of ROOT_GUESSES) {
      const c = path.join(d.root, g, name);
      const k = normalize(c);
      if (seen.has(k)) continue;
      seen.add(k);
      if (await hasBuildInfo(c, codes)) return { path: c, verified: true, movedFrom: installPath };
    }
  }
  return { path: installPath, verified: false };
}

async function findMainExe(dir) {
  return findExe(dir, { prefer: [/launcher/i], subdirs: ['', '_retail_', 'x86_64', '_retail_\\x86_64'] });
}

/**
 * Junta entradas que apontam para a mesma instalação (mesma pasta ou uma
 * dentro da outra). Fica a primeira, que vem do product.db.
 */
function dedupeNested(list) {
  const kept = [];
  for (const g of list) {
    const p = normalize(g.installPath);
    const dup = kept.find((k) => {
      const q = normalize(k.installPath);
      return p === q || p.startsWith(q + '\\') || q.startsWith(p + '\\');
    });
    if (!dup) kept.push(g);
  }
  return kept;
}

/** Lê o product.db (protobuf) do agente da Battle.net. */
function parseProductDb(buf) {
  const root = pb.decode(buf);
  const out = [];
  for (const f of root) {
    if (f.field !== 1 || f.wire !== 2) continue;
    let pi;
    try { pi = pb.decode(f.value); } catch { continue; }
    const uid = pb.str(pi, 1);
    const productCode = pb.str(pi, 2);
    const settings = pb.msg(pi, 3) || [];
    const installPath = pb.str(settings, 1);
    const cached = pb.msg(pi, 4);
    const base = cached ? pb.msg(cached, 1) : null;
    const installed = base ? pb.bool(base, 1) : undefined;
    const playable = base ? pb.bool(base, 2) : undefined;
    out.push({ uid, productCode, installPath, installed, playable });
  }
  return out;
}

function lookup(uid, code) {
  return KNOWN[String(uid || '').toLowerCase()] || KNOWN[String(code || '').toLowerCase()] || null;
}

function isBlizzardEntry(u) {
  return /blizzard|activision/i.test(u.Publisher || '') || /Battle\.net/i.test(u.UninstallString || '');
}

async function scan(ctx) {
  const programData = (ctx.env && (ctx.env.PROGRAMDATA || ctx.env.ProgramData)) || 'C:\\ProgramData';
  const dbPath = path.join(programData, 'Battle.net', 'Agent', 'product.db');
  const uninstall = ((ctx.registry && ctx.registry.uninstall) || []).filter(isBlizzardEntry);
  const games = new Map();

  let products = [];
  if (await exists(dbPath)) {
    try { products = parseProductDb(await fs.promises.readFile(dbPath)); } catch (e) { ctx.warn && ctx.warn('battlenet', 'Não foi possível ler o product.db: ' + e.message); }
  }

  for (const p of products) {
    const key = String(p.uid || p.productCode || '').toLowerCase();
    if (!key || IGNORED.has(key) || IGNORED.has(String(p.productCode || '').toLowerCase())) continue;
    if (!p.installPath || p.installed === false) continue;
    const known = lookup(p.uid, p.productCode);
    const reg = uninstall.find((u) => u.InstallLocation && normalize(u.InstallLocation) === normalize(p.installPath));
    const title = known ? known.name : (reg && reg.DisplayName) || path.basename(p.installPath);
    const uriCode = known ? known.uri : p.productCode;
    // O tamanho do registro da Blizzard não é confiável: a Lua mede a pasta.
    const loc = await locateInstall(p.installPath, [p.uid, p.productCode], ctx.drives);
    games.set(normalize(p.installPath), makeGame({
      store: 'battlenet',
      storeId: p.uid || p.productCode,
      title,
      installPath: loc.path,
      executable: await findMainExe(loc.path),
      launch: uriCode ? { type: 'uri', target: `battlenet://${uriCode}` } : null,
      extra: {
        productCode: p.productCode || null,
        wikiTitle: WIKI[title] || null,
        // a Battle.net marca "playable" quando o download terminou
        incomplete: p.playable === false,
        registeredPath: loc.movedFrom || null,
        noGameFiles: !loc.verified,
        state: `installed=${p.installed === undefined ? '?' : p.installed} playable=${p.playable === undefined ? '?' : p.playable}`,
      },
    }));
  }

  // Complemento: entradas do registro (caso o product.db não esteja acessível)
  for (const u of uninstall) {
    if (!u.InstallLocation || /Battle\.net$/i.test(u.DisplayName || '')) continue;
    const k = normalize(u.InstallLocation);
    if (games.has(k)) continue;
    const m = /--uid=([\w.-]+)/i.exec(u.UninstallString || '');
    const uid = m ? m[1] : u.__key;
    if (IGNORED.has(String(uid).toLowerCase())) continue;
    const known = lookup(uid, null);
    games.set(k, makeGame({
      store: 'battlenet',
      storeId: uid,
      title: u.DisplayName || (known && known.name) || uid,
      installPath: u.InstallLocation,
      executable: await findMainExe(u.InstallLocation),
      launch: known ? { type: 'uri', target: `battlenet://${known.uri}` } : null,
      extra: { wikiTitle: (known && WIKI[known.name]) || null },
    }));
  }
  const client = await findClient({
    name: 'Battle.net', uninstall: (ctx.registry && ctx.registry.uninstall) || [], displayName: /^Battle\.net$/i, drives: ctx.drives,
    relPaths: ['Program Files (x86)\\Battle.net', 'Program Files\\Battle.net', 'Battle.net'], exe: 'Battle.net Launcher.exe',
  });
  return {
    games: dedupeNested([...games.values()]),
    meta: { client, sources: [
      { label: 'product.db', path: dbPath, found: products.length > 0, count: products.length },
      { label: 'Registro (desinstalação)', path: 'HKLM\\...\\Uninstall', found: uninstall.length > 0, count: uninstall.length },
    ] },
  };
}

module.exports = { scan, parseProductDb, findMainExe, dedupeNested, locateInstall, hasBuildInfo, KNOWN, WIKI };
