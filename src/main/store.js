'use strict';
const fs = require('fs');
const path = require('path');

const settingsSchema = require('./settings');
const { computeFrames } = require('./frames');
const accounts = require('./accounts');
const { computeBadges, BADGE_IDS } = require('./badges');
const { driveOf, normalize } = require('./lib/paths');

/** Pasta de um arquivo, no formato do Windows ou do Unix. */
const dirOf = (file) => String(file || '').replace(/[\\/][^\\/]*$/, '');

/** Divide argumentos de linha de comando, respeitando aspas. */
function splitArgs(text) {
  if (Array.isArray(text)) return text.filter((a) => typeof a === 'string').slice(0, 40);
  const out = [];
  const re = /"([^"]*)"|(\S+)/g;
  let m;
  while ((m = re.exec(String(text || '').slice(0, 2000)))) out.push(m[1] !== undefined ? m[1] : m[2]);
  return out.slice(0, 40);
}

const DEFAULT_SETTINGS = settingsSchema.defaults();
const DEFAULT_PROFILE = accounts.DEFAULT_PROFILE;

/**
 * Junta o resultado da varredura com o que já era conhecido.
 * Jogos de unidades desconectadas (ex: HD externo) continuam na biblioteca
 * como "indisponíveis"; jogos de unidades presentes que sumiram foram
 * desinstalados e saem da lista.
 */
const ART_VERSION = 2; // aumentar quando a busca de capas mudar, para tentar de novo

/** Aplica a capa encontrada na internet, mantendo a capa local como reserva. */
function applyArt(game, art) {
  if (!art) return game;
  const a = typeof art === 'string' ? { cover: art, fallbacks: [] } : art;
  if (!a.cover) return game;
  const local = game.cover && !/^https?:/i.test(game.cover) ? [game.cover] : [];
  return { ...game, cover: a.cover, coverFallbacks: [...(a.fallbacks || []), ...local] };
}

/** Tamanho final: a medida da pasta; se parte da pasta não abriu, o maior entre medida e loja. */
function measuredBytes(sz, storeBytes) {
  const bytes = typeof sz === 'number' ? sz : sz.bytes;
  if (sz && sz.partial && storeBytes > bytes) return storeBytes;
  return bytes || storeBytes || null;
}

const dayKey = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const PLAY_STATUS = ['', 'playing', 'paused', 'finished', 'abandoned'];
const ART_KINDS = ['poster', 'banner', 'background'];

function reconcile(previousGames, scan, { sizes = {}, covers = {} } = {}) {
  const presentDrives = new Set((scan.drives || []).map((d) => d.id));
  const seen = new Set();
  const games = [];
  for (const g of scan.games) {
    seen.add(g.id);
    const prev = previousGames[g.id];
    const merged = { ...g, available: true, firstSeen: (prev && prev.firstSeen) || scan.scannedAt, storeSize: g.sizeBytes || null };
    const sz = g.installPath && !g.extra?.noGameFiles ? sizes[g.installPath] : null;
    if (sz) {
      // o que a Lua mediu na pasta vale mais que o número informado pela loja
      merged.sizeBytes = measuredBytes(sz, g.sizeBytes);
      merged.sizeMeasuredAt = typeof sz === 'number' ? 0 : sz.at; // formato antigo: medir de novo
      merged.sizePartial = Boolean(sz && sz.partial);
      if ((prev && prev.storeSize !== merged.storeSize) || sz.partial || g.extra?.incomplete) merged.sizeMeasuredAt = 0;
    } else {
      merged.sizeMeasuredAt = null;
    }
    const art = covers[g.id];
    games.push(art && (g.store !== 'steam') && !(g.cover && /^https?:/i.test(g.cover)) ? applyArt(merged, art) : merged);
  }
  for (const prev of Object.values(previousGames)) {
    if (seen.has(prev.id)) continue;
    if (prev.drive && !presentDrives.has(prev.drive)) games.push({ ...prev, available: false });
  }
  return games;
}

