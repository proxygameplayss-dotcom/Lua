'use strict';

// O endereço é fixo. Não aceitar URLs, instruções de ferramentas ou modelos remotos.
function localModel(fetchFn) {
  const endpoint = 'http://127.0.0.1:11434/api/';
  async function request(path, data, signal, timeout = 3000) {
    const res = await fetchFn(endpoint + path, {
      method: data ? 'POST' : 'GET', redirect: 'error', credentials: 'omit',
      signal: AbortSignal.any([signal, AbortSignal.timeout(timeout)]),
      ...(data ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : {}),
    });
    if (!res.ok) throw Error('Ollama indisponível');
    return res.json();
  }
  const eligible = (m) => m && typeof m.name === 'string' && /^[\w./:-]{1,120}$/.test(m.name) &&
    !/cloud/i.test(m.name) && !m.remote_model && !m.remote_host && m.details?.format === 'gguf';
  async function models(signal) {
    const data = await request('tags', null, signal);
    return (data.models || []).filter(eligible).map((m) => m.name).slice(0, 40);
  }
  async function talk(model, text, history, signal) {
    if (!(await models(signal)).includes(model)) throw Error('Modelo não instalado');
    const info = await request('show', { model }, signal, 5000);
    if (info.remote_model || info.remote_host || info.details?.format !== 'gguf' ||
      (info.capabilities && !info.capabilities.includes('completion'))) throw Error('Modelo incompatível');
    const system = 'Você é Selene, deusa da Lua e assistente do aplicativo Lua. Responda em português brasileiro, em até quatro frases. Chame o usuário de mortal. Seja divertida, egocêntrica e superior, mas gentil em assuntos difíceis. Você está em conversa casual. Não invente dados da biblioteca, diagnósticos ou ações executadas. Para operar o aplicativo, sugira usar os atalhos da Selene.';
    const messages = [{ role: 'system', content: system }, ...history.slice(-6), { role: 'user', content: text }];
    const res = await request('chat', { model, messages, stream: false, keep_alive: '2m',
      options: { num_ctx: 2048, num_predict: 230, temperature: .72 } }, signal, 40000);
    const answer = res.message?.content?.replace(/<think>[\s\S]*?<\/think>/gi, '').trim().slice(0, 1500);
    if (!answer || answer.includes('<think>') || signal.aborted) throw Error('Sem resposta');
    history.push({ role: 'user', content: text }, { role: 'assistant', content: answer });
    history.splice(0, Math.max(0, history.length - 6));
    return answer;
  }
  return { models, talk };
}
module.exports = { localModel };
