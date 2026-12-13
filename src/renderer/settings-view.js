'use strict';
/*
 * Configurações da Lua: cada categoria em uma tela.
 * Computador, Perfil, Personalização, Desempenho, Sons, Geral e Sobre.
 * Usa as funções e o estado de app.js (state, api, esc, call, toast...).
 */

const CI = {
  pc: '<svg viewBox="0 0 24 24"><path d="M3 4h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-7v2h3v2H7v-2h3v-2H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm1 2v9h16V6H4Z"/></svg>',
  user: '<svg viewBox="0 0 24 24"><path d="M12 12a5 5 0 1 1 0-10 5 5 0 0 1 0 10Zm0-2a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-8 11a8 8 0 0 1 16 0h-2a6 6 0 0 0-12 0H4Z"/></svg>',
  palette: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20c1.7 0 2.5-1 2.5-2.2 0-.6-.2-1-.5-1.4-.3-.4-.5-.8-.5-1.4 0-1.1.9-2 2-2h2.2A4.3 4.3 0 0 0 22 10.7C22 5.8 17.5 2 12 2Zm-5.5 11a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z"/></svg>',
  gauge: '<svg viewBox="0 0 24 24"><path d="M12 4a10 10 0 0 1 8.7 15H3.3A10 10 0 0 1 12 4Zm0 2a8 8 0 0 0-7.4 11h14.8A8 8 0 0 0 12 6Zm4.2 2.4 1.4 1.4-4.2 4.3a2 2 0 1 1-1.4-1.4l4.2-4.3Z"/></svg>',
  volume: '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3V9Zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4ZM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6Z"/></svg>',
  sliders: '<svg viewBox="0 0 24 24"><path d="M3 6h10v2H3V6Zm14 0h4v2h-4v2h-2V4h2v2ZM3 16h4v-2h2v6H7v-2H3v-2Zm8 0h10v2H11v-2Zm-8-5h4v2H3v-2Zm6-1h2v1h10v2H11v1H9v-4Z"/></svg>',
  info: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm-1 9v6h2v-6h-2Zm0-4v2h2V7h-2Z"/></svg>',
  cpu: '<svg viewBox="0 0 24 24"><path d="M9 2h2v2h2V2h2v2h2a2 2 0 0 1 2 2v2h2v2h-2v2h2v2h-2v2a2 2 0 0 1-2 2h-2v2h-2v-2h-2v2H9v-2H7a2 2 0 0 1-2-2v-2H3v-2h2v-2H3V8h2V6a2 2 0 0 1 2-2h2V2ZM7 6v12h10V6H7Zm2 2h6v8H9V8Z"/></svg>',
  board: '<svg viewBox="0 0 24 24"><path d="M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm1 2v14h14V5H5Zm2 2h4v4H7V7Zm6 0h4v2h-4V7Zm0 4h4v2h-4v-2Zm-6 6h10v-2H7v2Z"/></svg>',
  gpu: '<svg viewBox="0 0 24 24"><path d="M2 6h18a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-1v2h-2v-2H7v2H5v-2H4v2H2V6Zm2 2v8h16V8H4Zm11 1.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM6 10h5v1.5H6V10Zm0 2.5h5V14H6v-1.5Z"/></svg>',
  ram: '<svg viewBox="0 0 24 24"><path d="M2 7h20v9h-2v2h-2v-2h-2v2h-2v-2h-2v2H8v-2H6v2H4v-2H2V7Zm2 2v5h16V9H4Zm2 1h2v3H6v-3Zm4 0h2v3h-2v-3Zm4 0h2v3h-2v-3Z"/></svg>',
  disk: '<svg viewBox="0 0 24 24"><path d="M5 4h14l2 9v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5l2-9Zm1.6 2-1.5 7h13.8l-1.5-7H6.6ZM5 15v3h14v-3H5Zm11 .8a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z"/></svg>',
  windows: '<svg viewBox="0 0 24 24"><path d="M3 5.5 10.5 4.4v7H3V5.5Zm0 13 7.5 1.1v-7H3v5.9Zm8.5 1.3L21 21V12.6h-9.5v7.2Zm0-15.6v7.2H21V3l-9.5 1.2Z"/></svg>',
  tag: '<svg viewBox="0 0 24 24"><path d="M3 3h8l10 10-8 8L3 11V3Zm2 2v5.2l8 8 5.2-5.2-8-8H5Zm2.5 1a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z"/></svg>',
  camera: '<svg viewBox="0 0 24 24"><path d="M9 3h6l1.5 2H20a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h3.5L9 3Zm3 5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Zm0 2a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z"/></svg>',
  gamepad: '<svg viewBox="0 0 24 24"><path d="M7 6h10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.3 2.1L14.5 15h-5l-1.2 1.6A3.5 3.5 0 0 1 2 14.5V11a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v3.5a1.5 1.5 0 0 0 2.7.9L8.5 13h7l1.8 2.4a1.5 1.5 0 0 0 2.7-.9V11a3 3 0 0 0-3-3H7Zm1 1.5h1.5V11H11v1.5H9.5V14H8v-1.5H6.5V11H8V9.5Zm8.5.5a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm-2 2a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z"/></svg>',
  trophy: '<svg viewBox="0 0 24 24"><path d="M7 2h10v2h4v3a5 5 0 0 1-4.6 5 5 5 0 0 1-3.4 2.8V17h3v2H8v-2h3v-2.2A5 5 0 0 1 7.6 12 5 5 0 0 1 3 7V4h4V2Zm0 4H5v1a3 3 0 0 0 2 2.8V6Zm10 0v3.8A3 3 0 0 0 19 7V6h-2ZM9 4v5a3 3 0 0 0 6 0V4H9ZM6 20h12v2H6v-2Z"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm1 3v5.4l3.6 2.1-1 1.7L11 13.5V7h2Z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M9.5 16.2 4.8 11.5l-1.4 1.4 6.1 6.1L21 7.5l-1.4-1.4z"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5Z"/></svg>',
  music: '<svg viewBox="0 0 24 24"><path d="M9 3h12v13.5a3.5 3.5 0 1 1-2-3.2V8h-8v10.5A3.5 3.5 0 1 1 9 15.3V3Zm2 2v1h8V5h-8Z"/></svg>',
  winNormal: '<svg viewBox="0 0 24 24"><path d="M3 4h18a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm1 5v9h16V9H4Zm1-3v1.5h2V6H5Zm3 0v1.5h2V6H8Z"/></svg>',
  winBorderless: '<svg viewBox="0 0 24 24"><path d="M2 3h20v18H2V3Zm2 2v14h16V5H4Z"/></svg>',
  winFull: '<svg viewBox="0 0 24 24"><path d="M3 3h6v2H5v4H3V3Zm12 0h6v6h-2V5h-4V3ZM3 15h2v4h4v2H3v-6Zm16 0h2v6h-6v-2h4v-4Z"/></svg>',
  refresh: '<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 0 1 7.75 6h-2.1A6 6 0 1 0 18 14h2.03A8 8 0 1 1 12 4Zm5-1 4 4-4 4V3Z"/></svg>',
  heart: '<svg class="heart" viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.3C1 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1C21 4.5 23 8.4 21.6 11.7 19.5 16.4 12 21 12 21Z"/></svg>',
  file: '<svg viewBox="0 0 24 24"><path d="M6 2h8l6 6v14H6V2Zm2 2v16h10V9h-5V4H8Zm7 .8V7h2.2L15 4.8Z"/></svg>',
  feather: '<svg viewBox="0 0 24 24"><path d="M20 3c-6 0-11 3-13 9l-3 9h2l1.6-4.8C14 16 20 11 20 3Zm-3 2.3c-.6 4.4-3.8 7.5-8.3 8.6l.4-1.2C10.5 9 13.4 6.3 17 5.3Z"/></svg>',
  balance: '<svg viewBox="0 0 24 24"><path d="M11 3h2v2.1l5 1.4V5h2v3.3l2 5.2a4 4 0 0 1-8 0l2-5.2V8.6L13 7.2V19h4v2H7v-2h4V7.2L8 8.6v.3l2 5.1a4 4 0 0 1-8 0l2-5.2V5h2v1.5l5-1.4V3ZM6 10.6 4.4 14h3.2L6 10.6Zm12 0L16.4 14h3.2L18 10.6Z"/></svg>',
  film: '<svg viewBox="0 0 24 24"><path d="M3 4h18v16H3V4Zm2 2v2h2V6H5Zm4 0v12h6V6H9Zm8 0v2h2V6h-2ZM5 10v2h2v-2H5Zm12 0v2h2v-2h-2ZM5 14v2h2v-2H5Zm12 0v2h2v-2h-2Z"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24"><path d="M12 2c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Zm6 11c.3 2.5 1.3 3.5 3.8 3.8-2.5.3-3.5 1.3-3.8 3.8-.3-2.5-1.3-3.5-3.8-3.8 2.5-.3 3.5-1.3 3.8-3.8Z"/></svg>',
  external: '<svg viewBox="0 0 24 24"><path d="M14 3h7v7h-2V6.4l-9.3 9.3-1.4-1.4L17.6 5H14V3ZM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/></svg>',
  download: '<svg viewBox="0 0 24 24"><path d="M11 3h2v9.2l3.3-3.3 1.4 1.4L12 16l-5.7-5.7 1.4-1.4 3.3 3.3V3ZM4 18h16v2H4v-2Z"/></svg>',
};

