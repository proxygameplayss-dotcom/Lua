'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { tmpdir, write, pbStr, pbMsg, pbBool } = require('./helpers');
const { scanAll } = require('../src/main/scanners');
const battlenet = require('../src/main/scanners/battlenet');
const { findClient } = require('../src/main/lib/clients');

test('GTA V da Epic, sem o Epic Games Launcher, aparece na loja Epic (caso real do diagnóstico)', async () => {
  const d = tmpdir();
  const gta = path.join(d, 'EpicGames', 'GTAVEnhanced');
  write(path.join(gta, 'PlayGTAV.exe'), 'x');
  write(path.join(gta, 'GTA5_Enhanced.exe'), 'x'.repeat(20));
  const r = await scanAll({ env: { PROGRAMDATA: tmpdir() }, deepDriveScan: false, deps: {
    listDrives: async () => [{ id: 'D:', root: d, kind: 'fixed' }],
    readRegistry: async () => ({
      rockstar: [{ __key: 'GTAV Enhanced', InstallFolderEpic: gta }, { __key: 'Launcher', InstallFolder: 'C:\\Program Files\\Rockstar Games\\Launcher' }],
      uninstall: [{ DisplayName: 'Grand Theft Auto V Enhanced', Publisher: 'Rockstar Games', InstallLocation: gta }],
      rockstarLauncher: 'C:\\Program Files\\Rockstar Games\\Launcher',
    }),
    ctx: { useAppx: false },
  } });
  const gtaGame = r.games.find((g) => /Grand Theft Auto/.test(g.title));
  assert.ok(gtaGame, 'GTA encontrado');
  assert.equal(gtaGame.store, 'epic');
  assert.equal(gtaGame.title, 'Grand Theft Auto V Enhanced');
  assert.equal(path.basename(gtaGame.launch.target), 'PlayGTAV.exe');
  assert.equal(r.stores.epic.count, 1);
  assert.equal(r.stores.rockstar.count, 0);
  assert.equal(r.stores.rockstar.meta.client.path, 'C:\\Program Files\\Rockstar Games\\Launcher');
  assert.equal(r.stores.rockstar.meta.client.drive, 'C:', 'aplicativo no C:, jogo no D:');
});

test('aplicativo da loja: acha pelo registro ou pela pasta em qualquer disco', async () => {
  const d = tmpdir();
  write(path.join(d, 'Battle.net', 'Battle.net Launcher.exe'), 'x');
  const byReg = await findClient({ name: 'Battle.net', uninstall: [{ DisplayName: 'Battle.net', InstallLocation: 'D:\\Battle.net\\' }], displayName: /^Battle\.net$/i });
  assert.deepEqual(byReg, { name: 'Battle.net', path: 'D:\\Battle.net', found: true });
  const byDisk = await findClient({ name: 'Battle.net', displayName: /^Battle\.net$/i, drives: [{ root: d, kind: 'fixed' }], relPaths: ['Program Files (x86)\\Battle.net', 'Battle.net'], exe: 'Battle.net Launcher.exe' });
  assert.equal(byDisk.path, path.join(d, 'Battle.net'));
  const none = await findClient({ name: 'X', displayName: /^X$/, drives: [{ root: d, kind: 'fixed' }], relPaths: ['Y'], exe: 'y.exe' });
  assert.equal(none.found, false);
});

test('battlenet: download não terminado vira "instalação incompleta"', async () => {
  const pd = tmpdir();
  const inst = (uid, code, p, playable) => pbMsg(1, pbStr(1, uid), pbStr(2, code), pbMsg(3, pbStr(1, p)), pbMsg(4, pbMsg(1, pbBool(1, true), pbBool(2, playable))));
  write(path.join(pd, 'Battle.net', 'Agent', 'product.db'), Buffer.concat([inst('w3', 'W3', 'D:/BattleNet/Warcraft III', false), inst('prometheus', 'Pro', 'D:/BattleNet/Overwatch', true)]));
  const r = await battlenet.scan({ env: { PROGRAMDATA: pd }, registry: { uninstall: [] }, drives: [] });
  const by = Object.fromEntries(r.games.map((g) => [g.title, g]));
  assert.equal(by['Warcraft III: Reforged'].extra.incomplete, true);
  assert.equal(by['Overwatch 2'].extra.incomplete, false);
  assert.match(by['Warcraft III: Reforged'].extra.state, /playable=false/);
});
