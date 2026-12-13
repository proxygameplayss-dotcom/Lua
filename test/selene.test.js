'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { tmpdir } = require('./helpers');
const { LibraryStore } = require('../src/main/store');
const { createSelene } = require('../src/main/selene/api');
const { classify } = require('../src/main/selene/dialogue');
const { createDiscover } = require('../src/main/discover');

function fixture(extra = {}) {
  const store = new LibraryStore(tmpdir());
  store.data.games = {
    a: { id: 'a', title: 'Stardew Valley', store: 'steam', launch: { target: 'test' }, sizeBytes: 4 * 1024 ** 3 },
    b: { id: 'b', title: 'Nebulosa', store: 'manual', available: false },
    c: { id: 'c', title: 'Secreto', store: 'manual' },
  };
  store.data.user.c = { hidden: true };
  const calls = [];
  const discover = { clearChat() {}, async chat(text, mode) { calls.push({ text, mode }); return { text: 'loja' }; } };
  const api = createSelene({ store, version: '1.0.0', discover, ...extra });
  return { store, calls, ...api };
}

test('ajustes exigem confirmação, respeitam o esquema e permitem desfazer', async () => {
  const { chat, store, decide } = fixture();
  const initial = { ...store.data.settings };
  const preview = await chat('Selene, mude o tema para eclipse e o fundo para aurora');
  assert.deepEqual(store.data.settings, initial);
  const token = preview.actions[0].value;
  assert.match(decide('invalido', true).text, /expirou/);
  assert.match(decide(token, true).text, /Feito/);
  assert.equal(store.data.settings.theme, 'eclipse');
  assert.equal(store.data.settings.skyFx, 'aurora');
  assert.match(decide(token, true).text, /expirou/);
  await chat('Desfazer');
  assert.deepEqual(store.data.settings, initial);
  assert.match((await chat('limitar a 99 FPS')).text, /escolha/);
  assert.match((await chat('volume da música 101%')).text, /escolha/);
});

test('perfil de desempenho preserva escolhas personalizadas e rejeita alterações concorrentes', async () => {
  const { store, chat } = fixture();
  store.setSettings({ uiFps: 120, fxVideo: true });
  const old = { ...store.data.settings };
  await chat('modo leve');
  await chat('sim');
  assert.equal(store.data.settings.uiFps, 30);
  await chat('desfazer');
  assert.deepEqual(store.data.settings, old);
  await chat('modo leve');
  store.setSettings({ fxLazy: false });
  assert.match((await chat('sim')).text, /mudou/);
  assert.equal(store.data.settings.fxLazy, false);
});

test('cancelamento e mudança de conta invalidam as ações', async () => {
  const { chat, store, decide } = fixture();
  await chat('desligue os sons');
  await chat('não');
  await chat('sim');
  assert.equal(store.data.settings.sounds, true);
  const p = await chat('desativar animações');
  store.data.session = 'outra';
  assert.match(decide(p.actions[0].value, true).text, /expirou/);
  assert.equal(store.data.settings.fxAnim, true);
  store.data.accounts = [{ id: 'bloqueada' }];
  await assert.rejects(chat('meus jogos'), /Entre na sua conta/);
});

test('busca local, contexto da página, favoritos, status, sessões e jogos ocultos', async () => {
  const { chat, calls, store } = fixture();
  assert.match((await chat('buscar na biblioteca stardew')).text, /Stardew Valley/);
  assert.match((await chat('Dados do jogo', 'chat', { gameId: 'a' })).text, /4 GiB/);
  await chat('Favoritar');
  await chat('sim');
  assert.equal(store.data.user.a.favorite, true);
  await chat('marcar como zerado');
  await chat('sim');
  assert.equal(store.data.user.a.status, 'finished');
  assert.match((await chat('Ver sessões')).text, /Stardew Valley/);
  assert.doesNotMatch(JSON.stringify(await chat('meus jogos')), /Secreto/);
  assert.doesNotMatch(JSON.stringify(await chat('buscar na biblioteca Secreto')), /Secreto/);
  assert.equal(calls.length, 0);
  await chat('Jogos parecidos');
  assert.equal(calls[0].text, 'tipo Stardew Valley');
});