class LibraryStore {
  constructor(dir) {
    this.file = path.join(dir, 'library.json');
    this.data = { games: {}, user: {}, sizes: {}, covers: {}, coverMisses: {}, icons: {}, artVersion: ART_VERSION, settings: { ...DEFAULT_SETTINGS }, profile: { ...DEFAULT_PROFILE }, playtime: {}, steamStats: {}, videos: {}, chrome: null, drives: [], stores: {}, warnings: [], scannedAt: null, lastSeenVersion: null,
      accounts: [], lastAccount: '', keepSignedIn: '', session: '', appInfo: {}, titleApp: {}, discoverCache: {}, discoverPrefs: {}, discoverArt: {},
      manual: {}, customArt: {}, sessions: {}, daily: {}, pathOverride: {} };
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      this.data = { ...this.data, ...raw, settings: settingsSchema.load(raw.settings), profile: { ...DEFAULT_PROFILE, ...(raw.profile || {}) } };
      if (this.data.artVersion !== ART_VERSION) {
        // nova forma de buscar capas: esquece as tentativas antigas
        this.data.coverMisses = {};
        this.data.artVersion = ART_VERSION;
      }
      this.data.coverMisses = this.data.coverMisses || {};
      this.data.icons = this.data.icons || {};
      this.data.playtime = this.data.playtime || {};
      this.data.steamStats = this.data.steamStats || {};
      this.data.videos = this.data.videos || {};
      this.data.accounts = Array.isArray(this.data.accounts) ? this.data.accounts : [];
      for (const k of ['appInfo', 'titleApp', 'discoverCache', 'discoverPrefs', 'discoverArt', 'manual', 'customArt', 'sessions', 'daily', 'pathOverride']) {
        this.data[k] = this.data[k] && typeof this.data[k] === 'object' && !Array.isArray(this.data[k]) ? this.data[k] : {};
      }
    } catch { /* primeira execução */ }
    if (this.data.sizeVersion !== 2) {
      this.data.sizes = {};
      this.data.sizeVersion = 2;
      for (const g of Object.values(this.data.games)) {
        if (g.sizeMeasuredAt != null) { g.sizeMeasuredAt = null; g.sizeBytes = g.storeSize || null; }
      }
    }
    this.migrateProfile();
    this.data.session = this.initialSession();
    this._timer = null;
  }

  /* ---------- contas ---------- */

  /** 0.5.0 tinha um perfil só: ele vira a primeira conta (sem senha, até o jogador criar uma). */
  migrateProfile() {
    const old = this.data.profile || {};
    if (this.data.accounts.length || !(old.name || old.avatar || old.phrase || old.favoriteGameId)) return;
    const acc = {
      id: `acc-${Date.now().toString(36)}`,
      username: accounts.suggestUsername(old.name || 'jogador'),
      password: null,
      hint: '',
      createdAt: Date.now(),
      migrated: true,
      profile: accounts.cleanProfilePatch(DEFAULT_PROFILE, old),
    };
    this.data.accounts.push(acc);
    this.data.lastAccount = acc.id;
    this.save();
  }

  initialSession() {
    const list = this.data.accounts;
    const last = list.find((a) => a.id === this.data.lastAccount);
    if (last && (!last.password || this.data.keepSignedIn === last.id)) return last.id;
    if (!last && list.length === 1 && !list[0].password) return list[0].id;
    return '';
  }

  account() {
    return this.data.accounts.find((a) => a.id === this.data.session) || null;
  }

  needsLogin() {
    return this.data.accounts.length > 0 && !this.account();
  }

  accountState() {
    return {
      accounts: this.data.accounts.map(accounts.publicAccount),
      current: accounts.publicAccount(this.account()),
      needsLogin: this.needsLogin(),
      keepSignedIn: Boolean(this.account() && this.data.keepSignedIn === this.data.session),
      lastAccount: this.data.lastAccount || '',
    };
  }

  createAccount(input = {}) {
    const acc = accounts.createAccount(input, this.data.accounts.map((a) => a.username));
    this.data.accounts.push(acc);
    this.data.session = acc.id;
    this.data.lastAccount = acc.id;
    this.data.keepSignedIn = input.remember ? acc.id : '';
    this.save();
    return acc;
  }

  login(id, password, remember = false) {
    const acc = this.data.accounts.find((a) => a.id === id);
    if (!acc) throw new Error('Conta não encontrada.');
    if (!accounts.verifyPassword(password, acc.password)) return false;
    this.data.session = acc.id;
    this.data.lastAccount = acc.id;
    this.data.keepSignedIn = remember ? acc.id : (this.data.keepSignedIn === acc.id ? '' : this.data.keepSignedIn);
    this.save();
    return true;
  }

  logout() {
    if (this.data.keepSignedIn === this.data.session) this.data.keepSignedIn = '';
    this.data.session = '';
    this.save();
  }

  setKeepSignedIn(on) {
    const acc = this.account();
    if (!acc) return false;
    this.data.keepSignedIn = on ? acc.id : '';
    this.save();
    return true;
  }

  changeUsername(username) {
    const acc = this.account();
    if (!acc) throw new Error('Entre em uma conta primeiro.');
    const err = accounts.usernameError(username, this.data.accounts.filter((a) => a !== acc).map((a) => a.username));
    if (err) throw new Error(err);
    acc.username = accounts.normalizeUsername(username);
    this.save();
    return acc;
  }

  /** Define ou troca a senha. Contas sem senha não precisam da atual. */
  setPassword(current, next, hint) {
    const acc = this.account();
    if (!acc) throw new Error('Entre em uma conta primeiro.');
    if (acc.password && !accounts.verifyPassword(current, acc.password)) throw new Error('A senha atual não confere.');
    const err = accounts.passwordError(next);
    if (err) throw new Error(err);
    acc.password = accounts.hashPassword(next);
    if (typeof hint === 'string') acc.hint = hint.trim().slice(0, 60);
    delete acc.migrated;
    this.save();
    return acc;
  }

  removePassword(current) {
    const acc = this.account();
    if (!acc) throw new Error('Entre em uma conta primeiro.');
    if (acc.password && !accounts.verifyPassword(current, acc.password)) throw new Error('A senha atual não confere.');
    acc.password = null;
    acc.hint = '';
    this.save();
    return acc;
  }

  /** Exclui a conta atual (pede a senha, se houver). Devolve a conta excluída. */
  deleteAccount(password) {
    const acc = this.account();
    if (!acc) throw new Error('Entre em uma conta primeiro.');
    if (acc.password && !accounts.verifyPassword(password, acc.password)) throw new Error('A senha não confere.');
    this.data.accounts = this.data.accounts.filter((a) => a !== acc);
    delete this.data.discoverPrefs[acc.id];
    if (this.data.lastAccount === acc.id) this.data.lastAccount = '';
    if (this.data.keepSignedIn === acc.id) this.data.keepSignedIn = '';
    this.data.session = '';
    this.save();
    return acc;
  }

  /** Perfil da conta atual (ou o perfil de visitante, sem conta). */
  profile() {
    const acc = this.account();
    return accounts.cleanProfilePatch(DEFAULT_PROFILE, acc ? acc.profile : this.data.profile);
  }

  badgeContext() {
    const st = this.profileStats();
    const games = Object.values(this.data.games);
    const p = this.profile();
    let maxGame = 0;
    let perfect = 0;
    let launches = 0;
    for (const g of games) {
      const info = this.playInfo(g);
      maxGame = Math.max(maxGame, info.minutes);
      if (info.achievements && info.achievements.total > 0 && info.achievements.achieved >= info.achievements.total) perfect++;
      launches += (this.data.user[g.id] || {}).launchCount || 0;
    }
    return {
      account: this.account() ? 1 : 0,
      scanned: this.data.scannedAt ? 1 : 0,
      games: st.games,
      styled: p.avatar || p.banner ? 1 : 0,
      favorites: Object.entries(this.data.user).filter(([id, u]) => u && u.favorite && this.data.games[id]).length,
      minutes: st.minutes,
      stores: new Set(games.map((g) => g.store)).size,
      drives: new Set(games.filter((g) => g.drive).map((g) => g.drive)).size,
      achieved: st.achieved,
      launches,
      maxGame,
      perfect,
    };
  }

  frames() {
    const owner = this.account() || this.data;
    const earned = Array.isArray(owner.earnedFrames) ? owner.earnedFrames : [];
    const frames = computeFrames(this.badgeContext(), earned);
    const unlocked = frames.filter((f) => f.unlocked && f.hint).map((f) => f.id);
    if (unlocked.length !== earned.length) {
      owner.earnedFrames = unlocked;
      this.save();
    }
    return frames;
  }

  badges() {
    return computeBadges(this.badgeContext());
  }

  save() {
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.flush(), 300);
  }

  flush() {
    clearTimeout(this._timer);
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      const tmp = this.file + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(this.data));
      fs.renameSync(tmp, this.file);
    } catch (e) {
      console.error('Falha ao salvar biblioteca:', e);
    }
  }

  applyScan(scan) {
    const manual = new Set(Object.values(this.data.manual).map((m) => normalize(m.exe)));
    const detected = (scan.games || []).filter((g) => g.store !== 'renpy' || !manual.has(normalize(g.executable)));
    const fixed = { ...scan, games: detected.map((g) => this.withPathOverride(g)) };
    const games = reconcile(this.data.games, fixed, { sizes: this.data.sizes, covers: this.data.covers });
    this.data.games = Object.fromEntries(games.map((g) => [g.id, g]));
    for (const m of Object.values(this.data.manual)) this.data.games[m.id] = this.manualGame(m);
    this.data.drives = scan.drives;
    this.data.stores = scan.stores;
    if (this.data.stores.renpy) this.data.stores.renpy.count = detected.filter((g) => g.store === 'renpy').length;
    this.data.warnings = scan.warnings;
    this.data.scannedAt = scan.scannedAt;
    this.data.durationMs = scan.durationMs;
    this.save();
  }

  /** Guarda a medida da pasta. partial: parte da pasta não pôde ser lida. */
  setSize(installPath, bytes, { partial = false, at = Date.now() } = {}) {
    const old = this.data.sizes[installPath];
    if (partial && old?.bytes) bytes = Math.max(old.bytes, bytes);
    const sz = { bytes, at, ...(partial ? { partial: true } : {}) };
    this.data.sizes[installPath] = sz;
    for (const g of Object.values(this.data.games)) {
      if (g.installPath === installPath) { g.sizeBytes = measuredBytes(sz, g.storeSize); g.sizeMeasuredAt = at; g.sizePartial = partial; }
    }
    this.save();
  }

  /** Jogos cujo tamanho a Lua precisa medir: nunca medidos, ou medidos há mais de uma semana. */
  gamesToMeasure(maxAgeMs = 7 * 24 * 3600 * 1000, now = Date.now()) {
    return Object.values(this.data.games).filter((g) => g.available !== false && g.installPath
      && (g.sizeMeasuredAt == null || now - g.sizeMeasuredAt > maxAgeMs))
      .sort((a, b) => (a.sizeMeasuredAt == null ? 0 : 1) - (b.sizeMeasuredAt == null ? 0 : 1));
  }

  /* ---------- pasta do jogo escolhida pelo jogador ---------- */
  withPathOverride(g) {
    const p = this.data.pathOverride[g.id];
    if (!p) return g;
    return { ...g, installPath: p, drive: driveOf(p) || g.drive, extra: { ...(g.extra || {}), registeredPath: g.installPath, noGameFiles: false, pathByUser: true } };
  }

  setGamePath(id, folder) {
    const g = this.data.games[id];
    if (!g) throw new Error('Jogo não encontrado na biblioteca.');
    if (folder) this.data.pathOverride[id] = folder; else delete this.data.pathOverride[id];
    if (g.store === 'manual' && this.data.manual[id]) {
      this.data.manual[id].folder = folder || '';
      this.data.games[id] = this.manualGame(this.data.manual[id]);
    } else if (folder) {
      this.data.games[id] = { ...this.withPathOverride(g), sizeMeasuredAt: null, sizeBytes: g.storeSize || null };
    }
    this.save();
    return this.data.games[id];
  }

  /* ---------- jogos adicionados à mão ---------- */
  manualGame(m) {
    const folder = m.folder || dirOf(m.exe);
    const sz = this.data.sizes[folder];
    return {
      id: m.id, store: 'manual', storeId: m.id.slice(7), title: m.title, installPath: folder, drive: driveOf(folder) || driveOf(m.exe),
      executable: m.exe, launch: { type: 'exe', target: m.exe, args: m.args || [], cwd: dirOf(m.exe) },
      cover: null, coverFallbacks: [], lastPlayed: null, extra: { manual: true },
      available: fs.existsSync(m.exe), firstSeen: m.addedAt, storeSize: null,
      sizeBytes: sz ? measuredBytes(sz, null) : null, sizeMeasuredAt: sz ? sz.at : null, sizePartial: Boolean(sz?.partial),
    };
  }

  addManualGame({ title, exe, args = '', folder = '' } = {}, now = Date.now()) {
    const name = String(title || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!name) throw new Error('Escreva o nome do jogo.');
    if (typeof exe !== 'string' || !/\.exe$/i.test(exe)) throw new Error('Escolha o executável do jogo (.exe).');
    const argv = splitArgs(args);
    const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'jogo';
    const id = `manual:${slug}-${now.toString(36)}`;
    const m = { id, title: name, exe, args: argv, folder: folder || '', addedAt: now };
    for (const game of Object.values(this.data.games)) {
      if (game.store === 'renpy' && normalize(game.executable) === normalize(exe)) {
        throw new Error('Este jogo Ren’Py já está na biblioteca.');
      }
    }
    this.data.manual[id] = m;
    this.data.games[id] = this.manualGame(m);
    this.save();
    return this.data.games[id];
  }

  editManualGame(id, patch = {}) {
    const m = this.data.manual[id];
    if (!m) throw new Error('Só jogos adicionados à mão podem ser editados aqui.');
    if (typeof patch.title === 'string' && patch.title.trim()) m.title = patch.title.replace(/\s+/g, ' ').trim().slice(0, 80);
    if (typeof patch.exe === 'string' && /\.exe$/i.test(patch.exe)) m.exe = patch.exe;
    if (typeof patch.args === 'string') m.args = splitArgs(patch.args);
    this.data.games[id] = this.manualGame(m);
    this.save();
    return this.data.games[id];
  }

  removeManualGame(id) {
    if (!this.data.manual[id]) throw new Error('Só jogos adicionados à mão podem ser removidos.');
    delete this.data.manual[id];
    delete this.data.games[id];
    delete this.data.user[id];
    delete this.data.pathOverride[id];
    const art = this.data.customArt[id];
    delete this.data.customArt[id];
    this.save();
    return art ? Object.values(art).map((a) => a.file) : [];
  }

  /* ---------- artes personalizadas ---------- */
  setCustomArt(id, kind, file) {
    if (!this.data.games[id]) throw new Error('Jogo não encontrado na biblioteca.');
    if (!ART_KINDS.includes(kind)) throw new Error('Tipo de arte inválido.');
    const cur = this.data.customArt[id] || {};
    const old = cur[kind] ? cur[kind].file : null;
    this.data.customArt[id] = { ...cur, [kind]: { file, at: Date.now() } };
    this.save();
    return old;
  }

  removeCustomArt(id, kind) {
    const cur = this.data.customArt[id];
    if (!cur || !cur[kind]) return null;
    const old = cur[kind].file;
    delete cur[kind];
    if (!Object.keys(cur).length) delete this.data.customArt[id];
    this.save();
    return old;
  }

  /* ---------- sessões e dias jogados ---------- */
  recordSession(id, start, end) {
    if (!this.data.games[id] || !(end > start)) return;
    const list = this.data.sessions[id] || [];
    list.push({ start: Math.round(start), end: Math.round(end) });
    this.data.sessions[id] = list.slice(-80);
    this.save();
  }

  /** Estatísticas da página do jogo: últimos 30 dias, sessões e sequências de dias. */
  gameStats(id, now = Date.now()) {
    const daily = this.data.daily[id] || {};
    const days = [];
    for (let i = 29; i >= 0; i--) {
      const k = dayKey(now - i * 86400e3);
      days.push({ day: k, minutes: Math.round((daily[k] || 0) / 60) });
    }
    const played = new Set(Object.keys(daily).filter((k) => daily[k] >= 60));
    for (const se of this.data.sessions[id] || []) if (se.end - se.start >= 60e3) played.add(dayKey(se.start));
    const sorted = [...played].sort();
    let best = 0;
    let run = 0;
    let prev = null;
    for (const k of sorted) {
      const t = Date.parse(k + 'T12:00:00');
      run = prev != null && Math.round((t - prev) / 86400e3) === 1 ? run + 1 : 1;
      best = Math.max(best, run);
      prev = t;
    }
    // sequência atual: termina hoje ou ontem
    let streak = 0;
    for (let i = 0; i < 400; i++) {
      const k = dayKey(now - i * 86400e3);
      if (played.has(k)) streak++;
      else if (i === 0) continue;
      else break;
    }
    const sessions = (this.data.sessions[id] || []).slice(-30).reverse();
    return { days, sessions, streak, bestStreak: best, daysPlayed: played.size };
  }

  setCover(id, art) {
    const value = { cover: art.cover, fallbacks: art.fallbacks || [], source: art.source || null };
    this.data.covers[id] = value;
    delete this.data.coverMisses[id];
    if (this.data.games[id]) this.data.games[id] = applyArt(this.data.games[id], value);
    this.save();
  }

  setCoverMiss(id) {
    this.data.coverMisses[id] = Date.now();
    this.save();
  }

  setIcon(id, dataUrl) {
    this.data.icons[id] = dataUrl;
    this.save();
  }

  setUserFlag(id, patch) {
    const allowed = {};
    for (const k of ['favorite', 'hidden']) if (k in patch) allowed[k] = Boolean(patch[k]);
    if ('status' in patch && PLAY_STATUS.includes(patch.status)) allowed.status = patch.status;
    this.data.user[id] = { ...(this.data.user[id] || {}), ...allowed };
    this.save();
  }

  recordLaunch(id) {
    const u = this.data.user[id] || {};
    this.data.user[id] = { ...u, lastLaunched: Date.now(), launchCount: (u.launchCount || 0) + 1 };
    this.save();
  }

  setSettings(patch) {
    this.data.settings = settingsSchema.merge(this.data.settings, patch);
    this.save();
    return this.data.settings;
  }

  setProfile(patch) {
    if (patch?.frame && this.frames().some((f) => f.id === patch.frame && !f.unlocked)) {
      throw new Error('Essa moldura ainda está bloqueada.');
    }
    const acc = this.account();
    const p = accounts.cleanProfilePatch(acc ? acc.profile : this.data.profile, patch || {}, { badgeIds: BADGE_IDS });
    if (acc) acc.profile = p; else this.data.profile = p;
    this.save();
    return p;
  }

  /** Soma tempo de jogo medido pela Lua (processo do jogo aberto). */
  addPlaytime(id, seconds, now = Date.now()) {
    if (!this.data.games[id] || !(seconds > 0)) return;
    const p = this.data.playtime[id] || { seconds: 0, lastPlayed: 0 };
    this.data.playtime[id] = { seconds: p.seconds + Math.round(seconds), lastPlayed: now };
    const d = this.data.daily[id] || (this.data.daily[id] = {});
    const k = dayKey(now);
    d[k] = (d[k] || 0) + Math.round(seconds);
    const keys = Object.keys(d);
    if (keys.length > 400) for (const old of keys.sort().slice(0, keys.length - 400)) delete d[old];
    this.save();
  }

  setSteamStats(stats) {
    this.data.steamStats = stats || {};
    this.save();
  }

  setVideo(id, url) {
    this.data.videos[id] = { url: url || '', at: Date.now() };
    this.save();
  }

  /** Minutos jogados: o maior valor entre a loja (Steam) e o que a Lua mediu. */
  playInfo(g) {
    const lua = this.data.playtime[g.id];
    const st = g.store === 'steam' ? this.data.steamStats[g.storeId] : null;
    const minutes = Math.max(lua ? Math.round(lua.seconds / 60) : 0, st ? st.minutes || 0 : 0);
    const lastPlayed = Math.max(lua ? lua.lastPlayed || 0 : 0, st && st.lastPlayed ? st.lastPlayed : 0, g.lastPlayed || 0) || null;
    const achievements = st && st.total ? { achieved: st.achieved || 0, total: st.total } : null;
    return { minutes, lastPlayed, achievements };
  }

  profileStats() {
    let minutes = 0;
    let played = 0;
    let achieved = 0;
    let achTotal = 0;
    for (const g of Object.values(this.data.games)) {
      const p = this.playInfo(g);
      const u = this.data.user[g.id] || {};
      minutes += p.minutes;
      if (p.minutes > 0 || p.lastPlayed || u.lastLaunched) played++;
      if (p.achievements) { achieved += p.achievements.achieved; achTotal += p.achievements.total; }
    }
    return { minutes, played, achieved, achTotal, games: Object.keys(this.data.games).length };
  }

  snapshot() {
    const games = Object.values(this.data.games).map((g) => {
      const u = this.data.user[g.id] || {};
      const p = this.playInfo(g);
      const out = { ...g, icon: this.data.icons[g.id] || null, favorite: Boolean(u.favorite), hidden: Boolean(u.hidden), status: u.status || '', lastLaunched: u.lastLaunched || null, launchCount: u.launchCount || 0, playMinutes: p.minutes, lastPlayed: p.lastPlayed, achievements: p.achievements };
      const art = this.data.customArt[g.id];
      if (art) {
        out.customArt = Object.fromEntries(Object.entries(art).map(([k, a]) => [k, a.file]));
        if (art.poster) { out.originalCover = g.cover || null; out.coverFallbacks = [g.cover, ...(g.coverFallbacks || [])].filter(Boolean); out.cover = art.poster.file; }
        if (art.banner) out.banner = art.banner.file;
        if (art.background) out.background = art.background.file;
      }
      return out;
    });
    return {
      games,
      drives: this.data.drives,
      stores: this.data.stores,
      warnings: this.data.warnings,
      scannedAt: this.data.scannedAt,
      durationMs: this.data.durationMs || null,
    };
  }
}

module.exports = { LibraryStore, reconcile, applyArt, measuredBytes, splitArgs, dayKey, PLAY_STATUS, ART_KINDS, DEFAULT_SETTINGS };
