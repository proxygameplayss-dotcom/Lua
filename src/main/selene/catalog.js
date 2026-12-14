'use strict';

// Seleção incluída com o aplicativo. Sem preços, promoções ou imagens remotas.
const games = [
  ['Hades', 'acao roguelike indie narrativa'],
  ['Hades II', 'acao roguelike indie'],
  ['Dead Cells', 'acao roguelike plataforma indie'],
  ['Risk of Rain 2', 'acao roguelike tiro cooperativo'],
  ['Hollow Knight', 'aventura plataforma indie'],
  ['Celeste', 'plataforma indie narrativa'],
  ['Outer Wilds', 'aventura narrativa indie quebracabeca'],
  ['Portal 2', 'quebracabeca cooperativo aventura'],
  ['It Takes Two', 'cooperativo plataforma aventura'],
  ['Unravel Two', 'cooperativo plataforma quebracabeca'],
  ['Stardew Valley', 'fazenda simulacao casual indie cooperativo rpg'],
  ['Sun Haven', 'fazenda simulacao rpg cooperativo'],
  ['Fields of Mistria', 'fazenda simulacao casual rpg'],
  ['Spiritfarer', 'casual narrativa aventura cooperativo'],
  ['A Short Hike', 'casual aventura indie'],
  ['Unpacking', 'casual quebracabeca indie'],
  ['Terraria', 'sobrevivencia mundoaberto cooperativo indie'],
  ['Valheim', 'sobrevivencia mundoaberto cooperativo'],
  ['Subnautica', 'sobrevivencia mundoaberto aventura'],
  ['Project Zomboid', 'sobrevivencia terror cooperativo'],
  ['Resident Evil 2', 'terror sobrevivencia acao'],
  ['Phasmophobia', 'terror cooperativo multijogador'],
  ['Elden Ring', 'rpg acao mundoaberto cooperativo'],
  ['The Witcher 3', 'rpg mundoaberto narrativa'],
  ["Baldur's Gate 3", 'rpg estrategia narrativa cooperativo'],
  ['Divinity: Original Sin 2', 'rpg estrategia cooperativo'],
  ['Monster Hunter: World', 'rpg acao cooperativo'],
  ['Persona 5 Royal', 'rpg anime narrativa'],
  ['Path of Exile', 'rpg acao cooperativo multijogador', true],
  ['Warframe', 'tiro cooperativo rpg acao multijogador', true],
  ['Lost Ark', 'rpg acao multijogador cooperativo', true],
  ['Brawlhalla', 'luta plataforma multijogador', true],
  ['Dota 2', 'estrategia multijogador', true],
  ['Counter-Strike 2', 'tiro multijogador', true],
  ['Team Fortress 2', 'tiro multijogador', true],
  ['Trackmania', 'corrida esportes multijogador', true],
  ['Forza Horizon 5', 'mundoaberto corrida multijogador'],
  ['Assetto Corsa', 'simulacao corrida esportes'],
  ['Street Fighter 6', 'luta multijogador'],
  ['Age of Empires II: Definitive Edition', 'estrategia multijogador'],
  ['Slay the Spire', 'estrategia roguelike indie'],
  ['Balatro', 'estrategia roguelike indie'],
  ['Euro Truck Simulator 2', 'simulacao casual'],
];

const { normalizeTitle } = require('../covers');
const titles = games.map(([title, tags, free]) => ({
  title, genres: tags.split(' '), free: !!free, key: 'local:' + normalizeTitle(title), store: 'steam',
}));
function offlineCatalog(data) {
  const cache = Object.values(data.discoverCache || {}).flatMap((row) => row?.items || []);
  const all = new Map(titles.map((item) => [normalizeTitle(item.title), item]));
  for (const { title, genres, store, key } of cache) {
    const id = normalizeTitle(title);
    if (id && !all.has(id) && store !== 'epic') all.set(id, { title, genres: genres || [], store, key });
  }
  return [...all.values()].map((item) => ({ ...item, offline: true, images: [] }));
}
module.exports = { offlineCatalog };
