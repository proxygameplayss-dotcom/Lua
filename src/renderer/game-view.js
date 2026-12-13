'use strict';
/*
 * Página do jogo (tela própria, com botão de voltar), jogos adicionados à mão
 * e o cartão "Jogando agora" em cima do perfil.
 * Usa o estado e as funções de app.js (state, api, esc, call, toast, render...).
 */

const GI = {
  image: '<svg viewBox="0 0 24 24"><path d="M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm1 2v9.6l3.6-3.6 3 3 4.4-4.4 3 3V6H5Zm0 12h14v-1.6l-3-3-4.4 4.4-3-3L5 18.4V18Zm4.5-10a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="m15.2 3.4 5.4 5.4L9 20.4H3.6V15L15.2 3.4Zm0 2.8L5.6 15.8v2.6h2.6l9.6-9.6-2.6-2.6Z"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 12H7L6 9Zm2.2 2 .7 8h6.2l.7-8H8.2Z"/></svg>',
  pickFolder: '<svg viewBox="0 0 24 24"><path d="M3 5a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v4h-2V7h-7.8l-2-2H5v13h7v2H5a2 2 0 0 1-2-2V5Zm14 8h2v3h3v2h-3v3h-2v-3h-3v-2h3v-3Z"/></svg>',
  ruler: '<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 0 1 7.75 6h-2.1A6 6 0 1 0 18 14h2.03A8 8 0 1 1 12 4Zm5-1 4 4-4 4V3Z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7V4Z"/></svg>',
  flame: '<svg viewBox="0 0 24 24"><path d="M12 2c1 3.5 5.5 5.6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.4 1-4.2 2.3-5.5.2 1.6.9 2.8 2.2 3.4C10.5 7.7 11 5 12 2Zm0 17a3 3 0 0 0 3-3c0-1.6-.8-2.8-1.8-3.9-.3 1.3-1 2.2-2.2 2.6-.7.3-1 .9-1 1.6a2 2 0 0 0 2 2.7Z"/></svg>',
  medal: '<svg viewBox="0 0 24 24"><path d="M7 2h10l-3 6.2a6 6 0 1 1-4 0L7 2Zm3.2 2 1.3 2.7h1l1.3-2.7h-3.6ZM12 10a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0 1.5 1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3 1-2Z"/></svg>',
  calendar: '<svg viewBox="0 0 24 24"><path d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V2ZM5 10v9h14v-9H5Zm0-4v2h14V6H5Zm2 6h3v3H7v-3Z"/></svg>',
  trophy: '<svg viewBox="0 0 24 24"><path d="M7 2h10v2h4v3a5 5 0 0 1-4.6 5 5 5 0 0 1-3.4 2.8V17h3v2H8v-2h3v-2.2A5 5 0 0 1 7.6 12 5 5 0 0 1 3 7V4h4V2Zm0 4H5v1a3 3 0 0 0 2 2.8V6Zm10 0v3.8A3 3 0 0 0 19 7V6h-2ZM9 4v5a3 3 0 0 0 6 0V4H9ZM6 20h12v2H6v-2Z"/></svg>',
  warn: '<svg viewBox="0 0 24 24"><path d="M12 2 1 21h22L12 2Zm0 4.2L19.5 19h-15L12 6.2ZM11 10v5h2v-5h-2Zm0 6v2h2v-2h-2Z"/></svg>',
};

const PLAY_STATUS = [['', 'Sem status'], ['playing', 'Jogando'], ['paused', 'Pausado'], ['finished', 'Zerado'], ['abandoned', 'Abandonado']];
const GAME_TABS = [['overview', 'Visão geral'], ['sessions', 'Sessões'], ['details', 'Detalhes']];
const gp = { tab: 'overview', stats: null, statsFor: null };

const findGame = (id) => state.library.games.find((g) => g.id === id);

