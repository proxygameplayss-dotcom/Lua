'use strict';
const crypto = require('crypto');

/**
 * Calcula o "Publisher ID" de um pacote do Windows (parte final do
 * PackageFamilyName, ex: 8wekyb3d8bbwe) a partir do Publisher do pacote.
 * Algoritmo: SHA-256 do Publisher em UTF-16LE, 8 primeiros bytes,
 * codificados em base32 de Crockford (minúsculo), 13 caracteres.
 */
const ALPHABET = '0123456789abcdefghjkmnpqrstvwxyz';

function publisherId(publisher) {
  const hash = crypto.createHash('sha256').update(Buffer.from(publisher, 'utf16le')).digest();
  let bits = '';
  for (let i = 0; i < 8; i++) bits += hash[i].toString(2).padStart(8, '0');
  bits += '0'; // 64 bits -> 65 para fechar 13 grupos de 5
  let out = '';
  for (let i = 0; i < 65; i += 5) out += ALPHABET[parseInt(bits.slice(i, i + 5), 2)];
  return out;
}

function packageFamilyName(name, publisher) {
  return `${name}_${publisherId(publisher)}`;
}

module.exports = { publisherId, packageFamilyName };
