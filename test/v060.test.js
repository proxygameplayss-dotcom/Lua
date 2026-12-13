'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { tmpdir } = require('./helpers');
const accounts = require('../src/main/accounts');
const { computeBadges, BADGES, BADGE_IDS } = require('../src/main/badges');
const settingsSchema = require('../src/main/settings');
const { LibraryStore } = require('../src/main/store');
const discover = require('../src/main/discover');

/* ---------- contas ---------- */

test('contas: senha com scrypt, nunca guardada em texto', () => {
  const rec = accounts.hashPassword('lua-1234');
  assert.ok(!JSON.stringify(rec).includes('lua-1234'));
  assert.equal(accounts.verifyPassword('lua-1234', rec), true);
  assert.equal(accounts.verifyPassword('lua-123', rec), false);
  assert.equal(accounts.verifyPassword('', rec), false);
  assert.notDeepEqual(accounts.hashPassword('lua-1234'), rec, 'sal diferente a cada vez');
  assert.ok(accounts.passwordError('abc'));
  assert.equal(accounts.passwordError('abcd'), null);
});

test('contas: nome de usuário validado e sugerido', () => {
  assert.equal(accounts.normalizeUsername('  @Misha_Lua '), 'misha_lua');
  assert.ok(accounts.usernameError('ab'));
  assert.ok(accounts.usernameError('com espaço'));
  assert.ok(accounts.usernameError('misha', ['misha']));
  assert.equal(accounts.usernameError('misha.lua', ['outra']), null);
  assert.match(accounts.suggestUsername('Dinatah Ávila!'), accounts.USERNAME_RE);
  assert.equal(accounts.suggestUsername('Dinatah Ávila!'), 'dinatah.avila');
  assert.throws(() => accounts.createAccount({ username: 'misha', name: 'Misha', password: 'abcd' }, ['misha']), /uso|existe/i);
  const acc = accounts.createAccount({ username: '@Misha', name: 'Misha', password: 'abcd', hint: 'gato' }, []);
  assert.equal(acc.username, 'misha');
  assert.equal(acc.profile.name, 'Misha');
  const pub = accounts.publicAccount(acc);
  assert.equal(pub.hasPassword, true);
  assert.ok(!('password' in pub));
  assert.ok(!JSON.stringify(pub).includes(acc.password.hash));
});

test('contas: o perfil da 0.5.0 vira a primeira conta, sem senha', () => {
  const dir = tmpdir();
  fs.writeFileSync(path.join(dir, 'library.json'), JSON.stringify({ games: {}, profile: { name: 'Dinatah', phrase: 'Fazendeira', favoriteGameId: 'steam:413150', avatar: '' } }));
  const store = new LibraryStore(dir);
  assert.equal(store.data.accounts.length, 1);
  const acc = store.account();
  assert.ok(acc, 'entra sozinho: conta sem senha');
  assert.equal(acc.username, 'dinatah');
  assert.equal(store.profile().name, 'Dinatah');
  assert.equal(store.profile().favoriteGameId, 'steam:413150');
  assert.equal(store.needsLogin(), false);
});

