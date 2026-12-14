'use strict';
// Recomendações locais com base nas preferências da conta.

const DI = {
  heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.3C1 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1C21 4.5 23 8.4 21.6 11.7 19.5 16.4 12 21 12 21Z"/></svg>',
  heartO: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.3C1 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1C21 4.5 23 8.4 21.6 11.7 19.5 16.4 12 21 12 21Zm0-2.4c2.2-1.5 6.2-4.6 7.7-7.7.9-2.1-.3-4.4-2.4-4.4-1.4 0-2.4.8-3.8 2.4L12 10.6 10.5 8.9C9.1 7.3 8.1 6.5 6.7 6.5c-2.1 0-3.3 2.3-2.4 4.4 1.5 3.1 5.5 6.2 7.7 7.7Z"/></svg>',
  nope: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm-5.6 5.8A8 8 0 0 0 16.2 18.6L5.4 7.8Zm1.4-1.4 10.8 10.8A8 8 0 0 0 7.8 6.4Z"/></svg>',
  refresh: '<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 0 1 7.75 6h-2.1A6 6 0 1 0 18 14h2.03A8 8 0 1 1 12 4Zm5-1 4 4-4 4V3Z"/></svg>',
  brain: '<svg viewBox="0 0 24 24"><path d="M12 2c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Zm6 11c.3 2.5 1.3 3.5 3.8 3.8-2.5.3-3.5 1.3-3.8 3.8-.3-2.5-1.3-3.5-3.8-3.8 2.5-.3 3.5-1.3 3.8-3.8Z"/></svg>',
  ext: '<svg viewBox="0 0 24 24"><path d="M14 3h7v7h-2V6.4l-9.3 9.3-1.4-1.4L17.6 5H14V3ZM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/></svg>',
  wifi: '<svg viewBox="0 0 24 24"><path d="M12 18.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM2 8.8a14.5 14.5 0 0 1 20 0l-1.4 1.5a12.5 12.5 0 0 0-17.2 0L2 8.8Zm3.5 3.5a9.5 9.5 0 0 1 13 0l-1.4 1.4a7.5 7.5 0 0 0-10.2 0l-1.4-1.4Zm3.5 3.5a4.5 4.5 0 0 1 6 0l-1.4 1.4a2.5 2.5 0 0 0-3.2 0L9 15.8Z"/></svg>',
};

const disc = { generation: 0, data: null, loading: false, refreshing: false, genreTimer: null };

function renderDiscover(view) {
  if (!disc.data && !disc.loading) loadDiscover({});
  view.innerHTML = discoverHtml();
  setBgArt(null);
}

function rerenderDiscover() {
  if (state.section !== 'discover') return;
  const view = $('#view');
  const y = view.scrollTop;
  view.innerHTML = discoverHtml();
  view.scrollTop = y;
}

async function loadDiscover({ force = false, reshuffle = false } = {}) {
  const generation = ++disc.generation;
  disc.loading = true;
  disc.refreshing = force || reshuffle;
  rerenderDiscover();
  const d = await call(() => api.getDiscover({ force, reshuffle }));
  if (generation !== disc.generation) return;
  disc.loading = false;
  disc.refreshing = false;
  if (d) disc.data = d;
  rerenderDiscover();
  if (d && (force || reshuffle)) { sfx('success'); toast('Sugestões atualizadas.'); }
}

const fmtDay = (ts) => new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

function artHtml(item, cls = '') {
  const imgs = (item.images || []).filter(Boolean);
  if (item.offline) {
    const hue = hash(item.title) % 360;
    return `<div class="art-ph local-art" style="--h:${hue};--angle:${hue % 50 - 25}deg"><span>${esc(item.title)}</span></div>`;
  }
  if (!imgs.length) return `<div class="art-ph ${cls}">${esc(item.title)}</div>`;
  return `<img class="${cls}" loading="lazy" decoding="async" alt="" src="${esc(imgs[0])}" data-fallbacks="${esc(JSON.stringify(imgs.slice(1)))}" data-ph="${esc(item.title)}"/>`;
}

