'use strict';

let frameNumber = 0;
function frameArt(id) {
  const palettes = {
    tide: ['#e1fffe','#4cdde6','#1755c9'], sapphire: ['#c6f8ff','#389cff','#3415b6'],
    swallow: ['#f4f2ff','#9984ff','#31369c'], compass: ['#ffebaf','#62ccff','#113493'],
    laurel: ['#fff6be','#ffce64','#c46921'], witch: ['#ff96e9','#8b5bff','#201177'],
    cat: ['#fff4fe','#ffa2e8','#8945ce'], petals: ['#ffddea','#ff769f','#bb206c'],
    orbit: ['#b3f4ff','#59a7ff','#6728e8'], frost: ['#fff','#78eeff','#4572ff'],
    meteor: ['#ffcefe','#e672ff','#6144ff'], crown: ['#fff8c1','#ffbc35','#bc4415'],
    wings: ['#fffceb','#ffd778','#da724c'], eclipse: ['#fff5a8','#ffb43f','#c04602'],
    phoenix: ['#fff986','#ff7324','#d71370'],
  };
  if (!palettes[id]) return '';
  const [hi, mid, low] = palettes[id];
  const uid = 'frame' + ++frameNumber;
  const mirror = (d) => `<path d="${d}"/><path transform="translate(120 0) scale(-1 1)" d="${d}"/>`;
  const repeat = (n, d) => Array.from({ length: n }, (_, i) => `<path transform="rotate(${i * 360 / n} 60 60)" d="${d}"/>`).join('');
  const star = 'M0-8Q1-1 6 0Q1 1 0 8Q-1 1-6 0Q-1-1 0-8';
  const spark = (x, y, scale = 1) => `<path fill="${hi}" transform="translate(${x} ${y}) scale(${scale})" d="${star}"/>`;
  const gem = `<path d="M60 87L68 99L60 111L52 99Z"/><path fill="${hi}" d="M60 88V102L54 98Z"/>`;
  const designs = {
    tide: () => `${mirror('M12 52Q14 90 58 97Q38 83 40 73Q44 82 54 79Q51 71 42 68Q28 65 24 77Q16 71 12 52Z')}<path d="M15 68Q38 105 81 84Q74 112 40 102Q23 96 15 68Z"/>${spark(21,42)}${spark(90,26,.7)}<circle cx="37" cy="59" r="3" fill="${hi}"/>`,
    sapphire: () => `${repeat(8,'M52 17L60 8L68 17L60 24Z')}<g fill="${hi}">${repeat(8,'M60 9V17H53Z')}</g>${gem}${spark(27,27)}${spark(93,93)}`,
    swallow: () => `<g transform="rotate(-17 60 60)">${mirror('M48 95Q19 78 6 33Q21 40 30 60L26 40Q39 40 42 74L60 86L37 80L37 89Z')}<g fill="${hi}">${mirror('M11 42L28 61L31 75Z')}</g><path d="M40 79L60 89L82 73L67 97L80 112L58 103L43 113L51 95Z"/>${spark(66,16)}${spark(80,21,.55)}</g>`,
    compass: () => `${repeat(4,'M46 16L55 13L60 1L65 13L74 16L65 19L60 30L55 19Z')}<g fill="${hi}">${repeat(4,'M60 1V16H46L55 13ZM60 30V16H74L65 19Z')}</g>${repeat(12,'M59 12H61V20H59Z')}${spark(90,30)}${spark(30,90)}`,
    laurel: () => `${Array.from({length: 6}, (_,i) => `<g transform="rotate(${i*15} 60 60)"><path d="M57 102Q41 107 38 97Q49 96 57 102"/><path transform="translate(120 0) scale(-1 1) rotate(${i*30} 60 60)" d="M57 102Q41 107 38 97Q49 96 57 102"/></g>`).join('')}${gem}`,
    witch: () => `<g transform="rotate(-19 32 28)">
      <ellipse cx="37" cy="31" rx="36" ry="8" fill="${low}"/><path d="M1 31Q6 24 20 23L26 1Q28-5 58 9L42 11L53 25Q69 26 73 31Q26 23 1 31Z"/>
      <path fill="#3a218d" d="M26 1L34 17L53 24L42 11L58 9Z"/>
      <path d="M21 17Q35 21 48 17L52 24Q36 28 19 23Z" fill="#e641ad"/>
      ${spark(34,22,1.15)}${spark(57,8,.66)}</g>
      <path d="M27 86Q41 101 87 86Q82 99 70 101Q87 102 97 114C80 104 39 113 27 86Z"/>
      <path fill="${hi}" d="M50 98L71 96L62 103Z"/>${spark(97,36)}`,
    cat: () => `${mirror('M17 54Q10 28 19 9Q40 14 47 21L33 27Z')}<g fill="#ffbfd9">${mirror('M19 39L21 15L36 23Z')}</g>
      ${mirror('M27 86L5 83L24 90L5 95L29 93Z')}<path d="M40 94L60 100L80 94V108L60 102L40 108Z"/>${gem}`,
    petals: () => `${Array.from({ length: 5 }, (_, i) => `<g transform="rotate(${i * 36 - 72} 60 60)"><g transform="translate(60 99)">${Array.from({length:6},(_,k)=>`<ellipse transform="rotate(${k*60})" cy="-6" rx="4.5" ry="7"/>`).join('')}<circle r="3.5" fill="#ffe492"/></g></g>`).join('')}${spark(19,36)}${spark(96,30)}`,
    orbit: () => `<g transform="rotate(-28 60 60)"><path d="M21 48C-22 58 17 80 60 80S143 58 99 48C154 62 109 86 60 86S-31 61 21 48Z"/><circle cx="101" cy="76" r="10"/><ellipse cx="101" cy="76" rx="14" ry="4" stroke="${hi}" fill="none" stroke-width="2"/></g>${spark(35,20)}`,
    frost: () => `<g class="spin-ice">${repeat(12, 'M52 20L60 5L68 20L60 24Z')}<g fill="${hi}">${repeat(12, 'M60 5V19L54 18Z')}</g></g>${gem}`,
    meteor: () => `<g class="spin-ice">${repeat(3, 'M58 17C86 14 102 34 107 57Q94 12 58 9L53 14Z')}<g fill="white">${repeat(3,'M59 4L62 12L71 14L62 16L59 25L56 16L47 14L56 12Z')}</g></g>`,
    crown: () => `<g class="float-crown"><path d="M31 7L47 15L60 0L73 15L89 7L83 29Q60 22 37 29Z"/>
      <path fill="${low}" d="M35 13L49 20L40 24ZM85 13L71 20L80 24Z"/><path fill="#a254ff" stroke="${hi}" stroke-width="2" d="M60 6L67 16L60 24L53 16Z"/></g>
      ${mirror('M18 65Q24 91 60 98L60 104Q16 99 18 65')}${gem}`,
    wings: () => `<g class="wings">${mirror('M30 76Q17 51 1 30Q0 54 13 65L3 60Q6 76 21 82L11 81Q26 95 44 90Z')}<g fill="#fff4d1">${mirror('M3 38Q13 64 34 80L17 58ZM10 69L31 84L20 80Z')}</g></g>
      <ellipse cx="60" cy="13" rx="25" ry="6" stroke="${mid}" stroke-width="4" fill="none"/>${gem}`,
    eclipse: () => `<g class="spin-ice">${repeat(24,'M56 18L60 5L62 18Z')}</g>
      <circle cx="60" cy="60" r="42" stroke="#150e20" stroke-width="5" fill="none"/><circle cx="60" cy="60" r="40" stroke="${hi}" stroke-width="2" fill="none"/>${spark(33,30,1.8)}`,
    phoenix: () => `<g class="wings">${mirror('M59 97Q19 101 14 70Q-1 51 13 25Q14 51 24 55Q20 41 29 35Q21 76 59 97Z')}<g fill="${hi}">${mirror('M9 46Q14 83 45 90Q14 82 9 46Z')}</g></g>
      <path d="M36 87Q56 99 61 78Q69 85 63 94L84 87L60 115Z"/>${spark(60,97)}`,
  };
  return `<svg class="frame-art art-${id}" aria-hidden="true" viewBox="0 0 120 120" style="--light:${mid}">
    <defs><linearGradient id="${uid}" x2=".65" y2="1"><stop stop-color="${hi}"/><stop offset=".5" stop-color="${mid}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs>
    <circle cx="60" cy="60" r="41" stroke="url(#${uid})" stroke-width="4" fill="none"/>
    <g fill="url(#${uid})" stroke="${low}" stroke-width=".65" stroke-linejoin="round">${designs[id]()}</g>
    <g class="frame-stars">${spark(19,62,.82)}${spark(92,83,1.16)}${spark(86,26,.68)}</g></svg>`;
}