test('contas: criar, sair, entrar, manter conectado, trocar senha e excluir', () => {
  const store = new LibraryStore(tmpdir());
  assert.equal(store.needsLogin(), false, 'sem contas: modo visitante');
  const a = store.createAccount({ username: 'misha', name: 'Misha', password: 'segredo1' });
  assert.equal(store.account().id, a.id);
  store.setProfile({ phrase: 'Oi', showcase: ['boas-vindas', 'inexistente', 'boas-vindas', 'veterano', 'platina', 'unica'], frame: 'rainbow', bannerColor: '#ff0000', unique: { color: '#00ff00', icon: 'star', shape: 'hexagon', name: 'Minha' } });
  let p = store.profile();
  assert.deepEqual(p.showcase, ['boas-vindas', 'veterano', 'platina']);
  assert.equal(p.frame, 'rainbow');
  assert.equal(p.unique.shape, 'hexagon');
  assert.equal(p.unique.color, '#00ff00');
  store.setProfile({ frame: 'qualquer', unique: { shape: 'triangulo' } });
  p = store.profile();
  assert.equal(p.frame, 'rainbow');
  assert.equal(p.unique.shape, 'hexagon');

  store.logout();
  assert.equal(store.needsLogin(), true);
  assert.equal(store.profile().phrase, '', 'visitante não vê o perfil da conta');
  assert.equal(store.login(a.id, 'errada'), false);
  assert.equal(store.login(a.id, 'segredo1', true), true);
  assert.equal(store.accountState().keepSignedIn, true);
  assert.equal(store.profile().phrase, 'Oi');
  assert.equal(store.initialSession(), a.id, 'manter conectado: entra sozinho na próxima vez');
  store.setKeepSignedIn(false);
  assert.equal(store.initialSession(), '', 'com senha e sem manter conectado: pede a senha');

  assert.throws(() => store.setPassword('errada', 'nova123'), /confere/);
  store.setPassword('segredo1', 'nova123', 'dica');
  assert.equal(store.accountState().current.hint, 'dica');
  store.logout();
  assert.equal(store.login(a.id, 'segredo1'), false);
  assert.equal(store.login(a.id, 'nova123'), true);
  store.changeUsername('misha.lua');
  assert.equal(store.account().username, 'misha.lua');
  const b = store.createAccount({ username: 'outra', name: 'Outra', password: 'outra1' });
  assert.throws(() => store.changeUsername('misha.lua'), /uso|existe/i);
  assert.equal(store.accountState().accounts.length, 2);
  assert.ok(!JSON.stringify(store.accountState()).includes('"hash"'));
  store.deleteAccount('outra1');
  assert.equal(store.data.accounts.length, 1);
  assert.equal(store.data.accounts.some((x) => x.id === b.id), false);
});

/* ---------- insígnias ---------- */

test('insígnias: 19, de comum a única, e progresso pelo uso', () => {
  assert.equal(BADGES.length, 19);
  assert.deepEqual([...new Set(BADGES.map((b) => b.rarity))].sort(), ['comum', 'epica', 'lendaria', 'rara', 'unica']);
  assert.equal(new Set(BADGE_IDS).size, BADGE_IDS.length);
  const none = computeBadges({});
  assert.equal(none.filter((b) => b.unlocked).length, 0);
  const lots = computeBadges({ account: 1, scanned: 1, games: 11, styled: 1, favorites: 3, minutes: 277 * 60, stores: 3, drives: 2, achieved: 53, launches: 30, maxGame: 244 * 60, perfect: 0 });
  const on = (id) => lots.find((b) => b.id === id).unlocked;
  assert.equal(on('boas-vindas'), true);
  assert.equal(on('colecionador'), true);
  assert.equal(on('maratonista'), true);
  assert.equal(on('alma-fiel'), true, '244 h em Stardew Valley');
  assert.equal(on('veterano'), true);
  assert.equal(on('lenda-da-lua'), false);
  assert.equal(on('unica'), true, 'a única é de quem tem conta');
  const lenda = lots.find((b) => b.id === 'lenda-da-lua');
  assert.ok(lenda.pct > 20 && lenda.pct < 30);
});

/* ---------- configurações ---------- */

