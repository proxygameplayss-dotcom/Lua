'use strict';
/*
 * Editor de artes do jogo: pôster, banner e fundo.
 * A imagem vem do Google Imagens (janela da Lua), do computador, de um link ou
 * da busca automática; arraste para mover, use a roda do mouse para o zoom.
 * As imagens chegam sempre como data URL (pelo processo principal) para o canvas
 * poder exportar o resultado.
 */

const ART_KINDS = [
  ['poster', 'Pôster', 600, 900],
  ['banner', 'Banner', 920, 430],
  ['background', 'Fundo', 1920, 1080],
];

const ae = {
  gameId: null,
  kind: 'poster',
  tabs: {}, // por tipo: { img, src, zoom, ox, oy, fit, fill, color, dirty }
  cands: {}, // resultados da busca automática por tipo
  busy: false,
};

const aeKind = () => ART_KINDS.find(([k]) => k === ae.kind) || ART_KINDS[0];
const aeTab = () => {
  if (!ae.tabs[ae.kind]) ae.tabs[ae.kind] = { img: null, src: '', zoom: 1, ox: 0, oy: 0, fit: 'cover', fill: 'blur', color: '#1b1d2a', dirty: false, loaded: false };
  return ae.tabs[ae.kind];
};

function openArtEditor(gameId, kind = 'poster') {
  const g = findGame(gameId);
  if (!g) return;
  ae.gameId = gameId;
  ae.requests = {};
  ae.kind = ART_KINDS.some(([k]) => k === kind) ? kind : 'poster';
  ae.tabs = {};
  ae.cands = {};
  openModal(`<div class="ae">
      <div class="ae-top"><div><div class="kicker">Personalizar artes</div><h2>${esc(g.title)}</h2></div>
        <div class="segmented ae-tabs" id="aeTabs"></div></div>
      <div class="ae-main">
        <div class="ae-stage" id="aeStage">
          <canvas id="aeCanvas"></canvas>
          <div class="ae-empty" id="aeEmpty">${GI.image}<b>Escolha uma imagem</b><span>Use o Google Imagens, uma imagem do computador ou a busca automática.</span></div>
          <div class="ae-busy" id="aeBusy" hidden><span class="ae-spin"></span>Carregando imagem…</div>
          <div class="ae-hint">Arraste para mover · Roda do mouse para o zoom</div>
        </div>
        <div class="ae-side">
          <div class="ae-group"><div class="ae-label">Imagem</div>
            <div class="ae-src">
              <button class="btn small" data-ae-google>${ICONS.external} Google Imagens</button>
              <button class="btn small" data-ae-file>${ICONS.folder} Do computador</button>
              <button class="btn small" data-ae-auto>${ICONS.sparkle} Automática</button>
            </div>
            <div class="ae-link"><input id="aeUrl" type="url" placeholder="Ou cole o link de uma imagem" spellcheck="false" /><button class="btn small" data-ae-url>Usar</button></div>
            <div class="ae-cands" id="aeCands"></div>
          </div>
          <div class="ae-group"><div class="ae-label">Zoom <output id="aeZoomOut">100%</output></div>
            <div class="ae-zoom"><input type="range" id="aeZoom" min="20" max="400" step="1" value="100" aria-label="Zoom" /><button class="btn small ghost" data-ae-center>Centralizar</button></div></div>
          <div class="ae-group"><div class="ae-label">Encaixe</div>
            <div class="segmented" id="aeFit"><button data-ae-fit="cover">Preencher</button><button data-ae-fit="contain">Imagem inteira</button></div></div>
          <div class="ae-group"><div class="ae-label">Sobras</div>
            <div class="ae-fill"><div class="segmented" id="aeFill"><button data-ae-fill="blur">Desfocado</button><button data-ae-fill="color">Cor</button></div>
            <input type="color" id="aeColor" value="#1b1d2a" aria-label="Cor das sobras" /></div></div>
        </div>
      </div>
      <div class="modal-actions"><button class="btn ghost" data-ae-reset id="aeReset">Restaurar original</button><span class="grow"></span><button class="btn ghost" data-close-modal>Fechar</button><button class="btn primary" data-ae-save>Salvar</button></div>
    </div>`, 'ae-modal');
  $('#modal .modal-card').dataset.sticky = '1';
  bindArtCanvas();
  showArtTab();
}

