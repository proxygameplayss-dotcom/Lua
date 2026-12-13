'use strict';
/* Interface da Lua. Fala com o processo principal apenas por window.lua (preload). */

const api = window.lua;

const STORES = {
  steam: { name: 'Steam', color: 'var(--steam)' },
  epic: { name: 'Epic Games', color: 'var(--epic)' },
  gog: { name: 'GOG', color: 'var(--gog)' },
  battlenet: { name: 'Battle.net', color: 'var(--battlenet)' },
  xbox: { name: 'Xbox', color: 'var(--xbox)' },
  renpy: { name: "Ren'Py", color: '#f09ac7' },
  rockstar: { name: 'Rockstar Games Launcher', color: 'var(--rockstar)' },
  manual: { name: 'Adicionados por você', color: 'var(--accent)' },
};

const CATEGORY = {
  nvme: 'SSD NVMe', ssd: 'SSD', hdd: 'HD', usb: 'Dispositivo USB / removível', network: 'Unidade de rede', optical: 'Unidade óptica', disk: 'Disco',
};

const ICONS = {
  library: '<svg viewBox="0 0 24 24"><path d="M4 4h4v16H4zM10 4h4v16h-4zM16.2 4.6l3.9-1 3.8 15.5-3.9 1z" transform="translate(-1 0)"/></svg>',
  compass: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm4.6 3.4-2.3 6.9-6.9 2.3 2.3-6.9 6.9-2.3ZM12 10.6a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Z"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
  starOutline: '<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Zm0 4.5-1.4 2.9-3.2.5 2.3 2.2-.5 3.2 2.8-1.5 2.8 1.5-.5-3.2 2.3-2.2-3.2-.5L12 7.5Z"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm1 3v5.4l3.6 2.1-1 1.7L11 13.5V7h2Z"/></svg>',
  drive: '<svg viewBox="0 0 24 24"><path d="M5 4h14l2 9v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5l2-9Zm1.6 2-1.5 7h13.8l-1.5-7H6.6ZM5 15v3h14v-3H5Zm11 .8a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z"/></svg>',
  usb: '<svg viewBox="0 0 24 24"><path d="M8 2h8v6h1a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h1V2Zm2 2v4h4V4h-4Zm-3 6v10h10V10H7Z"/></svg>',
  network: '<svg viewBox="0 0 24 24"><path d="M4 3h16v8H4V3Zm2 2v4h12V5H6Zm5 8h2v3h6v2h-6v3h-2v-3H5v-2h6v-3Z"/></svg>',
  hidden: '<svg viewBox="0 0 24 24"><path d="M3.3 2 22 20.7l-1.4 1.4-3.3-3.3A10.6 10.6 0 0 1 12 20C6.5 20 2.7 15.6 1.5 12a12 12 0 0 1 3.9-5.4L1.9 3.4 3.3 2Zm3.6 6A9.6 9.6 0 0 0 3.6 12 8.8 8.8 0 0 0 12 18c1.4 0 2.7-.3 3.8-.8l-1.9-1.9A4 4 0 0 1 8.7 10L6.9 8Zm5.1-4c5.5 0 9.3 4.4 10.5 8a11.8 11.8 0 0 1-3 4.6l-1.4-1.4c1-.9 1.8-2 2.3-3.2A8.8 8.8 0 0 0 12 6c-.8 0-1.6.1-2.3.3L8.1 4.7C9.3 4.2 10.6 4 12 4Z"/></svg>',
  settings: '<svg viewBox="0 0 24 24"><path d="m13.8 2 .5 2.6c.6.2 1.2.5 1.7.9l2.5-.9 1.8 3.1-2 1.7a7 7 0 0 1 0 2l2 1.7-1.8 3.1-2.5-.9c-.5.4-1.1.7-1.7.9l-.5 2.6h-3.6l-.5-2.6a7 7 0 0 1-1.7-.9l-2.5.9-1.8-3.1 2-1.7a7 7 0 0 1 0-2l-2-1.7 1.8-3.1 2.5.9c.5-.4 1.1-.7 1.7-.9l.5-2.6h3.6ZM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5Z"/></svg>',
  folder: '<svg viewBox="0 0 24 24"><path d="M3 5a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5Zm2 0v13h14V7h-7.8l-2-2H5Z"/></svg>',
  external: '<svg viewBox="0 0 24 24"><path d="M14 3h7v7h-2V6.4l-9.3 9.3-1.4-1.4L17.6 5H14V3ZM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="m6.4 5 5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z"/></svg>',
  info: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm-1 9v6h2v-6h-2Zm0-4v2h2V7h-2Z"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24"><path d="M12 2c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Zm6 11c.3 2.5 1.3 3.5 3.8 3.8-2.5.3-3.5 1.3-3.8 3.8-.3-2.5-1.3-3.5-3.8-3.8 2.5-.3 3.5-1.3 3.8-3.8Z"/></svg>',
  chevL: '<svg viewBox="0 0 24 24"><path d="m14.6 5 1.4 1.4L10.4 12l5.6 5.6-1.4 1.4-7-7z"/></svg>',
  chevR: '<svg viewBox="0 0 24 24"><path d="M9.4 5 8 6.4l5.6 5.6L8 17.6 9.4 19l7-7z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7V4Z"/></svg>',
  chevD: '<svg viewBox="0 0 24 24"><path d="m5 8.6 1.4-1.4 5.6 5.6 5.6-5.6L19 8.6l-7 7z"/></svg>',
};

/* Modos de exibição da biblioteca */
const VIEWS = [
  ['posters', 'Pôsteres', 'Capas em pé, em grade', '<svg viewBox="0 0 24 24"><path d="M3 4h5v9H3zM9.5 4h5v9h-5zM16 4h5v9h-5zM3 15h5v3H3zM9.5 15h5v3h-5zM16 15h5v3h-5z"/></svg>'],
  ['banners', 'Banners', 'Capas deitadas, mais largas', '<svg viewBox="0 0 24 24"><path d="M3 5h8v5.5H3zM13 5h8v5.5h-8zM3 13.5h8V19H3zM13 13.5h8V19h-8z"/></svg>'],
  ['column', 'Coluna', 'Cartões grandes, um embaixo do outro', '<svg viewBox="0 0 24 24"><path d="M3 4h7v6H3zM12 5h9v1.8h-9zM12 8h6v1.6h-6zM3 14h7v6H3zM12 15h9v1.8h-9zM12 18h6v1.6h-6z"/></svg>'],
  ['details', 'Detalhes', 'Tabela com todas as informações', '<svg viewBox="0 0 24 24"><path d="M3 4h18v3.2H3zM3 9.2h18v1.8H3zM3 13h18v1.8H3zM3 16.8h18v1.8H3z"/></svg>'],
  ['list', 'Lista', 'Uma linha por jogo, compacta', '<svg viewBox="0 0 24 24"><path d="M3 5h3v3H3zM8 5.6h13v1.8H8zM3 10.5h3v3H3zM8 11.1h13v1.8H8zM3 16h3v3H3zM8 16.6h13v1.8H8z"/></svg>'],
  ['shelves', 'Prateleiras', 'Seções que rolam para o lado', '<svg viewBox="0 0 24 24"><path d="M3 4h4v6H3zM8.5 4h4v6h-4zM14 4h4v6h-4zM19.5 4H21v6h-1.5zM3 14h4v6H3zM8.5 14h4v6h-4zM14 14h4v6h-4zM19.5 14H21v6h-1.5z"/></svg>'],
  ['tiles', 'Cartões', 'Arte deitada com nome e detalhes', '<svg viewBox="0 0 24 24"><path d="M3 3h8v6H3zM3 10.4h6v1.5H3zM13 3h8v6h-8zM13 10.4h6v1.5h-6zM3 13h8v6H3zM3 20.4h6v1.5H3zM13 13h8v6h-8zM13 20.4h6v1.5h-6z"/></svg>'],
  ['timeline', 'Linha do tempo', 'Agrupados por quando você jogou', '<svg viewBox="0 0 24 24"><path d="M5.2 3h1.6v18H5.2zM3.5 4.5h5v3h-5zM10 5h11v2H10zM3.5 10.5h5v3h-5zM10 11h8v2h-8zM3.5 16.5h5v3h-5zM10 17h10v2H10z"/></svg>'],
  ['icons', 'Ícones', 'Ícones pequenos, como na área de trabalho', '<svg viewBox="0 0 24 24"><path d="M3.5 3h4v4h-4zM3.5 8.3h4v1.2h-4zM10 3h4v4h-4zM10 8.3h4v1.2h-4zM16.5 3h4v4h-4zM16.5 8.3h4v1.2h-4zM3.5 13h4v4h-4zM3.5 18.3h4v1.2h-4zM10 13h4v4h-4zM10 18.3h4v1.2h-4zM16.5 13h4v4h-4zM16.5 18.3h4v1.2h-4z"/></svg>'],
  ['mosaic', 'Mosaico', 'Muitas capas pequenas', '<svg viewBox="0 0 24 24"><path d="M3 3h4v4H3zM8.7 3h4v4h-4zM14.3 3h4v4h-4zM3 8.7h4v4H3zM8.7 8.7h4v4h-4zM14.3 8.7h4v4h-4zM3 14.3h4v4H3zM8.7 14.3h4v4h-4zM14.3 14.3h4v4h-4zM20 3h1v4h-1zM20 8.7h1v4h-1zM20 14.3h1v4h-1zM3 20h4v1H3zM8.7 20h4v1h-4zM14.3 20h4v1h-4z"/></svg>'],
];
const SHELF_NAMES = {
  recent: 'Jogados recentemente', favorites: 'Favoritos', most: 'Mais jogados', added: 'Adicionados recentemente',
  unplayed: 'Ainda não jogados', stores: 'Uma prateleira por loja', drives: 'Uma prateleira por disco',
};

