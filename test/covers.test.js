'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { titleScore, resolveArtwork, findMissingCovers, needsArtwork } = require('../src/main/covers');
const { applyArt, reconcile } = require('../src/main/store');

function fakeFetch(routes) {
  const calls = [];
  const fn = async (url) => {
    calls.push(url);
    for (const [pattern, body] of routes) {
      if (url.includes(pattern)) return { ok: true, status: 200, json: async () => body };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };
  fn.calls = calls;
  return fn;
}

test('titleScore: casa variações e rejeita sequências', () => {
  assert.equal(titleScore('Grand Theft Auto V', 'Grand Theft Auto 5'), 1);
  assert.equal(titleScore('DIABLO® IV', 'Diablo IV'), 1);
  assert.ok(titleScore('Grand Theft Auto V', 'Grand Theft Auto V Legacy') > 0.6);
  assert.equal(titleScore('Hades', 'Hades II'), 0);
  assert.equal(titleScore('Warcraft III: Reforged', 'Warcraft III Legacy'), 0);
  assert.equal(titleScore("Crash Bandicoot 4: It's About Time", 'Crash Bandicoot™ 4: It’s About Time'), 1);
});

test('capas: Battle.net usa a Steam quando o jogo existe lá', async () => {
  const f = fakeFetch([['storesearch', { items: [{ type: 'app', name: 'Diablo® IV', id: 2344520 }, { type: 'app', name: 'Diablo IV: Vessel of Hatred', id: 1 }] }]]);
  const art = await resolveArtwork({ id: 'battlenet:fenris', store: 'battlenet', storeId: 'fenris', title: 'Diablo IV', extra: {} }, f);
  assert.equal(art.source, 'steam');
  assert.match(art.cover, /\/2344520\/library_600x900\.jpg$/);
});

test('capas: sem Steam, usa a Wikipédia pelo título conhecido', async () => {
  const f = fakeFetch([
    ['storesearch', { items: [{ type: 'app', name: 'Warcraft Rumble Soundtrack', id: 9 }] }],
    ['titles=Warcraft%20III%3A%20Reforged', { query: { pages: { 1: { title: 'Warcraft III: Reforged', thumbnail: { source: 'https://upload.wikimedia.org/w3.jpg' } } } } }],
  ]);
  const art = await resolveArtwork({ id: 'battlenet:w3', store: 'battlenet', storeId: 'w3', title: 'Warcraft III: Reforged', extra: { wikiTitle: 'Warcraft III: Reforged' } }, f);
  assert.deepEqual(art, { cover: 'https://upload.wikimedia.org/w3.jpg', fallbacks: [], source: 'wikipedia' });
});

test('capas: busca na Wikipédia só aceita artigo com o mesmo nome', async () => {
  const f = fakeFetch([['generator=search', { query: { pages: {
    1: { title: 'Warcraft III: The Frozen Throne', thumbnail: { source: 'https://x/ft.jpg' } },
    2: { title: 'Warcraft III Legacy (video game)', thumbnail: { source: 'https://x/legacy.jpg' } },
  } } }]]);
  const art = await resolveArtwork({ id: 'b:x', store: 'battlenet', title: 'Warcraft III Legacy', extra: {} }, f);
  assert.equal(art.cover, 'https://x/legacy.jpg');
  const none = await resolveArtwork({ id: 'b:y', store: 'battlenet', title: 'Jogo Inexistente', extra: {} }, f);
  assert.equal(none, null);
});

test('capas: só busca para quem precisa e lembra das tentativas sem sucesso', async () => {
  assert.equal(needsArtwork({ store: 'steam' }), false);
  assert.equal(needsArtwork({ store: 'epic', cover: 'https://cdn1.epicgames.com/a.jpg' }), false);
  assert.equal(needsArtwork({ store: 'xbox', cover: 'D:\\XboxGames\\X\\Content\\logo.png' }), true, 'logo quadrado do Xbox: procura capa vertical');
  const f = fakeFetch([]);
  const misses = { 'xbox:recente': Date.now() };
  const missed = [];
  await findMissingCovers([
    { id: 'steam:1', store: 'steam', title: 'A' },
    { id: 'xbox:recente', store: 'xbox', title: 'B' },
    { id: 'epic:c', store: 'epic', title: 'C', extra: {} },
  ], f, { misses, onMiss: (id) => missed.push(id) });
  assert.deepEqual(missed, ['epic:c']);
  assert.ok(f.calls.every((u) => !u.includes('term=A') && !u.includes('term=B')));
});

test('capas: a capa da internet entra na frente e o logo local vira reserva', () => {
  const g = applyArt({ id: 'xbox:fh5', store: 'xbox', cover: 'D:\\logo.png', coverFallbacks: [] }, { cover: 'https://s/fh5.jpg', fallbacks: ['https://s/h.jpg'] });
  assert.equal(g.cover, 'https://s/fh5.jpg');
  assert.deepEqual(g.coverFallbacks, ['https://s/h.jpg', 'D:\\logo.png']);
  const out = reconcile({}, { games: [{ id: 'battlenet:w3', store: 'battlenet', cover: null }, { id: 'steam:1', store: 'steam', cover: 'https://steam/1.jpg' }], drives: [], scannedAt: 1 }, { covers: { 'battlenet:w3': 'https://antigo.jpg', 'steam:1': 'https://outra.jpg' } });
  assert.equal(out[0].cover, 'https://antigo.jpg', 'aceita o formato antigo (texto)');
  assert.equal(out[1].cover, 'https://steam/1.jpg', 'Steam mantém a própria capa');
});
