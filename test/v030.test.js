'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { tmpdir, write } = require('./helpers');
const rockstar = require('../src/main/scanners/rockstar');
const epic = require('../src/main/scanners/epic');
const { dedupeNested } = require('../src/main/scanners/battlenet');
const { scanAll } = require('../src/main/scanners');
const { findMainExe } = require('../src/main/lib/exe');
const { LibraryStore } = require('../src/main/store');

test('rockstar: GTA V pelo registro e pela desinstalação, prefere PlayGTAV.exe', async () => {
  const root = tmpdir();
  const gta = path.join(root, 'Rockstar Games', 'Grand Theft Auto V');
  write(path.join(gta, 'GTA5.exe'), 'x'.repeat(50));
  write(path.join(gta, 'PlayGTAV.exe'), 'x');
  write(path.join(gta, 'uninstall.exe'), 'x');
  const r = await rockstar.scan({ registry: {
    rockstar: [
      { __key: 'GTAV', InstallFolder: gta + '\\' },
      { __key: 'Launcher', InstallFolder: path.join(root, 'Launcher') },
      { __key: 'Red Dead Redemption 2', InstallFolderSteam: path.join(root, 'nao-existe') },
    ],
    uninstall: [
      { DisplayName: 'Grand Theft Auto V', Publisher: 'Rockstar Games', InstallLocation: gta },
      { DisplayName: 'Rockstar Games Launcher', Publisher: 'Rockstar Games', InstallLocation: path.join(root, 'Launcher') },
    ],
  } });
  assert.equal(r.games.length, 1);
  const g = r.games[0];
  assert.equal(g.title, 'Grand Theft Auto V');
  assert.equal(path.basename(g.launch.target), 'PlayGTAV.exe');
  assert.equal(g.launch.type, 'exe');
});

test('epic: acha GTA V numa pasta qualquer da unidade sem o launcher e abre pelo executável', async () => {
  const drive = tmpdir();
  const gta = path.join(drive, 'GTA V');
  write(path.join(gta, '.egstore', 'X.mancpn'), JSON.stringify({ AppName: '9d2d0eb64d5c44529cece33fe2a46482', CatalogNamespace: 'ns', CatalogItemId: 'it' }));
  write(path.join(gta, 'PlayGTAV.exe'), 'x');
  write(path.join(drive, 'Windows', 'X', '.egstore', 'Y.mancpn'), JSON.stringify({ AppName: 'NaoDeveLer' }));
  write(path.join(drive, 'Jogos', 'Fortnite', '.egstore', 'Z.mancpn'), JSON.stringify({ AppName: 'Fortnite' }));
  const r = await epic.scan({ env: { PROGRAMDATA: tmpdir() }, registry: {}, drives: [{ id: 'D:', root: drive, kind: 'fixed' }] });
  const byTitle = Object.fromEntries(r.games.map((g) => [g.title, g]));
  assert.deepEqual(Object.keys(byTitle).sort(), ['Fortnite', 'GTA V']);
  assert.equal(byTitle['GTA V'].launch.type, 'exe');
  assert.equal(path.basename(byTitle['GTA V'].launch.target), 'PlayGTAV.exe');
  assert.ok(r.meta.sources.some((s) => s.label === 'Epic Games Launcher' && !s.found));
});

test('battlenet: junta entradas da mesma instalação (pasta igual ou uma dentro da outra)', () => {
  const g = (title, p) => ({ title, installPath: p });
  const out = dedupeNested([g('Warcraft III: Reforged', 'D:\\Warcraft III'), g('Warcraft III Legacy', 'D:\\Warcraft III\\_retail_'), g('Outro', 'D:\\Warcraft III Mods'), g('Dup', 'd:/warcraft iii/')]);
  assert.deepEqual(out.map((x) => x.title), ['Warcraft III: Reforged', 'Outro']);
});

test('scanAll: o mesmo jogo em duas lojas aparece uma vez só', async () => {
  const pd = tmpdir();
  write(path.join(pd, 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests', 'a.item'), JSON.stringify({ AppName: 'GTA', DisplayName: 'Grand Theft Auto V', InstallLocation: 'E:\\GTA', AppCategories: ['games'] }));
  const r = await scanAll({ env: { PROGRAMDATA: pd }, deepDriveScan: false, deps: {
    listDrives: async () => [],
    readRegistry: async () => ({ uninstall: [{ DisplayName: 'Grand Theft Auto V', Publisher: 'Rockstar Games', InstallLocation: 'E:\\GTA' }] }),
    ctx: { useAppx: false },
  } });
  assert.deepEqual(r.games.map((g) => g.store), ['epic']);
});

test('exe: sem preferência, escolhe o maior executável que não é instalador', async () => {
  const d = tmpdir();
  write(path.join(d, 'small.exe'), 'x');
  write(path.join(d, 'Game.exe'), 'x'.repeat(100));
  write(path.join(d, 'unins000.exe'), 'x'.repeat(1000));
  assert.equal(path.basename(await findMainExe(d, { prefer: [] })), 'Game.exe');
});

test('tamanhos: medição antiga ou sem data é refeita', () => {
  const s = new LibraryStore(tmpdir());
  s.data.sizes = { 'D:\\W3': 51 * 1024 * 1024 }; // formato da 0.2.0
  s.applyScan({ games: [{ id: 'battlenet:w3', store: 'battlenet', title: 'W3', installPath: 'D:\\W3', sizeBytes: null }, { id: 'steam:1', store: 'steam', title: 'S', installPath: 'C:\\S', sizeBytes: 10 }], drives: [], stores: {}, warnings: [], scannedAt: 1 });
  // 0.8.0: a Lua mede também os jogos que a loja já informa (primeiro os nunca medidos)
  assert.deepEqual(s.gamesToMeasure().map((g) => g.id), ['steam:1', 'battlenet:w3']);
  s.setSize('D:\\W3', 30 * 1024 ** 3);
  assert.equal(s.data.games['battlenet:w3'].sizeBytes, 30 * 1024 ** 3);
  assert.deepEqual(s.gamesToMeasure().map((g) => g.id), ['steam:1'], 'medido agora: só mede de novo daqui a uma semana');
});