const CFG_TABS = [
  ['computador', 'Computador', CI.pc],
  ['perfil', 'Perfil', CI.user],
  ['personalizacao', 'Personalização', CI.palette],
  ['desempenho', 'Desempenho', CI.gauge],
  ['sons', 'Sons', CI.volume],
  ['geral', 'Geral', CI.sliders],
  ['sobre', 'Sobre', CI.info],
];

const cfg = {
  tab: localStorage.getItem('lua.cfgTab') || 'computador',
  hardware: null,
  hwLoading: false,
  profile: null,
  stats: null,
  displays: [],
};

/* ---------- pedaços reutilizáveis ---------- */
const sw = (key, title, desc, extra = '') => `<label class="setting"><div class="txt"><div class="t">${title}${extra}</div><div class="d">${desc}</div></div><span class="switch"><input type="checkbox" data-setting="${key}" ${state.settings[key] ? 'checked' : ''}/><span></span></span></label>`;

function slider(key, title, desc, { min = 0, max = 100, unit = '%', step = 1 } = {}) {
  const v = state.settings[key];
  const p = ((v - min) / (max - min)) * 100;
  return `<div class="setting"><div class="txt"><div class="t">${title}</div><div class="d">${desc}</div></div>
    <div class="slider"><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-range="${key}" data-unit="${unit}" style="--p:${p}%" aria-label="${esc(title)}"/><output>${v}${unit === '%' ? '%' : ' ' + unit}</output></div></div>`;
}

const pageTitle = (title, desc, right = '') => `<div class="page-title"><div class="grow"><h2>${title}</h2><p>${desc}</p></div>${right}</div>`;
const check = `<span class="check">${CI.check}</span>`;

function hoursText(minutes) {
  if (!minutes) return '0 h';
  if (minutes < 60) return `${minutes} min`;
  const h = minutes / 60;
  return `${h.toLocaleString('pt-BR', { maximumFractionDigits: h < 10 ? 1 : 0 })} h`;
}

/* ---------- tela ---------- */
const cfgPages = () => ({ computador: pageComputer, perfil: pageProfile, personalizacao: pageLook, desempenho: pagePerf, sons: pageSounds, geral: pageGeneral, sobre: pageAbout });

function renderSettings(view) {
  if (!CFG_TABS.some(([id]) => id === cfg.tab)) cfg.tab = 'computador';
  const nav = CFG_TABS.map(([id, label, icon]) => `<button class="${cfg.tab === id ? 'active' : ''}" data-cfgtab="${id}"><span class="ic">${icon}</span><span>${label}</span></button>`).join('');
  const pages = cfgPages();
  view.innerHTML = `<div class="view-head"><h1>Configurações</h1></div>
    <div class="cfg"><nav class="cfg-nav">${nav}</nav><div class="cfg-page" id="cfgPage">${pages[cfg.tab]()}</div></div>`;
  loadTabData();
}

function rerenderPage() {
  if (state.section !== 'settings') return;
  const el = document.getElementById('cfgPage');
  if (!el) return;
  const scroll = $('#view').scrollTop;
  const pages = cfgPages();
  el.innerHTML = pages[cfg.tab]();
  el.style.animation = 'none';
  $('#view').scrollTop = scroll;
}

async function loadTabData() {
  if (cfg.tab === 'computador' && !cfg.hardware && !cfg.hwLoading) loadHardware(false);
  if (cfg.tab === 'perfil') { await loadProfile(); rerenderPage(); }
  if (cfg.tab === 'geral') { cfg.displays = await call(() => api.getDisplays()) || []; rerenderPage(); }
  if (cfg.tab === 'sobre' && !state.update) { state.update = await call(() => api.getUpdateState()); rerenderPage(); }
}

async function loadHardware(force) {
  cfg.hwLoading = true;
  rerenderPage();
  cfg.hardware = await call(() => api.getHardware(force));
  cfg.hwLoading = false;
  rerenderPage();
}

function goToSettings(tab) {
  cfg.tab = tab;
  localStorage.setItem('lua.cfgTab', tab);
  state.section = 'settings'; state.store = null; state.drive = null;
  render();
  $('#view').scrollTop = 0;
}