test('perfil equipa apenas molduras conquistadas e segue o jogo favorito indicado', async () => {
  const { chat, store } = fixture();
  assert.ok(!(await chat('equipar moldura Soberana')).actions.some((x) => x.type === 'confirm'));
  await chat('equipar moldura Feiticeira');
  assert.ok((await chat('sim')).refreshProfile);
  assert.equal(store.profile().frame, 'witch');
  await chat('definir Stardew Valley como jogo favorito');
  await chat('sim');
  assert.equal(store.profile().favoriteGameId, 'a');
});

test('diagnóstico distingue indícios locais e não inclui o texto bruto dos erros', async () => {
  const { chat, store, record, calls } = fixture({ update: () => ({ state: 'error', message: 'privado' }) });
  store.data.drives = [{ id: 'D:', size: 1e9, free: 1 }];
  store.data.games.a.sizePartial = true;
  store.data.warnings = [{ message: 'privado' }];
  record('art');
  record('privado');
  const r = await chat('verificar problemas');
  for (const word of ['parciais', 'desconectadas', '5%', 'atualização', 'artes']) assert.ok(r.text.includes(word));
  assert.doesNotMatch(JSON.stringify(r), /privado|Secreto/);
  assert.equal(calls.length, 0);
});

test('relato guiado não pesquisa nem executa solicitações inseridas no relato', async () => {
  const { chat, store, calls } = fixture();
  const initial = await chat('quero relatar um erro', 'chat', { screen: 'geral' });
  assert.ok(initial.reporting);
  await chat('Erro em C:\\Users\\fulano\\arquivo');
  await chat('Buscar Hades com a@b.com e senha secreta');
  const end = await chat('modo leve');
  assert.match(end.report, /Geral/);
  assert.match(end.report, /Como reproduzir/);
  assert.doesNotMatch(end.report, /fulano|a@b|secreta/);
  assert.equal(calls.length, 0);
  assert.equal(store.data.settings.perfPreset, 'equilibrado');
  await chat('relatar erro');
  await chat('cancelar relato');
  assert.equal((await chat('Buscar Hades')).text, 'loja');
});

test('a conversa usa contexto, aceita erros de digitação e esquece o apelido ao limpar', async () => {
  const { chat, clear, calls } = fixture();
  assert.equal(classify('conte uma histora'), 'story');
  await chat('Me chame de Aurora');
  assert.match((await chat('qual é meu nome?')).text, /Aurora/);
  await chat('Conte uma história');
  assert.match((await chat('continue')).text, /vaga-lume/);
  clear();
  assert.doesNotMatch((await chat('qual é meu nome?')).text, /Aurora/);
  await chat('Charada');
  assert.match((await chat('um buraco')).text, /Acertou/);
  assert.equal(calls.length, 0);
});

test('uso do app compara amostras reais da função injetada', async () => {
  let n = 1;
  const { chat } = fixture({ measure: async () => ({ cpu: n++, memory: 1048576, count: 1 }) });
  assert.match((await chat('Medir uso')).text, /1 MiB/);
  assert.match((await chat('Medir agora')).text, /Antes eram/);
});

test('a busca mantém títulos, filtros e refinamentos do catálogo', async () => {
  const { calls, chat } = fixture();
  await chat('Buscar Hades');
  await chat('RPG cooperativo');
  await chat('só grátis');
  await chat('Por quê?');
  await chat('Tema Eclipse', 'title');
  assert.deepEqual(calls.map((c) => c.text), ['Buscar Hades', 'RPG cooperativo', 'só grátis', 'Por quê?', 'Tema Eclipse']);
  assert.equal(calls.at(-1).mode, 'title');
});

