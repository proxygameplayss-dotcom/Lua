'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vdf = require('../src/main/lib/vdf');
const { parseGamingRoot } = require('../src/main/lib/gamingroot');
const { publisherId, packageFamilyName } = require('../src/main/lib/publisher-id');
const { driveOf } = require('../src/main/lib/paths');
const { decode, str } = require('../src/main/lib/protobuf');
const { extractSection, compareVersions } = require('../src/main/changelog');
const { pbStr, pbMsg } = require('./helpers');

test('vdf: lê objetos aninhados, escapes e comentários', () => {
  const r = vdf.parse(`// comentário
"Root"
{
  "path"   "D:\\\\SteamLibrary"
  "quote"  "diz \\"oi\\""
  "sub" { "a" "1" "b" { } }
  unquoted value
  "cond" "x" [$WIN32]
}`);
  assert.equal(r.Root.path, 'D:\\SteamLibrary');
  assert.equal(r.Root.quote, 'diz "oi"');
  assert.deepEqual(r.Root.sub, { a: '1', b: {} });
  assert.equal(r.Root.unquoted, 'value');
  assert.equal(vdf.get(r, 'root').cond, 'x');
});

test('gamingroot: lê o arquivo .GamingRoot do Xbox', () => {
  const body = Buffer.from('XboxGames\0Jogos\\Xbox\0', 'utf16le');
  const buf = Buffer.concat([Buffer.from('RGBX'), Buffer.from([2, 0, 0, 0]), body]);
  assert.deepEqual(parseGamingRoot(buf), ['XboxGames', 'Jogos\\Xbox']);
  assert.deepEqual(parseGamingRoot(Buffer.from('nada')), []);
});

test('publisher-id: confere com o PackageFamilyName real da Calculadora', () => {
  const pub = 'CN=Microsoft Corporation, O=Microsoft Corporation, L=Redmond, S=Washington, C=US';
  assert.equal(publisherId(pub), '8wekyb3d8bbwe');
  assert.equal(packageFamilyName('Microsoft.WindowsCalculator', pub), 'Microsoft.WindowsCalculator_8wekyb3d8bbwe');
});

test('paths: identifica a unidade', () => {
  assert.equal(driveOf('d:\\Games\\X'), 'D:');
  assert.equal(driveOf('\\\\nas\\jogos\\X'), '\\\\nas\\jogos');
  assert.equal(driveOf('/mnt/hd/jogos', ['/', '/mnt/hd']), '/mnt/hd');
  assert.equal(driveOf(null), null);
});

test('protobuf: decodifica mensagens aninhadas', () => {
  const buf = pbMsg(1, pbStr(1, 'olá'), pbStr(2, 'x'));
  const f = decode(buf);
  const inner = decode(f[0].value);
  assert.equal(str(inner, 1), 'olá');
});

test('changelog: extrai a seção da versão e compara versões', () => {
  const md = '# Changelog\n\n## [0.2.0] - 2026-12-20\n### Novidades\n- B\n\n## [0.1.0] - 2026-12-12\n- A\n';
  assert.deepEqual(extractSection(md, '0.1.0'), { title: '[0.1.0] - 2026-12-12', body: '- A' });
  assert.equal(extractSection(md, 'v0.2.0').body, '### Novidades\n- B');
  assert.equal(extractSection(md, '9.9.9'), null);
  assert.ok(compareVersions('0.10.0', '0.9.1') > 0);
  assert.equal(compareVersions('v1.2.3', '1.2.3'), 0);
});