const state = {
  library: { games: [], drives: [], stores: {}, warnings: [], scannedAt: null },
  info: { version: '' },
  settings: {},
  update: null,
  scanning: false,
  section: 'library', // library | discover | settings | game
  filter: 'all', // all | favorites | recent | hidden
  store: null,
  drive: null,
  search: '',
  sort: localStorage.getItem('lua.sort') || 'name',
  sortDir: 1,
  running: [],
  runningSince: {},
  gameId: null, // jogo aberto na página do jogo
  gameFrom: null, // de onde a página do jogo foi aberta (para o botão Voltar)
  accounts: { accounts: [], current: null, needsLogin: false },
};

/* ---------- aparência, sons e desempenho ---------- */
const sfx = (name, arg) => { if (window.LuaSound) window.LuaSound.play(name, arg); };
let chromeTimer = null;

function applyAppearance() {
  const s = state.settings;
  const look = window.LuaTheme.applySettings(s);
  window.LuaSound.configure({ sounds: s.sounds, sfxVolume: s.sfxVolume, soundPack: s.soundPack, sfxMap: s.sfxMap, music: s.music, musicTrack: s.musicTrack, musicVolume: s.musicVolume });
  syncGaming();
  const sky = $('#lunarSky');
  sky.dataset.sky = s.skyFx || 'ceu';
  sky.innerHTML = window.LuaTheme.moonIcon(look.theme, 340, s);
  stars.configure();
  renderBrand();
  clearTimeout(chromeTimer);
  chromeTimer = setTimeout(() => { api.setChrome({ bg: look.bg, symbol: look.text, light: look.kind === 'light' }).catch(() => {}); syncAppIcon(); }, 150);
}

/** O ícone da Lua no topo da barra lateral muda com o tema e com a cor da Lua. */
function renderBrand() {
  const el = document.getElementById('brandIcon');
  if (el) el.innerHTML = window.LuaTheme.appIcon(state.settings, 42);
}

