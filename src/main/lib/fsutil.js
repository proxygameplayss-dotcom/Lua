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

/**
 * Como dirSize, mas conta as pastas e arquivos que não puderam ser lidos
 * (sem permissão), para saber se a medida é confiável.
 */
async function dirSizeInfo(root, { timeoutMs = 60000 } = {}) {
  const deadline = Date.now() + timeoutMs;
  let bytes = 0;
  let files = 0;
  let denied = 0;
  const linked = new Set();
  const stack = [root];
  let first = true;
  while (stack.length) {
    if (Date.now() > deadline) return null;
    const dir = stack.pop();
    let entries;
    try { entries = await fs.promises.readdir(dir, { withFileTypes: true }); } catch (e) {
      if (first) return null; // a pasta do jogo não existe ou não abre
      denied++;
      continue;
    }
    first = false;
    // Um lote limitado evita erros de recursos em pastas com milhares de arquivos.
    for (let i = 0; i < entries.length; i += 32) {
      if (Date.now() > deadline) return null;
      await Promise.all(entries.slice(i, i + 32).map(async (e) => {
        const full = path.join(dir, e.name);
        if (e.isSymbolicLink()) return;
        if (e.isDirectory()) { stack.push(full); return; }
        try {
          const st = await fs.promises.lstat(full, { bigint: true });
          if (!st.isFile()) return;
          if (st.nlink > 1n && st.ino) {
            const key = `${st.dev}:${st.ino}`;
            if (linked.has(key)) return;
            linked.add(key);
          }
          bytes += Number(st.size);
          files++;
        } catch { denied++; }
      }));
    }
  }
  return { bytes, files, denied };
}

module.exports = { exists, isDir, readText, listDir, dirSize, dirSizeInfo };
