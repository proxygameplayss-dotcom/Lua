'use strict';
/**
 * Artes personalizadas dos jogos: busca automática de imagens (pôster, banner
 * e fundo) e download seguro de imagens escolhidas pelo jogador.
 */
const { titleScore, bestMatch, fetchJson, searchQuery, wikipediaCover } = require('./covers');

const KINDS = ['poster', 'banner', 'background'];
const MAX_BYTES = 25 * 1024 * 1024;

// Palavras que atrapalham a busca pelo nome do jogo
const NOISE = /\b(launcher|for windows( 10| 11)?|windows (10|11) edition|pc edition|enhanced( edition)?|remastered|definitive edition|game of the year edition|goty( edition)?|deluxe edition|complete edition|ultimate edition|standard edition|legacy|beta|demo|playtest)\b/gi;

/**
 * Variações do nome para a busca. Ex: "Minecraft Launcher" vira
 * ["Minecraft Launcher", "Minecraft", "Minecraft game", "Minecraft video game"].
 */
function coreTitle(title) {
  const base = searchQuery(title).replace(/[:–—-]+\s*$/, '').trim();
  const stripped = base.replace(NOISE, ' ').replace(/\s*[:–—-]\s*$/, '').replace(/\s+/g, ' ').trim();
  return stripped || base;
}

function queryVariants(title) {
  const base = searchQuery(title).replace(/[:–—-]+\s*$/, '').trim();
  const core = coreTitle(title);
  const list = [base, core, `${core} game`, `${core} video game`];
  return [...new Set(list.filter((q) => q && q.length >= 2))];
}

function steamUrls(appid, kind) {
  const a = `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appid}`;
  const b = `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}`;
  if (kind === 'poster') return [`${a}/library_600x900_2x.jpg`, `${b}/library_600x900_2x.jpg`, `${a}/library_600x900.jpg`];
  if (kind === 'banner') return [`${a}/header.jpg`, `${b}/header.jpg`, `${a}/capsule_616x353.jpg`];
  return [`${a}/library_hero.jpg`, `${b}/library_hero.jpg`, `${a}/page_bg_generated_v6b.jpg`];
}

/**
 * Procura imagens para um jogo. Tenta o nome do jogo e variações (com "game",
 * sem "Launcher" etc.) na Steam, na GOG e na Wikipédia e ordena pelas que
 * mais combinam com o nome. Devolve até 12 opções.
 */