function showArtTab() {
  const [kind, , w, h] = aeKind();
  const g = findGame(ae.gameId);
  const custom = (g && g.customArt) || {};
  $('#aeTabs').innerHTML = ART_KINDS.map(([k, label, kw, kh]) => `<button class="${k === kind ? 'active' : ''}" data-ae-tab="${k}" title="${kw} × ${kh}">${label}${ae.tabs[k] && ae.tabs[k].dirty ? ' •' : ''}</button>`).join('');
  const c = $('#aeCanvas');
  c.width = w; c.height = h;
  $('#aeStage').style.setProperty('--ar', `${w} / ${h}`);
  $('#aeStage').className = `ae-stage k-${kind}`;
  $('#aeReset').hidden = !custom[kind];
  const t = aeTab();
  if (!t.loaded) {
    t.loaded = true;
    loadInitialArt(kind);
  }
  syncArtControls();
  drawArt();
  renderCands();
}

async function loadInitialArt(kind) {
  const g = findGame(ae.gameId);
  if (!g) return;
  const tabs = ae.tabs;
  const own = await api.currentArt(g.id, kind).catch(() => null);
  if (tabs !== ae.tabs || ae.requests[kind]) return;
  if (own) return setArtImage(own, { kind, dirty: false, keep: true });
  // sem arte personalizada: começa pela arte que a Lua já mostra
  const id = steamAppId(g);
  const list = {
    poster: [g.originalCover || g.cover, ...(g.coverFallbacks || [])],
    banner: [id ? `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${id}/header.jpg` : null, g.originalCover || g.cover],
    background: [id ? `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${id}/library_hero.jpg` : null, g.originalCover || g.cover],
  }[kind].filter(Boolean);
  for (const src of list) {
    if (tabs !== ae.tabs || ae.requests[kind]) return;
    if (await loadArtFrom(src, { kind, dirty: false, quiet: true })) return;
  }
}

function manualArtRequest(kind) {
  if (ae.cands[kind] === null) {
    delete ae.cands[kind];
    if (kind === ae.kind) renderCands();
  }
  return ae.requests[kind] = Symbol();
}

/** Busca a imagem pelo processo principal (data URL) e coloca no editor. */
async function loadArtFrom(src, { kind = ae.kind, dirty = true, quiet = false, active = null } = {}) {
  if (!src) return false;
  if (dirty && !active) active = manualArtRequest(kind);
  const tabs = ae.tabs;
  let url = src;
  if (!/^data:/i.test(url)) {
    if (/^file:/i.test(url) || /^[a-z]:[\\/]/i.test(url) || url.startsWith('/')) return false; // arquivos locais só pelo botão "Do computador"
    setArtBusy(true);
    url = await api.fetchArt(url).catch((e) => { if (!quiet) toast(String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), 'error'); return null; });
    setArtBusy(false);
  }
  if (!url || (active && active !== ae.requests[kind]) || tabs !== ae.tabs || (!dirty && ae.tabs[kind]?.dirty)) return false;
  return setArtImage(url, { kind, dirty, active });
}

function setArtImage(dataUrl, { kind = ae.kind, dirty = true, active = null } = {}) {
  return new Promise((resolve) => {
    const tabs = ae.tabs;
    const img = new Image();
    img.onload = () => {
      if (tabs !== ae.tabs || (active && active !== ae.requests[kind]) || (!dirty && tabs[kind]?.dirty)) return resolve(false);
      if (!ae.tabs[kind]) ae.tabs[kind] = { zoom: 1, ox: 0, oy: 0, fit: 'cover', fill: 'blur', color: '#1b1d2a', loaded: true };
      const t = ae.tabs[kind];
      Object.assign(t, { img, src: dataUrl, zoom: 1, ox: 0, oy: 0, dirty: dirty || t.dirty });
      t.color = averageColor(img);
      if (kind === ae.kind && $('#aeCanvas')) { syncArtControls(); drawArt(); showArtTabs(); }
      resolve(true);
    };
    img.onerror = () => { if (dirty) toast('Não deu para abrir essa imagem.', 'error'); resolve(false); };
    img.src = dataUrl;
  });
}

