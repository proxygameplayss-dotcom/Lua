'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { tmpdir, write } = require('./helpers');
const { LibraryStore, measuredBytes, splitArgs, dayKey, PLAY_STATUS, ART_KINDS } = require('../src/main/store');
const artwork = require('../src/main/artwork');
const { locateInstall, hasBuildInfo } = require('../src/main/scanners/battlenet');
const { dirSizeInfo } = require('../src/main/lib/fsutil');
const S = require('../src/main/settings');

const GB = 1024 ** 3;
const DAY = 86400e3;
const scanWith = (games) => ({ games, drives: [], stores: {}, warnings: [], scannedAt: Date.now(), durationMs: 1 });

test('configurações: 10 modos de biblioteca, fundo da página, céu e rolagem suave', () => {
  assert.equal(S.LIB_VIEWS.length, 10);
  for (const v of ['tiles', 'timeline', 'icons']) assert.ok(S.LIB_VIEWS.includes(v));
  const d = S.defaults();
  assert.equal(d.gameBg, 'auto');
  assert.equal(d.skyFx, 'ceu');
  assert.equal(d.smoothScroll, true);
  const c = S.merge(d, { gameBg: 'cinema', skyFx: 'aurora', smoothScroll: false, libView: 'timeline' });
  assert.equal(c.gameBg, 'auto', 'valor desconhecido volta ao padrão');
  assert.equal(c.skyFx, 'aurora');
  assert.equal(c.smoothScroll, false);
  assert.equal(c.libView, 'timeline');
  assert.deepEqual(S.GAME_BG, ['auto', 'art', 'color', 'video']);
  assert.deepEqual(S.SKY_FX, ['ceu', 'aurora', 'constelacoes', 'calmo']);
});

test('argumentos: respeita aspas e limita a quantidade', () => {
  assert.deepEqual(splitArgs('-windowed  -novid "+connect 1.2.3.4" x'), ['-windowed', '-novid', '+connect 1.2.3.4', 'x']);
  assert.deepEqual(splitArgs(''), []);
  assert.equal(splitArgs(Array.from({ length: 60 }, (_, i) => `a${i}`).join(' ')).length, 40);
});

test('jogo adicionado à mão: entra, sobrevive à varredura, edita e sai', () => {
  const dir = tmpdir();
  const exe = path.join(dir, 'Jogos', 'Hollow Knight', 'hollow_knight.exe');
  write(exe, 'MZ');
  const s = new LibraryStore(dir);
  assert.throws(() => s.addManualGame({ title: 'X', exe: path.join(dir, 'a.txt') }), /exe/i);
  assert.throws(() => s.addManualGame({ title: '  ', exe }), /nome/i);
  const g = s.addManualGame({ title: 'Hollow Knight', exe, args: '-novid "-x y"' });
  assert.match(g.id, /^manual:/);
  assert.equal(g.store, 'manual');
  assert.equal(g.available, true);
  assert.deepEqual(g.launch, { type: 'exe', target: exe, args: ['-novid', '-x y'], cwd: path.dirname(exe) });
  s.applyScan(scanWith([{ id: 'steam:1', store: 'steam', storeId: '1', title: 'Outro', installPath: dir, sizeBytes: 10 }]));
  assert.ok(s.data.games[g.id], 'a varredura não apaga jogos adicionados à mão');
  s.editManualGame(g.id, { title: 'Hollow Knight (Voidheart)', args: '' });
  assert.equal(s.data.games[g.id].title, 'Hollow Knight (Voidheart)');
  assert.deepEqual(s.data.games[g.id].launch.args, []);
  assert.throws(() => s.editManualGame('steam:1', { title: 'x' }));
  s.setCustomArt(g.id, 'poster', path.join(dir, 'p.jpg'));
  const files = s.removeManualGame(g.id);
  assert.deepEqual(files, [path.join(dir, 'p.jpg')]);
  assert.equal(s.data.games[g.id], undefined);
  const reload = new LibraryStore(dir);
  assert.equal(reload.data.games[g.id], undefined);
});

