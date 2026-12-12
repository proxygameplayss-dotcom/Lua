'use strict';

/** Busca capas que não existem localmente (por enquanto, jogos da GOG pela API pública). */
async function fetchJson(fetchFn, url) {
  const res = await fetchFn(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}

async function gogCover(fetchFn, id) {
  try {
    const j = await fetchJson(fetchFn, `https://api.gog.com/v2/games/${encodeURIComponent(id)}?locale=pt-BR`);
    const href = j && j._links && j._links.boxArtImage && j._links.boxArtImage.href;
    if (href) return href;
  } catch { /* tenta a próxima */ }
  try {
    const j = await fetchJson(fetchFn, `https://api.gog.com/products/${encodeURIComponent(id)}`);
    const logo = j && j.images && (j.images.logo2x || j.images.logo);
    if (logo) return logo.startsWith('//') ? 'https:' + logo : logo;
  } catch { /* sem capa */ }
  return null;
}

async function findMissingCovers(games, fetchFn, onCover) {
  for (const g of games) {
    if (g.cover || g.store !== 'gog') continue;
    const url = await gogCover(fetchFn, g.storeId);
    if (url) onCover(g.id, url);
  }
}

module.exports = { findMissingCovers, gogCover };
