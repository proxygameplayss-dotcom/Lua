'use strict';
/**
 * Descobrir: jogos em alta nas lojas e um recomendador leve que roda no PC.
 *
 * Fontes públicas, sem login:
 *  - Steam: busca da loja (mais vendidos, lançamentos em alta e mais vendidos por gênero)
 *  - GOG: catálogo ordenado por "em alta"
 *  - Epic Games: jogos grátis da semana e os próximos
 *  - Battle.net: não tem lista pública de populares; usamos o catálogo da própria Blizzard
 *
 * O recomendador monta um "gosto" a partir dos gêneros dos jogos da biblioteca
 * (pesados pelas horas jogadas e favoritos), dos gêneros escolhidos e do que o
 * jogador marcou como "Curti" ou "Não curti". Cada jogo candidato recebe uma nota:
 * parecença com o gosto (cosseno) + popularidade na loja + um pouco de acaso,
 * que muda a cada "Atualizar". Depois, uma etapa de variedade evita sugerir
 * só jogos iguais entre si.
 */
const { normalizeTitle, bestMatch, fetchJson, searchQuery, wikipediaCover } = require('./covers');

const { offlineCatalog } = require('./selene/catalog');
const { converse } = require('./selene');
const { interpret, matches } = require('./conversation');

function publicItem(c, owned, fb) {
  return {
    offline: !!c.offline, key: c.key, store: c.store, title: c.title, images: c.images || [], genres: (c.genres || []).map((g) => GENRE_NAME[g]).filter(Boolean).slice(0, 3),
    price: c.price || '', discount: c.discount || 0, free: Boolean(c.free), freeNow: Boolean(c.freeNow), freeFrom: c.freeFrom || null, freeUntil: c.freeUntil || null,
    owned: owned.has(normalizeTitle(c.title)) || Boolean(c.appid && owned.has(`app:${c.appid}`)),
    liked: Boolean(fb[c.key] && fb[c.key].v === 'like'), reason: c.reason || '', match: c.match == null ? null : c.match,
  };
}

const GENRES = [
  { id: 'acao', name: 'Ação', tag: 19, gog: ['action'] },
  { id: 'aventura', name: 'Aventura', tag: 21, gog: ['adventure'] },
  { id: 'rpg', name: 'RPG', tag: 122, gog: ['rpg', 'role-playing', 'jrpg'] },
  { id: 'estrategia', name: 'Estratégia', tag: 9, gog: ['strategy', 'rts', 'turn-based', 'turn-based-strategy', 'real-time-strategy'] },
  { id: 'simulacao', name: 'Simulação', tag: 599, gog: ['simulation'] },
  { id: 'tiro', name: 'Tiro', tag: 1774, gog: ['shooter', 'fps', 'tps'] },
  { id: 'luta', name: 'Luta', tag: 1743, gog: ['fighting'] },
  { id: 'corrida', name: 'Corrida', tag: 699, gog: ['racing'] },
  { id: 'esportes', name: 'Esportes', tag: 701, gog: ['sports'] },
  { id: 'terror', name: 'Terror', tag: 1667, gog: ['horror', 'survival-horror'] },
  { id: 'plataforma', name: 'Plataforma', tag: 1625, gog: ['platformer'] },
  { id: 'quebracabeca', name: 'Quebra-cabeça', tag: 1664, gog: ['puzzle'] },
  { id: 'mundoaberto', name: 'Mundo aberto', tag: 1695, gog: ['open-world'] },
  { id: 'sobrevivencia', name: 'Sobrevivência', tag: 1662, gog: ['survival'] },
  { id: 'roguelike', name: 'Roguelike', tag: 1716, gog: ['roguelike', 'roguelite', 'rogue-like', 'rogue-lite'] },
  { id: 'fazenda', name: 'Fazenda e vida', tag: 87918, gog: ['farming', 'farming-sim', 'life-sim'] },
  { id: 'multijogador', name: 'Multijogador', tag: 3859, gog: ['multiplayer', 'mmo', 'massively-multiplayer'] },
  { id: 'cooperativo', name: 'Cooperativo', tag: 1685, gog: ['co-op', 'coop', 'online-co-op', 'local-co-op'] },
  { id: 'narrativa', name: 'Rico em história', tag: 1742, gog: ['story-rich'] },
  { id: 'anime', name: 'Anime', tag: 4085, gog: ['anime'] },
  { id: 'indie', name: 'Indie', tag: 492, gog: ['indie'] },
  { id: 'casual', name: 'Casual', tag: 597, gog: ['casual'] },
];
const GENRE_IDS = GENRES.map((g) => g.id);
const GENRE_NAME = Object.fromEntries(GENRES.map((g) => [g.id, g.name]));

// Etiquetas da Steam -> gêneros da Lua
const TAG_TO_GENRE = Object.fromEntries(GENRES.map((g) => [g.tag, [g.id]]));
Object.assign(TAG_TO_GENRE, {
  128: ['multijogador'], 1663: ['tiro'], 4434: ['rpg'], 1628: ['plataforma', 'acao'], 29482: ['acao', 'rpg'],
  3959: ['roguelike'], 1643: ['simulacao'], 3810: ['simulacao'],
});
// Gêneros e categorias do appdetails da Steam (ids estáveis, em qualquer idioma)
const STEAM_GENRE = { 1: 'acao', 25: 'aventura', 3: 'rpg', 2: 'estrategia', 28: 'simulacao', 9: 'corrida', 18: 'esportes', 23: 'indie', 4: 'casual', 29: 'multijogador' };
const STEAM_CATEGORY = { 1: 'multijogador', 36: 'multijogador', 49: 'multijogador', 9: 'cooperativo', 38: 'cooperativo', 39: 'cooperativo' };

