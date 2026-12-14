'use strict';

const { normalizeTitle: norm } = require('../covers');

const button = (label, type, value = '') => ({ label, type, value });
const screen = (label, value) => button(label, 'screen', value);
const format = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const space = (bytes) => bytes >= 1073741824 ? format(bytes / 1073741824) + ' GiB' : format(bytes / 1048576) + ' MiB';
const names = { steam: 'Steam', epic: 'Epic Games', gog: 'GOG', battlenet: 'Battle.net', xbox: 'Xbox', manual: 'Local', renpy: 'Ren’Py', rockstar: 'Rockstar' };
const pages = [
  ['perfil', 'Perfil', /perfil|avatar|foto|frase|senha|conta|usuario|moldura|insignia/],
  ['computador', 'Computador', /computador|hardware|processador|placa de video|armazenamento|discos?/],
  ['sons', 'Sons', /sons?|musica|audio|volume|trilha/],
  ['desempenho', 'Desempenho', /desempenho|modo jogo|fps|animacoes|efeitos/],
  ['personalizacao', 'Personalização', /personalizac\w*|aparencia|tema|cor|fonte|fundo|transparencia|prateleiras|visualizacao/],
  ['sobre', 'Sobre', /sobre|atualizac\w*|atualizar|versao/],
  ['geral', 'Geral', /geral|monitor|tela cheia|janela|configuracoes|configurar|windows|bandeja/],
  ['discover', 'Descobrir', /descobrir|descobertas/],
  ['library', 'Biblioteca', /biblioteca/],
];
function describeGame(g, store, running) {
  const p = store.playInfo(g), user = store.data.user[g.id] || {};
  const detail = [names[g.store] || g.store, running.includes(g.id) ? 'Jogando agora' : g.available === false ? 'Unidade desconectada' : 'Na biblioteca',
    user.favorite && 'Favorito', g.sizeBytes && !g.extra?.noGameFiles && (space(g.sizeBytes) + (g.sizePartial ? ' (parcial)' : '')),
    p.minutes < 60 ? p.minutes + ' min' : format(p.minutes / 60) + ' h', p.achievements && `${p.achievements.achieved}/${p.achievements.total} conquistas`,
    p.lastPlayed && 'Última partida em ' + new Date(p.lastPlayed).toLocaleDateString('pt-BR')].filter(Boolean);
  const actions = [button('Ver jogo', 'game', g.id)];
  if (g.launch?.target && g.available !== false && !running.includes(g.id)) actions.push(button('Jogar', 'play', g.id));
  actions.push(button('Editar artes', 'art', g.id));
  if (g.installPath && g.available !== false) actions.push(button('Medir pasta', 'size', g.id));
  return { text: `${g.title}\n${detail.join(' · ')}`, actions, prompts: [user.favorite ? 'Remover dos favoritos' : 'Favoritar', 'Ver sessões', 'Jogos parecidos', 'Relatar erro'] };
}

