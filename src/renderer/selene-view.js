'use strict';

function newChat() {
  return { history: [], busy: false, mode: 'chat', reporting: false };
}
let chatState = newChat();

function openChat(firstQuestion) {
  if (!$('#auth').hidden) return;
  openModal(`<header><h2 id="chatTitle"><span class="selene-face"></span> Selene</h2>
      <button class="link-btn" data-chat="clear">Limpar conversa</button>
      <button class="btn small ghost" data-close-modal>Fechar</button></header>
    <div class="chat-log" role="log" aria-live="polite"></div>
    <div class="chat-prompts"></div>
    <form id="chatForm">
      <select aria-label="Modo" id="chatMode"><option value="chat">Assistente</option><option value="title">Título</option><option value="casual">Papo livre</option></select>
      <input id="chatText" aria-label="Mensagem para Selene" autocomplete="off" required />
      <button class="btn primary" type="submit">Enviar</button>
    </form>
    <small id="chatPrivacy"></small>`, 'lua-chat');
  const card = $('#modal .lua-chat');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-labelledby', 'chatTitle');
  const input = $('#chatText');
  const mode = $('#chatMode');
  mode.value = chatState.mode;
  mode.onchange = () => { chatState.mode = mode.value; renderChat(); input.focus(); };
  $('#chatForm').onsubmit = (e) => {
    e.preventDefault();
    if (!chatState.busy && input.value.trim()) {
      sendChat(input.value.trim(), mode.value);
      input.value = '';
    }
  };
  renderChat(true);
  if (firstQuestion && !chatState.reporting) sendChat(firstQuestion, 'chat');
}

function welcomeChat() {
  const game = state.section === 'game' && findGame(state.gameId);
  const picks = [
    game && !game.hidden ? ['library', game.title, 'Tempo, sessões e arte', 'Dados do jogo'] :
      ['library', 'Minha biblioteca', 'Uma escolha entre seus jogos', 'Escolha da minha biblioteca'],
    ['compass', 'Descobrir jogos', 'Sugestões do catálogo offline', 'RPG cooperativo'],
    ['settings', 'Configurar o app', 'Tema, desempenho e som', 'Configurar o app'],
    ['info', 'Verificar problemas', 'Diagnóstico e relato de erro', 'Verificar problemas'],
  ];
  return `<div class="selene-start">
    <div class="selene-orbit"><i></i><span class="selene-face"></span></div>
    <h3>O que deseja, mortal?</h3><div>As marés podem esperar. Você tem a minha atenção.</div>
    <div class="selene-skills">${picks.map(([icon, name, sub, prompt]) => `<button data-ask="${esc(prompt)}">${ICONS[icon]}<span><b>${esc(name)}</b><small>${sub}</small></span></button>`).join('')}</div>
    </div>`;
}

function renderChat(scroll = false) {
  const log = $('#modal:not([hidden]) .chat-log');
  if (!log) return;
  const { history, busy, reporting, mode } = chatState;
  const y = log.scrollTop;
  log.innerHTML = history.length ? history.map((turn, i) => `<p class="question">${esc(turn.question)}</p>
      <div class="selene-answer"><span class="selene-face"></span><p class="reply">${esc(turn.text)}</p></div>
      ${turn.report ? `<pre class="selene-report">${esc(turn.report)}</pre><button class="btn small" data-report-copy="${i}">Copiar relato</button>` : ''}
      ${turn.gameId ? `<button class="btn small" data-selene-game="${esc(turn.gameId)}">${DI.ext} Ver ${esc(turn.gameTitle)}</button>` : ''}
      ${turn.actions?.length ? `<div class="selene-actions">${turn.actions.map((a,j) => `<button class="btn small ${a.type === 'confirm' ? 'primary' : ''}" data-selene-action="${i},${j}" ${busy || turn.done || (['confirm','cancel'].includes(a.type) && i !== history.length-1) ? 'disabled' : ''}>${esc(a.label)}</button>`).join('')}</div>` : ''}
      ${turn.items.length ? `<div class="d-grid">${turn.items.map((item) => dCard(item)).join('')}</div>` : ''}`).join('') : welcomeChat();
  const last = history.at(-1);
  const prompts = reporting ? ['Cancelar relato'] : mode === 'casual' ? (last?.mode === 'casual' && last.prompts) || ['Vamos conversar','Conte uma história','Charada','Conte uma piada'] :
    last?.prompts || (last?.items.length ? ['Mais opções','Só grátis','Por quê?','O que jogar?'] :
      ['Iniciar varredura','Meu mais jogado','Medir uso','Relatar erro','Vamos conversar']);
  $('.chat-prompts').innerHTML = prompts.map((p) => `<button class="g-chip" data-ask="${esc(p)}" ${busy ? 'disabled' : ''}>${esc(p)}</button>`).join('');
  $('#chatForm button').disabled = busy;
  $('#chatMode').disabled = busy || reporting;
  $('#chatMode').value = mode;
  $('#chatText').maxLength = mode === 'title' && !reporting ? 80 : 640;
  $('#chatText').placeholder = reporting ? 'Descreva o problema sem dados pessoais…' : mode === 'title' ? 'Título na biblioteca ou no catálogo offline' :
    mode === 'casual' ? 'O que aconteceu hoje?' : 'Tire uma dúvida ou peça “procure meus jogos”…';
  $('#chatPrivacy').textContent = reporting ? 'Relato local • Não inclua senhas ou dados pessoais. Revise antes de copiar.' :
    'Selene funciona offline neste PC. O modelo pode errar. Limpar conversa apaga o histórico desta sessão.';
  log.scrollTop = scroll ? log.scrollHeight : y;
}