const STORE_NAMES = { steam: 'Steam', epic: 'Epic Games', gog: 'GOG', battlenet: 'Battle.net' };

// Battle.net: catálogo da Blizzard (não existe lista pública de "em alta")
const BATTLENET_CATALOG = [
  { id: 'diablo4', title: 'Diablo IV', genres: ['rpg', 'acao', 'multijogador'], url: 'https://diablo4.blizzard.com/pt-br/' },
  { id: 'wow', title: 'World of Warcraft', genres: ['rpg', 'multijogador', 'mundoaberto', 'aventura'], url: 'https://worldofwarcraft.blizzard.com/pt-br/', wiki: 'World of Warcraft' },
  { id: 'overwatch2', title: 'Overwatch 2', genres: ['tiro', 'multijogador', 'acao'], url: 'https://overwatch.blizzard.com/pt-br/', free: true },
  { id: 'warzone', title: 'Call of Duty: Warzone', genres: ['tiro', 'multijogador', 'sobrevivencia'], url: 'https://www.callofduty.com/br/pt/warzone', free: true },
  { id: 'hearthstone', title: 'Hearthstone', genres: ['estrategia', 'casual', 'multijogador'], url: 'https://hearthstone.blizzard.com/pt-br', free: true, wiki: 'Hearthstone' },
  { id: 'sc2', title: 'StarCraft II', genres: ['estrategia', 'multijogador'], url: 'https://starcraft2.blizzard.com/pt-br/', free: true, wiki: 'StarCraft II: Wings of Liberty' },
  { id: 'd2r', title: 'Diablo II: Resurrected', genres: ['rpg', 'acao'], url: 'https://diablo2.blizzard.com/pt-br/', wiki: 'Diablo II: Resurrected' },
  { id: 'hots', title: 'Heroes of the Storm', genres: ['estrategia', 'multijogador', 'acao'], url: 'https://heroesofthestorm.blizzard.com/pt-br/', free: true, wiki: 'Heroes of the Storm' },
  { id: 'wc3', title: 'Warcraft III: Reforged', genres: ['estrategia'], url: 'https://warcraft3.blizzard.com/pt-br/', wiki: 'Warcraft III: Reforged' },
  { id: 'crash4', title: "Crash Bandicoot 4: It's About Time", genres: ['plataforma', 'aventura'], url: 'https://www.crashbandicoot.com/' },
];

/* ---------- utilidades ---------- */
const uniq = (arr) => [...new Set(arr.filter(Boolean))];

function decodeEntities(s) {
  return String(s || '')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .trim();
}

