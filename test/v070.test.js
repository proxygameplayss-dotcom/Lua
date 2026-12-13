'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDiscover, GENRES } = require('../src/main/discover');
const { interpret, matches } = require('../src/main/conversation');

function fixture() {
  const games = [
    ['Vale', [87918, 122], 'R$ 14,99'],
    ['Bosque', [87918, 122, 1685], 'Grátis'],
    ['Mina', [122, 1685], 'R$ 35,00'],
    ['Estrada', [699], 'R$ 18,99'],
  ];
  const html = games.map(([name, tags, price], i) =>
    `<a data-ds-appid="${i + 1}" data-ds-tagids="${JSON.stringify(tags)}"><span class="title">${name}</span><div class="discount_final_price">${price}</div></a>`).join('');
  const store = { data: { session: 'a' }, playInfo: () => ({ minutes: 0 }), save() {} };
  const calls = [];
  const fetchFn = async (url) => {
    calls.push(new URL(url));
    const json = url.includes('gog.com') ? { products: [{ id: 42, slug: 'vale', title: 'Vale' }] } : { results_html: html };
    return { ok: true, json: async () => json };
  };
  return { store, calls, service: createDiscover({ store, fetchFn }) };
}

test('Conversa interpreta o preço em reais, gêneros e refinamentos', () => {
  const q = interpret('Me indica um RPG co-op até R$ 35,50', GENRES);
  assert.deepEqual(q.genres, ['rpg', 'cooperativo']);
  assert.equal(q.max, 35.5);
  const item = { title: 'Jogo', genres: q.genres };
  assert.ok(matches({ ...item, price: 'R$ 35,50' }, q));
  assert.ok(!matches({ ...item, price: 'R$ 35,51' }, q));
  assert.ok(!matches(item, q));
  assert.ok(!matches({ ...item, store: 'epic', free: true, freeNow: false }, q));
  assert.ok(matches({ ...item, free: true }, interpret('só grátis', GENRES, q)));
  assert.deepEqual(interpret('Quero terror grátis', GENRES, q).genres, ['terror']);
});

test('Conversa mantém filtros e explica resultados sem enviar o diálogo às lojas', async () => {
  const { service, calls } = fixture();
  for (const text of ['Olá, Lua!', 'Como você está?', 'Obrigado', 'frase sem comando']) assert.ok((await service.chat(text)).text);
  assert.equal(calls.length, 0);
  const first = await service.chat('Eu adoro RPG cooperativo');
  assert.deepEqual(first.items.map((x) => x.title).sort(), ['Bosque', 'Mina']);
  assert.equal(calls[0].searchParams.get('term'), null);
  assert.equal(calls[0].searchParams.get('tags'), '122,1685');
  assert.deepEqual((await service.chat('só grátis')).items.map((x) => x.title), ['Bosque']);
  assert.match((await service.chat('por quê?')).text, /Bosque/);
  assert.equal((await service.chat('mais opções')).items.length, 0);
  assert.equal(calls.length, 3);
});

test('Busca por título traz duas lojas, preserva links e registra feedback', async () => {
  const { service, store, calls } = fixture();
  const res = await service.chat('Buscar Vale');
  assert.deepEqual(res.items.map((x) => x.store), ['steam', 'gog']);
  assert.ok(calls.every((url) => url.searchParams.get('term') === 'Vale' || url.searchParams.get('query') === 'Vale'));
  assert.ok(!calls.some((url) => url.searchParams.get('locale') === 'pt-BR'));
  assert.equal(service.urlFor('steam:1'), 'https://store.steampowered.com/app/1/');
  assert.equal(service.urlFor('gog:42'), 'https://www.gog.com/pt/game/vale');
  assert.equal(service.urlFor('https://example.com/'), null);
  service.setFeedback('steam:1', 'like');
  assert.deepEqual(store.data.discoverPrefs.a.feedback['steam:1'].genres, ['fazenda', 'rpg']);
  assert.equal((await service.chat('Vale', 'title')).items[0].liked, true);
  service.clearChat();
  assert.equal(service.urlFor('steam:1'), null);
  assert.doesNotMatch((await service.chat('por quê?')).text, /Vale/);
});

test('Semelhantes exigem o gênero principal e excluem o próprio jogo e os já instalados', async () => {
  const { service, store } = fixture();
  assert.deepEqual((await service.chat('Jogos parecidos com Vale')).items.map((i) => i.title), ['Bosque']);
  store.data.games = { local: { title: 'Bosque', store: 'steam', storeId: '2' } };
  assert.equal((await service.chat('tipo Vale')).items.length, 0);
  assert.equal((await service.chat('Bosque', 'title')).items[0].owned, true);
});

test('Conversa isola sessões e descarta resultados atrasados', async () => {
  const { service, store } = fixture();
  await service.chat('Buscar Vale');
  store.data.session = 'b';
  assert.doesNotMatch((await service.chat('por quê?')).text, /Vale/);
  const delayed = service.chat('Buscar Mina');
  service.clearChat();
  assert.equal((await delayed).items.length, 0);
  assert.equal(service.urlFor('steam:3'), null);
});

test('Sem rede a Lua usa o catálogo salvo e respeita o feedback negativo', async () => {
  const { store } = fixture();
  const service = createDiscover({ store, fetchFn: async () => { throw Error('offline'); } });
  store.data.discoverCache = { test: { items: [{ store: 'steam', key: 'steam:1', title: 'Volta', genres: ['corrida'] }] } };
  const r = await service.chat('corrida');
  assert.match(r.text, /não respondeu/);
  assert.equal(r.items[0].title, 'Volta');
  service.setFeedback('steam:1', 'dislike');
  assert.deepEqual((await service.chat('corrida')).items, []);
});
