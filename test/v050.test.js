'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { tmpdir, write } = require('./helpers');
const S = require('../src/main/settings');
const { LibraryStore } = require('../src/main/store');
const { readSteamStats, parseLocalConfig, parseLibraryCache } = require('../src/main/scanners/steamstats');
const { normalizeHardware } = require('../src/main/system');
const { matchRunning } = require('../src/main/playtracker');
const { fitBounds, pickDisplay } = require('../src/main/windowing');

test('configurações: valores inválidos são recusados e números ficam nos limites', () => {
  const s = S.merge(S.defaults(), { theme: 'tema-que-nao-existe', transparency: 250, blur: -5, font: 'fredoka', accentColor: '#FF00AA', bgColor: 'vermelho', windowMode: 'gigante', sounds: 'sim' });
  assert.equal(s.theme, 'crescente');
  assert.equal(s.transparency, 100);
  assert.equal(s.blur, 0);
  assert.equal(s.font, 'fredoka');
  assert.equal(s.accentColor, '#ff00aa');
  assert.equal(s.bgColor, '');
  assert.equal(s.windowMode, 'normal');
  assert.equal(s.sounds, true);
});

test('configurações: perfis de desempenho ligam os ajustes e um ajuste solto vira "Personalizado"', () => {
  let s = S.merge(S.defaults(), { perfPreset: 'leve' });
  assert.equal(s.fxBlur, false);
  assert.equal(s.fxAnim, false);
  assert.equal(s.uiFps, 30);
  s = S.merge(s, { fxAnim: true });
  assert.equal(s.perfPreset, 'custom');
  s = S.merge(s, { fxAnim: false });
  assert.equal(s.perfPreset, 'leve', 'voltou a bater com o perfil Leve');
  s = S.merge(s, { perfPreset: 'cinematico' });
  assert.equal(s.fxVideo, true);
  assert.equal(s.uiFps, 0);
});

test('configurações: mapa de sons aceita só eventos, pacotes e arquivos válidos', () => {
  const s = S.merge(S.defaults(), { sfxMap: { click: 'pack:arcade', hover: 'none', launch: 'file:meu_som-abc.mp3', error: 'file:../../segredo', inventado: 'pack:arcade', toast: 'pack:naoexiste' } });
  assert.deepEqual(s.sfxMap, { click: 'pack:arcade', hover: 'none', launch: 'file:meu_som-abc.mp3' });
});

test('configurações antigas (0.4.0) continuam valendo e ganham os novos padrões', () => {
  const s = S.load({ autoUpdate: false, scanOnStartup: true, deepDriveScan: false, watchDrives: true, startWithWindows: true });
  assert.equal(s.autoUpdate, false);
  assert.equal(s.deepDriveScan, false);
  assert.equal(s.startWithWindows, true);
  assert.equal(s.theme, 'crescente');
  assert.equal(s.perfPreset, 'equilibrado');
  assert.equal(s.musicTrack, 'luar');
});

test('Steam: horas jogadas do localconfig.vdf e conquistas do cache da biblioteca', async () => {
  const steam = tmpdir();
  const user = path.join(steam, 'userdata', '12345678', 'config');
  write(path.join(user, 'localconfig.vdf'), `"UserLocalConfigStore"
{
  "Software" { "Valve" { "Steam" { "apps" {
    "730" { "LastPlayed" "1765000000" "Playtime" "15400" "Playtime2wks" "300" }
    "1091500" { "Playtime" "7380" }
    "999" { "cloud" { "last_sync_state" "synchronized" } }
  } } } }
}`);
  write(path.join(user, 'librarycache', '1091500.json'), JSON.stringify([
    ['friends', { data: {} }],
    ['achievements', { version: 2, data: { vecHighlight: [], vecUnachieved: [], nAchieved: 31, nTotal: 57 } }],
  ]));
  write(path.join(user, 'librarycache', '4000.json'), 'não é json');
  const stats = await readSteamStats(steam);
  assert.equal(stats['730'].minutes, 15400);
  assert.equal(stats['730'].lastPlayed, 1765000000 * 1000);
  assert.equal(stats['1091500'].minutes, 7380);
  assert.deepEqual([stats['1091500'].achieved, stats['1091500'].total], [31, 57]);
  assert.equal(stats['999'], undefined);
  assert.equal(stats['4000'], undefined);
});

test('Steam: com várias contas, usa a que entrou por último', async () => {
  const steam = tmpdir();
  const a = path.join(steam, 'userdata', '111', 'config', 'localconfig.vdf');
  const b = path.join(steam, 'userdata', '222', 'config', 'localconfig.vdf');
  write(a, '"UserLocalConfigStore" { "Software" { "Valve" { "Steam" { "apps" { "10" { "Playtime" "5" } } } } } }');
  write(b, '"UserLocalConfigStore" { "Software" { "Valve" { "Steam" { "apps" { "20" { "Playtime" "9" } } } } } }');
  const fs = require('fs');
  const old = new Date(Date.now() - 86400e3);
  fs.utimesSync(a, old, old);
  const stats = await readSteamStats(steam);
  assert.deepEqual(Object.keys(stats), ['20']);
  assert.deepEqual(parseLocalConfig('lixo'), {});
  assert.equal(parseLibraryCache('[["achievements",{"data":{"nAchieved":0,"nTotal":0}}]]'), null);
});

