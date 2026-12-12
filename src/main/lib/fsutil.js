'use strict';
const fs = require('fs');
const path = require('path');

async function exists(p) {
  try { await fs.promises.access(p); return true; } catch { return false; }
}

async function isDir(p) {
  try { return (await fs.promises.stat(p)).isDirectory(); } catch { return false; }
}

async function readText(p) {
  try { return await fs.promises.readFile(p, 'utf8'); } catch { return null; }
}

async function listDir(p) {
  try { return await fs.promises.readdir(p, { withFileTypes: true }); } catch { return []; }
}

/** Calcula o tamanho de uma pasta (sem seguir links), com limite de tempo. */
async function dirSize(root, { timeoutMs = 60000 } = {}) {
  const deadline = Date.now() + timeoutMs;
  let total = 0;
  const stack = [root];
  while (stack.length) {
    if (Date.now() > deadline) return null;
    const dir = stack.pop();
    const entries = await listDir(dir);
    await Promise.all(entries.map(async (e) => {
      const full = path.join(dir, e.name);
      if (e.isSymbolicLink()) return;
      if (e.isDirectory()) { stack.push(full); return; }
      try { total += (await fs.promises.lstat(full)).size; } catch { /* ignora */ }
    }));
  }
  return total;
}

module.exports = { exists, isDir, readText, listDir, dirSize };
