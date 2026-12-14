'use strict';

// As cinco molduras anteriores continuam disponíveis, inclusive em perfis migrados.
const frames = [
  ['none', 'Sem moldura', 'comum'],
  ['ring', 'Anel', 'comum'],
  ['moon', 'Lua', 'comum'],
  ['laurel', 'Laurel', 'comum', 'games', 5, 'jogos'],
  ['tide', 'Maré', 'rara'],
  ['sapphire', 'Safira', 'rara', 'minutes', 600, 'h de jogo'],
  ['swallow', 'Andorinha', 'rara', 'launches', 5, 'inícios de jogo'],
  ['compass', 'Rosa dos ventos', 'rara', 'achieved', 10, 'conquistas'],
  ['witch', 'Feiticeira', 'unica'],
  ['cat', 'Gato lunar', 'unica', 'favorites', 3, 'favoritos'],
  ['petals', 'Flor de lótus', 'unica', 'styled', 1, 'foto ou banner'],
  ['orbit', 'Planetário', 'unica', 'stores', 2, 'origens de jogos'],
  ['glow', 'Brilho', 'epica'],
  ['rainbow', 'Arco-íris', 'epica'],
  ['frost', 'Gelo astral', 'epica', 'minutes', 3000, 'h de jogo'],
  ['meteor', 'Perseidas', 'epica', 'launches', 25, 'inícios de jogo'],
  ['crown', 'Soberana', 'lendaria', 'minutes', 15000, 'h de jogo'],
  ['wings', 'Serafim', 'lendaria', 'achieved', 100, 'conquistas'],
  ['eclipse', 'Sol negro', 'lendaria', 'perfect', 1, 'jogo com 100%'],
  ['phoenix', 'Fênix', 'lendaria', 'maxGame', 6000, 'h no mesmo jogo'],
];

function computeFrames(context, earned = []) {
  return frames.map(([id, name, rarity, metric, goal, unit]) => {
    const value = Math.min(goal || 0, context[metric] || 0);
    const unlocked = !goal || value >= goal || earned.includes(id);
    const divisor = ['minutes', 'maxGame'].includes(metric) ? 60 : 1;
    return { id, name, rarity, unlocked,
      progress: goal ? Math.floor(100 * value / goal) : 100,
      hint: goal ? `${Math.floor(value / divisor)} / ${goal / divisor} ${unit}` : '' };
  });
}

module.exports = { computeFrames, ids: frames.map(([id]) => id) };
