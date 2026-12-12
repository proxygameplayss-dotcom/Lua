'use strict';
/*
 * Sons da Lua: efeitos sintetizados na hora (Web Audio), pacotes de sons e
 * música ambiente gerada. Os pacotes de efeitos vêm do Vault.
 */
(function () {
  const EVENTS = [
    ['click', 'Clique'], ['hover', 'Passar o mouse'], ['open', 'Abrir detalhes'], ['close', 'Fechar painel'],
    ['page', 'Trocar de tela'], ['toggle', 'Ligar e desligar'], ['toast', 'Aviso'], ['success', 'Sucesso'],
    ['launch', 'Abrir jogo'], ['favorite', 'Favoritar'], ['scan', 'Procurar jogos'], ['error', 'Erro'],
  ];
  const PACKS = [
    ['cristal', 'Cristal', 'Brilhante e limpo'], ['suave', 'Suave', 'Marimba macia'], ['arcade', 'Arcade', '8-bit de fliperama'],
    ['scifi', 'Sci-fi', 'Painel de nave'], ['bolhas', 'Bolhas', 'Plic, ploc'], ['mecanico', 'Mecânico', 'Teclado e máquina'],
  ];
  const TRACKS = [
    ['luar', 'Luar', 'Acordes longos e calmos'],
    ['mare', 'Maré', 'Arpejo que vai e volta'],
    ['constelacao', 'Constelação', 'Sininhos sobre um fundo macio'],
    ['eclipse', 'Eclipse', 'Grave, escuro e misterioso'],
    ['aurora', 'Aurora', 'Brilho que flutua devagar'],
    ['orvalho', 'Orvalho', 'Piano elétrico lo-fi com chiado'],
  ];
  // eventos da Lua que usam um som com outro nome nos pacotes
  const ALIAS = { favorite: 'gem', scan: 'lets' };

  let cfg = { sounds: true, sfxVolume: 55, soundPack: 'cristal', sfxMap: {}, music: false, musicTrack: 'luar', musicVolume: 30 };
  let ac = null;
  let master = null;
  let amb = null;
  let noise = null;
  let lastHover = 0;
  let paused = false;
  const files = new Map();

  const init = () => {
    if (ac) return;
    ac = new AudioContext();
    master = ac.createGain();
    master.connect(ac.destination);
    amb = ac.createGain();
    amb.gain.value = 0;
    amb.connect(ac.destination);
    const b = ac.createBuffer(1, ac.sampleRate * 0.6, ac.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noise = b;
  };
  const vol = () => { if (master) master.gain.value = Math.pow((cfg.sfxVolume ?? 55) / 100, 1.6) * 0.7; };
  const tone = (f, t, dur, { type = 'sine', g = 0.2, f2, a = 0.004, out } = {}) => {
    const o = ac.createOscillator();
    const v = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(v).connect(out || master); o.start(t); o.stop(t + dur + 0.03);
  };
  const air = (t, dur, f1, f2, g, q = 1.1, out) => {
    const s = ac.createBufferSource();
    const bp = ac.createBiquadFilter();
    const v = ac.createGain();
    s.buffer = noise; bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(f1, t); bp.frequency.exponentialRampToValueAtTime(f2, t + dur);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + Math.min(0.004, dur * 0.35)); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp).connect(v).connect(out || master); s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.02);
  };
  const seq = (t, notes, step, o) => notes.forEach((f, i) => tone(f, t + i * step, o.dur || 0.2, o));
  const mar = (f, t, d, g, out) => { tone(f, t, d, { g, a: 0.002, out }); tone(f * 4, t, d * 0.3, { g: g * 0.15, a: 0.002, out }); };
  const marSeq = (t, notes, step, d, g) => notes.forEach((f, i) => mar(f, t + i * step, d, g));
  const pop = (f, t, g) => tone(f, t, 0.08, { g, f2: f * 2.6, a: 0.002 });
  const tick = (t, f, g, d = 0.022) => air(t, d, f, f * 0.9, g, 3);

  const P = {
    cristal: {
      nav: t => tone(1500, t, 0.035, { type: 'triangle', g: 0.035 }), back: t => tone(700, t, 0.09, { type: 'triangle', g: 0.06, f2: 440 }),
      hover: t => tone(2300, t, 0.035, { g: 0.018 }),
      click: t => tone(880, t, 0.07, { type: 'triangle', g: 0.1, f2: 620 }),
      toggle: (t, on) => tone(on ? 760 : 620, t, 0.09, { type: 'triangle', g: 0.1, f2: on ? 1240 : 420 }),
      open: t => { air(t, 0.22, 500, 2200, 0.07); tone(1318, t + 0.05, 0.2, { g: 0.04 }); },
      close: t => air(t, 0.18, 1800, 450, 0.05),
      page: t => air(t, 0.16, 800, 1700, 0.045),
      toast: t => { tone(1046, t, 0.12, { g: 0.06 }); tone(1568, t + 0.06, 0.16, { g: 0.05 }); },
      success: t => seq(t, [784, 988, 1318], 0.07, { g: 0.08, dur: 0.25 }),
      trophy: t => { [1046, 1318, 1568, 2093].forEach((f, i) => { tone(f, t + i * 0.08, 0.55, { g: 0.07 }); tone(f * 2, t + i * 0.08, 0.3, { g: 0.015 }); }); air(t, 0.5, 3000, 8000, 0.025); },
      launch: t => { air(t, 0.45, 300, 3000, 0.08); tone(220, t, 0.4, { type: 'sawtooth', g: 0.025, f2: 880 }); seq(t + 0.25, [659, 880, 1318], 0.06, { g: 0.06, dur: 0.35 }); },
      lets: t => { air(t, 0.75, 180, 4200, 0.11); tone(110, t, 0.5, { type: 'triangle', g: 0.11, f2: 220 }); seq(t + 0.12, [523, 659, 784, 1046, 1318], 0.055, { g: 0.06, dur: 0.55 }); },
      dice: t => tone(1600, t, 0.04, { type: 'triangle', g: 0.05 }),
      error: t => tone(240, t, 0.2, { type: 'square', g: 0.03, f2: 150 }),
      gem: t => { tone(1760, t, 0.4, { g: 0.05 }); tone(2637, t + 0.03, 0.32, { g: 0.025 }); }
    },
    suave: {
      nav: t => mar(988, t, 0.08, 0.03), back: t => mar(392, t, 0.2, 0.05),
      hover: t => mar(1200, t, 0.05, 0.012), click: t => mar(523, t, 0.18, 0.08), toggle: (t, on) => mar(on ? 659 : 440, t, 0.2, 0.08),
      open: t => marSeq(t, [392, 587], 0.07, 0.3, 0.06), close: t => marSeq(t, [587, 392], 0.07, 0.3, 0.05), page: t => mar(784, t, 0.15, 0.04),
      toast: t => marSeq(t, [659, 880], 0.08, 0.3, 0.06), success: t => marSeq(t, [523, 659, 784], 0.08, 0.4, 0.07),
      trophy: t => marSeq(t, [523, 659, 784, 1046, 1318], 0.09, 0.7, 0.07), launch: t => { mar(196, t, 0.6, 0.08); marSeq(t + 0.1, [392, 523, 659, 784], 0.07, 0.5, 0.06); },
      lets: t => { mar(131, t, 0.9, 0.1); marSeq(t + 0.1, [262, 392, 523, 659, 784, 1046], 0.08, 0.7, 0.06); },
      dice: t => mar(880, t, 0.06, 0.03), error: t => mar(196, t, 0.3, 0.08), gem: t => mar(1318, t, 0.5, 0.05)
    },
    arcade: {
      nav: t => tone(1320, t, 0.03, { type: 'square', g: 0.02 }), back: t => seq(t, [523, 392], 0.04, { type: 'square', g: 0.03, dur: 0.05 }),
      hover: t => tone(1800, t, 0.03, { type: 'square', g: 0.012 }), click: t => tone(660, t, 0.05, { type: 'square', g: 0.04, f2: 990 }),
      toggle: (t, on) => seq(t, on ? [523, 784] : [784, 523], 0.05, { type: 'square', g: 0.04, dur: 0.06 }),
      open: t => seq(t, [392, 523, 659], 0.04, { type: 'square', g: 0.035, dur: 0.06 }), close: t => seq(t, [659, 523, 392], 0.04, { type: 'square', g: 0.03, dur: 0.06 }),
      page: t => tone(880, t, 0.05, { type: 'square', g: 0.025, f2: 1320 }), toast: t => seq(t, [988, 1318], 0.06, { type: 'square', g: 0.035, dur: 0.08 }),
      success: t => seq(t, [523, 659, 784, 1046], 0.06, { type: 'square', g: 0.04, dur: 0.09 }),
      trophy: t => seq(t, [523, 659, 784, 1046, 784, 1046, 1318], 0.07, { type: 'square', g: 0.04, dur: 0.12 }),
      launch: t => { tone(110, t, 0.3, { type: 'square', g: 0.04, f2: 880 }); seq(t + 0.25, [1046, 1318, 1568], 0.06, { type: 'square', g: 0.04, dur: 0.1 }); },
      lets: t => seq(t, [262, 330, 392, 523, 659, 784, 1046], 0.05, { type: 'square', g: 0.045, dur: 0.1 }),
      dice: t => tone(1200, t, 0.025, { type: 'square', g: 0.025 }), error: t => seq(t, [220, 165], 0.09, { type: 'square', g: 0.04, dur: 0.1 }),
      gem: t => seq(t, [1568, 2093], 0.05, { type: 'square', g: 0.025, dur: 0.1 })
    },
    scifi: {
      nav: t => tone(2200, t, 0.03, { type: 'triangle', g: 0.025, f2: 2600 }), back: t => tone(1600, t, 0.1, { type: 'sawtooth', g: 0.02, f2: 400 }),
      hover: t => tone(3000, t, 0.03, { f2: 2000, g: 0.012 }), click: t => tone(1400, t, 0.08, { type: 'sawtooth', g: 0.025, f2: 400 }),
      toggle: (t, on) => tone(on ? 400 : 1200, t, 0.12, { type: 'sawtooth', g: 0.025, f2: on ? 1600 : 300 }),
      open: t => { tone(200, t, 0.25, { type: 'sawtooth', g: 0.025, f2: 2400 }); air(t, 0.25, 800, 4000, 0.03); }, close: t => tone(2400, t, 0.2, { type: 'sawtooth', g: 0.025, f2: 200 }),
      page: t => tone(600, t, 0.12, { type: 'triangle', g: 0.05, f2: 1800 }), toast: t => { tone(1800, t, 0.08, { g: 0.05 }); tone(2700, t + 0.08, 0.1, { g: 0.04 }); },
      success: t => { seq(t, [880, 1320, 1760], 0.05, { g: 0.05, dur: 0.12 }); tone(400, t, 0.3, { type: 'triangle', g: 0.03, f2: 1600 }); },
      trophy: t => { tone(300, t, 0.5, { type: 'sawtooth', g: 0.03, f2: 3000 }); seq(t + 0.2, [1760, 2217, 2637, 3520], 0.06, { g: 0.04, dur: 0.3 }); },
      launch: t => { tone(80, t, 0.6, { type: 'sawtooth', g: 0.04, f2: 1200 }); air(t, 0.6, 200, 6000, 0.05); },
      lets: t => { tone(60, t, 0.9, { type: 'sawtooth', g: 0.05, f2: 2000 }); air(t, 0.8, 200, 7000, 0.06); seq(t + 0.4, [1320, 1760, 2637], 0.07, { g: 0.04, dur: 0.4 }); },
      dice: t => tone(2000, t, 0.02, { type: 'triangle', g: 0.03, f2: 1500 }), error: t => tone(300, t, 0.25, { type: 'sawtooth', g: 0.035, f2: 80 }),
      gem: t => tone(2500, t, 0.3, { f2: 3500, g: 0.04 })
    },
    bolhas: {
      nav: t => pop(1000, t, 0.03), back: t => pop(420, t, 0.06),
      hover: t => pop(900, t, 0.015), click: t => pop(500, t, 0.08), toggle: (t, on) => pop(on ? 600 : 380, t, 0.08),
      open: t => [400, 600, 800].forEach((f, i) => pop(f, t + i * 0.05, 0.06)), close: t => [800, 500].forEach((f, i) => pop(f, t + i * 0.05, 0.05)),
      page: t => pop(700, t, 0.05), toast: t => [700, 1000].forEach((f, i) => pop(f, t + i * 0.07, 0.06)),
      success: t => [500, 700, 900, 1200].forEach((f, i) => pop(f, t + i * 0.06, 0.06)),
      trophy: t => [400, 500, 650, 800, 1000, 1300, 1600].forEach((f, i) => pop(f, t + i * 0.05, 0.06)),
      launch: t => [300, 450, 600, 900, 1200].forEach((f, i) => pop(f, t + i * 0.06, 0.07)),
      lets: t => [250, 330, 420, 520, 650, 800, 1000, 1250].forEach((f, i) => pop(f, t + i * 0.045, 0.07)),
      dice: t => pop(1200, t, 0.03), error: t => tone(300, t, 0.2, { g: 0.06, f2: 120 }), gem: t => pop(1500, t, 0.05)
    },
    mecanico: {
      nav: t => tick(t, 3200, 0.06, 0.012), back: t => { tick(t, 1500, 0.1); tick(t + 0.03, 1100, 0.06); },
      hover: t => tick(t, 4000, 0.03, 0.012), click: t => { tick(t, 2500, 0.12); tick(t + 0.03, 1800, 0.06); }, toggle: (t, on) => { tick(t, on ? 3000 : 1500, 0.14); tick(t + 0.025, on ? 2200 : 1100, 0.07); },
      open: t => [0, 0.04, 0.08].forEach((d, i) => tick(t + d, 2200 + i * 400, 0.09)), close: t => [0, 0.04].forEach((d, i) => tick(t + d, 2600 - i * 600, 0.08)),
      page: t => tick(t, 2000, 0.08), toast: t => { tick(t, 3000, 0.08); tone(1500, t + 0.02, 0.15, { g: 0.04 }); },
      success: t => { [0, 0.05, 0.1].forEach(d => tick(t + d, 2800, 0.09)); tone(2093, t + 0.16, 0.5, { g: 0.05 }); },
      trophy: t => { for (let i = 0; i < 8; i++) tick(t + i * 0.045, 2000 + Math.random() * 1500, 0.08); tone(2093, t + 0.4, 0.8, { g: 0.06 }); tone(2637, t + 0.4, 0.8, { g: 0.03 }); },
      launch: t => { for (let i = 0; i < 7; i++) tick(t + 0.3 * Math.pow(i / 7, 0.6), 1500 + i * 300, 0.09); },
      lets: t => { for (let i = 0; i < 10; i++) tick(t + i * 0.04, 1500 + i * 250, 0.09); tone(1568, t + 0.45, 0.9, { g: 0.06 }); tone(2093, t + 0.45, 0.9, { g: 0.04 }); },
      dice: t => tick(t, 3500, 0.07, 0.01), error: t => tick(t, 400, 0.2, 0.08), gem: t => { tone(2637, t, 0.6, { g: 0.04 }); tone(3951, t, 0.4, { g: 0.015 }); }
    }
  };


  async function playFile(name) {
    try {
      let buf = files.get(name);
      if (!buf) {
        const bytes = await window.lua.readSound(name);
        if (!bytes) return;
        const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
        buf = await ac.decodeAudioData(ab);
        files.set(name, buf);
      }
      const s = ac.createBufferSource();
      s.buffer = buf; s.connect(master); s.start();
    } catch { /* arquivo inválido */ }
  }

  function playPack(pack, name, arg) {
    const key = ALIAS[name] || name;
    const f = (P[pack] || P.cristal)[key] || P.cristal[key];
    if (f) f(ac.currentTime + 0.005, arg);
  }

  /* ---------- música ambiente ---------- */
  let timers = [];
  let step = 0;
  let hiss = null;
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  const every = (fn, ms) => { const id = setInterval(fn, ms); timers.push(id); return id; };
  const lp = (freq) => { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.connect(amb); return f; };
  function pad(chord, { div = 2, voices = [['sine', 0], ['triangle', 4]], attack = 2.5, release = 8.5, gain = 0.05, cutoff = 900, vibrato = 0 } = {}) {
    const t = ac.currentTime;
    const out = lp(cutoff);
    for (const f of chord) for (const [type, det] of voices) {
      const o = ac.createOscillator();
      const v = ac.createGain();
      o.type = type; o.frequency.value = f / div; o.detune.value = det;
      if (vibrato) {
        const l = ac.createOscillator(); const lg = ac.createGain();
        l.frequency.value = 0.18 + Math.random() * 0.2; lg.gain.value = vibrato;
        l.connect(lg).connect(o.detune); l.start(t); l.stop(t + release + 0.5);
      }
      v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(gain, t + attack); v.gain.linearRampToValueAtTime(0.0001, t + release);
      o.connect(v).connect(out); o.start(t); o.stop(t + release + 0.5);
    }
  }
  const bell = (f, t, g = 0.03) => { tone(f, t, 2.6, { g, a: 0.01, out: amb }); tone(f * 2.01, t, 1.2, { g: g * 0.3, a: 0.01, out: amb }); };
  const ep = (f, t, g = 0.035, d = 1.8) => { tone(f, t, d, { g, a: 0.008, out: amb }); tone(f * 2, t, d * 0.4, { g: g * 0.25, a: 0.004, out: amb }); };

  const LUAR = [[261.6, 329.6, 392, 493.9], [220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 392]];
  const MARE = [[220, 261.6, 329.6, 440], [174.6, 220, 261.6, 349.2], [261.6, 329.6, 392, 523.3], [196, 246.9, 293.7, 392]];
  const LYDIAN = [[261.6, 329.6, 370, 493.9], [293.7, 370, 440, 587.3], [246.9, 311.1, 370, 493.9], [220, 277.2, 329.6, 440]];
  const DARK = [[146.8, 174.6, 220], [116.5, 146.8, 174.6], [98, 116.5, 146.8], [110, 138.6, 164.8]];
  const LOFI = [[146.8, 174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 349.2, 440], [130.8, 164.8, 196, 246.9, 293.7], [110, 138.6, 164.8, 196, 246.9]];
  const PENTA = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093, 2349.3, 2637];

  const TRACK_FN = {
    luar() { const go = () => pad(LUAR[step++ % 4]); go(); every(go, 6500); },
    mare() {
      const go = () => {
        const ch = MARE[step++ % 4];
        pad(ch, { gain: 0.03, cutoff: 700, release: 7.5 });
        const notes = [...ch, ch[2] * 2, ch[1] * 2, ...ch.slice(1).reverse()];
        notes.forEach((f, i) => later(() => { if (ac) mar(f, ac.currentTime + 0.01, 0.9, 0.028, amb); }, 300 + i * 420));
      };
      go(); every(go, 3600);
    },
    constelacao() {
      const go = () => pad(LUAR[step++ % 4], { gain: 0.032, cutoff: 1100, release: 9 });
      go(); every(go, 7000);
      const twinkle = () => { if (ac) bell(PENTA[Math.floor(Math.random() * PENTA.length)], ac.currentTime + 0.02, 0.022); later(twinkle, 700 + Math.random() * 1800); };
      later(twinkle, 1200);
    },
    eclipse() { const go = () => pad(DARK[step++ % 4], { div: 2, voices: [['sawtooth', 0], ['sine', -6], ['sine', 7]], gain: 0.03, cutoff: 420, attack: 3.2, release: 10 }); go(); every(go, 8000); },
    aurora() {
      const go = () => {
        pad(LYDIAN[step++ % 4], { div: 1, voices: [['sine', 0], ['triangle', 7]], gain: 0.026, cutoff: 1800, attack: 3, release: 9.5, vibrato: 14 });
        if (ac) air(ac.currentTime + 1, 5, 600, 2600, 0.012, 0.7, amb);
      };
      go(); every(go, 7000);
    },
    orvalho() {
      // chiado de vinil bem baixinho
      hiss = ac.createBufferSource();
      hiss.buffer = noise; hiss.loop = true;
      const hp = ac.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 3500; hp.Q.value = 0.6;
      const hg = ac.createGain(); hg.gain.value = 0.006;
      hiss.connect(hp).connect(hg).connect(amb); hiss.start();
      const go = () => {
        const ch = LOFI[step++ % 4];
        const t = ac.currentTime + 0.02;
        ch.forEach((f, i) => ep(f, t + i * 0.025));
        ep(ch[0] / 2, t, 0.04, 2.2);
        later(() => { if (ac) ch.slice(2).forEach((f, i) => ep(f, ac.currentTime + i * 0.02, 0.018, 1)); }, 1200);
      };
      go(); every(go, 2400);
    },
  };

  function stopMusic() {
    timers.forEach((id) => { clearTimeout(id); clearInterval(id); });
    timers = [];
    if (hiss) { try { hiss.stop(); } catch { /* já parou */ } hiss = null; }
  }

  let playingTrack = null;
  function syncMusic() {
    const want = cfg.sounds !== false && cfg.music && !paused && !document.hidden;
    try {
      if (want) {
        init(); if (ac.state === 'suspended') ac.resume();
        amb.gain.setTargetAtTime(Math.pow((cfg.musicVolume ?? 30) / 100, 1.5) * 0.5, ac.currentTime, 0.8);
        if (playingTrack !== cfg.musicTrack) {
          stopMusic();
          playingTrack = cfg.musicTrack;
          step = 0;
          (TRACK_FN[playingTrack] || TRACK_FN.luar)();
        }
      } else if (ac) {
        amb.gain.setTargetAtTime(0, ac.currentTime, 0.5);
        stopMusic();
        playingTrack = null;
      }
    } catch { /* sem áudio */ }
  }
  document.addEventListener('visibilitychange', syncMusic);

  window.LuaSound = {
    EVENTS, PACKS, TRACKS,
    configure(s) { cfg = { ...cfg, ...s }; vol(); syncMusic(); },
    setPaused(p) { paused = Boolean(p); syncMusic(); },
    play(name, arg) {
      if (cfg.sounds === false || paused) return;
      if (name === 'hover') { if (performance.now() - lastHover < 70) return; lastHover = performance.now(); }
      try {
        init(); if (ac.state === 'suspended') ac.resume(); vol();
        const sel = (cfg.sfxMap || {})[name] || '';
        if (sel === 'none') return;
        if (sel.startsWith('file:')) { playFile(sel.slice(5)); return; }
        playPack(sel.startsWith('pack:') ? sel.slice(5) : cfg.soundPack, name, arg);
      } catch { /* sem áudio */ }
    },
    preview(sel, name, arg) {
      try {
        init(); if (ac.state === 'suspended') ac.resume(); vol();
        if (sel && sel.startsWith('file:')) return playFile(sel.slice(5));
        if (sel === 'none') return;
        playPack(sel && sel.startsWith('pack:') ? sel.slice(5) : (sel || cfg.soundPack), name, arg);
      } catch { /* sem áudio */ }
    },
  };
})();