test('configurações: modos da biblioteca, prateleiras e cor da Lua', () => {
  const d = settingsSchema.defaults();
  assert.equal(d.libView, 'posters');
  assert.equal(d.moonPhase, 'tema');
  assert.equal(d.libShelves.length, settingsSchema.SHELVES.length);
  const m = settingsSchema.merge(d, {
    libView: 'shelves', libColumns: 99, libCoverSize: 500, moonColor: '#abcdef', moonPhase: 'eclipse',
    libShelves: [{ id: 'stores', on: true }, { id: 'nada', on: true }, { id: 'recent', on: false }],
  });
  assert.equal(m.libView, 'shelves');
  assert.equal(m.libColumns, d.libColumns, 'fora do limite: fica como estava');
  assert.ok(m.libCoverSize <= 300);
  assert.equal(m.moonColor, '#abcdef');
  assert.equal(m.moonPhase, 'eclipse');
  assert.equal(m.libShelves[0].id, 'stores');
  assert.equal(m.libShelves[1].id, 'recent');
  assert.equal(m.libShelves[1].on, false);
  assert.equal(m.libShelves.length, settingsSchema.SHELVES.length, 'as que faltam voltam no fim');
  assert.equal(settingsSchema.merge(d, { libView: 'carrossel' }).libView, 'posters');
});

/* ---------- Descobrir ---------- */

const steamHtml = {
  results_html: [
    '<a href="https://store.steampowered.com/app/413150/Stardew_Valley/" data-ds-appid="413150" data-ds-tagids="[87918,599,1685,492]" class="search_result_row">',
    '<img src="https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/413150/capsule_sm_120.jpg">',
    '<span class="title">Stardew Valley</span><div class="discount_block" data-price-final="2499"><div class="discount_final_price">R$&nbsp;24,99</div></div></a>',
    '<a href="x" data-ds-appid="1145360" data-ds-tagids="[1716,19,492]" class="search_result_row"><span class="title">Hades</span>',
    '<div class="discount_block" data-price-final="2399"><div class="discount_pct">-50%</div><div class="discount_final_price">R$ 23,99</div></div></a>',
    '<a href="x" data-ds-appid="730" data-ds-tagids="[1774,3859]" class="search_result_row"><span class="title">Counter-Strike 2</span><div data-price-final="0"><div class="discount_final_price">Free</div></div></a>',
    '<a href="x" data-ds-appid="730" class="search_result_row"><span class="title">Counter-Strike 2</span></a>',
    '<a href="x" data-ds-appid="1086940" data-ds-tagids="[122,21,1742]" class="search_result_row"><span class="title">Baldur&#39;s Gate 3</span><div data-price-final="19999"><div class="discount_final_price">R$ 199,99</div></div></a>',
  ].join(''),
};

test('Descobrir: lê a busca da Steam (preço, desconto, grátis, gêneros)', () => {
  const items = discover.parseSteamSearch(steamHtml, { list: 'top' });
  assert.equal(items.length, 4, 'sem repetidos');
  const [sv, hades, cs, bg3] = items;
  assert.equal(sv.title, 'Stardew Valley');
  assert.equal(sv.price, 'R$ 24,99');
  assert.ok(sv.genres.includes('fazenda') && sv.genres.includes('indie'));
  assert.ok(sv.images[0].startsWith('https://'));
  assert.equal(hades.discount, 50);
  assert.ok(hades.genres.includes('roguelike'));
  assert.equal(cs.free, true);
  assert.equal(cs.price, 'Gratuito');
  assert.equal(bg3.title, "Baldur's Gate 3");
  assert.equal(bg3.url, 'https://store.steampowered.com/app/1086940/');
  assert.deepEqual(discover.parseSteamSearch({}), []);
  assert.deepEqual(discover.parseSteamSearch(null), []);
});