async function artCandidates(game, kind, fetchFn) {
  if (!KINDS.includes(kind)) throw new Error('Tipo de arte inválido.');
  const title = game.title || '';
  const variants = queryVariants(title);
  const core = coreTitle(title) || title;
  const out = [];
  const add = (url, source, label, score, fallbacks = []) => {
    if (!url || !/^https:\/\//i.test(url) || out.some((o) => o.url === url)) return;
    out.push({ url, fallbacks, source, label, score });
  };

  // Steam: o próprio jogo, ou a busca pelo nome
  if (game.store === 'steam' && /^\d+$/.test(String(game.storeId))) {
    const [u, ...fb] = steamUrls(game.storeId, kind);
    add(u, 'steam', 'Steam', 1.2, fb);
  }
  const seenApps = new Set();
  for (const q of variants) {
    if (seenApps.size >= 3) break;
    try {
      const j = await fetchJson(fetchFn, `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(q)}&l=english&cc=US`);
      const items = (j && Array.isArray(j.items) ? j.items : []).filter((i) => i && i.id && (!i.type || i.type === 'app'));
      for (const it of items) {
        const sc = Math.max(titleScore(title, it.name), titleScore(core, it.name));
        if (sc < 0.6 || seenApps.has(it.id)) continue;
        seenApps.add(it.id);
        const [u, ...fb] = steamUrls(it.id, kind);
        add(u, 'steam', `Steam: ${it.name}`, sc, fb);
      }
    } catch { /* tenta a próxima variação */ }
  }

  // GOG: capas em pé e deitadas
  try {
    const j = await fetchJson(fetchFn, `https://catalog.gog.com/v1/catalog?limit=6&query=like:${encodeURIComponent(core)}&productType=in:game,pack&countryCode=BR&locale=pt-BR&currencyCode=BRL`);
    const products = (j && Array.isArray(j.products) ? j.products : []).filter((p) => p && p.title);
    for (const p of products) {
      const sc = Math.max(titleScore(title, p.title), titleScore(core, p.title));
      if (sc < 0.6) continue;
      const img = kind === 'poster' ? p.coverVertical : p.coverHorizontal;
      add(img, 'gog', `GOG: ${p.title}`, sc - 0.02);
    }
  } catch { /* sem GOG */ }

  // Wikipédia: costuma ter a capa oficial (boa para pôster)
  if (kind === 'poster' || out.length < 2) {
    for (const q of [title, core].filter((x, i, a) => a.indexOf(x) === i)) {
      const w = await wikipediaCover(fetchFn, { title: q, wikiTitle: (game.extra && game.extra.wikiTitle) || null });
      if (w && w.cover) {
        // a miniatura de 600 px pode virar uma maior
        const big = w.cover.replace(/\/(\d+)px-/, '/1000px-');
        add(big, 'wikipedia', 'Wikipédia', 0.7, big !== w.cover ? [w.cover] : []);
        break;
      }
    }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 12);
}

/** Identifica o formato da imagem pelos primeiros bytes. */
function sniffMime(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.slice(0, 4).toString('ascii') === 'GIF8') return 'image/gif';
  if (buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  if (buf[0] === 0x42 && buf[1] === 0x4d) return 'image/bmp';
  if (buf.slice(4, 12).toString('ascii') === 'ftypavif') return 'image/avif';
  return null;
}

function toDataUrl(buf) {
  const mime = sniffMime(buf);
  if (!mime) throw new Error('O arquivo não é uma imagem (PNG, JPG, WEBP, GIF, BMP ou AVIF).');
  if (buf.length > MAX_BYTES) throw new Error('A imagem passa de 25 MB. Escolha uma menor.');
  return `data:${mime};base64,${buf.toString('base64')}`;
}

/**
 * Baixa uma imagem escolhida pelo jogador (link https ou data:) e devolve
 * como data URL, para o editor poder recortar sem restrições do navegador.
 */
async function fetchImage(url, fetchFn, timeoutMs = 20000) {
  const u = String(url || '').trim();
  const data = /^data:image\/[\w+.-]+;base64,([A-Za-z0-9+/=\s]+)$/i.exec(u);
  if (data) return toDataUrl(Buffer.from(data[1].replace(/\s+/g, ''), 'base64'));
  if (!/^https:\/\//i.test(u)) throw new Error('Use um link de imagem que comece com https://');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchFn(u, { signal: ctrl.signal, headers: { Accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8' } });
    if (!res.ok) throw new Error(`Não foi possível baixar a imagem (HTTP ${res.status}).`);
    const len = Number(res.headers && res.headers.get ? res.headers.get('content-length') : 0);
    if (len > MAX_BYTES) throw new Error('A imagem passa de 25 MB. Escolha uma menor.');
    return toDataUrl(Buffer.from(await res.arrayBuffer()));
  } catch (e) {
    if (e && e.name === 'AbortError') throw new Error('A imagem demorou demais para baixar.');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/** Endereço da busca no Google Imagens para o tipo de arte. */
function googleImagesUrl(title, kind) {
  const core = coreTitle(title) || title;
  const extra = kind === 'poster' ? 'game cover art' : kind === 'banner' ? 'game banner' : 'game wallpaper 4k';
  return `https://www.google.com/search?tbm=isch&hl=pt-BR&q=${encodeURIComponent(`${core} ${extra}`)}`;
}

module.exports = { KINDS, coreTitle, queryVariants, artCandidates, sniffMime, toDataUrl, fetchImage, googleImagesUrl, steamUrls };