function showArtTabs() {
  const el = $('#aeTabs');
  if (!el) return;
  el.querySelectorAll('[data-ae-tab]').forEach((b) => {
    const k = b.dataset.aeTab;
    const label = ART_KINDS.find(([x]) => x === k)[1];
    b.textContent = label + (ae.tabs[k] && ae.tabs[k].dirty ? ' •' : '');
  });
}

function setArtBusy(on) { const b = $('#aeBusy'); if (b) b.hidden = !on; }

function averageColor(img) {
  try {
    const c = document.createElement('canvas');
    c.width = 16; c.height = 16;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0, 16, 16);
    const d = x.getImageData(0, 0, 16, 16).data;
    let r = 0; let g = 0; let b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    const n = d.length / 4;
    const hex = (v) => Math.round((v / n) * 0.55).toString(16).padStart(2, '0');
    return `#${hex(r)}${hex(g)}${hex(b)}`;
  } catch { return '#1b1d2a'; }
}

function syncArtControls() {
  const t = aeTab();
  const z = Math.round(t.zoom * 100);
  const zr = $('#aeZoom');
  if (!zr) return;
  zr.value = String(z);
  zr.style.setProperty('--p', `${((z - 20) / 380) * 100}%`);
  $('#aeZoomOut').textContent = `${z}%`;
  $('#aeFit').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.aeFit === t.fit));
  $('#aeFill').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.aeFill === t.fill));
  $('#aeColor').value = t.color;
  $('#aeColor').hidden = t.fill !== 'color';
  $('#aeEmpty').hidden = Boolean(t.img);
}

function artBaseScale(t, W, H) {
  const iw = t.img.naturalWidth; const ih = t.img.naturalHeight;
  return t.fit === 'contain' ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih);
}

function drawArt(c = $('#aeCanvas'), t = aeTab()) {
  if (!c) return;
  const x = c.getContext('2d');
  const W = c.width; const H = c.height;
  x.clearRect(0, 0, W, H);
  if (!t.img) return;
  const iw = t.img.naturalWidth; const ih = t.img.naturalHeight;
  // sobras: a própria imagem desfocada ou uma cor
  if (t.fill === 'color') {
    x.fillStyle = t.color; x.fillRect(0, 0, W, H);
  } else {
    const s = Math.max(W / iw, H / ih) * 1.15;
    x.save();
    x.filter = `blur(${Math.round(Math.max(W, H) / 40)}px) brightness(0.7) saturate(1.2)`;
    x.drawImage(t.img, (W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s);
    x.restore();
  }
  const s = artBaseScale(t, W, H) * t.zoom;
  const dw = iw * s; const dh = ih * s;
  x.imageSmoothingQuality = 'high';
  x.drawImage(t.img, (W - dw) / 2 + t.ox, (H - dh) / 2 + t.oy, dw, dh);
}

function setArtZoom(z, cx = null, cy = null) {
  const t = aeTab();
  if (!t.img) return;
  const nz = Math.min(4, Math.max(0.2, z));
  if (cx !== null) {
    // mantém o ponto embaixo do mouse no lugar
    const c = $('#aeCanvas');
    const px = cx - c.width / 2 - t.ox; const py = cy - c.height / 2 - t.oy;
    const k = nz / t.zoom;
    t.ox -= px * (k - 1); t.oy -= py * (k - 1);
  }
  t.zoom = nz;
  t.dirty = true;
  syncArtControls(); drawArt(); showArtTabs();
}

function bindArtCanvas() {
  const c = $('#aeCanvas');
  let drag = null;
  const toCanvas = (e) => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height, c.width / r.width]; };
  c.addEventListener('pointerdown', (e) => {
    if (!aeTab().img || e.button !== 0) return;
    c.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, ox: aeTab().ox, oy: aeTab().oy, k: toCanvas(e)[2] };
    c.classList.add('drag');
  });
  c.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const t = aeTab();
    t.ox = drag.ox + (e.clientX - drag.x) * drag.k;
    t.oy = drag.oy + (e.clientY - drag.y) * drag.k;
    t.dirty = true;
    drawArt();
  });
  const end = () => { if (drag) { drag = null; c.classList.remove('drag'); showArtTabs(); } };
  c.addEventListener('pointerup', end);
  c.addEventListener('pointercancel', end);
  c.addEventListener('wheel', (e) => {
    if (!aeTab().img) return;
    e.preventDefault();
    const [x, y] = toCanvas(e);
    setArtZoom(aeTab().zoom * Math.exp(-e.deltaY * 0.0015), x, y);
  }, { passive: false });
  c.addEventListener('dblclick', () => { const t = aeTab(); t.ox = 0; t.oy = 0; drawArt(); });
}

