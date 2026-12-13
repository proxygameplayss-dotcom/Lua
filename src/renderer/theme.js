'use strict';
/*
 * Temas, fontes e aparência da Lua. Carregado no <head>: aplica a última
 * aparência salva antes da página aparecer, para não piscar o tema padrão.
 */
(function () {
  const THEMES = [
    // escuros
    { id: 'crescente', name: 'Lua Crescente', kind: 'dark', desc: 'Prata azulada da noite', bg: '#07080f', text: '#eceeff', accent: '#aab6ff', accent2: '#7d8cff', moon: { a: '#e9edff', b: '#8f9cff', phase: 0.55 } },
    { id: 'sangue', name: 'Lua de Sangue', kind: 'dark', desc: 'Vermelho do eclipse total', bg: '#0e0608', text: '#ffeef0', accent: '#ff8f96', accent2: '#e0414f', moon: { a: '#ffb3a1', b: '#a8182a', phase: 0 } },
    { id: 'azul', name: 'Lua Azul', kind: 'dark', desc: 'A segunda cheia do mês', bg: '#050b14', text: '#e6f4ff', accent: '#7fd3ff', accent2: '#2f8fe0', moon: { a: '#dff4ff', b: '#3a8fe0', phase: 0 } },
    { id: 'eclipse', name: 'Eclipse', kind: 'dark', desc: 'Preto total com coroa dourada', bg: '#000000', text: '#f6f1e4', accent: '#ffd27a', accent2: '#ee9b2a', moon: { a: '#111111', b: '#000000', phase: 0, ring: '#ffc75a' } },
    { id: 'lobo', name: 'Lua do Lobo', kind: 'dark', desc: 'Noite fria de inverno', bg: '#070d0d', text: '#e6f6f2', accent: '#8fe6d0', accent2: '#2fae92', moon: { a: '#eafffa', b: '#5fb8a6', phase: 0.3 } },
    // claros
    { id: 'cheia', name: 'Lua Cheia', kind: 'light', desc: 'Pérola e índigo', bg: '#eef0f8', text: '#161a33', accent: '#4a5bdc', accent2: '#3442b8', moon: { a: '#ffffff', b: '#c5cbe6', phase: 0, craters: '#b4bbdb' } },
    { id: 'rosa', name: 'Lua Rosa', kind: 'light', desc: 'A lua de abril', bg: '#fcf0f4', text: '#3a1624', accent: '#e0457b', accent2: '#bd2c60', moon: { a: '#fff1f5', b: '#f08ab0', phase: 0 } },
    { id: 'mel', name: 'Lua de Mel', kind: 'light', desc: 'Dourada e quentinha', bg: '#faf3e2', text: '#33240a', accent: '#cf860c', accent2: '#a86400', moon: { a: '#fff4d2', b: '#e5a22d', phase: 0 } },
    { id: 'neve', name: 'Lua de Neve', kind: 'light', desc: 'Gelo e céu limpo', bg: '#edf6fb', text: '#0f2433', accent: '#1597cf', accent2: '#0a74a8', moon: { a: '#ffffff', b: '#9fd6f0', phase: 0.25, sparkle: '#ffffff' } },
    { id: 'flores', name: 'Lua das Flores', kind: 'light', desc: 'Lavanda de maio', bg: '#f4f1fb', text: '#241a3a', accent: '#8656ef', accent2: '#6a37d3', moon: { a: '#faf6ff', b: '#b79cf5', phase: 0.45 } },
  ];

  const FONTS = [
    { id: 'segoe', name: 'Segoe UI', desc: 'Padrão do Windows', family: '"Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif', scale: 1 },
    { id: 'manrope', name: 'Manrope', desc: 'Moderna e limpa', family: '"Lua Manrope", "Segoe UI", sans-serif', scale: 1 },
    { id: 'outfit', name: 'Outfit', desc: 'Geométrica', family: '"Lua Outfit", "Segoe UI", sans-serif', scale: 1.02 },
    { id: 'nunito', name: 'Nunito', desc: 'Arredondada e macia', family: '"Lua Nunito", "Segoe UI", sans-serif', scale: 1.02 },
    { id: 'quicksand', name: 'Quicksand', desc: 'Leve e redondinha', family: '"Lua Quicksand", "Segoe UI", sans-serif', scale: 1.02 },
    { id: 'fredoka', name: 'Fredoka', desc: 'Divertida e fofa', family: '"Lua Fredoka", "Segoe UI", sans-serif', scale: 1.02 },
    { id: 'comfortaa', name: 'Comfortaa', desc: 'Curvas de lua', family: '"Lua Comfortaa", "Segoe UI", sans-serif', scale: 0.96 },
    { id: 'space', name: 'Space Grotesk', desc: 'Painel de nave', family: '"Lua Space", "Segoe UI", sans-serif', scale: 1 },
    { id: 'orbitron', name: 'Orbitron', desc: 'Ficção científica', family: '"Lua Orbitron", "Segoe UI", sans-serif', scale: 0.86 },
  ];

  const hexToRgb = (h) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(h || '');
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const rgbToHex = (r) => '#' + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const luminance = (h) => {
    const c = hexToRgb(h);
    if (!c) return 0;
    const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const mix = (a, b, t) => { const x = hexToRgb(a); const y = hexToRgb(b); return x && y ? rgbToHex(x.map((v, i) => v + (y[i] - v) * t)) : a; };

  let uid = 0;
  const PHASES = { cheia: 0, gibosa: 0.22, crescente: 0.55, fina: 0.8 };
  const PHASE_NAMES = [['tema', 'Do tema'], ['cheia', 'Cheia'], ['gibosa', 'Gibosa'], ['crescente', 'Crescente'], ['fina', 'Fina'], ['eclipse', 'Eclipse']];

  /** A lua do tema, com a cor e a fase escolhidas em Personalização. */
  function resolveMoon(theme, s) {
    let m = { ...theme.moon };
    const phase = s && s.moonPhase && s.moonPhase !== 'tema' ? s.moonPhase : null;
    const color = s && /^#[0-9a-f]{6}$/i.test(s.moonColor || '') ? s.moonColor : '';
    if (phase === 'eclipse') m = { a: '#161616', b: '#000000', phase: 0, ring: color || theme.accent };
    else if (phase) {
      if (m.ring) m = { a: '#fbf6e8', b: theme.accent, phase: 0 };
      m.phase = PHASES[phase];
    }
    if (color && phase !== 'eclipse') {
      if (m.ring) m.ring = color;
      else { m.a = mix(color, '#ffffff', 0.62); m.b = color; if (m.craters) m.craters = mix(color, '#ffffff', 0.3); }
    }
    return m;
  }

  /** Desenho da lua (disco, crateras, sombra da fase, anel do eclipse). */
  function moonShape(m, { cx = 32, cy = 32, r = 20, shadow = '#000', glow, id }) {
    const k = r / 20;
    let shade = '';
    if (m.phase > 0) {
      const dx = (30 * (1 - m.phase) + 8) * k;
      shade = `<circle cx="${cx + dx}" cy="${cy - 2 * k - dx * 0.25}" r="${21 * k}" fill="${shadow}" opacity=".93"/>`;
    }
    const cr = (x, y, rr, o, c) => `<circle cx="${cx + (x - 32) * k}" cy="${cy + (y - 32) * k}" r="${rr * k}" fill="${c}" opacity="${o}"/>`;
    const craters = m.craters ? cr(26, 27, 3.4, 0.7, m.craters) + cr(37, 37, 4.6, 0.6, m.craters) + cr(35, 24, 2, 0.7, m.craters)
      : cr(25, 28, 3, 0.35, m.b) + cr(37, 37, 4, 0.28, m.b) + cr(36, 25, 1.8, 0.35, m.b);
    const ring = m.ring ? `<circle cx="${cx}" cy="${cy}" r="${r + 1.5 * k}" fill="none" stroke="${m.ring}" stroke-width="${2.4 * k}" opacity=".95"/><circle cx="${cx}" cy="${cy}" r="${r + 5 * k}" fill="none" stroke="${m.ring}" stroke-width="${1 * k}" opacity=".35"/>` : '';
    return `<defs><radialGradient id="${id}" cx="38%" cy="34%" r="70%"><stop offset="0" stop-color="${m.a}"/><stop offset="1" stop-color="${m.b}"/></radialGradient>
      <clipPath id="${id}c"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
      ${glow ? `<circle cx="${cx}" cy="${cy}" r="${r + 7 * k}" fill="${glow}" opacity=".16"/>` : ''}${ring}
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id})"/>
      <g clip-path="url(#${id}c)">${m.ring ? '' : craters}${shade}</g>`;
  }

  /** Ícone do tema: a lua daquela cor, na fase do tema. */
  function moonIcon(theme, size = 44, s = null) {
    const m = s ? resolveMoon(theme, s) : theme.moon;
    const id = `mg${++uid}`;
    const shadow = theme.kind === 'dark' ? theme.bg : mix(theme.bg, theme.text, 0.08);
    const sparkle = m.sparkle ? `<path d="M50 10l1.4 3.6L55 15l-3.6 1.4L50 20l-1.4-3.6L45 15l3.6-1.4z" fill="${theme.accent}"/>` : '';
    return `<svg class="moon-icon" viewBox="0 0 64 64" width="${size}" height="${size}" style="width:${size}px;height:${size}px" aria-hidden="true">
      ${moonShape(m, { shadow, glow: theme.accent, id })}${sparkle}</svg>`;
  }

  /** Ícone do aplicativo no tema atual: quadrado arredondado com a lua. */
  function appIcon(s, size = 40, { raw = false } = {}) {
    const look = computeLook(s || {});
    const t = look.theme;
    const m = resolveMoon(t, s || {});
    const id = `ai${++uid}`;
    const top = look.kind === 'dark' ? mix(look.bg, look.accent2, 0.3) : mix(look.accent2, '#000000', 0.18);
    const bottom = look.kind === 'dark' ? mix(look.bg, '#000000', 0.25) : mix(look.accent2, '#000000', 0.5);
    const star = (x, y, r, o) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${o}"/>`;
    const attrs = raw ? `xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"` : `class="app-icon" width="${size}" height="${size}" style="width:${size}px;height:${size}px" aria-hidden="true"`;
    return `<svg ${attrs} viewBox="0 0 64 64">
      <defs><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
      <filter id="${id}f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2"/></filter></defs>
      <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#${id}b)"/>
      <rect x="2.5" y="2.5" width="59" height="59" rx="14.5" fill="none" stroke="#fff" stroke-opacity=".1"/>
      <circle cx="30" cy="34" r="19" fill="${m.ring || m.b}" opacity=".45" filter="url(#${id}f)"/>
      ${moonShape(m, { cx: 30, cy: 34, r: 17, shadow: bottom, id: `${id}m` })}
      ${star(48, 14, 1.6, 0.9)}${star(53, 23, 1, 0.6)}${star(42, 10, 0.8, 0.5)}
    </svg>`;
  }

  /** Converte as configurações em variáveis CSS e classes. */
  function computeLook(s) {
    s = s || {};
    const t = THEMES.find((x) => x.id === s.theme) || THEMES[0];
    const bg = s.bgColor || t.bg;
    const text = s.textColor || t.text;
    const accent = s.accentColor || t.accent;
    const accent2 = s.accentColor ? mix(s.accentColor, luminance(bg) > 0.45 ? '#000000' : '#3a3aff', 0.22) : t.accent2;
    const kind = luminance(bg) > 0.4 ? 'light' : 'dark';
    const font = FONTS.find((f) => f.id === s.font) || FONTS[0];
    const gradA = mix(accent, accent2, 0.45);
    const onAccent = luminance(gradA) > 0.55 ? '#14161f' : '#ffffff';
    const num = (v, d) => (typeof v === 'number' ? v : d);
    const vars = {
      '--bg': bg,
      '--text': text,
      '--accent': accent,
      '--accent-2': accent2,
      '--grad-a': gradA,
      '--grad-b': mix(accent2, kind === 'dark' ? '#1a1060' : '#000000', 0.12),
      '--on-accent': onAccent,
      '--transp': String(num(s.transparency, 0) / 100),
      '--blur-px': `${s.fxBlur === false ? 0 : Math.round(num(s.blur, 40) * 0.4)}px`,
      '--shadow-k': String((num(s.shadows, 60) / 60).toFixed(3)),
      '--rk': String((num(s.radius, 50) / 50).toFixed(3)),
      '--sk': String((0.75 + num(s.spacing, 50) * 0.005).toFixed(3)),
      '--font': font.family,
      '--font-scale': String(font.scale),
    };
    const classes = {
      'kind-light': kind === 'light',
      'no-anim': s.fxAnim === false,
      'no-blur': s.fxBlur === false,
      'no-dynbg': s.fxDynBg === false,
      'fps-30': s.uiFps === 30,
    };
    return { vars, classes, kind, bg, text, accent, accent2, theme: t };
  }

  function apply(look) {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(look.vars)) root.style.setProperty(k, v);
    for (const [c, on] of Object.entries(look.classes)) root.classList.toggle(c, Boolean(on));
    root.style.colorScheme = look.kind;
  }

  function applySettings(s, { persist = true } = {}) {
    const look = computeLook(s);
    apply(look);
    if (persist) {
      try {
        localStorage.setItem('lua.look', JSON.stringify({ vars: look.vars, classes: look.classes, kind: look.kind }));
        localStorage.setItem('lua.moon', JSON.stringify({ theme: s.theme, accentColor: s.accentColor, bgColor: s.bgColor, textColor: s.textColor, moonColor: s.moonColor, moonPhase: s.moonPhase }));
      } catch { /* sem espaço */ }
    }
    return look;
  }

  // Aplica a última aparência salva (antes do resto da página carregar)
  try {
    const saved = JSON.parse(localStorage.getItem('lua.look') || 'null');
    if (saved && saved.vars) apply(saved);
  } catch { /* primeira vez */ }

  // Ícone da barra lateral já no tema certo, antes do resto carregar
  document.addEventListener('DOMContentLoaded', () => {
    const el = document.getElementById('brandIcon');
    if (!el || el.innerHTML) return;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('lua.moon') || 'null'); } catch { saved = null; }
    el.innerHTML = appIcon(saved || {}, 42);
  });

  window.LuaTheme = { THEMES, FONTS, PHASE_NAMES, moonIcon, appIcon, resolveMoon, computeLook, applySettings, luminance, mix };
})();
