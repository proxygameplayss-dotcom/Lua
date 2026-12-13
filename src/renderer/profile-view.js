'use strict';
/*
 * Perfil e contas da Lua: tela de entrada (quem vai jogar?), criação de conta,
 * perfil com banner, foto (imagem ou GIF), moldura e insígnias.
 * Usa as funções e o estado de app.js e settings-view.js.
 */

/* ---------- ícones das insígnias ---------- */
const BI = {
  moon: 'M14 2.5a9.5 9.5 0 1 0 7.5 15.3A8 8 0 0 1 14 2.5Z',
  compass: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm4.6 5.4-6.4 2.8-2.8 6.4 6.4-2.8 2.8-6.4Z',
  stack: 'M4 5h16v3.2H4zM5 10.4h14v3.2H5zM6 15.8h12V19H6z',
  camera: 'M9 3h6l1.5 2H20a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h3.5L9 3Zm3 5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Zm0 2a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z',
  heart: 'M12 21s-7.5-4.6-9.6-9.3C1 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1C21 4.5 23 8.4 21.6 11.7 19.5 16.4 12 21 12 21Z',
  hourglass: 'M6 2h12v2h-1v3.5L13.5 12 17 16.5V20h1v2H6v-2h1v-3.5L10.5 12 7 7.5V4H6V2Zm3 2v2.8L12 10l3-3.2V4H9Zm3 10-3 3.2V20h6v-2.8L12 14Z',
  shop: 'M4 4h16l1 5a3 3 0 0 1-5 2.2A3 3 0 0 1 12 12a3 3 0 0 1-4-.8A3 3 0 0 1 3 9l1-5Zm1 9.5V20h14v-6.5a5 5 0 0 1-3-.3 5 5 0 0 1-4 .8 5 5 0 0 1-4-.8 5 5 0 0 1-3 .3Z',
  drive: 'M5 4h14l2 9v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5l2-9Zm1.6 2-1.5 7h13.8l-1.5-7H6.6ZM5 15v3h14v-3H5Zm11 .8a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z',
  target: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm0 2.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  rocket: 'M14 2c4 1 7 4 8 8l-6 6-2.5 5L11 18.5 5.5 13 3 10.5l5-2.5 6-6Zm1.5 5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM5 16l3 3-4.5 1.5L5 16Z',
  shieldStar: 'M12 2 20 5v6c0 5.2-3.4 9.4-8 11-4.6-1.6-8-5.8-8-11V5l8-3Zm0 5-1.5 3-3.3.5 2.4 2.3-.6 3.3 3-1.6 3 1.6-.6-3.3 2.4-2.3-3.3-.5L12 7Z',
  flame: 'M12 2c.8 3.4 5.5 5.6 5.5 11a5.5 5.5 0 1 1-11 0c0-2.6 1.3-4.3 2.7-5.5 0 2 .8 3.2 2 3.7C10.6 8.5 11 5.2 12 2Z',
  library: 'M3 4h4v16H3zM9 4h4v16H9zM14.6 4.8l3.9-1 3.6 15.4-3.9 1z',
  trophy: 'M7 2h10v2h4v3a5 5 0 0 1-4.6 5 5 5 0 0 1-3.4 2.8V17h3v2H8v-2h3v-2.2A5 5 0 0 1 7.6 12 5 5 0 0 1 3 7V4h4V2Zm0 4H5v1a3 3 0 0 0 2 2.8V6Zm10 0v3.8A3 3 0 0 0 19 7V6h-2ZM6 20h12v2H6v-2Z',
  crown: 'M3 7l4.5 4L12 4l4.5 7L21 7l-2 11H5L3 7Zm2 13h14v2H5z',
  gem: 'M7 3h10l4 6-9 12L3 9l4-6Zm1.3 2.2L6.1 8.4h3.6l1.2-3.2H8.3Zm4.8 0 1.2 3.2h3.6l-2.2-3.2h-2.6Z',
  bolt: 'M13 2 4 14h6l-1 8 9-12h-6l1-8Z',
  castle: 'M3 6h3v2h2V6h3v2h2V6h3v2h2V6h3v15h-7v-5a2 2 0 0 0-4 0v5H3V6Z',
  star: 'm12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  sword: 'M19 2h3v3l-9.5 9.5 1.8 1.8-1.4 1.4-1.8-1.8L8 18.5l1 1-1.4 1.4-3.5-3.5L5.5 16l1 1 2.6-3.1-1.8-1.8 1.4-1.4 1.8 1.8L19 2Z',
  gamepad: 'M7 6h10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.3 2.1L14.5 15h-5l-1.2 1.6A3.5 3.5 0 0 1 2 14.5V11a5 5 0 0 1 5-5Zm1 3.5V11H6.5v1.5H8V14h1.5v-1.5H11V11H9.5V9.5H8Zm8.5.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm-2 2a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z',
  leaf: 'M20 3C9 3 4 8 4 15c0 1.6.4 3 1 4.2L3 21.5 4.5 23l2.3-2.3c1.2.7 2.6 1 4.2 1 7 0 9-7 9-18.7ZM9 17c2-4 5-7 9-9-3 3-6 6-9 9Z',
  ghost: 'M12 2a8 8 0 0 1 8 8v12l-2.7-2-2.6 2-2.7-2-2.7 2-2.6-2L4 22V10a8 8 0 0 1 8-8Zm-3 7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm6 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  cat: 'M4 3l4 4h8l4-4v10a8 8 0 0 1-16 0V3Zm5 9a1.3 1.3 0 1 0 0 2.6A1.3 1.3 0 0 0 9 12Zm6 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm-3 3.5-1.2 1h2.4l-1.2-1Z',
  skull: 'M12 2c5 0 9 3.6 9 8.5 0 2.7-1.3 4.6-3 5.7V20h-2.5v-2h-1.5v2h-4v-2H8.5v2H6v-3.8c-1.7-1.1-3-3-3-5.7C3 5.6 7 2 12 2Zm-3.5 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  music: 'M9 3h12v13.5a3.5 3.5 0 1 1-2-3.2V8h-8v10.5A3.5 3.5 0 1 1 9 15.3V3Z',
  lock: 'M12 2a5 5 0 0 1 5 5v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h1V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v3h6V7a3 3 0 0 0-3-3Z',
};
const BADGE_SHAPES = {
  shield: 'M32 4 54 12v18c0 14-9.5 24-22 30C19.5 54 10 44 10 30V12Z',
  circle: 'M32 5a27 27 0 1 1 0 54 27 27 0 0 1 0-54Z',
  hexagon: 'M32 4 56 18v28L32 60 8 46V18Z',
  star: 'M32 3l7.6 9.8 12.2-2.4-1.6 12.4L61 30l-10.8 7.2 1.6 12.4-12.2-2.4L32 57l-7.6-9.8-12.2 2.4 1.6-12.4L3 30l10.8-7.2-1.6-12.4 12.2 2.4Z',
  nova: 'M32 2L40 19L60 15L49 32L60 49L40 45L32 62L24 45L4 49L15 32L4 15L24 19Z',
  ticket: 'M5 12H59V24Q45 32 59 40V52H5V40Q19 32 5 24Z',
  heart: 'M32 59L8 35C-7 12 18 -4 32 14C46 -4 71 12 56 35Z',
  crest: 'M32 3L44 14L60 10L55 41L32 60L9 41L4 10L20 14Z',
  diamond: 'M32 3 60 32 32 61 4 32Z',
};
const SHAPE_NAMES = { shield: 'Escudo', circle: 'Círculo', hexagon: 'Hexágono', star: 'Roseta', diamond: 'Losango', nova: 'Supernova', ticket: 'Ingresso', heart: 'Coração', crest: 'Brasão' };
const UNIQUE_ICON_IDS = ['moon', 'star', 'heart', 'crown', 'sword', 'gamepad', 'flame', 'leaf', 'gem', 'ghost', 'cat', 'bolt', 'skull', 'music', 'rocket', 'trophy', 'camera', 'compass', 'hourglass', 'castle', 'target', 'library'];
const RARITY = {
  comum: { name: 'Comum', a: '#d5dae3', b: '#7b8494', shape: 'circle', ic: '#ffffff' },
  rara: { name: 'Rara', a: '#7fd0ff', b: '#2563eb', shape: 'hexagon', ic: '#ffffff' },
  epica: { name: 'Épica', a: '#e3a3ff', b: '#7c3aed', shape: 'shield', ic: '#ffffff' },
  lendaria: { name: 'Lendária', a: '#ffe9a3', b: '#f08a0c', shape: 'star', ic: '#fffaf0' },
  unica: { name: 'Única', a: '#9aa7ff', b: '#5b5fe0', shape: 'shield', ic: '#ffffff' },
};

