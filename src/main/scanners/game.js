'use strict';

/** Cria um registro de jogo no formato usado por todo o aplicativo. */
function makeGame({ store, storeId, title, installPath, sizeBytes = null, executable = null, launch = null, cover = null, coverFallbacks = [], lastPlayed = null, extra = {} }) {
  return {
    id: `${store}:${storeId}`,
    store,
    storeId: String(storeId),
    title: String(title || storeId).trim(),
    installPath: installPath || null,
    sizeBytes: Number.isFinite(Number(sizeBytes)) && Number(sizeBytes) > 0 ? Number(sizeBytes) : null,
    executable,
    launch,
    cover,
    coverFallbacks,
    lastPlayed: lastPlayed ? Number(lastPlayed) : null,
    extra,
  };
}

module.exports = { makeGame };
