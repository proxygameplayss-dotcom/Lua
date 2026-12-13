'use strict';
/**
 * Esquema das configurações da Lua. Cada chave tem tipo, valor padrão e limites;
 * o processo principal só guarda valores que passam por aqui.
 */

const THEMES = ['crescente', 'sangue', 'azul', 'eclipse', 'lobo', 'cheia', 'rosa', 'mel', 'neve', 'flores'];
const FONTS = ['segoe', 'manrope', 'outfit', 'nunito', 'quicksand', 'fredoka', 'comfortaa', 'space', 'orbitron'];
const PACKS = ['cristal', 'suave', 'arcade', 'scifi', 'bolhas', 'mecanico'];
const MUSIC = ['luar', 'mare', 'constelacao', 'eclipse', 'aurora', 'orvalho'];
const SOUND_EVENTS = ['click', 'hover', 'open', 'close', 'page', 'toggle', 'toast', 'success', 'launch', 'favorite', 'scan', 'error'];
const MOON_PHASES = ['tema', 'cheia', 'gibosa', 'crescente', 'fina', 'eclipse'];
const LIB_VIEWS = ['posters', 'banners', 'column', 'details', 'list', 'shelves', 'mosaic', 'tiles', 'timeline', 'icons'];
const GAME_BG = ['auto', 'art', 'color', 'video'];
const SKY_FX = ['ceu', 'aurora', 'constelacoes', 'calmo'];
const SHELVES = ['recent', 'favorites', 'most', 'added', 'unplayed', 'stores', 'drives'];
const DEFAULT_SHELVES = [
  { id: 'recent', on: true }, { id: 'favorites', on: true }, { id: 'most', on: true }, { id: 'added', on: true },
  { id: 'stores', on: true }, { id: 'unplayed', on: false }, { id: 'drives', on: false },
];

const bool = (def) => ({ type: 'bool', def });
const num = (def, min, max) => ({ type: 'num', def, min, max });
const oneOf = (def, values) => ({ type: 'enum', def, values });
const color = () => ({ type: 'color', def: '' });