test('artes personalizadas: o pôster troca a capa e guarda a original', () => {
  const dir = tmpdir();
  const s = new LibraryStore(dir);
  s.applyScan(scanWith([{ id: 'epic:a', store: 'epic', storeId: 'a', title: 'A', installPath: dir, cover: 'https://x/c.jpg' }]));
  assert.equal(s.setCustomArt('epic:a', 'poster', path.join(dir, '1.jpg')), null);
  assert.equal(s.setCustomArt('epic:a', 'poster', path.join(dir, '2.jpg')), path.join(dir, '1.jpg'), 'devolve o arquivo antigo para apagar');
  s.setCustomArt('epic:a', 'background', path.join(dir, 'bg.jpg'));
  const g = s.snapshot().games.find((x) => x.id === 'epic:a');
  assert.equal(g.cover, path.join(dir, '2.jpg'));
  assert.equal(g.originalCover, 'https://x/c.jpg');
  assert.ok(g.coverFallbacks.includes('https://x/c.jpg'));
  assert.equal(g.background, path.join(dir, 'bg.jpg'));
  assert.equal(g.banner, undefined);
  assert.throws(() => s.setCustomArt('epic:a', 'logo', 'x'));
  assert.equal(s.removeCustomArt('epic:a', 'poster'), path.join(dir, '2.jpg'));
  assert.equal(s.snapshot().games[0].cover, 'https://x/c.jpg');
  assert.deepEqual(ART_KINDS, ['poster', 'banner', 'background']);
});

test('status do jogo e estatísticas: sessões, últimos 30 dias e sequências', () => {
  const dir = tmpdir();
  const s = new LibraryStore(dir);
  s.applyScan(scanWith([{ id: 'steam:9', store: 'steam', storeId: '9', title: 'Nove', installPath: dir }]));
  s.setUserFlag('steam:9', { status: 'finished' });
  assert.equal(s.snapshot().games[0].status, 'finished');
  s.setUserFlag('steam:9', { status: 'inventado' });
  assert.equal(s.snapshot().games[0].status, 'finished', 'status desconhecido é ignorado');
  assert.deepEqual(PLAY_STATUS, ['', 'playing', 'paused', 'finished', 'abandoned']);

  const now = new Date(2026, 11, 13, 20, 0).getTime();
  // joga hoje, ontem e anteontem; e 3 dias seguidos há 10 dias
  for (const d of [0, 1, 2, 10, 11, 12, 13]) s.addPlaytime('steam:9', 45 * 60, now - d * DAY);
  s.recordSession('steam:9', now - 2 * 3600e3, now - 3600e3);
  s.recordSession('steam:9', now - 3600e3, now - 3600e3); // vazia: ignorada
  const st = s.gameStats('steam:9', now);
  assert.equal(st.days.length, 30);
  assert.equal(st.days[29].day, dayKey(now));
  assert.equal(st.days[29].minutes, 45);
  assert.equal(st.streak, 3);
  assert.equal(st.bestStreak, 4);
  assert.equal(st.sessions.length, 1);
  assert.equal(st.sessions[0].end - st.sessions[0].start, 3600e3);
  // a sequência continua valendo se ainda não jogou hoje
  const tomorrow = s.gameStats('steam:9', now + DAY);
  assert.equal(tomorrow.streak, 3);
  assert.equal(s.gameStats('steam:9', now + 3 * DAY).streak, 0);
});

