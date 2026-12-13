'use strict';

/**
 * Busca capas para jogos que não trazem arte local.
 * Ordem: arte da própria loja (GOG) > capa da Steam pelo nome do jogo >
 * imagem do artigo na Wikipédia. Se nada servir, a interface usa o ícone
 * do executável do jogo.
 */

const ROMAN = { ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9', x: '10', xi: '11', xii: '12' };

function normalizeTitle(s) {
  return String(s || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[™®©]/g, '')
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((w) => ROMAN[w] || w)
    .join(' ');
}

/**
 * Compara dois títulos. 1 = iguais; entre 0 e 1 quando um é o outro com
 * palavras extras (ex: "Legacy", "Enhanced"). Rejeita sequências: "Hades"
 * nunca casa com "Hades 2".
 */
function titleScore(a, b) {
  const x = normalizeTitle(a);
  const y = normalizeTitle(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  if (!long.startsWith(short + ' ')) return 0;
  const extra = long.slice(short.length + 1);
  if (/^\d/.test(extra)) return 0;
  return short.length / long.length;
}

function bestMatch(title, candidates, getName, min = 0.6) {
  let best = null;
  let bestScore = 0;
  for (const c of candidates) {
    const s = titleScore(title, getName(c));
    if (s > bestScore) { best = c; bestScore = s; }
  }
  return bestScore >= min ? best : null;
}

function searchQuery(title) {
  return String(title).replace(/[™®©]/g, '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
}

async function fetchJson(fetchFn, url, timeoutMs = 12000) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => ctrl && ctrl.abort(), timeoutMs);
  try {
    const res = await fetchFn(url, { headers: { Accept: 'application/json', 'Api-User-Agent': 'Lua-Game-Library/0.3' }, signal: ctrl ? ctrl.signal : undefined });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function steamArt(appid) {
  return {
    cover: `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appid}/library_600x900.jpg`,
    fallbacks: [
      `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/library_600x900.jpg`,
      `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`,
    ],
  };
}

async function steamCover(fetchFn, title) {
  try {
    const j = await fetchJson(fetchFn, `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(searchQuery(title))}&l=english&cc=US`);
    const items = (j && Array.isArray(j.items) ? j.items : []).filter((i) => i && i.id && (!i.type || i.type === 'app'));
    const hit = bestMatch(title, items, (i) => i.name);
    return hit ? { ...steamArt(hit.id), source: 'steam', steamAppId: hit.id } : null;
  } catch {
    return null;
  }
}

async function wikipediaCover(fetchFn, { title, wikiTitle }) {
  const base = 'https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=thumbnail&pithumbsize=600&redirects=1';
  try {
    if (wikiTitle) {
      const j = await fetchJson(fetchFn, `${base}&titles=${encodeURIComponent(wikiTitle)}`);
      const page = Object.values((j && j.query && j.query.pages) || {})[0];
      if (page && page.thumbnail && page.thumbnail.source) return { cover: page.thumbnail.source, fallbacks: [], source: 'wikipedia' };
    }
    const j = await fetchJson(fetchFn, `${base}&generator=search&gsrlimit=5&gsrsearch=${encodeURIComponent(searchQuery(title) + ' video game')}`);
    const pages = Object.values((j && j.query && j.query.pages) || {}).filter((p) => p.thumbnail && p.thumbnail.source);
    const hit = bestMatch(title, pages, (p) => String(p.title).replace(/\s*\((\d{4} )?video game\)$/i, ''), 0.75);
    return hit ? { cover: hit.thumbnail.source, fallbacks: [], source: 'wikipedia' } : null;
  } catch {
    return null;
  }
}

async function gogCover(fetchFn, id) {
  try {
    const j = await fetchJson(fetchFn, `https://api.gog.com/v2/games/${encodeURIComponent(id)}?locale=pt-BR`);
    const href = j && j._links && j._links.boxArtImage && j._links.boxArtImage.href;
    if (href) return { cover: href, fallbacks: [], source: 'gog' };
  } catch { /* tenta a próxima */ }
  try {
    const j = await fetchJson(fetchFn, `https://api.gog.com/products/${encodeURIComponent(id)}`);
    const logo = j && j.images && (j.images.logo2x || j.images.logo);
    if (logo) return { cover: logo.startsWith('//') ? 'https:' + logo : logo, fallbacks: [], source: 'gog' };
  } catch { /* sem capa */ }
  return null;
}

/** Diz se o jogo precisa de uma capa vinda da internet. */
function needsArtwork(game) {
  if (!game || game.store === 'steam') return false;
  if (game.cover && /^https?:/i.test(game.cover)) return false;
  return true; // sem capa, ou só com um logo local quadrado (Xbox)
}

async function resolveArtwork(game, fetchFn) {
  if (game.store === 'gog') {
    const g = await gogCover(fetchFn, game.storeId);
    if (g) return g;
  }
  return (await steamCover(fetchFn, game.title))
    || (await wikipediaCover(fetchFn, { title: game.title, wikiTitle: game.extra && game.extra.wikiTitle }));
}

/**
 * Procura capas para todos os jogos que precisam, um por vez.
 * misses: id -> data da última tentativa sem sucesso (evita repetir toda hora).
 */
async function findMissingCovers(games, fetchFn, { onCover, onMiss, misses = {}, retryAfterMs = 3 * 24 * 3600 * 1000 } = {}) {
  for (const g of games) {
    if (!needsArtwork(g)) continue;
    if (misses[g.id] && Date.now() - misses[g.id] < retryAfterMs) continue;
    const art = await resolveArtwork(g, fetchFn);
    if (art) onCover && onCover(g.id, art);
    else onMiss && onMiss(g.id);
  }
}

module.exports = { findMissingCovers, resolveArtwork, needsArtwork, steamCover, wikipediaCover, gogCover, titleScore, normalizeTitle, bestMatch, fetchJson, searchQuery };
