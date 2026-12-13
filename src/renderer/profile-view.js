'use strict';
/*
 * Perfil e contas da Lua: tela de entrada (quem vai jogar?), criação de conta,
 * perfil com banner, foto (imagem ou GIF), moldura e insígnias.
 * Usa as funções e o estado de app.js e settings-view.js.
 */

/* ---------- ícones das insígnias ---------- */
const BI = {
  moon: 'M14 2.5a9.5 9.5 0 1 0 7.5 15.3A8 8 0 0 1 14 2.5Z',
  compass: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm4.6 5.4-6.4 2.8-2.8 6.4 6.4-2.8 2.8-6.4Z',
  stack: 'M4 5h16v3.2H4zM5 10.4h14v3.2H5zM6 15.8h12V19H6z',
  camera: 'M9 3h6l1.5 2H20a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h3.5L9 3Zm3 5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Zm0 2a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z',
  heart: 'M12 21s-7.5-4.6-9.6-9.3C1 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1C21 4.5 23 8.4 21.6 11.7 19.5 16.4 12 21 12 21Z',
  hourglass: 'M6 2h12v2h-1v3.5L13.5 12 17 16.5V20h1v2H6v-2h1v-3.5L10.5 12 7 7.5V4H6V2Zm3 2v2.8L12 10l3-3.2V4H9Zm3 10-3 3.2V20h6v-2.8L12 14Z',
  shop: 'M4 4h16l1 5a3 3 0 0 1-5 2.2A3 3 0 0 1 12 12a3 3 0 0 1-4-.8A3 3 0 0 1 3 9l1-5Zm1 9.5V20h14v-6.5a5 5 0 0 1-3-.3 5 5 0 0 1-4 .8 5 5 0 0 1-4-.8 5 5 0 0 1-3 .3Z',
  drive: 'M5 4h14l2 9v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5l2-9Zm1.6 2-1.5 7h13.8l-1.5-7H6.6ZM5 15v3h14v-3H5Zm11 .8a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z',
  target: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm0 2.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  rocket: 'M14 2c4 1 7 4 8 8l-6 6-2.5 5L11 18.5 5.5 13 3 10.5l5-2.5 6-6Zm1.5 5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM5 16l3 3-4.5 1.5L5 16Z',
  shieldStar: 'M12 2 20 5v6c0 5.2-3.4 9.4-8 11-4.6-1.6-8-5.8-8-11V5l8-3Zm0 5-1.5 3-3.3.5 2.4 2.3-.6 3.3 3-1.6 3 1.6-.6-3.3 2.4-2.3-3.3-.5L12 7Z',
  flame: 'M12 2c.8 3.4 5.5 5.6 5.5 11a5.5 5.5 0 1 1-11 0c0-2.6 1.3-4.3 2.7-5.5 0 2 .8 3.2 2 3.7C10.6 8.5 11 5.2 12 2Z',
  library: 'M3 4h4v16H3zM9 4h4v16H9zM14.6 4.8l3.9-1 3.6 15.4-3.9 1z',
  trophy: 'M7 2h10v2h4v3a5 5 0 0 1-4.6 5 5 5 0 0 1-3.4 2.8V17h3v2H8v-2h3v-2.2A5 5 0 0 1 7.6 12 5 5 0 0 1 3 7V4h4V2Zm0 4H5v1a3 3 0 0 0 2 2.8V6Zm10 0v3.8A3 3 0 0 0 19 7V6h-2ZM6 20h12v2H6v-2Z',
  crown: 'M3 7l4.5 4L12 4l4.5 7L21 7l-2 11H5L3 7Zm2 13h14v2H5z',
  gem: 'M7 3h10l4 6-9 12L3 9l4-6Zm1.3 2.2L6.1 8.4h3.6l1.2-3.2H8.3Zm4.8 0 1.2 3.2h3.6l-2.2-3.2h-2.6Z',
  bolt: 'M13 2 4 14h6l-1 8 9-12h-6l1-8Z',
  castle: 'M3 6h3v2h2V6h3v2h2V6h3v2h2V6h3v15h-7v-5a2 2 0 0 0-4 0v5H3V6Z',
  star: 'm12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  sword: 'M19 2h3v3l-9.5 9.5 1.8 1.8-1.4 1.4-1.8-1.8L8 18.5l1 1-1.4 1.4-3.5-3.5L5.5 16l1 1 2.6-3.1-1.8-1.8 1.4-1.4 1.8 1.8L19 2Z',
  gamepad: 'M7 6h10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.3 2.1L14.5 15h-5l-1.2 1.6A3.5 3.5 0 0 1 2 14.5V11a5 5 0 0 1 5-5Zm1 3.5V11H6.5v1.5H8V14h1.5v-1.5H11V11H9.5V9.5H8Zm8.5.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm-2 2a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z',
  leaf: 'M20 3C9 3 4 8 4 15c0 1.6.4 3 1 4.2L3 21.5 4.5 23l2.3-2.3c1.2.7 2.6 1 4.2 1 7 0 9-7 9-18.7ZM9 17c2-4 5-7 9-9-3 3-6 6-9 9Z',
  ghost: 'M12 2a8 8 0 0 1 8 8v12l-2.7-2-2.6 2-2.7-2-2.7 2-2.6-2L4 22V10a8 8 0 0 1 8-8Zm-3 7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm6 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  cat: 'M4 3l4 4h8l4-4v10a8 8 0 0 1-16 0V3Zm5 9a1.3 1.3 0 1 0 0 2.6A1.3 1.3 0 0 0 9 12Zm6 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm-3 3.5-1.2 1h2.4l-1.2-1Z',
  skull: 'M12 2c5 0 9 3.6 9 8.5 0 2.7-1.3 4.6-3 5.7V20h-2.5v-2h-1.5v2h-4v-2H8.5v2H6v-3.8c-1.7-1.1-3-3-3-5.7C3 5.6 7 2 12 2Zm-3.5 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  music: 'M9 3h12v13.5a3.5 3.5 0 1 1-2-3.2V8h-8v10.5A3.5 3.5 0 1 1 9 15.3V3Z',
  lock: 'M12 2a5 5 0 0 1 5 5v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h1V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v3h6V7a3 3 0 0 0-3-3Z',
};
const BADGE_SHAPES = {
  shield: 'M32 4 54 12v18c0 14-9.5 24-22 30C19.5 54 10 44 10 30V12Z',
  circle: 'M32 5a27 27 0 1 1 0 54 27 27 0 0 1 0-54Z',
  hexagon: 'M32 4 56 18v28L32 60 8 46V18Z',
  star: 'M32 3l7.6 9.8 12.2-2.4-1.6 12.4L61 30l-10.8 7.2 1.6 12.4-12.2-2.4L32 57l-7.6-9.8-12.2 2.4 1.6-12.4L3 30l10.8-7.2-1.6-12.4 12.2 2.4Z',
  diamond: 'M32 3 60 32 32 61 4 32Z',
};
const SHAPE_NAMES = { shield: 'Escudo', circle: 'Círculo', hexagon: 'Hexágono', star: 'Roseta', diamond: 'Losango' };
const UNIQUE_ICON_IDS = ['moon', 'star', 'heart', 'crown', 'sword', 'gamepad', 'flame', 'leaf', 'gem', 'ghost', 'cat', 'bolt', 'skull', 'music'];
const RARITY = {
  comum: { name: 'Comum', a: '#d5dae3', b: '#7b8494', shape: 'circle', ic: '#ffffff' },
  rara: { name: 'Rara', a: '#7fd0ff', b: '#2563eb', shape: 'hexagon', ic: '#ffffff' },
  epica: { name: 'Épica', a: '#e3a3ff', b: '#7c3aed', shape: 'shield', ic: '#ffffff' },
  lendaria: { name: 'Lendária', a: '#ffe9a3', b: '#f08a0c', shape: 'star', ic: '#fffaf0' },
  unica: { name: 'Única', a: '#9aa7ff', b: '#5b5fe0', shape: 'shield', ic: '#ffffff' },
};
const FRAMES = [['none', 'Sem moldura'], ['ring', 'Anel'], ['glow', 'Brilho'], ['rainbow', 'Arco-íris'], ['moon', 'Lua']];

