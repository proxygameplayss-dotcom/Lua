'use strict';

const { normalizeTitle } = require('./covers');

// Conversa local. Usa apenas jogos visíveis da conta e nunca executa ações.
function converse(input, turn, store) {
  const t = normalizeTitle(typeof input === 'string' ? input.slice(0, 160) : '').replace(/\bselene\b/g, '').trim();
  const reply = (text, game) => ({ text, items: [], ...(game ? { gameId: game.id, gameTitle: game.title } : {}) });
  const pick = (lines) => lines[(turn.line = ((turn.line ?? -1) + 1) % lines.length)];
  const games = () => Object.values(store.data.games || {}).filter((g) => !store.data.user?.[g.id]?.hidden && g.available !== false);
  const offer = (query, text) => { turn.offer = query; return reply(text); };
  if (!t && input) return reply('Chamou por mim, mortal? Peça uma piada ou uma indicação de jogo.');
  if (/^(como foi (o )?seu dia|o que esta fazendo|como voce esta hoje)/.test(t)) {
    return reply('Mantive as marés em ordem e posei para alguns telescópios. Um dia modesto para uma deusa. E o seu, mortal?');
  }
  if (/^(voce gosta de jogar|qual (e )?(o )?seu jogo favorito|o que voce joga)/.test(t)) {
    return offer('buscar Outer Wilds', 'Outer Wilds. Um sistema solar inteiro para admirar e só 22 minutos de cada vez. Quer que eu procure o jogo, mortal?');
  }
  if (/^(nao|agora nao|hoje nao)$/.test(t)) return reply('Como quiser, mortal. Continuarei aqui no alto, fazendo o céu parecer bonito.');
  const empty = 'Seu céu está vazio, mortal. Use “Procurar jogos” ou adicione um executável pelo botão +.';
  if (/^(buscar?|procurar?|pesquisar?|tipo|jogos? como)\b/.test(t)) return null;
  if (/^(oi+|ola|e ai|boa (noite|tarde)|bom dia|salve|tudo bem|como (vai|voce esta))(\b|$)/.test(t) && !/jog|indica|recomend/.test(t)) {
    return reply(pick(['Ah, mortal, chegou bem na hora. Eu estava admirando meu reflexo em todos os oceanos. O que vamos jogar?',
      'Saudações, mortal. Meu brilho está impecável. E o seu dia, como foi?', 'Olha quem voltou à minha órbita. Quer uma piada ou uma recomendação, mortal?']));
  }
  if (/\b(quem (e voce|voce e|te criou)|seu nome|deusa|fale de voce)\b/.test(t)) return reply('Selene, deusa da Lua. Governo as marés, ilumino a noite e ainda encontro tempo para organizar sua diversão. Impressionante, eu sei.');
  if (/\b(piada|engracad[oa]|me faca rir|outra piada)\b/.test(t) || (t === 'outra' && turn.topic === 'joke')) {
    turn.topic = 'joke';
    return reply(pick(['Por que nunca perco uma partida à noite? Porque até o céu me dá espaço, mortal.',
      'O Sol me chamou para jogar em dupla. Recusei. Ele insiste em roubar a cena toda manhã.',
      'Perguntaram se uso modo escuro. Mortal, eu inventei o modo escuro.']));
  }
  if (/\b(triste|cansad[oa]|dia ruim|foi ruim|foi dificil|mal hoje|ansios[oa])\b/.test(t)) return offer('jogo casual', 'Até eu tenho fases, mortal. Pode descansar sem precisar ganhar nada hoje. Quer uma sugestão de jogo tranquilo?');
  if (/^(foi bom|foi otimo|estou bem|to bem|muito bem|sim estou bem)/.test(t)) return offer('recomenda um jogo', 'Excelente. Até um mortal merece um dia à altura do meu esplendor. Que tal um jogo novo?');
  if (/\b(linda|maravilhosa|perfeita|melhor deusa|te amo)\b/.test(t)) return reply('Seu bom gosto finalmente alcançou as estrelas, mortal. Aceito a homenagem.');
  if (/^(obrigad[oa]|valeu|tchau|ate logo|adeus)\b/.test(t)) return reply('Vá brilhar, mortal. Só um pouquinho menos do que eu.');
  if (/^(ajuda|o que (voce )?(faz|sabe|pode fazer)|como funciona)/.test(t)) return reply('Peça “meu mais jogado”, “escolha da minha biblioteca”, “RPG cooperativo” ou “buscar Hades”. Também conto piadas, por pura generosidade divina.');
  if (/\b(molduras?|insignias?|personalizar perfil)\b/.test(t)) return reply('Abra Configurações → Perfil. Nas molduras, cada raridade mostra o que falta desbloquear. Para criar sua joia, selecione a insígnia única.');
  if (/^(qual |mostre |me diga |quanto |quantos |meu |minha |tempo |horas |mais |como |resumo)/.test(t) && /\b(mais jogad[oa]|horas|tempo de jogo|estatisticas|quantos jogos|meu perfil|meu favorito)\b/.test(t)) {
    const list = games();
    if (!list.length) return reply(empty);
    const ranked = list.map((g) => ({ g, minutes: store.playInfo(g).minutes || 0 })).sort((a,b) => b.minutes - a.minutes);
    const hours = (m) => (m / 60).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    if (t.includes('favorito')) {
      const fav = list.find((g) => g.id === store.profile?.().favoriteGameId);
      return fav ? reply(`Seu escolhido é ${fav.title}, mortal. A concorrência era forte.`, fav) : reply('Escolha um jogo favorito em Configurações → Perfil, mortal.');
    }
    const total = ranked.reduce((n, x) => n + x.minutes, 0);
    const count = list.length === 1 ? '1 jogo disponível' : `${list.length} jogos disponíveis`;
    if (!total) return reply(`Vejo ${count} e nenhuma hora registrada. Até a eternidade começa no primeiro minuto, mortal.`);
    return reply(`Vejo ${count} e ${hours(total)} h registradas. ${ranked[0].g.title} reina com ${hours(ranked[0].minutes)} h. Por enquanto, mortal.`, ranked[0].g);
  }
  if (/\b(minha biblioteca|meus jogos|sorteie|sorteia|jogo instalado|escolha por mim)\b/.test(t) || (turn.topic === 'local' && /^(outr[oa]|mais um|mais opcoes)$/.test(t))) {
    const list = games();
    if (!list.length) return reply(empty);
    const options = list.filter((g) => g.id !== turn.lastGame);
    const pool = options.length ? options : list;
    const game = pool[Math.floor(Math.random() * pool.length)];
    turn.lastGame = game.id;
    turn.topic = 'local';
    return reply(`Minha escolha é ${game.title}. Já está na sua biblioteca, mortal. Até o destino gosta de praticidade.`, game);
  }
  return null;
}

module.exports = { converse };