// Silhueta, facetas de luz e detalhes de cada peça, em uma grade de 64 px.
const JEWELS = {
  moon: ['#adfff4','#15cec9','#4850cb',
    'M40 6A26 26 0 1 0 58 42C35 51 18 22 40 6Z',
    'M40 6Q9 13 13 39L7 32Q8 10 40 6M14 49Q40 66 58 42L38 49Z',
    'M46 11L49 21L58 24L49 27L46 37L43 27L34 24L43 21Z'],
  compass: ['#9feaff','#3687ff','#3e2aaf',
    'M32 2L39 10Q53 14 55 25L62 32L55 39Q52 52 39 55L32 62L25 55Q12 52 9 39L2 32L9 25Q12 12 25 9Z',
    'M32 2V32H2L9 25Q12 12 25 9ZM32 62V32H62L55 39Q52 52 39 55Z',
    'M48 15L37 37L15 49L27 27ZM29 32A3 3 0 1 0 35 32A3 3 0 1 0 29 32'],
  stack: ['#fff2ab','#ffac38','#ed426a',
    'M4 42L32 27L60 42V47L32 61L4 47ZM4 28L32 13L60 28V33L32 47L4 33ZM4 18L32 4L60 18V23L32 37L4 23Z',
    'M4 18L32 4L60 18L32 32ZM4 33L32 47V52L4 38ZM4 47L32 61V56L4 42Z',
    'M20 18L32 12L44 18L32 24Z'],
  camera: ['#ffdbed','#ff6adb','#8131de',
    'M5 22Q5 16 11 16H18L22 9H42L46 16H53Q59 16 59 22V48Q59 54 53 54H11Q5 54 5 48Z',
    'M5 25H59V30H5ZM12 54L41 25H54L25 54Z',
    'M32 20A14 14 0 1 0 32 48A14 14 0 1 0 32 20M32 25A9 9 0 1 0 32 43A9 9 0 1 0 32 25M12 20H18V23H12Z'],
  heart: ['#ffc6c4','#ff4268','#b318aa',
    'M32 59L9 36C-6 18 16 -4 32 14C48 -4 70 18 55 36Z',
    'M32 14L21 30L9 36L4 21L16 10ZM32 59L21 30H44ZM44 30L53 11L60 25Z',
    'M12 23Q13 13 23 15L20 18L16 24Z'],
  hourglass: ['#baffff','#13aaff','#5a39e9',
    'M12 5H52V12H48V19L37 32L48 45V52H52V59H12V52H16V45L27 32L16 19V12H12Z',
    'M12 5H52L46 9H12ZM16 12H24L32 32L16 19ZM12 52H52L42 56H12Z',
    'M23 19H41L32 31ZM21 49L32 39L43 49ZM31 33H33V37H31Z'],
  shop: ['#b8ffcd','#0fdab2','#2065da',
    'M12 9H52L60 25Q60 32 55 33V55H9V33Q4 32 4 25Z',
    'M4 25L12 9H52L60 25ZM10 36H54V40H10Z',
    'M20 9H27L25 26Q21 34 15 26ZM37 9H44L49 26Q43 34 39 26ZM17 39H30V49H17ZM37 39H47V55H37Z'],
  drive: ['#b2faff','#4283ff','#8220cd',
    'M14 9H50L60 37V50L55 55H9L4 50V37Z',
    'M14 9H50L4 37ZM4 37H60L55 41H9Z',
    'M15 45H35V49H15ZM46 44H51V49H46ZM24 20H43L41 23H22Z'],
  target: ['#ffe6ac','#ff7359','#bd146b',
    'M30 8A26 26 0 1 0 30 60A26 26 0 1 0 30 8Z',
    'M30 8V34H4A26 26 0 0 1 30 8M30 34H56A26 26 0 0 1 30 60Z',
    'M30 16A18 18 0 1 0 30 52A18 18 0 1 0 30 16M30 21A13 13 0 1 0 30 47A13 13 0 1 0 30 21M25 39L29 30L49 10L50 6L58 2L56 10L62 11L53 17L49 16Z'],
  rocket: ['#dcfcff','#58c2ff','#4647f4',
    'M12 33L6 26L15 18L25 19Q39 2 59 5Q62 25 45 39L46 49L38 58L31 52L20 51L13 44Z',
    'M13 44L59 5Q39 2 25 19L12 33ZM3 61L10 45L19 54Z',
    'M39 16A9 9 0 1 0 39 34A9 9 0 1 0 39 16M39 20A5 5 0 1 0 39 30A5 5 0 1 0 39 20M9 55L14 48L16 50Z'],
  shieldStar: ['#ffd2ff','#b268ff','#5023cf',
    'M32 5L48 12V21L63 14L59 27L52 30L58 29L53 38L46 40Q42 52 32 60Q22 52 18 40L11 38L6 29L12 30L5 27L1 14L16 21V12Z',
    'M32 5V60L21 38L16 12ZM1 14L16 21V27L5 23ZM63 14L48 21V27L59 23Z',
    'M32 14L36 23L46 25L39 32L40 42L32 37L24 42L25 32L18 25L28 23Z'],
  flame: ['#ffdda2','#ff4eaa','#7421ec',
    'M30 2Q50 16 46 28L52 20C68 50 41 65 26 60Q3 54 10 27L17 35Q15 22 26 17Z',
    'M30 2Q50 16 46 28L38 40L35 22L25 29L26 17ZM10 27L25 56L13 48Z',
    'M32 25C39 38 49 50 32 57C17 53 22 39 26 37L29 43Z'],
  library: ['#f6caff','#c05aff','#5027dd',
    'M5 10H19V54H5ZM21 5H35V54H21ZM36 15L49 10L61 50L48 55ZM3 56H61V61H3Z',
    'M5 10H11V54H5ZM21 5H27V54H21ZM36 15L42 13L54 52L48 55Z',
    'M5 18H19V23H5ZM21 38H35V43H21ZM39 24L52 19L54 25L41 30Z'],
  trophy: ['#fff6bb','#ffaf33','#db3c9e',
    'M14 7H50V13H62L58 30L46 36L36 42V50L49 53V59H15V53L28 50V42L18 36L6 30L2 13H14ZM14 19H9L11 26L16 29ZM50 19H55L53 26L48 29Z',
    'M14 7H31V41L20 34ZM15 53H49L42 56H15Z',
    'M32 12L36 20L45 21L38 27L40 36L32 31L24 36L26 27L19 21L28 20Z'],
  crown: ['#fff9ac','#ffb122','#ef4560',
    'M2 16L19 27L32 4L45 27L62 16L53 49H11ZM11 52H53V58H11Z',
    'M2 16L19 27L11 49ZM32 4V49L19 27ZM62 16L45 27L53 49ZM11 52H53L39 55H11Z',
    'M32 20L40 32L32 44L24 32ZM10 29L17 34L14 40ZM54 29L47 34L50 40Z'],
  gem: ['#efffff','#51e2ff','#8237fc',
    'M4 23L17 6H47L60 23L32 60Z',
    'M4 23L17 6L21 23ZM21 23L32 6L43 23ZM60 23L43 23L32 60ZM21 23H43L32 60Z',
    'M4 23H60L43 26H21ZM17 6L32 6L21 21ZM43 21L47 6L60 23Z'],
  bolt: ['#fffdd4','#ffce18','#ff4c20',
    'M37 2L8 36H25L17 62L57 22H38L47 2Z',
    'M37 2L8 36L31 29L47 2ZM17 62L31 29L57 22Z',
    'M35 11L17 32L28 29Z'],
  castle: ['#fff0ae','#ff9354','#be2d9e',
    'M5 19H10V25H15V19H20V33H23V12L32 3L41 12V33H44V19H49V25H54V19H59V58H5Z',
    'M5 29H20V58H5ZM23 12L32 3V33H23ZM44 29H59V58H44Z',
    'M26 58V46Q32 37 38 46V58ZM29 17H35V26H29ZM10 35H15V44H10ZM49 35H54V44H49Z'],
};