function priceTag(item) {
  if (item.store === 'epic' && item.freeNow) return `<span class="d-tag free">Grátis${item.freeUntil ? ` até ${fmtDay(item.freeUntil)}` : ''}</span>`;
  if (item.store === 'epic' && item.freeFrom) return `<span class="d-tag soon">Grátis a partir de ${fmtDay(item.freeFrom)}</span>`;
  if (item.free) return '<span class="d-tag free">Gratuito</span>';
  if (item.discount) return `<span class="d-tag sale">-${item.discount}%</span>${item.price ? `<span class="d-price">${esc(item.price)}</span>` : ''}`;
  return item.price ? `<span class="d-price">${esc(item.price)}</span>` : '';
}

function dCard(item, { wide = false } = {}) {
  const st = STORES[item.store] || { name: item.store, color: 'var(--muted)' };
  return `<div class="d-card ${wide ? 'wide' : ''}" data-dkey="${esc(item.key)}" title="Procurar jogos parecidos" tabindex="0">
    <div class="d-art">${artHtml(item)}
      <span class="d-store" style="color:${st.color}">${window.LuaStoreIcons.icon(item.store)}<span>${esc(st.name)}</span></span>
      ${item.match ? `<span class="d-match" title="Compatível com o seu gosto">${item.match}%</span>` : ''}
      ${item.owned ? '<span class="d-owned">Na biblioteca</span>' : ''}
    </div>
    <div class="d-info">
      <b class="d-title">${esc(item.title)}</b>
      <small class="d-why">${esc(item.reason || item.genres.join(' · '))}</small>
      <div class="d-foot"><span class="d-prices">${priceTag(item)}</span>
        <span class="d-acts"><button class="icon-btn ${item.liked ? 'on' : ''}" data-dlike="${esc(item.key)}" title="${item.liked ? 'Tirar o curti' : 'Curti: mais jogos assim'}">${item.liked ? DI.heart : DI.heartO}</button>
        <button class="icon-btn" data-dnope="${esc(item.key)}" title="Não curti: esconder e sugerir menos assim">${DI.nope}</button></span></div>
    </div></div>`;
}

function dHero(item) {
  const st = STORES[item.store] || { name: item.store, color: 'var(--muted)' };
  const bg = (item.images || [])[0];
  return `<div class="d-hero" data-dkey="${esc(item.key)}">
    <div class="d-hero-bg" ${bg ? `style="background-image:url('${esc(bg)}')"` : ''}></div>
    <div class="d-hero-art">${artHtml(item)}</div>
    <div class="d-hero-info">
      <div class="hero-kicker">${DI.brain} Sugestão de Selene</div>
      <div class="d-hero-title">${esc(item.title)}</div>
      <div class="d-hero-why">${esc(item.reason)}</div>
      <div class="d-hero-meta"><span class="store-tag"><span class="store-ic" style="color:${st.color}">${window.LuaStoreIcons.icon(item.store)}</span>${esc(st.name)}</span>${item.genres.map((g) => `<span class="pill">${esc(g)}</span>`).join('')}${item.match ? `<span class="pill accent">${item.match}% compatível</span>` : ''}${priceTag(item)}</div>
      <div class="hero-actions"><button class="btn primary" data-dopen="${esc(item.key)}">${DI.ext} Jogos parecidos</button>
        <button class="btn ${item.liked ? 'on' : ''}" data-dlike="${esc(item.key)}">${item.liked ? DI.heart : DI.heartO} Curti</button>
        <button class="btn ghost" data-dnope="${esc(item.key)}">${DI.nope} Não curti</button></div>
    </div></div>`;
}

