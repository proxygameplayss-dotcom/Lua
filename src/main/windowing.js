'use strict';
/** Monitores e posição da janela. Funções puras recebem o módulo screen do Electron. */

/** Monitor escolhido nas configurações; se não existir mais, o da janela ou o principal. */
function pickDisplay(screen, id, win) {
  const all = screen.getAllDisplays();
  const chosen = id && all.find((d) => String(d.id) === String(id));
  if (chosen) return chosen;
  if (win && !win.isDestroyed()) return screen.getDisplayMatching(win.getBounds());
  return screen.getPrimaryDisplay();
}

function displayList(screen, win) {
  const primary = screen.getPrimaryDisplay();
  const current = win && !win.isDestroyed() ? screen.getDisplayMatching(win.getBounds()) : primary;
  return screen.getAllDisplays().map((d, i) => ({
    id: String(d.id),
    index: i + 1,
    label: d.label || `Monitor ${i + 1}`,
    primary: d.id === primary.id,
    current: d.id === current.id,
    internal: Boolean(d.internal),
    width: Math.round(d.size.width * d.scaleFactor),
    height: Math.round(d.size.height * d.scaleFactor),
    scale: d.scaleFactor,
    hz: Math.round(d.displayFrequency || 0),
  }));
}

/** Encaixa um retângulo na área útil do monitor; com center, centraliza. */
function fitBounds(b, area, center = false) {
  const width = Math.min(Math.max(980, b.width || 1360), area.width);
  const height = Math.min(Math.max(620, b.height || 860), area.height);
  let x = b.x;
  let y = b.y;
  const inside = Number.isFinite(x) && Number.isFinite(y)
    && x >= area.x - 20 && y >= area.y - 20 && x + width <= area.x + area.width + 20 && y + height <= area.y + area.height + 20;
  if (center || !inside) {
    x = area.x + Math.round((area.width - width) / 2);
    y = area.y + Math.round((area.height - height) / 2);
  }
  return { x, y, width, height };
}

module.exports = { pickDisplay, displayList, fitBounds };
