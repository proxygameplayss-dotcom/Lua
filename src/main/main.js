'use strict';
const path = require('path');
const fs = require('fs');
const { app, BrowserWindow, ipcMain, shell, net, nativeTheme, clipboard, screen, Tray, Menu, dialog, nativeImage } = require('electron');
const { createSelene } = require('./selene/api');
const { usageSampler } = require('./usage');
const { LibraryStore } = require('./store');
const { scanAll } = require('./scanners');
const { quickDriveSignature } = require('./scanners/drives');
const { readSteamStats } = require('./scanners/steamstats');
const { launchGame } = require('./launcher');
const { findMissingCovers } = require('./covers');
const { dirSizeInfo } = require('./lib/fsutil');
const artwork = require('./artwork');
const { createUpdater, RELEASES_URL } = require('./updater');
const { extractSection, compareVersions } = require('./changelog');
const { readHardware } = require('./system');
const { createPlayTracker } = require('./playtracker');
const { pickDisplay, displayList, fitBounds } = require('./windowing');
const { createDiscover } = require('./discover');
const { RARITIES } = require('./badges');

// O identificador de instalação e o diretório dos perfis são os da 0.8.
const profileRoot = app.getPath('userData');
app.setName('Lua.');
fs.mkdirSync(profileRoot, { recursive: true });
app.setPath('userData', profileRoot);
app.setAppUserModelId('io.github.proxygameplayss.lua');