test('tamanhos: a medida da pasta vale mais que a loja, exceto leitura parcial menor', () => {
  assert.equal(measuredBytes({ bytes: 80 * GB, at: 1 }, 100 * GB), 80 * GB);
  assert.equal(measuredBytes({ bytes: 30 * GB, at: 1, partial: true }, 100 * GB), 100 * GB);
  assert.equal(measuredBytes({ bytes: 120 * GB, at: 1, partial: true }, 100 * GB), 120 * GB);
  assert.equal(measuredBytes(51 * 1024 ** 2, null), 51 * 1024 ** 2, 'formato antigo (número)');

  const dir = tmpdir();
  const s = new LibraryStore(dir);
  // GTA V (Epic) informa um tamanho; a Lua mede a pasta de qualquer jeito
  s.applyScan(scanWith([
    { id: 'epic:gta', store: 'epic', storeId: 'gta', title: 'GTA V', installPath: 'D:\\GTA', sizeBytes: 45 * GB },
    { id: 'battlenet:w3', store: 'battlenet', storeId: 'w3', title: 'Warcraft III', installPath: 'D:\\W3', sizeBytes: null },
  ]));
  const order = s.gamesToMeasure().map((g) => g.id);
  assert.deepEqual(order.sort(), ['battlenet:w3', 'epic:gta']);
  s.setSize('D:\\GTA', 98 * GB, { at: Date.now() });
  const gta = s.data.games['epic:gta'];
  assert.equal(gta.sizeBytes, 98 * GB);
  assert.equal(gta.storeSize, 45 * GB);
  assert.equal(gta.sizePartial, false);
  s.setSize('D:\\W3', 2 * GB, { partial: true });
  assert.equal(s.data.games['battlenet:w3'].sizePartial, true);
  assert.deepEqual(s.gamesToMeasure(), []);
  // depois de uma semana mede de novo
  assert.equal(s.gamesToMeasure(7 * DAY, Date.now() + 8 * DAY).length, 2);
  // a medida sobrevive a uma nova varredura
  s.applyScan(scanWith([{ id: 'epic:gta', store: 'epic', storeId: 'gta', title: 'GTA V', installPath: 'D:\\GTA', sizeBytes: 45 * GB }]));
  assert.equal(s.data.games['epic:gta'].sizeBytes, 98 * GB);
});

test('pasta escolhida pelo jogador substitui a registrada pela loja', () => {
  const dir = tmpdir();
  const real = path.join(dir, 'Games', 'Warcraft III');
  fs.mkdirSync(real, { recursive: true });
  const s = new LibraryStore(dir);
  s.applyScan(scanWith([{ id: 'battlenet:w3', store: 'battlenet', storeId: 'w3', title: 'Warcraft III', installPath: path.join(dir, 'BattleNet', 'Warcraft III') }]));
  s.setGamePath('battlenet:w3', real);
  assert.equal(s.data.games['battlenet:w3'].installPath, real);
  s.applyScan(scanWith([{ id: 'battlenet:w3', store: 'battlenet', storeId: 'w3', title: 'Warcraft III', installPath: path.join(dir, 'BattleNet', 'Warcraft III') }]));
  assert.equal(s.data.games['battlenet:w3'].installPath, real, 'continua valendo depois de procurar jogos de novo');
});

test('battle.net: encontra a pasta de verdade pelo .build.info', async () => {
  const root = tmpdir();
  const registered = path.join(root, 'BattleNet', 'Warcraft III');
  write(path.join(registered, 'Warcraft III Launcher.exe'), 'MZ');
  const real = path.join(root, 'Games', 'Warcraft III');
  write(path.join(real, '.build.info'), 'Branch!STRING:0|Product!STRING:0\nus|w3\n');
  assert.equal(await hasBuildInfo(real, ['w3']), true);
  assert.equal(await hasBuildInfo(real, ['pro']), false);
  const drives = [{ id: 'X:', root, category: 'ssd' }];
  const loc = await locateInstall(registered, ['w3'], drives);
  assert.deepEqual(loc, { path: real, verified: true, movedFrom: registered });
  const same = await locateInstall(real, ['w3'], drives);
  assert.deepEqual(same, { path: real, verified: true });
  const none = await locateInstall(path.join(root, 'BattleNet', 'Diablo IV'), ['fenris'], drives);
  assert.equal(none.verified, false);
});

test('medição de pasta: conta bytes e arquivos', async () => {
  const dir = tmpdir();
  write(path.join(dir, 'a.bin'), Buffer.alloc(1000));
  write(path.join(dir, 'sub', 'b.bin'), Buffer.alloc(2500));
  const r = await dirSizeInfo(dir);
  assert.equal(r.bytes, 3500);
  assert.equal(r.files, 2);
  assert.equal(r.denied, 0);
  assert.equal(await dirSizeInfo(path.join(dir, 'nao-existe')), null);
});