test('Descobrir: lê o catálogo da GOG e as promoções da Epic', () => {
  const gog = discover.parseGogCatalog({
    products: [
      { id: '1', title: 'The Witcher 3: Wild Hunt', slug: 'the_witcher_3_wild_hunt', storeLink: 'https://www.gog.com/en/game/the_witcher_3_wild_hunt', coverHorizontal: 'https://images.gog.com/a.jpg', genres: [{ slug: 'rpg' }], tags: [{ slug: 'open-world' }, { slug: 'story-rich' }], price: { final: 'R$ 29,99', discount: '-80%', finalMoney: { amount: '29.99' } } },
      { id: '2', title: 'Gwent', slug: 'gwent', storeLink: 'javascript:alert(1)', genres: [{ slug: 'strategy' }], price: { finalMoney: { amount: '0' } } },
      { title: 'sem slug' },
    ],
  });
  assert.equal(gog.length, 2);
  assert.deepEqual(gog[0].genres.sort(), ['mundoaberto', 'narrativa', 'rpg']);
  assert.equal(gog[0].discount, 80);
  assert.equal(gog[1].free, true);
  assert.equal(gog[1].url, 'https://www.gog.com/pt/game/gwent', 'link estranho é trocado pelo da GOG');

  const now = Date.parse('2026-12-13T12:00:00Z');
  const promo = (start, end) => [{ promotionalOffers: [{ startDate: start, endDate: end, discountSetting: { discountType: 'PERCENTAGE', discountPercentage: 0 } }] }];
  const epic = discover.parseEpicFree({ data: { Catalog: { searchStore: { elements: [
    { id: 'a', title: 'Jogo Grátis Agora', offerMappings: [{ pageSlug: 'jogo-gratis', pageType: 'productHome' }], keyImages: [{ type: 'OfferImageWide', url: 'https://cdn1.epicgames.com/w.jpg' }], promotions: { promotionalOffers: promo('2026-12-11T16:00:00Z', '2026-12-18T16:00:00Z'), upcomingPromotionalOffers: [] } },
    { id: 'b', title: 'Próximo Grátis', productSlug: 'proximo', promotions: { promotionalOffers: [], upcomingPromotionalOffers: promo('2026-12-18T16:00:00Z', '2026-12-25T16:00:00Z') } },
    { id: 'c', title: 'Sem promoção', promotions: null },
  ] } } } }, now);
  assert.equal(epic.length, 2);
  assert.equal(epic[0].title, 'Jogo Grátis Agora');
  assert.equal(epic[0].freeNow, true);
  assert.equal(epic[0].url, 'https://store.epicgames.com/pt-BR/p/jogo-gratis');
  assert.equal(epic[1].freeNow, false);
  assert.equal(epic[1].freeFrom, Date.parse('2026-12-18T16:00:00Z'));
});

test('Descobrir: a IA leve recomenda pelo gosto da biblioteca e dos gêneros escolhidos', () => {
  const candidates = [
    ...discover.parseSteamSearch(steamHtml),
    { key: 'gog:1', store: 'gog', title: 'Graveyard Keeper', genres: ['fazenda', 'simulacao', 'indie'], rank: 5 },
    { key: 'gog:2', store: 'gog', title: 'Tiro Genérico', genres: ['tiro', 'multijogador'], rank: 0 },
    { key: 'epic:3', store: 'epic', title: 'Corrida Livre', genres: ['corrida'], rank: 0, freeNow: true },
  ];
  const library = [
    { title: 'Stardew Valley', genres: ['fazenda', 'simulacao', 'indie', 'cooperativo'], minutes: 244 * 60, favorite: true, lastPlayed: Date.now() },
    { title: 'Terraria', genres: ['sobrevivencia', 'indie', 'aventura'], minutes: 20 * 60 },
  ];
  const taste = discover.buildTaste(library, { genres: [] });
  const owned = new Set(['stardew valley']);
  const recs = discover.recommend(candidates, taste, { owned, seed: 42, limit: 5 });
  assert.ok(!recs.some((r) => r.title === 'Stardew Valley'), 'não recomenda o que já tem');
  assert.equal(recs[0].title, 'Graveyard Keeper');
  assert.equal(recs[0].reason, 'Porque você joga Stardew Valley');
  assert.ok(recs[0].match >= 80);

  // escolher Tiro muda as sugestões
  const t2 = discover.buildTaste([], { genres: ['tiro'] });
  const r2 = discover.recommend(candidates, t2, { seed: 7, limit: 3 });
  assert.ok(['Tiro Genérico', 'Counter-Strike 2'].includes(r2[0].title));
  assert.equal(r2[0].reason, 'Para quem curte Tiro');

  // "não curti" some da lista
  const r3 = discover.recommend(candidates, taste, { owned, seed: 42, limit: 10, feedback: { 'gog:1': { v: 'dislike', genres: ['fazenda'] } } });
  assert.ok(!r3.some((r) => r.key === 'gog:1'));

  // outro sorteio, outra ordem possível, mesmos itens válidos
  const r4 = discover.recommend(candidates, taste, { owned, seed: 99999, limit: 10 });
  assert.equal(r4.length, r3.length + 1);
});

