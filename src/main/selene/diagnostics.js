'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const { normalizeTitle: norm } = require('../covers');

const areas = {
  library: 'Biblioteca', discover: 'Descobrir', game: 'Página do jogo', computador: 'Computador',
  perfil: 'Perfil', personalizacao: 'Personalização', sons: 'Sons', desempenho: 'Desempenho',
  geral: 'Geral', sobre: 'Sobre', art: 'Editor de artes', settings: 'Configurações',
};
const events = {
  scan: 'falha na varredura', launch: 'falha ao abrir jogo', art: 'falha no editor de artes',
  usage: 'falha na medição', settings: 'falha ao salvar configuração', interface: 'falha na interface',
  store: 'falha ao consultar loja', size: 'falha ao medir pasta', profile: 'falha no perfil',
};

function sanitize(input) {
  return String(input || '').slice(0, 900)
    .replace(/(?:[a-z]:[\\/]|\\\\|\/(?:home|Users|mnt|tmp)\/)[^\r\n]*/gi, '[caminho removido]')
    .replace(/https?:\/\/\S+/gi, '[link removido]')
    .replace(/\S+@\S+\.\S+/g, '[e-mail removido]')
    .replace(/\b(senha|token|password|api[_ -]?key|chave|bearer|segredo)\b[^\n]*/gi, '[dado removido]')
    .replace(/[\x00-\x1f]+/g, ' ').trim().slice(0, 640);
}

// Única verificação com acesso ao disco. Só consulta metadados, sem abrir
// arquivos de jogo ou percorrer diretórios. Pula jogos ocultos e unidades de rede.
async function checkFiles(store, signal) {
  const { games, user, drives } = store.data;
  const disks = drives.filter((d) => ![d.category,d.kind].some((k) => ['network','optical'].includes(k)));
  const candidates = Object.values(games).filter((g) => !user[g.id]?.hidden && g.available !== false &&
    disks.some((d) => d.id && d.id === g.drive) && g.installPath && path.isAbsolute(g.installPath) && !/^[\\/]{2}/.test(g.installPath));
  const jobs = candidates.slice(0, 300);
  const counts = { folder: 0, exe: 0, denied: 0 };
  async function verify(file, key) {
    try {
      const stat = await fs.stat(file);
      if (key === 'folder' ? !stat.isDirectory() : !stat.isFile()) counts[key]++;
      else return true;
    } catch (err) {
      if (err.code === 'ENOENT' || err.code === 'ENOTDIR') counts[key]++;
      else counts.denied++;
    }
    return false;
  }
  for (let i = 0; i < jobs.length; i += 8) {
    if (signal.aborted) return [];
    await Promise.all(jobs.slice(i, i + 8).map(async (g) => {
      if (!await verify(g.installPath, 'folder')) return;
      const exe = g.launch?.type === 'exe' && g.launch.target;
      if (exe && path.isAbsolute(exe) && !/^[\\/]{2}/.test(exe) && path.parse(exe).root === path.parse(g.installPath).root) await verify(exe, 'exe');
    }));
  }
  return [
    counts.folder && `Pastas de instalação ausentes (${counts.folder}). Confira a pasta na página do jogo.`,
    counts.exe && `Executáveis ausentes (${counts.exe}). Confira o arquivo escolhido em Editar jogo.`,
    counts.denied && `Caminhos que não consegui verificar (${counts.denied}). Confira o acesso à unidade.`,
    candidates.length > jobs.length && 'Verificação limitada às primeiras 300 instalações locais.',
  ].filter(Boolean);
}