test('perfil e tempo de jogo: soma Steam e Lua sem contar duas vezes', () => {
  const store = new LibraryStore(tmpdir());
  store.data.games = {
    'steam:730': { id: 'steam:730', store: 'steam', storeId: '730', title: 'CS2' },
    'epic:gta': { id: 'epic:gta', store: 'epic', storeId: 'gta', title: 'GTA V' },
    'xbox:mc': { id: 'xbox:mc', store: 'xbox', storeId: 'mc', title: 'Minecraft' },
  };
  store.setSteamStats({ 730: { minutes: 600, lastPlayed: 1000, achieved: 3, total: 10 } });
  store.addPlaytime('steam:730', 1200); // 20 min medidos pela Lua: a Steam já conta isso
  store.addPlaytime('epic:gta', 5400); // 90 min
  store.addPlaytime('fantasma', 999); // jogo que não existe: ignorado
  const snap = store.snapshot().games;
  assert.equal(snap.find((g) => g.id === 'steam:730').playMinutes, 600);
  assert.equal(snap.find((g) => g.id === 'epic:gta').playMinutes, 90);
  assert.deepEqual(snap.find((g) => g.id === 'steam:730').achievements, { achieved: 3, total: 10 });
  const st = store.profileStats();
  assert.equal(st.minutes, 690);
  assert.equal(st.played, 2);
  assert.equal(st.achieved, 3);
  assert.equal(st.achTotal, 10);
  const p = store.setProfile({ name: '  Misha  ', phrase: 'x'.repeat(500), favoriteGameId: 'epic:gta', avatar: 42 });
  assert.equal(p.name, 'Misha');
  assert.equal(p.phrase.length, 120);
  assert.equal(p.favoriteGameId, 'epic:gta');
  assert.equal(p.avatar, '');
});

test('computador: hardware do PowerShell vira dados limpos (Windows 11, placa de vídeo, RAM)', () => {
  const hw = normalizeHardware({
    os: { name: 'Microsoft Windows 11 Pro', version: '10.0.26200', build: '26200', ubr: '7462', display: '25H2', arch: '64 bits' },
    board: { maker: 'ASUSTeK COMPUTER INC.', model: 'TUF GAMING B550M-PLUS', bios: '3607' },
    cpu: { name: 'AMD Ryzen 7 5700X 8-Core Processor   ', cores: 8, threads: 16, mhz: 3400 },
    gpu: [{ name: 'NVIDIA GeForce RTX 4060', vram: 8589934592, driver: '32.0.15.6614' }, { name: 'Microsoft Basic Display Adapter', vram: 0 }, { name: 'NVIDIA GeForce RTX 4060', vram: 8589934592 }],
    ram: { total: 34359738368, sticks: 2, speed: 3200, maker: 'Kingston', type: 26 },
    disks: { name: 'Samsung SSD 980 PRO 1TB', media: 'SSD', bus: 'NVMe', size: 1e12, letters: 'C,D' },
  });
  assert.equal(hw.os.name, 'Windows 11 Pro');
  assert.equal(hw.os.version, '25H2');
  assert.equal(hw.os.build, '26200.7462');
  assert.equal(hw.cpu.name, 'AMD Ryzen 7 5700X 8-Core Processor');
  assert.deepEqual(hw.gpus.map((g) => g.name), ['NVIDIA GeForce RTX 4060']);
  assert.equal(hw.ram.type, 'DDR4');
  assert.equal(hw.disks.length, 1);
  assert.deepEqual(hw.disks[0].letters, ['C', 'D']);
});

test('tempo de jogo: reconhece o processo aberto dentro da pasta do jogo', () => {
  const games = [
    { id: 'epic:gta', installPath: 'D:\\EpicGames\\GTAVEnhanced' },
    { id: 'steam:1', installPath: 'D:\\SteamLibrary\\steamapps\\common\\Game' },
    { id: 'steam:2', installPath: 'D:\\SteamLibrary\\steamapps\\common\\Game\\Expansion' },
    { id: 'off', installPath: 'E:\\Jogo', available: false },
  ];
  const running = matchRunning([
    'D:\\EpicGames\\GTAVEnhanced\\GTA5_Enhanced.exe',
    'D:\\EpicGames\\GTAVEnhanced\\GTA5_Enhanced.exe',
    'd:/steamlibrary/steamapps/common/game/expansion/bin/x64/exp.exe',
    'D:\\SteamLibrary\\steamapps\\common\\Game\\EasyAntiCheat\\EasyAntiCheat.exe',
    'E:\\Jogo\\jogo.exe',
    'C:\\Windows\\explorer.exe',
  ], games);
  assert.deepEqual(running.sort(), ['epic:gta', 'steam:2']);
});

test('janela: encaixa na área útil do monitor e escolhe o monitor salvo', () => {
  const area = { x: 1920, y: 0, width: 1920, height: 1040 };
  assert.deepEqual(fitBounds({ x: 2000, y: 50, width: 1360, height: 860 }, area), { x: 2000, y: 50, width: 1360, height: 860 });
  const off = fitBounds({ x: -3000, y: 50, width: 1360, height: 860 }, area);
  assert.equal(off.x, 1920 + Math.round((1920 - 1360) / 2));
  const huge = fitBounds({ width: 5000, height: 3000 }, area, true);
  assert.deepEqual([huge.width, huge.height], [1920, 1040]);
  const screen = {
    getAllDisplays: () => [{ id: 1, bounds: {} }, { id: 2, bounds: {} }],
    getPrimaryDisplay: () => ({ id: 1 }),
    getDisplayMatching: () => ({ id: 1 }),
  };
  assert.equal(pickDisplay(screen, '2').id, 2);
  assert.equal(pickDisplay(screen, '99').id, 1, 'monitor desligado: volta para o principal');
});