function libraryRequest(t, state, context, store, running, propose, version) {
  const user = store.data.user;
  const list = Object.values(store.data.games).filter((g) => !user[g.id]?.hidden);
  const describe = (g) => {
    state.game = g.id;
    return describeGame(g, store, running);
  };
  const show = (entries, heading, label = 'Abrir biblioteca', page = 'library') => ({
    text: entries.length ? `${heading} · ${entries.length}\n${entries.slice(0, 6).map((g) => g.title).join('  ·  ')}` : 'Não encontrei jogos visíveis nesse grupo, mortal.',
    actions: [...entries.slice(0, 5).map((g) => button(g.title, 'game', g.id)), screen(label, page)],
  });
  if (/^(?:quais |como |onde |mostrar |abrir )?(?:sao )?(?:os )?(?:jogos )?ocultos$/.test(t)) return {
    text: 'A lista de ocultos fica na Biblioteca. Vou deixar os nomes fora da conversa, mortal.', actions: [screen('Ver ocultos','hidden')] };
  if (/onde (?:esta|fica|encontro) (?:o )?meu jogo$/.test(t)) return {
    text: 'Diga “buscar na biblioteca” e o nome do jogo. Na página dele, o botão de pasta abre os arquivos locais.', actions: [screen('Biblioteca','library'), button('Procurar jogos','scan')] };
  if (/adicionar (um )?jogo|jogo manual|adicionar manualmente/.test(t)) return {
    text: 'Selecione o executável do jogo. Você pode ajustar o nome e os argumentos antes de salvar.', actions: [button('Adicionar jogo', 'add')] };
  if (/^(novidades|o que mudou|notas da versao)/.test(t)) return { text: `Você está usando Lua. ${version}.`, actions: [button('Ver novidades', 'notes')] };
  if (/\b(espaco livre|espaco em disco|quanto espaco|meus discos|meus hds|minhas unidades)\b/.test(t) && !/ocupa/.test(t)) {
    const lines = store.data.drives.filter((d) => d.size && Number.isFinite(d.free)).map((d, i) =>
      `${/^[a-z]:$/i.test(d.id) ? d.id : 'Unidade ' + (i + 1)} · ${space(d.free)} livres de ${space(d.size)}`);
    return { text: lines.length ? 'Na última varredura, mortal…\n' + lines.join('\n') : 'Preciso de uma varredura para conferir o armazenamento.', actions: [screen('Computador','computador'), button('Verificar unidades','scan')] };
  }
  if (/jogando agora|jogos abertos/.test(t)) return show(list.filter((g) => running.includes(g.id)), 'Jogando agora');
  if (/jogos maiores|maiores jogos|mais (pesados|espaco)|maior jogo/.test(t)) {
    const top = list.filter((g) => g.sizeBytes && !g.extra?.noGameFiles && g.available !== false).sort((a,b) => b.sizeBytes - a.sizeBytes);
    return { text: top.slice(0, 5).map((g) => `${g.title} · ${space(g.sizeBytes)}${g.sizePartial ? ' (parcial)' : ''}`).join('\n') || 'Ainda não tenho tamanhos para comparar.', actions: [screen('Armazenamento','computador')] };
  }
  if (/\b(favoritos|favoritados)\b/.test(t) && !/remov|tira|adicion|coloc|marc/.test(t)) return show(list.filter((g) => user[g.id]?.favorite), 'Seus favoritos', 'Ver favoritos', 'favorites');
  if (/ainda nao joguei|nunca joguei|nao jogados/.test(t)) return show(list.filter((g) => !store.playInfo(g).minutes && !user[g.id]?.lastLaunched && !store.playInfo(g).lastPlayed), 'Ainda sem partidas');
  if (/recentes|ultimos jogos|joguei por ultimo/.test(t)) {
    const last = (g) => Math.max(user[g.id]?.lastLaunched || 0, store.playInfo(g).lastPlayed || 0);
    return show(list.filter(last).sort((a,b) => last(b)-last(a)), 'Últimas partidas', 'Ver recentes', 'recent');
  }
  if (/meus jogos|instalados|na biblioteca|na minha biblioteca|jogos (?:eu )?(?:tenho|possuo)/.test(t)) {
    const origin = Object.keys(names).find((k) => t.includes(norm(names[k])) || t.split(' ').includes(k));
    if (origin) return show(list.filter((g) => g.store === origin), names[origin]);
    if (/^(?:quais |que )?jogos (?:eu )?(?:tenho|possuo)(?: instalados| na minha biblioteca)?$/.test(t)) return show(list, 'Sua biblioteca');
    if (/^(quais (sao )?|liste |listar |mostr[ae] |ver )?(os )?(meus jogos|jogos instalados)$/.test(t)) return show(list, 'Sua biblioteca');
  }
  if (/\b(insignias?|molduras?)\b/.test(t)) {
    const frames = t.includes('moldura');
    const rare = frames && /\braras?\b/.test(t);
    const all = frames ? store.frames().filter((x) => !rare || x.rarity === 'rara') : store.badges();
    const next = all.filter((x) => !x.unlocked).sort((a,b) => (b.progress ?? b.pct) - (a.progress ?? a.pct));
    const match = all.filter((x) => (' ' + t + ' ').includes(' ' + norm(x.name) + ' ')).sort((a,b) => b.name.length - a.name.length)[0];
    if (frames && match && match.unlocked && /^(?:usar?|equipar?|colocar?|trocar?|mudar?|ativar?|equipe|coloque|troque|mude|use)\b/.test(t)) {
      return propose(null, { frame: match.id }, 'Equipar a moldura ' + match.name);
    }
    const focus = match ? [match] : rare ? all : next.slice(0, 3);
    return { text: `${all.length - next.length} de ${all.length} ${frames ? 'molduras' : 'insígnias'} liberadas.\n` +
      focus.map((x) => `${x.name} · ${x.unlocked ? 'Liberada' : x.hint || x.desc + ' (' + x.pct + '%)'}`).join('\n'), actions: [screen('Personalizar perfil','perfil')] };
  }
  if (/^(?:buscar?|pesquisar?|procurar?|tipo|jogos? como|parecidos? com)\b/.test(t) && !/biblioteca|instalado|local/.test(t)) return null;
  const inText = list.filter((g) => norm(g.title) && (' ' + t + ' ').includes(' ' + norm(g.title) + ' ')).sort((a,b) => b.title.length - a.title.length);
  const explicit = inText[0];
  const localQuery = /(?:biblioteca|instalados?|local)\s+(.+)$/.exec(t)?.[1] ||
    /^(?:buscar?|pesquisar?|procurar?|encontrar?) (.+?) (?:na minha|na|da minha) biblioteca$/.exec(t)?.[1];
  if (localQuery && !explicit) {
    const results = list.filter((g) => norm(g.title).includes(localQuery));
    return results.length === 1 ? describe(results[0]) : show(results, 'Resultados locais');
  }
  if (!explicit && /^(?:abrir?|abra|ver|jogar|jogue|mostre|favoritar|favorita|editar artes de) /.test(t) && !/^(?:abrir?|abra|ver|jogar|jogue|mostre|favoritar|favorita) (?:jogo|sessoes|agora|esse|este|ele|jogos|perfil|meu|a |minha|configuracoes)/.test(t)) {
    const term = t.replace(/^(?:abrir?|abra|ver|jogar|jogue|mostre|favoritar|favorita|editar artes de) /, '');
    const candidates = list.filter((item) => norm(item.title).includes(term));
    if (candidates.length) return candidates.length > 1 ? show(candidates, 'Qual deles, mortal?') : describe(candidates[0]);
  }
  const g = explicit || list.find((x) => x.id === (state.game || context.gameId));
  if (g && /(?:definir|colocar|escolher|usar|marcar).*(?:jogo favorito|favorito do perfil)/.test(t) && (explicit || /esse jogo|este jogo/.test(t))) {
    return propose(null, { favoriteGameId: g.id }, 'Jogo favorito do perfil → ' + g.title);
  }
  if (g && /^(jogos parecidos|jogos como esse|mais como esse|parecidos)$/.test(t)) return { catalog: 'tipo ' + g.title };
  if (/\b(favorit[ae]r?|desfavorit[ae]r?|remover dos favoritos|tirar dos favoritos|adicionar aos favoritos|marcar como|marque como)\b/.test(t)) {
    if (!g || (!explicit && !/^(?:favorit[ae]r?|desfavorit[ae]r?|remover dos favoritos|tirar dos favoritos|adicionar aos favoritos|marc\w+ como \w+)(?: (?:esse|este|ele)(?: jogo)?)?$/.test(t)))
      return { text: 'De qual jogo, mortal? Diga, por exemplo, “favoritar Hades”.' };
    const status = { zerado: 'finished', jogando: 'playing', abandonado: 'abandoned', pausado: 'paused' };
    const word = Object.keys(status).find((k) => t.split(' ').includes(k));
    const favorite = !/desfavorit|remover|tirar/.test(t);
    if (!word && /como/.test(t)) return { text: 'Use jogando, pausado, zerado ou abandonado.' };
    state.game = g.id;
    return propose(g, word ? { status: status[word] } : { favorite }, word ? `Marcar ${g.title} como ${word}` : `${favorite ? 'Favoritar' : 'Remover dos favoritos'} · ${g.title}`);
  }
  if (g && (explicit || /\b(esse jogo|este jogo|desse jogo|dele|sessoes|quanto ocupa|editar artes|ver jogo|dados do jogo|jogar agora|tempo nele)\b/.test(t))) {
    if (/\bsessoes\b/.test(t)) {
      const stats = store.gameStats(g.id);
      return { text: `${g.title} · ${stats.daysPlayed} dia(s) de jogo registrados pela Lua. Sequência atual de ${stats.streak} dia(s), recorde de ${stats.bestStreak}.\nNos últimos 30 dias você jogou ${stats.days.reduce((n,d) => n+d.minutes,0)} min.`,
        actions: [button('Ver jogo','game',g.id)] };
    }
    return describe(g);
  }
  if (/jogo|minhas horas|piada|historia|o que voce|o que faz|deusa|quem e voce/.test(t) && !/onde|como |configur|modo jogo/.test(t)) return null;
  const page = pages.find(([, , pattern]) => new RegExp(`\\b(?:${pattern.source})\\b`).test(t));
  if (!page) return null;
  const [id, title] = page;
  const help = {
    geral: 'Ajuste a inicialização, a janela e a varredura de jogos.',
    perfil: 'Edite sua foto, frase, banner, jogo favorito e conta. Senhas são alteradas somente no Perfil.',
    computador: 'Confira processador, memória, placa de vídeo e unidades de armazenamento.',
    personalizacao: 'Ajuste tema, fonte, exibição e fundo. Posso testar uma nova combinação para você.',
    desempenho: 'Compare o uso do app ou escolha um perfil de desempenho.',
    sons: 'Ajuste a música e os efeitos separadamente. Os arquivos personalizados ficam em Sons.',
    sobre: `Você está usando Lua. ${version}. Confira as atualizações em Sobre.`,
    discover: 'Explore o catálogo offline e escolha seus gêneros.', library: 'Organize os jogos instalados, favoritos e ocultos.',
  };
  const prompts = { geral: ['Verificar problemas','Ativar varredura profunda'], personalizacao: ['Tema Eclipse','Fundo Aurora','Biblioteca em lista'],
    desempenho: ['Medir uso','Modo leve','Limitar a 60 FPS'], sons: ['Volume da música 25%','Desligar sons'], perfil: ['Minhas molduras','Minhas insígnias'] };
  return { text: help[id], actions: [screen(title, id)], prompts: prompts[id] };
}
module.exports = { describeGame, libraryRequest, button, screen, space };