function dRow(id, title, items, { icon = '', error = null, note = '' } = {}) {
  const body = items.length ? `<div class="shelf-row d-row" id="shelf-${id}">${items.map((x) => dCard(x)).join('')}</div>`
    : `<div class="d-empty">${error ? `${DI.wifi} Não foi possível falar com a loja agora. Tente "Atualizar sugestões" daqui a pouco.` : 'Nada por aqui no momento.'}</div>`;
  return `<section class="shelf"><div class="shelf-head"><h2>${icon}${esc(title)}${items.length ? `<span>${items.length}</span>` : ''}</h2>${note ? `<span class="d-note">${esc(note)}</span>` : ''}
    ${items.length > 3 ? `<div class="shelf-nav"><button class="icon-btn" data-shelf="${id}" data-dir="-1" title="Voltar">${ICONS.chevL}</button><button class="icon-btn" data-shelf="${id}" data-dir="1" title="Avançar">${ICONS.chevR}</button></div>` : ''}</div>${body}</section>`;
}

function discoverHtml() {
  const d = disc.data;
  const busy = disc.loading;
  const head = `<div class="view-head"><h1>Descobrir</h1><span class="sub">Catálogo offline</span>
    <div class="chips"><button class="btn primary ${disc.refreshing ? 'scanning' : ''}" data-drefresh ${busy ? 'disabled' : ''}>${DI.refresh}<span>${disc.refreshing ? 'Atualizando…' : 'Atualizar sugestões'}</span></button></div></div>`;
  const chosen = new Set((d && d.chosen) || []);
  const genres = ((d && d.genres) || []).map((g) => `<button class="g-chip ${chosen.has(g.id) ? 'on' : ''}" data-genre="${g.id}">${esc(g.name)}</button>`).join('');
  const known = d ? d.libraryKnown : 0;
  const taste = d && d.tasteTop && d.tasteTop.length ? `<div class="ai-taste">Seu gosto agora: ${d.tasteTop.map((t) => `<span class="pill accent">${esc(t)}</span>`).join('')}</div>` : '';
  const ai = `<div class="ai-card"><div class="ai-ic">${DI.brain}</div><div class="grow">
      <b>Sugestões de Selene</b>
      <span>Aprendo com ${known ? `${known} ${known === 1 ? 'jogo' : 'jogos'} da sua biblioteca` : 'a sua biblioteca'}, seus favoritos, gêneros e curtidas. Posso buscar títulos e sugerir jogos parecidos.</span>
      ${taste}</div><button class="btn primary" data-chat="open">Conversar com Selene</button></div>
    <div class="panel g-panel"><h3><span class="grow">Gêneros que você curte</span>${chosen.size ? `<button class="link-btn" data-genre-clear style="text-transform:none;letter-spacing:0">Limpar</button>` : ''}</h3>
      <div class="g-chips">${genres || '<span class="note" style="padding:0">Carregando gêneros…</span>'}</div>
      <div class="note">${chosen.size ? 'Os gêneros escolhidos pesam mais nas sugestões e ganham uma seção só deles.' : 'Escolha um ou mais gêneros para receber jogos desses estilos.'}</div></div>`;

  if (!d) {
    const sk = Array.from({ length: 6 }, () => '<div class="d-card sk"><div class="d-art"></div><div class="d-info"><i></i><i></i></div></div>').join('');
    return head + ai + `<section class="shelf"><div class="shelf-head"><h2>Para você</h2></div><div class="d-grid skeleton">${sk}</div></section>`;
  }

  const fy = d.forYou || [];
  let html = head + ai;
  if (fy.length) {
    html += `<section class="shelf"><div class="shelf-head"><h2>${DI.brain}Para você<span>${fy.length}</span></h2></div>${dHero(fy[0])}<div class="d-grid">${fy.slice(1).map((x) => dCard(x)).join('')}</div></section>`;
  } else {
    html += `<div class="d-empty big">Ainda sem sugestões. Escolha outros gêneros e atualize a seleção.</div>`;
  }
  for (const g of d.byGenre || []) html += dRow(`g-${g.genre.id}`, `Para quem curte ${g.genre.name}`, g.items, { icon: ICONS.sparkle });
  for (const s of d.sections || []) {
    const st = STORES[s.store] || {};
    const note = s.id === 'battlenet' ? 'A Battle.net não divulga lista de populares; estes são os jogos do catálogo dela.' : s.id === 'epic' ? 'Os jogos grátis da semana e os próximos.' : '';
    html += dRow(s.id, s.title, s.items, { icon: `<span class="store-ic" style="color:${st.color}">${window.LuaStoreIcons.icon(s.store)}</span>`, error: s.error, note });
  }
  html += '<div class="credits">Selecione um jogo para encontrar títulos parecidos com a Selene. A disponibilidade pode mudar nas lojas.</div>';
  return html;
}

