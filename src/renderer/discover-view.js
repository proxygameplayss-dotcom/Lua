'use strict';
/*
 * Descobrir: jogos em alta na Steam, Epic Games, GOG e Battle.net e as
 * sugestões da Lua (recomendador leve que roda no computador).
 * Usa as funções e o estado de app.js.
 */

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
  return `<div class="d-card ${wide ? 'wide' : ''}" data-dkey="${esc(item.key)}" title="Abrir na ${esc(st.name)}" tabindex="0">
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
      <div class="hero-actions"><button class="btn primary" data-dopen="${esc(item.key)}">${DI.ext} Ver na ${esc(st.name)}</button>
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
  const head = `<div class="view-head"><h1>Descobrir</h1><span class="sub">${d && d.updatedAt ? `Lojas consultadas ${esc(timeAgo(d.updatedAt))}` : 'Jogos em alta e sugestões para você'}</span>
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
    html += `<div class="d-empty big">${DI.wifi} Ainda sem sugestões. Confira a conexão com a internet e toque em "Atualizar sugestões".</div>`;
  }
  for (const g of d.byGenre || []) html += dRow(`g-${g.genre.id}`, `Para quem curte ${g.genre.name}`, g.items, { icon: ICONS.sparkle });
  for (const s of d.sections || []) {
    const st = STORES[s.store] || {};
    const note = s.id === 'battlenet' ? 'A Battle.net não divulga lista de populares; estes são os jogos do catálogo dela.' : s.id === 'epic' ? 'Os jogos grátis da semana e os próximos.' : '';
    html += dRow(s.id, s.title, s.items, { icon: `<span class="store-ic" style="color:${st.color}">${window.LuaStoreIcons.icon(s.store)}</span>`, error: s.error, note });
  }
  html += '<div class="credits">Toque num jogo para abrir a página dele na loja. As lojas não sabem quem você é: a Lua só lê as listas públicas delas.</div>';
  return html;
}

let chatState = { history: [], busy: false, mode: 'chat' };

function resetDiscovery() {
  clearTimeout(disc.genreTimer);
  disc.generation++;
  disc.data = null;
  disc.loading = disc.refreshing = false;
  chatState = { history: [], busy: false, mode: 'chat' };
  if ($('#modal .lua-chat')) { closeModal(); $('#modal').replaceChildren(); }
}

function openChat() {
  openModal(`<header><h2 id="chatTitle"><span class="selene-face"></span> Selene</h2>
      <button class="link-btn" data-chat="clear">Limpar conversa</button>
      <button class="btn small ghost" data-close-modal>Fechar</button></header>
    <div class="chat-log" role="log" aria-live="polite"></div>
    <div class="chat-prompts"></div>
    <form id="chatForm">
      <select aria-label="Modo de busca" id="chatMode"><option value="chat">Conversa</option><option value="title">Título</option></select>
      <input id="chatText" aria-label="Mensagem para Selene" autocomplete="off" required />
      <button class="btn primary" type="submit">Enviar</button>
    </form>
    <small>Conversa local sobre jogos. A Lua consulta as lojas com filtros e títulos de busca. O histórico é apagado ao trocar de conta ou fechar o app.</small>`, 'lua-chat');
  const card = $('#modal .lua-chat');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-labelledby', 'chatTitle');
  const input = $('#chatText');
  const mode = $('#chatMode');
  mode.value = chatState.mode;
  function syncMode() {
    chatState.mode = mode.value;
    input.maxLength = mode.value === 'title' ? 80 : 160;
    input.placeholder = mode.value === 'title' ? 'Nome do jogo na Steam ou GOG' : 'Peça uma sugestão ou digite “Buscar Hades”…';
  }
  syncMode();
  mode.onchange = () => { syncMode(); input.focus(); };
  $('#chatForm').onsubmit = (e) => {
    e.preventDefault();
    if (!chatState.busy && input.value.trim()) {
      sendChat(input.value.trim(), mode.value);
      input.value = '';
    }
  };
  renderChat(true);
}

function renderChat(scroll = false) {
  const log = $('#modal:not([hidden]) .chat-log');
  if (!log) return;
  const { history, busy } = chatState;
  const y = log.scrollTop;
  log.innerHTML = `<p class="reply">Sou Selene, deusa da Lua. Você tem a rara honra de me consultar, mortal. Quer que eu escolha entre seus jogos ou encontre algo novo?</p>` +
    history.map((turn) => `<p class="question">${esc(turn.question)}</p>
      <p class="reply">${esc(turn.text)}</p>
      ${turn.gameId ? `<button class="btn small" data-selene-game="${esc(turn.gameId)}">${ICONS.gamepad || DI.ext} Ver ${esc(turn.gameTitle)}</button>` : ''}
      ${turn.items.length ? `<div class="d-grid">${turn.items.map((item) => dCard(item)).join('')}</div>` : ''}`).join('');
  const prompts = history.at(-1)?.items.length ? ['Mais opções', 'Só grátis', 'Por quê?', 'O que jogar?'] :
    ['Escolha da minha biblioteca', 'Meu mais jogado', 'Conte uma piada', 'RPG cooperativo', 'Buscar Hades'];
  $('.chat-prompts').innerHTML = prompts.map((p) => `<button class="g-chip" data-ask="${esc(p)}" ${busy ? 'disabled' : ''}>${esc(p)}</button>`).join('');
  $('#chatForm button').disabled = busy;
  log.scrollTop = scroll ? log.scrollHeight : y;
}

async function sendChat(question, mode) {
  if (chatState.busy) return;
  const session = chatState;
  const turn = { question, text: 'Consultando…', items: [] };
  session.history.push(turn);
  if (session.history.length > 12) session.history.shift();
  session.busy = true;
  renderChat(true);
  $('#chatText')?.focus();
  const answer = await call(() => api.chat(question, mode));
  if (session !== chatState) return;
  session.busy = false;
  turn.text = answer?.text || 'Não consegui completar a consulta. Tente de novo.';
  turn.items = answer?.items || [];
  turn.gameId = answer?.gameId;
  turn.gameTitle = answer?.gameTitle;
  renderChat();
  const questions = document.querySelectorAll('#modal:not([hidden]) .chat-log .question');
  questions[questions.length - 1]?.scrollIntoView({ block: 'start' });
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
  if (t.dataset.chat === 'open') { openChat(); return true; }
  if (t.dataset.chat === 'clear') {
    chatState = { history: [], busy: false, mode: 'chat' };
    await call(() => api.clearChat());
    if ($('#modal:not([hidden]) .lua-chat')) openChat();
    return true;
  }
  if (t.dataset.ask) { await sendChat(t.dataset.ask, 'chat'); return true; }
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
    sfx('launch');
    await call(() => api.openDiscover(t.dataset.dopen || t.dataset.dkey));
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
