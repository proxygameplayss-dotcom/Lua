'use strict';

/**
 * Lê o arquivo oculto ".GamingRoot" que o app Xbox cria na raiz de cada
 * unidade onde há jogos instalados. Formato: "RGBX" + 4 bytes + caminhos
 * em UTF-16LE terminados em \0 (relativos à raiz da unidade).
 */
function parseGamingRoot(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 8) return [];
  if (buf.subarray(0, 4).toString('ascii') !== 'RGBX') return [];
  let body = buf.subarray(8);
  if (body.length % 2 === 1) body = body.subarray(0, body.length - 1);
  return body
    .toString('utf16le')
    .split('\0')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && /^[^\x00-\x1f]+$/.test(s));
}

module.exports = { parseGamingRoot };
