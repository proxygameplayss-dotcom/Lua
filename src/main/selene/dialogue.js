'use strict';
const { normalizeTitle: norm } = require('../covers');

// Classificação local por vizinhos mais próximos. Trigramas de caracteres
// toleram erros de digitação. A ponderação IDF reduz o peso de termos comuns.
const examples = {
  bored: ['estou entediado', 'que tedio', 'to sem nada pra fazer', 'me distrai', 'vamos brincar', 'estou no tedio'],
  chat: ['vamos conversar', 'quero conversar', 'gostaria de conversar um pouco', 'podemos conversar', 'quero dialogar', 'bater um papo', 'quero conversar com voce', 'vamos bater papo', 'puxa um assunto', 'fale comigo', 'quero desabafar'],
  mood: ['estou feliz', 'meu dia foi maravilhoso', 'hoje foi muito bom', 'estou animado', 'consegui passar de fase', 'zerei o jogo'],
  tired: ['estou esgotado', 'to triste', 'dia pessimo', 'perdi de novo', 'to frustrado', 'preciso descansar', 'quero um conselho'],
  story: ['conte uma historia', 'outra historia', 'me conta uma historia', 'invente uma historia', 'conta um conto', 'historinha'],
  fact: ['me conte uma curiosidade', 'fale sobre a lua', 'conte algo sobre o espaco', 'curiosidade lunar', 'me ensine algo'],
  quiz: ['quiz', 'quero um desafio', 'faca uma pergunta', 'me desafie', 'jogar quiz', 'charada', 'adivinha'],
  ego: ['voce se acha', 'voce e muito convencida', 'por que sou mortal', 'porque me chama de mortal', 'sua arrogante', 'voce se acha superior'],
  joke: ['me conta uma piada', 'outra piada', 'conte uma piada', 'piada', 'me faz rir', 'diga algo engracado'],
  hello: ['oi tudo bem', 'oie', 'oiii', 'eai', 'fala comigo selene', 'como foi seu dia', 'como vai voce'],
};
function vector(text) {
  const parts = new Set();
  for (const word of norm(text).split(' ').filter((x) => x.length > 1)) {
    const w = '^' + word + '$';
    parts.add(w);
    for (let i = 0; i <= w.length - 3; i++) parts.add(w.slice(i, i + 3));
  }
  return [...parts];
}
const rows = Object.entries(examples).flatMap(([intent, phrases]) => phrases.map((p) => ({ intent, keys: vector(p) })));
const freq = new Map();
for (const row of rows) for (const k of row.keys) freq.set(k, (freq.get(k) || 0) + 1);
const weight = (k) => Math.log(1 + rows.length / (freq.get(k) || 1));
const total = (keys) => keys.reduce((s, k) => s + weight(k), 0);
for (const row of rows) row.total = total(row.keys);
function classify(text) {
  const keys = vector(text);
  const length = total(keys);
  if (!length) return null;
  const set = new Set(keys);
  let best = .57, result = null;
  for (const row of rows) {
    const score = total(row.keys.filter((k) => set.has(k))) / Math.sqrt(length * row.total);
    if (score > best) { best = score; result = row.intent; }
  }
  return result;
}
const riddles = [
  ['Quanto mais você tira de mim, maior eu fico. O que sou?', 'buraco'],
  ['Tenho cidades sem casas e rios sem água. O que sou?', 'mapa'],
  ['Tenho teclas, espaço e uma entrada, mas ninguém mora em mim. Quem sou?', 'teclado'],
];
function casual(text, state) {
  const t = norm(text);
  const say = (text, prompts) => ({ text, prompts });
  const choose = (lines) => lines[(state.index = (state.index ?? -1) + 1) % lines.length];
  if (state.riddle) {
    const key = state.riddle;
    state.riddle = null;
    return say(t.split(' ').includes(key) ? 'Acertou, mortal! Estou quase impressionada.' : `Era “${key}”. Guarde essa para desafiar outro mortal.`, ['Outra charada', 'Conte uma história']);
  }
  if (state.story && /^(continua|continue|e depois|o que aconteceu depois)$/.test(t)) {
    state.story = false;
    return say('Quando a última estrela voltou, o céu acendeu. O ladrão? Um vaga-lume que queria impressionar sua amada. Emprestei meu brilho por uma noite. Sou muito generosa, eu sei.');
  }
  const intent = classify(t);
  if (state.listening && !intent && t.length > 4) {
    state.listening = false;
    return say('Estou ouvindo, mortal. Às vezes até eu preciso de uma noite inteira para mudar de fase. Quer descansar a cabeça com uma história ou prefere um jogo?', ['Conte uma história', 'Escolha da minha biblioteca']);
  }
  state.listening = false;
  switch (intent) {
    case 'bored': return say('Tédio na minha presença? Que ousadia, mortal. Escolha seu desafio.', ['Charada', 'Escolha da minha biblioteca', 'Conte uma piada']);
    case 'chat':
      state.listening = true;
      return say('Concedo uma audiência particular, mortal. O que ocupou sua cabeça hoje?', ['Dia péssimo', 'Zerei o jogo', 'Conte uma história']);
    case 'mood': state.listening = true; return say('Um triunfo digno da minha luz! Conte, mortal, qual foi a melhor parte?');
    case 'tired': return say('Pausa concedida, mortal. Até uma deusa tem fases. Você prefere falar sobre isso ou se distrair?', ['Quero desabafar', 'Uma charada', 'Jogo casual']);
    case 'story':
      state.story = true;
      return say(choose(['Uma noite, as estrelas começaram a sumir. Segui um fio de luz até um pote de vidro no jardim de um mortal. Lá dentro, alguém ensaiava uma declaração de amor…',
        'O céu amanheceu sem estrelas. Encontrei a constelação inteira num quintal, organizada em forma de coração. Evidentemente havia um romântico por trás do roubo…']), ['Continue', 'Outra história']);
    case 'fact': return say(choose(['A Lua leva aproximadamente o mesmo tempo para girar em torno de si e para dar uma volta na Terra. Por isso você sempre vê quase o mesmo lado. Escolhi meu melhor ângulo.',
      'O luar é luz do Sol refletida. Ele cuida da iluminação e eu levo o crédito. Uma divisão de trabalho impecável, mortal.']), ['Curiosidade lunar', 'Charada']);
    case 'quiz': {
      const [question, answer] = choose(riddles);
      state.riddle = answer;
      return say(`Teste de sabedoria, mortal. ${question}`, ['Desisto']);
    }
    case 'ego': return say('Convencida? Eu movo oceanos sem sair do lugar, mortal. Chamo isso de currículo.');
    case 'hello': return say('Meu céu está em ordem, mortal. Como foi seu dia?', ['Dia péssimo', 'Estou feliz']);
    case 'joke': return say('Um eclipse é só o meu jeito de pedir que o Sol pare de atrapalhar a apresentação, mortal.');
    default: return null;
  }
}
module.exports = { classify, casual };
