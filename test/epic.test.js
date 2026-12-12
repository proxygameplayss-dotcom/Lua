'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { tmpdir, write } = require('./helpers');
const epic = require('../src/main/scanners/epic');

const manifest = (o) => JSON.stringify({ FormatVersion: 0, bIsIncompleteInstall: false, AppCategories: ['public', 'games', 'applications'], ...o }, null, '\t');

test('epic: aceita manifestos com BOM, em UTF-16 e sem categoria "games"', async () => {
  const pd = tmpdir();
  const dir = path.join(pd, 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests');
  write(path.join(dir, 'gta.item'), Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(manifest({ AppName: '9d2d0eb64d5c44529cece33fe2a46482', MainGameAppName: '9d2d0eb64d5c44529cece33fe2a46482', DisplayName: 'Grand Theft Auto V', InstallLocation: 'D:\\Epic Games\\GTAV', CatalogNamespace: '0584d2013f0149a791e7b9bad0eec102', CatalogItemId: '6e563a2c0f5f46e3b4e88b5f4ed50cca' }))]));
  write(path.join(dir, 'u16.item'), Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(manifest({ AppName: 'Celeste', DisplayName: 'Celeste', InstallLocation: 'D:\\Epic Games\\Celeste' }), 'utf16le')]));
  write(path.join(dir, 'semcat.item'), manifest({ AppName: 'Hades', DisplayName: 'Hades', InstallLocation: 'D:\\Epic Games\\Hades', AppCategories: ['public', 'applications'] }));
  write(path.join(dir, 'ue.item'), manifest({ AppName: 'UE_5.4', DisplayName: 'Unreal Engine 5.4', InstallLocation: 'C:\\UE', AppCategories: ['engines'] }));
  const r = await epic.scan({ env: { PROGRAMDATA: pd }, registry: {}, drives: [] });
  assert.deepEqual(r.games.map((g) => g.title).sort(), ['Celeste', 'Grand Theft Auto V', 'Hades']);
  const src = r.meta.sources.find((s) => s.label === 'Manifestos');
  assert.equal(src.found, true);
  assert.equal(src.count, 3);
});

test('epic: usa LauncherInstalled.dat quando não há manifesto', async () => {
  const pd = tmpdir();
  const gameDir = path.join(pd, 'Jogos', 'RDR2');
  write(path.join(gameDir, 'RDR2.exe'), 'x');
  write(path.join(pd, 'Epic', 'UnrealEngineLauncher', 'LauncherInstalled.dat'), JSON.stringify({ InstallationList: [
    { InstallLocation: gameDir, NamespaceId: 'ns', ItemId: 'item', ArtifactId: 'Heather', AppVersion: '1.0', AppName: 'Heather' },
    { InstallLocation: path.join(pd, 'naoexiste'), NamespaceId: 'x', ItemId: 'y', AppName: 'Sumiu' },
    { InstallLocation: 'C:\\UE', AppName: 'UE_5.3' },
  ] }));
  const r = await epic.scan({ env: { PROGRAMDATA: pd }, registry: {}, drives: [] });
  assert.equal(r.games.length, 1);
  assert.equal(r.games[0].title, 'RDR2', 'sem nome no .dat, usa o nome da pasta');
  assert.equal(r.games[0].launch.target, 'com.epicgames.launcher://apps/ns%3Aitem%3AHeather?action=launch&silent=true');
});

test('epic: encontra jogos pela pasta .egstore em qualquer unidade e pega capa e nome do catálogo', async () => {
  const drive = tmpdir();
  const local = tmpdir();
  const gameDir = path.join(drive, 'Epic Games', 'AlanWake2');
  write(path.join(gameDir, '.egstore', 'ABC.mancpn'), JSON.stringify({ FormatVersion: 0, AppName: 'Pumpkin', CatalogNamespace: 'dc9d2e595d0e4650b35d659f90d41059', CatalogItemId: 'c4763f236d08423eb47b4c3008779c84' }));
  const catalog = [{ id: 'c4763f236d08423eb47b4c3008779c84', title: 'Alan Wake 2', namespace: 'dc9d', keyImages: [
    { type: 'DieselGameBox', url: 'https://cdn1.epicgames.com/wide.jpg' },
    { type: 'DieselGameBoxTall', url: 'https://cdn1.epicgames.com/tall.jpg' },
  ] }];
  write(path.join(local, 'EpicGamesLauncher', 'Saved', 'Data', 'Catalog', 'catcache.bin'), Buffer.from(JSON.stringify(catalog)).toString('base64'));
  const r = await epic.scan({ env: { PROGRAMDATA: tmpdir(), LOCALAPPDATA: local }, registry: {}, drives: [{ id: 'X:', root: drive, kind: 'fixed' }] });
  assert.equal(r.games.length, 1);
  assert.equal(r.games[0].title, 'Alan Wake 2');
  assert.equal(r.games[0].cover, 'https://cdn1.epicgames.com/tall.jpg', 'prefere a capa vertical');
  assert.equal(r.games[0].installPath, gameDir);
});

test('epic: DLC na mesma pasta do jogo não vira um jogo separado', async () => {
  const pd = tmpdir();
  const dir = path.join(pd, 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests');
  write(path.join(dir, 'a.item'), manifest({ AppName: 'Main', DisplayName: 'Jogo', InstallLocation: 'D:\\J' }));
  write(path.join(dir, 'b.item'), manifest({ AppName: 'Dlc', DisplayName: 'Jogo DLC', MainGameAppName: 'Main', InstallLocation: 'D:\\J' }));
  write(path.join(pd, 'Epic', 'UnrealEngineLauncher', 'LauncherInstalled.dat'), JSON.stringify({ InstallationList: [{ InstallLocation: 'D:\\J', AppName: 'Dlc' }] }));
  const r = await epic.scan({ env: { PROGRAMDATA: pd }, registry: {}, drives: [] });
  assert.deepEqual(r.games.map((g) => g.title), ['Jogo']);
});
