'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { tmpdir, write } = require('./helpers');
const { LibraryStore } = require('../src/main/store');
const { computeFrames } = require('../src/main/frames');
const { createDiscover } = require('../src/main/discover');
const { scanAll } = require('../src/main/scanners');
const { dirSizeInfo } = require('../src/main/lib/fsutil');
const { usageSampler, summarize } = require('../src/main/usage');
const { artCandidates } = require('../src/main/artwork');

test('molduras preservam as anteriores e usam metas por raridade', () => {
  const all = computeFrames({ minutes: 1500 });
  for (const tier of ['comum', 'rara', 'unica', 'epica', 'lendaria']) {
    assert.equal(all.filter((f) => f.rarity === tier).length, 4);
  }
  for (const id of ['none', 'ring', 'moon', 'glow', 'rainbow']) assert.ok(all.find((f) => f.id === id).unlocked);
  assert.equal(all.find((f) => f.id === 'frost').progress, 50);
  assert.ok(!all.find((f) => f.id === 'crown').unlocked);
});

test('o perfil só equipa molduras liberadas e conserva a conquista ao reiniciar', () => {
  const root = tmpdir();
  const store = new LibraryStore(root);
  assert.throws(() => store.setProfile({ frame: 'laurel' }), /bloqueada/);
  for (let i = 0; i < 5; i++) store.data.games[i] = { id: String(i), store: 'manual' };
  store.setProfile({ frame: 'laurel' });
  store.data.games = {};
  store.flush();
  const restored = new LibraryStore(root);
  assert.equal(restored.profile().frame, 'laurel');
  assert.ok(restored.frames().find((f) => f.id === 'laurel').unlocked);
});

test('editor conserva atributos ao trocar um detalhe e limita valores de fora da interface', () => {
  const store = new LibraryStore(tmpdir());
  store.setProfile({ unique: { texture: 'dots', trim: 'wings', shape: 'heart', second: '#FECAAD', icon: 'compass' } });
  store.setProfile({ unique: { scale: 900, second: 'url(invalid)', trim: 'OTHER' } });
  const u = store.profile().unique;
  assert.deepEqual([u.texture, u.trim, u.shape, u.second, u.icon, u.scale], ['dots', 'wings', 'heart', '#fecaad', 'compass', 125]);
});

test('Ren’Py detecta distribuições locais, ignora o SDK e evita duplicar jogos manuais', async () => {
  const root = tmpdir();
  function create(dir, exe, script) {
    write(path.join(root, dir, exe), 'fixture');
    for (const f of ['lib', 'renpy']) write(path.join(root, dir, f, 'marker'), '');
    write(path.join(root, dir, 'game', script), '');
  }
  create('VN/MyNovel', 'MyNovel.exe', 'archive.rpa');
  write(path.join(root, 'VN/MyNovel/MyNovel-32.exe'), '');
  create('Older', 'Older-32.exe', 'scripts/route.rpyc');
  create('SDK', 'renpy.exe', 'script.rpy');
  create('Other', 'Other.exe', 'image.png');
  const result = await scanAll({ env: {}, deps: {
    listDrives: async () => [], readRegistry: async () => ({}), ctx: { renpyRoots: [root] },
  } });
  assert.equal(result.stores.renpy.count, 2);
  const g = result.games.find((item) => item.title === 'My Novel');
  assert.equal(g.launch.type, 'exe');
  assert.equal(g.launch.target, path.join(root, 'VN/MyNovel/MyNovel.exe'));
  const store = new LibraryStore(tmpdir());
  store.addManualGame({ title: 'Minha VN', exe: g.executable });
  store.applyScan(result);
  assert.equal(store.data.stores.renpy.count, 1);
  assert.equal(store.data.games[g.id], undefined);
});

test('medição soma subpastas sem duplicar hard links', async (t) => {
  const dir = tmpdir();
  write(path.join(dir, 'a'), '12345');
  write(path.join(dir, 'data/b'), 'abc');
  const original = path.join(dir, 'a');
  const alias = path.join(dir, 'data/c');
  try {
    fs.linkSync(original, alias);
  } catch (error) {
    if (error.code !== 'EPERM') throw error;
    // Em sandboxes sem permissão para criar hard links, simule só o metadado.
    write(alias, '12345');
    const stat = fs.promises.lstat;
    t.mock.method(fs.promises, 'lstat', async (file, opts) => {
      if (file !== original && file !== alias) return stat(file, opts);
      return { isFile: () => true, nlink: 2n, ino: 1n, dev: 1n, size: 5n };
    });
  }
  assert.deepEqual(await dirSizeInfo(dir), { bytes: 8, files: 2, denied: 0 });
});

