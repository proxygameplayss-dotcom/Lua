'use strict';
const fs = require('fs');
const path = require('path');

const DEFAULT_SETTINGS = {
  autoUpdate: true,
  scanOnStartup: true,
  deepDriveScan: true,
  watchDrives: true,
  startWithWindows: false,
};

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
    this.data = { games: {}, user: {}, sizes: {}, covers: {}, coverMisses: {}, icons: {}, artVersion: ART_VERSION, settings: { ...DEFAULT_SETTINGS }, drives: [], stores: {}, warnings: [], scannedAt: null, lastSeenVersion: null };
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      this.data = { ...this.data, ...raw, settings: { ...DEFAULT_SETTINGS, ...(raw.settings || {}) } };
      if (this.data.artVersion !== ART_VERSION) {
        // nova forma de buscar capas: esquece as tentativas antigas
        this.data.coverMisses = {};
        this.data.artVersion = ART_VERSION;
      }
      this.data.coverMisses = this.data.coverMisses || {};
      this.data.icons = this.data.icons || {};
    } catch { /* primeira execução */ }
    this._timer = null;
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
    for (const k of Object.keys(DEFAULT_SETTINGS)) if (k in patch) this.data.settings[k] = Boolean(patch[k]);
    this.save();
    return this.data.settings;
  }

  snapshot() {
    const games = Object.values(this.data.games).map((g) => {
      const u = this.data.user[g.id] || {};
      return { ...g, icon: this.data.icons[g.id] || null, favorite: Boolean(u.favorite), hidden: Boolean(u.hidden), lastLaunched: u.lastLaunched || null, launchCount: u.launchCount || 0 };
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