function renderCands() {
  const el = $('#aeCands');
  if (!el) return;
  const list = ae.cands[ae.kind];
  if (list === undefined) { el.innerHTML = ''; return; }
  if (list === null) { el.innerHTML = '<div class="ae-note"><span class="ae-spin"></span>Procurando imagens do jogo…</div>'; return; }
  if (list.error) { el.innerHTML = `<div class="ae-note">${esc(list.error)}</div>`; return; }
  if (!list.length) { el.innerHTML = '<div class="ae-note">Nenhuma arte compatível com o título. Tente uma busca manual ou uma imagem local.</div>'; return; }
  el.innerHTML = list.map((c, i) => `<button class="ae-cand k-${ae.kind}" data-ae-cand="${i}" title="${esc(c.label || c.source)}"><img alt="" loading="lazy" src="${esc(c.url)}" data-fallbacks="${esc(JSON.stringify(c.fallbacks || []))}" data-ph="${esc(c.source)}" /><span>${esc(c.source)}</span></button>`).join('');
}

async function autoArt() {
  const kind = ae.kind;
  const requests = ae.requests;
  const active = requests[kind] = Symbol();
  ae.cands[kind] = null;
  renderCands();
  try {
    const list = await api.artCandidates(ae.gameId, kind);
    if (ae.requests !== requests || requests[kind] !== active) return;
    ae.cands[kind] = list;
    if (ae.kind === kind) renderCands();
    for (let i = 0; i < list.length; i++) {
      if (ae.requests !== requests || requests[kind] !== active) return;
      if (await useCandidate(kind, i, true)) return;
    }
    if (list.length) toast('As fontes encontradas não abriram. Tente outra imagem.', 'error');
  } catch (e) {
    if (ae.requests !== requests || requests[kind] !== active) return;
    api.selene.record('art');
    ae.cands[kind] = { error: cleanErr(e) };
    if (ae.kind === kind) renderCands();
  }
}

async function useCandidate(kind, i, automatic = false) {
  const c = (ae.cands[kind] || [])[i];
  if (!c) return false;
  if (!automatic) ae.requests[kind] = Symbol();
  const requests = ae.requests;
  const active = requests[kind];
  for (const url of [c.url, ...(c.fallbacks || [])]) {
    if (requests !== ae.requests || active !== requests[kind]) return false;
    if (await loadArtFrom(url, { kind, quiet: true, active })) return true;
  }
  if (!automatic) toast('Essa imagem não abriu. Escolha outra.', 'error');
  return false;
}

function exportArt(kind) {
  const [, , w, h] = ART_KINDS.find(([k]) => k === kind);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  drawArt(c, ae.tabs[kind]);
  return c.toDataURL('image/jpeg', 0.9);
}