async function sendChat(question, mode, action) {
  if (chatState.busy) return;
  const session = chatState;
  const turn = { question, mode, text: mode === 'scan' || /varredura|escane|procur[ae] (?:meus )?jogos/i.test(question) ? 'Verificando o pedido de varredura…' : 'Pensando no seu computador…', items: [] };
  session.history.push(turn);
  if (session.history.length > 12) session.history.shift();
  session.busy = true;
  if ((mode === 'chat' || mode === 'scan') && !action) session.mode = 'chat';
  renderChat(true);
  $('#chatText')?.focus();
  const context = { screen: state.section === 'settings' ? cfg.tab : state.section,
    gameId: state.section === 'game' ? state.gameId : null };
  const answer = await call(() => action ? action() : api.selene.chat(question, mode, context));
  if (session !== chatState) return;
  if (answer?.refreshProfile) {
    await loadProfile();
    if (session !== chatState) return;
    if (state.section === 'settings') rerenderPage();
  }
  session.busy = false;
  if (answer) session.reporting = !!answer.reporting;
  Object.assign(turn, answer || { text: 'Não consegui concluir. Tente de novo, mortal.' });
  renderChat();
  const questions = document.querySelectorAll('#modal:not([hidden]) .chat-log .question');
  questions[questions.length - 1]?.scrollIntoView({ block: 'start' });
}

async function seleneClick(t) {
  const d = t.dataset;
  if (d.chat === 'open') { openChat(d.question); return true; }
  if (d.chat === 'clear') {
    const prior = chatState = newChat();
    await call(() => api.selene.clear());
    if (prior === chatState && $('#modal:not([hidden]) .lua-chat')) openChat();
    return true;
  }
  if (d.reportCopy !== undefined) {
    const report = chatState.history[Number(d.reportCopy)]?.report;
    if (report && await call(() => api.selene.copy(report))) toast('Relato copiado.');
    return true;
  }
  if (d.ask) {
    const mode = chatState.mode === 'casual' && !t.closest('.selene-skills') ? 'casual' : 'chat';
    await sendChat(d.ask, mode);
    return true;
  }
  if (!d.seleneAction) return false;
  const [i,j] = d.seleneAction.split(',').map(Number);
  const turn = chatState.history[i], a = turn?.actions?.[j];
  if (!a || turn.done || chatState.busy) return true;
  const id = a.value;
  if (['confirm','cancel'].includes(a.type)) {
    turn.done = true;
    await sendChat(a.label, 'chat', () => api.selene.decide(id, a.type === 'confirm'));
    return true;
  }
  if (['game','play','art','size'].includes(a.type)) {
    const g = findGame(id);
    if (!g || g.hidden) { toast('Jogo indisponível.'); return true; }
    if (a.type === 'size') {
      await sendChat('Medir pasta de ' + g.title, 'chat', async () => {
        const measured = await api.remeasureGame(id);
        return { text: `${g.title} · ${formatBytes(measured.sizeBytes)}${measured.sizePartial ? ' (medição parcial)' : ''}` };
      });
      return true;
    }
    if (a.type === 'play') { await call(() => api.launch(id), 'Abrindo ' + g.title + '…'); return true; }
    closeModal();
    if (a.type === 'art') openArtEditor(id); else openGame(id);
    return true;
  }
  if (a.type === 'screen') {
    closeModal();
    if (CFG_TABS.some(([tab]) => tab === id)) goToSettings(id);
    else if (['discover','library','favorites','recent','hidden'].includes(id)) {
      Object.assign(state, { section: id === 'discover' ? id : 'library', store: null, drive: null, gameId: null,
        search: '', filter: ['favorites','recent','hidden'].includes(id) ? id : 'all' });
      $('#search').value = '';
      render(); $('#view').scrollTop = 0;
    }
  } else if (a.type === 'scan') await sendChat('Iniciar varredura', 'scan');
  else if (a.type === 'notes') await showWhatsNew(true);
  else if (a.type === 'add') openManualModal();
  return true;
}
