'use strict';

const { normalizeTitle } = require('./covers');

// O diálogo interpreta pedidos de jogos no PC. Só filtros e títulos de busca
// explícitos saem deste módulo para as consultas às lojas.
const aliases = {
  fazenda: ['fazenda', 'fazendinha', 'farming', 'vida no campo'],
  cooperativo: ['coop', 'co op', 'cooperativos', 'cooperacao', 'com amigos', 'a dois', 'para dois'],
  multijogador: ['multiplayer', 'online', 'mmo'],
  tiro: ['fps', 'shooter'], narrativa: ['historia', 'narrativa'],
  terror: ['horror', 'assustador'], casual: ['relaxante', 'relaxar', 'tranquilo', 'cozy'],
  estrategia: ['rts', 'por turnos'], rpg: ['rpgs', 'jrpg'],
  roguelike: ['roguelite'], esportes: ['esporte', 'futebol'], indie: ['indies'],
};

function interpret(input, genres, previous) {
  const raw = typeof input === 'string' ? input.trim().slice(0, 160) : '';
  const text = normalizeTitle(raw);
  const has = (term) => (` ${text} `).includes(` ${term} `);
  const title = raw.match(/^(?:buscar?|procurar?|pesquisar?|encontrar?)(?:\s+(?:o jogo|por))?\s+(.+)$/i);
  const like = raw.match(/\b(?:parecid[oa]s? com|similar(?:es)? a|tipo|jogos? como|algo como)\s+(.+)$/i);
  const clean = (s) => s.replace(/^["“]|["”?!]+$/g, '').trim().slice(0, 80);
  if (like && normalizeTitle(like[1])) return { similar: clean(like[1]) };
  const found = genres.filter((g) => [normalizeTitle(g.name), ...(aliases[g.id] || [])].some(has)).map((g) => g.id);
  const free = /\b(gratis|gratuit[oa]s?|de graca|free|sem pagar)\b/.test(text);
  const sale = /\b(promocao|desconto|oferta|ofertas)\b/.test(text);
  const store = ['steam', 'epic', 'gog', 'battlenet'].find((s) => has(s)) || (has('battle net') ? 'battlenet' : '');
  const quoted = raw.match(/["“]([^"”]+)["”]/);
  if ((quoted && normalizeTitle(quoted[1])) || (title && normalizeTitle(title[1]) && !/^(jogos?|um jogo|algo)\b/i.test(title[1]) && !found.length && !free && !sale && !store)) {
    return { title: clean((quoted || title)[1]) };
  }
  if (/^(oi|ola|e ai|bom dia|boa noite|boa tarde|tudo bem|como vai|como voce esta)( lua)?( tudo bem)?$/.test(text)) return { reply: 'Oi! Quer algo novo ou prefere um jogo parecido com algum favorito? Diga “tipo Stardew Valley” ou escolha um gênero.' };
  if (/^(valeu|obrigad[oa]|brigad[oa])\b/.test(text)) return { reply: 'Bom jogo! Quando quiser outra seleção, peça “mais opções”.' };
  if (/^(por que|porque|explique|explica|como escolheu)/.test(text)) return { explain: true };
  const more = /^(mais|outros?|outras?|mostre mais|ver mais|proximos)( jogos| opcoes| sugestoes)?$/.test(text);
  const refine = previous && (more || /^(e |so |apenas |tambem |mas |da |na |com |ate |pode ser )/.test(text) ||
    (!found.length && (free || sale || store)));
  const budget = raw.match(/\bat[eé]\s*(?:r\$\s*)?(\d{1,5}(?:[,.]\d{1,2})?)\b/i);
  if (!found.length && !free && !sale && !store && !budget && !more &&
      !/\b(recomend[ae]|indica|indique|sugira|sugestoes|sugestao|jogar|jogo|jogos|surpreenda|pagos|pago)\b/.test(text)) {
    return { reply: 'Posso procurar jogos por estilo, loja ou preço. Para buscar pelo nome, use “Buscar” seguido do título ou escolha o modo Título.' };
  }
  const q = refine ? { ...previous } : {};
  if (found.length) q.genres = [...new Set([...(refine ? q.genres || [] : []), ...found])];
  if (store) q.store = store;
  if (free) q.free = true;
  if (has('pagos')) q.free = false;
  if (has('pode ser pago')) delete q.free;
  if (sale) q.sale = true;
  if (budget) q.max = Number(budget[1].replace(',', '.'));
  return { ...q, more };
}

function matches(item, q) {
  if (q.store && item.store !== q.store) return false;
  if (item.store === 'epic' && (!item.freeNow || (item.freeUntil && item.freeUntil < Date.now()))) return false;
  if (q.free && !item.free) return false;
  if (q.free === false && (item.free || !item.price)) return false;
  if (q.sale && !(item.discount > 0)) return false;
  if (q.max != null && !item.free) {
    const price = (item.price || '').match(/R\$\s*([\d.]+(?:,\d+)?)/);
    const amount = price && Number(price[1].replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(amount) || amount > q.max) return false;
  }
  const name = normalizeTitle(item.title);
  if (q.title && !name.includes(normalizeTitle(q.title))) return false;
  if (q.similar && (name === normalizeTitle(q.similar) || !item.genres.includes(q.related[0]))) return false;
  return (q.genres || []).every((id) => item.genres.includes(id));
}

module.exports = { interpret, matches };