// Somente contagens e categorias. Nunca usar o relatório bruto com caminhos, perfil ou dados de conta.
function inspect(store, update, recent) {
  const { games, user, stores, drives, warnings, scannedAt } = store.data;
  const list = Object.values(games).filter((g) => !user[g.id]?.hidden);
  const findings = [];
  const count = (items, problem, tip) => {
    if (items.length) findings.push(`${problem} (${items.length}). ${tip}`);
  };
  if (!scannedAt) findings.push('Ainda não há varredura concluída. Procure os jogos primeiro.');
  count(Object.values(stores).filter((s) => s.error), 'Fontes com falha', 'Repita a varredura com os launchers acessíveis.');
  count(warnings || [], 'Avisos da varredura', 'Consulte os detalhes no diagnóstico.');
  count(list.filter((g) => g.available === false), 'Jogos em unidades desconectadas', 'Reconecte a unidade antes de abrir.');
  count(list.filter((g) => g.available !== false && (g.sizePartial || g.extra?.noGameFiles)),
    'Tamanhos parciais ou pastas não confirmadas', 'Confira a pasta e meça novamente.');
  count(list.filter((g) => g.available !== false && !g.launch?.target), 'Jogos sem destino de inicialização', 'Confira a instalação no launcher.');
  count((drives || []).filter((d) => d.size > 0 && Number.isFinite(d.free) && d.free / d.size < .05),
    'Unidades com menos de 5% livres', 'Confira o espaço disponível em Computador.');
  if (update?.state === 'error') findings.push('A última verificação de atualização falhou. Tente novamente em Sobre.');
  for (const code of new Set(recent)) if (Object.hasOwn(events, code)) findings.push(`Nesta conversa houve ${events[code]}.`);
  const n = Object.keys(stores).length;
  return { findings, summary: `${list.length} ${list.length === 1 ? 'jogo visível' : 'jogos visíveis'} · ${drives.length} ${drives.length === 1 ? 'unidade' : 'unidades'} · ${n} ${n === 1 ? 'fonte' : 'fontes'}` };
}

function advice(text) {
  const t = norm(text);
  if (/capa|arte|poster|imagem|banner/.test(t)) return 'No editor, tente Automática. Se a fonte falhar, teste uma imagem do computador para separar falha de busca e falha de edição.';
  if (/trav|lent|ram|memoria|cpu|fps/.test(t)) return 'Meça CPU e memória, experimente o perfil Leve e compare no mesmo jogo.';
  if (/tamanho|espaco|pasta/.test(t)) return 'Confira se a pasta indicada contém só o jogo. Use Medir de novo na página dele.';
  if (/nao abre|inicia|abrir|executavel/.test(t)) return 'Teste pelo launcher de origem e confira se a unidade está conectada.';
  if (/som|musica|audio/.test(t)) return 'Confira os dois volumes em Sons. O modo jogo pode pausar a música durante uma partida.';
  if (/sumiu|nao (aparece|encontr|reconhec)|varredura/.test(t)) return 'Confira Ocultos e as unidades conectadas. Execute uma varredura profunda antes de adicionar manualmente.';
  return 'Repita a última ação uma vez, se for seguro. Anote se acontece sempre e qual mensagem aparece.';
}

function reportStep(state, text, context, snapshot, version) {
  const t = norm(text);
  const clean = sanitize(text);
  if (!state.report) {
    const area = Object.hasOwn(areas, context.screen) ? areas[context.screen] : 'Lua.';
    state.report = { area, fields: [] };
    if (/^(?:(?:quero |vou |preciso )?(?:reportar|relatar|informar|registrar|relate|reporta|relat[oe]) (?:um |uma |de )?)?(?:erro|bug|problema|falha)s?$/.test(t) || context.start) {
      return { text: 'Conte o que deu errado, mortal. Em que tela aconteceu? Omita senhas, e-mails e caminhos pessoais.' };
    }
  }
  const r = state.report;
  r.fields.push(clean || 'Não informado');
  if (r.fields.length === 1) return { text: `${advice(clean)}\n\nO que você fez logo antes do problema? Descreva os passos para reproduzir.` };
  if (r.fields.length === 2) return { text: 'E o que deveria ter acontecido? Se quiser, inclua também com que frequência isso ocorre.' };
  const [issue, steps, expected] = r.fields;
  state.report = null;
  const report = [`Lua. ${version} · ${process.platform === 'win32' ? 'Windows' : process.platform} · ${r.area}`, '', 'Problema observado', issue,
    '', 'Como reproduzir', steps, '', 'Resultado esperado', expected, '', 'Indícios locais', snapshot.summary,
    ...(snapshot.findings.length ? snapshot.findings.map((x) => '• ' + x) : ['Nenhuma anomalia detectada nas verificações disponíveis.'])].join('\n');
  return { text: `Organizei seu relato, mortal. ${advice(issue)}\nRevise antes de copiar. Nada foi enviado.`, report };
}
module.exports = { checkFiles, inspect, sanitize, advice, reportStep, events };