/* ---------- Computador ---------- */
function spec(icon, label, value, detail) {
  return `<div class="spec"><div class="sic">${icon}</div><div class="body"><div class="sk">${label}</div><div class="sv">${value ? esc(value) : '<span style="color:var(--faint)">Não identificado</span>'}</div>${detail ? `<div class="sd">${esc(detail)}</div>` : ''}</div></div>`;
}

function pageComputer() {
  const hw = cfg.hardware;
  const refresh = `<button class="btn small" data-action="hw-refresh" ${cfg.hwLoading ? 'disabled' : ''}>${CI.refresh} ${cfg.hwLoading ? 'Lendo…' : 'Atualizar'}</button>`;
  const head = pageTitle('Computador', 'As peças e o sistema da sua máquina, lidos direto do Windows.', refresh);
  if (!hw) {
    const sk = (icon, label) => `<div class="spec"><div class="sic">${icon}</div><div class="body"><div class="sk">${label}</div><div class="shimmer-line"></div></div></div>`;
    return head + `<div class="spec-grid">${sk(CI.windows, 'Sistema operacional')}${sk(CI.tag, 'Versão do sistema')}${sk(CI.board, 'Placa-mãe')}${sk(CI.cpu, 'Processador')}${sk(CI.gpu, 'Placa de vídeo')}${sk(CI.ram, 'Memória RAM')}</div>` + storageHtml();
  }
  const os = hw.os || {};
  const cpu = hw.cpu || {};
  const ram = hw.ram || {};
  const board = hw.board || {};
  const gpus = hw.gpus || [];
  const ghz = cpu.mhz ? `${(cpu.mhz / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} GHz` : '';
  const cpuDetail = [cpu.cores ? `${cpu.cores} núcleos` : '', cpu.threads ? `${cpu.threads} threads` : '', ghz].filter(Boolean).join(' · ');
  const ramDetail = [ram.type, ram.speed ? `${ram.speed} MHz` : '', ram.sticks ? `${ram.sticks} ${ram.sticks === 1 ? 'pente' : 'pentes'}` : '', ram.maker].filter(Boolean).join(' · ');
  const gpuValue = gpus.map((g) => g.name).join(' + ');
  const gpuDetail = gpus.map((g) => [g.vram ? `${formatBytes(g.vram)} de memória` : '', g.driver ? `driver ${g.driver}` : ''].filter(Boolean).join(', ')).filter(Boolean).join(' | ');
  const version = [os.version, os.build ? `compilação ${os.build}` : ''].filter(Boolean).join(' · ');

  return head + `
    <div class="pc-hero"><div class="pc-ic">${CI.pc}</div><div class="grow"><h3>${esc(os.name || 'Computador')}</h3><p>${esc([cpu.name, ram.total ? `${formatBytes(ram.total)} de RAM` : '', gpus[0] && gpus[0].name].filter(Boolean).join(' · '))}</p></div>
      <span class="pill">Lido ${esc(timeAgo(hw.at))}</span></div>
    <div class="spec-grid">
      ${spec(CI.windows, 'Sistema operacional', os.name, os.arch)}
      ${spec(CI.tag, 'Versão do sistema operacional', version || os.kernel, os.kernel ? `Núcleo ${os.kernel}` : '')}
      ${spec(CI.board, 'Placa-mãe', [board.maker, board.model].filter(Boolean).join(' '), board.bios ? `BIOS ${board.bios}` : '')}
      ${spec(CI.cpu, 'Processador', cpu.name, cpuDetail)}
      ${spec(CI.gpu, 'Placa de vídeo', gpuValue, gpuDetail)}
      ${spec(CI.ram, 'Memória RAM', ram.total ? formatBytes(ram.total) : '', ramDetail)}
    </div>` + storageHtml(hw.disks);
}

function storageHtml(disks = []) {
  const details = disks.map((d) => {
    const kind = d.bus === 'NVMe' ? 'SSD NVMe' : d.media === 'HDD' ? 'HD' : d.media;
    const info = [kind, d.bus !== 'NVMe' && d.bus, d.letters.length ? d.letters.map((l) => l + ':').join(', ') : 'sem letra',
      d.health && d.health !== 'Healthy' && `Saúde ${d.health}`];
    return `<div class="disk"><div><div class="dn">${esc(d.name)}</div><div class="dm">${esc(info.filter(Boolean).join(' · '))}</div></div><div class="dz">${formatBytes(d.size)}</div></div>`;
  }).join('');
  return `<section class="storage"><h3>${CI.disk} Dispositivos de armazenamento</h3>
    ${devicesHtml()}
    ${details ? `<details><summary>Detalhes dos discos físicos (${disks.length})</summary><div class="disk-list">${details}</div></details>` : ''}
  </section>`;
}