async function saveArtEdits() {
  const g = findGame(ae.gameId);
  if (!g) return;
  const dirty = ART_KINDS.map(([k]) => k).filter((k) => ae.tabs[k] && ae.tabs[k].dirty && ae.tabs[k].img);
  if (!dirty.length) { closeModal(); return; }
  for (const k of dirty) {
    let data;
    try { data = exportArt(k); } catch { toast('Não deu para salvar essa imagem.', 'error'); return; }
    const ok = await call(() => api.saveArt(g.id, k, data));
    if (!ok) return;
    ae.tabs[k].dirty = false;
  }
  sfx('success');
  toast(dirty.length > 1 ? 'Artes salvas.' : `${ART_KINDS.find(([k]) => k === dirty[0])[1]} salvo.`);
  closeModal();
}

/* ---------- eventos ---------- */
async function artEditorClick(t) {
  const d = t.dataset;
  if (!t.closest('.ae')) return false;
  if (d.aeTab) { sfx('click'); ae.kind = d.aeTab; showArtTab(); return true; }
  if (d.aeFit) { const x = aeTab(); x.fit = d.aeFit; x.zoom = 1; x.ox = 0; x.oy = 0; x.dirty = Boolean(x.img); syncArtControls(); drawArt(); showArtTabs(); return true; }
  if (d.aeFill) { const x = aeTab(); x.fill = d.aeFill; x.dirty = Boolean(x.img); syncArtControls(); drawArt(); showArtTabs(); return true; }
  if (d.aeCenter !== undefined) { const x = aeTab(); x.ox = 0; x.oy = 0; x.zoom = 1; x.dirty = Boolean(x.img); syncArtControls(); drawArt(); return true; }
  if (d.aeFile !== undefined) {
    const kind = ae.kind;
    const active = manualArtRequest(kind);
    const data = await call(() => api.pickArtFile());
    if (data && active === ae.requests[kind]) await setArtImage(data, { kind, dirty: true, active });
    return true;
  }
  if (d.aeUrl !== undefined) {
    const v = $('#aeUrl').value.trim();
    if (!/^https:\/\//i.test(v) && !/^data:image\//i.test(v)) { toast('Cole um link de imagem que comece com https://', 'error'); return true; }
    if (await loadArtFrom(v)) $('#aeUrl').value = '';
    return true;
  }
  if (d.aeAuto !== undefined) { sfx('click'); await autoArt(); return true; }
  if (d.aeCand !== undefined) { await useCandidate(ae.kind, Number(d.aeCand)); return true; }
  if (d.aeGoogle !== undefined) {
    sfx('click');
    await call(() => api.googleImages(ae.gameId, ae.kind));
    toast('No Google Imagens, clique com o botão direito numa imagem e escolha "Usar como…".');
    return true;
  }
  if (d.aeReset !== undefined) {
    const k = ae.kind;
    const active = manualArtRequest(k);
    const ok = await call(() => api.resetArt(ae.gameId, k));
    if (ok && active === ae.requests[k]) {
      delete ae.requests[k];
      delete ae.tabs[k];
      toast('Arte original restaurada.');
      setTimeout(() => { if ($('#aeCanvas')) showArtTab(); }, 150);
    }
    return true;
  }
  if (d.aeSave !== undefined) { await saveArtEdits(); return true; }
  return false;
}

document.addEventListener('input', (e) => {
  if (e.target.id === 'aeZoom') setArtZoom(Number(e.target.value) / 100);
  if (e.target.id === 'aeColor') { const t = aeTab(); t.color = e.target.value; t.dirty = Boolean(t.img); drawArt(); showArtTabs(); }
});
document.addEventListener('keydown', (e) => {
  if (e.target.id === 'aeUrl' && e.key === 'Enter') { e.preventDefault(); const b = document.querySelector('[data-ae-url]'); if (b) b.click(); }
});

if (window.lua && window.lua.onArtPicked) {
  window.lua.onArtPicked(async ({ id, kind, url }) => {
    if (!$('#aeCanvas') || id !== ae.gameId) return;
    if (kind && kind !== ae.kind && ART_KINDS.some(([k]) => k === kind)) { ae.kind = kind; showArtTab(); }
    const ok = await loadArtFrom(url, { kind: ae.kind });
    if (ok) { sfx('success'); toast('Imagem do Google Imagens carregada. Ajuste e salve.'); }
  });
}
