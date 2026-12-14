'use strict';

// Executado pelo electron-builder, nunca pelo app. Fixar revisão e SHA-256
// evita baixar uma versão diferente no próximo build da mesma release.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { createInference } = require('../src/main/selene/model');

const out = path.join(__dirname, '..', 'out');
const destination = path.join(out, 'selene');
const engine = [
  'https://github.com/ggml-org/llama.cpp/releases/download/b13171/llama-b13171-bin-win-cpu-x64.zip',
  '5d91f747a77f5418ba825ec7f6b7a51c31fdbada720a51ad6ba3c3982525fbef',
];
const assets = [
  ['selene.gguf', 'https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/d7f544eead698dbd1f15126ef60b45a1e1933222/Qwen3-1.7B-Q4_K_M.gguf',
    'b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897'],
  ['QWEN-LICENSE.txt', 'https://huggingface.co/Qwen/Qwen3-1.7B/resolve/70d244cc86ccca08cf5af4e1e306ecf908b1ad5e/LICENSE',
    '832dd9e00a68dd83b3c3fb9f5588dad7dcf337a0db50f7d9483f310cd292e92e'],
  ['LLAMA-LICENSE.txt', 'https://raw.githubusercontent.com/ggml-org/llama.cpp/b13171/LICENSE',
    '94f29bbed6a22c35b992c5c6ebf0e7c92f13b836b90f36f461c9cf2f0f1d010d'],
];

async function matches(file, sha) {
  if (!fs.existsSync(file)) return false;
  const hash = createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
  return hash.digest('hex') === sha;
}

async function ensure(file, url, sha) {
  if (await matches(file, sha)) return;
  const tmp = file + '.part';
  execFileSync('curl.exe', ['--fail', '--location', '--silent', '--show-error', '--retry', '4',
    '--retry-all-errors', '--max-time', '480', '--output', tmp, url], { windowsHide: true });
  if (!await matches(tmp, sha)) throw Error('SHA-256 inválido para ' + path.basename(file));
  fs.renameSync(tmp, file);
}

async function prepare() {
  fs.mkdirSync(destination, { recursive: true });
  const zip = path.join(out, 'engine.zip');
  await ensure(zip, ...engine);
  for (const [name, url, sha] of assets) await ensure(path.join(destination, name), url, sha);
  const files = execFileSync('tar.exe', ['-tf', zip], { encoding: 'utf8', windowsHide: true }).split(/\r?\n/)
    .filter((f) => /^(?:ggml(?:-base|-cpu-[\w-]+)?\.dll|libomp\.dll|llama(?:-common|-completion-impl)?\.dll|mtmd\.dll|llama-completion\.exe|LICENSE-LLVM-OpenMP)$/.test(f));
  execFileSync('tar.exe', ['-xf', zip, '-C', destination, ...files], { windowsHide: true });
  const model = createInference(destination);
  const response = await model.reply('Responda apenas com a palavra Lua.', [], new AbortController().signal);
  if (!response) throw Error('Falhou o teste da Selene offline');
  console.log('Selene · verificação da inferência local concluída');
}

module.exports = prepare;
if (require.main === module) prepare().catch((error) => { console.error(error); process.exitCode = 1; });