test('Descobrir: junta as lojas, usa o cache e guarda gêneros e curtidas por conta', async () => {
  const store = new LibraryStore(tmpdir());
  store.data.games = { 'steam:413150': { id: 'steam:413150', store: 'steam', storeId: '413150', title: 'Stardew Valley' } };
  store.setSteamStats({ 413150: { minutes: 244 * 60, lastPlayed: Date.now() } });
  const calls = [];
  const json = (body) => ({ ok: true, status: 200, json: async () => body });
  const fetchFn = async (url) => {
    calls.push(url);
    if (url.includes('/search/results/')) return json(steamHtml);
    if (url.includes('appdetails')) return json({ 413150: { success: true, data: { name: 'Stardew Valley', genres: [{ id: '28' }, { id: '23' }], categories: [{ id: '9' }] } } });
    if (url.includes('catalog.gog.com')) return json({ products: [{ id: '9', title: 'Graveyard Keeper', slug: 'graveyard_keeper', genres: [{ slug: 'simulation' }], tags: [{ slug: 'farming' }], price: { final: 'R$ 10' } }] });
    if (url.includes('freeGamesPromotions')) throw new Error('fora do ar');
    return { ok: false, status: 404, json: async () => ({}) };
  };
  const d = discover.createDiscover({ fetchFn, store });
  const res = await d.get();
  assert.equal(res.sections.length, 5);
  assert.equal(res.sections.find((s) => s.id === 'epic').error, 'fora do ar');
  assert.equal(res.sections.find((s) => s.id === 'battlenet').items.length, discover.BATTLENET_CATALOG.length);
  assert.ok(res.forYou.length > 0);
  assert.ok(!res.forYou.some((x) => x.title === 'Stardew Valley'));
  assert.equal(res.sections[0].items.find((x) => x.title === 'Stardew Valley').owned, true);
  assert.equal(res.libraryKnown, 1);
  assert.ok(res.tasteTop.includes('Simulação'));
  assert.equal(d.urlFor('steam:730'), 'https://store.steampowered.com/app/730/');
  assert.equal(d.urlFor('battlenet:diablo4'), 'https://diablo4.blizzard.com/pt-br/');
  assert.equal(d.urlFor('nada'), null);

  const before = calls.filter((u) => u.includes('/search/results/')).length;
  await d.get();
  assert.equal(calls.filter((u) => u.includes('/search/results/')).length, before, 'dentro de 6 horas usa o cache');

  assert.deepEqual(d.setGenres(['rpg', 'inventado', 'rpg', 'tiro']), ['rpg', 'tiro']);
  d.setFeedback('steam:1145360', 'dislike');
  const res2 = await d.get({ reshuffle: true });
  assert.deepEqual(res2.chosen, ['rpg', 'tiro']);
  assert.equal(res2.byGenre.length, 2);
  assert.ok(!res2.forYou.some((x) => x.key === 'steam:1145360'));
  assert.ok(!res2.sections[0].items.some((x) => x.key === 'steam:1145360'));
  assert.ok(calls.some((u) => u.includes('tags=122')), 'busca os mais vendidos do gênero RPG');

  // outra conta tem suas próprias preferências
  store.createAccount({ username: 'outra', name: 'Outra', password: 'outra1' });
  const res3 = await d.get();
  assert.deepEqual(res3.chosen, []);
  store.flush();
});