/* ---------- abrir e voltar ---------- */
function openGame(id) {
  const g = findGame(id);
  if (!g) return;
  if (state.section !== 'game') state.gameFrom = { section: state.section, scroll: $('#view').scrollTop };
  state.section = 'game';
  state.gameId = id;
  gp.tab = 'overview';
  if (gp.statsFor !== id) gp.stats = null;
  sfx('open');
  render();
  $('#view').scrollTop = 0;
  loadGameStats(id);
}

function closeGame() {
  const from = state.gameFrom || { section: 'library', scroll: 0 };
  state.section = from.section && from.section !== 'game' ? from.section : 'library';
  state.gameId = null;
  state.gameFrom = null;
  $('#view').querySelectorAll('video').forEach((v) => { v.pause(); v.removeAttribute('src'); v.load(); });
  sfx('close');
  render();
  requestAnimationFrame(() => { $('#view').scrollTop = from.scroll || 0; });
}

async function loadGameStats(id) {
  const st = await api.getGameStats(id).catch(() => null);
  if (state.gameId !== id) return;
  gp.stats = st;
  gp.statsFor = id;
  const g = findGame(id);
  if (g && state.section === 'game') updateGameParts(g);
}

/* ---------- fundo da página ---------- */
function gameBgMode() { return state.settings.gameBg || 'auto'; }

