'use strict';
/**
 * Artes personalizadas dos jogos: busca automática de imagens (pôster, banner
 * e fundo) e download seguro de imagens escolhidas pelo jogador.
 */
const { titleScore, normalizeTitle, fetchJson, searchQuery } = require('./covers');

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
  const core = coreTitle(title).replace(/^GTA\b/i, 'Grand Theft Auto').replace(/^RDR\b/i, 'Red Dead Redemption');
  const out = [];
  const add = (url, source, label, score, fallbacks = []) => {
    if (!/^https:\/\//i.test(url || '') || out.some((o) => o.url === url)) return;
    out.push({ url, fallbacks: [...new Set(fallbacks.filter((f) => f && f !== url))], source, label, score });
  };
  const key = normalizeTitle(core);
  const seen = new Set();
  const addSteam = (id, name, score, capsule) => {
    if (!/^\d+$/.test(id) || seen.has(String(id))) return;
    seen.add(String(id));
    const urls = steamUrls(id, kind);
    if (kind === 'poster') urls.unshift(urls.pop());
    if (capsule && /^https:\/\/[\w.-]+\.steamstatic\.com\//.test(capsule)) {
      const header = capsule.replace(/capsule_\d+x\d+\.\w+/, 'header.jpg');
      if (kind === 'banner') urls.unshift(header);
      else urls.push(header);
    }
    urls.push(...steamUrls(id, 'banner'));
    add(urls[0], 'Steam', `Steam · ${name}`, score, urls.slice(1));
  };
  if (game.store === 'steam') addSteam(game.storeId, title, 1.2);
  const scoreOf = (name) => Math.max(titleScore(title, name), titleScore(core, name), titleScore(core, coreTitle(name)));
  const query = encodeURIComponent(core);
  const json = (url) => fetchJson(fetchFn, url, 5500);
  const tasks = [];
  const product = /productId\/([a-z0-9]{12})/i.exec(game.extra?.storeUrl || '')?.[1] ||
    (key === 'minecraft' && '9NBLGGH2JHXJ');
  if (product) {
    tasks.push(json(`https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds=${product}&market=US&languages=en-us`).then((j) => {
      const p = j.Products?.[0]?.LocalizedProperties?.[0];
      const priorities = kind === 'poster' ? ['Poster', 'BoxArt', 'BrandedKeyArt'] :
        kind === 'banner' ? ['TitledHeroArt', 'Hero', 'SuperHeroArt'] : ['SuperHeroArt', 'Hero', 'Screenshot'];
      for (const [i, purpose] of priorities.entries()) {
        for (const im of (p?.Images || []).filter((x) => x.ImagePurpose === purpose).slice(0, 2)) {
          add(im.Uri.replace(/^\/\//, 'https://'), 'Xbox', `Microsoft Store · ${p.ProductTitle}`, 1.3 - i * 0.04);
        }
      }
    }));
  }
  for (const term of new Set([core, searchQuery(title)])) {
    if (!term) continue;
    tasks.push(json(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&l=english&cc=US`).then((j) => {
      for (const it of j.items || []) {
        const score = scoreOf(it.name);
        if (score >= 0.6 && (!it.type || it.type === 'app')) addSteam(it.id, it.name, score, it.tiny_image);
      }
    }));
  }
  tasks.push(json(`https://catalog.gog.com/v1/catalog?limit=8&query=${query}&productType=in:game,pack&countryCode=BR&locale=en-US&currencyCode=BRL`).then((j) => {
    for (const p of j.products || []) {
      const score = scoreOf(p.title);
      if (score < 0.6) continue;
      const images = [p.coverVertical, p.coverHorizontal].filter(Boolean);
      if (kind !== 'poster') images.reverse();
      add(images[0], 'GOG', `GOG · ${p.title}`, score - 0.02, images.slice(1));
    }
  }));
  const blizzard = {
    'warcraft 3': 'warcraft3.blizzard.com', 'warcraft 3 reforged': 'warcraft3.blizzard.com',
    'world of warcraft': 'worldofwarcraft.blizzard.com', 'diablo 4': 'diablo4.blizzard.com',
    'starcraft 2': 'starcraft2.blizzard.com', 'overwatch 2': 'overwatch.blizzard.com',
  };
  if (Object.hasOwn(blizzard, key)) {
    tasks.push(fetchFn(`https://${blizzard[key]}/pt-br/`, { signal: AbortSignal.timeout(6000) }).then(async (r) => {
      if (!r.ok) throw Error('Blizzard indisponível');
      const image = /<meta[^>]+property=["']og:image["'][^>]+content=["'](https:[^"']+)/i.exec(await r.text())?.[1];
      if (image && /(^|\.)(blizzard\.com|akamaized\.net|battle\.net|blz-contentstack\.com)$/i.test(new URL(image).hostname)) {
        add(image, 'Blizzard', title, kind === 'poster' ? 0.61 : 1.1);
      }
    }));
  }
  const wikiTitle = game.extra?.wikiTitle || (key === 'warcraft 3' ? 'Warcraft III: Reign of Chaos' : core);
  tasks.push(json(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle.replace(/ /g, '_'))}`).then((page) => {
    if (page.type === 'standard' && /game|interactive|visual novel/i.test(page.description || page.extract || '')) {
      add(page.originalimage?.source || page.thumbnail?.source, 'Wikipédia', wikiTitle, 0.72, [page.thumbnail?.source]);
    }
  }));
  // Uma fonte indisponível não invalida os resultados das demais.
  const status = await Promise.allSettled(tasks);
  for (const u of [game.cover, ...(game.coverFallbacks || [])]) add(u, 'Biblioteca', title, 0.45);
  if (!out.length && status.every((r) => r.status === 'rejected')) {
    throw new Error('As lojas não responderam. Confira a conexão e tente de novo.');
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