const SCHEMA = {
  // Biblioteca
  scanOnStartup: bool(true),
  deepDriveScan: bool(true),
  watchDrives: bool(true),
  // Sobre / atualizações
  autoUpdate: bool(true),
  // Geral
  startWithWindows: bool(false),
  closeToTray: bool(false),
  windowMode: oneOf('normal', ['normal', 'borderless', 'fullscreen']),
  display: { type: 'str', def: '', max: 40 },
  // Personalização
  theme: oneOf('crescente', THEMES),
  accentColor: color(),
  bgColor: color(),
  textColor: color(),
  transparency: num(0, 0, 100),
  blur: num(40, 0, 100),
  shadows: num(60, 0, 100),
  font: oneOf('segoe', FONTS),
  radius: num(50, 0, 100),
  spacing: num(50, 0, 100),
  moonColor: color(),
  moonPhase: oneOf('tema', MOON_PHASES),
  // Biblioteca (modo de exibição)
  libView: oneOf('posters', LIB_VIEWS),
  libColumns: oneOf(0, [0, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
  libCoverSize: num(170, 120, 300),
  libCaption: bool(true),
  libStoreBadge: bool(true),
  libHero: bool(true),
  libShelves: { type: 'shelves', def: DEFAULT_SHELVES },
  // Página do jogo e fundo do app
  gameBg: oneOf('auto', GAME_BG),
  skyFx: oneOf('ceu', SKY_FX),
  smoothScroll: bool(true),
  // Desempenho
  perfPreset: oneOf('equilibrado', ['leve', 'equilibrado', 'cinematico', 'custom']),
  fxBlur: bool(true),
  fxAnim: bool(true),
  fxDynBg: bool(true),
  fxVideo: bool(false),
  fxLazy: bool(true),
  gameQuiet: bool(true),
  uiFps: oneOf(60, [30, 60, 120, 0]),
  // Sons
  sounds: bool(true),
  sfxVolume: num(55, 0, 100),
  soundPack: oneOf('cristal', PACKS),
  sfxMap: { type: 'map', def: {} },
  music: bool(false),
  musicTrack: oneOf('luar', MUSIC),
  musicVolume: num(30, 0, 100),
};

const PERF_PRESETS = {
  leve: { fxBlur: false, fxAnim: false, fxDynBg: false, fxVideo: false, fxLazy: true, gameQuiet: true, uiFps: 30 },
  equilibrado: { fxBlur: true, fxAnim: true, fxDynBg: true, fxVideo: false, fxLazy: true, gameQuiet: true, uiFps: 60 },
  cinematico: { fxBlur: true, fxAnim: true, fxDynBg: true, fxVideo: true, fxLazy: false, gameQuiet: false, uiFps: 0 },
};

function defaults() {
  const out = {};
  for (const [k, s] of Object.entries(SCHEMA)) out[k] = s.type === 'map' ? {} : s.type === 'shelves' ? s.def.map((x) => ({ ...x })) : s.def;
  return out;
}

/** Valida um valor; devolve undefined quando não serve. */
function clean(key, value) {
  const s = SCHEMA[key];
  if (!s) return undefined;
  switch (s.type) {
    case 'bool': return typeof value === 'boolean' ? value : undefined;
    case 'num': {
      const n = Number(value);
      return Number.isFinite(n) ? Math.min(s.max, Math.max(s.min, Math.round(n))) : undefined;
    }
    case 'enum': return s.values.includes(value) ? value : undefined;
    case 'str': return typeof value === 'string' ? value.slice(0, s.max) : undefined;
    case 'color': return typeof value === 'string' && (value === '' || /^#[0-9a-f]{6}$/i.test(value)) ? value.toLowerCase() : undefined;
    case 'map': {
      if (!value || typeof value !== 'object') return undefined;
      const out = {};
      for (const [ev, sel] of Object.entries(value)) {
        if (!SOUND_EVENTS.includes(ev) || typeof sel !== 'string') continue;
        if (sel === '' || sel === 'none' || (sel.startsWith('pack:') && PACKS.includes(sel.slice(5)))
          || /^file:[\w.-]{1,80}$/.test(sel)) out[ev] = sel;
      }
      return out;
    }
    case 'shelves': {
      if (!Array.isArray(value)) return undefined;
      const out = [];
      for (const it of value) {
        if (it && SHELVES.includes(it.id) && !out.some((x) => x.id === it.id)) out.push({ id: it.id, on: Boolean(it.on) });
      }
      for (const d of DEFAULT_SHELVES) if (!out.some((x) => x.id === d.id)) out.push({ ...d });
      return out;
    }
    default: return undefined;
  }
}

/** Junta um patch às configurações atuais, aplicando presets de desempenho. */
function merge(current, patch) {
  const next = { ...defaults(), ...current };
  if (!patch || typeof patch !== 'object') return next;
  for (const [k, v] of Object.entries(patch)) {
    const c = clean(k, v);
    if (c !== undefined) next[k] = c;
  }
  if ('perfPreset' in patch && PERF_PRESETS[next.perfPreset]) Object.assign(next, PERF_PRESETS[next.perfPreset]);
  else if (Object.keys(patch).some((k) => k in PERF_PRESETS.leve)) {
    const match = Object.entries(PERF_PRESETS).find(([, p]) => Object.entries(p).every(([k, v]) => next[k] === v));
    next.perfPreset = match ? match[0] : 'custom';
  }
  return next;
}

/** Carrega configurações salvas, descartando valores inválidos. */
function load(saved) {
  const next = defaults();
  for (const [k, v] of Object.entries(saved || {})) {
    const c = clean(k, v);
    if (c !== undefined) next[k] = c;
  }
  return next;
}

module.exports = { SCHEMA, PERF_PRESETS, THEMES, FONTS, PACKS, MUSIC, SOUND_EVENTS, MOON_PHASES, LIB_VIEWS, GAME_BG, SKY_FX, SHELVES, DEFAULT_SHELVES, defaults, clean, merge, load };