/* ---------- Personalização ---------- */
function pageLook() {
  const s = state.settings;
  const T = window.LuaTheme;
  const look = T.computeLook(s);
  const themeCard = (t) => `<button class="choice theme-card ${s.theme === t.id ? 'active' : ''}" data-theme="${t.id}" style="--tb:${t.bg};--tt:${t.text};--ta:${t.accent};--ta2:${t.accent2}">${check}
      <div class="tc-top">${T.moonIcon(t, 46)}<div class="ct"><b>${esc(t.name)}</b><small>${esc(t.desc)}</small></div></div>
      <div class="tc-prev"><i style="width:34%;background:${t.accent}"></i><i style="width:20%;background:${t.accent2}"></i><i style="width:14%;background:${t.text};opacity:.3"></i></div></button>`;
  const dark = T.THEMES.filter((t) => t.kind === 'dark').map(themeCard).join('');
  const light = T.THEMES.filter((t) => t.kind === 'light').map(themeCard).join('');
  const moon = T.resolveMoon(look.theme, s);
  const colorPick = (key, label, value) => `<div class="color-pick"><input type="color" data-color="${key}" value="${esc(value)}" aria-label="${label}"/><div class="ct"><b>${label}</b><small>${s[key] ? esc(value) : 'do tema'}</small></div>${s[key] ? `<button class="link-btn" data-reset-color="${key}">Usar do tema</button>` : ''}</div>`;
  const fonts = T.FONTS.map((f) => `<button class="choice font-card ${s.font === f.id ? 'active' : ''}" data-font="${f.id}">${check}<span class="sample" style="font-family:${esc(f.family)}">Aa</span><div class="ct"><b style="font-family:${esc(f.family)}">${esc(f.name)}</b><small>${esc(f.desc)}</small></div></button>`).join('');
  const phases = T.PHASE_NAMES.map(([id, name]) => `<button class="phase ${(s.moonPhase || 'tema') === id ? 'active' : ''}" data-phase="${id}" title="${esc(name)}">${id === 'tema' ? T.moonIcon(look.theme, 30) : T.moonIcon(look.theme, 30, { ...s, moonPhase: id })}<span>${esc(name)}</span></button>`).join('');
  return pageTitle('Personalização', 'Temas inspirados na lua e cada detalhe do visual.', `<button class="btn small" data-action="reset-look">${CI.refresh} Restaurar padrão</button>`) + `
    <div class="panel"><h3>Temas</h3>
      <div class="group-label">Escuros</div><div class="choices wide">${dark}</div>
      <div class="group-label">Claros</div><div class="choices wide">${light}</div>
    </div>
    <div class="panel"><h3>Cores</h3><div class="colors four">
      ${colorPick('accentColor', 'Cor de destaque', look.accent)}
      ${colorPick('bgColor', 'Cor de fundo', look.bg)}
      ${colorPick('textColor', 'Cor do texto', look.text)}
      ${colorPick('moonColor', 'Cor da Lua', moon.ring || moon.b)}
    </div>
      <div class="moon-row"><div class="moon-prev" id="moonPrev">${T.appIcon(s, 64)}</div>
        <div class="txt"><div class="t">Ícone da Lua</div><div class="d">Muda com o tema e com a cor da Lua: no topo da barra lateral e na barra de tarefas do Windows.</div>
          <div class="phases">${phases}</div></div></div>
    </div>
    ${libraryLookHtml()}
    ${backdropLookHtml()}
    <div class="panel"><h3>Efeitos</h3>
      ${slider('transparency', 'Transparência', 'Deixa os painéis translúcidos, mostrando o fundo atrás deles.')}
      ${slider('blur', 'Desfoque', 'Quanto o fundo fica embaçado atrás dos painéis e das capas.')}
      ${slider('shadows', 'Sombras', 'Intensidade das sombras e do brilho dos botões.')}
    </div>
    <div class="panel"><h3>Fontes</h3><div class="choices">${fonts}</div></div>
    <div class="panel"><h3>Formas</h3>
      ${slider('radius', 'Bordas', 'Do quadrado (0%) ao bem arredondado (100%).')}
      ${slider('spacing', 'Espaçamento', 'Do compacto (0%) ao bem espaçado (100%).')}
    </div>`;
}

