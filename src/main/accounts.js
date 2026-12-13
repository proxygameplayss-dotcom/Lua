'use strict';
/**
 * Contas locais da Lua: nome do perfil, @usuário e senha.
 * A senha nunca é guardada: só um hash scrypt com sal aleatório.
 * É uma trava local (protege a biblioteca de quem usa o mesmo PC),
 * não criptografia dos arquivos.
 */
const crypto = require('crypto');

const USERNAME_RE = /^[a-z0-9_.]{3,20}$/;
const HEX = /^#[0-9a-f]{6}$/i;
const FRAMES = require('./frames').ids;
const UNIQUE_SHAPES = ['shield', 'circle', 'hexagon', 'star', 'diamond', 'nova', 'ticket', 'heart', 'crest'];
const UNIQUE_ICONS = ['moon', 'star', 'heart', 'crown', 'sword', 'gamepad', 'flame', 'leaf', 'gem', 'ghost', 'cat', 'bolt', 'skull', 'music', 'rocket', 'trophy', 'camera', 'compass', 'hourglass', 'castle', 'target', 'library'];
const SHOWCASE_MAX = 3;

const DEFAULT_UNIQUE = { name: 'Minha insígnia', icon: 'moon', shape: 'shield', color: '#7d8cff', iconColor: '#ffffff', edge: '#c7d4ff', second: '', texture: 'crystal', trim: 'stars', scale: 100 };
const DEFAULT_PROFILE = {
  name: '', phrase: '', favoriteGameId: '', avatar: '', banner: '', bannerColor: '', frame: 'ring', showcase: [], unique: { ...DEFAULT_UNIQUE },
};

function normalizeUsername(s) {
  return String(s == null ? '' : s).trim().replace(/^@+/, '').toLowerCase();
}

/** Mensagem de erro do nome de usuário, ou null se estiver tudo certo. */
function usernameError(raw, taken = []) {
  const u = normalizeUsername(raw);
  if (u.length < 3) return 'O nome de usuário precisa ter pelo menos 3 caracteres.';
  if (u.length > 20) return 'O nome de usuário pode ter no máximo 20 caracteres.';
  if (!USERNAME_RE.test(u)) return 'Use só letras sem acento, números, ponto e sublinhado (_).';
  if (taken.map(normalizeUsername).includes(u)) return 'Esse nome de usuário já existe neste computador.';
  return null;
}

/** Sugere um @usuário a partir do nome do perfil ("Dinatah Lima" -> "dinatah.lima"). */
function suggestUsername(name, taken = []) {
  let base = String(name || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/\s+/g, '.').replace(/[^a-z0-9_.]/g, '').replace(/\.{2,}/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 20);
  if (base.length < 3) base = 'jogador';
  const used = new Set(taken.map(normalizeUsername));
  if (!used.has(base)) return base;
  for (let i = 2; i < 1000; i++) {
    const c = `${base.slice(0, 20 - String(i).length)}${i}`;
    if (!used.has(c)) return c;
  }
  return `${base.slice(0, 12)}${Date.now().toString(36).slice(-6)}`;
}

function passwordError(pw) {
  if (typeof pw !== 'string' || pw.length < 4) return 'A senha precisa ter pelo menos 4 caracteres.';
  if (pw.length > 128) return 'A senha pode ter no máximo 128 caracteres.';
  return null;
}

const SCRYPT = { N: 16384, r: 8, p: 1 };

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(pw), salt, 32, SCRYPT);
  return { algo: 'scrypt', salt: salt.toString('base64'), hash: hash.toString('base64') };
}

function verifyPassword(pw, rec) {
  if (!rec) return true; // conta sem senha
  if (typeof pw !== 'string' || rec.algo !== 'scrypt') return false;
  try {
    const expected = Buffer.from(rec.hash, 'base64');
    const got = crypto.scryptSync(pw, Buffer.from(rec.salt, 'base64'), expected.length, SCRYPT);
    return expected.length === got.length && crypto.timingSafeEqual(expected, got);
  } catch {
    return false;
  }
}