let badgeUid = 0;
/** Desenho de uma insígnia. Épicas e lendárias ganham brilho animado; a única usa as cores do jogador. */
function badgeSvg(b, { size = 56, unique = null } = {}) {
  const r = RARITY[b.rarity] || RARITY.comum;
  const u = b.rarity === 'unica' ? (unique || {}) : null;
  const shape = BADGE_SHAPES[(u && u.shape) || r.shape] || BADGE_SHAPES.circle;
  const a = u ? window.LuaTheme.mix(u.color || r.b, '#ffffff', 0.35) : r.a;
  const c = u ? (u.color || r.b) : r.b;
  const ic = u ? (u.iconColor || '#ffffff') : r.ic;
  const icon = BI[(u && u.icon) || b.icon] || BI.star;
  const id = `bd${++badgeUid}`;
  const animated = b.rarity === 'epica' || b.rarity === 'lendaria';
  return `<span class="bdg r-${b.rarity} ${b.unlocked === false ? 'locked' : ''}" style="--bs:${size}px">
    ${b.rarity === 'lendaria' && b.unlocked !== false ? '<span class="aura"></span><i class="spk s1"></i><i class="spk s2"></i><i class="spk s3"></i>' : ''}
    <svg viewBox="0 0 64 64" aria-hidden="true"><defs>
      <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${c}"/></linearGradient>
      <clipPath id="${id}c"><path d="${shape}"/></clipPath></defs>
      <path d="${shape}" fill="url(#${id}g)"/>
      <path d="${shape}" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="2.2" transform="translate(32 32) scale(.84) translate(-32 -32)"/>
      ${animated && b.unlocked !== false ? `<g clip-path="url(#${id}c)"><rect class="shine" x="-10" y="-12" width="14" height="90" fill="#fff" opacity=".45"/></g>` : ''}
      <g transform="translate(18 18) scale(1.1667)"><path d="${icon}" fill="${ic}" fill-rule="evenodd"/></g>
      ${b.unlocked === false ? `<g transform="translate(40 40) scale(.75)"><circle cx="12" cy="12" r="12" fill="#000" opacity=".55"/><path d="${BI.lock}" fill="#fff" transform="translate(4 4) scale(.66)"/></g>` : ''}
    </svg></span>`;
}

/* ---------- avatar ---------- */
function avatarHtml(p, cls = '') {
  const frame = p && p.frame ? `frame-${p.frame}` : '';
  let inner;
  if (p && p.avatar) inner = `<img alt="" src="${esc(coverUrl(p.avatar))}"/>`;
  else if (p && p.name) inner = esc(p.name.trim()[0].toUpperCase());
  else inner = CI.user;
  const av = `<span class="avatar ${cls} ${frame}">${inner}</span>`;
  if (!(p && p.frame === 'moon') || cls.includes('side')) return av;
  const size = cls.includes('big') ? 40 : 24;
  return `<span class="av-wrap ${cls}">${av}<span class="av-moon">${window.LuaTheme.moonIcon(window.LuaTheme.computeLook(state.settings).theme, size, state.settings)}</span></span>`;
}

