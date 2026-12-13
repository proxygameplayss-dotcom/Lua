'use strict';

function summarize(rows) {
  const groups = new Map();
  const labels = { Browser: 'Aplicativo', Tab: 'Interface', GPU: 'Gráficos', Utility: 'Serviços' };
  let cpu = 0, memory = 0;
  for (const row of rows) {
    const name = labels[row.type] || 'Outros';
    const part = groups.get(name) || { name, cpu: 0, memory: 0, count: 0 };
    const percent = Math.max(0, Number(row.cpu?.percentCPUUsage) || 0);
    const bytes = Math.max(0, Number(row.memory?.workingSetSize) || 0) * 1024;
    cpu += percent;
    memory += bytes;
    part.cpu += percent;
    part.memory += bytes;
    part.count++;
    groups.set(name, part);
  }
  if (!rows.length || !memory) throw Error('O sistema não informou o uso de memória.');
  return { cpu, memory, groups: [...groups.values()], count: rows.length, at: Date.now() };
}

function usageSampler(read, delay = 1000) {
  let pending = null;
  return () => {
    if (!pending) {
      read(); // inicia o intervalo de CPU do Electron
      pending = new Promise((done) => setTimeout(done, delay))
        .then(() => summarize(read())).finally(() => { pending = null; });
    }
    return pending;
  };
}

module.exports = { summarize, usageSampler };
