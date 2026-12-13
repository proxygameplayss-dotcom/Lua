'use strict';

const schema = require('../settings');
const { normalizeTitle: norm } = require('../covers');

const choices = [
  ['theme', 'tema', schema.THEMES],
  ['skyFx', 'fundo|ceu do app', { 'ceu estrelado': 'ceu', aurora: 'aurora', constelacoes: 'constelacoes', calmo: 'calmo' }],
  ['moonPhase', 'fase|fase da lua', schema.MOON_PHASES],
  ['font', 'fonte|tipografia', schema.FONTS],
  ['libView', 'vista|modo|biblioteca|visualizacao|exibicao', { posteres: 'posters', banners: 'banners', coluna: 'column',
    detalhes: 'details', lista: 'list', prateleiras: 'shelves', mosaico: 'mosaic', cartoes: 'tiles', 'linha do tempo': 'timeline', icones: 'icons' }],
  ['perfPreset', 'perfil|modo|desempenho|mais', ['leve', 'equilibrado', 'cinematico']],
  ['windowMode', 'janela|modo|tela', { 'tela cheia': 'fullscreen', 'sem bordas': 'borderless', normal: 'normal', 'modo janela': 'normal' }],
  ['musicTrack', 'musica|trilha', schema.MUSIC],
  ['soundPack', 'pacote|sons|som', schema.PACKS],
  ['gameBg', 'fundo do jogo', { arte: 'art', cor: 'color', video: 'video', automatico: 'auto' }],
];
const switches = [
  ['fxAnim', 'animacoes|animacao'], ['fxBlur', 'desfoque'], ['fxVideo', 'videos'], ['fxDynBg', 'fundo dinamico'],
  ['smoothScroll', 'rolagem suave'], ['gameQuiet', 'modo jogo|modo silencioso'], ['sounds', 'sons|efeitos sonoros|som'],
  ['music', 'musica|trilha sonora'], ['deepDriveScan', 'varredura profunda'], ['watchDrives', 'deteccao de discos'],
  ['scanOnStartup', 'varredura ao (?:abrir|iniciar)'], ['autoUpdate', 'atualizacoes automaticas'],
  ['closeToTray', 'bandeja'], ['startWithWindows', 'iniciar com o windows'], ['libCaption', 'legendas'],
  ['libHero', 'destaque da biblioteca'], ['libStoreBadge', 'selos das lojas'],
];
const numbers = [
  ['uiFps', 'fps'], ['libColumns', 'colunas'], ['libCoverSize', 'tamanho das capas'],
  ['transparency', 'transparencia'], ['shadows', 'sombras'], ['spacing', 'espacamento'], ['radius', 'bordas'],
  ['blur', 'desfoque'], ['musicVolume', 'volume da musica|volume da trilha|musica'], ['sfxVolume', 'volume|efeitos|sons'],
];
const has = (t, words) => new RegExp(`\\b(?:${words})\\b`).test(t);
const labels = { musicVolume: 'volume da música', sfxVolume: 'volume dos efeitos', uiFps: 'limite de FPS',
  transparency: 'transparência', spacing: 'espaçamento', scanOnStartup: 'varredura ao abrir', music: 'música',
  musicTrack: 'trilha e música', soundPack: 'pacote de sons', watchDrives: 'detecção de discos',
  autoUpdate: 'atualizações automáticas', fxAnim: 'animações', fxVideo: 'vídeos', libView: 'biblioteca' };
const label = (key) => labels[key] || [...choices, ...numbers, ...switches].find(([k]) => k === key)?.[1].split('|')[0] || key;

// Apenas chaves conhecidas. O texto livre e as respostas de modelos nunca são patches.
function settingRequest(raw, current) {
  const t = norm(raw);
  if (has(t, 'como|onde|nao|por que|problema|erro|bug')) return null;
  const patch = {};
  const descriptions = [];
  for (const clause of t.split(/\s+(?:e|depois|tambem)\s+/)) {
    const digit = clause.match(/\b\d{1,5}\b/);
    const numeric = digit && numbers.find(([, terms]) => has(clause, terms));
    if (numeric) {
      const key = numeric[0];
      const value = Number(digit[0]);
      const spec = schema.SCHEMA[key];
      if (schema.clean(key, value) !== value) {
        const range = spec.values ? spec.values.join(', ') : `${spec.min} a ${spec.max}`;
        return { error: `Para ${label(key)}, escolha entre ${range}, mortal.` };
      }
      patch[key] = value;
      descriptions.push(`${label(key)} → ${value}`);
      continue;
    }
    let matched = false;
    for (const [key, terms, values] of choices) {
      if (!has(clause, terms)) continue;
      const options = Array.isArray(values) ? values.map((v) => [v,v]) : Object.entries(values);
      const pair = options.find(([name]) => has(clause, name));
      if (!pair) continue;
      patch[key] = pair[1];
      if (key === 'musicTrack') patch.music = true;
      const title = key === 'perfPreset' ? 'desempenho' : label(key);
      descriptions.push(`${title} → ${pair[0][0].toUpperCase() + pair[0].slice(1)}`);
      matched = true;
      break;
    }
    if (matched) continue;
    const toggle = switches.find(([, terms]) => has(clause, terms));
    if (!toggle) continue;
    const off = has(clause, 'sem|desliga[r]?|desligue|desativ[ae]r?|silenci[ae]r?|mut[ae]r?|tir[ae]r?|desligad[oa]s?');
    const on = has(clause, 'lig[au]e?r?|ativ[ae]r?|habilit[ae]r?|ligad[oa]s?');
    if (!on && !off) continue;
    patch[toggle[0]] = !off;
    descriptions.push(`${label(toggle[0])} → ${off ? 'desligar' : 'ligar'}`);
  }
  if (!Object.keys(patch).length) return null;
  if (patch.perfPreset && Object.keys(patch).some((k) => k in schema.PERF_PRESETS.leve)) {
    return { error: 'O perfil de desempenho já ajusta os efeitos e os FPS. Escolha o perfil primeiro e ajuste os detalhes depois.' };
  }
  const next = schema.merge(current, patch);
  const keys = Object.keys(patch);
  // Aplicar ou desfazer um preset também altera as opções que já coincidiam.
  if (keys.some((k) => k === 'perfPreset' || k in schema.PERF_PRESETS.leve)) {
    keys.push(...Object.keys(schema.PERF_PRESETS.leve), 'perfPreset');
  }
  const pick = (s) => Object.fromEntries(keys.map((k) => [k, s[k]]));
  return { before: pick(current), after: pick(next), description: descriptions.map((line) => line[0].toUpperCase() + line.slice(1)).join(' · ') };
}
module.exports = { settingRequest };
