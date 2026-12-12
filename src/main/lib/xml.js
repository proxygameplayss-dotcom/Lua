'use strict';

/** Utilitários mínimos para ler atributos de manifestos XML (MicrosoftGame.config, AppxManifest.xml). */
function decodeEntities(s) {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, '&');
}

/** Retorna os atributos da primeira tag com o nome dado (ignorando namespace). */
function tagAttributes(xml, tag) {
  const re = new RegExp(`<(?:[\\w-]+:)?${tag}\\b([^>]*)>`, 'i');
  const m = re.exec(xml);
  if (!m) return null;
  return attrs(m[1]);
}

function allTagAttributes(xml, tag) {
  const re = new RegExp(`<(?:[\\w-]+:)?${tag}\\b([^>]*)>`, 'gi');
  const out = [];
  let m;
  while ((m = re.exec(xml))) out.push(attrs(m[1]));
  return out;
}

function attrs(s) {
  const out = {};
  const re = /([\w:.-]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = re.exec(s))) out[m[1]] = decodeEntities(m[3] !== undefined ? m[3] : m[4]);
  return out;
}

function tagText(xml, tag) {
  const re = new RegExp(`<(?:[\\w-]+:)?${tag}\\b[^>]*>([\\s\\S]*?)</(?:[\\w-]+:)?${tag}>`, 'i');
  const m = re.exec(xml);
  return m ? decodeEntities(m[1].trim()) : null;
}

module.exports = { tagAttributes, allTagAttributes, tagText };