const cleanText = (v, max) => String(v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

/** Aplica um patch ao perfil, aceitando só campos e valores válidos. */
function cleanProfilePatch(current, patch, { badgeIds = null } = {}) {
  const p = { ...DEFAULT_PROFILE, ...(current || {}), unique: { ...DEFAULT_UNIQUE, ...((current && current.unique) || {}) } };
  if (!patch || typeof patch !== 'object') return p;
  if (typeof patch.name === 'string') p.name = cleanText(patch.name, 40);
  if (typeof patch.phrase === 'string') p.phrase = String(patch.phrase).replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, 120);
  if (typeof patch.favoriteGameId === 'string') p.favoriteGameId = patch.favoriteGameId.slice(0, 200);
  if (typeof patch.avatar === 'string') p.avatar = patch.avatar;
  if (typeof patch.banner === 'string') p.banner = patch.banner;
  if (typeof patch.bannerColor === 'string' && (patch.bannerColor === '' || HEX.test(patch.bannerColor))) p.bannerColor = patch.bannerColor.toLowerCase();
  if (FRAMES.includes(patch.frame)) p.frame = patch.frame;
  if (Array.isArray(patch.showcase)) {
    const ok = patch.showcase.filter((id) => typeof id === 'string' && (!badgeIds || badgeIds.includes(id)));
    p.showcase = [...new Set(ok)].slice(0, SHOWCASE_MAX);
  }
  if (patch.unique && typeof patch.unique === 'object') {
    const u = patch.unique;
    if (typeof u.name === 'string' && cleanText(u.name, 24)) p.unique.name = cleanText(u.name, 24);
    for (const k of ['edge', 'second']) {
      if (typeof u[k] === 'string' && (HEX.test(u[k]) || (k === 'second' && !u[k]))) p.unique[k] = u[k].toLowerCase();
    }
    if (['crystal', 'stripes', 'dots', 'satin', 'plain'].includes(u.texture)) p.unique.texture = u.texture;
    if (['stars', 'double', 'wings', 'crown', 'none'].includes(u.trim)) p.unique.trim = u.trim;
    if (Number.isFinite(u.scale)) p.unique.scale = Math.min(125, Math.max(65, Math.round(u.scale)));
    if (UNIQUE_ICONS.includes(u.icon)) p.unique.icon = u.icon;
    if (UNIQUE_SHAPES.includes(u.shape)) p.unique.shape = u.shape;
    if (typeof u.color === 'string' && HEX.test(u.color)) p.unique.color = u.color.toLowerCase();
    if (typeof u.iconColor === 'string' && HEX.test(u.iconColor)) p.unique.iconColor = u.iconColor.toLowerCase();
  }
  return p;
}

function newId() {
  return `acc-${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`;
}

/** Cria uma conta nova. Lança Error com a mensagem para mostrar ao usuário. */
function createAccount({ username, name, password, hint } = {}, taken = [], now = Date.now()) {
  const displayName = cleanText(name || '', 40);
  if (!displayName) throw new Error('Escreva o nome do perfil.');
  const uErr = usernameError(username, taken);
  if (uErr) throw new Error(uErr);
  const pErr = passwordError(password);
  if (pErr) throw new Error(pErr);
  return {
    id: newId(),
    username: normalizeUsername(username),
    password: hashPassword(password),
    hint: hint ? cleanText(hint, 60) : '',
    createdAt: now,
    profile: cleanProfilePatch(DEFAULT_PROFILE, { name: displayName }),
  };
}

/** O que a interface pode ver de uma conta (nunca o hash). */
function publicAccount(a) {
  if (!a) return null;
  return {
    id: a.id,
    username: a.username,
    name: (a.profile && a.profile.name) || a.username,
    avatar: (a.profile && a.profile.avatar) || '',
    hasPassword: Boolean(a.password),
    hint: a.hint || '',
    createdAt: a.createdAt || null,
  };
}

module.exports = {
  USERNAME_RE, FRAMES, UNIQUE_SHAPES, UNIQUE_ICONS, SHOWCASE_MAX, DEFAULT_PROFILE, DEFAULT_UNIQUE,
  normalizeUsername, usernameError, suggestUsername, passwordError, hashPassword, verifyPassword,
  cleanProfilePatch, createAccount, publicAccount,
};
