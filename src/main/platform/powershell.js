'use strict';
const { execFile } = require('child_process');

/**
 * Executa um script PowerShell e devolve a saída JSON já convertida.
 * Usa -EncodedCommand para evitar problemas de aspas e força UTF-8 na saída.
 */
function runPowerShell(script, { timeoutMs = 30000 } = {}) {
  const full = "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8\n$ErrorActionPreference = 'SilentlyContinue'\n$ProgressPreference = 'SilentlyContinue'\n" + script;
  const encoded = Buffer.from(full, 'utf16le').toString('base64');
  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
      { windowsHide: true, timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024, encoding: 'utf8' },
      (err, stdout) => {
        if (err && !stdout) return reject(err);
        const text = String(stdout || '').replace(/^﻿/, '').trim();
        if (!text) return resolve(null);
        try { resolve(JSON.parse(text)); } catch (e) { reject(new Error('Saída inválida do PowerShell: ' + e.message)); }
      }
    );
  });
}

module.exports = { runPowerShell };