/* ---------- dados ---------- */
let profileTimer = null;
async function loadProfile() {
  const r = await call(() => api.getProfile());
  if (r) {
    cfg.profile = r.profile;
    cfg.stats = r.stats;
    cfg.badges = r.badges || [];
    cfg.rarities = r.rarities || [];
    state.accounts = { accounts: r.accounts || [], current: r.current || null, needsLogin: Boolean(r.needsLogin), keepSignedIn: Boolean(r.keepSignedIn) };
  }
  renderSideProfile();
}

function saveProfileSoon(patch) {
  cfg.profile = { ...cfg.profile, ...patch };
  clearTimeout(profileTimer);
  profileTimer = setTimeout(async () => {
    const p = await call(() => api.setProfile(patch));
    if (p) { cfg.profile = p; renderSideProfile(); }
  }, 450);
}

async function saveProfile(patch, { rerender = true } = {}) {
  const p = await call(() => api.setProfile(patch));
  if (!p) return null;
  cfg.profile = p;
  renderSideProfile();
  if (rerender) { await loadProfile(); rerenderPage(); }
  return p;
}

/* ---------- barra lateral ---------- */
function renderSideProfile() {
  const el = document.getElementById('sideProfile');
  if (!el) return;
  const p = cfg.profile || {};
  const acc = state.accounts && state.accounts.current;
  const name = p.name || (acc && acc.username) || 'Seu perfil';
  const sub = acc ? `@${acc.username}` : (state.accounts.accounts.length ? 'Entrar' : 'Criar conta');
  el.innerHTML = `${avatarHtml({ ...p, frame: p.frame === 'none' ? 'none' : 'ring' }, 'side')}<span class="who"><b>${esc(name)}</b><span>${esc(sub)}</span></span>`;
}

/* ---------- tela Perfil ---------- */
const fmtProgress = (b) => (['minutes', 'maxGame'].includes(b.metric) ? `${Math.floor(b.value / 60).toLocaleString('pt-BR')} de ${(b.goal / 60).toLocaleString('pt-BR')} h` : `${b.value.toLocaleString('pt-BR')} de ${b.goal.toLocaleString('pt-BR')}`);

