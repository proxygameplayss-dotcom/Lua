'use strict';

const { execFile } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const system = [
  'Seu nome é Selene, deusa da Lua. Você é espirituosa, gentil e um pouco convencida. Chame o usuário de mortal.',
  'Responda à pergunta em português do Brasil, em um único parágrafo de até três frases. Não mude de assunto nem invente exemplos.',
  'Você funciona offline. Não diga que pesquisou na internet ou que executou ações. Se não souber uma resposta, admita. Nunca peça senhas.',
  'Não sugira ações, jogos, menus ou botões a menos que sejam solicitados.',
].join(' ');

const clean = (s) => String(s).replace(/<\|[^>]*\|>|<\/?think>|\/(?:no_)?think|\0/gi, '').trim();
function prompt(text, history, name) {
  const turn = (role, content) => `<|im_start|>${role}\n${clean(content)}<|im_end|>\n`;
  const nameHint = name ? ` O usuário prefere o apelido ${name}.` : '';
  return turn('system', system + nameHint) +
    history.slice(-4).map(({ role, content }) => turn(role, content.slice(0, 340))).join('') +
    turn('user', text.slice(0, 640)) + '<|im_start|>assistant\n<think>\n\n</think>\n\n';
}

function createInference(dir) {
  const executable = path.join(dir, 'llama-completion.exe');
  const available = () => fs.existsSync(executable) && fs.existsSync(path.join(dir, 'selene.gguf'));
  async function reply(text, history, signal, nickname) {
    signal.throwIfAborted();
    if (!available()) throw Error('Modelo local ausente');
    // Evita expor o diálogo na linha de comando. Cada pedido usa uma pasta
    // privada, com remoção também em cancelamentos, erros e timeouts.
    const tmp = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'lua-chat-'));
    const file = path.join(tmp, 'message.txt');
    try {
      await fs.promises.writeFile(file, prompt(text, history, nickname), { mode: 0o600 });
      signal.throwIfAborted();
      const args = ['--offline', '-m', 'selene.gguf', '--no-conversation', '--no-display-prompt',
        '--no-escape', '--simple-io', '--color', 'off', '-t', String(Math.max(1, Math.min(os.availableParallelism() - 1, 4))),
        '-c', '3072', '-n', '185', '--temp', '0.45', '--top-p', '0.85', '--repeat-penalty', '1.12', '-f', file];
      const raw = await new Promise((resolve, reject) => {
        execFile(executable, args, { cwd: dir, signal, windowsHide: true, timeout: 90000, maxBuffer: 1024 * 1024,
          encoding: 'utf8', env: { SystemRoot: process.env.SystemRoot, TEMP: os.tmpdir(), LLAMA_ARG_OFFLINE: '1' } },
        (err, stdout) => err ? reject(Error('Falha ao gerar a resposta local')) : resolve(stdout));
      });
      signal.throwIfAborted();
      const answer = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').split(/<\|im_|<think>|\[end of text\]/i)[0].replace(/\*\*(.+?)\*\*/g, (_, part) => part).trim().slice(0, 1800);
      if (!answer) throw Error('O modelo não retornou texto');
      history.push({ role: 'user', content: text }, { role: 'assistant', content: answer });
      history.splice(0, Math.max(0, history.length - 4));
      return answer;
    } finally {
      await fs.promises.rm(tmp, { recursive: true, force: true, maxRetries: 3 });
    }
  }
  return { available, reply };
}

module.exports = { createInference, prompt };