const httpsOnly = (u) => (typeof u === 'string' && /^https:\/\//i.test(u) ? u : '');

function genresFromSteamTags(ids) {
  return uniq((ids || []).flatMap((id) => TAG_TO_GENRE[Number(id)] || []));
}

function genresFromSteamDetails(data) {
  if (!data) return [];
  const g = (data.genres || []).map((x) => STEAM_GENRE[Number(x.id)]);
  const c = (data.categories || []).map((x) => STEAM_CATEGORY[Number(x.id)]);
  return uniq([...g, ...c]);
}

function genresFromGog(p) {
  const slugs = [...(p.genres || []), ...(p.tags || [])].map((x) => String((x && (x.slug || x.name)) || '').toLowerCase().replace(/\s+/g, '-'));
  return GENRES.filter((g) => g.gog.some((s) => slugs.includes(s))).map((g) => g.id);
}

function steamImages(appid, capsule) {
  const list = [];
  const cap = httpsOnly(capsule);
  if (cap && /steamstatic\.com\//.test(cap)) list.push(cap.replace(/capsule_[a-z0-9_]+\.(jpg|png)/i, 'header.jpg'));
  list.push(`https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`, `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/header.jpg`);
  if (cap) list.push(cap);
  return uniq(list);
}

/* ---------- leitura das lojas ---------- */

/** Resultado da busca da Steam (results_html). */
function parseSteamSearch(json, { list = 'top' } = {}) {
  const html = (json && typeof json.results_html === 'string') ? json.results_html : '';
  const items = [];
  const seen = new Set();
  for (const block of html.split(/<a\s/i).slice(1)) {
    const appid = (/data-ds-appid="(\d+)"/.exec(block) || [])[1];
    if (!appid || seen.has(appid)) continue;
    const title = decodeEntities((/<span class="title">([\s\S]*?)<\/span>/.exec(block) || [])[1]);
    if (!title) continue;
    seen.add(appid);
    const tags = ((/data-ds-tagids="\[([\d,\s]*)\]"/.exec(block) || [])[1] || '').split(',').map((x) => Number(x)).filter(Boolean);
    const img = (/<img[^>]+src="([^"]+)"/.exec(block) || [])[1];
    const finalCents = (/data-price-final="(\d+)"/.exec(block) || [])[1];
    const priceText = decodeEntities((/discount_final_price[^"]*"[^>]*>([^<]*)</.exec(block) || /search_price[^"]*"[^>]*>\s*([^<]*?)\s*</.exec(block) || [])[1]);
    const discount = Number((/discount_pct[^>]*>\s*-?(\d+)%/.exec(block) || [])[1]) || 0;
    const free = finalCents === '0' || /free|gratuito|gr[aá]tis/i.test(priceText);
    items.push({
      key: `steam:${appid}`, store: 'steam', appid, title, list,
      url: `https://store.steampowered.com/app/${appid}/`,
      images: steamImages(appid, img), tags, genres: genresFromSteamTags(tags),
      price: free ? 'Gratuito' : priceText, discount, free, rank: items.length,
    });
  }
  return items;
}

/** Catálogo da GOG (catalog.gog.com/v1/catalog). */
function parseGogCatalog(json) {
  const products = (json && Array.isArray(json.products)) ? json.products : [];
  return products.filter((p) => p && p.title && p.slug).map((p, i) => {
    const link = httpsOnly(p.storeLink);
    const price = p.price || {};
    const amount = price.finalMoney && Number(price.finalMoney.amount);
    const free = amount === 0;
    const discount = Number(String(price.discount || '').replace(/[^\d]/g, '')) || 0;
    return {
      key: `gog:${p.id || p.slug}`, store: 'gog', title: decodeEntities(p.title),
      url: link && /^https:\/\/(www\.)?gog\.com\//i.test(link) ? link : `https://www.gog.com/pt/game/${encodeURIComponent(p.slug)}`,
      images: uniq([httpsOnly(p.coverHorizontal), httpsOnly(p.coverVertical)]),
      genres: genresFromGog(p), price: free ? 'Gratuito' : (price.final || ''), discount, free, rank: i,
    };
  });
}

/** Jogos grátis da Epic (freeGamesPromotions). */
function parseEpicFree(json, now = Date.now()) {
  const els = (((json || {}).data || {}).Catalog || {}).searchStore;
  const list = els && Array.isArray(els.elements) ? els.elements : [];
  const out = [];
  for (const e of list) {
    if (!e || !e.title) continue;
    const promos = e.promotions || {};
    const offers = (arr) => (Array.isArray(arr) ? arr : []).flatMap((x) => (x && Array.isArray(x.promotionalOffers) ? x.promotionalOffers : []));
    const isFree = (o) => o && o.discountSetting && Number(o.discountSetting.discountPercentage) === 0;
    const current = offers(promos.promotionalOffers).find((o) => isFree(o) && Date.parse(o.startDate) <= now && now <= Date.parse(o.endDate));
    const upcoming = offers(promos.upcomingPromotionalOffers).find((o) => isFree(o) && Date.parse(o.startDate) > now);
    if (!current && !upcoming) continue;
    const mapSlug = (arr) => (Array.isArray(arr) ? (arr.find((m) => m && m.pageType === 'productHome') || arr[0] || {}).pageSlug : '');
    let slug = mapSlug(e.offerMappings) || mapSlug((e.catalogNs || {}).mappings) || e.productSlug || e.urlSlug || '';
    slug = String(slug || '').replace(/\/home$/, '');
    const imgs = e.keyImages || [];
    const pick = (types) => types.map((t) => (imgs.find((k) => k && k.type === t) || {}).url).find(httpsOnly);
    const fmt = (((e.price || {}).totalPrice || {}).fmtPrice || {}).originalPrice;
    out.push({
      key: `epic:${e.id || slug || normalizeTitle(e.title)}`, store: 'epic', title: decodeEntities(e.title),
      url: slug && /^[\w-]+$/.test(slug) ? `https://store.epicgames.com/pt-BR/p/${slug}` : 'https://store.epicgames.com/pt-BR/free-games',
      images: uniq([pick(['OfferImageWide', 'DieselStoreFrontWide', 'featuredMedia']), pick(['Thumbnail', 'OfferImageTall'])]),
      genres: [], price: fmt && fmt !== '0' ? fmt : '', free: true, discount: 100,
      freeNow: Boolean(current), freeFrom: upcoming ? Date.parse(upcoming.startDate) : null,
      freeUntil: current ? Date.parse(current.endDate) : (upcoming ? Date.parse(upcoming.endDate) : null), rank: out.length,
    });
  }
  return out.sort((a, b) => Number(b.freeNow) - Number(a.freeNow) || (a.freeFrom || 0) - (b.freeFrom || 0));
}

function battlenetItems(art = {}) {
  return BATTLENET_CATALOG.map((b, i) => {
    const a = art[b.id] || {};
    return { key: `battlenet:${b.id}`, store: 'battlenet', title: b.title, url: b.url, images: a.images || [], appid: a.appid || null, genres: b.genres, price: b.free ? 'Gratuito' : '', free: Boolean(b.free), discount: 0, rank: i, wiki: b.wiki || null };
  });
}

/* ---------- o recomendador ---------- */

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Gosto do jogador. library: jogos com { title, genres, minutes, favorite, lastPlayed }.
 * prefs: { genres: [], feedback: { key: { v: 'like'|'dislike', genres: [] } } }
 */
function buildTaste(library = [], prefs = {}, now = Date.now()) {
  const lib = {};
  const because = {};
  for (const g of library) {
    const gs = (g.genres || []).filter((x) => GENRE_NAME[x]);
    if (!gs.length) continue;
    const recent = g.lastPlayed && now - g.lastPlayed < 30 * 86400e3 ? 0.5 : 0;
    const w = 0.3 + Math.log1p((g.minutes || 0) / 60) * 0.55 + (g.favorite ? 1.2 : 0) + recent;
    for (const x of gs) {
      lib[x] = (lib[x] || 0) + w / Math.sqrt(gs.length);
      if (!because[x] || w > because[x].w) because[x] = { title: g.title, w };
    }
  }
  const max = Math.max(0, ...Object.values(lib));
  const vec = {};
  for (const [k, v] of Object.entries(lib)) vec[k] = max ? v / max : 0;
  const libVec = { ...vec };
  const chosen = (prefs.genres || []).filter((x) => GENRE_NAME[x]);
  for (const x of chosen) vec[x] = (vec[x] || 0) * 0.5 + 1;
  for (const f of Object.values(prefs.feedback || {})) {
    for (const x of (f && f.genres) || []) {
      if (!GENRE_NAME[x]) continue;
      vec[x] = (vec[x] || 0) + (f.v === 'like' ? 0.3 : f.v === 'dislike' ? -0.25 : 0);
    }
  }
  return { vec, libVec, because, chosen };
}

function similarity(genres, taste) {
  const gs = (genres || []).filter((g) => GENRE_NAME[g]);
  const vals = Object.values(taste.vec);
  const norm = Math.sqrt(vals.reduce((s, v) => s + v * v, 0));
  if (!gs.length || !norm) return 0;
  const dot = gs.reduce((s, g) => s + (taste.vec[g] || 0), 0);
  return Math.max(0, dot / (Math.sqrt(gs.length) * norm));
}

function reasonFor(item, taste) {
  const gs = (item.genres || []).filter((g) => GENRE_NAME[g]);
  const best = gs.slice().sort((a, b) => (taste.vec[b] || 0) - (taste.vec[a] || 0))[0];
  if (best && taste.because[best] && (taste.libVec[best] || 0) >= 0.3) return `Porque você joga ${taste.because[best].title}`;
  if (best && taste.chosen.includes(best)) return `Para quem curte ${GENRE_NAME[best]}`;
  if (item.store === 'epic' && item.freeNow) return 'Grátis por tempo limitado';
  if (item.store === 'battlenet') return 'Catálogo da Battle.net';
  if (item.offline) return item.genres.map((id) => GENRE_NAME[id]).filter(Boolean).slice(0, 3).join(' · ') || 'Catálogo offline';
  return `Em alta na ${STORE_NAMES[item.store] || 'loja'}`;
}

const jaccard = (a, b) => {
  const A = new Set(a || []);
  const B = new Set(b || []);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const x of A) if (B.has(x)) n++;
  return n / (A.size + B.size - n);
};

/**
 * Ordena candidatos para o jogador.
 * owned: Set de títulos normalizados e appids da biblioteca.
 */
function recommend(candidates, taste, { owned = new Set(), feedback = {}, seen = {}, seed = 1, limit = 12, exclude = new Set() } = {}) {
  const rng = mulberry32(seed);
  const hasTaste = Object.values(taste.vec).some((v) => v > 0);
  const pool = [];
  const titles = new Set();
  for (const c of candidates) {
    if (!c || exclude.has(c.key)) continue;
    const nt = normalizeTitle(c.title);
    if (!nt || titles.has(nt) || owned.has(nt) || (c.appid && owned.has(`app:${c.appid}`))) continue;
    const fb = feedback[c.key];
    if (fb && fb.v === 'dislike') continue;
    titles.add(nt);
    const sim = similarity(c.genres, taste);
    const pop = 1 / (1 + (c.rank || 0) / 10);
    const extra = (c.freeNow ? 0.06 : 0) + (c.discount >= 30 ? 0.03 : 0) + (fb && fb.v === 'like' ? 0.05 : 0);
    const fresh = Math.min(0.18, 0.06 * (seen[c.key] || 0));
    const score = (hasTaste ? 0.62 * sim + 0.26 * pop : 0.85 * pop) + extra + rng() * 0.12 - fresh;
    pool.push({ c, sim, score });
  }
  const picked = [];
  const storeCount = {};
  while (picked.length < limit && pool.length) {
    let bi = 0;
    let bv = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const overlap = picked.reduce((m, q) => Math.max(m, jaccard(p.c.genres, q.c.genres)), 0);
      const v = p.score - 0.12 * overlap - 0.04 * (storeCount[p.c.store] || 0);
      if (v > bv) { bv = v; bi = i; }
    }
    const [p] = pool.splice(bi, 1);
    storeCount[p.c.store] = (storeCount[p.c.store] || 0) + 1;
    picked.push(p);
  }
  return picked.map((p) => ({ ...p.c, match: hasTaste && p.sim > 0 ? Math.min(99, Math.round(52 + 47 * p.sim)) : null, reason: reasonFor(p.c, taste) }));
}

/* ---------- serviço (processo principal) ---------- */
const TTL = 6 * 3600 * 1000;
const INFO_TTL = 30 * 86400e3;
const STEAM_HEADERS = { Accept: 'application/json', Cookie: 'birthtime=470682001; lastagecheckage=1-0-1985; wants_mature_content=1' };

function steamSearchUrl({ filter = 'topsellers', tag = null, count = 30 } = {}) {
  return `https://store.steampowered.com/search/results/?query&start=0&count=${count}&sort_by=_ASC&filter=${filter}&category1=998${tag ? `&tags=${tag}` : ''}&infinite=1&cc=br&l=brazilian`;
}

async function mapLimit(list, n, fn) {
  const out = new Array(list.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(n, list.length) }, async () => {
    while (i < list.length) { const k = i++; out[k] = await fn(list[k], k); }
  });
  await Promise.all(workers);
  return out;
}