function pageProfile() {
  const p = cfg.profile || { name: '', phrase: '', favoriteGameId: '', avatar: '', banner: '', frame: 'ring', showcase: [], unique: {} };
  const st = cfg.stats || { minutes: 0, played: 0, achieved: 0, achTotal: 0 };
  const acc = state.accounts.current;
  const games = state.library.games.slice().sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
  const fav = games.find((g) => g.id === p.favoriteGameId);
  const options = `<option value="">Nenhum</option>${games.map((g) => `<option value="${esc(g.id)}" ${g.id === p.favoriteGameId ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}`;
  const badges = cfg.badges || [];
  const byId = Object.fromEntries(badges.map((b) => [b.id, b]));
  const showcase = (p.showcase || []).map((id) => byId[id]).filter((b) => b && b.unlocked);
  const top = state.library.games.filter((g) => g.playMinutes > 0).sort((a, b) => b.playMinutes - a.playMinutes).slice(0, 5);
  const max = top.length ? top[0].playMinutes : 1;
  const topHtml = top.length ? top.map((g) => `<div class="top-item" data-open="${esc(g.id)}" style="cursor:pointer"><div class="thumb">${coverHtml(g)}</div><div class="tt"><b>${esc(g.title)}</b><span class="bar"><i style="width:${Math.max(3, (g.playMinutes / max) * 100).toFixed(1)}%"></i></span></div><div class="th">${hoursText(g.playMinutes)}</div></div>`).join('')
    : '<div class="note" style="padding:0">Ainda sem horas registradas. Abra um jogo e a Lua começa a contar.</div>';
  const bannerStyle = p.banner ? '' : `style="--bc:${esc(p.bannerColor || 'var(--accent-2)')}"`;
  const unlocked = badges.filter((b) => b.unlocked).length;

  const cta = !acc ? `<div class="acc-cta"><div class="grow"><b>Crie sua conta na Lua</b><span>Nome do perfil, @usuário e senha. Cada pessoa do computador pode ter a sua.</span></div><button class="btn primary" data-action="acc-create">Criar conta</button></div>`
    : !acc.hasPassword ? `<div class="acc-cta soft"><div class="grow"><b>Sua conta ainda não tem senha</b><span>Defina uma senha para que só você entre no seu perfil.</span></div><button class="btn" data-action="acc-password">Definir senha</button></div>` : '';

  return pageTitle('Perfil', 'Quem joga por aqui.') + cta + `
    <div class="pf-card">
      <div class="pf-banner ${p.banner ? 'has-img' : ''}" ${bannerStyle}>
        ${p.banner ? `<img alt="" src="${esc(coverUrl(p.banner))}"/>` : ''}
        <div class="pf-banner-actions"><button class="btn small" data-action="pick-banner">${CI.camera} ${p.banner ? 'Trocar banner' : 'Colocar banner'}</button>${p.banner ? '<button class="btn small" data-action="remove-banner">Remover</button>' : ''}</div>
      </div>
      <div class="pf-body">
        <button class="avatar-big" data-action="pick-avatar" title="Trocar foto de perfil (imagem ou GIF)">${avatarHtml(p, 'big')}<span class="cam">${CI.camera}<span>Trocar foto</span></span></button>
        <div class="pf-id">
          <input class="p-name" data-profile="name" maxlength="40" placeholder="Nome do perfil" value="${esc(p.name)}" spellcheck="false" aria-label="Nome do perfil"/>
          <div class="p-user">${acc ? `@${esc(acc.username)}` : 'sem conta'}${acc ? `<button class="link-btn" data-action="acc-username">editar</button>` : ''}</div>
          <div class="pf-showcase">${showcase.length ? showcase.map((b) => `<span class="sc-item" title="${esc(b.name)}: ${esc(b.desc)}">${badgeSvg(b, { size: 34, unique: p.unique })}</span>`).join('') : '<span class="sc-hint">Escolha até 3 insígnias para mostrar aqui</span>'}</div>
        </div>
      </div>
      <div class="p-row">
        <textarea class="p-phrase" data-profile="phrase" maxlength="120" placeholder="Escreva uma frase sua…" spellcheck="false">${esc(p.phrase)}</textarea>
        <label class="p-fav" title="Escolher jogo favorito">
          <div class="pf-cover">${fav ? coverHtml(fav) : CI.gamepad}</div>
          <div class="pf-txt"><small>Jogo favorito</small><b>${fav ? esc(fav.title) : 'Escolher…'}</b></div>
          <select data-profile="favoriteGameId" aria-label="Jogo favorito">${options}</select>
        </label>
      </div>
    </div>
    <div class="stats">
      <div class="stat"><div class="sic">${CI.clock}</div><div><div class="n">${hoursText(st.minutes)}</div><div class="l">Horas jogadas</div></div></div>
      <div class="stat"><div class="sic">${CI.gamepad}</div><div><div class="n">${st.played}</div><div class="l">${st.played === 1 ? 'Jogo jogado' : 'Jogos jogados'}${st.games ? ` de ${st.games}` : ''}</div></div></div>
      <div class="stat"><div class="sic">${CI.trophy}</div><div><div class="n">${st.achieved}</div><div class="l">Conquistas totais${st.achTotal ? ` de ${st.achTotal}` : ''}</div></div></div>
    </div>
    <div class="panel"><h3>Personalizar perfil</h3>
      <div class="setting"><div class="txt"><div class="t">Foto de perfil</div><div class="d">Imagem ou GIF animado (até 15 MB).</div></div><button class="btn small" data-action="pick-avatar">${CI.camera} Trocar foto</button>${p.avatar ? '<button class="btn small ghost" data-action="remove-avatar">Remover</button>' : ''}</div>
      <div class="setting"><div class="txt"><div class="t">Banner</div><div class="d">Imagem ou GIF animado no topo do cartão (até 25 MB). Sem banner, vale a cor ao lado.</div></div>
        <div class="color-mini"><input type="color" data-pcolor="bannerColor" value="${esc(p.bannerColor || window.LuaTheme.computeLook(state.settings).accent2)}" aria-label="Cor do banner"/></div>
        <button class="btn small" data-action="pick-banner">${CI.camera} ${p.banner ? 'Trocar' : 'Escolher'}</button>${p.banner ? '<button class="btn small ghost" data-action="remove-banner">Remover</button>' : ''}</div>
      <div class="group-label" style="padding-top:12px">Moldura da foto</div>
      <div class="choices frames">${FRAMES.map(([id, name]) => `<button class="choice col frame-card ${(p.frame || 'ring') === id ? 'active' : ''}" data-frame="${id}">${check}${avatarHtml({ ...p, frame: id }, 'mid')}<div class="ct"><b>${name}</b></div></button>`).join('')}</div>
    </div>
    ${badgesPanel(badges, p, unlocked)}
    <div class="panel"><h3>Mais jogados</h3><div class="top-list">${topHtml}</div>
      <div class="note">As horas vêm da Steam e do tempo que a Lua mede enquanto um jogo de qualquer loja está aberto. As conquistas vêm da Steam.</div></div>
    ${accountPanel(acc)}`;
}

function badgesPanel(badges, p, unlocked) {
  if (!badges.length) return '';
  const groups = (cfg.rarities && cfg.rarities.length ? cfg.rarities : Object.keys(RARITY).map((id) => ({ id, name: RARITY[id].name })));
  const sc = new Set(p.showcase || []);
  const tile = (b) => `<button class="badge-tile r-${b.rarity} ${b.unlocked ? '' : 'locked'} ${sc.has(b.id) ? 'shown' : ''}" ${b.unlocked ? `data-showcase="${b.id}"` : 'disabled'} title="${b.unlocked ? (sc.has(b.id) ? 'Tirar do perfil' : 'Mostrar no perfil') : 'Ainda bloqueada'}">
      ${sc.has(b.id) ? check : ''}${badgeSvg(b, { size: 58, unique: p.unique })}
      <b>${esc(b.rarity === 'unica' ? (p.unique && p.unique.name) || b.name : b.name)}</b><small>${esc(b.desc)}</small>
      ${b.unlocked ? `<span class="rar">${RARITY[b.rarity].name}</span>` : `<span class="bar"><i style="width:${b.pct}%"></i></span><span class="prog">${esc(fmtProgress(b))}</span>`}
    </button>`;
  const sections = groups.map((g) => {
    const list = badges.filter((b) => b.rarity === g.id);
    if (!list.length) return '';
    const anim = g.id === 'epica' || g.id === 'lendaria' ? '<span class="pill accent">animadas</span>' : g.id === 'unica' ? '<span class="pill">personalizável</span>' : '';
    return `<div class="group-label r-label r-${g.id}">${esc(g.name === 'Única' ? 'Única' : g.name + (list.length > 1 ? 's' : ''))} ${anim}</div><div class="badge-grid">${list.map(tile).join('')}</div>${g.id === 'unica' ? uniqueEditor(p.unique || {}) : ''}`;
  }).join('');
  return `<div class="panel"><h3><span class="grow">Insígnias</span><span class="pill accent" style="text-transform:none;letter-spacing:0">${unlocked} de ${badges.length}</span></h3>
    <div class="note" style="padding-top:2px">Toque numa insígnia conquistada para mostrar no seu perfil (até 3). Épicas e lendárias são animadas.</div>
    ${sections}<div style="height:8px"></div></div>`;
}

function uniqueEditor(u) {
  const shapes = Object.keys(BADGE_SHAPES).map((id) => `<button class="u-shape ${u.shape === id ? 'active' : ''}" data-ushape="${id}" title="${SHAPE_NAMES[id]}"><svg viewBox="0 0 64 64"><path d="${BADGE_SHAPES[id]}"/></svg></button>`).join('');
  const icons = UNIQUE_ICON_IDS.map((id) => `<button class="u-icon ${u.icon === id ? 'active' : ''}" data-uicon="${id}"><svg viewBox="0 0 24 24"><path d="${BI[id]}" fill-rule="evenodd"/></svg></button>`).join('');
  return `<div class="unique-ed">
    <div class="ue-row"><span class="ue-l">Nome</span><input class="ue-name" data-uname maxlength="24" value="${esc(u.name || '')}" spellcheck="false" aria-label="Nome da insígnia única"/></div>
    <div class="ue-row"><span class="ue-l">Forma</span><div class="ue-opts">${shapes}</div></div>
    <div class="ue-row"><span class="ue-l">Ícone</span><div class="ue-opts">${icons}</div></div>
    <div class="ue-row"><span class="ue-l">Cores</span><div class="ue-opts">
      <label class="ue-color"><input type="color" data-ucolor="color" value="${esc(u.color || '#7d8cff')}"/><span>Cor da insígnia</span></label>
      <label class="ue-color"><input type="color" data-ucolor="iconColor" value="${esc(u.iconColor || '#ffffff')}"/><span>Cor do ícone</span></label></div></div>
  </div>`;
}

function accountPanel(acc) {
  const others = (state.accounts.accounts || []).length;
  if (!acc) {
    return `<div class="panel"><h3>Conta</h3>
      <div class="setting"><div class="txt"><div class="t">Sem conta</div><div class="d">${others ? 'Há contas neste computador. Entre em uma delas ou crie a sua.' : 'Crie uma conta para ter perfil próprio, @usuário e senha.'}</div></div>
        ${others ? '<button class="btn small" data-action="acc-switch">Entrar</button>' : ''}<button class="btn small primary" data-action="acc-create">Criar conta</button></div></div>`;
  }
  return `<div class="panel"><h3>Conta</h3>
    <div class="setting"><div class="txt"><div class="t">Nome de usuário</div><div class="d">@${esc(acc.username)}</div></div><button class="btn small" data-action="acc-username">Alterar</button></div>
    <div class="setting"><div class="txt"><div class="t">Senha ${acc.hasPassword ? '<span class="pill ok">protegida</span>' : '<span class="pill warn">sem senha</span>'}</div><div class="d">${acc.hasPassword ? 'A Lua pede a senha ao entrar nesta conta.' : 'Qualquer pessoa neste computador entra no seu perfil.'}</div></div>
      <button class="btn small" data-action="acc-password">${acc.hasPassword ? 'Alterar senha' : 'Definir senha'}</button>${acc.hasPassword ? '<button class="btn small ghost" data-action="acc-remove-password">Remover</button>' : ''}</div>
    ${acc.hasPassword ? `<label class="setting"><div class="txt"><div class="t">Manter conectado</div><div class="d">Entra direto nesta conta ao abrir a Lua, sem pedir a senha.</div></div><span class="switch"><input type="checkbox" data-keep-signed ${state.accounts.keepSignedIn ? 'checked' : ''}/><span></span></span></label>` : ''}
    <div class="setting"><div class="txt"><div class="t">Outras contas</div><div class="d">${others > 1 ? `${others} contas neste computador.` : 'Só a sua por enquanto.'}</div></div><button class="btn small" data-action="acc-switch">Trocar de conta</button><button class="btn small" data-action="acc-create">Criar outra</button></div>
    <div class="setting"><div class="txt"><div class="t">Sair</div><div class="d">Volta para a tela "Quem vai jogar?".</div></div><button class="btn small" data-action="acc-logout">Sair da conta</button></div>
    <div class="setting danger"><div class="txt"><div class="t">Excluir conta</div><div class="d">Apaga o perfil, a foto, o banner e as preferências desta conta. Os jogos e as horas jogadas continuam na biblioteca.</div></div><button class="btn small danger" data-action="acc-delete">Excluir</button></div>
    <div class="note">A senha fica só neste computador, guardada como um código que não dá para reverter. Ela protege o seu perfil de quem usa o mesmo PC; não criptografa os arquivos.</div>
  </div>`;
}

/* ---------- janelas de conta ---------- */
function field(id, label, { type = 'text', value = '', placeholder = '', prefix = '', max = 60, auto = 'off' } = {}) {
  return `<label class="fld"><span>${label}</span><div class="fld-in">${prefix ? `<i>${prefix}</i>` : ''}<input id="${id}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" maxlength="${max}" autocomplete="${auto}" spellcheck="false"/></div></label>`;
}

function usernameModal() {
  const acc = state.accounts.current;
  openModal(`<div class="kicker">Conta</div><h2>Nome de usuário</h2><p class="muted">Aparece embaixo do nome do perfil. Letras sem acento, números, ponto e sublinhado.</p>
    ${field('fUser', 'Usuário', { value: acc ? acc.username : '', prefix: '@', max: 20 })}<div class="form-err" id="fErr"></div>
    <div class="modal-actions"><button class="btn ghost" data-close-modal>Cancelar</button><button class="btn primary" data-action="acc-save-username">Salvar</button></div>`, 'form');
}

function passwordModal() {
  const acc = state.accounts.current;
  openModal(`<div class="kicker">Conta</div><h2>${acc.hasPassword ? 'Alterar senha' : 'Definir senha'}</h2><p class="muted">Pelo menos 4 caracteres. A Lua não consegue recuperar a senha: a dica ajuda você a lembrar.</p>
    ${acc.hasPassword ? field('fCur', 'Senha atual', { type: 'password', max: 128, auto: 'current-password' }) : ''}
    ${field('fNew', 'Nova senha', { type: 'password', max: 128, auto: 'new-password' })}
    ${field('fNew2', 'Repita a nova senha', { type: 'password', max: 128, auto: 'new-password' })}
    ${field('fHint', 'Dica (opcional)', { value: acc.hint || '', placeholder: 'Algo que só você entende', max: 60 })}<div class="form-err" id="fErr"></div>
    <div class="modal-actions"><button class="btn ghost" data-close-modal>Cancelar</button><button class="btn primary" data-action="acc-save-password">Salvar senha</button></div>`, 'form');
}

function removePasswordModal() {
  openModal(`<div class="kicker">Conta</div><h2>Remover a senha</h2><p class="muted">Sem senha, qualquer pessoa neste computador entra no seu perfil.</p>
    ${field('fCur', 'Senha atual', { type: 'password', max: 128, auto: 'current-password' })}<div class="form-err" id="fErr"></div>
    <div class="modal-actions"><button class="btn ghost" data-close-modal>Cancelar</button><button class="btn primary" data-action="acc-confirm-remove-password">Remover senha</button></div>`, 'form');
}

function deleteModal() {
  const acc = state.accounts.current;
  openModal(`<div class="kicker">Conta</div><h2>Excluir @${esc(acc.username)}?</h2><p class="muted">O perfil, a foto, o banner, as insígnias escolhidas e as preferências do Descobrir desta conta serão apagados. Isso não pode ser desfeito.</p>
    ${acc.hasPassword ? field('fCur', 'Senha da conta', { type: 'password', max: 128, auto: 'current-password' }) : ''}<div class="form-err" id="fErr"></div>
    <div class="modal-actions"><button class="btn ghost" data-close-modal>Cancelar</button><button class="btn danger" data-action="acc-confirm-delete">Excluir conta</button></div>`, 'form');
}

const formErr = (msg) => { const el = document.getElementById('fErr'); if (el) el.textContent = msg || ''; if (msg) sfx('error'); };
const val = (id) => { const el = document.getElementById(id); return el ? el.value : ''; };
const cleanErr = (e) => String(e && e.message ? e.message : e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');

/** Trata cliques do perfil. Devolve true se tratou. */
async function profileClick(t) {
  if (t.dataset.frame) { sfx('click'); await saveProfile({ frame: t.dataset.frame }); return true; }
  if (t.dataset.showcase) {
    const cur = (cfg.profile && cfg.profile.showcase) || [];
    const id = t.dataset.showcase;
    let next;
    if (cur.includes(id)) next = cur.filter((x) => x !== id);
    else {
      if (cur.length >= 3) { toast('Você já mostra 3 insígnias. Tire uma para colocar outra.'); return true; }
      next = [...cur, id];
    }
    sfx(cur.includes(id) ? 'click' : 'favorite');
    await saveProfile({ showcase: next });
    return true;
  }
  if (t.dataset.ushape || t.dataset.uicon) {
    sfx('click');
    await saveProfile({ unique: t.dataset.ushape ? { shape: t.dataset.ushape } : { icon: t.dataset.uicon } });
    return true;
  }
  switch (t.dataset.action) {
    case 'pick-avatar':
    case 'pick-banner': {
      sfx('click');
      const p = await call(() => api.pickProfileImage(t.dataset.action === 'pick-banner' ? 'banner' : 'avatar'));
      if (p) { cfg.profile = p; await loadProfile(); rerenderPage(); sfx('success'); }
      return true;
    }
    case 'remove-avatar':
    case 'remove-banner': {
      sfx('click');
      const p = await call(() => api.removeProfileImage(t.dataset.action === 'remove-banner' ? 'banner' : 'avatar'));
      if (p) { cfg.profile = p; await loadProfile(); rerenderPage(); }
      return true;
    }
    case 'acc-create': sfx('click'); showAuth('create'); return true;
    case 'acc-switch': sfx('click'); await call(() => api.logout()); return true;
    case 'acc-logout': sfx('click'); await call(() => api.logout()); return true;
    case 'acc-username': sfx('click'); usernameModal(); return true;
    case 'acc-password': sfx('click'); passwordModal(); return true;
    case 'acc-remove-password': sfx('click'); removePasswordModal(); return true;
    case 'acc-delete': sfx('click'); deleteModal(); return true;
    case 'acc-save-username':
      try { await api.changeUsername(val('fUser')); closeModal(); sfx('success'); toast('Nome de usuário atualizado.'); } catch (e) { formErr(cleanErr(e)); }
      return true;
    case 'acc-save-password': {
      if (val('fNew') !== val('fNew2')) { formErr('As duas senhas não são iguais.'); return true; }
      try { await api.setPassword({ current: val('fCur'), next: val('fNew'), hint: val('fHint') }); closeModal(); sfx('success'); toast('Senha salva. Ela será pedida ao entrar nesta conta.'); } catch (e) { formErr(cleanErr(e)); }
      return true;
    }
    case 'acc-confirm-remove-password':
      try { await api.setPassword({ current: val('fCur'), remove: true }); closeModal(); toast('Senha removida.'); } catch (e) { formErr(cleanErr(e)); }
      return true;
    case 'acc-confirm-delete':
      try { await api.deleteAccount(val('fCur')); closeModal(); toast('Conta excluída.'); } catch (e) { formErr(cleanErr(e)); }
      return true;
    default: return false;
  }
}

document.addEventListener('input', (e) => {
  const el = e.target;
  if (!el.dataset) return;
  if (el.dataset.profile && el.tagName !== 'SELECT') saveProfileSoon({ [el.dataset.profile]: el.value });
  if (el.dataset.uname !== undefined) {
    clearTimeout(profileTimer);
    profileTimer = setTimeout(() => saveProfile({ unique: { name: el.value } }, { rerender: false }), 450);
  }
});

document.addEventListener('change', async (e) => {
  const el = e.target;
  if (!el.dataset) return;
  if (el.dataset.profile === 'favoriteGameId') {
    const p = await call(() => api.setProfile({ favoriteGameId: el.value }));
    if (p) { cfg.profile = p; rerenderPage(); sfx('favorite'); }
    return;
  }
  if (el.dataset.pcolor) { await saveProfile({ [el.dataset.pcolor]: el.value }); return; }
  if (el.dataset.ucolor) { await saveProfile({ unique: { [el.dataset.ucolor]: el.value } }); return; }
  if (el.dataset.keepSigned !== undefined) { sfx('toggle', el.checked); await call(() => api.setKeepSignedIn(el.checked)); state.accounts.keepSignedIn = el.checked; }
});

/* ---------- tela de entrada ---------- */
const auth = { mode: 'pick', id: '', error: '', hint: '', busy: false };

function syncAuth() {
  if (state.accounts.needsLogin) showAuth(auth.mode === 'create' ? 'create' : 'pick');
  else hideAuth();
}

function showAuth(mode = 'pick', id = '') {
  auth.mode = mode;
  auth.id = id;
  auth.error = '';
  auth.hint = '';
  const list = state.accounts.accounts || [];
  if (mode === 'pick' && list.length === 1) { auth.mode = 'password'; auth.id = list[0].id; }
  if (mode === 'pick' && !list.length) auth.mode = 'create';
  renderAuth();
  $('#auth').hidden = false;
  document.body.classList.add('locked');
  closeDetail();
}

function hideAuth() {
  $('#auth').hidden = true;
  document.body.classList.remove('locked');
}

function renderAuth() {
  const list = state.accounts.accounts || [];
  const s = state.settings;
  const brand = `<div class="auth-brand">${window.LuaTheme.appIcon(s, 76)}<h1>Lua</h1></div>`;
  let body = '';
  if (auth.mode === 'pick') {
    body = `<h2>Quem vai jogar?</h2><div class="auth-accounts">
      ${list.map((a) => `<button class="auth-acc" data-auth-pick="${esc(a.id)}">${avatarHtml({ name: a.name, avatar: a.avatar, frame: 'ring' }, 'av-auth')}<b>${esc(a.name)}</b><span>@${esc(a.username)}${a.hasPassword ? ` <i class="lk">${'<svg viewBox="0 0 24 24"><path d="' + BI.lock + '"/></svg>'}</i>` : ''}</span></button>`).join('')}
      <button class="auth-acc add" data-auth-mode="create"><span class="avatar av-auth plus">+</span><b>Criar conta</b><span>nova pessoa</span></button></div>`;
  } else if (auth.mode === 'password') {
    const a = list.find((x) => x.id === auth.id) || list[0];
    if (!a) { auth.mode = 'create'; return renderAuth(); }
    body = `<div class="auth-one">${avatarHtml({ name: a.name, avatar: a.avatar, frame: 'ring' }, 'av-auth big')}<h2>${esc(a.name)}</h2><div class="auth-user">@${esc(a.username)}</div>
      ${a.hasPassword ? `${field('aPass', 'Senha', { type: 'password', max: 128, auto: 'current-password' })}
      <label class="auth-check"><input type="checkbox" id="aKeep"/> Manter conectado neste computador</label>` : '<p class="muted">Esta conta não tem senha.</p>'}
      <div class="form-err">${esc(auth.error)}</div>${auth.hint ? `<div class="auth-hint">Dica: ${esc(auth.hint)}</div>` : ''}
      <button class="btn primary wide" data-auth-login="${esc(a.id)}" ${auth.busy ? 'disabled' : ''}>Entrar</button>
      ${list.length > 1 ? '<button class="link-btn" data-auth-mode="pick">Trocar de conta</button>' : '<button class="link-btn" data-auth-mode="create">Criar outra conta</button>'}</div>`;
  } else {
    body = `<div class="auth-form"><h2>Criar conta</h2><p class="muted">Seu perfil na Lua: nome, @usuário e senha. Fica só neste computador.</p>
      ${field('cName', 'Nome do perfil', { placeholder: 'Como você quer aparecer', max: 40 })}
      ${field('cUser', 'Nome de usuário', { prefix: '@', placeholder: 'seu.usuario', max: 20 })}
      <div class="two">${field('cPass', 'Senha', { type: 'password', max: 128, auto: 'new-password' })}${field('cPass2', 'Repita a senha', { type: 'password', max: 128, auto: 'new-password' })}</div>
      ${field('cHint', 'Dica da senha (opcional)', { placeholder: 'Algo que só você entende', max: 60 })}
      <label class="auth-check"><input type="checkbox" id="cKeep"/> Manter conectado neste computador</label>
      <div class="form-err">${esc(auth.error)}</div>
      <button class="btn primary wide" data-auth-create ${auth.busy ? 'disabled' : ''}>Criar conta e entrar</button>
      ${list.length ? '<button class="link-btn" data-auth-mode="pick">Já tenho conta</button>' : ''}
      ${!state.accounts.needsLogin ? '<button class="link-btn" data-auth-cancel>Agora não</button>' : ''}</div>`;
  }
  $('#auth').innerHTML = `<div class="auth-bg"></div><div class="auth-in">${brand}${body}</div>`;
  const focus = $('#auth input');
  if (focus) setTimeout(() => focus.focus(), 40);
}

/** Cliques da tela de entrada. Devolve true se tratou. */
async function authClick(t) {
  if (!t.closest('#auth')) return false;
  if (t.dataset.authPick) { sfx('click'); auth.mode = 'password'; auth.id = t.dataset.authPick; auth.error = ''; auth.hint = ''; renderAuth(); return true; }
  if (t.dataset.authMode) { sfx('click'); auth.mode = t.dataset.authMode; auth.error = ''; auth.hint = ''; if (auth.mode === 'pick' && (state.accounts.accounts || []).length === 1) auth.mode = 'password'; renderAuth(); return true; }
  if (t.dataset.authCancel !== undefined) { sfx('close'); hideAuth(); return true; }
  if (t.dataset.authLogin) {
    auth.busy = true;
    try {
      const r = await api.login(t.dataset.authLogin, val('aPass'), Boolean(document.getElementById('aKeep') && document.getElementById('aKeep').checked));
      if (r && r.ok) { sfx('success'); auth.error = ''; } else { auth.error = 'Senha incorreta.'; auth.hint = (r && r.hint) || ''; sfx('error'); }
    } catch (e) { auth.error = cleanErr(e); sfx('error'); }
    auth.busy = false;
    if (!$('#auth').hidden) renderAuth();
    return true;
  }
  if (t.dataset.authCreate !== undefined) {
    if (val('cPass') !== val('cPass2')) { auth.error = 'As duas senhas não são iguais.'; sfx('error'); renderAuthKeep(); return true; }
    auth.busy = true;
    try {
      await api.createAccount({ name: val('cName'), username: val('cUser'), password: val('cPass'), hint: val('cHint'), remember: Boolean(document.getElementById('cKeep') && document.getElementById('cKeep').checked) });
      sfx('success');
      auth.error = '';
      hideAuth();
      toast('Conta criada. Bem-vindo(a) à Lua!');
    } catch (e) { auth.error = cleanErr(e); sfx('error'); renderAuthKeep(); }
    auth.busy = false;
    return true;
  }
  return true;
}

/** Mostra o erro sem apagar o que já foi digitado no formulário. */
function renderAuthKeep() {
  const keep = {};
  $('#auth').querySelectorAll('input').forEach((i) => { keep[i.id] = i.type === 'checkbox' ? i.checked : i.value; });
  auth.busy = false;
  renderAuth();
  for (const [id, v] of Object.entries(keep)) { const i = document.getElementById(id); if (i) { if (i.type === 'checkbox') i.checked = v; else i.value = v; } }
}

// Sugestão de @usuário a partir do nome, enquanto o campo de usuário está vazio
document.addEventListener('input', (e) => {
  if (e.target.id !== 'cName') return;
  const u = document.getElementById('cUser');
  if (!u || (u.value && u.dataset.auto !== '1')) return;
  u.value = e.target.value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, '.').replace(/[^a-z0-9_.]/g, '').slice(0, 20);
  u.dataset.auto = '1';
});
document.addEventListener('input', (e) => { if (e.target.id === 'cUser') e.target.dataset.auto = '0'; });

// Enter envia o formulário aberto (entrada, criação de conta ou janela)
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || e.target.type === 'checkbox') return;
  const scope = e.target.closest('#auth, .modal-card.form');
  if (!scope) return;
  const btn = scope.querySelector('[data-auth-login], [data-auth-create], .modal-actions .btn.primary, .modal-actions .btn.danger');
  if (btn) { e.preventDefault(); btn.click(); }
});

async function onAccountChanged(s) {
  const wasLocked = state.accounts.needsLogin;
  state.accounts = { ...state.accounts, ...s };
  await loadProfile();
  syncAuth();
  if (state.section === 'settings') rerenderPage();
  else if (state.section === 'discover') { disc.data = null; render(); }
  else renderSidebar();
  if (wasLocked && !s.needsLogin) showWhatsNew(false);
}