let badgeUid = 0;
function badgeSvg(b, { size = 56, unique = null } = {}) {
  const u = unique || {};
  const base = u.color || RARITY.unica.b;
  const [light, mid, dark, shape, facets, motif] = JEWELS[b.icon] || [
    u.edge || window.LuaTheme.mix(base, '#ffffff', 0.55), base, u.second || window.LuaTheme.mix(base, '#000000', 0.45),
    BADGE_SHAPES[u.shape] || BADGE_SHAPES.shield, 'M0 0H64L0 50ZM64 64H12L64 36Z', '',
  ];
  const id = `bd${++badgeUid}`;
  const custom = b.rarity === 'unica';
  const trim = custom ? u.trim || 'stars' : 'stars';
  const detail = custom ? ({
    stripes: 'M0 8L10 0H22L0 22ZM0 36L36 0H48L0 48ZM0 62L62 0H74L10 64ZM24 64L64 24V36L36 64ZM50 64L64 50V62L62 64Z',
    dots: Array.from({ length: 64 }, (_, n) => `M${4 + n % 8 * 8} ${3 + Math.floor(n / 8) * 8}a1.4 1.4 0 1 0 0 2.8a1.4 1.4 0 1 0 0-2.8`).join(''),
    satin: 'M0 0H64V18Q32 46 0 22ZM0 58Q32 40 64 53V64H0Z',
    plain: 'M0 0',
  })[u.texture] || facets : facets;
  const animated = b.unlocked && ['epica', 'lendaria'].includes(b.rarity);
  return `<span class="bdg r-${b.rarity} ${b.unlocked ? '' : 'locked'}" style="--bs:${size}px;--gem:${mid}">
    ${animated && b.rarity === 'lendaria' ? '<span class="aura"></span><i class="spk s1"></i><i class="spk s2"></i><i class="spk s3"></i>' : ''}
    <svg viewBox="0 0 64 66" aria-hidden="true"><defs>
      <linearGradient id="${id}g" x2=".36" y2="1"><stop stop-color="${light}"/><stop offset=".5" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
      <clipPath id="${id}c"><path d="${shape}" clip-rule="evenodd"/></clipPath></defs>
      ${trim === 'wings' ? `<path d="M20 24L-3 13L3 28L14 32L3 31L13 42L28 40H36L51 42L61 31L50 32L61 28L67 13L44 24Z" fill="url(#${id}g)" stroke="${light}" stroke-width="2"/>` : ''}
      <path d="${shape}" fill="${dark}" transform="translate(0 3)" stroke="${dark}" stroke-linejoin="round" stroke-width="2" fill-rule="evenodd"/>
      <path d="${shape}" fill="url(#${id}g)" stroke="${light}" stroke-width="1.3" stroke-linejoin="round" fill-rule="evenodd"/>
      <g clip-path="url(#${id}c)"><path d="${detail}" fill="white" opacity=".32"/>
        ${animated ? '<rect class="shine" x="-10" y="-12" width="14" height="90" fill="#fff" opacity=".45"/>' : ''}
      </g>
      ${motif ? `<path d="${motif}" fill="#fffdf3" fill-rule="evenodd"/>` : `<path d="${BI[u.icon] || BI.moon}" transform="translate(32 32) scale(${(u.scale || 100) * 0.015}) translate(-12 -12)" fill="${esc(u.iconColor || '#ffffff')}" fill-rule="evenodd"/>`}
      ${trim === 'double' ? `<path d="${shape}" fill="none" stroke="${light}" stroke-width="2" transform="translate(32 32) scale(.82) translate(-32 -32)"/>` : ''}
      ${trim === 'crown' ? '<path d="M16 1L25 6L32-4L39 6L48 1L44 13H20Z" fill="#ffcb4d" stroke="#fff5ba" stroke-width="1.5"/>' : ''}
      ${trim === 'stars' ? '<path d="M12 3L14 9L20 11L14 13L12 19L10 13L4 11L10 9ZM53 45L55 50L60 52L55 54L53 59L51 54L46 52L51 50Z" fill="#fff"/>' : ''}
    </svg></span>`;
}

