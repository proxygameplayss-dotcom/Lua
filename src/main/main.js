'use strict';
const path = require('path');
const fs = require('fs');
const { app, BrowserWindow, ipcMain, shell, net, nativeTheme, clipboard } = require('electron');
const { LibraryStore } = require('./store');
const { scanAll } = require('./scanners');
const { quickDriveSignature } = require('./scanners/drives');
const { launchGame } = require('./launcher');
const { findMissingCovers } = require('./covers');
const { dirSize } = require('./lib/fsutil');
const { createUpdater, RELEASES_URL } = require('./updater');
const { extractSection, compareVersions } = require('./changelog');

app.setAppUserModelId('io.github.proxygameplayss.lua');

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let win = null;
  let store = null;
  let updater = null;
  let scanning = null;
  let driveSig = null;

  const send = (channel, payload) => { if (win && !win.isDestroyed()) win.webContents.send(channel, payload); };
  const broadcastLibrary = () => send('library:updated', store.snapshot());

  function createWindow() {
    nativeTheme.themeSource = 'dark';
    const isWin = process.platform === 'win32';
    win = new BrowserWindow({
      width: 1360,
      height: 860,
      minWidth: 980,
      minHeight: 620,
      backgroundColor: '#07080f',
      title: 'Lua',
      icon: path.join(__dirname, '..', 'renderer', 'assets', 'icon.png'),
      show: false,
      titleBarStyle: isWin ? 'hidden' : 'default',
      titleBarOverlay: isWin ? { color: '#07080f', symbolColor: '#c9cdf5', height: 44 } : false,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
        spellcheck: false,
      },
    });
    win.removeMenu();
    win.once('ready-to-show', () => win.show());
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', (e) => e.preventDefault());
    win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  }

  async function computeMissingSizes() {
    const pending = store.gamesToMeasure();
    for (const g of pending) {
      const bytes = await dirSize(g.installPath, { timeoutMs: 180000 });
      if (bytes) { store.setSize(g.installPath, bytes); broadcastLibrary(); }
    }
  }

  // Ícone do executável: usado quando não há capa para o jogo
  async function extractIcons() {
    let changed = false;
    for (const g of Object.values(store.data.games)) {
      if (g.store === 'steam' || !g.executable || store.data.icons[g.id] || g.available === false) continue;
      if (!fs.existsSync(g.executable)) continue;
      try {
        const img = await app.getFileIcon(g.executable, { size: 'large' });
        if (!img.isEmpty()) { store.setIcon(g.id, img.toDataURL()); changed = true; }
      } catch { /* sem ícone */ }
    }
    if (changed) broadcastLibrary();
  }

  async function findCovers() {
    await findMissingCovers(Object.values(store.data.games), (u, o) => net.fetch(u, o), {
      misses: store.data.coverMisses,
      onCover: (id, art) => { store.setCover(id, art); broadcastLibrary(); },
      onMiss: (id) => store.setCoverMiss(id),
    });
  }

  function diagnosticsText() {
    const lines = [`Lua ${app.getVersion()} | ${process.platform} ${process.getSystemVersion ? process.getSystemVersion() : ''} | varredura: ${store.data.scannedAt ? new Date(store.data.scannedAt).toISOString() : 'nunca'}`];
    for (const d of store.data.drives || []) lines.push(`Unidade ${d.id} ${d.label || ''} [${d.category}] livre ${Math.round(d.free / 1e9)}/${Math.round(d.size / 1e9)} GB`);
    for (const [id, st] of Object.entries(store.data.stores || {})) {
      lines.push(`${st.name}: ${st.count} jogo(s)${st.error ? ' (ERRO)' : ''}`);
      const c = st.meta && st.meta.client;
      if (c) lines.push(`  - Aplicativo: ${c.found ? `${c.path} (unidade ${c.drive || '?'})` : 'não instalado'}`);
      for (const src of (st.meta && st.meta.sources) || []) lines.push(`  - ${src.label}: ${src.found ? 'ok' : 'não encontrado'}, ${src.count} | ${src.path}`);
    }
    for (const w of store.data.warnings || []) lines.push(`Aviso [${w.store}]: ${w.message}`);
    const games = Object.values(store.data.games);
    lines.push(`Capas: ${games.filter((g) => g.cover).length}/${games.length} jogos com capa`);
    const gb = (b) => (b ? `${(b / 1024 ** 3).toFixed(2)} GB` : 'sem tamanho');
    lines.push('Jogos:');
    for (const g of games.sort((a, b) => a.store.localeCompare(b.store) || a.title.localeCompare(b.title))) {
      const how = g.sizeMeasuredAt !== undefined ? 'medido' : 'loja';
      lines.push(`  [${g.store}] ${g.title} | ${g.installPath || '?'} | ${gb(g.sizeBytes)} (${how}) | ${g.launch ? g.launch.type : 'sem início'}${g.available === false ? ' | DESCONECTADO' : ''}${g.extra && g.extra.state ? ` | ${g.extra.state}` : ''}${g.extra && g.extra.incomplete ? ' | INCOMPLETO' : ''}`);
    }
    return lines.join('\n');
  }

  function runScan() {
    if (scanning) return scanning;
    send('scan:state', { scanning: true });
    scanning = (async () => {
      try {
        const result = await scanAll({ deepDriveScan: store.data.settings.deepDriveScan });
        store.applyScan(result);
        driveSig = await quickDriveSignature();
        broadcastLibrary();
        // Tarefas em segundo plano: capas e tamanhos que faltam
        // em paralelo: um não espera o outro
        computeMissingSizes().catch(() => {});
        (async () => {
          await extractIcons().catch(() => {});
          await findCovers().catch(() => {});
        })();
        return store.snapshot();
      } finally {
        scanning = null;
        send('scan:state', { scanning: false });
      }
    })();
    return scanning;
  }

  function watchDrives() {
    setInterval(async () => {
      if (!store.data.settings.watchDrives || scanning) return;
      const sig = await quickDriveSignature();
      if (driveSig !== null && sig !== driveSig) {
        const added = [...sig].filter((l) => !driveSig.includes(l)).map((l) => l + ':');
        const removed = [...driveSig].filter((l) => !sig.includes(l)).map((l) => l + ':');
        driveSig = sig;
        send('drives:changed', { added, removed });
        runScan().catch(() => {});
      }
      driveSig = sig;
    }, 4000);
  }

  function findGame(id) {
    const g = store.data.games[id];
    if (!g) throw new Error('Jogo não encontrado na biblioteca.');
    return g;
  }

  function registerIpc() {
    ipcMain.handle('app:info', () => ({
      version: app.getVersion(),
      platform: process.platform,
      isPackaged: app.isPackaged,
      isPortable: Boolean(process.env.PORTABLE_EXECUTABLE_DIR),
      electron: process.versions.electron,
    }));
    ipcMain.handle('library:get', () => store.snapshot());
    ipcMain.handle('library:scan', () => runScan());
    ipcMain.handle('game:launch', async (_e, id) => {
      const g = findGame(id);
      if (g.available === false) throw new Error('A unidade deste jogo não está conectada.');
      await launchGame(g, shell);
      store.recordLaunch(id);
      broadcastLibrary();
      return true;
    });
    ipcMain.handle('game:openFolder', async (_e, id) => {
      const g = findGame(id);
      if (!g.installPath || !fs.existsSync(g.installPath)) throw new Error('Pasta não encontrada.');
      const err = await shell.openPath(g.installPath);
      if (err) throw new Error(err);
      return true;
    });
    ipcMain.handle('game:openStorePage', async (_e, id) => {
      const g = findGame(id);
      const url = g.extra && g.extra.storeUrl;
      if (!url || !/^https:\/\//.test(url)) throw new Error('Sem página de loja para este jogo.');
      await shell.openExternal(url);
      return true;
    });
    ipcMain.handle('game:setFlag', (_e, id, patch) => {
      findGame(id);
      store.setUserFlag(id, patch || {});
      broadcastLibrary();
      return true;
    });
    ipcMain.handle('drive:open', async (_e, driveId) => {
      const d = (store.data.drives || []).find((x) => x.id === driveId);
      if (!d) throw new Error('Unidade não encontrada.');
      const err = await shell.openPath(d.root);
      if (err) throw new Error(err);
      return true;
    });
    ipcMain.handle('settings:get', () => store.data.settings);
    ipcMain.handle('settings:set', (_e, patch) => {
      const s = store.setSettings(patch || {});
      if (process.platform === 'win32' && app.isPackaged && !process.env.PORTABLE_EXECUTABLE_DIR) {
        app.setLoginItemSettings({ openAtLogin: s.startWithWindows });
      }
      return s;
    });
    ipcMain.handle('update:check', () => updater.check({ manual: true }));
    ipcMain.handle('update:install', () => updater.install());
    ipcMain.handle('app:copyDiagnostics', () => { clipboard.writeText(diagnosticsText()); return true; });
    ipcMain.handle('app:openReleases', () => shell.openExternal(RELEASES_URL));
    ipcMain.handle('app:whatsNew', (_e, force) => {
      const version = app.getVersion();
      const last = store.data.lastSeenVersion;
      store.data.lastSeenVersion = version;
      store.save();
      if (!force && last && compareVersions(version, last) <= 0) return null;
      if (!force && !last) return null; // primeira instalação: sem "novidades"
      let md = '';
      try { md = fs.readFileSync(path.join(app.getAppPath(), 'CHANGELOG.md'), 'utf8'); } catch { /* sem changelog */ }
      const section = extractSection(md, version);
      return section ? { version, ...section } : null;
    });
  }

  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });

  app.whenReady().then(() => {
    store = new LibraryStore(app.getPath('userData'));
    updater = createUpdater({ send, getSettings: () => store.data.settings });
    registerIpc();
    createWindow();
    win.webContents.once('did-finish-load', () => {
      if (store.data.settings.scanOnStartup || !store.data.scannedAt) runScan().catch(() => {});
      setTimeout(() => updater.check(), 5000);
      setInterval(() => updater.check(), 6 * 60 * 60 * 1000);
    });
    watchDrives();
  });

  app.on('before-quit', () => store && store.flush());
  app.on('window-all-closed', () => app.quit());
}
