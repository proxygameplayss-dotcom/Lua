'use strict';
/**
 * Insígnias do perfil. Comuns e raras são estáticas; épicas e lendárias são
 * animadas na interface; a única é desenhada pelo próprio jogador.
 * Todas são ganhas com o que a Lua já sabe da biblioteca, sem internet.
 */

const RARITIES = [
  { id: 'unica', name: 'Única' },
  { id: 'lendaria', name: 'Lendária' },
  { id: 'epica', name: 'Épica' },
  { id: 'rara', name: 'Rara' },
  { id: 'comum', name: 'Comum' },
];

const H = 60; // minutos por hora

const BADGES = [
  // Comuns
  { id: 'boas-vindas', name: 'Boas-vindas', desc: 'Criou sua conta na Lua.', rarity: 'comum', icon: 'moon', metric: 'account', goal: 1 },
  { id: 'explorador', name: 'Explorador', desc: 'Fez a primeira varredura dos discos.', rarity: 'comum', icon: 'compass', metric: 'scanned', goal: 1 },
  { id: 'colecionador', name: 'Colecionador', desc: 'Tenha 10 jogos na biblioteca.', rarity: 'comum', icon: 'stack', metric: 'games', goal: 10 },
  { id: 'com-estilo', name: 'Com estilo', desc: 'Coloque uma foto ou um banner no perfil.', rarity: 'comum', icon: 'camera', metric: 'styled', goal: 1 },
  { id: 'queridinhos', name: 'Queridinhos', desc: 'Marque 3 jogos como favoritos.', rarity: 'comum', icon: 'heart', metric: 'favorites', goal: 3 },
  // Raras
  { id: 'maratonista', name: 'Maratonista', desc: 'Some 50 horas de jogo.', rarity: 'rara', icon: 'hourglass', metric: 'minutes', goal: 50 * H },
  { id: 'multiloja', name: 'Multiloja', desc: 'Tenha jogos de 3 lojas diferentes.', rarity: 'rara', icon: 'shop', metric: 'stores', goal: 3 },
  { id: 'nomade', name: 'Nômade dos discos', desc: 'Tenha jogos em 2 discos ou mais.', rarity: 'rara', icon: 'drive', metric: 'drives', goal: 2 },
  { id: 'cacador', name: 'Caçador', desc: 'Desbloqueie 50 conquistas.', rarity: 'rara', icon: 'target', metric: 'achieved', goal: 50 },
  { id: 'na-pista', name: 'Na pista', desc: 'Abra jogos pela Lua 25 vezes.', rarity: 'rara', icon: 'rocket', metric: 'launches', goal: 25 },
  // Épicas (animadas)
  { id: 'veterano', name: 'Veterano', desc: 'Some 250 horas de jogo.', rarity: 'epica', icon: 'shieldStar', metric: 'minutes', goal: 250 * H },
  { id: 'alma-fiel', name: 'Alma fiel', desc: 'Jogue 100 horas um mesmo jogo.', rarity: 'epica', icon: 'flame', metric: 'maxGame', goal: 100 * H },
  { id: 'grande-biblioteca', name: 'Grande biblioteca', desc: 'Tenha 50 jogos na biblioteca.', rarity: 'epica', icon: 'library', metric: 'games', goal: 50 },
  { id: 'trofeus', name: 'Caçador de troféus', desc: 'Desbloqueie 250 conquistas.', rarity: 'epica', icon: 'trophy', metric: 'achieved', goal: 250 },
  // Lendárias (animadas)
  { id: 'lenda-da-lua', name: 'Lenda da Lua', desc: 'Some 1.000 horas de jogo.', rarity: 'lendaria', icon: 'crown', metric: 'minutes', goal: 1000 * H },
  { id: 'platina', name: 'Platina', desc: 'Faça todas as conquistas de um jogo.', rarity: 'lendaria', icon: 'gem', metric: 'perfect', goal: 1 },
  { id: 'incansavel', name: 'Incansável', desc: 'Jogue 500 horas um mesmo jogo.', rarity: 'lendaria', icon: 'bolt', metric: 'maxGame', goal: 500 * H },
  { id: 'acervo-lendario', name: 'Acervo lendário', desc: 'Tenha 100 jogos na biblioteca.', rarity: 'lendaria', icon: 'castle', metric: 'games', goal: 100 },
  // Única
  { id: 'unica', name: 'Insígnia única', desc: 'Só sua: escolha forma, ícone e cores.', rarity: 'unica', icon: 'custom', metric: 'account', goal: 1 },
];

const BADGE_IDS = BADGES.map((b) => b.id);

/** Lista de insígnias com progresso. ctx vem de LibraryStore.badgeContext(). */
function computeBadges(ctx = {}) {
  return BADGES.map((b) => {
    const value = Math.max(0, Number(ctx[b.metric]) || 0);
    const unlocked = value >= b.goal;
    return { ...b, value: Math.min(value, b.goal), goal: b.goal, unlocked, pct: Math.min(100, Math.round((value / b.goal) * 100)) };
  });
}

module.exports = { RARITIES, BADGES, BADGE_IDS, computeBadges };
