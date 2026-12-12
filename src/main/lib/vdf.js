'use strict';

/**
 * Parser do formato KeyValues (VDF) da Valve, usado pela Steam em
 * libraryfolders.vdf e appmanifest_*.acf.
 */
function tokenize(text) {
  const tokens = [];
  let i = 0;
  const n = text.length;
  while (i < n) {
    const c = text[i];
    if (c === ' ' || c === '\t' || c === '\r' || c === '\n' || c === '﻿') { i++; continue; }
    if (c === '/' && text[i + 1] === '/') {
      while (i < n && text[i] !== '\n') i++;
      continue;
    }
    if (c === '{' || c === '}') { tokens.push({ t: c }); i++; continue; }
    if (c === '[') {
      // condicional de plataforma, ex: [$WIN32]; ignorado
      while (i < n && text[i] !== ']') i++;
      i++;
      continue;
    }
    if (c === '"') {
      i++;
      let s = '';
      while (i < n && text[i] !== '"') {
        if (text[i] === '\\' && i + 1 < n) {
          const e = text[i + 1];
          if (e === 'n') s += '\n';
          else if (e === 't') s += '\t';
          else if (e === '\\') s += '\\';
          else if (e === '"') s += '"';
          else s += '\\' + e;
          i += 2;
          continue;
        }
        s += text[i++];
      }
      i++;
      tokens.push({ t: 's', v: s });
      continue;
    }
    let s = '';
    while (i < n && !/[\s{}"]/.test(text[i])) s += text[i++];
    tokens.push({ t: 's', v: s });
  }
  return tokens;
}

function parse(text) {
  const tokens = tokenize(String(text));
  let pos = 0;
  function parseObject() {
    const obj = {};
    while (pos < tokens.length) {
      const tk = tokens[pos];
      if (tk.t === '}') { pos++; return obj; }
      if (tk.t !== 's') { pos++; continue; }
      const key = tk.v;
      pos++;
      const next = tokens[pos];
      if (!next) break;
      if (next.t === '{') {
        pos++;
        obj[key] = parseObject();
      } else if (next.t === 's') {
        obj[key] = next.v;
        pos++;
      } else {
        pos++;
      }
    }
    return obj;
  }
  return parseObject();
}

/** Busca uma chave ignorando maiúsculas/minúsculas (a Steam alterna entre formatos). */
function get(obj, key) {
  if (!obj || typeof obj !== 'object') return undefined;
  if (key in obj) return obj[key];
  const lower = key.toLowerCase();
  for (const k of Object.keys(obj)) if (k.toLowerCase() === lower) return obj[k];
  return undefined;
}

module.exports = { parse, get };
