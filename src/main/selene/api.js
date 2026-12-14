'use strict';

const { randomUUID } = require('node:crypto');
const { normalizeTitle: norm } = require('../covers');
const { converse } = require('../selene');
const { GENRES, createDiscover } = require('../discover');
const { interpret } = require('../conversation');
const { settingRequest } = require('./settings');
const { checkFiles, inspect, advice, reportStep, sanitize, events } = require('./diagnostics');
const { describeGame, libraryRequest, button, screen, space } = require('./library');
const { scanRequest, runLibraryScan, guidance } = require('./requests');
const { casual, classify } = require('./dialogue');

const home = ['Escolha da minha biblioteca', 'Configurar o app', 'Verificar problemas', 'Vamos conversar'];
const cancel = /^(cancelar?|cancele|parar|sair|esquece|deixa pra la|nao)$/;
const yes = /^(sim|confirmo|confirmar|aplicar|pode ser|quero|manda|claro|aceito)$/;
const report = /^(?:quero |preciso |como )?(?:reportar|relatar|registrar|informar|relato de|relate|reporta|encontrei|achei)?\s*(?:um |uma )?(?:bug|erro|falha|problema)s?\b/;

function createSelene({ store, scan, version, measure, running = () => [], update = () => null,
  inference, writeSettings = (patch) => store.setSettings(patch), onGame = () => {} }) {
  // A conversa usa somente a instância sem transporte de rede.
  const discover = createDiscover({ store });
  let state;
  function clear() {
    state?.controller.abort();
    discover.clearChat();
    state = { owner: store.data.session, controller: new AbortController(), history: [], recent: [], pending: null };
  }
  function session() {
    if (!state || state.owner !== store.data.session) clear();
    if (store.needsLogin()) throw Error('Entre na sua conta antes de abrir a Selene.');
    return state;
  }
  function record(code) {
    if (!store.needsLogin() && Object.hasOwn(events, code)) {
      const s = session();
      s.recent.push(code);
      s.recent = s.recent.slice(-8);
    }
  }
  function propose(s, before, after, description, gameId, undo = false) {
    if (Object.keys(after).every((k) => before[k] === after[k])) return { text: 'Já está assim, mortal. Nenhum ajuste necessário.' };
    const token = randomUUID();
    s.pending = { token, before, after, description, gameId, undo };
    return { text: undo ? `Feito, mortal. ${description}.` : `${description}.\n${gameId === '@profile' ? 'Quer aplicar ao seu perfil?' : gameId ? 'Quer mudar isso na biblioteca?' : 'Este ajuste vale para todo o aplicativo. Posso aplicar?'}`,
      actions: [button(undo ? 'Desfazer' : 'Aplicar', 'confirm', token), ...(undo ? [] : [button('Cancelar','cancel',token)])], prompts: [] };
  }
  function values(id) {
    if (id === '@profile') return store.profile();
    if (!id) return store.data.settings;
    if (!Object.hasOwn(store.data.games, id) || store.data.user[id]?.hidden) return null;
    const u = store.data.user[id] || {};
    return { favorite: !!u.favorite, status: u.status || '' };
  }
  function decide(token, apply) {
    const s = session();
    const p = s.pending;
    if (!p || p.token !== token) return { text: 'Essa proposta expirou. Peça o ajuste novamente.' };
    s.pending = null;
    if (apply !== true) return { text: 'Cancelei, mortal. Tudo como estava.' };
    const current = values(p.gameId);
    if (!current || Object.keys(p.before).some((k) => current[k] !== p.before[k])) return { text: 'Algo mudou desde a proposta. Confira o valor atual e faça o pedido novamente.' };
    if (p.gameId === '@profile') {
      const id = p.after.favoriteGameId;
      if (id && (!store.data.games[id] || store.data.user[id]?.hidden)) return { text: 'Este jogo não está mais disponível.' };
      store.setProfile(p.after);
    }
    else if (p.gameId) { store.setUserFlag(p.gameId, p.after); onGame(); }
    else writeSettings(p.after);
    const reply = p.undo ? { text: 'Desfiz o ajuste. Voltamos ao estado anterior, mortal.' }
      : propose(s, p.after, p.before, p.description, p.gameId, true);
    if (p.gameId === '@profile') reply.refreshProfile = true;
    return reply;
  }
  async function respond(s, raw, mode, ctx) {
    const text = raw.replace(/^\s*selene[\s,!:.-]+/i, '').trim();
    const t = norm(text).replace(/^(?:(?:por favor|por gentileza|voce poderia|voce pode|sera que voce pode|poderia|pode|quero que voce|oi selene|selene) )+/, '').replace(/ por favor$/, '');
    const generate = async () => {
      try {
        s.topic = 'dialogue';
        const answer = await inference.reply(text, s.history, s.controller.signal, s.nickname);
        return { text: answer, model: 'Qwen3-1.7B' };
      } catch {
        return { text: 'Não consegui gerar uma resposta neste computador. Tente uma pergunta mais curta. Se persistir, confira a memória disponível e reinstale a versão completa da Lua. Os comandos locais continuam ativos.', prompts: ['Medir uso','Relatar erro','Iniciar varredura'] };
      }
    };
    const issue = () => {
      const result = inspect(store, update(), s.recent);
      if (s.lastScan === store.data.scannedAt && s.files) result.findings.push(...s.files);
      return result;
    };
    const catalog = async (query, kind) => {
      const name = kind === 'title' ? query : interpret(query, GENRES).title;
      if (name && norm(name)) {
        const visible = Object.values(store.data.games).filter((g) => !store.data.user[g.id]?.hidden);
        const found = visible.filter((g) => norm(g.title).includes(norm(name)));
        const game = found.find((g) => norm(g.title) === norm(name)) || (found.length === 1 && found[0]);
        if (game) {
          s.game = game.id;
          return describeGame(game, store, running());
        }
        if (found.length) return { text: 'Qual deles, mortal?', actions: found.slice(0, 6).map((g) => button(g.title, 'game', g.id)) };
      }
      s.topic = 'catalog';
      const result = await discover.chat(query, kind);
      if (result.gameId) s.game = result.gameId;
      return result;
    };
    if (s.report && (t === 'cancelar' || t === 'cancelar relato' || t === 'cancelar erro' || t === 'cancele')) { s.report = null; return { text: 'Apaguei o rascunho, mortal.' }; }
    if (s.report || mode === 'report' || (mode !== 'title' && report.test(t))) {
      s.pending = null;
      const result = reportStep(s, text, { screen: ctx.screen, start: mode === 'report' }, issue(), version);
      if (s.report) return { ...result, reporting: true, prompts: ['Cancelar relato'] };
      return { ...result, prompts: ['Verificar problemas', 'Configurar o app'] };
    }
    const casualMode = mode === 'casual';
    if (casualMode) mode = 'chat';
    if (!s.pending?.undo && (mode !== 'chat' || (!yes.test(t) && !cancel.test(t)))) s.pending = null;
    if (mode !== 'title' && /^(?:como|onde) (?:posso )?(?:trocar|mudar|alterar|mudo|troco|altero) (?:a |minha |a minha )?senha$/.test(t)) return guidance(t);
    if (sanitize(raw) !== raw && /\[(?:dado|caminho|link|e-mail) removido\]/.test(sanitize(raw))) {
      return { text: 'Percebi um possível dado pessoal. Reformule sem senhas, links ou caminhos, mortal. Para investigar, use “Relatar erro”.' };
    }
    if (mode === 'title') return catalog(raw.slice(0,80), 'title');
    if (/^(?:qual (?:e |foi )?|mostr[ae] |ver |quando foi )?(?:[oa] )?(?:resultado (?:da |de ))?(?:ultima )?varredura(?: anterior)?$/.test(t) && t !== 'varredura') {
      const when = store.data.scannedAt;
      return { text: when ? `Última varredura em ${new Date(when).toLocaleString('pt-BR')}. ${issue().summary}.` : 'Ainda não há uma varredura registrada.', actions: [button('Iniciar varredura','scan')] };
    }
    if (mode === 'scan' || scanRequest(t)) {
      s.files = null;
      s.offer = '';
      return runLibraryScan(store, scan);
    }
    if (/\b(nao|sem|pare|cancel\w*)\b.*\b(varredura|escane\w*|varrer|procurar jogos)\b/.test(t) && !/funciona|consigo|encontra|detecta|inicia/.test(t)) {
      return { text: 'Não iniciei outra varredura. Uma busca que já estava em andamento pode terminar normalmente.' };
    }
    const guide = guidance(t);
    if (guide) {
      s.history.push({ role: 'user', content: text }, { role: 'assistant', content: guide.text });
      s.history = s.history.slice(-4);
      s.topic = 'dialogue';
      return guide;
    }
    if ((s.topic === 'catalog' && /^(por que|porque|como escolheu|explique|mais opcoes|mais jogos)$/.test(t)) || t === 'so gratis') return catalog(text);
    const nickname = /^(?:me cham[ae] de|pode me chamar de|meu nome [eé])\s+([\p{L}\d _-]{1,24})[.!]?$/iu.exec(text);
    if (nickname) {
      s.nickname = nickname[1].trim();
      return { text: `Combinado, ${s.nickname}. Enquanto conversamos, esse será seu título na minha corte, mortal.` };
    }
    if (/^(quem sou eu|qual (?:e )?(?:o )?meu nome|como me chamo|lembra (?:do )?meu nome)$/.test(t)) {
      const name = s.nickname || store.profile().name;
      return { text: name ? `${name}, mortal. Minha memória está à altura da minha coroa.` : 'Ainda não sei. Diga “me chame de” e seu nome.' };
    }
    if (/^(?:busque|procure|pesquise|encontre|buscar?|procurar?|pesquisar?|encontrar?) /.test(t) && !/biblioteca|instalado|local|bugs?|problemas|erros?/.test(t))
      return catalog(/^(?:buscar?|procurar?|pesquisar?|encontrar?) /i.test(text) ? text : t.replace(/^\w+ /, 'buscar '));
    if (mode === 'chat' && s.pending && (cancel.test(t) || (!s.pending.undo && yes.test(t)) || (s.pending.undo && t === 'desfazer'))) {
      return decide(s.pending.token, !cancel.test(t));
    }
    if (s.offer && yes.test(t) && mode === 'chat') { const q = s.offer; s.offer = ''; return catalog(q); }
    s.offer = '';
    if (/^(ajuda|o que (voce )?(faz|sabe|pode fazer)|habilidades|comandos|qual (e )?(a )?sua funcao|como funciona(?: a selene| o app| a lua)?)$/.test(t)) return {
      text: 'Cuido de jogos, perfil, som, aparência e desempenho. Também investigo erros. Experimente “buscar Hades”, “modo leve”, “meus favoritos” ou “relatar erro”. E sim, mortal, tenho tempo para uma piada.', prompts: home };
    if (/^(configurar( o app)?|ajustes|configuracoes|personalizar o app)$/.test(t)) return {
      text: 'Eu escolheria Eclipse, claro. Você também pode pedir “tema azul e fundo aurora”, “volume da música 25%” ou “modo leve”.',
      actions: [screen('Personalização','personalizacao'),screen('Sons','sons'),screen('Desempenho','desempenho'),screen('Geral','geral')],
      prompts: ['Tema Eclipse','Modo leve','Desligar sons','Biblioteca em lista'] };
    if (/\b(medir uso|medir agora|consumo|medir desempenho|uso real|uso de (cpu|ram|memoria)|quanta memoria|quanto de ram)\b/.test(t)) {
      const sample = await measure();
      const cpu = sample.cpu.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
      const previous = s.sample;
      s.sample = sample;
      return { text: `Em um segundo, medi ${cpu}% de CPU e ${space(sample.memory)} de memória residente em ${sample.count} ${sample.count === 1 ? 'processo' : 'processos'} da Lua.` +
        (previous ? `\nAntes eram ${previous.cpu.toFixed(2)}% e ${space(previous.memory)}.` : '') + '\nA soma pode incluir memória compartilhada.',
        actions: [screen('Desempenho','desempenho')], prompts: ['Modo leve','Medir agora','Relatar erro'] };
    }
    if (/\b(diagnostico|diagnosticar|verificar problemas|verifique problemas|detectar bugs|procurar bugs|descobrir bugs|bugs|analis[ae]r? erros?|investig\w*|falhou|travou|travando|bug|erro|nao abre|nao (?:inicia|abriu|carrega|encontra|detecta|reconhece|consigo abrir)|nao funciona|nao aparece|tamanho (?:incorreto|errado)|sumiu|muito lento|lento demais|problemas?)\b/.test(t)) {
      s.lastScan = store.data.scannedAt;
      s.files = await checkFiles(store, s.controller.signal);
      if (s.controller.signal.aborted) return { text: '' };
      const result = issue();
      return { text: [result.summary, ...result.findings.map((x) => '• ' + x),
        ...(!result.findings.length ? ['Não encontrei indícios nas verificações locais. Isso não descarta um bug.'] : []),
        advice(text)].join('\n'), actions: [button('Nova varredura','scan'), screen('Computador','computador')],
        prompts: ['Relatar erro','Medir uso','Meus discos'] };
    }
    if (/^(?:quem (?:e voce|voce e)|qual (?:e )?(?:o )?seu nome|quem e (?:a )?selene|selene)$/.test(t))
      return { text: 'Sou Selene, deusa da Lua. Cuido das marés, da sua biblioteca e, com admirável paciência, das dúvidas dos mortais.', prompts: home };
    const general = /^(?:me )?(?:como funciona|o que (?:e|sao|significa|acontece)|qual (?:e )?a diferenca|por que |porque |explique|explica|fale sobre|me fale sobre|quem foi|quem inventou|ensine|me ensina|como fazer|como criar|para que serve|pra que serve)\b/.test(t);
    if (general && !/molduras?|insignias?|me chama de mortal|sou mortal|sobre a lua$|como funciona a biblioteca|adicionar|favoritar|perfil|configurar/.test(t)) return generate();
    {
      if (/\b(tema atual|qual (?:e )?(?:o )?(?:meu )?tema|configuracoes atuais|meus ajustes|qual (?:e )?(?:o )?perfil de desempenho)\b/.test(t)) {
        const cfg = store.data.settings;
        return { text: `Tema ${cfg.theme} · Fundo ${cfg.skyFx} · Fonte ${cfg.font}\nDesempenho ${cfg.perfPreset} · ${cfg.uiFps ? cfg.uiFps + ' FPS' : 'Sem limite de FPS'}\nMúsica ${cfg.music ? cfg.musicVolume + '%' : 'desligada'} · Efeitos ${cfg.sounds ? cfg.sfxVolume + '%' : 'desligados'}`, prompts: ['Configurar o app','Medir uso'] };
      }
      const requested = settingRequest(t, store.data.settings);
      if (requested?.error) return { text: requested.error };
      if (requested) return propose(s, requested.before, requested.after, requested.description);
      if (ctx.gameId && ctx.gameId !== s.pageGame) s.game = ctx.gameId;
      s.pageGame = ctx.gameId;
      const local = libraryRequest(t, s, ctx, store, running(), (g, patch, description) => {
        const key = Object.keys(patch)[0];
        const id = g ? g.id : '@profile';
        return propose(s, { [key]: values(id)[key] }, patch, description, id);
      }, version);
      if (local) return local.catalog ? catalog(local.catalog) : local;
    }
    if (/^(?:qual (?:e )?(?:a )?sua historia|conte sua historia|de onde voce veio)$/.test(t)) {
      return { text: 'Sou Selene. Antes que inventassem as telas de carregamento, eu já atravessava o céu toda noite. Agora ajudo mortais a escolher jogos. Uma promoção curiosa.' };
    }
    const social = () => converse(text, s, store);
    if (s.riddle && !/jogo|rpg|gratis|recomenda|charada|historia|piada/.test(t)) return casual(text, s);
    s.riddle = null;
    if (s.nickname && /^(oi+|ola|salve|boa noite|bom dia)$/.test(t)) return { text: `${s.nickname}, meu mortal favorito chegou. O que faremos hoje?` };
    const intent = classify(text);
    if (['story','quiz','fact','ego','chat','bored','mood'].includes(intent) || (s.story && /^(continue|continua|e depois)$/.test(t))) return casual(text, s);
    const answer = social();
    if (answer) {
      s.listening = false;
      if (answer.gameId) s.game = answer.gameId;
      if (s.offer && casualMode) {
        s.offer = '';
        answer.prompts = ['Conte uma história', 'Outra piada'];
      } else if (s.offer) answer.prompts = ['Sim', 'Agora não'];
      else if (answer.gameId) answer.prompts = ['Ver jogo', 'Jogos parecidos', 'Ver sessões'];
      else if (s.topic === 'joke') answer.prompts = ['Outra piada','Charada','Conte uma história'];
      return answer;
    }
    const q = interpret(text, GENRES);
    if ((!casualMode || q.genres || q.similar || q.title) && !q.reply && !q.explain && (q.title || q.similar || q.genres || q.free || q.sale || q.store || q.max != null || /\b(recomend\w*|sugira|indique|sugest\w*|o que jogar|surpreenda)\b/.test(t))) return catalog(text);
    return generate();
  }
  async function chat(input, mode = 'chat', context = {}) {
    const s = session();
    if (s.busy) return { text: 'Um instante, mortal. Ainda estou terminando a última consulta.', items: [] };
    const raw = typeof input === 'string' ? input.trim().slice(0, 640) : '';
    if (!raw) return { text: 'Diga algo, mortal.', items: [] };
    s.busy = true;
    try {
      const response = await respond(s, raw, mode, context || {});
      if (state !== s || store.data.session !== s.owner) return { text: '', items: [] };
      return { items: [], ...response };
    } finally { s.busy = false; }
  }
  return { chat, clear, decide, record, models: () => inference?.available() ? ['Qwen3-1.7B'] : [] };
}
module.exports = { createSelene };
