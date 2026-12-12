'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { reconcile, LibraryStore } = require('../src/main/store');
const { tmpdir } = require('./helpers');

const g = (id, drive, extra = {}) => ({ id, store: 'steam', storeId: id, title: id, drive, installPath: `${drive}\\${id}`, ...extra });

test('reconcile: mantém jogos de unidades desconectadas e remove desinstalados', () => {
  const prev = { a: g('a', 'C:', { firstSeen: 1 }), b: g('b', 'E:'), c: g('c', 'C:') };
  const out = reconcile(prev, { games: [g('a', 'C:')], drives: [{ id: 'C:' }], scannedAt: 10 });
  const byId = Object.fromEntries(out.map((x) => [x.id, x]));
  assert.equal(byId.a.available, true);
  assert.equal(byId.a.firstSeen, 1);
  assert.equal(byId.b.available, false, 'E: desconectado: jogo continua, indisponível');
  assert.equal(byId.c, undefined, 'C: presente e jogo sumiu: foi desinstalado');
});

test('LibraryStore: salva preferências e restaura do disco', () => {
  const dir = tmpdir();
  const s = new LibraryStore(dir);
  s.applyScan({ games: [g('a', 'C:')], drives: [{ id: 'C:' }], stores: {}, warnings: [], scannedAt: 5 });
  s.setUserFlag('a', { favorite: true, hacker: true });
  s.recordLaunch('a');
  s.setSettings({ autoUpdate: false, desconhecida: true });
  s.flush();
  const s2 = new LibraryStore(dir);
  const snap = s2.snapshot();
  assert.equal(snap.games[0].favorite, true);
  assert.equal(snap.games[0].launchCount, 1);
  assert.equal(s2.data.settings.autoUpdate, false);
  assert.equal(s2.data.settings.desconhecida, undefined);
  assert.equal(s2.data.user.a.hacker, undefined);
  assert.ok(require('fs').existsSync(path.join(dir, 'library.json')));
});