function resetDiscovery() {
  clearTimeout(disc.genreTimer);
  disc.generation++;
  disc.data = null;
  disc.loading = disc.refreshing = false;
  chatState = newChat();
  if ($('#modal .lua-chat')) { closeModal(); $('#modal').replaceChildren(); }
}

function findDiscoverItem(key) {
  for (const turn of chatState.history) {
    const item = turn.items.find((x) => x.key === key);
    if (item) return item;
  }
  const d = disc.data;
  if (!d) return null;
  const lists = [d.forYou || [], ...(d.byGenre || []).map((g) => g.items), ...(d.sections || []).map((s) => s.items)];
  for (const l of lists) { const it = l.find((x) => x.key === key); if (it) return it; }
  return null;
}

function eachDiscoverList(fn) {
  for (const turn of chatState.history) turn.items = fn(turn.items);
  renderChat();
  const d = disc.data;
  if (!d) return;
  d.forYou = fn(d.forYou || []);
  for (const g of d.byGenre || []) g.items = fn(g.items);
  for (const s of d.sections || []) s.items = fn(s.items);
}

/** Cliques do Descobrir. Devolve true se tratou. */
async function discoverClick(t) {
  if (t.dataset.seleneGame) {
    closeModal();
    openGame(t.dataset.seleneGame);
    return true;
  }
  if (await seleneClick(t)) return true;
  if (t.dataset.drefresh !== undefined) { sfx('scan'); await loadDiscover({ force: true, reshuffle: true }); return true; }
  if (t.dataset.dlike) {
    const it = findDiscoverItem(t.dataset.dlike);
    const on = !(it && it.liked);
    sfx(on ? 'favorite' : 'click');
    eachDiscoverList((l) => l.map((x) => (x.key === t.dataset.dlike ? { ...x, liked: on } : x)));
    rerenderDiscover();
    await call(() => api.discoverFeedback(t.dataset.dlike, on ? 'like' : 'clear'));
    return true;
  }
  if (t.dataset.dnope) {
    const it = findDiscoverItem(t.dataset.dnope);
    sfx('close');
    eachDiscoverList((l) => l.filter((x) => x.key !== t.dataset.dnope));
    rerenderDiscover();
    await call(() => api.discoverFeedback(t.dataset.dnope, 'dislike'));
    toast(it ? `Entendido: ${it.title} saiu e a Lua vai sugerir menos jogos assim.` : 'Entendido.');
    return true;
  }
  if (t.dataset.dopen || t.dataset.dkey) {
    const item = findDiscoverItem(t.dataset.dopen || t.dataset.dkey);
    if (!item || chatState.busy || chatState.reporting) return true;
    sfx('click');
    openChat('Jogos parecidos com ' + item.title);
    return true;
  }
  if (t.dataset.genre || t.dataset.genreClear !== undefined) {
    const d = disc.data;
    if (!d) return true;
    const set = new Set(d.chosen || []);
    if (t.dataset.genreClear !== undefined) set.clear();
    else if (set.has(t.dataset.genre)) set.delete(t.dataset.genre);
    else set.add(t.dataset.genre);
    sfx('toggle', set.has(t.dataset.genre));
    d.chosen = [...set];
    rerenderDiscover();
    clearTimeout(disc.genreTimer);
    disc.genreTimer = setTimeout(async () => {
      await call(() => api.setDiscoverGenres(d.chosen));
      await loadDiscover({});
    }, 700);
    return true;
  }
  return false;
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches && e.target.matches('.d-card[data-dkey]')) e.target.click();
});
