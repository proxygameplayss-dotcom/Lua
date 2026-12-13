'use strict';
/*
 * Movimento da rolagem.
 *  - Rolagem suave: a roda do mouse desliza com inércia (Personalização > Rolagem suave).
 *  - Fileiras que rolam para o lado (prateleiras e Descobrir): sem barra de rolagem,
 *    bordas que esmaecem, arrastar com o mouse e setas que somem nas pontas.
 */
(function () {
  const on = () => typeof state === 'undefined' || state.settings.smoothScroll !== false;

  /* ---------- rolagem suave (vertical) ---------- */
  const anims = new WeakMap();

  function scrollParent(el) {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (n.scrollHeight <= n.clientHeight + 1) continue;
      const oy = getComputedStyle(n).overflowY;
      if (oy === 'auto' || oy === 'scroll') return n;
    }
    return null;
  }

  function animate(el) {
    const a = anims.get(el);
    if (!a) return;
    const cur = el.scrollTop;
    const diff = a.target - cur;
    if (Math.abs(diff) < 0.6) { el.scrollTop = a.target; anims.delete(el); return; }
    el.scrollTop = cur + diff * 0.2;
    if (Math.abs(el.scrollTop - cur) < 0.1 && Math.abs(diff) >= 0.6) { anims.delete(el); return; } // chegou ao limite
    a.raf = requestAnimationFrame(() => animate(el));
  }

  document.addEventListener('wheel', (e) => {
    if (!on() || e.defaultPrevented || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const t = e.target instanceof Element ? e.target : null;
    if (!t || t.closest('select, textarea, input[type=range], canvas, .no-smooth')) return;
    const el = scrollParent(t);
    if (!el) return;
    const unit = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? el.clientHeight * 0.9 : 1;
    let dy = e.deltaY * unit;
    // trackpads mandam muitos passos pequenos: esses seguem o caminho normal
    if (e.deltaMode === 0 && Math.abs(dy) < 8) return;
    dy *= 1.15;
    e.preventDefault();
    const max = el.scrollHeight - el.clientHeight;
    const a = anims.get(el);
    const base = a ? a.target : el.scrollTop;
    const target = Math.max(0, Math.min(max, base + dy));
    if (a) { a.target = target; return; }
    anims.set(el, { target, raf: requestAnimationFrame(() => animate(el)) });
  }, { passive: false });

  // arrastar a barra ou usar o teclado cancela o deslize em curso
  document.addEventListener('pointerdown', (e) => {
    const el = e.target instanceof Element ? scrollParent(e.target) : null;
    if (el && anims.has(el)) { cancelAnimationFrame(anims.get(el).raf); anims.delete(el); }
  }, true);

  /* ---------- fileiras horizontais ---------- */
  function rowEdges(row) {
    const max = row.scrollWidth - row.clientWidth;
    const start = row.scrollLeft <= 2;
    const end = row.scrollLeft >= max - 2;
    row.classList.toggle('at-start', start);
    row.classList.toggle('at-end', end || max <= 2);
    const id = row.id && row.id.startsWith('shelf-') ? row.id.slice(6) : null;
    if (!id) return;
    document.querySelectorAll(`[data-shelf="${CSS.escape(id)}"]`).forEach((b) => {
      b.disabled = Number(b.dataset.dir) < 0 ? start : end || max <= 2;
    });
  }

  let pending = 0;
  function refresh() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => document.querySelectorAll('.shelf-row').forEach(rowEdges));
  }

  document.addEventListener('scroll', (e) => {
    if (e.target instanceof Element && e.target.classList.contains('shelf-row')) rowEdges(e.target);
  }, true);
  addEventListener('resize', refresh);
  // fileiras novas aparecem a cada renderização
  const view = document.getElementById('view');
  if (view) new MutationObserver(refresh).observe(view, { childList: true, subtree: true });
  // imagens que terminam de carregar mudam a largura
  document.addEventListener('load', (e) => { if (e.target instanceof HTMLImageElement && e.target.closest('.shelf-row')) refresh(); }, true);

  /* arrastar com o mouse para o lado */
  let drag = null;
  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.pointerType !== 'mouse') return;
    const row = e.target instanceof Element ? e.target.closest('.shelf-row') : null;
    if (!row) return;
    drag = { row, x: e.clientX, left: row.scrollLeft, moved: false, id: e.pointerId };
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) { drag.moved = true; drag.row.classList.add('dragging'); try { drag.row.setPointerCapture(drag.id); } catch { /* sem captura */ } }
    drag.row.scrollLeft = drag.left - dx;
  });
  const stop = () => {
    if (!drag) return;
    const { row, moved } = drag;
    drag = null;
    row.classList.remove('dragging');
    if (moved) {
      // o clique que termina um arrasto não abre o jogo
      const block = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      addEventListener('click', block, { capture: true, once: true });
      setTimeout(() => removeEventListener('click', block, { capture: true }), 60);
    }
  };
  document.addEventListener('pointerup', stop);
  document.addEventListener('pointercancel', stop);
  document.addEventListener('dragstart', (e) => { if (e.target instanceof Element && e.target.closest('.shelf-row')) e.preventDefault(); });

  window.LuaMotion = { refresh };
})();