test('artes: variações do nome para a busca automática', () => {
  assert.equal(artwork.coreTitle('Minecraft Launcher'), 'Minecraft');
  assert.equal(artwork.coreTitle('Grand Theft Auto V Enhanced'), 'Grand Theft Auto V');
  assert.equal(artwork.coreTitle('Warcraft III'), 'Warcraft III');
  const v = artwork.queryVariants('Minecraft for Windows');
  assert.equal(v[0], 'Minecraft for Windows');
  assert.ok(v.includes('Minecraft'));
  assert.ok(v.includes('Minecraft game'), 'como pedir "minecraft game" numa busca');
  assert.ok(artwork.googleImagesUrl('Minecraft', 'poster').includes('Minecraft%20game%20cover%20art') || /Minecraft\+game\+cover\+art/.test(artwork.googleImagesUrl('Minecraft', 'poster')));
  assert.ok(artwork.steamUrls(730, 'background')[0].includes('library_hero'));
});

test('artes: formatos aceitos e imagens por data URL', async () => {
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
  assert.equal(artwork.sniffMime(png), 'image/png');
  assert.equal(artwork.sniffMime(Buffer.from('ffd8ffe000104a464946000101', 'hex')), 'image/jpeg');
  assert.equal(artwork.sniffMime(Buffer.from('<svg xmlns="x"></svg>')), null, 'SVG não entra (pode ter script)');
  const data = `data:image/png;base64,${png.toString('base64')}`;
  assert.equal(await artwork.fetchImage(data, async () => { throw new Error('não deveria baixar'); }), data);
  await assert.rejects(artwork.fetchImage('http://inseguro/x.png', async () => ({})));
  await assert.rejects(artwork.fetchImage('file:///C:/x.png', async () => ({})));
  const fetched = await artwork.fetchImage('https://img/x.png', async () => ({ ok: true, status: 200, headers: { get: () => String(png.length) }, arrayBuffer: async () => png }));
  assert.equal(fetched, data);
  await assert.rejects(artwork.fetchImage('https://img/x.html', async () => ({ ok: true, status: 200, headers: { get: () => '10' }, arrayBuffer: async () => Buffer.from('<html></html>') })));
});

test('artes: busca automática junta Steam, GOG e Wikipédia sem repetir', async () => {
  const calls = [];
  const fetchFn = async (url) => {
    calls.push(url);
    const ok = (b) => ({ ok: true, status: 200, json: async () => b, headers: { get: () => null } });
    if (url.includes('storesearch')) {
      if (/term=Minecraft(&|$)/.test(url) || /term=Minecraft%20game/.test(url)) return ok({ items: [{ id: 1672970, name: 'Minecraft Dungeons', type: 'app' }, { id: 99, name: 'Minecraft', type: 'app' }] });
      return ok({ items: [] });
    }
    if (url.includes('catalog.gog.com')) return ok({ products: [{ title: 'Minecraft', coverVertical: 'https://images.gog/v.jpg', coverHorizontal: 'https://images.gog/h.jpg' }, { title: 'Outra coisa', coverVertical: 'https://images.gog/x.jpg' }] });
    return { ok: false, status: 404, json: async () => ({}), headers: { get: () => null } };
  };
  const list = await artwork.artCandidates({ title: 'Minecraft Launcher', store: 'xbox' }, 'poster', fetchFn);
  const urls = list.map((x) => x.url);
  assert.ok(urls.some((u) => u.includes('/apps/99/library_600x900')), 'achou "Minecraft" na Steam pela variação sem "Launcher"');
  assert.ok(urls.includes('https://images.gog/v.jpg'));
  assert.ok(!urls.includes('https://images.gog/x.jpg'), 'nome diferente fica de fora');
  assert.equal(new Set(urls).size, urls.length);
  assert.ok(calls.some((u) => /term=Minecraft(&|$)/.test(u)));
  const wide = await artwork.artCandidates({ title: 'Minecraft Launcher', store: 'xbox' }, 'banner', fetchFn);
  assert.ok(wide.map((x) => x.url).includes('https://images.gog/h.jpg'));
  await assert.rejects(artwork.artCandidates({ title: 'x' }, 'logo', fetchFn));
});