const model = { name: 'teste:1b', details: { format: 'gguf' } };
const response = (data) => ({ ok: true, json: async () => data });
test('modelo opcional só recebe diálogo de Papo livre, sem ações ou dados da biblioteca', async () => {
  const conversations = [];
  const { chat, store, models } = fixture({ fetchFn: async (url, opts) => {
    assert.ok(url.startsWith('http://127.0.0.1:11434/api/'));
    assert.equal(opts.redirect, 'error');
    if (url.endsWith('tags')) return response({ models: [model, { ...model, name: 'z:cloud' }, { ...model, name: 'y', remote_host: 'x' }] });
    if (url.endsWith('show')) return response(model);
    conversations.push(JSON.parse(opts.body));
    return response({ message: { content: 'Olá, mortal!', tool_calls: [{ name: 'setSettings' }] } });
  } });
  assert.deepEqual(await models(), [model.name]);
  await chat('meus jogos');
  for (const text of ['Oi', 'Como vai?']) {
    const r = await chat(text, 'casual', { model: model.name });
    assert.equal(r.text, 'Olá, mortal!');
    assert.equal(r.actions, undefined);
  }
  assert.equal(conversations[1].messages.length, 4);
  assert.doesNotMatch(JSON.stringify(conversations), /Stardew|Secreto|Nebulosa/);
  assert.equal(store.data.settings.theme, 'crescente');
});

test('modelo remoto disfarçado e indisponibilidade retornam ao modo integrado', async () => {
  const paths = [];
  const { chat } = fixture({ fetchFn: async (url) => {
    paths.push(url);
    if (url.endsWith('tags')) return response({ models: [model] });
    return response({ ...model, remote_model: 'outro' });
  } });
  const r = await chat('Oi', 'casual', { model: model.name });
  assert.ok(r.disconnected);
  assert.ok(!paths.some((p) => p.endsWith('chat')));
  const offline = fixture({ fetchFn: async () => { throw Error('offline'); } });
  assert.ok((await offline.chat('Oi', 'casual', { model: 'teste' })).disconnected);
});

test('limpar durante a busca descarta o resultado antigo', async () => {
  let finish;
  const { chat, clear } = fixture({ discover: { clearChat() {}, chat: () => new Promise((done) => { finish = done; }) } });
  const task = chat('Buscar Hades');
  clear();
  finish({ text: 'antigo' });
  assert.equal((await task).text, '');
});

test('chat e recomendador integrados funcionam sem consultar lojas para ajuda', async () => {
  const { store } = fixture();
  let requests = 0;
  const discover = createDiscover({ store, fetchFn: async () => { requests++; throw Error('offline'); } });
  const { chat } = createSelene({ store, discover, version: '1.0.0' });
  for (const q of ['Oi', 'Meus discos', 'Configurar o app', 'Como trocar a foto?', 'Verificar problemas', 'Charada', 'Desisto']) await chat(q);
  assert.equal(requests, 0);
});

test('diagnóstico confere metadados locais sem executar programas nem revelar caminhos', async () => {
  const { store, chat } = fixture();
  const path = require('node:path');
  const root = tmpdir();
  store.data.drives = [{ id: 'D:', category: 'ssd' }, { id: 'E:', category: 'network' }];
  Object.assign(store.data.games.a, { drive: 'D:', installPath: root, launch: { type: 'exe', target: path.join(root,'ausente.exe') } });
  for (const [id, drive] of [['local','D:'],['remote','E:'],['c','D:']]) {
    store.data.games[id] = { id, title: 'Jogo', drive, installPath: path.join(root,'ausente'), launch: { target: 'teste' } };
  }
  const check = await chat('Descobrir bugs');
  assert.match(check.text, /Pastas de instalação ausentes \(1\)/);
  assert.match(check.text, /Executáveis ausentes \(1\)/);
  assert.ok(!check.text.includes(root));
  await chat('relatar erro');
  await chat('não inicia');
  await chat('cliquei em jogar');
  const r = await chat('abrir a tela inicial');
  assert.match(r.report, /Executáveis ausentes/);
  assert.ok(!r.report.includes(root));
});