/* ---------- avatar ---------- */
function avatarHtml(p, cls = '') {
  const frame = p && p.frame ? `frame-${p.frame}` : '';
  let inner;
  if (p && p.avatar) inner = `<img alt="" src="${esc(coverUrl(p.avatar))}"/>`;
  else if (p && p.name) inner = esc(p.name.trim()[0].toUpperCase());
  else inner = CI.user;
  const av = `<span class="avatar ${cls} ${frame}">${inner}</span>`;
  const decor = frameArt(p?.frame);
  if (decor) return `<span class="av-wrap decorated ${cls}">${av}${decor}</span>`;
  if (!(p && p.frame === 'moon') || cls.includes('side')) return av;
  const size = cls.includes('big') ? 40 : 24;
  return `<span class="av-wrap ${cls}">${av}<span class="av-moon">${window.LuaTheme.moonIcon(window.LuaTheme.computeLook(state.settings).theme, size, state.settings)}</span></span>`;
}

/* ---------- dados ---------- */
let profileTimer = null;
let pendingProfile = {};
async function loadProfile() {
  const r = await call(() => api.getProfile());
  if (r) {
    cfg.profile = r.profile;
    cfg.stats = r.stats;
    cfg.frames = r.frames || [];
    cfg.badges = r.badges || [];
    cfg.rarities = r.rarities || [];
    state.accounts = { accounts: r.accounts || [], current: r.current || null, needsLogin: Boolean(r.needsLogin), keepSignedIn: Boolean(r.keepSignedIn) };
  }
  renderSideProfile();
}

function saveProfileSoon(patch) {
  pendingProfile = { ...pendingProfile, ...patch };
  cfg.profile = { ...cfg.profile, ...patch };
  clearTimeout(profileTimer);
  profileTimer = setTimeout(flushProfile, 400);
}

async function flushProfile() {
  clearTimeout(profileTimer);
  if (!Object.keys(pendingProfile).length) return;
  const patch = pendingProfile;
  pendingProfile = {};
  const p = await call(() => api.setProfile(patch));
  if (p) { cfg.profile = { ...p, ...pendingProfile }; renderSideProfile(); }
}

async function saveProfile(patch, { rerender = true } = {}) {
  const p = await call(() => api.setProfile(patch));
  if (!p) return null;
  cfg.profile = p;
  renderSideProfile();
  if (rerender) { await loadProfile(); rerenderPage(); }
  return p;
}

/* ---------- barra lateral ---------- */
function renderSideProfile() {
  const el = document.getElementById('sideProfile');
  if (!el) return;
  const p = cfg.profile || {};
  const acc = state.accounts && state.accounts.current;
  const name = p.name || (acc && acc.username) || 'Seu perfil';
  const sub = acc ? `@${acc.username}` : (state.accounts.accounts.length ? 'Entrar' : 'Criar conta');
  el.innerHTML = `${avatarHtml(p, 'side')}<span class="who"><b>${esc(name)}</b><span>${esc(sub)}</span></span>`;
}

/* ---------- tela Perfil ---------- */
const fmtProgress = (b) => (['minutes', 'maxGame'].includes(b.metric) ? `${Math.floor(b.value / 60).toLocaleString('pt-BR')} de ${(b.goal / 60).toLocaleString('pt-BR')} h` : `${b.value.toLocaleString('pt-BR')} de ${b.goal.toLocaleString('pt-BR')}`);