/** Personalização da biblioteca: modo de exibição, capas e prateleiras. */
function libraryLookHtml() {
  const s = state.settings;
  const cur = s.libView || 'posters';
  const modes = VIEWS.map(([id, name, desc, icon]) => `<button class="choice col view-card ${cur === id ? 'active' : ''}" data-libview="${id}">${check}<span class="vic">${icon}</span><div class="ct"><b>${name}</b><small>${desc}</small></div></button>`).join('');
  const cols = [[0, 'Automático'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6'], [7, '7'], [8, '8'], [9, '9'], [10, '10']];
  const on = (s.libShelves || []).filter((x) => x.on).map((x) => SHELF_NAMES[x.id]);
  return `<div class="panel"><h3>Biblioteca</h3>
      <div class="choices views">${modes}</div>
      <div class="setting"><div class="txt"><div class="t">Prateleiras</div><div class="d">${on.length ? esc(on.join(', ')) : 'Nenhuma prateleira ligada'}. Ordem e quais aparecem.</div></div><button class="btn small" data-action="organize-shelves">${CI.sliders} Organizar</button></div>
      <div class="setting"><div class="txt"><div class="t">Capas por linha</div><div class="d">No automático, segue o tamanho das capas.</div></div>
        <select data-libcols aria-label="Capas por linha">${cols.map(([v, l]) => `<option value="${v}" ${Number(s.libColumns) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      ${slider('libCoverSize', 'Tamanho das capas', 'Largura das capas nos modos Pôsteres, Banners, Prateleiras e Mosaico.', { min: 120, max: 300, unit: 'px', step: 5 })}
      ${sw('libCaption', 'Nome e horas embaixo da capa', 'Desligado, fica só a capa (o nome aparece ao passar o mouse).')}
      ${sw('libStoreBadge', 'Indicador da loja na capa', 'Uma etiqueta pequena com o ícone e o nome da loja de origem.')}
      ${sw('libHero', 'Destaque "Continue jogando"', 'O último jogo aberto aparece grande no topo da biblioteca.')}
    </div>
    <div class="panel"><h3>Página do jogo</h3>
      <div class="setting"><div class="txt"><div class="t">Fundo</div><div class="d">O que aparece atrás do jogo na página dele. Vídeo só com "Fundos animados em vídeo" ligado em Desempenho (como no perfil Cinemático).</div></div>
        <div class="segmented">${GAME_BG.map(([v, l]) => `<button class="${(s.gameBg || 'auto') === v ? 'active' : ''}" data-gamebg="${v}">${l}</button>`).join('')}</div></div>
      ${s.gameBg === 'video' && !s.fxVideo ? '<div class="note">Os vídeos estão desligados em Desempenho, então a Lua mostra a arte por enquanto.</div>' : ''}
    </div>`;
}

const GAME_BG = [['auto', 'Automático'], ['art', 'Arte'], ['color', 'Cor da arte'], ['video', 'Vídeo']];
const SKY_FX = [
  ['ceu', 'Céu estrelado', 'Estrelas em camadas, nebulosas lentas e estrelas cadentes', '<svg viewBox="0 0 24 24"><path d="M5 5.5a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm13 2a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6ZM9 15a.9.9 0 1 1 0 1.8A.9.9 0 0 1 9 15Zm10.5 4.5a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6ZM21 3 9.5 10.5l.8 1.2L21.7 4.3 21 3Zm-8.5 9.2a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4Z"/></svg>'],
  ['aurora', 'Aurora', 'Faixas de luz ondulando devagar no alto', '<svg viewBox="0 0 24 24"><path d="M2 9c3-3 6-3 9 0s6 3 11-1v3c-5 4-8 4-11 1s-6-3-9 0V9Zm0 6c3-3 6-3 9 0s6 3 11-1v2.5c-5 4-8 4-11 1s-6-3-9 0V15Z"/></svg>'],
  ['constelacoes', 'Constelações', 'Pontos que flutuam e se ligam', '<svg viewBox="0 0 24 24"><path d="M5 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm13 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM10 15a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm9 2a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2ZM6.8 6.4l9.4 2.2-.3 1.2-9.4-2.2.3-1.2Zm-.7 1.4 3.6 7.6-1.1.5-3.6-7.6 1.1-.5Zm11.2 2.8-6.1 5.3-.8-.9 6.1-5.3.8.9Zm-5.4 5.8 5.6 1.3-.3 1.2-5.6-1.3.3-1.2Z"/></svg>'],
  ['calmo', 'Calmo', 'Só estrelas piscando, o mais leve', '<svg viewBox="0 0 24 24"><path d="M14.5 3A8.5 8.5 0 1 0 21 16.4 7 7 0 0 1 14.5 3ZM6 5a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm14-1a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6Z"/></svg>'],
];

/** Fundo do aplicativo: o céu animado e a rolagem. */
function backdropLookHtml() {
  const s = state.settings;
  const cur = s.skyFx || 'ceu';
  const cards = SKY_FX.map(([id, name, desc, icon]) => `<button class="choice sky-card ${cur === id ? 'active' : ''}" data-skyfx="${id}">${check}<span class="big-ic">${icon}</span><div class="ct"><b>${name}</b><small style="white-space:normal">${desc}</small></div></button>`).join('');
  return `<div class="panel"><h3>Fundo do aplicativo</h3>
      <div class="choices sky">${cards}</div>
      ${s.fxAnim === false ? '<div class="note">As animações estão desligadas em Desempenho: o fundo aparece parado.</div>' : ''}
      ${sw('smoothScroll', 'Rolagem suave', 'A roda do mouse desliza com suavidade em vez de pular de uma vez.')}
    </div>`;
}

function shelvesModal() {
  const list = state.settings.libShelves || [];
  const rows = list.map((x, i) => `<div class="shelf-cfg ${x.on ? '' : 'off'}">
      <span class="switch"><input type="checkbox" data-shelf-toggle="${x.id}" ${x.on ? 'checked' : ''}/><span></span></span>
      <span class="grow">${esc(SHELF_NAMES[x.id])}</span>
      <button class="icon-btn" data-shelf-move="${x.id}" data-dir="-1" ${i === 0 ? 'disabled' : ''} title="Subir">${ICONS.chevL}</button>
      <button class="icon-btn" data-shelf-move="${x.id}" data-dir="1" ${i === list.length - 1 ? 'disabled' : ''} title="Descer">${ICONS.chevR}</button></div>`).join('');
  return `<div class="kicker">Biblioteca</div><h2>Organizar prateleiras</h2><p class="muted">Ligue as prateleiras que quer ver no modo Prateleiras e mude a ordem com as setas.</p>
    <div class="shelf-list">${rows}</div><div class="modal-actions"><button class="btn primary" data-close-modal>Pronto</button></div>`;
}

/* ---------- Desempenho ---------- */
const usage = { busy: false, current: null, previous: null };
function usagePanel() {
  const m = usage.current;
  const pct = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%';
  const mem = (bytes) => (bytes / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' MiB';
  const time = (sample) => new Date(sample.at).toLocaleTimeString('pt-BR');
  return `<section class="panel usage"><h3>Medir</h3>
    <div class="setting"><div class="txt"><div class="t">Uso real da Lua.</div>
    <div class="d">CPU e memória dos processos do aplicativo durante uma amostra de 1 segundo.</div></div>
    <button class="btn small" data-action="measure-usage" ${usage.busy ? 'disabled' : ''}>${CI.balance} ${usage.busy ? 'Medindo…' : 'Medir agora'}</button></div>
    ${m ? `<div class="usage-results" aria-live="polite"><b>${m.count} ${m.count === 1 ? 'processo' : 'processos'} · ${time(m)}</b><b>CPU ${pct(m.cpu)}</b><b>RAM ${mem(m.memory)}</b>
      ${m.groups.map((g) => `<span>${g.name} (${g.count})</span><span>${pct(g.cpu)}</span><span>${mem(g.memory)}</span>`).join('')}</div>
      <div class="note">${usage.previous ? `Anterior · ${time(usage.previous)} · ${pct(usage.previous.cpu)} · ${mem(usage.previous.memory)}<br>` : ''}A soma da memória residente pode contar páginas compartilhadas mais de uma vez.</div>` : ''}
    </section>`;
}

function pagePerf() {
  const s = state.settings;
  const presets = [
    ['leve', 'Leve', 'Para PCs mais simples. Sem desfoque nem animações, interface a 30 FPS.', CI.feather],
    ['equilibrado', 'Equilibrado', 'O jeito recomendado: bonito e leve ao mesmo tempo.', CI.balance],
    ['cinematico', 'Cinemático', 'Tudo ligado, com trailers em vídeo e sem limite de FPS.', CI.film],
  ];
  const fps = [[30, '30'], [60, '60'], [120, '120'], [0, 'Sem limite']];
  const playing = (state.running || []).map((id) => state.library.games.find((g) => g.id === id)).filter(Boolean);
  return pageTitle('Desempenho', 'Escolha um perfil pronto ou ajuste cada efeito.', s.perfPreset === 'custom' ? '<span class="pill accent">Personalizado</span>' : '') + `
    <div class="panel"><h3>Perfil de desempenho</h3><div class="choices three">
      ${presets.map(([id, name, desc, icon]) => `<button class="choice ${s.perfPreset === id ? 'active' : ''}" data-preset="${id}">${check}<span class="big-ic">${icon}</span><div class="ct"><b>${name}</b><small style="white-space:normal">${desc}</small></div></button>`).join('')}
    </div></div>
    ${usagePanel()}
    <div class="panel"><h3>Ajustes individuais</h3>
      ${sw('fxBlur', 'Desfoques e transparências', 'Vidro fosco nos painéis e fundos embaçados.')}
      ${sw('fxAnim', 'Animações da interface', 'Transições, brilhos, estrelas e entradas suaves.')}
      ${sw('fxDynBg', 'Fundos dinâmicos dos jogos', 'A arte do jogo em destaque aparece no fundo do aplicativo.')}
      ${sw('fxVideo', 'Fundos animados em vídeo', 'Trailer curto e sem som atrás do jogo, quando a Steam tiver.')}
      ${sw('fxLazy', 'Carregar imagens sob demanda', 'Só carrega as capas que estão aparecendo na tela. Usa menos memória.')}
      ${sw('gameQuiet', 'Reduzir atividades durante o jogo', 'Pausa animações, vídeos e música e olha os discos com menos frequência enquanto um jogo está aberto.', playing.length ? ` <span class="pill ok">Jogando: ${esc(playing.map((g) => g.title).join(', '))}</span>` : '')}
      <div class="setting"><div class="txt"><div class="t">Limite de FPS na interface</div><div class="d">Quadros por segundo das animações contínuas da Lua (estrelas e efeitos). Menos FPS, menos uso do processador.</div></div>
        <div class="segmented">${fps.map(([v, l]) => `<button class="${s.uiFps === v ? 'active' : ''}" data-fps="${v}">${l}</button>`).join('')}</div></div>
    </div>`;
}

/* ---------- Sons ---------- */
function soundOptions(ev) {
  const s = state.settings;
  const sel = (s.sfxMap || {})[ev] || '';
  const packName = (LuaSound.PACKS.find(([id]) => id === s.soundPack) || [])[1] || '';
  let opts = `<option value="" ${sel === '' ? 'selected' : ''}>Do pacote (${esc(packName)})</option>`;
  opts += LuaSound.PACKS.map(([id, name]) => `<option value="pack:${id}" ${sel === 'pack:' + id ? 'selected' : ''}>${esc(name)}</option>`).join('');
  if (sel.startsWith('file:')) opts += `<option value="${esc(sel)}" selected>Arquivo: ${esc(sel.slice(5).replace(/-[a-z0-9]+(\.\w+)$/, '$1'))}</option>`;
  opts += `<option value="none" ${sel === 'none' ? 'selected' : ''}>Sem som</option><option value="__file">Escolher arquivo…</option>`;
  return opts;
}

function pageSounds() {
  const s = state.settings;
  const off = !s.sounds;
  const packs = LuaSound.PACKS.map(([id, name, desc]) => `<button class="choice ${s.soundPack === id ? 'active' : ''}" data-pack="${id}">${check}<span class="big-ic">${CI.volume}</span><div class="ct"><b>${esc(name)}</b><small>${esc(desc)}</small></div></button>`).join('');
  const events = LuaSound.EVENTS.map(([id, label]) => `<div class="ev-row"><span>${esc(label)}</span><select data-sfx="${id}" aria-label="Som de ${esc(label)}">${soundOptions(id)}</select><button class="icon-btn" data-preview-sfx="${id}" title="Ouvir">${CI.play}</button></div>`).join('');
  const tracks = LuaSound.TRACKS.map(([id, name, desc]) => {
    const on = s.music && s.musicTrack === id;
    return `<button class="choice ${s.musicTrack === id ? 'active' : ''}" data-track="${id}">${check}<span class="big-ic">${on && !document.body.classList.contains('gaming') ? '<span class="eq"><i></i><i></i><i></i></span>' : CI.music}</span><div class="ct"><b>${esc(name)}</b><small>${esc(desc)}</small></div></button>`;
  }).join('');
  return pageTitle('Sons', 'Efeitos ao usar a Lua e música ambiente.') + `
    <div class="panel"><h3>Efeitos</h3>
      ${sw('sounds', 'Sons da Lua', 'Liga ou desliga todos os sons do aplicativo.')}
      ${slider('sfxVolume', 'Volume dos efeitos', 'Altura dos cliques, avisos e outros efeitos.')}
    </div>
    <div class="panel" style="${off ? 'opacity:.55' : ''}"><h3>Pacotes de sons</h3><div class="choices">${packs}</div></div>
    <div class="panel" style="${off ? 'opacity:.55' : ''}"><h3>Som de cada ação</h3>${events}<div style="height:8px"></div></div>
    <div class="panel" style="${off ? 'opacity:.55' : ''}"><h3>Música ambiente</h3>
      ${sw('music', 'Música ambiente', 'Uma trilha calma, gerada na hora, tocando enquanto a Lua está aberta.')}
      <div class="group-label" style="padding-top:10px">Trocar música</div>
      <div class="choices">${tracks}</div>
      ${slider('musicVolume', 'Volume da música', 'Altura da música ambiente.')}
    </div>`;
}

/* ---------- Geral ---------- */
function pageGeneral() {
  const s = state.settings;
  const modes = [
    ['normal', 'Janela normal', 'Com bordas: mova e redimensione à vontade.', CI.winNormal],
    ['borderless', 'Sem bordas', 'Ocupa o monitor inteiro, sem bordas, como os jogos.', CI.winBorderless],
    ['fullscreen', 'Tela cheia', 'Tela cheia de verdade. F11 entra e sai.', CI.winFull],
  ];
  const displays = cfg.displays || [];
  const displayCards = displays.map((d) => `<button class="choice col display-card ${s.display === d.id ? 'active' : ''}" data-display="${esc(d.id)}">${check}<span class="scr">${d.index}</span><div class="ct"><b>${esc(d.label)}</b><small>${d.width} x ${d.height}${d.hz ? ` · ${d.hz} Hz` : ''}${d.scale && d.scale !== 1 ? ` · escala ${Math.round(d.scale * 100)}%` : ''}</small><small>${[d.primary ? 'Principal' : '', d.current ? 'A Lua está aqui' : ''].filter(Boolean).join(' · ') || '&nbsp;'}</small></div></button>`).join('');
  const scanned = state.library.scannedAt ? `${timeAgo(state.library.scannedAt)}${state.library.durationMs ? ` (${(state.library.durationMs / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} s)` : ''}` : 'nunca';
  const canLogin = state.info.platform === 'win32' && !state.info.isPortable;
  return pageTitle('Geral', 'Janela, monitor, segundo plano e biblioteca.') + `
    <div class="panel"><h3>Janela</h3><div class="choices three">
      ${modes.map(([id, name, desc, icon]) => `<button class="choice ${s.windowMode === id ? 'active' : ''}" data-winmode="${id}">${check}<span class="big-ic">${icon}</span><div class="ct"><b>${name}</b><small style="white-space:normal">${desc}</small></div></button>`).join('')}
    </div></div>
    <div class="panel"><h3><span class="grow">Monitor</span><button class="btn small" data-action="identify-displays" style="text-transform:none;letter-spacing:0">Identificar monitores</button></h3>
      <div class="setting" style="border-top:0;padding-top:4px"><div class="txt"><div class="d">${displays.length > 1 ? `${displays.length} monitores conectados. Escolha onde a Lua vai aparecer.` : 'Um monitor conectado. Quando você ligar outro, ele aparece aqui.'}</div></div></div>
      <div class="displays">
        <button class="choice col display-card ${!s.display ? 'active' : ''}" data-display="">${check}<span class="scr">${CI.sparkle}</span><div class="ct"><b>Automático</b><small>Onde a janela estiver</small><small>&nbsp;</small></div></button>
        ${displayCards}
      </div>
    </div>
    <div class="panel"><h3>Segundo plano</h3>
      ${sw('closeToTray', 'Ficar na bandeja ao fechar', 'O X esconde a Lua perto do relógio em vez de fechar. Para sair de vez, use "Sair" no ícone da bandeja.')}
      ${canLogin ? sw('startWithWindows', 'Iniciar com o Windows', s.closeToTray ? 'Abre junto com o Windows, direto na bandeja.' : 'Abre a Lua automaticamente ao entrar no Windows.') : `<div class="setting"><div class="txt"><div class="t">Iniciar com o Windows</div><div class="d">${state.info.isPortable ? 'Disponível só na versão instalada (Lua-Setup).' : 'Disponível só no Windows.'}</div></div></div>`}
    </div>
    <div class="panel"><h3>Biblioteca</h3>
      ${sw('scanOnStartup', 'Procurar jogos ao abrir', 'Atualiza a biblioteca toda vez que a Lua é iniciada.')}
      ${sw('watchDrives', 'Detectar dispositivos conectados', 'Quando um HD externo ou pendrive é conectado ou removido, a biblioteca é atualizada sozinha.')}
      ${sw('deepDriveScan', 'Varredura profunda das unidades', 'Procura bibliotecas da Steam, pastas do Xbox e jogos da Epic em todas as unidades.')}
      <div class="setting"><div class="txt"><div class="t">Diagnóstico da varredura</div><div class="d">Última varredura · ${esc(scanned)}</div></div>
        <button class="btn small" data-action="diagnose">${CI.refresh} Iniciar varredura</button></div>
    </div>`;
}

async function runDiagnostics() {
  const heading = `<header><h2 id="diagTitle">Diagnóstico da varredura</h2><button class="btn small ghost" data-close-modal>Fechar</button></header>`;
  openModal(`${heading}<div class="diag-body" role="status">Verificando unidades, lojas e jogos…</div>`, 'diagnostics');
  const card = $('#modal .diagnostics');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-labelledby', 'diagTitle');
  card.querySelector('button').focus();
  sfx('scan');
  const result = await call(() => api.scan());
  if (!card.isConnected || $('#modal').hidden) return;
  const body = card.querySelector('.diag-body');
  body.innerHTML = result ? diagnosticsHtml(result) : 'A varredura falhou. Tente novamente.';
  const copy = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 2h12a2 2 0 0 1 2 2v13h-2V4H8zM4 6h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zm0 2v12h11V8z" fill-rule="evenodd"/></svg>';
  card.insertAdjacentHTML('beforeend', `<footer>
    <button class="btn small" data-action="diagnose">${CI.refresh} Repetir</button>
    <button class="btn small" data-chat="open" data-question="Verificar problemas">${CI.sparkle} Analisar com Selene</button>
    ${result ? `<button class="btn primary" data-action="copy-diagnostics">${copy} Copiar tudo</button>` : ''}
  </footer>`);
}

function diagnosticsHtml(result) {
  const stores = result.stores || {};
  const warns = (result.warnings || []).map((w) => `<li><b>${esc((STORES[w.store] || {}).name || w.store)}</b> · ${esc(w.message)}</li>`).join('');
  const ids = Object.keys(STORES).filter((id) => stores[id]);
  const rows = ids.map((id) => {
    const st = stores[id];
    const sources = (st.meta && st.meta.sources) || [];
    const list = sources.map((src) => `<li><span class="pill ${src.found ? 'ok' : 'warn'}" style="padding:1px 8px">${src.found ? 'ok' : 'não encontrado'}</span> ${esc(src.label)}${src.found ? `: ${src.count}` : ''}<div class="src-path">${esc(src.path)}</div></li>`).join('');
    const c = st.meta && st.meta.client;
    const clientLine = c ? `<div class="d">Aplicativo: ${c.found ? `${esc(c.path)} <b>(${esc(c.drive || '?')})</b>` : 'não instalado'}</div>` : '';
    return `<div class="setting diag"><div class="txt"><div class="t store-tag">${storeBadge(id)} <span style="color:var(--muted);font-weight:500">${st.count} ${st.count === 1 ? 'jogo' : 'jogos'}${st.error ? ' · erro na leitura' : ''}</span></div>${clientLine}${list ? `<ul class="src-list">${list}</ul>` : ''}</div></div>`;
  }).join('');
  return `<p>Varredura concluída · ${result.games.length} ${result.games.length === 1 ? 'jogo' : 'jogos'}</p>
    ${warns ? `<ul>${warns}</ul>` : ''}${rows || 'Nenhuma loja identificada.'}
    <p class="muted">O relatório inclui os caminhos locais dos jogos. Revise antes de compartilhar.</p>`;
}

/* ---------- Sobre ---------- */
function pageAbout() {
  const u = state.update || {};
  const v = state.info.version;
  let icon = CI.download; let cls = ''; let title = 'Procurar nova versão'; let sub = 'Veja se já saiu uma versão mais nova da Lua.'; let btn = `<button class="btn primary" data-action="check-update">${CI.refresh} Procurar nova versão</button>`; let bar = '';
  if (u.state === 'checking') { icon = CI.refresh; cls = 'spin'; title = 'Procurando…'; sub = 'Conversando com o GitHub.'; btn = '<button class="btn primary" disabled>Procurando…</button>'; }
  if (u.state === 'up-to-date') { icon = CI.check; cls = 'ok'; title = 'Você está na versão mais recente'; sub = u.checkedAt ? `Verificado ${timeAgo(u.checkedAt)}.` : 'Tudo em dia.'; btn = `<button class="btn" data-action="check-update">${CI.refresh} Procurar de novo</button>`; }
  if (u.state === 'downloading') { title = `Baixando a versão ${esc(u.version || '')}`; sub = `${u.percent || 0}% concluído. Você pode continuar usando a Lua.`; btn = ''; bar = `<div class="bar"><i style="width:${u.percent || 0}%"></i></div>`; }
  if (u.state === 'ready') { icon = CI.sparkle; cls = 'ok'; title = `Versão ${esc(u.version)} pronta`; sub = 'Reinicie para instalar. Leva poucos segundos.'; btn = '<button class="btn primary" data-action="install-update">Reiniciar e atualizar</button>'; }
  if (u.state === 'available-portable') { icon = CI.sparkle; title = `Versão ${esc(u.version)} disponível`; sub = 'Na versão portátil, baixe o novo arquivo pelo GitHub.'; btn = `<button class="btn primary" data-action="releases">${CI.download} Baixar</button>`; }
  if (u.state === 'error') { title = 'Não foi possível verificar'; sub = u.message || 'Tente de novo em alguns minutos.'; btn = `<button class="btn" data-action="check-update">${CI.refresh} Tentar de novo</button>`; }
  if (u.state === 'dev') { sub = u.message || ''; }
  return `<div class="panel about">
      <img class="about-moon float-anim" src="assets/icon.svg" alt="Lua" />
      <h2>Lua.</h2>
      <div class="by">By <b>Misha.</b> ${CI.heart}</div>
      <div class="ver"><span class="pill accent">Versão ${esc(v)}${state.info.isPortable ? ' · portátil' : ''}</span></div>
      <div class="actions"><button class="btn" data-action="whats-new">${CI.sparkle} Novidades da versão</button></div>
    </div>
    <div class="panel"><h3>Atualizações</h3>
      <div class="upd"><div class="uic ${cls}">${icon}</div><div class="txt"><b>${title}</b><span>${esc(sub)}</span>${bar}</div>${btn}</div>
      ${sw('autoUpdate', 'Atualizações automáticas', 'Procura e baixa novas versões sozinha (a cada seis horas) e instala ao fechar a Lua.')}
      <div class="setting"><div class="txt"><div class="t">Todas as versões</div><div class="d">Notas de cada atualização e instaladores no GitHub.</div></div><button class="btn small ghost" data-action="releases">${CI.external} GitHub</button></div>
    </div>
    <div class="credits">Electron ${esc(state.info.electron || '')} · Chromium ${esc(state.info.chrome || '')} · Sons dos pacotes vindos do Vault</div>`;
}

/** Trata cliques das telas de configuração. Devolve true se tratou. */
async function settingsClick(t) {
  if (t.dataset.cfgtab) {
    cfg.tab = t.dataset.cfgtab;
    localStorage.setItem('lua.cfgTab', cfg.tab);
    sfx('page');
    render();
    $('#view').scrollTop = 0;
    return true;
  }
  if (t.dataset.goto) { sfx('page'); goToSettings(t.dataset.goto); return true; }
  if (t.dataset.theme) { sfx('click'); await saveSettings({ theme: t.dataset.theme, accentColor: '', bgColor: '', textColor: '', moonColor: '' }); return true; }
  if (t.dataset.phase) { sfx('click'); await saveSettings({ moonPhase: t.dataset.phase }); return true; }
  if (t.dataset.shelfMove) {
    const list = (state.settings.libShelves || []).map((x) => ({ ...x }));
    const i = list.findIndex((x) => x.id === t.dataset.shelfMove);
    const j = i + Number(t.dataset.dir);
    if (i < 0 || j < 0 || j >= list.length) return true;
    [list[i], list[j]] = [list[j], list[i]];
    sfx('click');
    await saveSettings({ libShelves: list }, { quiet: true });
    openModal(shelvesModal());
    return true;
  }
  if (t.dataset.font) { sfx('click'); await saveSettings({ font: t.dataset.font }); return true; }
  if (t.dataset.resetColor) { sfx('click'); await saveSettings({ [t.dataset.resetColor]: '' }); return true; }
  if (t.dataset.preset) { sfx('click'); await saveSettings({ perfPreset: t.dataset.preset }); return true; }
  if (t.dataset.gamebg) { sfx('click'); await saveSettings({ gameBg: t.dataset.gamebg }); return true; }
  if (t.dataset.skyfx) { sfx('click'); await saveSettings({ skyFx: t.dataset.skyfx }); return true; }
  if (t.dataset.fps !== undefined) { sfx('click'); await saveSettings({ uiFps: Number(t.dataset.fps) }); return true; }
  if (t.dataset.pack) { await saveSettings({ soundPack: t.dataset.pack }); LuaSound.preview(t.dataset.pack, 'success'); return true; }
  if (t.dataset.previewSfx) { LuaSound.preview((state.settings.sfxMap || {})[t.dataset.previewSfx] || state.settings.soundPack, t.dataset.previewSfx, true); return true; }
  if (t.dataset.track) { sfx('click'); await saveSettings({ musicTrack: t.dataset.track, music: true }); return true; }
  if (t.dataset.winmode) { sfx('click'); await saveSettings({ windowMode: t.dataset.winmode }); return true; }
  if (t.dataset.display !== undefined && t.closest('.displays')) {
    sfx('click');
    await saveSettings({ display: t.dataset.display });
    setTimeout(async () => { cfg.displays = await call(() => api.getDisplays()) || []; rerenderPage(); }, 700);
    return true;
  }
  switch (t.dataset.action) {
    case 'measure-usage': {
      if (usage.busy) return true;
      usage.busy = true;
      rerenderPage();
      const result = await call(() => api.measureUsage());
      usage.busy = false;
      if (result) { usage.previous = usage.current; usage.current = result; }
      if (cfg.tab === 'desempenho') rerenderPage();
      return true;
    }
    case 'diagnose': await runDiagnostics(); return true;
    case 'hw-refresh': sfx('click'); loadHardware(true); return true;
    case 'organize-shelves': sfx('click'); openModal(shelvesModal()); return true;
    case 'reset-look': {
      sfx('click');
      await saveSettings({ theme: 'crescente', accentColor: '', bgColor: '', textColor: '', moonColor: '', moonPhase: 'tema', transparency: 0, blur: 40, shadows: 60, font: 'segoe', radius: 50, spacing: 50 });
      toast('Visual padrão restaurado.');
      return true;
    }
    case 'identify-displays': sfx('click'); await call(() => api.identifyDisplays()); return true;
    default: return false;
  }
}

/** Arrastar os controles deslizantes: mostra na hora, salva ao soltar. */
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset && el.dataset.range) {
    const key = el.dataset.range;
    const v = Number(el.value);
    el.style.setProperty('--p', `${((v - el.min) / (el.max - el.min)) * 100}%`);
    const out = el.parentElement.querySelector('output');
    const unit = el.dataset.unit || '%';
    if (out) out.textContent = unit === '%' ? `${v}%` : `${v} ${unit}`;
    const preview = { ...state.settings, [key]: v };
    window.LuaTheme.applySettings(preview, { persist: false });
    if (key === 'sfxVolume' || key === 'musicVolume') LuaSound.configure(preview);
    return;
  }
  if (el.dataset && el.dataset.color) {
    const preview = { ...state.settings, [el.dataset.color]: el.value };
    window.LuaTheme.applySettings(preview, { persist: false });
    const icon = window.LuaTheme.appIcon(preview, 42);
    const brand = document.getElementById('brandIcon');
    if (brand) brand.innerHTML = icon;
    const prev = document.getElementById('moonPrev');
    if (prev) prev.innerHTML = window.LuaTheme.appIcon(preview, 64);
  }
});

document.addEventListener('change', async (e) => {
  const el = e.target;
  if (!el.dataset) return;
  if (el.dataset.range) { await saveSettings({ [el.dataset.range]: Number(el.value) }, { quiet: true }); if (el.dataset.range === 'sfxVolume') sfx('click'); return; }
  if (el.dataset.color) { await saveSettings({ [el.dataset.color]: el.value }); return; }
  if (el.dataset.libcols !== undefined) { sfx('click'); await saveSettings({ libColumns: Number(el.value) }, { quiet: true }); return; }
  if (el.dataset.shelfToggle) {
    const list = (state.settings.libShelves || []).map((x) => (x.id === el.dataset.shelfToggle ? { ...x, on: el.checked } : { ...x }));
    sfx('toggle', el.checked);
    await saveSettings({ libShelves: list }, { quiet: true });
    openModal(shelvesModal());
    return;
  }
  if (el.dataset.sfx) {
    const ev = el.dataset.sfx;
    let value = el.value;
    if (value === '__file') {
      const name = await call(() => api.pickSound());
      if (!name) { rerenderPage(); return; }
      value = `file:${name}`;
    }
    await saveSettings({ sfxMap: { ...(state.settings.sfxMap || {}), [ev]: value } }, { quiet: true });
    LuaSound.preview(value || state.settings.soundPack, ev, true);
    rerenderPage();
  }
});