let viewingTier = null;
function framePicker(profile) {
  const catalog = cfg.frames || [];
  const selected = viewingTier || catalog.find((f) => f.id === profile.frame)?.rarity || 'comum';
  const tiers = ['comum','rara','unica','epica','lendaria'];
  const tabs = tiers.map((tier) => {
    const list = catalog.filter((f) => f.rarity === tier);
    return `<button class="g-chip ${tier === selected ? 'on' : ''}" aria-pressed="${tier === selected}" data-tier="${tier}">${RARITY[tier].name} · ${list.filter((f) => f.unlocked).length}/${list.length}</button>`;
  }).join('');
  return `<div class="frame-picker"><div class="tier-tabs">${tabs}</div>${tiers.filter((tier) => tier === selected).map((tier) => {
    const list = catalog.filter((f) => f.rarity === tier);
    const moving = ['epica','lendaria'].includes(tier);
    return `<section class="frame-tier tier-${tier}">
      ${moving ? '<small class="motion-caption">Molduras animadas</small>' : ''}
      <div class="choices frames">${list.map((f) => `<button class="choice col frame-card ${f.id === profile.frame ? 'active' : ''}" data-frame="${f.id}"
        aria-pressed="${f.id === profile.frame}" ${f.unlocked ? '' : 'disabled'} title="${esc(f.unlocked ? f.name : f.hint)}">
        ${f.unlocked ? check : `<svg class="frame-lock" viewBox="0 0 24 24"><path d="${BI.lock}" fill-rule="evenodd"/></svg>`}
        ${avatarHtml({ ...profile, frame: f.id }, 'mid')}
        <span class="ct"><b>${f.name}</b>${!f.unlocked ? `<small>${esc(f.hint)}</small><span class="bar"><i style="width:${f.progress}%"></i></span>` : ''}</span>
      </button>`).join('')}</div></section>`;
  }).join('')}</div>`;
}
