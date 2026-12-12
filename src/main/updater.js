'use strict';
const { app } = require('electron');

const RELEASES_URL = 'https://github.com/proxygameplayss-dotcom/Lua/releases';

/**
 * Atualização automática pelas Releases do GitHub (electron-updater).
 * A versão instalada (Setup) baixa e instala sozinha; a versão portátil
 * apenas avisa e abre a página de download.
 */
function createUpdater({ send, getSettings }) {
  const isPortable = Boolean(process.env.PORTABLE_EXECUTABLE_DIR);
  let autoUpdater = null;
  let state = { state: 'idle', version: null, percent: 0, message: null, isPortable, releasesUrl: RELEASES_URL };

  const emit = (patch) => { state = { ...state, ...patch }; send('update:status', state); };

  if (app.isPackaged) {
    try {
      autoUpdater = require('electron-updater').autoUpdater;
      // Endereço explícito: funciona também na versão portátil, que não traz app-update.yml
      autoUpdater.setFeedURL({ provider: 'github', owner: 'proxygameplayss-dotcom', repo: 'Lua', releaseType: 'release' });
      autoUpdater.autoDownload = !isPortable;
      autoUpdater.autoInstallOnAppQuit = true;
      autoUpdater.on('checking-for-update', () => emit({ state: 'checking', message: null }));
      autoUpdater.on('update-available', (info) => emit({ state: isPortable ? 'available-portable' : 'downloading', version: info.version, percent: 0 }));
      autoUpdater.on('update-not-available', () => emit({ state: 'up-to-date' }));
      autoUpdater.on('download-progress', (p) => emit({ state: 'downloading', percent: Math.round(p.percent || 0) }));
      autoUpdater.on('update-downloaded', (info) => emit({ state: 'ready', version: info.version, percent: 100 }));
      autoUpdater.on('error', (err) => emit({ state: 'error', message: err ? String(err.message || err).split('\n')[0] : 'Erro desconhecido' }));
    } catch (e) {
      autoUpdater = null;
    }
  }

  async function check({ manual = false } = {}) {
    if (!autoUpdater) {
      emit({ state: 'dev', message: 'Atualizações automáticas só funcionam na versão instalada.' });
      return state;
    }
    if (!manual && !getSettings().autoUpdate) return state;
    try { await autoUpdater.checkForUpdates(); } catch (e) { emit({ state: 'error', message: String(e.message || e).split('\n')[0] }); }
    emit({ checkedAt: Date.now() });
    return state;
  }

  function install() {
    if (autoUpdater && state.state === 'ready') {
      setImmediate(() => autoUpdater.quitAndInstall(false, true));
      return true;
    }
    return false;
  }

  return { check, install, getState: () => state, RELEASES_URL };
}

module.exports = { createUpdater, RELEASES_URL };