test('desconsidera cache antigo, conserva a última leitura completa e zera ao trocar de pasta', () => {
  const dir = tmpdir();
  write(path.join(dir, 'library.json'), JSON.stringify({ sizes: { [dir]: { bytes: 7 } } }));
  const store = new LibraryStore(dir);
  const g = store.addManualGame({ title: 'Lua', exe: path.join(dir, 'game.exe') });
  assert.equal(g.sizeBytes, null);
  store.setSize(dir, 100);
  store.setSize(dir, 10, { partial: true });
  store.setSize(dir, 5, { partial: true });
  assert.equal(g.sizeBytes, 100);
  store.setSize(dir, 80);
  assert.equal(g.sizeBytes, 80);
  assert.equal(store.setGamePath(g.id, path.join(dir, 'other')).sizeBytes, null);
  assert.equal(store.setGamePath(g.id, '').sizeBytes, 80);
});

test('uso real mede por intervalo e agrupa processos sem duplicar medições simultâneas', async () => {
  let reads = 0;
  const sample = usageSampler(() => ++reads === 1 ? [] : [
    { type: 'Browser', cpu: { percentCPUUsage: 2 }, memory: { workingSetSize: 12 } },
    { type: 'Tab', cpu: { percentCPUUsage: 1.5 }, memory: { workingSetSize: 10 } },
    { type: 'Tab', cpu: { percentCPUUsage: 0.5 }, memory: { workingSetSize: 8 } },
  ], 1);
  const [a, b] = await Promise.all([sample(), sample()]);
  assert.equal(reads, 2);
  assert.equal(a, b);
  assert.deepEqual([a.memory, a.cpu, a.groups.length, a.groups[1].count], [30 * 1024, 4, 2, 2]);
  assert.throws(() => summarize([]), /memória/);
});

test('Selene conversa e consulta só jogos visíveis e disponíveis sem acessar a rede', async () => {
  const store = new LibraryStore(tmpdir());
  const list = ['Orion', 'Nova', 'Hidden', 'Offline'];
  for (const title of list) store.data.games[title] = { id: title, title, available: title !== 'Offline' };
  store.data.user.Hidden = { hidden: true };
  store.data.playtime.Nova = { seconds: 3600 };
  store.data.playtime.Hidden = { seconds: 36000 };
  let requests = 0;
  const { chat } = createDiscover({ store, fetchFn: async () => { requests++; throw Error('offline'); } });
  assert.match((await chat('Olá, Selene')).text, /mortal/);
  assert.match((await chat('Quem é você?')).text, /deusa da Lua/);
  assert.equal((await chat('Meu mais jogado')).gameId, 'Nova');
  const first = await chat('Escolha da minha biblioteca');
  const other = await chat('outra');
  assert.deepEqual([first.gameId, other.gameId].sort(), ['Nova', 'Orion']);
  assert.notEqual((await chat('conte uma piada')).text, (await chat('outra')).text);
  assert.equal(requests, 0);
});

test('Minecraft for Windows encontra pôster e fundo mesmo se as demais fontes falharem', async () => {
  const mock = async (url) => {
    if (!url.includes('bigIds=9NBLGGH2JHXJ')) throw Error('offline');
    return { ok: true, json: async () => ({ Products: [{ LocalizedProperties: [{ ProductTitle: 'Minecraft',
      Images: [{ ImagePurpose: 'Poster', Uri: '//example.org/poster' }, { ImagePurpose: 'Hero', Uri: '//example.org/hero' }] }] }] }) };
  };
  const game = { title: 'Minecraft for Windows' };
  assert.equal((await artCandidates(game, 'poster', mock))[0].url, 'https://example.org/poster');
  assert.equal((await artCandidates(game, 'background', mock))[0].url, 'https://example.org/hero');
  await assert.rejects(artCandidates(game, 'poster', async () => { throw Error('offline'); }), /conexão/);
});

test('busca reconhece abreviações, inclui alternativas e conserva a capa da biblioteca', async () => {
  const mock = async (url) => {
    const term = new URL(url).searchParams.get('term');
    return { ok: true, json: async () => ({ items: term === 'Grand Theft Auto V' ? [{ id: 123, name: term }] : [] }) };
  };
  const result = await artCandidates({ title: 'GTA V Enhanced', cover: 'https://example.org/image' }, 'banner', mock);
  assert.equal(result[0].source, 'Steam');
  assert.ok(result[0].fallbacks.length > 0);
  assert.equal(result.at(-1).source, 'Biblioteca');
});