/** Ícone da janela e da barra de tarefas no mesmo visual (desenhado aqui e enviado como PNG). */
let lastIconKey = '';
function syncAppIcon() {
  const s = state.settings;
  const key = [s.theme, s.accentColor, s.bgColor, s.moonColor, s.moonPhase].join('|');
  if (key === lastIconKey || !api.setAppIcon) return;
  lastIconKey = key;
  const svg = window.LuaTheme.appIcon(s, 256, { raw: true });
  const img = new Image();
  img.onload = () => {
    try {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      c.getContext('2d').drawImage(img, 0, 0, 256, 256);
      api.setAppIcon(c.toDataURL('image/png')).catch(() => {});
    } catch { /* sem canvas */ }
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

/** Salva configurações no processo principal e aplica na hora. */
async function saveSettings(patch, { quiet = false } = {}) {
  const s = await call(() => api.setSettings(patch));
  if (!s) return null;
  state.settings = s;
  applyAppearance();
  if (!quiet || state.section === 'settings') {
    if (state.section === 'settings') rerenderPage(); else render();
  }
  return s;
}

/** Jogo aberto: pausa música, vídeos e animações (se "Reduzir atividades" estiver ligado). */
function syncGaming() {
  const quiet = Boolean(state.settings.gameQuiet && state.running.length);
  document.body.classList.toggle('gaming', quiet);
  window.LuaSound.setPaused(quiet);
  document.querySelectorAll('video').forEach((v) => { if (quiet) v.pause(); else if (v.dataset.want === '1') v.play().catch(() => {}); });
}

/* ---------- fundo: arte do jogo e céu estrelado ---------- */
let bgArtTimer = null;
function setBgArt(game) {
  clearTimeout(bgArtTimer);
  bgArtTimer = setTimeout(() => {
    const el = $('#bgArt');
    if (!el) return;
    const src = game && (game.background || game.cover || game.image);
    const url = src && state.settings.fxDynBg !== false ? coverUrl(src) : null;
    if (!url) { el.classList.remove('on'); return; }
    if (el.dataset.url === url) { el.classList.add('on'); return; }
    el.classList.remove('on');
    setTimeout(() => { el.style.backgroundImage = `url("${url.replace(/"/g, '%22')}")`; el.dataset.url = url; el.classList.add('on'); }, 250);
  }, 260);
}

/*
 * Céu do fundo: fica atrás de tudo e é desenhado num único canvas.
 * Modos (Personalização > Fundo do aplicativo):
 *  - ceu: três camadas de estrelas em paralaxe, nebulosas lentas e estrelas cadentes com brilho
 *  - aurora: faixas de aurora ondulando no alto e poucas estrelas
 *  - constelacoes: pontos que derivam devagar e se ligam quando ficam perto
 *  - calmo: só estrelas piscando, sem movimento (o mais leve)
 * Respeita o limite de FPS, "Animações da interface", a janela escondida e o modo jogo.
 */
const stars = (() => {
  const canvas = document.getElementById('stars');
  const ctx = canvas.getContext('2d');
  const fog = document.createElement('canvas');
  const fctx = fog.getContext('2d');
  let FOG = 4;
  let W = 0;
  let H = 0;
  let layers = [];
  let nebulae = [];
  let nodes = [];
  let meteors = [];
  let raf = 0;
  let last = 0;
  let nextMeteor = 0;
  let built = '';
  let light = false;
  let color = '255,255,255';
  let acc = '170,182,255';
  let acc2 = '125,140,255';
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const mode = () => state.settings.skyFx || 'ceu';
  const wrap = (v, m) => ((v % m) + m) % m;

  function toRgb(str, fallback) {
    const v = String(str || '').trim();
    let m = /^#([0-9a-f]{6})$/i.exec(v);
    if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).join(',');
    m = /^#([0-9a-f]{3})$/i.exec(v);
    if (m) return [...m[1]].map((c) => parseInt(c + c, 16)).join(',');
    m = /rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(v);
    return m ? `${m[1]},${m[2]},${m[3]}` : fallback;
  }

  function build() {
    const m = mode();
    const area = W * H;
    const n = Math.round(area / (m === 'calmo' ? 15000 : m === 'aurora' ? 20000 : 11000));
    layers = [0.25, 0.55, 1].map((depth, i) => ({
      depth,
      stars: Array.from({ length: Math.max(4, Math.round(n * [0.52, 0.31, 0.17][i])) }, () => ({
        x: Math.random() * W, y: Math.random() * H, r: rnd(0.25, 0.65) + depth * 0.75, p: Math.random() * 6.283, s: rnd(0.35, 1.3),
      })),
    }));
    nebulae = Array.from({ length: 3 }, (_, i) => ({
      x: rnd(0.1, 0.9) * W, y: rnd(0.05, 0.75) * H, r: rnd(0.3, 0.5) * Math.max(W, H), vx: rnd(-5, 5), vy: rnd(-2.5, 2.5), c: i % 2,
    }));
    nodes = Array.from({ length: Math.min(90, Math.round(area / 24000)) }, () => ({
      x: Math.random() * W, y: Math.random() * H, vx: rnd(-7, 7), vy: rnd(-5, 5), r: rnd(0.8, 1.7), p: Math.random() * 6.283,
    }));
    meteors = [];
    nextMeteor = 0;
    built = m;
  }

  function resize() {
    const dpr = Math.min(3, window.devicePixelRatio || 1, Math.sqrt(12000000 / (innerWidth * innerHeight)));
    FOG = state.settings.perfPreset === 'leve' ? 6 : Math.max(1.5, 3 / dpr);
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    fog.width = Math.max(8, Math.ceil(W / FOG)); fog.height = Math.max(8, Math.ceil(H / FOG));
    build();
  }

  function drawStars(t, { drift = 0, parallax = 0, twinkle = 1 } = {}) {
    for (const L of layers) {
      const ox = drift * t * L.depth + mouse.x * parallax * L.depth;
      const oy = mouse.y * parallax * 0.6 * L.depth;
      for (const st of L.stars) {
        const a = (light ? 0.18 : 0.22) + (light ? 0.4 : 0.6) * (0.5 + 0.5 * Math.sin(t * st.s * twinkle + st.p)) * (0.55 + 0.45 * L.depth);
        ctx.fillStyle = `rgba(${color},${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(wrap(st.x + ox, W), wrap(st.y + oy, H), st.r, 0, 6.283); ctx.fill();
      }
    }
  }

  function drawNebulae(dt) {
    fctx.clearRect(0, 0, fog.width, fog.height);
    for (const nb of nebulae) {
      nb.x += nb.vx * dt; nb.y += nb.vy * dt;
      if (nb.x < -nb.r * 0.3 || nb.x > W + nb.r * 0.3) nb.vx *= -1;
      if (nb.y < -nb.r * 0.3 || nb.y > H + nb.r * 0.3) nb.vy *= -1;
      const x = (nb.x + mouse.x * 8) / FOG; const y = (nb.y + mouse.y * 6) / FOG; const r = nb.r / FOG;
      const g = fctx.createRadialGradient(x, y, 0, x, y, r);
      const c = nb.c ? acc2 : acc;
      g.addColorStop(0, `rgba(${c},${light ? 0.08 : 0.11})`); g.addColorStop(0.5, `rgba(${c},${light ? 0.03 : 0.045})`); g.addColorStop(1, `rgba(${c},0)`);
      fctx.fillStyle = g; fctx.fillRect(0, 0, fog.width, fog.height);
    }
    ctx.drawImage(fog, 0, 0, W, H);
  }

  function drawAurora(t) {
    fctx.clearRect(0, 0, fog.width, fog.height);
    const w = fog.width; const h = fog.height;
    for (let b = 0; b < 3; b++) {
      const c = b === 1 ? acc2 : acc;
      const base = h * (0.16 + b * 0.07);
      // Mantém a luz difusa nas duas bordas, acompanhando a altura da onda.
      const g = fctx.createLinearGradient(0, 0, 0, h);
      for (const [pos, alpha] of [[0,0],[.38,.035],[.62,.11],[.72,.145],[.82,.055],[1,0]]) {
        g.addColorStop(pos, `rgba(${c},${alpha * (light ? .65 : 1)})`);
      }
      fctx.fillStyle = g;
      fctx.save();
      for (let x = 0; x < w; x += 2) {
        const X = x * FOG;
        const y = base + (Math.sin(X * .0035 + t * .22 + b * 1.7) * 45 + Math.sin(X * .009 - t * .37 + b) * 12) / FOG;
        const height = h * (.32 + .095 * Math.sin(X * .0026 + t * .18 + b * 2.3));
        fctx.setTransform(1, 0, 0, height / h, x, y - height * .44);
        fctx.fillRect(0, 0, 2, h);
      }
      fctx.restore();
    }
    ctx.drawImage(fog, 0, 0, W, H);
  }

  function drawConstellations(t, dt) {
    const D = 140;
    const ox = mouse.x * 10; const oy = mouse.y * 8;
    for (const p of nodes) {
      p.x = wrap(p.x + p.vx * dt, W); p.y = wrap(p.y + p.vy * dt, H);
    }
    ctx.lineWidth = 0.8;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x; const dy = a.y - b.y;
        if (Math.abs(dx) > D || Math.abs(dy) > D) continue;
        const d = Math.hypot(dx, dy);
        if (d > D) continue;
        ctx.strokeStyle = `rgba(${light ? acc : color},${((1 - d / D) * (light ? 0.16 : 0.2)).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(a.x + ox, a.y + oy); ctx.lineTo(b.x + ox, b.y + oy); ctx.stroke();
      }
    }
    for (const p of nodes) {
      const al = 0.45 + 0.4 * Math.sin(t * 1.1 + p.p);
      ctx.fillStyle = `rgba(${color},${al.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(p.x + ox, p.y + oy, p.r, 0, 6.283); ctx.fill();
    }
  }

  function spawnMeteor() {
    const ang = rnd(2.62, 2.85); // para a esquerda e para baixo
    const sp = rnd(650, 980);
    meteors.push({ x: rnd(0.25, 1.05) * W, y: rnd(-0.05, 0.4) * H, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 0, max: rnd(0.7, 1.15), len: rnd(110, 190), w: rnd(1.1, 1.8) });
  }

  function drawMeteors(t, dt, every) {
    if (every && t > nextMeteor) {
      if (nextMeteor) spawnMeteor();
      nextMeteor = t + rnd(every[0], every[1]);
    }
    for (const m of meteors) {
      m.life += dt; m.x += m.vx * dt; m.y += m.vy * dt;
      const k = m.life / m.max;
      const fade = k < 0.15 ? k / 0.15 : 1 - Math.max(0, (k - 0.15) / 0.85);
      const sp = Math.hypot(m.vx, m.vy);
      const tx = m.x - (m.vx / sp) * m.len; const ty = m.y - (m.vy / sp) * m.len;
      const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
      g.addColorStop(0, `rgba(${color},${(0.9 * fade).toFixed(3)})`); g.addColorStop(0.3, `rgba(${acc},${(0.35 * fade).toFixed(3)})`); g.addColorStop(1, `rgba(${acc},0)`);
      ctx.strokeStyle = g; ctx.lineWidth = m.w; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
      const h = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 7);
      h.addColorStop(0, `rgba(${color},${(0.95 * fade).toFixed(3)})`); h.addColorStop(1, `rgba(${acc},0)`);
      ctx.fillStyle = h; ctx.beginPath(); ctx.arc(m.x, m.y, 7, 0, 6.283); ctx.fill();
    }
    meteors = meteors.filter((m) => m.life < m.max);
  }

  function frame(t, dt) {
    const m = mode();
    if (m !== built) build();
    ctx.clearRect(0, 0, W, H);
    if (m === 'calmo') { drawStars(t, { twinkle: 0.6 }); return; }
    if (m === 'aurora') { drawAurora(t); drawStars(t, { drift: 1.5, parallax: 6 }); drawMeteors(t, dt, [9, 18]); return; }
    if (m === 'constelacoes') { drawStars(t, { parallax: 5 }); drawConstellations(t, dt); drawMeteors(t, dt, [7, 15]); return; }
    drawNebulae(dt);
    drawStars(t, { drift: 3, parallax: 14 });
    drawMeteors(t, dt, [3.5, 9]);
  }

  const draw = (now) => {
    raf = requestAnimationFrame(draw);
    const fps = Math.min(state.settings.uiFps || 60, mode() === 'calmo' ? 24 : 60);
    if (fps && now - last < 1000 / fps - 2) return;
    const dt = Math.min(0.1, last ? (now - last) / 1000 : 0.016);
    last = now;
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 2.2);
    mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 2.2);
    frame(now / 1000, dt);
  };
  const want = () => state.settings.fxAnim !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.hidden && !document.body.classList.contains('gaming');
  const sync = () => {
    if (want()) { if (!raf) { resize(); last = 0; raf = requestAnimationFrame(draw); } return; }
    cancelAnimationFrame(raf); raf = 0;
    if (document.body.classList.contains('gaming') || document.hidden) { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
    // animações desligadas: um quadro parado, sem custo contínuo
    resize(); meteors = []; frame(0, 0);
  };
  addEventListener('resize', () => { if (raf) resize(); else sync(); });
  addEventListener('mousemove', (e) => { mouse.tx = (e.clientX / (W || 1)) * 2 - 1; mouse.ty = (e.clientY / (H || 1)) * 2 - 1; }, { passive: true });
  document.addEventListener('visibilitychange', sync);
  return {
    configure() {
      light = document.documentElement.classList.contains('kind-light');
      const css = getComputedStyle(document.documentElement);
      acc = toRgb(css.getPropertyValue('--accent'), '170,182,255');
      acc2 = toRgb(css.getPropertyValue('--accent-2'), '125,140,255');
      color = light ? acc2 : '255,255,255';
      canvas.style.opacity = light ? '0.6' : '0.9';
      if (raf) resize();
      sync();
    },
    sync,
  };
})();

/* ---------- vídeo de fundo (trailer da Steam) ---------- */
const videoCache = new Map();
async function attachVideo(container, gameId, cls) {
  if (!container || !state.settings.fxVideo) return;
  let url = videoCache.get(gameId);
  if (url === undefined) {
    url = await api.getVideo(gameId).catch(() => null);
    videoCache.set(gameId, url || null);
  }
  if (!url || !container.isConnected || container.querySelector('video')) return;
  const v = document.createElement('video');
  v.className = cls; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
  v.dataset.want = '1';
  v.src = url;
  v.addEventListener('playing', () => v.classList.add('on'), { once: true });
  v.addEventListener('error', () => v.remove(), { once: true });
  container.appendChild(v);
  if (!document.body.classList.contains('gaming')) v.play().catch(() => {});
}

/* ---------- utilitários ---------- */
const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function installedBytes(games) {
  const folders = new Map();
  for (const g of games) {
    if (g.available === false || !g.sizeBytes || g.extra?.noGameFiles) continue;
    const key = g.installPath?.toLowerCase().replace(/[\\/]+/g, '/').replace(/\/$/, '') || g.id;
    folders.set(key, Math.max(folders.get(key) || 0, g.sizeBytes));
  }
  let total = 0;
  for (const [dir, bytes] of folders) {
    let p = dir;
    while (p.includes('/')) {
      p = p.slice(0, p.lastIndexOf('/'));
      if (folders.has(p)) break;
    }
    if (p === dir || !folders.has(p)) total += bytes;
  }
  return total;
}

function formatBytes(n, { zero = 'n/d' } = {}) {
  if (!n || n <= 0) return zero;
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toLocaleString('pt-BR', { maximumFractionDigits: v >= 100 ? 0 : 1 })} ${units[i]}`;
}

function timeAgo(ts) {
  if (!ts) return 'Nunca';
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'agora mesmo';
  const m = Math.round(s / 60);
  if (m < 60) return `há ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  if (d < 30) return `há ${d} ${d === 1 ? 'dia' : 'dias'}`;
  return new Date(ts).toLocaleDateString('pt-BR');
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function initials(title) {
  const words = String(title).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function placeholderHtml(game) {
  const h = hash(game.title || game.id);
  const a = h % 360;
  const b = (a + 40 + (h >> 8) % 60) % 360;
  const style = `background: linear-gradient(150deg, hsl(${a} 55% 42%), hsl(${b} 60% 18%));`;
  const top = game.icon
    ? `<img class="ph-icon" alt="" src="${esc(game.icon)}" />`
    : `<div class="ph-initials">${esc(initials(game.title))}</div>`;
  return `<div class="placeholder ${game.icon ? 'has-icon' : ''}" style="${style}">${top}<div class="ph-title">${esc(game.title)}</div></div>`;
}

function coverUrl(src) {
  if (!src) return null;
  if (/^(https?:|data:|file:)/i.test(src)) return src;
  // caminho local do Windows ou Unix
  const p = src.replace(/\\/g, '/');
  return 'file:///' + encodeURI(p.replace(/^\/+/, '')).replace(/#/g, '%23').replace(/\?/g, '%3F');
}

const lazy = () => (state.settings.fxLazy === false ? 'eager' : 'lazy');

function coverHtml(game) {
  if (!game.cover) return placeholderHtml(game);
  const fallbacks = (game.coverFallbacks || []).map(coverUrl);
  return `<img loading="${lazy()}" decoding="async" alt="" src="${esc(coverUrl(game.cover))}" data-fallbacks="${esc(JSON.stringify(fallbacks))}" data-gid="${esc(game.id)}" />`;
}

/** Appid da Steam do jogo (próprio, ou da capa encontrada na Steam). */
function steamAppId(g) {
  if (g.store === 'steam') return g.storeId;
  const m = /\/apps\/(\d+)\//.exec(g.cover || '');
  return m ? m[1] : null;
}

/** Arte deitada (banner): o cabeçalho da Steam quando existe; senão, a capa sobre um fundo desfocado. */
function bannerHtml(g) {
  if (g.banner) {
    const fallbacks = [g.cover, ...(g.coverFallbacks || [])].filter(Boolean).map(coverUrl);
    return `<img class="ban-img" loading="${lazy()}" decoding="async" alt="" src="${esc(coverUrl(g.banner))}" data-fallbacks="${esc(JSON.stringify(fallbacks))}" data-gid="${esc(g.id)}" />`;
  }
  const id = steamAppId(g);
  if (id) {
    const fallbacks = [`https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/header.jpg`, ...[g.cover, ...(g.coverFallbacks || [])].filter(Boolean).map(coverUrl)];
    return `<img class="ban-img" loading="${lazy()}" decoding="async" alt="" src="https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${esc(id)}/header.jpg" data-fallbacks="${esc(JSON.stringify(fallbacks))}" data-gid="${esc(g.id)}" />`;
  }
  const bg = g.cover ? `style="background-image:url('${esc(coverUrl(g.cover))}')"` : '';
  return `<div class="ban-fb"><div class="ban-blur" ${bg}></div><div class="ban-cover">${coverHtml(g)}</div><div class="ban-name">${esc(g.title)}</div></div>`;
}

// Quando uma capa falha, tenta a próxima; sem mais opções, usa o gerado.
document.addEventListener('error', (e) => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement)) return;
  let list = [];
  try { list = JSON.parse(img.dataset.fallbacks || '[]'); } catch { list = []; }
  if (list.length) {
    img.dataset.fallbacks = JSON.stringify(list.slice(1));
    img.src = list[0];
    return;
  }
  if (img.dataset.gid) {
    const game = state.library.games.find((g) => g.id === img.dataset.gid);
    if (game) img.outerHTML = img.classList.contains('ban-img') ? bannerHtml({ ...game, cover: null, banner: null, store: '_' }) : placeholderHtml(game);
    return;
  }
  if (img.dataset.ph !== undefined) img.replaceWith(Object.assign(document.createElement('div'), { className: 'art-ph', textContent: img.dataset.ph }));
}, true);

/** Etiqueta "ícone + nome" da loja. */
function storeBadge(store) {
  const s = STORES[store] || { name: store, color: 'var(--muted)' };
  return `<span class="store-ic" style="color:${s.color}">${window.LuaStoreIcons.icon(store)}</span>${esc(s.name)}`;
}

/** Aplicativo da loja (Steam, Battle.net...) e o disco onde ele está. */
function storeClient(store) {
  const st = (state.library.stores || {})[store];
  return st && st.meta && st.meta.client ? st.meta.client : null;
}

function driveLabel(id) {
  const d = state.library.drives.find((x) => x.id === id);
  if (!d) return id || 'Desconhecida';
  return d.label ? `${d.label} (${d.id})` : d.id;
}

function toast(message, type = 'info') {
  sfx(type === 'error' ? 'error' : 'toast');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${type === 'error' ? ICONS.info : ICONS.sparkle}<div>${esc(message)}</div>`;
  if (type === 'error' && $('#auth').hidden && $('#modal').hidden) {
    const help = document.createElement('button');
    help.className = 'link-btn';
    help.textContent = 'Pedir ajuda à Selene';
    help.onclick = () => { el.remove(); if ($('#modal').hidden) openChat('Verificar problemas'); };
    el.appendChild(help);
  }
  $('#toasts').appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .3s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 320); }, 4200);
}

async function call(fn, okMessage) {
  try {
    const r = await fn();
    if (okMessage) toast(okMessage);
    return r;
  } catch (e) {
    const channel = /remote method '([^']+)'/.exec(e?.message || '')?.[1];
    const category = { 'library:scan': 'scan', 'game:launch': 'launch', 'art:save': 'art', 'art:fetch': 'art',
      'app:usage': 'usage', 'settings:set': 'settings', 'game:remeasure': 'size', 'profile:set': 'profile', 'discover:get': 'store' };
    if (category[channel]) api.selene.record(category[channel]);
    toast(String(e && e.message ? e.message : e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), 'error');
    return null;
  }
}

/* ---------- filtros ---------- */
const lastTs = (g) => Math.max(g.lastLaunched || 0, g.lastPlayed || 0);
const byName = (a, b) => a.title.localeCompare(b.title, 'pt-BR', { sensitivity: 'base', numeric: true });
const SORTERS = {
  name: byName,
  recent: (a, b) => lastTs(b) - lastTs(a) || byName(a, b),
  added: (a, b) => (b.firstSeen || 0) - (a.firstSeen || 0) || byName(a, b),
  size: (a, b) => (b.sizeBytes || 0) - (a.sizeBytes || 0) || byName(a, b),
  store: (a, b) => a.store.localeCompare(b.store) || byName(a, b),
  playtime: (a, b) => (b.playMinutes || 0) - (a.playMinutes || 0) || byName(a, b),
  drive: (a, b) => String(a.drive || '').localeCompare(String(b.drive || '')) || byName(a, b),
};

function visibleGames() {
  const q = state.search.trim().toLocaleLowerCase('pt-BR');
  let games = state.library.games.filter((g) => (state.filter === 'hidden' ? g.hidden : !g.hidden));
  if (state.filter === 'favorites') games = games.filter((g) => g.favorite);
  if (state.filter === 'recent') games = games.filter((g) => lastTs(g));
  if (state.store) games = games.filter((g) => g.store === state.store);
  if (state.drive) games = games.filter((g) => g.drive === state.drive);
  if (q) games = games.filter((g) => g.title.toLocaleLowerCase('pt-BR').includes(q));
  const sort = state.filter === 'recent' && state.sort === 'name' ? 'recent' : state.sort;
  const sorted = games.sort(SORTERS[sort] || byName);
  return state.sortDir < 0 ? sorted.reverse() : sorted;
}

/* ---------- barra lateral ---------- */
function renderSidebar() {
  const visible = state.library.games.filter((g) => !g.hidden);
  const nav = [
    ['library', 'Biblioteca', ICONS.library, visible.length],
    ['discover', 'Descobrir', ICONS.compass, ''],
    ['settings', 'Configurações', ICONS.settings, ''],
  ];
  $('#nav').innerHTML = nav.map(([id, label, icon, count]) =>
    `<button class="nav-item ${(state.section === id || (id === 'library' && state.section === 'game')) && !(id === 'library' && (state.store || state.drive)) ? 'active' : ''}" data-section="${id}">${icon}<span>${label}</span><span class="count">${count}</span></button>`).join('');

  $('#storeList').innerHTML = Object.entries(STORES).map(([id, s]) => {
    const count = visible.filter((g) => g.store === id).length;
    if (id === 'rockstar' || (['manual', 'renpy'].includes(id) && !count)) return '';
    return `<button class="side-item store-item ${state.store === id ? 'active' : ''} ${count ? '' : 'none'}" data-store="${id}" style="--sc:${s.color}"><span class="si-tile">${window.LuaStoreIcons.icon(id)}</span><span>${s.name}</span><span class="count">${count}</span></button>`;
  }).join('');

  const v = state.info.version ? `Lua. v${esc(state.info.version)}` : '';
  $('#version').innerHTML = `<span>${v}</span><button id="whatsNewBtn">Novidades</button>`;
  renderUpdatePill();
  renderSideProfile();
  renderNowPlaying();
}

function renderUpdatePill() {
  const pill = $('#updatePill');
  const u = state.update;
  if (!u || !['downloading', 'ready', 'available-portable'].includes(u.state)) { pill.hidden = true; return; }
  pill.hidden = false;
  if (u.state === 'downloading') pill.textContent = `Baixando a versão ${u.version || ''}… ${u.percent || 0}%`;
  if (u.state === 'ready') pill.innerHTML = `<b>Versão ${esc(u.version)} pronta</b><br><span style="color:var(--muted)">Clique para reiniciar e atualizar</span>`;
  if (u.state === 'available-portable') pill.innerHTML = `<b>Versão ${esc(u.version)} disponível</b><br><span style="color:var(--muted)">Clique para baixar</span>`;
}

/* ---------- visões ---------- */
function render() {
  renderSidebar();
  syncToolbar();
  const view = $('#view');
  if (state.section === 'settings') return renderSettings(view);
  if (state.section === 'discover') return renderDiscover(view);
  if (state.section === 'game') return renderGame(view);
  return renderLibrary(view);
}

function headerTitle() {
  if (state.store) return STORES[state.store].name;
  if (state.drive) return driveLabel(state.drive);
  return 'Biblioteca';
}

function libStyle() {
  const s = state.settings;
  const cw = s.libCoverSize || 170;
  return `--cw:${cw}px;${s.libColumns ? `--cols:${s.libColumns};` : ''}`;
}

function renderLibrary(view) {
  const s = state.settings;
  const mode = s.libView || 'posters';
  const games = visibleGames();
  const all = state.library.games.filter((g) => !g.hidden);
  const totalSize = installedBytes(games);
  const chips = [];
  if (state.store) chips.push(`<span class="chip" data-clear="store">${storeBadge(state.store)} ✕</span>`);
  if (state.drive) chips.push(`<span class="chip" data-clear="drive">${ICONS.drive} ${esc(state.drive)} ✕</span>`);
  const hiddenCount = state.library.games.filter((g) => g.hidden).length;
  const tabs = [
    ['all', 'Todos', all.length],
    ['favorites', 'Favoritos', all.filter((g) => g.favorite).length],
    ['recent', 'Recentes', all.filter((g) => lastTs(g)).length],
  ];
  if (hiddenCount || state.filter === 'hidden') tabs.push(['hidden', 'Ocultos', hiddenCount]);
  const tabsHtml = `<div class="lib-tabs">${tabs.map(([id, label, n]) => `<button class="${state.filter === id ? 'active' : ''}" data-filter="${id}">${label}<span>${n}</span></button>`).join('')}</div>`;

  let html = `<div class="view-head"><h1>${esc(headerTitle())}</h1><span class="sub">${games.length} ${games.length === 1 ? 'jogo' : 'jogos'}${totalSize ? ` · ${formatBytes(totalSize)}` : ''}</span><div class="chips">${chips.join('')}</div><button class="btn small vh-add" data-action="add-game" title="Adicionar um jogo que a Lua não encontrou"><span class="add-cross" aria-hidden="true"></span>Adicionar jogo</button></div>${all.length ? tabsHtml : ''}`;

  if (!state.library.scannedAt && state.scanning) {
    html += `<div class="grid posters skeleton" style="${libStyle()}">${Array.from({ length: 14 }, () => '<div class="card"><div class="cover"></div><div class="card-title"></div></div>').join('')}</div>`;
    view.innerHTML = html;
    return;
  }

  if (!all.length) {
    const nonWin = state.info.platform && state.info.platform !== 'win32';
    view.innerHTML = html + `<div class="empty"><div class="moon">${window.LuaTheme.appIcon(state.settings, 110)}</div>
      <h2>${state.scanning ? 'Procurando seus jogos…' : 'Nenhum jogo encontrado ainda'}</h2>
      <p>${nonWin ? 'A Lua procura jogos das lojas para Windows. Neste sistema a varredura encontra apenas as unidades.' : 'A Lua procura jogos instalados pela Steam, Epic Games, GOG, Battle.net e Xbox, além de jogos locais e visual novels Ren’Py em todas as unidades conectadas, inclusive HDs externos e pendrives.'}</p>
      ${state.scanning ? '' : '<div class="empty-actions"><button class="btn primary" data-action="scan">Procurar jogos agora</button><button class="btn" data-action="add-game">Adicionar jogo manualmente</button></div>'}</div>`;
    return;
  }

  // Destaque: o último jogo aberto (somente na biblioteca sem filtros)
  const plain = state.filter === 'all' && !state.store && !state.drive && !state.search;
  if (plain) {
    const last = all.filter((g) => g.available !== false && lastTs(g)).sort((a, b) => lastTs(b) - lastTs(a))[0];
    if (last && s.libHero !== false) html += heroHtml(last);
    setBgArt(last || null);
  }

  if (!games.length) {
    html += `<div class="empty"><h2>Nada por aqui</h2><p>${state.filter === 'favorites' ? 'Abra um jogo e toque na estrela para ele aparecer aqui.' : 'Nenhum jogo corresponde aos filtros atuais.'}</p></div>`;
  } else if (mode === 'shelves' && plain) {
    html += shelvesHtml(all);
  } else {
    html += gamesHtml(games, mode === 'shelves' ? 'posters' : mode);
  }
  view.innerHTML = html;
  const heroBg = view.querySelector('.hero[data-gid]');
  if (heroBg) attachVideo(heroBg.querySelector('.hero-media'), heroBg.dataset.gid, 'hero-video');
}

function gamesHtml(games, mode) {
  const st = libStyle();
  switch (mode) {
    case 'banners': return `<div class="grid banners ${state.settings.libColumns ? 'fixed' : ''}" style="${st}">${games.map((g) => cardHtml(g, 'banner')).join('')}</div>`;
    case 'column': return `<div class="colist">${games.map(columnHtml).join('')}</div>`;
    case 'details': return detailsHtml(games);
    case 'list': return `<div class="list"><div class="row head"><span></span><span>Nome</span><span>Loja</span><span>Unidade</span><span>Tamanho</span><span>Último acesso</span><span></span></div>${games.map(rowHtml).join('')}</div>`;
    case 'mosaic': return `<div class="grid mosaic" style="${st}">${games.map((g) => cardHtml(g, 'mosaic')).join('')}</div>`;
    case 'tiles': return `<div class="grid tiles" style="${st}">${games.map(tileHtml).join('')}</div>`;
    case 'timeline': return timelineHtml(games);
    case 'icons': return `<div class="grid icons">${games.map(iconHtml).join('')}</div>`;
    default: return `<div class="grid posters ${state.settings.libColumns ? 'fixed' : ''}" style="${st}">${games.map((g) => cardHtml(g, 'poster')).join('')}</div>`;
  }
}

/** Prateleiras: cada uma rola para o lado. */
function shelvesHtml(all) {
  const s = state.settings;
  const config = s.libShelves || [];
  const rows = [];
  const add = (id, title, list, icon = '') => { if (list.length) rows.push({ id, title, list, icon }); };
  for (const sh of config) {
    if (!sh.on) continue;
    if (sh.id === 'recent') add('recent', 'Jogados recentemente', all.filter((g) => lastTs(g)).sort(SORTERS.recent).slice(0, 24), ICONS.clock);
    if (sh.id === 'favorites') add('favorites', 'Favoritos', all.filter((g) => g.favorite).sort(byName), ICONS.star);
    if (sh.id === 'most') add('most', 'Mais jogados', all.filter((g) => g.playMinutes > 0).sort(SORTERS.playtime).slice(0, 24), ICONS.sparkle);
    if (sh.id === 'added') add('added', 'Adicionados recentemente', all.slice().sort(SORTERS.added).slice(0, 24), ICONS.library);
    if (sh.id === 'unplayed') add('unplayed', 'Ainda não jogados', all.filter((g) => !g.playMinutes && !lastTs(g)).sort(byName), ICONS.compass);
    if (sh.id === 'stores') for (const id of Object.keys(STORES).filter((id) => id !== 'rockstar')) add(`store-${id}`, STORES[id].name, all.filter((g) => g.store === id).sort(byName), `<span class="store-ic" style="color:${STORES[id].color}">${window.LuaStoreIcons.icon(id)}</span>`);
    if (sh.id === 'drives') for (const d of state.library.drives) add(`drive-${d.id}`, driveLabel(d.id), all.filter((g) => g.drive === d.id).sort(byName), ICONS.drive);
  }
  if (!rows.length) return gamesHtml(all.slice().sort(SORTERS[state.sort] || byName), 'posters');
  return rows.map((r) => `<section class="shelf"><div class="shelf-head"><h2>${r.icon}${esc(r.title)}<span>${r.list.length}</span></h2>
      <div class="shelf-nav"><button class="icon-btn" data-shelf="${esc(r.id)}" data-dir="-1" title="Voltar">${ICONS.chevL}</button><button class="icon-btn" data-shelf="${esc(r.id)}" data-dir="1" title="Avançar">${ICONS.chevR}</button></div></div>
      <div class="shelf-row" id="shelf-${esc(r.id)}" style="${libStyle()}">${r.list.map((g) => cardHtml(g, 'poster')).join('')}</div></section>`).join('');
}

function heroHtml(g) {
  const bg = g.cover ? `style="background-image:url('${esc(coverUrl(g.cover))}')"` : '';
  return `<div class="hero" data-gid="${esc(g.id)}"><div class="hero-bg" ${bg}></div><div class="hero-media"></div>
    <div class="hero-content">
      <div class="hero-cover">${coverHtml(g)}</div>
      <div class="hero-info">
        <div class="hero-kicker">Continue jogando</div>
        <div class="hero-title">${esc(g.title)}</div>
        <div class="hero-meta"><span class="store-tag">${storeBadge(g.store)}</span><span>${ICONS.clock} ${esc(timeAgo(lastTs(g)))}</span>${g.playMinutes ? `<span>${ICONS.sparkle} ${esc(hoursText(g.playMinutes))} jogadas</span>` : ''}${g.drive ? `<span>${ICONS.drive} ${esc(driveLabel(g.drive))}</span>` : ''}</div>
        <div class="hero-actions"><button class="btn primary" data-play="${esc(g.id)}">${ICONS.play} Jogar</button><button class="btn" data-open="${esc(g.id)}">Ver jogo</button></div>
      </div>
    </div></div>`;
}

function statusRibbon(g) {
  const offline = g.available === false;
  if (state.running.includes(g.id)) return '<div class="ribbon playing">Jogando agora</div>';
  if (offline) return '<div class="ribbon">Unidade desconectada</div>';
  if (g.extra && g.extra.incomplete) return '<div class="ribbon">Instalação incompleta</div>';
  if (g.extra && g.extra.updating) return '<div class="ribbon info">Atualizando</div>';
  return '';
}

function cardSub(g) {
  if (g.playMinutes) return `${ICONS.clock}<span>${esc(hoursText(g.playMinutes))}</span>`;
  return `<span>${[g.drive, g.sizeBytes ? formatBytes(g.sizeBytes) : ''].filter(Boolean).map(esc).join(' · ')}</span>`;
}

function cardHtml(g, kind = 'poster') {
  const s = state.settings;
  const offline = g.available === false;
  const ribbon = statusRibbon(g);
  const caption = kind !== 'mosaic' && s.libCaption !== false;
  const badge = s.libStoreBadge !== false && kind !== 'mosaic'
    ? `<span class="badge" style="--sc:${(STORES[g.store] || {}).color}">${window.LuaStoreIcons.icon(g.store)}<span>${esc((STORES[g.store] || {}).name || g.store)}</span></span>` : '';
  return `<div class="card ${kind === 'banner' ? 'wide' : kind} ${offline ? 'offline' : ''}" tabindex="0" data-open="${esc(g.id)}" title="${caption ? '' : esc(g.title)}">
    <div class="cover">${kind === 'banner' ? bannerHtml(g) : coverHtml(g)}
      ${badge}
      ${g.favorite ? `<span class="fav">${ICONS.star}</span>` : ''}
      ${ribbon || `<button class="play" title="Jogar" data-play="${esc(g.id)}">${ICONS.play}</button>`}
      ${caption ? '' : `<div class="hover-name">${esc(g.title)}</div>`}
    </div>
    ${caption ? `<div class="card-title" title="${esc(g.title)}">${esc(g.title)}</div><div class="card-sub">${cardSub(g)}</div>` : ''}
  </div>`;
}

/** Cartões: a arte deitada ocupa o cartão, com nome e detalhes por cima. */
function tileHtml(g) {
  const offline = g.available === false;
  const facts = [
    g.playMinutes ? `${ICONS.clock}${esc(hoursText(g.playMinutes))}` : '',
    lastTs(g) ? esc(timeAgo(lastTs(g))) : 'Nunca jogado',
    g.sizeBytes ? esc(formatBytes(g.sizeBytes)) : '',
  ].filter(Boolean);
  return `<div class="tile-card ${offline ? 'offline' : ''}" tabindex="0" data-open="${esc(g.id)}">
    <div class="tile-art">${bannerHtml(g)}</div><div class="tile-shade"></div>${statusRibbon(g)}
    <div class="tile-info"><span class="tile-store store-tag">${storeBadge(g.store)}</span>
      <div class="tile-title">${g.favorite ? `<span class="fav-inline">${ICONS.star}</span>` : ''}${esc(g.title)}</div>
      <div class="tile-facts">${facts.map((f) => `<span>${f}</span>`).join('')}</div></div>
    ${offline ? '' : `<button class="tile-play" title="Jogar" data-play="${esc(g.id)}">${ICONS.play}</button>`}
  </div>`;
}

/** Linha do tempo: os jogos agrupados por quando foram jogados. */
function timelineHtml(games) {
  const now = new Date();
  const day0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const D = 86400e3;
  const groups = [['now', 'Jogando agora'], ['today', 'Hoje'], ['yesterday', 'Ontem'], ['week', 'Nesta semana'], ['month', 'Neste mês'], ['year', 'Neste ano'], ['older', 'Há mais tempo'], ['never', 'Ainda não jogados']];
  const pick = (g) => {
    if (state.running.includes(g.id)) return 'now';
    const t = lastTs(g);
    if (!t) return 'never';
    if (t >= day0) return 'today';
    if (t >= day0 - D) return 'yesterday';
    if (t >= day0 - 6 * D) return 'week';
    if (t >= day0 - 29 * D) return 'month';
    if (t >= new Date(now.getFullYear(), 0, 1).getTime()) return 'year';
    return 'older';
  };
  const buckets = {};
  for (const g of games) (buckets[pick(g)] ||= []).push(g);
  return `<div class="tl">${groups.filter(([id]) => buckets[id]).map(([id, label]) => {
    const list = buckets[id].sort((a, b) => lastTs(b) - lastTs(a) || byName(a, b));
    return `<section class="tl-group tl-${id}"><div class="tl-head"><span class="tl-dot"></span><h2>${label}</h2><span class="tl-count">${list.length}</span></div>
      <div class="tl-items">${list.map(tlItemHtml).join('')}</div></section>`;
  }).join('')}</div>`;
}

function tlItemHtml(g) {
  const t = lastTs(g);
  const when = t ? new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Nunca aberto';
  return `<div class="tl-item ${g.available === false ? 'offline' : ''}" tabindex="0" data-open="${esc(g.id)}">
    <div class="tl-cover">${coverHtml(g)}</div>
    <div class="tl-txt"><b>${g.favorite ? '★ ' : ''}${esc(g.title)}</b><span>${esc(when)}${g.playMinutes ? ` · ${esc(hoursText(g.playMinutes))}` : ''}</span></div>
    ${g.available === false ? '' : `<button class="tl-play" title="Jogar" data-play="${esc(g.id)}">${ICONS.play}</button>`}
  </div>`;
}

/** Ícones: como atalhos na área de trabalho. */
function iconHtml(g) {
  const art = g.icon ? `<img class="ico-img" alt="" src="${esc(g.icon)}" />` : `<span class="ico-cover">${coverHtml(g)}</span>`;
  return `<div class="ico-item ${g.available === false ? 'offline' : ''}" tabindex="0" data-open="${esc(g.id)}" title="${esc(g.title)}">
    <div class="ico-box">${art}${state.running.includes(g.id) ? '<span class="ico-run" title="Jogando agora"></span>' : ''}${g.favorite ? `<span class="ico-fav">${ICONS.star}</span>` : ''}</div>
    <div class="ico-name">${esc(g.title)}</div></div>`;
}

function columnHtml(g) {
  const offline = g.available === false;
  const facts = [
    g.playMinutes ? `${ICONS.clock} ${esc(hoursText(g.playMinutes))} jogadas` : '',
    lastTs(g) ? `${ICONS.sparkle} ${esc(timeAgo(lastTs(g)))}` : '',
    g.drive ? `${ICONS.drive} ${esc(driveLabel(g.drive))}` : '',
    g.sizeBytes ? esc(formatBytes(g.sizeBytes)) : '',
    g.achievements ? `${esc(g.achievements.achieved)}/${esc(g.achievements.total)} conquistas` : '',
  ].filter(Boolean);
  return `<div class="col-card ${offline ? 'offline' : ''}" data-open="${esc(g.id)}">
    <div class="col-art">${bannerHtml(g)}${statusRibbon(g)}</div>
    <div class="col-info"><div class="col-title">${g.favorite ? `<span class="fav-inline">${ICONS.star}</span>` : ''}${esc(g.title)}</div>
      <div class="col-store store-tag">${storeBadge(g.store)}</div>
      <div class="col-facts">${facts.map((f) => `<span>${f}</span>`).join('')}</div></div>
    <div class="col-actions">${offline ? '<span class="pill warn">Desconectado</span>' : `<button class="btn primary" data-play="${esc(g.id)}">${ICONS.play} Jogar</button>`}
      <button class="btn ghost small" data-fav="${esc(g.id)}" title="${g.favorite ? 'Remover dos favoritos' : 'Favoritar'}">${g.favorite ? ICONS.star : ICONS.starOutline}</button></div>
  </div>`;
}

function detailsHtml(games) {
  const cols = [['name', 'Nome'], ['store', 'Loja'], ['playtime', 'Tempo de jogo'], ['recent', 'Último acesso'], ['size', 'Tamanho'], ['drive', 'Unidade'], ['added', 'Adicionado']];
  const head = cols.map(([k, l]) => `<button class="th ${state.sort === k ? 'on' : ''}" data-sortkey="${k}">${l}${state.sort === k ? `<i>${state.sortDir < 0 ? '▲' : '▼'}</i>` : ''}</button>`).join('');
  const rows = games.map((g) => `<div class="tr ${g.available === false ? 'offline' : ''}" data-open="${esc(g.id)}">
      <span class="td name"><span class="mini">${coverHtml(g)}</span><b>${g.favorite ? '★ ' : ''}${esc(g.title)}</b>${state.running.includes(g.id) ? '<span class="pill ok">Jogando</span>' : ''}</span>
      <span class="td store-tag">${storeBadge(g.store)}</span>
      <span class="td num">${g.playMinutes ? esc(hoursText(g.playMinutes)) : '<i>n/d</i>'}</span>
      <span class="td">${esc(timeAgo(lastTs(g) || null))}</span>
      <span class="td num">${esc(formatBytes(g.sizeBytes))}</span>
      <span class="td">${esc(g.drive || 'n/d')}</span>
      <span class="td">${g.firstSeen ? esc(new Date(g.firstSeen).toLocaleDateString('pt-BR')) : 'n/d'}</span>
    </div>`).join('');
  return `<div class="dtable"><div class="tr thead">${head}</div>${rows}</div>`;
}

function rowHtml(g) {
  const offline = g.available === false;
  return `<div class="row ${offline ? 'offline' : ''}" data-open="${esc(g.id)}">
    <div class="thumb">${coverHtml(g)}</div>
    <div class="name">${g.favorite ? '★ ' : ''}${esc(g.title)}</div>
    <div class="cell store-tag">${storeBadge(g.store)}</div>
    <div class="cell">${esc(g.drive || 'n/d')}</div>
    <div class="cell">${formatBytes(g.sizeBytes)}</div>
    <div class="cell">${esc(timeAgo(lastTs(g) || null))}</div>
    <div class="actions">${offline ? '<span class="pill warn">Desconectado</span>' : `<button class="btn small primary" data-play="${esc(g.id)}">${ICONS.play} Jogar</button>`}</div>
  </div>`;
}

/** Cartões dos discos (usado em Configurações > Computador). */
function devicesHtml() {
  const drives = state.library.drives;
  const games = state.library.games;
  const offlineDrives = [...new Set(games.filter((g) => g.available === false && g.drive).map((g) => g.drive))];
  if (!drives.length && !offlineDrives.length) {
    return '<div class="empty"><h2>Nenhuma unidade detectada</h2><p>Clique em "Procurar jogos" para detectar os dispositivos de armazenamento.</p></div>';
  }
  let html = '<div class="drives">';
  for (const d of drives) {
    const dg = games.filter((g) => g.drive === d.id);
    const gameBytes = installedBytes(dg);
    const used = Math.max(0, d.size - d.free);
    const gamePct = d.size ? Math.min(100, (gameBytes / d.size) * 100) : 0;
    const otherPct = d.size ? Math.max(0, Math.min(100 - gamePct, ((used - gameBytes) / d.size) * 100)) : 0;
    const byStore = Object.keys(STORES).map((s) => [s, dg.filter((g) => g.store === s).length]).filter(([, n]) => n);
    const icon = d.category === 'usb' ? ICONS.usb : d.category === 'network' ? ICONS.network : ICONS.drive;
    const apps = Object.keys(STORES).map(storeClient).filter((c) => c && c.found && c.drive === d.id);
    html += `<div class="drive-card">
      <div class="drive-top"><div class="drive-icon">${icon}</div>
        <div><div class="drive-title">${esc(d.label || 'Disco local')} (${esc(d.id)})</div>
        <div class="drive-kind">${esc(CATEGORY[d.category] || 'Disco')}${d.model ? ` · ${esc(d.model)}` : ''}${d.fileSystem ? ` · ${esc(d.fileSystem)}` : ''}</div></div></div>
      <div class="drive-usage">
        <div class="bar"><i class="games" style="width:${gamePct.toFixed(2)}%"></i><i class="other" style="width:${otherPct.toFixed(2)}%"></i></div>
        <div class="drive-legend">
          <span><i class="lg-games"></i>Jogos ${formatBytes(gameBytes, { zero: '0 B' })}</span>
          <span><i class="lg-other"></i>Outros ${formatBytes(Math.max(0, used - gameBytes), { zero: '0 B' })}</span>
          <span><i class="lg-free"></i>Livre ${formatBytes(d.free, { zero: '0 B' })} de ${formatBytes(d.size)}</span>
        </div>
      </div>
      ${apps.length ? `<div class="drive-apps"><span class="drive-apps-label">Aplicativos de loja neste disco:</span> ${apps.map((c) => `<span class="pill">${esc(c.name)}</span>`).join(' ')}</div>` : ''}
      <div class="drive-stores">${byStore.length ? byStore.map(([s, n]) => `<span class="pill store-tag">${storeBadge(s)} ${n}</span>`).join('') : '<span style="color:var(--faint);font-size:12.5px">Nenhum jogo nesta unidade</span>'}</div>
      <div class="drive-actions"><button class="btn small" data-drive="${esc(d.id)}">Ver ${dg.length} ${dg.length === 1 ? 'jogo' : 'jogos'}</button><button class="btn small ghost" data-open-drive="${esc(d.id)}">${ICONS.folder} Abrir</button></div>
    </div>`;
  }
  for (const id of offlineDrives) {
    const dg = games.filter((g) => g.drive === id);
    html += `<div class="drive-card offline">
      <div class="drive-top"><div class="drive-icon">${ICONS.usb}</div><div><div class="drive-title">${esc(id)}</div><div class="drive-kind">Desconectada · os jogos voltam a ficar disponíveis quando ela for conectada</div></div></div>
      <div class="drive-actions"><button class="btn small" data-drive="${esc(id)}">Ver ${dg.length} ${dg.length === 1 ? 'jogo' : 'jogos'}</button></div></div>`;
  }
  return html + '</div>';
}

/* ---------- página do jogo (game-view.js) ---------- */
function openDetail(id) { openGame(id); }
function closeDetail() { if (state.section === 'game') closeGame(); }

/* ---------- novidades ---------- */
function markdownToHtml(md) {
  const lines = String(md).split(/\r?\n/);
  let html = '';
  let inList = false;
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>');
  for (const line of lines) {
    if (/^###\s+/.test(line)) { if (inList) { html += '</ul>'; inList = false; } html += `<h3>${inline(line.replace(/^###\s+/, ''))}</h3>`; continue; }
    if (/^\s*[-*]\s+/.test(line)) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${inline(line.replace(/^\s*[-*]\s+/, ''))}</li>`; continue; }
    if (inList) { html += '</ul>'; inList = false; }
    if (line.trim()) html += `<p>${inline(line)}</p>`;
  }
  if (inList) html += '</ul>';
  return html;
}

async function showWhatsNew(force) {
  const notes = await call(() => api.getWhatsNew(force));
  if (!notes) { if (force) toast('Sem notas para esta versão.'); return; }
  openModal(`<div class="kicker">Novidades da versão</div><h2>Lua. ${esc(notes.title)}</h2>${markdownToHtml(notes.body)}
    <div class="modal-actions"><button class="btn primary" data-close-modal>Entendi</button></div>`);
}

function openModal(inner, cls = '') {
  const modal = $('#modal');
  modal.innerHTML = `<div class="modal-card ${cls}">${inner}</div>`;
  modal.hidden = false;
  const first = modal.querySelector('input:not([type=hidden]), textarea');
  if (first) setTimeout(() => first.focus(), 30);
}
function closeModal() { $('#modal').hidden = true; }

/* ---------- menu de modos de exibição ---------- */
function toggleViewMenu(force) {
  const menu = $('#viewMenu');
  const open = force !== undefined ? force : menu.hidden;
  if (open) {
    const cur = state.settings.libView || 'posters';
    menu.innerHTML = VIEWS.map(([id, name, desc, icon]) => `<button class="${cur === id ? 'active' : ''}" data-libview="${id}">${icon}<span><b>${name}</b><small>${desc}</small></span></button>`).join('')
      + '<div class="vm-foot"><button class="link-btn" data-goto-look>Mais opções em Personalização</button></div>';
  }
  menu.hidden = !open;
}

/* ---------- eventos ---------- */
document.addEventListener('click', async (e) => {
  if (!$('#viewMenu').hidden && !e.target.closest('#viewMenu, #viewBtn')) toggleViewMenu(false);
  const t = e.target.closest('button, [data-open], [data-clear], [data-close], [data-close-modal], [data-dkey], .modal');
  if (!t) return;

  if (t.matches('.modal') && e.target === t) { if (!t.querySelector('[data-sticky]')) closeModal(); return; }
  if (t.dataset.closeModal !== undefined) { closeModal(); sfx('close'); return; }
  if (t.dataset.close !== undefined) { closeDetail(); return; }
  if (await authClick(t)) return;
  if (await settingsClick(t)) return;
  if (await profileClick(t)) return;
  if (await discoverClick(t)) return;
  if (await artEditorClick(t)) return;
  if (await gameClick(t)) return;

  if (t.dataset.play) {
    e.stopPropagation();
    sfx('launch');
    const g = state.library.games.find((x) => x.id === t.dataset.play);
    await call(() => api.launch(t.dataset.play), g ? `Abrindo ${g.title}…` : null);
    return;
  }
  if (t.dataset.fav) {
    e.stopPropagation();
    const g = state.library.games.find((x) => x.id === t.dataset.fav);
    sfx(g.favorite ? 'click' : 'favorite');
    await call(() => api.setFlag(g.id, { favorite: !g.favorite }));
    return;
  }
  if (t.dataset.hide) {
    const g = state.library.games.find((x) => x.id === t.dataset.hide);
    await call(() => api.setFlag(g.id, { hidden: !g.hidden }), g.hidden ? 'Jogo de volta à biblioteca.' : 'Jogo ocultado. Veja na aba "Ocultos" da biblioteca.');
    return;
  }
  if (t.dataset.folder) { await call(() => api.openFolder(t.dataset.folder)); return; }
  if (t.dataset.storepage) { await call(() => api.openStorePage(t.dataset.storepage)); return; }
  if (t.dataset.openDrive) { await call(() => api.openDrive(t.dataset.openDrive)); return; }
  if (t.dataset.section) {
    sfx('page');
    state.section = t.dataset.section; state.store = null; state.drive = null;
    if (t.dataset.section === 'library') state.filter = 'all';
    render(); $('#view').scrollTop = 0; return;
  }
  if (t.dataset.filter) { sfx('page'); state.filter = t.dataset.filter; render(); return; }
  if (t.dataset.store) {
    sfx('page');
    state.section = 'library'; state.drive = null; state.store = state.store === t.dataset.store ? null : t.dataset.store;
    render(); $('#view').scrollTop = 0; return;
  }
  if (t.dataset.drive) {
    sfx('page');
    state.section = 'library'; state.store = null; state.filter = 'all'; state.drive = state.drive === t.dataset.drive ? null : t.dataset.drive;
    render(); $('#view').scrollTop = 0; return;
  }
  if (t.dataset.clear) { state[t.dataset.clear] = null; render(); return; }
  if (t.dataset.sortkey) {
    const k = t.dataset.sortkey;
    state.sortDir = state.sort === k ? -state.sortDir : 1;
    state.sort = k;
    localStorage.setItem('lua.sort', k);
    sfx('click');
    render();
    return;
  }
  if (t.dataset.shelf) {
    const row = document.getElementById(`shelf-${t.dataset.shelf}`);
    if (row) row.scrollBy({ left: Number(t.dataset.dir) * row.clientWidth * 0.85, behavior: state.settings.fxAnim === false ? 'auto' : 'smooth' });
    return;
  }
  if (t.dataset.libview) { toggleViewMenu(false); sfx('click'); await saveSettings({ libView: t.dataset.libview }); return; }
  if (t.dataset.gotoLook !== undefined) { toggleViewMenu(false); goToSettings('personalizacao'); return; }
  if (t.dataset.open) { openDetail(t.dataset.open); return; }

  if (t.tagName === 'BUTTON' && !['scan', 'scanBtn'].includes(t.dataset.action || t.id)) sfx('click');
  switch (t.dataset.action || t.id) {
    case 'scan':
    case 'scanBtn': await doScan(); break;
    case 'viewBtn': toggleViewMenu(); break;
    case 'check-update': state.update = { ...(state.update || {}), state: 'checking' }; render(); state.update = await call(() => api.checkUpdates()) || state.update; render(); break;
    case 'install-update': await call(() => api.installUpdate()); break;
    case 'releases': await call(() => api.openReleases()); break;
    case 'copy-diagnostics': await call(() => api.copyDiagnostics(), 'Diagnóstico copiado. Cole onde quiser enviar.'); break;
    case 'whats-new':
    case 'whatsNewBtn': await showWhatsNew(true); break;
    case 'updatePill':
      if (state.update && state.update.state === 'ready') await call(() => api.installUpdate());
      else if (state.update && state.update.state === 'available-portable') await call(() => api.openReleases());
      break;
    default: break;
  }
});

document.addEventListener('keydown', (e) => {
  if (!$('#auth').hidden) return;
  if (e.key === 'F1') {
    e.preventDefault();
    if ($('#modal').hidden) openChat();
    else $('#chatText')?.focus();
    return;
  }
  if (e.target.closest && e.target.closest('.card, .col-card, .tr:not(.thead), .tile-card, .tl-item, .ico-item') && e.key === 'Enter') { openDetail(e.target.closest('[data-open]').dataset.open); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#search').focus(); $('#search').select(); }
  if (e.key === 'Escape') { if (!$('#viewMenu').hidden) toggleViewMenu(false); else if (!$('#modal').hidden) { if (!$('#modal [data-sticky]')) closeModal(); } else if (document.activeElement !== $('#search')) closeDetail(); }
  if (e.key === 'F5') { e.preventDefault(); doScan(); }
  if (e.key === 'F11') { e.preventDefault(); saveSettings({ windowMode: state.settings.windowMode === 'fullscreen' ? 'normal' : 'fullscreen' }, { quiet: true }); }
});

// botão "voltar" do mouse fecha a página do jogo
document.addEventListener('mouseup', (e) => { if (e.button === 3 && state.section === 'game' && $('#modal').hidden) { e.preventDefault(); closeGame(); } });

document.addEventListener('change', async (e) => {
  const el = e.target;
  if (el.dataset && el.dataset.setting) {
    sfx('toggle', el.checked);
    await saveSettings({ [el.dataset.setting]: el.checked }, { quiet: true });
  }
});

let hoverEl = null;
document.addEventListener('mouseover', (e) => {
  const el = e.target.closest && e.target.closest('.card, .nav-item, .side-item, .btn, .choice, .cfg-nav button, .row:not(.head), .col-card, .tr:not(.thead), .d-card, .tile-card, .tl-item, .ico-item, .gp-ic, .gp-chip');
  if (el === hoverEl) return;
  hoverEl = el;
  if (!el) return;
  sfx('hover');
  const id = el.dataset.open;
  if (id && el.matches('.card, .row, .col-card, .tr, .tile-card, .tl-item, .ico-item') && state.section !== 'game') setBgArt(state.library.games.find((g) => g.id === id));
});

let searchTimer;
$('#search').addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.search = e.target.value;
    if (state.section !== 'library') { state.section = 'library'; state.gameId = null; state.gameFrom = null; }
    render();
  }, 90);
});
$('#sort').addEventListener('change', (e) => { state.sort = e.target.value; state.sortDir = 1; localStorage.setItem('lua.sort', state.sort); render(); });

function syncToolbar() {
  if (SORTERS[state.sort] && $('#sort').querySelector(`option[value="${state.sort}"]`)) $('#sort').value = state.sort;
  const cur = VIEWS.find(([id]) => id === (state.settings.libView || 'posters')) || VIEWS[0];
  const btn = $('#viewBtn');
  if (btn) { btn.innerHTML = `${cur[3]}<span>${cur[1]}</span>${ICONS.chevD}`; btn.title = `Modo de exibição: ${cur[1]}`; }
  const lib = state.section === 'library';
  $('#sort').hidden = !lib;
  if (btn) btn.hidden = !lib;
}

function setScanning(on) {
  state.scanning = on;
  const b = $('#scanBtn');
  b.classList.toggle('scanning', on);
  b.disabled = on;
  b.querySelector('span').textContent = on ? 'Procurando…' : 'Procurar jogos';
}

async function doScan() {
  const before = new Set(state.library.games.map((g) => g.id));
  sfx('scan');
  const lib = await call(() => api.scan());
  if (!lib) return;
  sfx('success');
  const added = lib.games.filter((g) => !before.has(g.id)).length;
  if (before.size && added) toast(`${added} ${added === 1 ? 'novo jogo encontrado' : 'novos jogos encontrados'}!`);
  else toast(`Biblioteca atualizada: ${lib.games.length} ${lib.games.length === 1 ? 'jogo' : 'jogos'}.`);
}

function applyLibrary(lib) {
  if (!lib) return;
  state.library = { games: [], drives: [], stores: {}, warnings: [], ...lib };
  if (state.section === 'settings') { renderSidebar(); rerenderPage(); } else if (state.section === 'discover') renderSidebar(); else render();
}

// A Selene guarda apenas a categoria da falha nesta sessão.
for (const kind of ['error','unhandledrejection']) window.addEventListener(kind, () => {
  if (api.selene && !state.accounts.needsLogin) api.selene.record('interface');
});

/* ---------- início ---------- */
(async function init() {
  api.onLibrary(applyLibrary);
  api.onScanState(({ scanning }) => { setScanning(scanning); if (!state.library.scannedAt && state.section === 'library') render(); });
  api.onUpdate((u) => {
    const prev = state.update && state.update.state;
    state.update = u;
    if (u.state === 'ready' && prev !== 'ready') toast(`A versão ${u.version} foi baixada. Reinicie a Lua para atualizar.`);
    if (u.state === 'available-portable' && prev !== 'available-portable') toast(`Nova versão ${u.version} disponível.`);
    renderUpdatePill();
    if (state.section === 'settings') rerenderPage();
  });
  api.onDrivesChanged(({ added, removed }) => {
    if (added.length) toast(`Dispositivo conectado: ${added.join(', ')}. Procurando jogos…`);
    if (removed.length) toast(`Dispositivo removido: ${removed.join(', ')}.`);
  });
  api.onRunning((ids) => {
    const started = ids.filter((id) => !state.running.includes(id));
    state.running = ids || [];
    syncGaming();
    stars.sync();
    if (started.length) {
      const g = state.library.games.find((x) => x.id === started[0]);
      if (g && state.settings.gameQuiet) toast(`Bom jogo! ${g.title} está aberto: a Lua vai ficar quietinha.`);
    }
    if (state.section === 'settings') rerenderPage(); else if (state.section === 'library' || state.section === 'game') render(); else renderNowPlaying();
    if (state.section === 'game' && state.gameId && started.concat(ids).includes(state.gameId)) loadGameStats(state.gameId);
  });
  if (api.onRunningSince) api.onRunningSince((since) => { state.runningSince = since || {}; renderNowPlaying(); });
  api.onSettingsChanged((s) => { state.settings = s; applyAppearance(); render(); });
  api.onDisplays((list) => {
    const before = cfg.displays.length;
    cfg.displays = list;
    if (before && list.length > before) toast('Novo monitor conectado. Escolha onde a Lua aparece em Configurações, Geral.');
    if (state.section === 'settings' && cfg.tab === 'geral') rerenderPage();
  });
  if (api.onAccount) api.onAccount(onAccountChanged);
  const [info, settings, lib, running, accounts, since] = await Promise.all([api.getInfo(), api.getSettings(), api.getLibrary(), api.getRunning(), api.getAccounts ? api.getAccounts() : null, api.getRunningSince ? api.getRunningSince().catch(() => ({})) : {}]);
  state.runningSince = since || {};
  state.info = info;
  state.settings = settings;
  state.running = running || [];
  if (accounts) state.accounts = accounts;
  applyAppearance();
  playEntrance(settings);
  applyLibrary(lib);
  syncAuth();
  loadProfile();
  cfg.displays = await api.getDisplays().catch(() => []);
  if (!state.accounts.needsLogin) showWhatsNew(false);
})();