const ICON = path.join(__dirname, '..', 'renderer', 'assets', 'icon.png');
const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'];
const AUDIO_EXT = ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'webm'];
const HEX = /^#[0-9a-f]{6}$/i;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let win = null;
  let store = null;
  let updater = null;
  let scanning = null;
  let driveSig = null;
  let tray = null;
  let trayHintShown = false;
  let quitting = false;
  let gaming = [];
  let gamingSince = {};
  let tracker = null;
  let measuring = false;
  let measureAgain = false;
  let imagesWin = null;
  let lastDriveCheck = 0;
  let boundsTimer = null;
  let discover = null;
  const loginFails = { count: 0, until: 0 };

  const send = (channel, payload) => { if (win && !win.isDestroyed()) win.webContents.send(channel, payload); };
  const broadcastLibrary = () => send('library:updated', store.snapshot());
  const settings = () => store.data.settings;
  const isWin = process.platform === 'win32';

  /* ---------- janela ---------- */
  function initialBounds() {
    const s = settings();
    const display = pickDisplay(screen, s.display);
    const saved = store.data.windowBounds;
    if (saved && saved.displayId === String(display.id)) return fitBounds(saved, display.workArea);
    return fitBounds({ width: 1360, height: 860 }, display.workArea, true);
  }

  /** Ícone da janela: o da Lua no tema escolhido (salvo pela interface), ou o padrão. */
  function themedIconPath() {
    const p = path.join(app.getPath('userData'), 'icone-tema.png');
    return fs.existsSync(p) ? p : ICON;
  }

  function createWindow({ hidden = false } = {}) {
    const chrome = store.data.chrome || {};
    nativeTheme.themeSource = chrome.light ? 'light' : 'dark';
    const bounds = initialBounds();
    win = new BrowserWindow({
      ...bounds,
      minWidth: 980,
      minHeight: 620,
      backgroundColor: HEX.test(chrome.bg || '') ? chrome.bg : '#07080f',
      title: 'Lua.',
      icon: themedIconPath(),
      show: false,
      titleBarStyle: isWin ? 'hidden' : 'default',
      titleBarOverlay: isWin ? { color: HEX.test(chrome.bg || '') ? chrome.bg : '#07080f', symbolColor: HEX.test(chrome.symbol || '') ? chrome.symbol : '#c9cdf5', height: 44 } : false,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
        spellcheck: false,
        autoplayPolicy: 'no-user-gesture-required',
      },
    });
    win.removeMenu();
    if (store.data.windowMaximized && settings().windowMode === 'normal') win.maximize();
    win.once('ready-to-show', () => {
      applyWindowMode(settings().windowMode, { initial: true });
      if (!hidden) win.show();
    });
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', (e) => e.preventDefault());
    const remember = () => {
      clearTimeout(boundsTimer);
      boundsTimer = setTimeout(() => {
        if (!win || win.isDestroyed() || settings().windowMode !== 'normal' || win.isFullScreen() || win.isMinimized()) return;
        store.data.windowMaximized = win.isMaximized();
        if (!win.isMaximized()) {
          const b = win.getBounds();
          store.data.windowBounds = { ...b, displayId: String(screen.getDisplayMatching(b).id) };
        }
        store.save();
      }, 400);
    };
    win.on('resize', remember);
    win.on('move', remember);
    win.on('enter-full-screen', () => send('window:state', { fullscreen: true }));
    win.on('leave-full-screen', () => {
      send('window:state', { fullscreen: false });
      // Saiu da tela cheia pelo sistema (ex: tecla Esc do Windows): volta ao modo normal
      if (settings().windowMode === 'fullscreen' && !applyingMode) { store.setSettings({ windowMode: 'normal' }); applyWindowMode('normal'); send('settings:changed', settings()); }
    });
    win.on('close', (e) => {
      if (!quitting && settings().closeToTray) {
        e.preventDefault();
        win.hide();
        if (tray && !trayHintShown && isWin) {
          trayHintShown = true;
          tray.displayBalloon({ iconType: 'info', title: 'A Lua continua aberta', content: 'Ela está na bandeja, perto do relógio. Clique no ícone para voltar.' });
        }
      }
    });
    win.on('focus', () => send('window:focus', true));
    win.on('blur', () => send('window:focus', false));
    win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  }

  let applyingMode = false;
  function applyWindowMode(mode, { initial = false } = {}) {
    if (!win || win.isDestroyed()) return;
    applyingMode = true;
    const display = pickDisplay(screen, settings().display, win);
    try {
      if (mode === 'fullscreen') {
        if (win.isFullScreen()) win.setFullScreen(false);
        win.setResizable(true);
        win.setMovable(true);
        win.setBounds(fitBounds(win.getBounds(), display.workArea, true));
        win.setFullScreen(true);
      } else if (mode === 'borderless') {
        if (win.isFullScreen()) win.setFullScreen(false);
        if (win.isMaximized()) win.unmaximize();
        win.setResizable(false);
        win.setMovable(false);
        win.setBounds(display.bounds);
      } else {
        if (win.isFullScreen()) win.setFullScreen(false);
        win.setResizable(true);
        win.setMovable(true);
        if (!initial) {
          const saved = store.data.windowBounds;
          const target = saved && saved.displayId === String(display.id) ? fitBounds(saved, display.workArea) : fitBounds(win.getBounds(), display.workArea, true);
          win.setBounds(target);
        }
      }
    } finally {
      setTimeout(() => { applyingMode = false; }, 600);
    }
    send('window:state', { mode, fullscreen: mode === 'fullscreen' });
  }

  function showWindow() {
    if (!win || win.isDestroyed()) { createWindow(); return; }
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  }

  /* ---------- bandeja ---------- */
  function syncTray() {
    if (settings().closeToTray && !tray) {
      tray = new Tray(nativeImage.createFromPath(themedIconPath()).resize({ width: 16, height: 16 }));
      tray.setToolTip('Lua.');
      tray.setContextMenu(Menu.buildFromTemplate([
        { label: 'Abrir Lua.', click: showWindow },
        { label: 'Procurar jogos', click: () => runScan(true).catch(() => {}) },
        { type: 'separator' },
        { label: 'Sair', click: () => { quitting = true; app.quit(); } },
      ]));
      tray.on('click', showWindow);
    } else if (!settings().closeToTray && tray) {
      tray.destroy();
      tray = null;
    }
  }

  function syncLoginItem() {
    if (!isWin || !app.isPackaged || process.env.PORTABLE_EXECUTABLE_DIR) return;
    const s = settings();
    app.setLoginItemSettings({ openAtLogin: s.startWithWindows, args: s.closeToTray ? ['--hidden'] : [] });
  }

  /* ---------- biblioteca ---------- */
  /** Mede a pasta de cada jogo (o tamanho real no disco vale mais que o informado pela loja). */
  async function computeMissingSizes(only = null, refresh = false) {
    if (measuring && !only) { measureAgain = true; return; }
    if (!only) measuring = true;
    try {
      const pending = only ? [only] : store.gamesToMeasure(refresh ? -1 : 24 * 3600e3);
      const done = new Set();
      for (const g of pending) {
        if (done.has(g.installPath)) continue;
        done.add(g.installPath);
        // durante o jogo, a medição espera para não pesar no disco
        while (!only && gaming.length && settings().gameQuiet) await new Promise((r) => setTimeout(r, 30000));
        if (g.extra?.noGameFiles || path.resolve(g.installPath) === path.parse(path.resolve(g.installPath)).root) {
          if (only) throw new Error('Selecione a pasta que contém os arquivos do jogo.');
          continue;
        }
        const info = await dirSizeInfo(g.installPath, { timeoutMs: 300000 });
        if ((!info || !info.files) && only) throw new Error('Não consegui medir os arquivos. Confira a pasta do jogo e as permissões.');
        if (info && info.bytes > 0) { store.setSize(g.installPath, info.bytes, { partial: info.denied > 0 }); broadcastLibrary(); }
      }
    } finally {
      if (!only) {
        measuring = false;
        if (measureAgain) { measureAgain = false; computeMissingSizes(null, true).catch(() => {}); }
      }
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
    const lines = [`Lua. ${app.getVersion()} | ${process.platform} ${process.getSystemVersion ? process.getSystemVersion() : ''} | varredura: ${store.data.scannedAt ? new Date(store.data.scannedAt).toISOString() : 'nunca'}`];
    for (const d of store.data.drives || []) lines.push(`Unidade ${d.id} ${d.label || ''} [${d.category}] livre ${Math.round(d.free / 1e9)}/${Math.round(d.size / 1e9)} GB`);
    for (const [, st] of Object.entries(store.data.stores || {})) {
      lines.push(`${st.name}: ${st.count} jogo(s)${st.error ? ' (ERRO)' : ''}`);
      const c = st.meta && st.meta.client;
      if (c) lines.push(`  - Aplicativo: ${c.found ? `${c.path} (unidade ${c.drive || '?'})` : 'não instalado'}`);
      for (const src of (st.meta && st.meta.sources) || []) lines.push(`  - ${src.label}: ${src.found ? 'ok' : 'não encontrado'}, ${src.count} | ${src.path}`);
    }
    for (const w of store.data.warnings || []) lines.push(`Aviso [${w.store}]: ${w.message}`);
    const games = Object.values(store.data.games);
    lines.push(`Capas: ${games.filter((g) => g.cover).length}/${games.length} jogos com capa`);
    const ps = store.profileStats();
    lines.push(`Tempo de jogo: ${Math.round(ps.minutes / 60)} h | jogados: ${ps.played} | conquistas Steam: ${ps.achieved}/${ps.achTotal}`);
    const gb = (b) => (b ? `${(b / 1024 ** 3).toFixed(2)} GB` : 'sem tamanho');
    lines.push('Jogos:');
    for (const g of games.sort((a, b) => a.store.localeCompare(b.store) || a.title.localeCompare(b.title))) {
      const how = g.sizeMeasuredAt ? `medido${(store.data.sizes[g.installPath] || {}).partial ? ', parcial' : ''}${g.storeSize ? `, loja ${gb(g.storeSize)}` : ''}` : 'loja';
      lines.push(`  [${g.store}] ${g.title} | ${g.installPath || '?'} | ${gb(g.sizeBytes)} (${how}) | ${g.launch ? g.launch.type : 'sem início'}${g.available === false ? ' | DESCONECTADO' : ''}${g.extra && g.extra.state ? ` | ${g.extra.state}` : ''}${g.extra && g.extra.incomplete ? ' | INCOMPLETO' : ''}${g.extra && g.extra.registeredPath ? ` | pasta registrada: ${g.extra.registeredPath}` : ''}${g.extra && g.extra.noGameFiles ? ' | SEM .build.info' : ''}`);
    }
    return lines.join('\n');
  }

  function runScan(refreshSizes = false) {
    if (scanning) return scanning;
    send('scan:state', { scanning: true });
    scanning = (async () => {
      try {
        const result = await scanAll({ deepDriveScan: settings().deepDriveScan });
        store.applyScan(result);
        const steamMeta = result.stores && result.stores.steam && result.stores.steam.meta;
        if (steamMeta && steamMeta.client && steamMeta.client.path) {
          store.setSteamStats(await readSteamStats(steamMeta.client.path).catch(() => store.data.steamStats));
        }
        driveSig = await quickDriveSignature();
        broadcastLibrary();
        // Tarefas em segundo plano (em paralelo): tamanhos, ícones e capas
        computeMissingSizes(null, refreshSizes).catch(() => {});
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
      if (!settings().watchDrives || scanning) return;
      // Durante o jogo, olha os discos com menos frequência
      if (gaming.length && settings().gameQuiet && Date.now() - lastDriveCheck < 30000) return;
      lastDriveCheck = Date.now();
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

  /** Appid da Steam do jogo (da própria Steam ou da capa encontrada na Steam). */
  function steamAppIdOf(g) {
    if (g.store === 'steam') return g.storeId;
    const art = store.data.covers[g.id];
    const m = art && /\/apps\/(\d+)\//.exec(art.cover || '');
    return m ? m[1] : null;
  }

  async function gameVideo(id) {
    const g = findGame(id);
    const cached = store.data.videos[id];
    if (cached && Date.now() - cached.at < 7 * 24 * 3600 * 1000) return cached.url || null;
    const appid = steamAppIdOf(g);
    if (!appid) { store.setVideo(id, ''); return null; }
    let url = '';
    try {
      const r = await net.fetch(`https://store.steampowered.com/api/appdetails?appids=${appid}&filters=movies`, { signal: AbortSignal.timeout(12000) });
      const j = await r.json();
      const movies = (j && j[appid] && j[appid].data && j[appid].data.movies) || [];
      for (const mv of movies) {
        url = (mv.webm && (mv.webm['480'] || mv.webm.max)) || (mv.mp4 && (mv.mp4['480'] || mv.mp4.max)) || '';
        if (url) break;
      }
    } catch { url = ''; }
    url = /^https:\/\//.test(url) ? url : '';
    store.setVideo(id, url);
    return url || null;
  }

  function copyInto(dir, src, name) {
    fs.mkdirSync(dir, { recursive: true });
    const dest = path.join(dir, name);
    fs.copyFileSync(src, dest);
    return dest;
  }

  function identifyDisplays() {
    const list = screen.getAllDisplays();
    list.forEach((d, i) => {
      const w = new BrowserWindow({
        x: d.bounds.x + Math.round(d.bounds.width / 2) - 110, y: d.bounds.y + Math.round(d.bounds.height / 2) - 110,
        width: 220, height: 220, frame: false, transparent: true, alwaysOnTop: true, focusable: false, skipTaskbar: true, resizable: false, show: false,
        webPreferences: { sandbox: true, contextIsolation: true, javascript: false },
      });
      const html = `<html><body style="margin:0;display:grid;place-items:center;height:100vh;background:transparent;font-family:Segoe UI,sans-serif"><div style="width:200px;height:200px;border-radius:40px;background:rgba(10,12,28,.88);color:#fff;display:grid;place-items:center;font-size:120px;font-weight:700;border:3px solid #aab6ff">${i + 1}</div></body></html>`;
      w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
      w.once('ready-to-show', () => w.showInactive());
      setTimeout(() => { if (!w.isDestroyed()) w.destroy(); }, 2200);
    });
    return list.length;
  }

  const accountsPublic = (acc) => require('./accounts').publicAccount(acc);

  function registerIpc() {
    const measureUsage = usageSampler(() => app.getAppMetrics());
    ipcMain.handle('app:usage', () => measureUsage());
    ipcMain.handle('app:info', () => ({
      version: app.getVersion(),
      platform: process.platform,
      isPackaged: app.isPackaged,
      isPortable: Boolean(process.env.PORTABLE_EXECUTABLE_DIR),
      electron: process.versions.electron,
      chrome: process.versions.chrome,
    }));
    ipcMain.handle('library:get', () => store.snapshot());
    ipcMain.handle('library:scan', () => runScan(true));
    ipcMain.handle('game:launch', async (_e, id) => {
      const g = findGame(id);
      if (g.available === false) throw new Error('A unidade deste jogo não está conectada.');
      await launchGame(g, shell);
      store.recordLaunch(id);
      broadcastLibrary();
      // olha logo os programas abertos, para o "Jogando agora" aparecer rápido
      if (tracker) for (const ms of [8000, 20000, 40000]) setTimeout(() => tracker.tick().catch(() => {}), ms);
      return true;
    });
    ipcMain.handle('game:stats', (_e, id) => { findGame(id); return store.gameStats(id); });
    ipcMain.handle('game:since', () => gamingSince);
    ipcMain.handle('game:remeasure', async (_e, id) => {
      const g = findGame(id);
      if (!g.installPath || !fs.existsSync(g.installPath)) throw new Error('A pasta do jogo não foi encontrada.');
      await computeMissingSizes(g);
      return store.snapshot().games.find((x) => x.id === id) || null;
    });
    ipcMain.handle('game:pickFolder', async (_e, id) => {
      const g = findGame(id);
      const r = await dialog.showOpenDialog(win, { title: `Pasta de ${g.title}`, defaultPath: g.installPath && fs.existsSync(g.installPath) ? g.installPath : undefined, properties: ['openDirectory'] });
      if (r.canceled || !r.filePaths[0]) return null;
      store.setGamePath(id, r.filePaths[0]);
      broadcastLibrary();
      computeMissingSizes(store.data.games[id]).catch(() => {});
      return true;
    });

    /* ---------- jogos adicionados à mão ---------- */
    ipcMain.handle('manual:pickExe', async () => {
      const r = await dialog.showOpenDialog(win, { title: 'Executável do jogo', properties: ['openFile'], filters: [{ name: 'Programas', extensions: ['exe'] }] });
      if (r.canceled || !r.filePaths[0]) return null;
      const exe = r.filePaths[0];
      const folder = path.basename(path.dirname(exe));
      const file = path.basename(exe, path.extname(exe));
      const generic = /^(bin|binaries|win64|win32|x64|x86|x86_64|game|_retail_)$/i.test(folder);
      const guess = (generic ? path.basename(path.dirname(path.dirname(exe))) : folder) || file;
      return { exe, title: guess.replace(/[_.]+/g, ' ').replace(/\s+/g, ' ').trim() };
    });
    ipcMain.handle('manual:add', async (_e, input) => {
      const exe = input && input.exe;
      if (typeof exe !== 'string' || !/\.exe$/i.test(exe) || !fs.existsSync(exe)) throw new Error('Escolha o executável do jogo (.exe).');
      const g = store.addManualGame({ title: input.title, exe, args: input.args || '' });
      broadcastLibrary();
      computeMissingSizes(g).catch(() => {});
      (async () => { await extractIcons().catch(() => {}); await findCovers().catch(() => {}); })();
      return g.id;
    });
    ipcMain.handle('manual:edit', (_e, id, patch) => {
      if (patch && patch.exe && !fs.existsSync(patch.exe)) throw new Error('Executável não encontrado.');
      const previous = store.data.games[id]?.installPath;
      const game = store.editManualGame(id, patch || {});
      broadcastLibrary();
      if (game.installPath !== previous) computeMissingSizes(game).catch(() => {});
      return true;
    });
    ipcMain.handle('manual:remove', (_e, id) => {
      for (const f of store.removeManualGame(id)) if (ownedArt(f)) fs.rmSync(f, { force: true });
      broadcastLibrary();
      return true;
    });

    /* ---------- artes personalizadas ---------- */
    const artDir = () => path.join(app.getPath('userData'), 'artes');
    const ownedArt = (f) => typeof f === 'string' && f.startsWith(artDir() + path.sep);
    const artKind = (k) => { if (!artwork.KINDS.includes(k)) throw new Error('Tipo de arte inválido.'); return k; };
    ipcMain.handle('art:candidates', async (_e, id, kind) => artwork.artCandidates(findGame(id), artKind(kind), (u, o) => net.fetch(u, o)));
    ipcMain.handle('art:fetch', (_e, url) => artwork.fetchImage(url, (u, o) => net.fetch(u, o)));
    ipcMain.handle('art:pickFile', async () => {
      const r = await dialog.showOpenDialog(win, { title: 'Escolher imagem', properties: ['openFile'], filters: [{ name: 'Imagens', extensions: [...IMAGE_EXT, 'avif'] }] });
      if (r.canceled || !r.filePaths[0]) return null;
      const src = r.filePaths[0];
      if (fs.statSync(src).size > 25 * 1024 * 1024) throw new Error('A imagem passa de 25 MB. Escolha uma menor.');
      return artwork.toDataUrl(fs.readFileSync(src));
    });
    /** A arte atual (personalizada) como data URL, para editar de novo. */
    ipcMain.handle('art:current', (_e, id, kind) => {
      const a = (store.data.customArt[id] || {})[artKind(kind)];
      if (!a || !ownedArt(a.file) || !fs.existsSync(a.file)) return null;
      return artwork.toDataUrl(fs.readFileSync(a.file));
    });
    ipcMain.handle('art:save', (_e, id, kind, dataUrl) => {
      const g = findGame(id);
      artKind(kind);
      const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
      if (!m) throw new Error('Imagem inválida.');
      const buf = Buffer.from(m[2], 'base64');
      if (!artwork.sniffMime(buf) || buf.length > 25 * 1024 * 1024) throw new Error('Imagem inválida.');
      fs.mkdirSync(artDir(), { recursive: true });
      const safe = g.id.replace(/[^a-z0-9_-]+/gi, '_').slice(0, 60);
      const file = path.join(artDir(), `${safe}-${kind}-${Date.now()}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`);
      fs.writeFileSync(file, buf);
      const old = store.setCustomArt(id, kind, file);
      if (ownedArt(old) && old !== file) fs.rmSync(old, { force: true });
      broadcastLibrary();
      return file;
    });
    ipcMain.handle('art:reset', (_e, id, kind) => {
      const old = store.removeCustomArt(id, artKind(kind));
      if (ownedArt(old)) fs.rmSync(old, { force: true });
      broadcastLibrary();
      return true;
    });
    /**
     * Google Imagens numa janela da Lua: clique com o botão direito numa imagem
     * e escolha "Usar esta imagem na Lua". A imagem volta para o editor.
     */
    ipcMain.handle('art:google', (_e, id, kind) => {
      const g = findGame(id);
      artKind(kind);
      const label = { poster: 'pôster', banner: 'banner', background: 'fundo' }[kind];
      if (imagesWin && !imagesWin.isDestroyed()) imagesWin.close();
      imagesWin = new BrowserWindow({
        parent: win, width: 1100, height: 780, minWidth: 640, minHeight: 480, autoHideMenuBar: true, backgroundColor: '#101114',
        title: `Google Imagens: clique com o botão direito numa imagem e escolha "Usar como ${label}"`,
        webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, partition: 'persist:lua-imagens', spellcheck: false },
      });
      const w = imagesWin;
      w.on('page-title-updated', (e) => e.preventDefault());
      w.webContents.setWindowOpenHandler(({ url }) => {
        if (/^https:\/\/(www\.)?google\.[a-z.]+\//i.test(url)) w.loadURL(url);
        return { action: 'deny' };
      });
      w.webContents.on('will-navigate', (e, url) => { if (!/^https:\/\//i.test(url)) e.preventDefault(); });
      w.webContents.on('context-menu', (_ev, params) => {
        const src = params.mediaType === 'image' ? params.srcURL : '';
        const items = [];
        if (src && (/^https:\/\//i.test(src) || /^data:image\//i.test(src))) {
          items.push({ label: `Usar como ${label} na Lua`, click: () => { send('art:picked', { id, kind, url: src }); if (!w.isDestroyed()) w.close(); if (win) win.focus(); } });
          items.push({ type: 'separator' });
        }
        items.push({ label: 'Voltar', enabled: w.webContents.navigationHistory ? w.webContents.navigationHistory.canGoBack() : true, click: () => { try { w.webContents.navigationHistory.goBack(); } catch { /* sem histórico */ } } });
        items.push({ label: 'Fechar', click: () => w.close() });
        Menu.buildFromTemplate(items).popup({ window: w });
      });
      w.loadURL(artwork.googleImagesUrl(g.title, kind));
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
    ipcMain.handle('game:video', (_e, id) => gameVideo(id));
    ipcMain.handle('game:running', () => gaming);
    ipcMain.handle('drive:open', async (_e, driveId) => {
      const d = (store.data.drives || []).find((x) => x.id === driveId);
      if (!d) throw new Error('Unidade não encontrada.');
      const err = await shell.openPath(d.root);
      if (err) throw new Error(err);
      return true;
    });

    ipcMain.handle('settings:get', () => settings());
    function writeSettings(patch) {
      const before = { ...settings() };
      const s = store.setSettings(patch || {});
      if (s.startWithWindows !== before.startWithWindows || s.closeToTray !== before.closeToTray) syncLoginItem();
      if (s.closeToTray !== before.closeToTray) syncTray();
      if (s.windowMode !== before.windowMode || s.display !== before.display) applyWindowMode(s.windowMode);
      return s;
    }
    ipcMain.handle('settings:set', (_e, patch) => writeSettings(patch));
    ipcMain.handle('window:setChrome', (_e, c) => {
      if (!c || !HEX.test(c.bg || '') || !HEX.test(c.symbol || '')) return false;
      store.data.chrome = { bg: c.bg, symbol: c.symbol, light: Boolean(c.light) };
      store.save();
      nativeTheme.themeSource = c.light ? 'light' : 'dark';
      if (win && !win.isDestroyed()) {
        win.setBackgroundColor(c.bg);
        if (isWin && win.setTitleBarOverlay) { try { win.setTitleBarOverlay({ color: c.bg, symbolColor: c.symbol, height: 44 }); } catch { /* sem overlay */ } }
      }
      return true;
    });
    ipcMain.handle('window:minimize', () => { if (win) win.minimize(); return true; });
    ipcMain.handle('window:close', () => { if (win) win.close(); return true; });
    ipcMain.handle('display:list', () => displayList(screen, win));
    ipcMain.handle('display:identify', () => identifyDisplays());

    ipcMain.handle('system:hardware', async (_e, force) => {
      const cached = store.data.hardware;
      if (!force && cached && Date.now() - (cached.at || 0) < 24 * 3600 * 1000) return cached;
      const hw = await readHardware().catch(() => cached || null);
      if (hw) { store.data.hardware = hw; store.save(); }
      return hw;
    });

    /* ---------- contas e perfil ---------- */
    const profileDir = () => path.join(app.getPath('userData'), 'perfil');
    const ownedFile = (f) => typeof f === 'string' && f.startsWith(profileDir() + path.sep);
    const profilePayload = () => ({
      profile: store.profile(),
      stats: store.profileStats(),
      badges: store.badges(),
      frames: store.frames(),
      rarities: RARITIES,
      ...store.accountState(),
    });
    const selene = createSelene({
      store, discover, version: app.getVersion(), measure: measureUsage,
      running: () => gaming, update: () => updater.getState(), onGame: broadcastLibrary,
      writeSettings: (patch) => send('settings:changed', writeSettings(patch)),
    });
    const changedAccount = () => { selene.clear(); send('account:changed', store.accountState()); broadcastLibrary(); };

    ipcMain.handle('account:state', () => store.accountState());
    ipcMain.handle('account:create', (_e, input) => {
      const acc = store.createAccount(input || {});
      changedAccount();
      return accountsPublic(acc);
    });
    ipcMain.handle('account:login', (_e, { id, password, remember } = {}) => {
      if (Date.now() < loginFails.until) throw new Error(`Muitas tentativas. Espere ${Math.ceil((loginFails.until - Date.now()) / 1000)} segundos.`);
      const ok = store.login(id, String(password || ''), Boolean(remember));
      if (!ok) {
        loginFails.count++;
        if (loginFails.count >= 5) { loginFails.until = Date.now() + 30000; loginFails.count = 0; }
        const acc = store.data.accounts.find((a) => a.id === id);
        return { ok: false, hint: acc && acc.hint ? acc.hint : '' };
      }
      loginFails.count = 0;
      changedAccount();
      return { ok: true };
    });
    ipcMain.handle('account:logout', () => { store.logout(); changedAccount(); return true; });
    ipcMain.handle('account:keepSignedIn', (_e, on) => store.setKeepSignedIn(Boolean(on)));
    ipcMain.handle('account:username', (_e, u) => { store.changeUsername(u); changedAccount(); return store.accountState(); });
    ipcMain.handle('account:password', (_e, { current, next, hint, remove } = {}) => {
      if (remove) store.removePassword(String(current || ''));
      else store.setPassword(String(current || ''), String(next || ''), hint);
      changedAccount();
      return store.accountState();
    });
    ipcMain.handle('account:delete', (_e, password) => {
      const acc = store.deleteAccount(String(password || ''));
      for (const f of [acc.profile && acc.profile.avatar, acc.profile && acc.profile.banner]) if (ownedFile(f)) fs.rmSync(f, { force: true });
      changedAccount();
      return store.accountState();
    });

    ipcMain.handle('profile:get', () => profilePayload());
    ipcMain.handle('profile:set', (_e, patch) => store.setProfile(patch || {}));
    ipcMain.handle('profile:pickImage', async (_e, kind) => {
      const field = kind === 'banner' ? 'banner' : 'avatar';
      const max = field === 'banner' ? 25 : 15;
      const r = await dialog.showOpenDialog(win, { title: field === 'banner' ? 'Escolher banner (imagem ou GIF)' : 'Escolher foto de perfil (imagem ou GIF)', properties: ['openFile'], filters: [{ name: 'Imagens e GIFs', extensions: IMAGE_EXT }] });
      if (r.canceled || !r.filePaths[0]) return null;
      const src = r.filePaths[0];
      const ext = path.extname(src).slice(1).toLowerCase();
      if (!IMAGE_EXT.includes(ext)) throw new Error('Escolha uma imagem (PNG, JPG, WEBP, GIF ou BMP).');
      if (fs.statSync(src).size > max * 1024 * 1024) throw new Error(`O arquivo passa de ${max} MB. Escolha um menor.`);
      const acc = store.account();
      const old = store.profile()[field];
      const dest = copyInto(profileDir(), src, `${acc ? acc.id + '-' : ''}${field === 'banner' ? 'banner' : 'foto'}-${Date.now()}.${ext}`);
      if (ownedFile(old) && old !== dest) fs.rmSync(old, { force: true });
      const p = store.setProfile({ [field]: dest });
      if (acc) changedAccount();
      return p;
    });
    ipcMain.handle('profile:removeImage', (_e, kind) => {
      const field = kind === 'banner' ? 'banner' : 'avatar';
      const old = store.profile()[field];
      if (ownedFile(old)) fs.rmSync(old, { force: true });
      const p = store.setProfile({ [field]: '' });
      if (store.account()) changedAccount();
      return p;
    });

    /* ---------- descobrir ---------- */
    ipcMain.handle('selene:chat', (_e, text, mode, context) => selene.chat(text, mode, context));
    ipcMain.handle('selene:decide', (_e, token, apply) => selene.decide(token, apply));
    ipcMain.handle('selene:models', () => selene.models());
    ipcMain.handle('selene:clear', () => selene.clear());
    ipcMain.on('selene:event', (_e, code) => selene.record(code));
    ipcMain.handle('selene:copy', (_e, report) => {
      if (store.needsLogin() || typeof report !== 'string' || report.length > 6000) return false;
      clipboard.writeText(report);
      return true;
    });
    ipcMain.handle('discover:get', (_e, opts) => discover.get(opts || {}));
    ipcMain.handle('discover:genres', (_e, list) => discover.setGenres(list));
    ipcMain.handle('discover:feedback', (_e, key, v) => discover.setFeedback(key, v));
    ipcMain.handle('discover:open', async (_e, key) => {
      const url = discover.urlFor(key);
      if (!url) throw new Error('Não encontrei a página desse jogo.');
      await shell.openExternal(url);
      return true;
    });

    /* ---------- ícone da Lua no tema ---------- */
    ipcMain.handle('window:setIcon', (_e, dataUrl) => {
      if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/png;base64,') || dataUrl.length > 2_000_000) return false;
      const img = nativeImage.createFromDataURL(dataUrl);
      if (img.isEmpty()) return false;
      try { fs.writeFileSync(path.join(app.getPath('userData'), 'icone-tema.png'), img.toPNG()); } catch { /* sem permissão */ }
      if (win && !win.isDestroyed()) win.setIcon(img);
      if (tray) tray.setImage(img.resize({ width: 16, height: 16 }));
      return true;
    });

    ipcMain.handle('sound:pick', async () => {
      const r = await dialog.showOpenDialog(win, { title: 'Escolher um som', properties: ['openFile'], filters: [{ name: 'Áudio', extensions: AUDIO_EXT }] });
      if (r.canceled || !r.filePaths[0]) return null;
      const src = r.filePaths[0];
      const ext = path.extname(src).slice(1).toLowerCase();
      if (!AUDIO_EXT.includes(ext)) throw new Error('Formato de áudio não suportado.');
      if (fs.statSync(src).size > 5 * 1024 * 1024) throw new Error('O som passa de 5 MB. Use um arquivo curto.');
      const base = path.basename(src, path.extname(src)).replace(/[^\w-]+/g, '_').slice(0, 60) || 'som';
      const name = `${base}-${Date.now().toString(36)}.${ext}`;
      copyInto(path.join(app.getPath('userData'), 'sons'), src, name);
      return name;
    });
    ipcMain.handle('sound:read', (_e, name) => {
      if (typeof name !== 'string' || !/^[\w.-]{1,80}$/.test(name)) return null;
      try { return fs.readFileSync(path.join(app.getPath('userData'), 'sons', name)); } catch { return null; }
    });

    ipcMain.handle('update:check', () => updater.check({ manual: true }));
    ipcMain.handle('update:state', () => updater.getState());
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

  app.on('second-instance', showWindow);

  app.whenReady().then(() => {
    store = new LibraryStore(app.getPath('userData'));
    updater = createUpdater({ send, getSettings: () => store.data.settings });
    discover = createDiscover({ fetchFn: (u, o) => net.fetch(u, o), store });
    registerIpc();
    const startHidden = process.argv.includes('--hidden') && settings().closeToTray;
    createWindow({ hidden: startHidden });
    syncTray();
    win.webContents.once('did-finish-load', () => {
      if (settings().scanOnStartup || !store.data.scannedAt) runScan().catch(() => {});
      else computeMissingSizes().catch(() => {});
      setTimeout(() => updater.check(), 5000);
      setInterval(() => updater.check(), 6 * 60 * 60 * 1000);
    });
    watchDrives();

    const notifyDisplays = () => send('displays:changed', displayList(screen, win));
    screen.on('display-added', notifyDisplays);
    screen.on('display-removed', () => {
      notifyDisplays();
      // O monitor escolhido saiu: a janela volta para um monitor que existe
      if (win && !win.isDestroyed()) applyWindowMode(settings().windowMode);
    });
    screen.on('display-metrics-changed', notifyDisplays);

    tracker = createPlayTracker({
      getGames: () => Object.values(store.data.games),
      onTick: ({ running, credit }) => {
        const now = Date.now();
        for (const [id, secs] of credit) store.addPlaytime(id, secs, now);
        // sessões: começo quando o jogo aparece, fim quando some
        for (const id of running) if (!gamingSince[id]) gamingSince[id] = now - 30000;
        for (const id of Object.keys(gamingSince)) {
          if (!running.includes(id)) { store.recordSession(id, gamingSince[id], now); delete gamingSince[id]; }
        }
        const changed = running.join() !== gaming.join();
        gaming = running;
        if (changed) { send('game:since', gamingSince); send('game:running', running); }
        if (credit.length || changed) broadcastLibrary();
      },
    });
    tracker.start();
  });

  app.on('before-quit', () => {
    quitting = true;
    if (store) {
      for (const [id, since] of Object.entries(gamingSince)) store.recordSession(id, since, Date.now());
      store.flush();
    }
  });
  app.on('window-all-closed', () => app.quit());
}
