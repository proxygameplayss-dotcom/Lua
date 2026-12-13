'use strict';
const fs = require('fs');
const path = require('path');

const settingsSchema = require('./settings');
const accounts = require('./accounts');
const { computeBadges, BADGE_IDS } = require('./badges');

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

function reconcile(previousGames, scan, { sizes = {}, covers = {} } = {}) {
  const presentDrives = new Set((scan.drives || []).map((d) => d.id));
  const seen = new Set();
  const games = [];
  for (const g of scan.games) {
    seen.add(g.id);
    const prev = previousGames[g.id];
    const merged = { ...g, available: true, firstSeen: (prev && prev.firstSeen) || scan.scannedAt };
    if (!merged.sizeBytes && g.installPath && sizes[g.installPath]) {
      const sz = sizes[g.installPath];
      merged.sizeBytes = typeof sz === 'number' ? sz : sz.bytes;
      merged.sizeMeasuredAt = typeof sz === 'number' ? 0 : sz.at; // formato antigo: medir de novo
    } else if (!merged.sizeBytes) {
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
      accounts: [], lastAccount: '', keepSignedIn: '', session: '', appInfo: {}, titleApp: {}, discoverCache: {}, discoverPrefs: {}, discoverArt: {} };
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
      for (const k of ['appInfo', 'titleApp', 'discoverCache', 'discoverPrefs', 'discoverArt']) this.data[k] = this.data[k] && typeof this.data[k] === 'object' ? this.data[k] : {};
    } catch { /* primeira execução */ }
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
    const games = reconcile(this.data.games, scan, { sizes: this.data.sizes, covers: this.data.covers });
    this.data.games = Object.fromEntries(games.map((g) => [g.id, g]));
    this.data.drives = scan.drives;
    this.data.stores = scan.stores;
    this.data.warnings = scan.warnings;
    this.data.scannedAt = scan.scannedAt;
    this.data.durationMs = scan.durationMs;
    this.save();
  }

  setSize(installPath, bytes) {
    const at = Date.now();
    this.data.sizes[installPath] = { bytes, at };
    for (const g of Object.values(this.data.games)) {
      if (g.installPath === installPath && (!g.sizeBytes || g.sizeMeasuredAt !== undefined)) { g.sizeBytes = bytes; g.sizeMeasuredAt = at; }
    }
    this.save();
  }

  /** Jogos cujo tamanho a Lua precisa medir: sem tamanho, ou medidos há mais de um dia. */
  gamesToMeasure(maxAgeMs = 24 * 3600 * 1000) {
    return Object.values(this.data.games).filter((g) => g.available !== false && g.installPath
      && (!g.sizeBytes || (g.sizeMeasuredAt !== undefined && Date.now() - (g.sizeMeasuredAt || 0) > maxAgeMs)));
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
      return { ...g, icon: this.data.icons[g.id] || null, favorite: Boolean(u.favorite), hidden: Boolean(u.hidden), lastLaunched: u.lastLaunched || null, launchCount: u.launchCount || 0, playMinutes: p.minutes, lastPlayed: p.lastPlayed, achievements: p.achievements };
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

module.exports = { LibraryStore, reconcile, applyArt, DEFAULT_SETTINGS };