function pageProfile() {
  const p = cfg.profile || { name: '', phrase: '', favoriteGameId: '', avatar: '', banner: '', frame: 'ring', showcase: [], unique: {} };
  const st = cfg.stats || { minutes: 0, played: 0, achieved: 0, achTotal: 0 };
  const acc = state.accounts.current;
  const games = state.library.games.slice().sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
  const fav = games.find((g) => g.id === p.favoriteGameId);
  const options = `<option value="">Nenhum</option>${games.map((g) => `<option value="${esc(g.id)}" ${g.id === p.favoriteGameId ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}`;
  const badges = cfg.badges || [];
  const byId = Object.fromEntries(badges.map((b) => [b.id, b]));
  const showcase = (p.showcase || []).map((id) => byId[id]).filter((b) => b && b.unlocked);
  const top = state.library.games.filter((g) => g.playMinutes > 0).sort((a, b) => b.playMinutes - a.playMinutes).slice(0, 5);
  const max = top.length ? top[0].playMinutes : 1;
  const topHtml = top.length ? top.map((g) => `<div class="top-item" data-open="${esc(g.id)}" style="cursor:pointer"><div class="thumb">${coverHtml(g)}</div><div class="tt"><b>${esc(g.title)}</b><span class="bar"><i style="width:${Math.max(3, (g.playMinutes / max) * 100).toFixed(1)}%"></i></span></div><div class="th">${hoursText(g.playMinutes)}</div></div>`).join('')
    : '<div class="note" style="padding:0">Ainda sem horas registradas. Abra um jogo e a Lua começa a contar.</div>';
  const bannerStyle = p.banner ? '' : `style="--bc:${esc(p.bannerColor || 'var(--accent-2)')}"`;
  const unlocked = badges.filter((b) => b.unlocked).length;

  const cta = !acc ? `<div class="acc-cta"><div class="grow"><b>Crie sua conta na Lua</b><span>Nome do perfil, @usuário e senha. Cada pessoa do computador pode ter a sua.</span></div><button class="btn primary" data-action="acc-create">Criar conta</button></div>`
    : !acc.hasPassword ? `<div class="acc-cta soft"><div class="grow"><b>Sua conta ainda não tem senha</b><span>Defina uma senha para que só você entre no seu perfil.</span></div><button class="btn" data-action="acc-password">Definir senha</button></div>` : '';

  return pageTitle('Perfil', 'Quem joga por aqui.') + cta + `
    <div class="pf-card">
      <div class="pf-banner ${p.banner ? 'has-img' : ''}" ${bannerStyle}>
        ${p.banner ? `<img alt="" src="${esc(coverUrl(p.banner))}"/>` : ''}
      </div>
      <div class="pf-body">
        <button class="avatar-big" data-action="pick-avatar" title="Trocar foto de perfil (imagem ou GIF)">${avatarHtml(p, 'big')}<span class="cam">${CI.camera}<span>Trocar foto</span></span></button>
        <div class="pf-id">
          <input class="p-name" data-profile="name" maxlength="40" placeholder="Nome do perfil" value="${esc(p.name)}" spellcheck="false" aria-label="Nome do perfil"/>
          <div class="p-user">${acc ? `@${esc(acc.username)}` : 'sem conta'}${acc ? `<button class="link-btn" data-action="acc-username">editar</button>` : ''}</div>
          ${showcase.length ? `<div class="pf-showcase">${showcase.map((b) => `<button class="sc-item" data-badge="${b.id}" title="${esc(badgeName(b, p))}">${badgeSvg(b, { size: 34, unique: p.unique })}</button>`).join('')}</div>` : ''}
        </div>
        <div class="p-row">
          <textarea class="p-phrase" data-profile="phrase" maxlength="120" placeholder="Escreva uma frase sua…" spellcheck="false">${esc(p.phrase)}</textarea>
          <label class="p-fav" title="Escolher jogo favorito">
            <div class="pf-cover">${fav ? coverHtml(fav) : CI.gamepad}</div>
            <div class="pf-txt"><small>Jogo favorito</small><b>${fav ? esc(fav.title) : 'Escolher…'}</b></div>
            <select data-profile="favoriteGameId" aria-label="Jogo favorito">${options}</select>
          </label>
        </div>
      </div>
    </div>
    <div class="stats">
      <div class="stat"><div class="sic">${CI.clock}</div><div><div class="n">${hoursText(st.minutes)}</div><div class="l">Horas jogadas</div></div></div>
      <div class="stat"><div class="sic">${CI.gamepad}</div><div><div class="n">${st.played}</div><div class="l">${st.played === 1 ? 'Jogo jogado' : 'Jogos jogados'}${st.games ? ` de ${st.games}` : ''}</div></div></div>
      <div class="stat"><div class="sic">${CI.trophy}</div><div><div class="n">${st.achieved}</div><div class="l">Conquistas totais${st.achTotal ? ` de ${st.achTotal}` : ''}</div></div></div>
    </div>
    <div class="panel"><h3>Personalizar perfil</h3>
      <div class="setting"><div class="txt"><div class="t">Foto de perfil</div><div class="d">Imagem ou GIF animado (até 15 MB).</div></div><button class="btn small" data-action="pick-avatar">${CI.camera} Trocar foto</button>${p.avatar ? '<button class="btn small ghost" data-action="remove-avatar">Remover</button>' : ''}</div>
      <div class="setting"><div class="txt"><div class="t">Banner</div><div class="d">Imagem ou GIF animado no fundo do cartão (até 25 MB). Sem banner, vale a cor ao lado.</div></div>
        <div class="color-mini"><input type="color" data-pcolor="bannerColor" value="${esc(p.bannerColor || window.LuaTheme.computeLook(state.settings).accent2)}" aria-label="Cor do banner"/></div>
        <button class="btn small" data-action="pick-banner">${CI.camera} ${p.banner ? 'Trocar' : 'Escolher'}</button>${p.banner ? '<button class="btn small ghost" data-action="remove-banner">Remover</button>' : ''}</div>
      <div class="group-label" style="padding-top:12px">Moldura da foto</div>
      ${framePicker(p)}
    </div>
    ${badgesPanel(badges, p, unlocked)}
    <div class="panel"><h3>Mais jogados</h3><div class="top-list">${topHtml}</div>
      <div class="note">As horas vêm da Steam e do tempo que a Lua mede enquanto um jogo de qualquer loja está aberto. As conquistas vêm da Steam.</div></div>
    ${accountPanel(acc)}`;
}

let activeBadge = null;
const badgeName = (b, p) => b.rarity === 'unica' && p.unique?.name || b.name;

function badgesPanel(badges, p, unlocked) {
  if (!badges.length) return '';
  const sc = new Set(p.showcase || []);
  const current = badges.find((b) => b.id === activeBadge) || badges.find((b) => b.unlocked && sc.has(b.id)) || badges[0];
  const group = (earned, title) => {
    const items = badges.filter((b) => b.unlocked === earned);
    if (!items.length) return '';
    return `<h4>${title}</h4><div class="badge-grid">${items.map((b) => {
      const label = esc(badgeName(b, p));
      return `<button class="badge-tile" data-badge="${b.id}" aria-pressed="${current === b}" title="${label}" aria-label="${label}">
        ${badgeSvg(b, { size: 40, unique: p.unique })}
        ${earned ? (sc.has(b.id) ? check : '') : `<svg class="lock" viewBox="0 0 24 24"><path d="${BI.lock}" fill-rule="evenodd"/></svg>`}
      </button>`;
    }).join('')}</div>`;
  };
  const r = RARITY[current.rarity];
  return `<section class="panel badges"><h3><span class="grow">Insígnias</span><span class="pill accent">${unlocked} de ${badges.length}</span></h3>
    <div class="badge-gallery">
      <div>${group(true, 'Conquistadas')}${group(false, 'Para desbloquear')}</div>
      <div class="badge-detail" aria-live="polite" style="--tone:${r.b}">
        <div class="badge-art">${badgeSvg(current, { size: 112, unique: p.unique })}</div>
        <strong data-badge-name>${esc(badgeName(current, p))}</strong>
        <span class="rarity">${r.name} · ${current.unlocked ? 'Conquistada' : 'Bloqueada'}</span>
        <p>${esc(current.desc)}</p>
        ${current.unlocked ? `<button class="btn small ${sc.has(current.id) ? '' : 'primary'}" data-showcase="${current.id}">${sc.has(current.id) ? 'Tirar do perfil' : 'Mostrar no perfil'} (${sc.size}/3)</button>` :
          `<span class="bar"><i style="width:${current.pct}%"></i></span><small>${esc(fmtProgress(current))}</small>`}
      </div>
    </div>
    ${current.rarity === 'unica' ? uniqueEditor(p.unique || {}) : ''}
  </section>`;
}

function uniqueEditor(u) {
  const shapes = Object.keys(BADGE_SHAPES).map((id) => `<button class="u-shape ${u.shape === id ? 'active' : ''}" data-ushape="${id}" title="${SHAPE_NAMES[id]}"><svg viewBox="0 0 64 64"><path d="${BADGE_SHAPES[id]}"/></svg></button>`).join('');
  const icons = UNIQUE_ICON_IDS.map((id) => `<button class="u-icon ${u.icon === id ? 'active' : ''}" data-uicon="${id}"><svg viewBox="0 0 24 24"><path d="${BI[id]}" fill-rule="evenodd"/></svg></button>`).join('');
  const picks = (key, label, options) => `<div class="ue-row"><span class="ue-l">${label}</span><div class="ue-opts">${options.map(([v,n]) =>
    `<button class="g-chip ${u[key] === v ? 'on' : ''}" data-ukey="${key}" data-uv="${v}">${n}</button>`).join('')}</div></div>`;
  return `<div class="unique-ed">
    <div class="ue-row"><span class="ue-l">Nome</span><input class="ue-name" data-uname maxlength="24" value="${esc(u.name || '')}" spellcheck="false" aria-label="Nome da insígnia única"/></div>
    <div class="ue-row"><span class="ue-l">Forma</span><div class="ue-opts">${shapes}</div></div>
    <div class="ue-row"><span class="ue-l">Ícone</span><div class="ue-opts">${icons}</div></div>
    ${picks('texture', 'Textura', [['crystal','Cristal'],['satin','Cetim'],['dots','Pontos'],['stripes','Listras'],['plain','Lisa']])}
    ${picks('trim', 'Adorno', [['stars','Estrelas'],['double','Contorno'],['wings','Asas'],['crown','Coroa'],['none','Nenhum']])}
    ${picks('scale', 'Tamanho', [[70,'70%'],[85,'85%'],[100,'100%'],[115,'115%'],[125,'125%']])}
    <div class="ue-row"><span class="ue-l">Cores</span><div class="ue-opts">
      <label class="ue-color"><input type="color" data-ucolor="color" value="${esc(u.color || '#7d8cff')}"/><span>Cor da insígnia</span></label>
      <label class="ue-color"><input type="color" data-ucolor="second" value="${esc(u.second || window.LuaTheme.mix(u.color || '#7d8cff', '#000000', .45))}"/>Degradê</label>
      <label class="ue-color"><input type="color" data-ucolor="edge" value="${esc(u.edge || '#c7d4ff')}"/>Borda</label>
      <label class="ue-color"><input type="color" data-ucolor="iconColor" value="${esc(u.iconColor || '#ffffff')}"/><span>Cor do ícone</span></label></div></div>
  </div>`;
}

function accountPanel(acc) {
  const others = (state.accounts.accounts || []).length;
  if (!acc) {
    return `<div class="panel"><h3>Conta</h3>
      <div class="setting"><div class="txt"><div class="t">Sem conta</div><div class="d">${others ? 'Há contas neste computador. Entre em uma delas ou crie a sua.' : 'Crie uma conta para ter perfil próprio, @usuário e senha.'}</div></div>
        ${others ? '<button class="btn small" data-action="acc-switch">Entrar</button>' : ''}<button class="btn small primary" data-action="acc-create">Criar conta</button></div></div>`;
  }
  return `<div class="panel"><h3>Conta</h3>
    <div class="setting"><div class="txt"><div class="t">Nome de usuário</div><div class="d">@${esc(acc.username)}</div></div><button class="btn small" data-action="acc-username">Alterar</button></div>
    <div class="setting"><div class="txt"><div class="t">Senha ${acc.hasPassword ? '<span class="pill ok">protegida</span>' : '<span class="pill warn">sem senha</span>'}</div><div class="d">${acc.hasPassword ? 'A Lua pede a senha ao entrar nesta conta.' : 'Qualquer pessoa neste computador entra no seu perfil.'}</div></div>
      <button class="btn small" data-action="acc-password">${acc.hasPassword ? 'Alterar senha' : 'Definir senha'}</button>${acc.hasPassword ? '<button class="btn small ghost" data-action="acc-remove-password">Remover</button>' : ''}</div>
    ${acc.hasPassword ? `<label class="setting"><div class="txt"><div class="t">Manter conectado</div><div class="d">Entra direto nesta conta ao abrir a Lua, sem pedir a senha.</div></div><span class="switch"><input type="checkbox" data-keep-signed ${state.accounts.keepSignedIn ? 'checked' : ''}/><span></span></span></label>` : ''}
    <div class="setting"><div class="txt"><div class="t">Outras contas</div><div class="d">${others > 1 ? `${others} contas neste computador.` : 'Só a sua por enquanto.'}</div></div><button class="btn small" data-action="acc-switch">Trocar de conta</button><button class="btn small" data-action="acc-create">Criar outra</button></div>
    <div class="setting"><div class="txt"><div class="t">Sair</div><div class="d">Volta para a tela "Quem vai jogar?".</div></div><button class="btn small" data-action="acc-logout">Sair da conta</button></div>
    <div class="setting danger"><div class="txt"><div class="t">Excluir conta</div><div class="d">Apaga o perfil, a foto, o banner e as preferências desta conta. Os jogos e as horas jogadas continuam na biblioteca.</div></div><button class="btn small danger" data-action="acc-delete">Excluir</button></div>
    <div class="note">A senha fica só neste computador, guardada como um código que não dá para reverter. Ela protege o seu perfil de quem usa o mesmo PC; não criptografa os arquivos.</div>
  </div>`;
}

/* ---------- janelas de conta ---------- */
function field(id, label, { type = 'text', value = '', placeholder = '', prefix = '', max = 60, auto = 'off' } = {}) {
  return `<label class="fld"><span>${label}</span><div class="fld-in">${prefix ? `<i>${prefix}</i>` : ''}<input id="${id}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" maxlength="${max}" autocomplete="${auto}" spellcheck="false"/></div></label>`;
}

function usernameModal() {
  const acc = state.accounts.current;
  openModal(`<div class="kicker">Conta</div><h2>Nome de usuário</h2><p class="muted">Aparece embaixo do nome do perfil. Letras sem acento, números, ponto e sublinhado.</p>
    ${field('fUser', 'Usuário', { value: acc ? acc.username : '', prefix: '@', max: 20 })}<div class="form-err" id="fErr"></div>
    <div class="modal-actions"><button class="btn ghost" data-close-modal>Cancelar</button><button class="btn primary" data-action="acc-save-username">Salvar</button></div>`, 'form');
}

function passwordModal() {
  const acc = state.accounts.current;
  openModal(`<div class="kicker">Conta</div><h2>${acc.hasPassword ? 'Alterar senha' : 'Definir senha'}</h2><p class="muted">Pelo menos 4 caracteres. A Lua não consegue recuperar a senha: a dica ajuda você a lembrar.</p>
    ${acc.hasPassword ? field('fCur', 'Senha atual', { type: 'password', max: 128, auto: 'current-password' }) : ''}
    ${field('fNew', 'Nova senha', { type: 'password', max: 128, auto: 'new-password' })}
    ${field('fNew2', 'Repita a nova senha', { type: 'password', max: 128, auto: 'new-password' })}
    ${field('fHint', 'Dica (opcional)', { value: acc.hint || '', placeholder: 'Algo que só você entende', max: 60 })}<div class="form-err" id="fErr"></div>
    <div class="modal-actions"><button class="btn ghost" data-close-modal>Cancelar</button><button class="btn primary" data-action="acc-save-password">Salvar senha</button></div>`, 'form');
}

function removePasswordModal() {
  openModal(`<div class="kicker">Conta</div><h2>Remover a senha</h2><p class="muted">Sem senha, qualquer pessoa neste computador entra no seu perfil.</p>
    ${field('fCur', 'Senha atual', { type: 'password', max: 128, auto: 'current-password' })}<div class="form-err" id="fErr"></div>
    <div class="modal-actions"><button class="btn ghost" data-close-modal>Cancelar</button><button class="btn primary" data-action="acc-confirm-remove-password">Remover senha</button></div>`, 'form');
}

function deleteModal() {
  const acc = state.accounts.current;
  openModal(`<div class="kicker">Conta</div><h2>Excluir @${esc(acc.username)}?</h2><p class="muted">O perfil, a foto, o banner, as insígnias escolhidas e as preferências do Descobrir desta conta serão apagados. Isso não pode ser desfeito.</p>
    ${acc.hasPassword ? field('fCur', 'Senha da conta', { type: 'password', max: 128, auto: 'current-password' }) : ''}<div class="form-err" id="fErr"></div>
    <div class="modal-actions"><button class="btn ghost" data-close-modal>Cancelar</button><button class="btn danger" data-action="acc-confirm-delete">Excluir conta</button></div>`, 'form');
}

const formErr = (msg) => { const el = document.getElementById('fErr'); if (el) el.textContent = msg || ''; if (msg) sfx('error'); };
const val = (id) => { const el = document.getElementById(id); return el ? el.value : ''; };
const cleanErr = (e) => String(e && e.message ? e.message : e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');

/** Trata cliques do perfil. Devolve true se tratou. */
async function profileClick(t) {
  if (t.closest('#cfgPage') && t.tagName === 'BUTTON' && Object.keys(pendingProfile).length) await flushProfile();
  if (t.dataset.badge) {
    activeBadge = t.dataset.badge;
    const jump = t.classList.contains('sc-item');
    rerenderPage();
    const button = document.querySelector(`.badge-tile[data-badge="${activeBadge}"]`);
    if (jump) button?.closest('.badges').scrollIntoView({ block: 'center' });
    button?.focus({ preventScroll: true });
    return true;
  }
  if (t.dataset.tier) {
    viewingTier = t.dataset.tier;
    const picker = $('.frame-picker');
    picker.outerHTML = framePicker(cfg.profile);
    document.querySelector(`[data-tier="${viewingTier}"]`)?.focus({ preventScroll: true });
    return true;
  }
  if (t.dataset.frame) { sfx('click'); await saveProfile({ frame: t.dataset.frame }); return true; }
  if (t.dataset.showcase) {
    const cur = (cfg.profile && cfg.profile.showcase) || [];
    const id = t.dataset.showcase;
    let next;
    if (cur.includes(id)) next = cur.filter((x) => x !== id);
    else {
      if (cur.length >= 3) { toast('Você já mostra 3 insígnias. Tire uma para colocar outra.'); return true; }
      next = [...cur, id];
    }
    sfx(cur.includes(id) ? 'click' : 'favorite');
    await saveProfile({ showcase: next });
    return true;
  }
  if (t.dataset.ukey) {
    const key = t.dataset.ukey;
    await saveProfile({ unique: { [key]: key === 'scale' ? Number(t.dataset.uv) : t.dataset.uv } });
    return true;
  }
  if (t.dataset.ushape || t.dataset.uicon) {
    sfx('click');
    await saveProfile({ unique: t.dataset.ushape ? { shape: t.dataset.ushape } : { icon: t.dataset.uicon } });
    return true;
  }
  switch (t.dataset.action) {
    case 'pick-avatar':
    case 'pick-banner': {
      sfx('click');
      const p = await call(() => api.pickProfileImage(t.dataset.action === 'pick-banner' ? 'banner' : 'avatar'));
      if (p) { cfg.profile = p; await loadProfile(); rerenderPage(); sfx('success'); }
      return true;
    }
    case 'remove-avatar':
    case 'remove-banner': {
      sfx('click');
      const p = await call(() => api.removeProfileImage(t.dataset.action === 'remove-banner' ? 'banner' : 'avatar'));
      if (p) { cfg.profile = p; await loadProfile(); rerenderPage(); }
      return true;
    }
    case 'acc-create': sfx('click'); showAuth('create'); return true;
    case 'acc-switch': sfx('click'); await call(() => api.logout()); return true;
    case 'acc-logout': sfx('click'); await call(() => api.logout()); return true;
    case 'acc-username': sfx('click'); usernameModal(); return true;
    case 'acc-password': sfx('click'); passwordModal(); return true;
    case 'acc-remove-password': sfx('click'); removePasswordModal(); return true;
    case 'acc-delete': sfx('click'); deleteModal(); return true;
    case 'acc-save-username':
      try { await api.changeUsername(val('fUser')); closeModal(); sfx('success'); toast('Nome de usuário atualizado.'); } catch (e) { formErr(cleanErr(e)); }
      return true;
    case 'acc-save-password': {
      if (val('fNew') !== val('fNew2')) { formErr('As duas senhas não são iguais.'); return true; }
      try { await api.setPassword({ current: val('fCur'), next: val('fNew'), hint: val('fHint') }); closeModal(); sfx('success'); toast('Senha salva. Ela será pedida ao entrar nesta conta.'); } catch (e) { formErr(cleanErr(e)); }
      return true;
    }
    case 'acc-confirm-remove-password':
      try { await api.setPassword({ current: val('fCur'), remove: true }); closeModal(); toast('Senha removida.'); } catch (e) { formErr(cleanErr(e)); }
      return true;
    case 'acc-confirm-delete':
      try { await api.deleteAccount(val('fCur')); closeModal(); toast('Conta excluída.'); } catch (e) { formErr(cleanErr(e)); }
      return true;
    default: return false;
  }
}

document.addEventListener('input', (e) => {
  const el = e.target;
  if (!el.dataset) return;
  if (el.dataset.profile && el.tagName !== 'SELECT') saveProfileSoon({ [el.dataset.profile]: el.value });
  if (el.dataset.uname !== undefined) {
    const title = document.querySelector('[data-badge-name]');
    if (title) title.textContent = el.value || 'Insígnia única';
    saveProfileSoon({ unique: { ...cfg.profile.unique, name: el.value } });
  }
});

document.addEventListener('change', async (e) => {
  const el = e.target;
  if (!el.dataset) return;
  if (el.dataset.profile === 'favoriteGameId' || el.dataset.ucolor || el.dataset.pcolor) await flushProfile();
  if (el.dataset.profile === 'favoriteGameId') {
    const p = await call(() => api.setProfile({ favoriteGameId: el.value }));
    if (p) { cfg.profile = p; rerenderPage(); sfx('favorite'); }
    return;
  }
  if (el.dataset.pcolor) { await saveProfile({ [el.dataset.pcolor]: el.value }); return; }
  if (el.dataset.ucolor) { await saveProfile({ unique: { [el.dataset.ucolor]: el.value } }); return; }
  if (el.dataset.keepSigned !== undefined) { sfx('toggle', el.checked); await call(() => api.setKeepSignedIn(el.checked)); state.accounts.keepSignedIn = el.checked; }
});

/* ---------- tela de entrada ---------- */
const auth = { mode: 'pick', id: '', error: '', hint: '', busy: false };

function syncAuth() {
  if (state.accounts.needsLogin) showAuth(auth.mode === 'create' ? 'create' : 'pick');
  else hideAuth();
}

function showAuth(mode = 'pick', id = '') {
  auth.mode = mode;
  auth.id = id;
  auth.error = '';
  auth.hint = '';
  const list = state.accounts.accounts || [];
  if (mode === 'pick' && list.length === 1) { auth.mode = 'password'; auth.id = list[0].id; }
  if (mode === 'pick' && !list.length) auth.mode = 'create';
  renderAuth();
  $('#auth').hidden = false;
  document.body.classList.add('locked');
  closeDetail();
}

function hideAuth() {
  $('#auth').hidden = true;
  document.body.classList.remove('locked');
}

function renderAuth() {
  const list = state.accounts.accounts || [];
  const s = state.settings;
  const brand = `<div class="auth-brand">${window.LuaTheme.appIcon(s, 76)}<h1>Lua.</h1></div>`;
  let body = '';
  if (auth.mode === 'pick') {
    body = `<h2>Quem vai jogar?</h2><div class="auth-accounts">
      ${list.map((a) => `<button class="auth-acc" data-auth-pick="${esc(a.id)}">${avatarHtml({ name: a.name, avatar: a.avatar, frame: 'ring' }, 'av-auth')}<b>${esc(a.name)}</b><span>@${esc(a.username)}${a.hasPassword ? ` <i class="lk">${'<svg viewBox="0 0 24 24"><path d="' + BI.lock + '"/></svg>'}</i>` : ''}</span></button>`).join('')}
      <button class="auth-acc add" data-auth-mode="create"><span class="avatar av-auth plus">+</span><b>Criar conta</b><span>nova pessoa</span></button></div>`;
  } else if (auth.mode === 'password') {
    const a = list.find((x) => x.id === auth.id) || list[0];
    if (!a) { auth.mode = 'create'; return renderAuth(); }
    body = `<div class="auth-one">${avatarHtml({ name: a.name, avatar: a.avatar, frame: 'ring' }, 'av-auth big')}<h2>${esc(a.name)}</h2><div class="auth-user">@${esc(a.username)}</div>
      ${a.hasPassword ? `${field('aPass', 'Senha', { type: 'password', max: 128, auto: 'current-password' })}
      <label class="auth-check"><input type="checkbox" id="aKeep"/> Manter conectado neste computador</label>` : '<p class="muted">Esta conta não tem senha.</p>'}
      <div class="form-err">${esc(auth.error)}</div>${auth.hint ? `<div class="auth-hint">Dica: ${esc(auth.hint)}</div>` : ''}
      <button class="btn primary wide" data-auth-login="${esc(a.id)}" ${auth.busy ? 'disabled' : ''}>Entrar</button>
      ${list.length > 1 ? '<button class="link-btn" data-auth-mode="pick">Trocar de conta</button>' : '<button class="link-btn" data-auth-mode="create">Criar outra conta</button>'}</div>`;
  } else {
    body = `<div class="auth-form"><h2>Criar conta</h2><p class="muted">Seu perfil na Lua: nome, @usuário e senha. Fica só neste computador.</p>
      ${field('cName', 'Nome do perfil', { placeholder: 'Como você quer aparecer', max: 40 })}
      ${field('cUser', 'Nome de usuário', { prefix: '@', placeholder: 'seu.usuario', max: 20 })}
      <div class="two">${field('cPass', 'Senha', { type: 'password', max: 128, auto: 'new-password' })}${field('cPass2', 'Repita a senha', { type: 'password', max: 128, auto: 'new-password' })}</div>
      ${field('cHint', 'Dica da senha (opcional)', { placeholder: 'Algo que só você entende', max: 60 })}
      <label class="auth-check"><input type="checkbox" id="cKeep"/> Manter conectado neste computador</label>
      <div class="form-err">${esc(auth.error)}</div>
      <button class="btn primary wide" data-auth-create ${auth.busy ? 'disabled' : ''}>Criar conta e entrar</button>
      ${list.length ? '<button class="link-btn" data-auth-mode="pick">Já tenho conta</button>' : ''}
      ${!state.accounts.needsLogin ? '<button class="link-btn" data-auth-cancel>Agora não</button>' : ''}</div>`;
  }
  $('#auth').innerHTML = `<div class="auth-bg"></div><div class="auth-in">${brand}${body}</div>`;
  const focus = $('#auth input');
  if (focus) setTimeout(() => focus.focus(), 40);
}

/** Cliques da tela de entrada. Devolve true se tratou. */
async function authClick(t) {
  if (!t.closest('#auth')) return false;
  if (t.dataset.authPick) { sfx('click'); auth.mode = 'password'; auth.id = t.dataset.authPick; auth.error = ''; auth.hint = ''; renderAuth(); return true; }
  if (t.dataset.authMode) { sfx('click'); auth.mode = t.dataset.authMode; auth.error = ''; auth.hint = ''; if (auth.mode === 'pick' && (state.accounts.accounts || []).length === 1) auth.mode = 'password'; renderAuth(); return true; }
  if (t.dataset.authCancel !== undefined) { sfx('close'); hideAuth(); return true; }
  if (t.dataset.authLogin) {
    auth.busy = true;
    try {
      const r = await api.login(t.dataset.authLogin, val('aPass'), Boolean(document.getElementById('aKeep') && document.getElementById('aKeep').checked));
      if (r && r.ok) { sfx('success'); auth.error = ''; } else { auth.error = 'Senha incorreta.'; auth.hint = (r && r.hint) || ''; sfx('error'); }
    } catch (e) { auth.error = cleanErr(e); sfx('error'); }
    auth.busy = false;
    if (!$('#auth').hidden) renderAuth();
    return true;
  }
  if (t.dataset.authCreate !== undefined) {
    if (val('cPass') !== val('cPass2')) { auth.error = 'As duas senhas não são iguais.'; sfx('error'); renderAuthKeep(); return true; }
    auth.busy = true;
    try {
      await api.createAccount({ name: val('cName'), username: val('cUser'), password: val('cPass'), hint: val('cHint'), remember: Boolean(document.getElementById('cKeep') && document.getElementById('cKeep').checked) });
      sfx('success');
      auth.error = '';
      hideAuth();
      toast('Conta criada. Bem-vindo(a) à Lua!');
    } catch (e) { auth.error = cleanErr(e); sfx('error'); renderAuthKeep(); }
    auth.busy = false;
    return true;
  }
  return true;
}

/** Mostra o erro sem apagar o que já foi digitado no formulário. */
function renderAuthKeep() {
  const keep = {};
  $('#auth').querySelectorAll('input').forEach((i) => { keep[i.id] = i.type === 'checkbox' ? i.checked : i.value; });
  auth.busy = false;
  renderAuth();
  for (const [id, v] of Object.entries(keep)) { const i = document.getElementById(id); if (i) { if (i.type === 'checkbox') i.checked = v; else i.value = v; } }
}

// Sugestão de @usuário a partir do nome, enquanto o campo de usuário está vazio
document.addEventListener('input', (e) => {
  if (e.target.id !== 'cName') return;
  const u = document.getElementById('cUser');
  if (!u || (u.value && u.dataset.auto !== '1')) return;
  u.value = e.target.value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, '.').replace(/[^a-z0-9_.]/g, '').slice(0, 20);
  u.dataset.auto = '1';
});
document.addEventListener('input', (e) => { if (e.target.id === 'cUser') e.target.dataset.auto = '0'; });

// Enter envia o formulário aberto (entrada, criação de conta ou janela)
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || e.target.type === 'checkbox') return;
  const scope = e.target.closest('#auth, .modal-card.form');
  if (!scope) return;
  const btn = scope.querySelector('[data-auth-login], [data-auth-create], .modal-actions .btn.primary, .modal-actions .btn.danger');
  if (btn) { e.preventDefault(); btn.click(); }
});

async function onAccountChanged(s) {
  const wasLocked = state.accounts.needsLogin;
  activeBadge = null;
  viewingTier = null;
  clearTimeout(profileTimer);
  pendingProfile = {};
  resetDiscovery();
  state.accounts = { ...state.accounts, ...s };
  await loadProfile();
  syncAuth();
  if (state.section === 'settings') rerenderPage();
  else if (state.section === 'discover' && !s.needsLogin) render();
  else renderSidebar();
  if (wasLocked && !s.needsLogin) showWhatsNew(false);
}