/**
 * fetchFn(url, opts) -> Response. store: LibraryStore (guarda cache e preferências).
 */
function createDiscover({ fetchFn, store }) {
  const offline = !fetchFn;
  const entries = offline ? offlineCatalog(store.data) : [];
  const tagsByTitle = new Map(entries.map((x) => [normalizeTitle(x.title), x.genres]));
  const genresOf = (title) => tagsByTitle.get(normalizeTitle(title)) || [];
  const urls = new Map();
  const chatItems = new Map();
  let dialog = null;
  const getJson = (url, headers) => {
    const f = (u, o) => fetchFn(u, { ...o, headers: { ...(o && o.headers), ...(headers || {}) } });
    return fetchJson(f, url, 15000);
  };

  async function appInfo(appid, budget) {
    const cache = store.data.appInfo || (store.data.appInfo = {});
    const c = cache[appid];
    if (c && Date.now() - c.at < (c.fail ? 86400e3 : INFO_TTL)) return c;
    if (budget.left <= 0) return c || null;
    budget.left--;
    try {
      const j = await getJson(`https://store.steampowered.com/api/appdetails?appids=${appid}&cc=br&l=english`, STEAM_HEADERS);
      const d = j && j[appid] && j[appid].success ? j[appid].data : null;
      cache[appid] = d ? { name: d.name, genres: genresFromSteamDetails(d), header: httpsOnly(d.header_image), free: Boolean(d.is_free), at: Date.now() } : { genres: [], fail: true, at: Date.now() };
    } catch {
      cache[appid] = { genres: [], fail: true, at: Date.now() };
    }
    return cache[appid];
  }

  async function steamIdForTitle(title, budget) {
    const cache = store.data.titleApp || (store.data.titleApp = {});
    const k = normalizeTitle(title);
    const c = cache[k];
    if (c && Date.now() - c.at < INFO_TTL) return c.appid || null;
    if (budget.left <= 0) return null;
    budget.left--;
    try {
      const j = await getJson(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(searchQuery(title))}&l=english&cc=US`, STEAM_HEADERS);
      const items = (j && Array.isArray(j.items) ? j.items : []).filter((i) => i && i.id && (!i.type || i.type === 'app'));
      const hit = bestMatch(title, items, (i) => i.name, 0.7);
      cache[k] = { appid: hit ? String(hit.id) : null, at: Date.now() };
    } catch {
      cache[k] = { appid: null, at: Date.now() - INFO_TTL + 86400e3 };
    }
    return cache[k].appid;
  }

  /** Appid da Steam de um jogo da biblioteca (próprio ou da capa achada na Steam). */
  function libraryAppId(g) {
    if (g.store === 'steam') return String(g.storeId);
    const art = (store.data.covers || {})[g.id];
    const m = art && /\/apps\/(\d+)\//.exec(art.cover || '');
    return m ? m[1] : null;
  }

  async function refreshSources(genres, force) {
    const cache = store.data.discoverCache || {};
    const errors = {};
    const stale = (k) => force || !cache[k] || Date.now() - cache[k].at > TTL;
    const run = async (k, store_, fn) => {
      if (!stale(k)) return;
      try {
        cache[k] = { at: Date.now(), items: await fn() };
      } catch (e) {
        errors[store_] = String((e && e.message) || e);
        if (cache[k]) cache[k].at = Date.now() - TTL + 600e3; // tenta de novo em 10 minutos
      }
    };
    const tags = genres.map((id) => GENRES.find((g) => g.id === id)).filter(Boolean).slice(0, 5);
    await Promise.all([
      run('steam:top', 'steam', async () => parseSteamSearch(await getJson(steamSearchUrl({ filter: 'topsellers' }), STEAM_HEADERS), { list: 'top' })),
      run('steam:new', 'steam', async () => parseSteamSearch(await getJson(steamSearchUrl({ filter: 'popularnew', count: 20 }), STEAM_HEADERS), { list: 'new' })),
      ...tags.map((g) => run(`steam:tag:${g.id}`, 'steam', async () => parseSteamSearch(await getJson(steamSearchUrl({ filter: 'topsellers', tag: g.tag, count: 20 }), STEAM_HEADERS), { list: g.id }))),
      run('gog', 'gog', async () => parseGogCatalog(await getJson('https://catalog.gog.com/v1/catalog?limit=40&order=desc:trending&productType=in:game,pack&page=1&countryCode=BR&locale=en-US&currencyCode=BRL'))),
      run('epic', 'epic', async () => parseEpicFree(await getJson('https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions?locale=pt-BR&country=BR&allowCountries=BR'))),
    ]);
    // tira do cache os gêneros que não estão mais escolhidos
    for (const k of Object.keys(cache)) if (k.startsWith('steam:tag:') && !tags.some((g) => k === `steam:tag:${g.id}`)) delete cache[k];
    store.data.discoverCache = cache;
    return errors;
  }

  async function battlenetArt(budget) {
    const art = store.data.discoverArt || (store.data.discoverArt = {});
    for (const b of BATTLENET_CATALOG) {
      if (art[b.id] && Date.now() - art[b.id].at < INFO_TTL) continue;
      if (budget.left <= 0) break;
      const appid = await steamIdForTitle(b.title, budget);
      if (appid) { art[b.id] = { appid, images: steamImages(appid), at: Date.now() }; continue; }
      const w = await wikipediaCover((u, o) => fetchFn(u, o), { title: b.title, wikiTitle: b.wiki }).catch(() => null);
      art[b.id] = { appid: null, images: w ? [w.cover] : [], at: Date.now() };
    }
    return art;
  }

  async function prefsKey() {
    return store.data.session || '_';
  }

  /**
   * Monta a tela Descobrir. force: busca tudo de novo nas lojas.
   * reshuffle: gera um sorteio novo (botão "Atualizar sugestões").
   */
  async function get({ force = false, reshuffle = false } = {}) {
    const key = await prefsKey();
    const allPrefs = store.data.discoverPrefs || (store.data.discoverPrefs = {});
    const prefs = allPrefs[key] || (allPrefs[key] = { genres: [], feedback: {}, seen: {}, seed: 1 });
    if (reshuffle || !prefs.seed) prefs.seed = (Date.now() % 2147483647) || 7;
    const errors = offline ? {} : await refreshSources(prefs.genres, force);
    const budget = { left: force ? 60 : 40 };

    // gêneros da biblioteca
    const games = Object.values(store.data.games || {}).filter((g) => !store.data.user?.[g.id]?.hidden);
    const ranked = games.map((g) => ({ g, p: store.playInfo(g), u: (store.data.user || {})[g.id] || {} }))
      .sort((a, b) => (b.p.minutes - a.p.minutes) || ((b.p.lastPlayed || 0) - (a.p.lastPlayed || 0)));
    const libIds = ranked.map(({ g }) => libraryAppId(g));
    if (!offline) await mapLimit(ranked, 4, async ({ g }, i) => {
      let id = libIds[i];
      if (!id && g.store !== 'steam') id = libIds[i] = await steamIdForTitle(g.title, budget);
      if (id) await appInfo(id, budget);
    });
    const info = store.data.appInfo || {};
    const favoriteId = store.profile?.().favoriteGameId;
    const library = ranked.map(({ g, p, u }, i) => ({ title: g.title, genres: info[libIds[i]]?.genres || genresOf(g.title), minutes: p.minutes, favorite: Boolean(u.favorite) || g.id === favoriteId, lastPlayed: p.lastPlayed }));
    const taste = buildTaste(library, prefs);

    const owned = new Set(games.map((g) => normalizeTitle(g.title)));
    for (const id of libIds) if (id) owned.add(`app:${id}`);

    // candidatos
    const cache = store.data.discoverCache || {};
    const items = (k) => (cache[k] && cache[k].items) || [];
    const catalog = entries;
    const art = offline ? {} : await battlenetArt(budget);
    const steamTop = items('steam:top');
    const steamNew = items('steam:new');
    const byTag = prefs.genres.map((id) => ({ id, items: offline ? catalog.filter((c) => c.genres.includes(id)) : items(`steam:tag:${id}`) }));
    const gog = items('gog');
    const epic = items('epic');
    const bnet = battlenetItems(art);
    // a Epic não diz o gênero: pergunta à Steam pelo nome do jogo
    if (!offline) await mapLimit(epic, 3, async (e) => {
      if (e.genres.length) return;
      const id = await steamIdForTitle(e.title, budget);
      const inf = id ? await appInfo(id, budget) : null;
      if (inf && inf.genres) e.genres = inf.genres;
      if (id) e.appid = id;
    });
    store.save();

    const all = offline ? catalog : [...steamTop, ...byTag.flatMap((t) => t.items), ...steamNew, ...gog, ...epic, ...bnet];
    urls.clear();
    for (const c of all) urls.set(c.key, c.url);

    const ctx = { owned, feedback: prefs.feedback, seen: prefs.seen || {}, seed: prefs.seed };
    const forYou = recommend(all, taste, { ...ctx, limit: 12 });
    const shown = new Set(forYou.map((x) => x.key));
    const byGenre = byTag.filter((t) => t.items.length).slice(0, 3).map((t) => {
      const pool = all.filter((c) => c.genres.includes(t.id));
      const opts = { ...ctx, seed: prefs.seed + t.id.length, limit: 10 };
      let list = recommend(pool, taste, { ...opts, exclude: shown });
      // poucos jogos novos: repete os de "Para você" em vez de deixar a linha vazia
      if (list.length < 4) list = recommend(pool, taste, opts);
      return { genre: { id: t.id, name: GENRE_NAME[t.id] }, items: list };
    }).filter((s) => s.items.length);
    // "visto" pesa um pouco a cada vez, para o "Atualizar" trazer coisas novas
    if (reshuffle || force) {
      const seen = prefs.seen || {};
      for (const x of forYou) seen[x.key] = (seen[x.key] || 0) + 1;
      const keys = Object.keys(seen);
      if (keys.length > 400) for (const k of keys.slice(0, keys.length - 400)) delete seen[k];
      prefs.seen = seen;
    }
    store.save();

    const fb = prefs.feedback || {};
    const pub = (c) => publicItem(c, owned, fb);
    const visible = (list) => list.filter((c) => !(fb[c.key] && fb[c.key].v === 'dislike'));
    const tasteTop = Object.entries(taste.vec).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => GENRE_NAME[k]);
    return {
      updatedAt: Math.max(0, ...Object.values(cache).map((c) => (c && c.at) || 0)) || null,
      genres: GENRES.map((g) => ({ id: g.id, name: g.name })),
      chosen: prefs.genres,
      tasteTop,
      libraryKnown: library.filter((l) => l.genres.length).length,
      forYou: forYou.map((c) => pub(c)),
      byGenre: byGenre.map((s) => ({ genre: s.genre, items: s.items.map((c) => pub(c)) })),
      sections: offline ? [] : [
        { id: 'steam', store: 'steam', title: 'Mais vendidos na Steam', items: visible(steamTop).slice(0, 18).map((c) => pub(c)), error: !steamTop.length ? errors.steam || null : null },
        { id: 'steamNew', store: 'steam', title: 'Lançamentos em alta na Steam', items: visible(steamNew).slice(0, 14).map((c) => pub(c)), error: !steamNew.length ? errors.steam || null : null },
        { id: 'epic', store: 'epic', title: 'Grátis na Epic Games', items: visible(epic).map((c) => pub(c)), error: !epic.length ? errors.epic || null : null },
        { id: 'gog', store: 'gog', title: 'Em alta na GOG', items: visible(gog).slice(0, 18).map((c) => pub(c)), error: !gog.length ? errors.gog || null : null },
        { id: 'battlenet', store: 'battlenet', title: 'Catálogo da Battle.net', items: visible(bnet).map((c) => pub(c)), error: null },
      ],
      errors,
    };
  }

  function setGenres(list) {
    const key = store.data.session || '_';
    const allPrefs = store.data.discoverPrefs || (store.data.discoverPrefs = {});
    const prefs = allPrefs[key] || (allPrefs[key] = { genres: [], feedback: {}, seen: {}, seed: 1 });
    prefs.genres = uniq((Array.isArray(list) ? list : []).filter((g) => GENRE_IDS.includes(g))).slice(0, 8);
    store.save();
    return prefs.genres;
  }

  function setFeedback(key, v) {
    if (typeof key !== 'string' || key.length > 200) return false;
    const k = store.data.session || '_';
    const allPrefs = store.data.discoverPrefs || (store.data.discoverPrefs = {});
    const prefs = allPrefs[k] || (allPrefs[k] = { genres: [], feedback: {}, seen: {}, seed: 1 });
    const cache = store.data.discoverCache || {};
    const all = [...Object.values(cache).flatMap((c) => (c && c.items) || []), ...battlenetItems()];
    const item = chatItems.get(key) || entries.find((c) => c.key === key) || all.find((c) => c.key === key);
    if (v === 'like' || v === 'dislike') prefs.feedback[key] = { v, genres: item ? item.genres : [], at: Date.now() };
    else delete prefs.feedback[key];
    store.save();
    return true;
  }

  /** Endereço da loja de um item mostrado (a interface só manda a chave). */
  function urlFor(key) {
    if (offline) return null;
    const u = chatItems.get(key)?.url || urls.get(key) || ((battlenetItems().find((b) => b.key === key) || {}).url);
    return httpsOnly(u) || null;
  }

  function clearChat() {
    dialog = null;
    chatItems.clear();
  }

  // Apenas a consulta em andamento pode alterar o histórico da sessão.
  async function chat(input, mode) {
    const session = store.data.session || '_';
    if (!dialog || dialog.session !== session) {
      clearChat();
      dialog = { session, last: [], shown: new Set() };
    }
    const turn = dialog;
    const valid = () => turn === dialog && (store.data.session || '_') === session;
    const respond = (text, items = []) => ({ text, items });
    const title = typeof input === 'string' ? input.trim().slice(0, 80) : '';
    if (mode === 'title' && !normalizeTitle(title)) return respond('Digite o nome do jogo.');
    if (mode !== 'title' && typeof input === 'string') {
      input = input.replace(/^\s*selene[\s,!:.-]+/i, '');
      if (turn.offer && /^(sim|quero|pode ser|claro|manda|aceito)[.! ]*$/i.test(input.trim())) input = turn.offer;
      turn.offer = '';
    }
    const social = mode === 'title' ? null : converse(input, turn, store);
    if (social) return social;
    turn.topic = 'catalog';
    const q = mode === 'title' && title ? { title } : interpret(input, GENRES, turn.query);
    if (q.reply) return respond(`Mortal, ${q.reply[0].toLowerCase()}${q.reply.slice(1)}`);
    if (q.explain) {
      if (!turn.last.length) return respond('Uso os gêneros que você escolheu, seus favoritos, horas de jogo e curtidas. Peça uma sugestão e posso explicar a seleção.');
      return respond(turn.last.map((c) => `${c.title} — ${[c.reason, ...c.genres].filter(Boolean).join(' · ') || STORE_NAMES[c.store]}`).join('\n'));
    }

    const prefs = store.data.discoverPrefs?.[session] || {};
    const feedback = prefs.feedback || {};
    const owned = new Set();
    const favoriteId = store.profile?.().favoriteGameId;
    const library = Object.values(store.data.games || {}).filter((g) => !store.data.user?.[g.id]?.hidden).map((g) => {
      const id = libraryAppId(g) || store.data.titleApp?.[normalizeTitle(g.title)]?.appid;
      owned.add(normalizeTitle(g.title));
      if (id) owned.add(`app:${id}`);
      const p = store.playInfo(g);
      return { title: g.title, genres: store.data.appInfo?.[id]?.genres || genresOf(g.title), minutes: p.minutes,
        favorite: Boolean(store.data.user?.[g.id]?.favorite) || g.id === favoriteId, lastPlayed: p.lastPlayed };
    });
    const cached = Object.values(store.data.discoverCache || {}).flatMap((c) => c?.items || []);
    if (offline && (q.sale || q.max != null)) return respond('Não consulto preços nem ofertas. Posso procurar jogos gratuitos ou filtrar por gênero, mortal.');
    const pool = offline ? entries : [...cached, ...battlenetItems(store.data.discoverArt)];
    let unavailable = false;
    const lookup = async (url, parse, headers) => {
      if (offline) return [];
      try { return parse(await getJson(url, headers)); }
      catch { unavailable = true; return []; }
    };
    const steam = (term, tags = [], reference = false) => {
      const url = new URL(steamSearchUrl({ filter: '', count: 48 }));
      if (term) url.searchParams.set('term', term);
      if (tags.length) url.searchParams.set('tags', tags.map((x) => GENRES.find((g) => g.id === x).tag).join(','));
      if (q.free && !reference) url.searchParams.set('maxprice', 'free');
      if (q.sale && !reference) url.searchParams.set('specials', '1');
      return lookup(url.href, parseSteamSearch, STEAM_HEADERS);
    };
    if (q.similar && !q.related) {
      const title = normalizeTitle(q.similar);
      const refs = [...await steam(q.similar, [], true), ...pool, ...library];
      if (!valid()) return respond('');
      const ref = refs.find((x) => normalizeTitle(x.title) === title && x.genres.length);
      if (!ref) return respond('Não identifiquei os gêneros desse título. Tente o nome completo ou me diga o estilo que procura.');
      q.related = ref.genres.slice(0, 4);
    }
    const tags = q.genres?.length ? q.genres : (q.related || []).slice(0, 1);
    const [steamHits, gogHits] = await Promise.all([
      !q.store || q.store === 'steam' ? steam(q.title, tags) : [],
      q.title && (!q.store || q.store === 'gog') ? lookup(`https://catalog.gog.com/v1/catalog?limit=20&productType=in:game,pack&page=1&countryCode=BR&locale=en-US&currencyCode=BRL&query=${encodeURIComponent(q.title)}`, parseGogCatalog) : [],
    ]);
    if (!valid()) return respond('');
    if (!q.more) turn.shown.clear();
    turn.query = q;
    const unique = new Map();
    for (const c of [...steamHits, ...gogHits, ...pool]) {
      if (!unique.has(c.key) && matches(c, q) && !turn.shown.has(normalizeTitle(c.title))) unique.set(c.key, c);
    }
    const list = [...unique.values()];
    const taste = buildTaste(library, prefs);
    for (const g of q.related || []) taste.vec[g] = (taste.vec[g] || 0) + 2;
    const exact = (c) => Number(normalizeTitle(c.title) === normalizeTitle(q.title));
    const picks = q.title ? list.sort((a, b) => exact(b) - exact(a)).slice(0, 6)
      : recommend(list, taste, { owned, feedback, limit: 6, seed: prefs.seed, seen: prefs.seen });
    for (const c of picks) {
      if (q.similar) c.reason = `Como ${q.similar} · ${GENRE_NAME[q.related[0]]}`;
      turn.shown.add(normalizeTitle(c.title));
      chatItems.set(c.key, c);
    }
    // Limite proporcional às doze respostas visíveis.
    while (chatItems.size > 120) chatItems.delete(chatItems.keys().next().value);
    const items = picks.map((c) => publicItem(c, owned, feedback));
    turn.last = items;
    const filters = [q.title, q.similar && `parecidos com ${q.similar}`, ...(q.genres || []).map((g) => GENRE_NAME[g]),
      STORE_NAMES[q.store], q.free && 'grátis', q.sale && 'em oferta', q.max != null && `até R$ ${q.max}`].filter(Boolean);
    const detail = filters.length ? ` · ${filters.join(' · ')}` : '';
    const notice = offline ? ' Catálogo offline.' : unavailable ? ' Uma loja não respondeu. Incluí os resultados disponíveis localmente.' : '';
    if (!items.length) return respond(`Nem meus olhos divinos encontraram ${q.more ? 'mais ' : ''}jogos com esses critérios${detail}. Tente outro título ou uma busca mais ampla.${notice}`);
    return respond(`${q.title ? 'Resultados' : q.more ? 'Outra seleção para você, mortal' : 'Minha seleção, mortal'}${detail}.${notice}`, items);
  }

  return { get, setGenres, setFeedback, urlFor, chat, clearChat };
}

module.exports = {
  GENRES, GENRE_IDS, BATTLENET_CATALOG, STORE_NAMES,
  parseSteamSearch, parseGogCatalog, parseEpicFree, genresFromSteamTags, genresFromSteamDetails, genresFromGog,
  buildTaste, recommend, similarity, createDiscover, steamSearchUrl, decodeEntities,
};
