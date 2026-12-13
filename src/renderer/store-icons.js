'use strict';
/*
 * Ícones das lojas: traços simples desenhados para a Lua (não são os logotipos
 * oficiais), cada um com uma animação curta no passar do mouse e um movimento
 * lento quando a loja está selecionada.
 */
(function () {
  const S = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  const ICONS = {
    steam: `<circle cx="12" cy="12" r="9.2" ${S}/><g class="si-a"><circle cx="15.2" cy="8.8" r="2.7" ${S}/><path d="M13.3 10.6 8.6 14.2" ${S}/><circle cx="8.1" cy="14.8" r="1.7" fill="currentColor"/></g>`,
    epic: `<path d="M5.2 3.6h13.6v11.9c0 1-.5 1.7-1.4 2.1L12 20.4l-5.4-2.8c-.9-.4-1.4-1.1-1.4-2.1V3.6Z" ${S}/><g class="si-a"><path d="M9.2 7.6h5.6M9.2 11.1h4.2M9.2 14.6h5.6" ${S}/></g>`,
    gog: `<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="5" ${S}/><path class="si-a" pathLength="40" d="M15.6 9.3a4.1 4.1 0 1 0 .5 3.3h-3.3" ${S}/>`,
    battlenet: `<g class="si-a"><path d="M12 3.4a8.6 8.6 0 0 1 7.5 4.4" ${S}/><path d="M12 3.4a8.6 8.6 0 0 1 7.5 4.4" ${S} transform="rotate(120 12 12)"/><path d="M12 3.4a8.6 8.6 0 0 1 7.5 4.4" ${S} transform="rotate(240 12 12)"/></g><circle cx="12" cy="12" r="2.6" fill="currentColor"/>`,
    xbox: `<circle cx="12" cy="12" r="9" ${S}/><path class="si-a" d="M7.4 7c3 2 6.3 6 9.2 10.1M16.6 7c-3 2-6.3 6-9.2 10.1" ${S}/>`,
    renpy: `<path d="M12 7C8 3 4 4 2 5v14c4-2 7-1 10 1 3-2 6-3 10-1V5c-2-1-6-2-10 2Zm0 0v13" ${S}/><path d="m6 8 3 2m6 0 3-2" ${S}/>`,
    manual: `<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="4.6" ${S}/><path class="si-a" d="M12 8.2v7.6M8.2 12h7.6" ${S}/>`,
    rockstar: `<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="4.6" ${S}/><path class="si-a" d="m12 6.8 1.6 3.2 3.5.5-2.5 2.4.6 3.5L12 14.7l-3.2 1.7.6-3.5-2.5-2.4 3.5-.5z" fill="currentColor"/>`,
  };

  function icon(store, cls = '') {
    const body = ICONS[store];
    if (!body) return '<span class="dot"></span>';
    return `<svg class="si si-${store} ${cls}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
  }

  window.LuaStoreIcons = { icon, has: (s) => Boolean(ICONS[s]) };
})();