function gameBgSources(g) {
  const id = steamAppId(g);
  const list = [g.background, id ? `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${id}/library_hero.jpg` : null, id ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/library_hero.jpg` : null, g.banner, g.cover, ...(g.coverFallbacks || [])];
  return [...new Set(list.filter(Boolean).map(coverUrl))];
}

function wantsGameVideo() {
  const m = gameBgMode();
  return state.settings.fxVideo && (m === 'auto' || m === 'video');
}

/* ---------- desenho ---------- */
function renderGame(view) {
  const g = findGame(state.gameId);
  if (!g) { state.section = 'library'; state.gameId = null; return renderLibrary(view); }
  const sources = gameBgSources(g);
  const key = `${gameBgMode()}|${sources[0] || ''}|${state.settings.fxVideo ? 1 : 0}`;
  const page = view.querySelector('.gp');
  if (page && page.dataset.gid === g.id && page.dataset.bg === key) { updateGameParts(g); return; }
  const h = hash(g.title || g.id) % 360;
  const bgImg = sources.length
    ? `<img class="gp-bgimg" alt="" src="${esc(sources[0])}" data-fallbacks="${esc(JSON.stringify(sources.slice(1)))}" />`
    : `<div class="gp-bgimg gp-bggrad" style="background:linear-gradient(140deg,hsl(${h} 50% 30%),hsl(${(h + 60) % 360} 55% 12%))"></div>`;
  const fromLabel = { discover: 'Descobrir', settings: 'Configurações' }[(state.gameFrom || {}).section] || 'Biblioteca';
  view.innerHTML = `<div class="gp" data-gid="${esc(g.id)}" data-bg="${esc(key)}">
    <div class="gp-hero bg-${esc(gameBgMode())}">
      <div class="gp-bg">${bgImg}</div><div class="gp-media"></div><div class="gp-shade"></div>
      <div class="gp-top"><button class="gp-back" data-gp-back title="Voltar (Esc)">${ICONS.chevL}<span>${fromLabel}</span></button></div>
      <div class="gp-head" id="gpHead"></div>
    </div>
    <div class="gp-body">
      <div class="gp-chips" id="gpStatus"></div>
      <div class="gp-stats" id="gpStats"></div>
      <div class="gp-tabs" id="gpTabs"></div>
      <div class="gp-pane" id="gpPane"></div>
    </div></div>`;
  updateGameParts(g);
  if (wantsGameVideo()) attachVideo(view.querySelector('.gp-media'), g.id, 'gp-video');
  setBgArt(g);
}

function updateGameParts(g) {
  const set = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
  set('gpHead', gameHeadHtml(g));
  set('gpStatus', PLAY_STATUS.map(([v, l]) => `<button class="gp-chip st-${v || 'none'} ${(g.status || '') === v ? 'on' : ''}" data-gp-status="${v}">${l}</button>`).join(''));
  set('gpStats', gameStatsHtml(g));
  set('gpTabs', GAME_TABS.map(([id, l]) => `<button class="${gp.tab === id ? 'on' : ''}" data-gp-tab="${id}">${l}</button>`).join(''));
  set('gpPane', gp.tab === 'sessions' ? sessionsHtml(g) : gp.tab === 'details' ? gameDetailsHtml(g) : overviewHtml(g));
}

function gameHeadHtml(g) {
  const offline = g.available === false;
  const running = state.running.includes(g.id);
  const status = PLAY_STATUS.find(([v]) => v && v === g.status);
  const manual = g.store === 'manual';
  return `<div class="gp-cover">${coverHtml(g)}</div>
    <div class="gp-info">
      <div class="gp-kicker"><span class="store-tag">${storeBadge(g.store)}</span>${running ? '<span class="pill ok">Jogando agora</span>' : ''}${status ? `<span class="pill accent">${esc(status[1])}</span>` : ''}${offline ? '<span class="pill warn">Unidade desconectada</span>' : ''}</div>
      <h1 class="gp-title">${esc(g.title)}</h1>
      <div class="gp-actions">
        <button class="btn primary gp-play" data-play="${esc(g.id)}" ${offline || !g.launch ? 'disabled' : ''}>${ICONS.play} ${running ? 'Abrir de novo' : 'Jogar'}</button>
        <button class="gp-ic ${g.favorite ? 'on' : ''}" data-fav="${esc(g.id)}" title="${g.favorite ? 'Remover dos favoritos' : 'Favoritar'}">${g.favorite ? ICONS.star : ICONS.starOutline}</button>
        <button class="gp-ic" data-folder="${esc(g.id)}" title="Abrir pasta do jogo" ${offline ? 'disabled' : ''}>${ICONS.folder}</button>
        <button class="gp-ic" data-chat="open" data-question="Dados do jogo" title="Perguntar à Selene sobre este jogo">${ICONS.sparkle}</button>
        <button class="gp-ic" data-art-edit="${esc(g.id)}" title="Personalizar capa, banner e fundo">${GI.image}</button>
        ${g.extra && g.extra.storeUrl ? `<button class="gp-ic" data-storepage="${esc(g.id)}" title="Página na loja">${ICONS.external}</button>` : ''}
        ${manual ? `<button class="gp-ic" data-manual-edit="${esc(g.id)}" title="Editar nome, executável e argumentos">${GI.edit}</button>` : ''}
      </div>
    </div>`;
}

const dayWord = (n) => `${n} ${n === 1 ? 'dia' : 'dias'}`;

function gameStatsHtml(g) {
  const st = gp.statsFor === g.id ? gp.stats : null;
  const box = (icon, label, value, sub = '') => `<div class="gp-stat"><span class="gp-sic">${icon}</span><div><small>${label}</small><b>${value}</b>${sub ? `<i>${sub}</i>` : ''}</div></div>`;
  const last = lastTs(g);
  const boxes = [
    box(ICONS.clock, 'Tempo de jogo', g.playMinutes ? esc(hoursText(g.playMinutes)) : '0 h', `${g.launchCount || 0} ${g.launchCount === 1 ? 'vez aberto' : 'vezes aberto'} pela Lua`),
    box(GI.calendar, 'Última vez', last ? esc(timeAgo(last)) : 'Nunca', last ? esc(new Date(last).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })) : ''),
    box(GI.flame, 'Sequência', st ? dayWord(st.streak) : '…', 'dias seguidos jogando'),
    box(GI.medal, 'Melhor sequência', st ? dayWord(st.bestStreak) : '…', st ? `${dayWord(st.daysPlayed)} com sessões` : ''),
  ];
  if (g.achievements && g.achievements.total) boxes.push(box(GI.trophy, 'Conquistas', `${g.achievements.achieved}/${g.achievements.total}`, `<span class="bar"><em style="width:${((g.achievements.achieved / g.achievements.total) * 100).toFixed(1)}%"></em></span>`));
  return boxes.join('');
}

function sizeNote(g) {
  const when = (t) => new Date(t).toLocaleDateString('pt-BR');
  if (g.extra?.noGameFiles) return 'Pasta não confirmada. Escolha a pasta do jogo para medir.';
  if (g.sizeMeasuredAt) return g.sizePartial ? `medido na pasta em ${when(g.sizeMeasuredAt)}, mas algumas subpastas não puderam ser lidas` : `medido na pasta em ${when(g.sizeMeasuredAt)}`;
  if (g.sizeMeasuredAt === 0) return 'medida antiga, a Lua vai medir de novo';
  return g.sizeBytes ? 'informado pela loja; a Lua vai conferir na pasta' : 'medindo a pasta…';
}

function folderCardHtml(g) {
  const ex = g.extra || {};
  const warn = ex.noGameFiles
    ? `<div class="gp-warn">${GI.warn}<div><b>Esta pasta não parece ter os arquivos do jogo.</b><span>${ex.registeredPath ? `A loja registrou ${esc(ex.registeredPath)}. ` : ''}Se o tamanho estiver errado, escolha a pasta onde o jogo está de verdade.</span></div></div>` : '';
  return `<div class="gp-card"><h3>Pasta do jogo</h3>${warn}
      <div class="gp-path">${esc(g.installPath || 'n/d')}</div>
      <div class="gp-kv"><span>Tamanho</span><b>${esc(formatBytes(g.sizeBytes))}</b></div>
      <div class="gp-note">${esc(sizeNote(g))}</div>
      <div class="gp-btns">
        <button class="btn small" data-folder="${esc(g.id)}" ${g.available === false ? 'disabled' : ''}>${ICONS.folder} Abrir</button>
        <button class="btn small" data-gp-pickfolder="${esc(g.id)}">${GI.pickFolder} Escolher pasta do jogo</button>
        <button class="btn small ghost" data-gp-remeasure="${esc(g.id)}">${GI.ruler} Medir de novo</button>
      </div></div>`;
}

function artCardHtml(g) {
  const custom = g.customArt || {};
  const slot = (kind, label, src, cls) => `<button class="gp-art ${cls}" data-art-edit="${esc(g.id)}" data-art-kind="${kind}">
      <span class="gp-art-img">${src ? `<img alt="" loading="lazy" src="${esc(coverUrl(src))}" data-ph="${esc(label)}" />` : `<span class="art-ph">${esc(label)}</span>`}</span>
      <span class="gp-art-l">${label}${custom[kind] ? ' <em>personalizado</em>' : ''}</span></button>`;
  const id = steamAppId(g);
  const banner = g.banner || (id ? `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${id}/header.jpg` : null);
  const bg = g.background || (id ? `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${id}/library_hero.jpg` : null);
  return `<div class="gp-card"><h3>Artes</h3><div class="gp-arts">
      ${slot('poster', 'Pôster', g.cover, 'p')}${slot('banner', 'Banner', banner, 'b')}${slot('background', 'Fundo', bg, 'f')}</div>
      <div class="gp-note">Sem capa ou com a arte errada? Clique para escolher no Google Imagens, no computador ou deixar a Lua procurar.</div></div>`;
}

function argsText(list) {
  return (list || []).map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(' ');
}

function manualCardHtml(g) {
  if (g.store !== 'manual') return '';
  return `<div class="gp-card"><h3>Adicionado por você</h3>
      <div class="gp-kv"><span>Executável</span><b class="gp-mono">${esc(g.executable || (g.launch && g.launch.target) || 'n/d')}</b></div>
      <div class="gp-kv"><span>Argumentos</span><b class="gp-mono">${esc(argsText(g.launch && g.launch.args)) || '<i>nenhum</i>'}</b></div>
      <div class="gp-btns"><button class="btn small" data-manual-edit="${esc(g.id)}">${GI.edit} Editar</button><button class="btn small ghost danger" data-manual-remove="${esc(g.id)}">${GI.trash} Remover da Lua</button></div></div>`;
}

function chartHtml(st) {
  if (!st) return '<div class="gp-chart loading"></div>';
  const max = Math.max(30, ...st.days.map((d) => d.minutes));
  const total = st.days.reduce((n, d) => n + d.minutes, 0);
  const active = st.days.filter((d) => d.minutes > 0).length;
  const label = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }); };
  const bars = st.days.map((d) => `<i class="${d.minutes ? 'on' : ''}" style="--h:${d.minutes ? Math.max(6, (d.minutes / max) * 100).toFixed(1) : 2}%" title="${esc(label(d.day))}: ${d.minutes ? esc(hoursText(d.minutes)) : 'não jogou'}"></i>`).join('');
  return `<div class="gp-chart-sum">${total ? `<b>${esc(hoursText(total))}</b> em ${dayWord(active)}` : 'Nenhuma sessão registrada nos últimos 30 dias.'}</div>
    <div class="gp-chart">${bars}</div>
    <div class="gp-axis"><span>${esc(label(st.days[0].day))}</span><span>${esc(label(st.days[15].day))}</span><span>Hoje</span></div>`;
}

function overviewHtml(g) {
  const st = gp.statsFor === g.id ? gp.stats : null;
  const noArt = !g.cover;
  return `${noArt ? `<div class="gp-callout">${GI.image}<div><b>Este jogo ainda não tem capa.</b><span>Escolha uma imagem no Google Imagens, no seu computador ou deixe a Lua procurar sozinha.</span></div><button class="btn primary small" data-art-edit="${esc(g.id)}">Personalizar artes</button></div>` : ''}
    <div class="gp-grid">
      <div class="gp-col"><div class="gp-card"><h3>Últimos 30 dias</h3>${chartHtml(st)}</div>${artCardHtml(g)}</div>
      <div class="gp-col">${folderCardHtml(g)}${manualCardHtml(g)}</div>
    </div>`;
}

function sessionsHtml(g) {
  const st = gp.statsFor === g.id ? gp.stats : null;
  if (!st) return '<div class="gp-card"><div class="gp-chart loading"></div></div>';
  if (!st.sessions.length) return `<div class="gp-card gp-empty"><b>Nenhuma sessão registrada ainda.</b><span>A Lua anota cada vez que você joga (início, fim e duração), mesmo quando o jogo é aberto fora dela, enquanto a Lua estiver aberta.</span></div>`;
  const rows = st.sessions.map((s) => {
    const a = new Date(s.start); const b = new Date(s.end);
    const min = Math.max(1, Math.round((s.end - s.start) / 60000));
    return `<div class="gp-srow"><span class="d">${esc(a.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }))}</span><span>${esc(a.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }))} até ${esc(b.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }))}</span><b>${esc(hoursText(min))}</b></div>`;
  }).join('');
  return `<div class="gp-card"><h3>Sessões recentes</h3><div class="gp-sessions">${rows}</div></div>`;
}

function gameDetailsHtml(g) {
  const offline = g.available === false;
  const c = storeClient(g.store);
  const rows = [
    ['Loja', `<span class="store-tag">${storeBadge(g.store)}</span>`],
    ['Situação', offline ? '<span class="pill warn">Unidade desconectada</span>' : g.extra && g.extra.incomplete ? '<span class="pill warn">Instalação incompleta: termine o download na loja</span>' : g.extra && g.extra.updating ? '<span class="pill">Atualização pendente</span>' : '<span class="pill ok">Instalado</span>'],
    ['Unidade', esc(driveLabel(g.drive))],
    ['Aplicativo da loja', !c ? 'n/d' : !c.found ? `<span class="pill warn">${esc(c.name)} não instalado</span>` : `${esc(c.name)} em ${esc(driveLabel(c.drive))}${c.drive && g.drive && c.drive !== g.drive ? ' <span class="pill">outro disco</span>' : ''}`],
    ['Tamanho', `${esc(formatBytes(g.sizeBytes))} <span class="faint">(${esc(sizeNote(g))})</span>`],
    ['Tamanho informado pela loja', g.storeSize ? esc(formatBytes(g.storeSize)) : 'n/d'],
    ['Pasta', `<span class="gp-mono">${esc(g.installPath || 'n/d')}</span>`],
    ['Adicionado à Lua', g.firstSeen ? esc(new Date(g.firstSeen).toLocaleDateString('pt-BR')) : 'n/d'],
  ];
  if (g.extra && g.extra.version) rows.push(['Versão', esc(g.extra.version)]);
  rows.push(['ID na loja', `<span class="gp-mono">${esc(g.storeId)}</span>`]);
  return `<div class="gp-card"><h3>Informações</h3><div class="info">${rows.map(([k, v]) => `<div class="info-row"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('')}</div>
    <div class="gp-btns"><button class="btn small ghost" data-hide="${esc(g.id)}">${ICONS.hidden} ${g.hidden ? 'Mostrar na biblioteca' : 'Ocultar da biblioteca'}</button></div></div>`;
}

/* ---------- adicionar jogo à mão ---------- */
function openManualModal(g = null) {
  const exe = g ? (g.executable || (g.launch && g.launch.target) || '') : '';
  openModal(`<div class="kicker">Biblioteca</div><h2>${g ? 'Editar jogo' : 'Adicionar jogo'}</h2>
    <p class="muted">${g ? 'Mude o nome, o executável ou os argumentos de inicialização.' : 'Escolha o executável (.exe) do jogo. A Lua procura capa e ícone sozinha, e você pode personalizar as artes depois.'}</p>
    <div class="ag-form">
      <div class="ag-field"><span>Executável</span><div class="ag-exe"><input id="agExe" readonly placeholder="Nenhum arquivo escolhido" value="${esc(exe)}" /><button class="btn small" data-ag-pick>${ICONS.folder} Escolher</button></div></div>
      <label class="ag-field"><span>Nome</span><input id="agTitle" maxlength="80" placeholder="Nome do jogo" value="${esc(g ? g.title : '')}" /></label>
      <label class="ag-field"><span>Argumentos <i>(opcional)</i></span><input id="agArgs" placeholder="Por exemplo: -windowed -novid" value="${esc(g ? argsText(g.launch && g.launch.args) : '')}" /></label>
    </div>
    <div class="modal-actions"><button class="btn ghost" data-close-modal>Cancelar</button><button class="btn primary" data-ag-save="${esc(g ? g.id : '')}">${g ? 'Salvar' : 'Adicionar'}</button></div>`, 'ag-modal');
}

async function saveManual(id) {
  const exe = $('#agExe').value.trim();
  const title = $('#agTitle').value.trim();
  const args = $('#agArgs').value;
  if (!exe) { toast('Escolha o executável do jogo.', 'error'); return; }
  if (!title) { toast('Dê um nome para o jogo.', 'error'); $('#agTitle').focus(); return; }
  if (id) {
    const ok = await call(() => api.editManualGame(id, { title, exe, args }), 'Jogo atualizado.');
    if (ok) closeModal();
    return;
  }
  const newId = await call(() => api.addManualGame({ title, exe, args }));
  if (!newId) return;
  closeModal();
  sfx('success');
  toast(`${title} foi adicionado à biblioteca.`);
  const wait = (n) => (findGame(newId) || n <= 0 ? Promise.resolve() : new Promise((r) => setTimeout(r, 120)).then(() => wait(n - 1)));
  await wait(15);
  if (findGame(newId)) openGame(newId);
}

/* ---------- "Jogando agora" em cima do perfil ---------- */
function elapsedText(since) {
  const m = Math.max(0, Math.floor((Date.now() - since) / 60000));
  if (m < 1) return 'começou agora';
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  return `há ${h} h ${String(m % 60).padStart(2, '0')} min`;
}

function renderNowPlaying() {
  const el = document.getElementById('nowPlaying');
  const profile = document.getElementById('sideProfile');
  if (!el) return;
  const games = state.running.map(findGame).filter(Boolean);
  if (profile) profile.classList.toggle('in-game', games.length > 0);
  if (!games.length) { el.hidden = true; el.innerHTML = ''; return; }
  const g = games[0];
  const since = state.runningSince[g.id];
  el.hidden = false;
  el.dataset.npOpen = g.id;
  el.title = `Abrir a página de ${g.title}`;
  el.innerHTML = `<span class="np-cover">${coverHtml(g)}</span><span class="np-txt"><span class="np-k"><i></i>Jogando agora${games.length > 1 ? ` <em>+${games.length - 1}</em>` : ''}</span><b>${esc(g.title)}</b><span class="np-t">${since ? esc(elapsedText(since)) : 'agora'}</span></span>`;
}
setInterval(() => { if (state.running.length) renderNowPlaying(); }, 30000);

/* ---------- cliques ---------- */
async function gameClick(t) {
  const d = t.dataset;
  if (d.gpBack !== undefined) { closeGame(); return true; }
  if (d.npOpen) { openGame(d.npOpen); return true; }
  if (d.gpStatus !== undefined) {
    const g = findGame(state.gameId);
    if (!g) return true;
    const v = g.status === d.gpStatus ? '' : d.gpStatus;
    sfx(v ? 'favorite' : 'click');
    await call(() => api.setFlag(g.id, { status: v }));
    return true;
  }
  if (d.gpTab) { sfx('click'); gp.tab = d.gpTab; const g = findGame(state.gameId); if (g) updateGameParts(g); return true; }
  if (d.gpRemeasure) { sfx('click'); await call(() => api.remeasureGame(d.gpRemeasure), 'Tamanho da pasta atualizado.'); return true; }
  if (d.gpPickfolder) {
    sfx('click');
    const r = await call(() => api.pickGameFolder(d.gpPickfolder));
    if (r) toast('Pasta do jogo atualizada. Medindo o tamanho…');
    return true;
  }
  if (d.artEdit) { sfx('open'); openArtEditor(d.artEdit, d.artKind || 'poster'); return true; }
  if (d.manualEdit) { sfx('click'); const g = findGame(d.manualEdit); if (g) openManualModal(g); return true; }
  if (d.manualRemove) {
    const g = findGame(d.manualRemove);
    if (!g) return true;
    sfx('click');
    openModal(`<div class="kicker">Biblioteca</div><h2>Remover ${esc(g.title)}?</h2><p class="muted">O jogo sai da Lua junto com as artes personalizadas e o histórico. Nenhum arquivo do jogo é apagado.</p>
      <div class="modal-actions"><button class="btn ghost" data-close-modal>Cancelar</button><button class="btn danger" data-manual-remove-ok="${esc(g.id)}">Remover</button></div>`);
    return true;
  }
  if (d.manualRemoveOk) {
    const ok = await call(() => api.removeManualGame(d.manualRemoveOk), 'Jogo removido da Lua.');
    closeModal();
    if (ok && state.section === 'game' && state.gameId === d.manualRemoveOk) closeGame();
    return true;
  }
  if (d.action === 'add-game') { sfx('click'); openManualModal(); return true; }
  if (d.agPick !== undefined) {
    const r = await call(() => api.pickGameExe());
    if (r) {
      $('#agExe').value = r.exe;
      if (!$('#agTitle').value.trim() && r.title) $('#agTitle').value = r.title;
      $('#agTitle').focus();
    }
    return true;
  }
  if (d.agSave !== undefined) { await saveManual(d.agSave); return true; }
  return false;
}
