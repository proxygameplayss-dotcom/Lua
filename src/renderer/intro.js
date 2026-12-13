'use strict';

// Posições de entrada, trajetória, inclinação orbital e desenho dos satélites.
const ENTRANCES = {
  crescente: ['translate(-54px,36px) rotate(-80deg) scale(.55)', -28, 3, 'star'],
  sangue: ['translateY(-65px) scale(.8)', 28, 5, 'ember'],
  azul: ['translateX(75px) rotate(75deg)', 8, 2, 'wave'],
  eclipse: ['scale(.45)', -48, 1, 'halo'],
  lobo: ['translate(-65px,-35px) rotate(-40deg)', 45, 6, 'star'],
  cheia: ['translateY(64px) scale(.6)', 0, 4, 'wave'],
  rosa: ['translate(38px,52px) rotate(50deg)', -14, 5, 'petal'],
  mel: ['scale(1.6) rotate(20deg)', 35, 3, 'ember'],
  neve: ['translateY(-48px) rotate(120deg)', -55, 8, 'snow'],
  flores: ['rotate(-160deg) scale(.2)', 12, 9, 'petal'],
};

function playEntrance(settings) {
  const overlay = document.getElementById('intro');
  if (!overlay) return;
  if (!settings.fxAnim || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    overlay.remove();
    return;
  }
  const { theme } = window.LuaTheme.computeLook(settings);
  const [start, angle, count, shape] = ENTRANCES[theme.id] || ENTRANCES.crescente;
  overlay.innerHTML = `<div class="rise">${window.LuaTheme.moonIcon(theme, 140, settings)}
    <div class="intro-track" style="transform:rotate(${angle}deg)">
      <div class="satellites">${Array.from({length:count}, (_,i) => `<i class="${shape}" style="transform:rotate(${i*360/count}deg) translateY(-84px)"></i>`).join('')}</div>
    </div></div><strong>Lua<span>.</span></strong>`;
  const motion = (sel, props, duration, delay = 0) => overlay.querySelector(sel).animate(props,
    { duration, delay, easing: 'cubic-bezier(.22,.8,.27,1)', fill: 'both' });
  const finish = () => {
    overlay.remove();
    document.removeEventListener('keydown', skip, true);
  };
  const skip = (e) => {
    if (['Escape','Enter',' '].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); finish(); }
  };
  document.addEventListener('keydown', skip, true);
  overlay.onclick = finish;
  setTimeout(finish, 1650);
  motion('.moon-icon', [{transform:start, opacity:0}, {transform:'none', opacity:1}], 980);
  motion('.satellites', [{transform:`rotate(${angle < 0 ? -170 : 175}deg)`,opacity:0}, {opacity:1,offset:.24},{transform:'rotate(0deg)',opacity:.92}], 1400);
  motion('strong', [{opacity:0,transform:'translateY(8px)',letterSpacing:'.28em'}, {opacity:1,transform:'none',letterSpacing:'.02em'}], 650, 265);
  overlay.animate([{opacity:1},{opacity:0}],{duration:300,delay:1120,fill:'forwards'}).onfinish = finish;
}
