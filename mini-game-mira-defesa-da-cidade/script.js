/* Mira: Defesa da Cidade — drones de metal ao entardecer, tiro por clique/toque, canvas 2D, JavaScript puro. */
(function () {
  'use strict';

  /* ========== utilidades ========== */
  var $ = function (id) { return document.getElementById(id); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var fmt = function (n) { return Math.floor(n).toLocaleString('pt-BR'); };
  var noop = function () {};
  var TAU = Math.PI * 2;
  var root = document.documentElement;

  function store(key, value) {
    try {
      if (value === undefined) return window.localStorage.getItem(key);
      window.localStorage.setItem(key, value);
    } catch (e) { /* modo privado ou bloqueado: o jogo funciona sem salvar */ }
    return null;
  }

  // Sorteio do jogo. Com ?seed=123 na URL o jogo fica determinístico (usado nos testes).
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var qs = window.location.search;
  var seedMatch = /[?&]seed=(\d+)/.exec(qs);
  var seedBase = seedMatch ? parseInt(seedMatch[1], 10) : null;
  var rand = seedBase === null ? Math.random : mulberry32(seedBase);
  var runCount = 0;
  // Ganchos de teste (nada disso aparece na interface):
  // ?wave=N começa na onda N, ?god=1 a cidade não perde vida, ?manual=1 só avança por advanceTime(ms).
  var waveMatch = /[?&]wave=(\d+)/.exec(qs);
  var startWave = waveMatch ? clamp(parseInt(waveMatch[1], 10), 1, 60) : 1;
  var godMode = /[?&]god=1/.test(qs);
  var manualClock = /[?&]manual=1/.test(qs);
  // com qualquer gancho de teste ligado, o recorde não é gravado (não vira recorde falso)
  var testHook = godMode || manualClock || startWave > 1;

  var K_BEST = 'mira-defesa:recorde';
  var K_CALM = 'mira-defesa:calmo';
  var K_SOUND = 'mira-defesa:som';
  var K_FX = 'mira-defesa:efeitos';

  /* ========== elementos ========== */
  var canvas = $('tela');
  var ctx = canvas.getContext('2d');
  var stage = $('palco');
  var elScore = $('pontos'), elBest = $('recorde'), elWave = $('onda'), elCity = $('cidade'), elCityBar = $('cidade-barra'), elAmmo = $('municao');
  var elCityWrap = document.querySelector('.citybar');
  var elCombo = $('combo'), elEmp = $('emp');
  var ovStart = $('ov-inicio'), ovPause = $('ov-pausa'), ovOver = $('ov-fim');
  var btnStart = $('btn-iniciar'), btnResume = $('btn-continuar'), btnAgain = $('btn-reiniciar');
  var btnEmp = $('btn-emp'), btnReload = $('btn-recarga');
  var btnPause = $('btn-pausa'), btnMute = $('btn-mudo'), btnFs = $('btn-tela');
  var optCalm = $('opt-calmo'), optSound = $('opt-som'), optFx = $('opt-fx');
  var elBestStart = $('inicio-recorde'), elAnnounce = $('anuncio'), elPauseWhy = $('pausa-motivo');
  var gate = $('gate'), btnGatePortrait = $('btn-gate-retrato');

  /* ========== preferências ========== */
  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var osReduced = !!(motionQuery && motionQuery.matches);
  var fxStored = store(K_FX); // '1' efeitos reduzidos, '0' normais, null = segue o sistema
  var reduced = fxStored === null ? osReduced : fxStored === '1';
  var best = parseInt(store(K_BEST), 10) || 0;
  var calmStored = store(K_CALM);
  var calm = calmStored === null ? osReduced : calmStored === '1';
  var sound = store(K_SOUND) !== '0';

  /* ========== constantes do jogo ========== */
  var H = 540;                 // altura fixa do mundo; a largura acompanha a tela (de 432 a 1260)
  var W = 960;
  var LINE = 438;              // linha de defesa: drone que passa dela fere a cidade
  var AMMO_MAX = 12;
  var RELOAD_AUTO = 1.0, RELOAD_MANUAL = 0.8;
  var EMP_MAX = 100;
  var CITY_MAX = 100;
  var BOSS_EVERY = 5;
  var TYPES = {
    common: { r: 20, hp: 1, speed: 50, pts: 100, dmg: 10, emp: 4, name: 'comum' },
    fast:   { r: 12, hp: 1, speed: 112, pts: 150, dmg: 8, emp: 5, name: 'rápido' },
    armor:  { r: 30, hp: 3, speed: 30, pts: 300, dmg: 20, emp: 9, name: 'blindado' },
    gold:   { r: 18, hp: 1, speed: 170, pts: 500, dmg: 0, emp: 25, name: 'dourado' }
  };
  var COLORS = { ivory: '#fff1d6', ember: '#ff7a45', amber: '#ffb347', brass: '#e8b64a', white: '#ffffff', steel: '#9fb0bf', signal: '#ff4a3a' };
  var FONT = '"Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", "Helvetica Neue", system-ui, sans-serif';

  /* ========== estado ========== */
  var state = 'ready';         // ready | running | countdown | paused | dying | over
  var tGame = 0;               // tempo de jogo em segundos (só corre em running)
  var score, combo, bestCombo, shots, hits, kills, bossesKilled;
  var ammo, reloadT, reloadTotal, lastShot;
  var emp, cityHP, wave;
  var drones, boss, parts, rings, floats, queue, spawnT;
  var waveState, waveT, waveShots, waveHits, waveBonusText;
  var trauma, flash, cityFlash, empFlash, bannerT, bannerText, bannerSub;
  var aim = { x: 480, y: 250, vis: false, key: false, touchT: 0 };
  var keys = {};
  var countdownT = 0, pauseReason = '', dyingT = 0;
  var uid = 1, lastCityNote = -9, lastComboAnn = 0;

  var view = { s: 1, ox: 0, oy: 0, cw: 960, ch: 540 };
  var DPR = 1;

  function mult() { return Math.min(8, 1 + Math.floor(combo / 4)); }
  function spdMul() { return Math.min(2.3, 1 + 0.07 * (wave - 1)) * (calm ? 0.75 : 1); }

  /* ========== desenho do fundo (guardado em um canvas e redesenhado só ao mudar de tamanho) ========== */
  var bg = document.createElement('canvas');
  var bgx = bg.getContext('2d');
  var stars = [], skyline = [];
  (function buildCity() {
    var r = mulberry32(20261208);
    for (var i = 0; i < 90; i++) { stars.push({ x: -300 + r() * 1900, y: r() * 300, s: 0.6 + r() * 1.4, p: r() * TAU }); }
    // três camadas de prédios: longe, meio e perto. Posições fixas, então a cidade não "pula" ao mudar de tamanho.
    var layers = [
      { n: 0, y0: 412, hMin: 40, hMax: 130, wMin: 26, wMax: 54, fill: '#4a3b44', edge: 'rgba(255,190,130,.55)', win: 0.10 },
      { n: 1, y0: 440, hMin: 30, hMax: 100, wMin: 30, wMax: 64, fill: '#2f2830', edge: 'rgba(255,176,110,.45)', win: 0.16 },
      { n: 2, y0: 470, hMin: 18, hMax: 62, wMin: 34, wMax: 76, fill: '#1b171c', edge: 'rgba(255,160,90,.38)', win: 0.12 }
    ];
    layers.forEach(function (L) {
      var x = -320, list = [];
      while (x < 1640) {
        var w = L.wMin + r() * (L.wMax - L.wMin), h = L.hMin + r() * (L.hMax - L.hMin);
        var wins = [];
        for (var wy = 8; wy < h - 6; wy += 9) {
          for (var wx = 6; wx < w - 8; wx += 9) { if (r() < L.win) { wins.push({ x: wx, y: wy, c: r() < 0.5 ? '#ffd48a' : (r() < 0.5 ? '#ffb85c' : '#fff0c8') }); } }
        }
        list.push({ x: x, w: w, h: h, wins: wins, ant: r() < 0.25 });
        x += w + r() * 4;
      }
      skyline.push({ cfg: L, list: list });
    });
  })();

  function drawBackground() {
    var cw = view.cw, ch = view.ch;
    bg.width = cw; bg.height = ch;
    var g = bgx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    var x0 = -view.ox / view.s, y0 = -view.oy / view.s, x1 = (cw - view.ox) / view.s, y1 = (ch - view.oy) / view.s;
    g.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
    var sky = g.createLinearGradient(0, y0, 0, LINE + 20);
    sky.addColorStop(0, '#26233a'); sky.addColorStop(0.42, '#5a3b4a'); sky.addColorStop(0.78, '#b8553d'); sky.addColorStop(1, '#f0a15a');
    g.fillStyle = sky; g.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
    // poucas estrelas, só no alto do céu (ainda é entardecer)
    g.fillStyle = 'rgba(255,238,214,.5)';
    stars.forEach(function (s) { if (s.y < 150 && s.x > x0 - 4 && s.x < x1 + 4) { g.fillRect(s.x, s.y, s.s, s.s); } });
    // sol baixo no horizonte, com um halo suave e faixas de nuvem
    var sx = clamp(W * 0.72, 300, 1100), sy = 330, sr = 78;
    var halo = g.createRadialGradient(sx, sy, sr * 0.6, sx, sy, sr * 3);
    halo.addColorStop(0, 'rgba(255,196,120,.45)'); halo.addColorStop(1, 'rgba(255,196,120,0)');
    g.fillStyle = halo; g.fillRect(sx - sr * 3, sy - sr * 3, sr * 6, sr * 6);
    var sg = g.createLinearGradient(0, sy - sr, 0, sy + sr);
    sg.addColorStop(0, '#ffe2a8'); sg.addColorStop(0.55, '#ffab58'); sg.addColorStop(1, '#e0643a');
    g.fillStyle = sg; g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill();
    g.fillStyle = 'rgba(120,52,58,.55)';
    [[-0.6, 0.20, 1.35], [0.45, 0.34, 1.0], [-0.1, 0.5, 1.6]].forEach(function (c) { g.beginPath(); g.ellipse(sx + c[0] * sr, sy - sr * 0.1 + c[1] * sr * 1.2, sr * c[2], 3.4, 0, 0, TAU); g.fill(); });
    // prédios
    skyline.forEach(function (S) {
      var L = S.cfg;
      S.list.forEach(function (b) {
        if (b.x + b.w < x0 - 10 || b.x > x1 + 10) return;
        var top = L.y0 - b.h;
        g.fillStyle = L.fill; g.fillRect(b.x - 0.6, top, b.w + 1.2, y1 - top);
        g.fillStyle = L.edge; g.fillRect(b.x, top, b.w, 1.6);
        g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(b.x + b.w - 3, top, 3, y1 - top); g.fillStyle = L.edge;
        if (b.ant) { g.fillRect(b.x + b.w / 2 - 0.8, top - 14, 1.6, 14); g.fillStyle = COLORS.signal; g.fillRect(b.x + b.w / 2 - 1.8, top - 16, 3.6, 3.6); }
        b.wins.forEach(function (w) { g.fillStyle = w.c; g.globalAlpha = L.n === 0 ? 0.5 : 0.8; g.fillRect(b.x + w.x, top + w.y, 3, 3.6); });
        g.globalAlpha = 1;
      });
    });
    // piso brilhante abaixo da última camada
    var fl = g.createLinearGradient(0, 470, 0, y1);
    fl.addColorStop(0, '#1b171c'); fl.addColorStop(1, '#0e0c10');
    g.fillStyle = fl; g.fillRect(x0 - 2, 500, x1 - x0 + 4, y1 - 499);
    // linha de defesa tracejada
    g.strokeStyle = 'rgba(255,241,214,.6)'; g.lineWidth = 1.5; g.setLineDash([10, 8]);
    g.beginPath(); g.moveTo(x0, LINE); g.lineTo(x1, LINE); g.stroke(); g.setLineDash([]);
  }

  /* ========== sprites (desenhados uma vez, com brilho, para custar pouco por quadro) ========== */
  var sprites = {};
  function makeSprite(r, fn) {
    var half = r + 16, S = half * 2, c = document.createElement('canvas');
    c.width = S * 2; c.height = S * 2;
    var g = c.getContext('2d');
    g.scale(2, 2); g.translate(half, half);
    g.lineJoin = 'round'; g.lineCap = 'round';
    fn(g, r);
    return { c: c, half: half };
  }
  function glow(g, color, blur) { g.shadowColor = color; g.shadowBlur = blur; }
  function poly(g, n, r, rot) { g.beginPath(); for (var i = 0; i < n; i++) { var a = rot + i / n * TAU; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }
  // metal: gradiente radial de claro (canto de cima) para escuro; as luzes são pequenas e pontuais
  function metal(g, r, c0, c1, c2) { var m = g.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 1.1); m.addColorStop(0, c0); m.addColorStop(0.55, c1); m.addColorStop(1, c2); return m; }
  function lamp(g, x, y, r, color) { g.shadowColor = color; g.shadowBlur = 4; g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.shadowBlur = 0; g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * 0.25, y - r * 0.25, r * 0.35, 0, TAU); g.fill(); }

  function buildSprites() {
    sprites.common = makeSprite(20, function (g, r) {
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (d) {
        g.strokeStyle = '#4a4f57'; g.lineWidth = 3.2;
        g.beginPath(); g.moveTo(d[0] * 8, d[1] * 8); g.lineTo(d[0] * 16, d[1] * 16); g.stroke();
        g.fillStyle = 'rgba(205,214,222,.34)'; g.strokeStyle = '#aab3bc'; g.lineWidth = 1.6;
        g.beginPath(); g.ellipse(d[0] * 17, d[1] * 17, 7, 2.8, d[0] * d[1] * 0.6, 0, TAU); g.fill(); g.stroke();
      });
      g.fillStyle = metal(g, r * 0.62, '#dfe5ea', '#808992', '#383d44'); g.strokeStyle = '#1d2024'; g.lineWidth = 2;
      poly(g, 8, r * 0.62, Math.PI / 8); g.fill(); g.stroke();
      g.fillStyle = '#16181c'; g.beginPath(); g.arc(0, 0, r * 0.27, 0, TAU); g.fill();
      lamp(g, 0, 0, r * 0.15, COLORS.ember);
      lamp(g, -r * 0.44, r * 0.05, 1.5, COLORS.amber);
    });
    sprites.fast = makeSprite(12, function (g) {
      g.fillStyle = metal(g, 13, '#cfd6dc', '#69727b', '#2c3036'); g.strokeStyle = '#17191c'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, 13); g.lineTo(-10, -9); g.lineTo(0, -3); g.lineTo(10, -9); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = '#9aa3ac'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-5, -12); g.lineTo(-5, -5); g.moveTo(5, -12); g.lineTo(5, -5); g.stroke();
      lamp(g, 0, 1, 2.6, COLORS.amber);
    });
    [3, 2, 1].forEach(function (hp) {
      sprites['armor' + hp] = makeSprite(30, function (g, r) {
        var edge = hp === 1 ? COLORS.amber : '#cdd6de';
        g.fillStyle = metal(g, r, '#b9c3cc', '#5d666f', '#262a30'); g.strokeStyle = '#14161a'; g.lineWidth = 3;
        poly(g, 6, r, 0); g.fill(); g.stroke();
        g.strokeStyle = edge; g.lineWidth = 2;
        if (hp === 3) { poly(g, 6, r - 2.5, 0); g.stroke(); } else if (hp === 2) {
          for (var i = 0; i < 6; i++) { if (i === 1 || i === 4) continue; var a1 = i / 6 * TAU, a2 = (i + 1) / 6 * TAU; g.beginPath(); g.moveTo(Math.cos(a1) * (r - 2.5), Math.sin(a1) * (r - 2.5)); g.lineTo(Math.cos(a2) * (r - 2.5), Math.sin(a2) * (r - 2.5)); g.stroke(); }
        }
        g.fillStyle = '#23272d'; g.strokeStyle = '#0f1013'; g.lineWidth = 2; poly(g, 6, r * 0.6, 0); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(180,190,200,.55)'; g.lineWidth = 1.6;
        for (var j = 0; j < 3; j++) { var a = j / 3 * TAU + 0.5; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); g.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92); g.stroke(); }
        for (var k = 0; k < 6; k++) { var ak = k / 6 * TAU + Math.PI / 6; g.fillStyle = '#2b2f35'; g.beginPath(); g.arc(Math.cos(ak) * r * 0.8, Math.sin(ak) * r * 0.8, 1.7, 0, TAU); g.fill(); }
        lamp(g, 0, 0, r * 0.17, hp === 1 ? COLORS.amber : COLORS.signal);
        if (hp < 3) { g.strokeStyle = '#0d0e10'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-r * 0.4, -r * 0.5); g.lineTo(-r * 0.1, -r * 0.1); g.lineTo(-r * 0.3, r * 0.2); g.stroke(); }
      });
    });
    sprites.gold = makeSprite(18, function (g, r) {
      g.fillStyle = metal(g, r, '#fff0b8', '#e0a93a', '#7a4d10'); g.strokeStyle = '#5a380c'; g.lineWidth = 2.6;
      g.beginPath(); g.arc(0, 0, r * 0.78, 0, TAU); g.fill(); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.moveTo(-r, 0); g.lineTo(-r * 0.78, 0); g.moveTo(r, 0); g.lineTo(r * 0.78, 0); g.stroke();
      g.fillStyle = '#6d4510'; g.beginPath();
      for (var i = 0; i < 8; i++) { var a = i / 8 * TAU, rr = i % 2 ? r * 0.22 : r * 0.5; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
      g.closePath(); g.fill();
      lamp(g, 0, 0, 2.4, '#fff3c4');
    });
    // chefão: 3 tonalidades de luz (uma por "tier"), casco sempre de metal
    [COLORS.amber, '#d9d2c0', '#ff9b6a'].forEach(function (col, i) {
      sprites['boss' + i] = makeSprite(110, function (g) {
        g.strokeStyle = '#121316'; g.lineWidth = 4;
        g.fillStyle = metal(g, 100, '#b3bcc4', '#56606a', '#22262b');
        g.beginPath(); g.ellipse(0, 6, 100, 30, 0, 0, TAU); g.fill(); g.stroke();
        g.fillStyle = metal(g, 50, '#cdd5dc', '#6d7780', '#2b3036');
        g.beginPath(); g.ellipse(0, -14, 46, 28, 0, Math.PI, TAU); g.fill(); g.stroke();
        g.lineWidth = 3;
        [-70, 70].forEach(function (x) { g.beginPath(); g.arc(x, 8, 20, 0, TAU); g.fillStyle = metal(g, 20, '#8e98a1', '#454c54', '#1c1f23'); g.fill(); g.stroke(); });
        g.strokeStyle = '#2a2e33'; g.beginPath(); g.moveTo(-26, 32); g.lineTo(-18, 46); g.lineTo(-8, 34); g.moveTo(26, 32); g.lineTo(18, 46); g.lineTo(8, 34); g.stroke();
        g.fillStyle = col;
        for (var k = -4; k <= 4; k++) { g.fillRect(k * 18 - 3, 9, 6, 3.2); }
        g.fillStyle = '#101216'; g.beginPath(); g.ellipse(0, -16, 24, 11, 0, 0, TAU); g.fill();
        lamp(g, 0, -16, 5, col);
      });
    });
  }

  // Troca cada sprite por um ImageBitmap quando o navegador sabe fazer (desenha um pouco mais rápido); se não, fica o canvas.
  function bitmapSprites() {
    if (!window.createImageBitmap) return;
    Object.keys(sprites).forEach(function (k) {
      var sp = sprites[k];
      window.createImageBitmap(sp.c).then(function (bm) { sp.c = bm; }).catch(noop);
    });
  }

  /* ========== áudio sintetizado (Web Audio) ========== */
  var AC = null, master = null, noiseBuf = null, sfxLast = {};
  function unlockAudio() {
    if (!sound) return;
    try {
      if (!AC) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return;
        AC = new C();
        master = AC.createGain(); master.gain.value = 0.42; master.connect(AC.destination);
        var len = AC.sampleRate * 0.6, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) { d[i] = Math.random() * 2 - 1; }
        noiseBuf = buf;
      }
      if (AC.state === 'suspended') { AC.resume(); }
    } catch (e) { /* sem áudio */ }
  }
  function tone(f0, f1, dur, type, vol, delay) {
    if (!AC || !sound) return;
    var t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function burst(dur, vol, f0, f1, delay) {
    if (!AC || !sound || !noiseBuf) return;
    var t = AC.currentTime + (delay || 0), s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = noiseBuf; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur); fl.Q.value = 0.9;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
  }
  function sfx(name, p) {
    if (!sound || !AC) return;
    var now = AC.currentTime;
    if (sfxLast[name] && now - sfxLast[name] < 0.03) return;
    sfxLast[name] = now;
    switch (name) {
      case 'shot': tone(980, 160, 0.09, 'square', 0.12); burst(0.05, 0.1, 3000, 800); break;
      case 'hit': tone(520 + (p || 1) * 70, 900 + (p || 1) * 90, 0.09, 'triangle', 0.16); break;
      case 'armor': tone(300, 220, 0.12, 'square', 0.14); burst(0.08, 0.12, 2400, 1200); break;
      case 'weak': tone(900, 1500, 0.12, 'sawtooth', 0.14); tone(450, 300, 0.12, 'square', 0.1); break;
      case 'kill': burst(0.28, 0.3, 2400, 200); tone(180, 50, 0.22, 'sine', 0.22); break;
      case 'miss': tone(180, 120, 0.06, 'triangle', 0.07); break;
      case 'lost': tone(320, 90, 0.2, 'sawtooth', 0.12); break;
      case 'empty': tone(240, 200, 0.04, 'square', 0.06); break;
      case 'reload': tone(420, 520, 0.05, 'square', 0.09); tone(320, 640, 0.07, 'square', 0.09, 0.14); break;
      case 'emp': tone(110, 1400, 0.7, 'sawtooth', 0.2); burst(0.7, 0.28, 300, 4000); break;
      case 'empready': tone(660, 660, 0.08, 'sine', 0.14); tone(990, 990, 0.12, 'sine', 0.14, 0.09); break;
      case 'city': tone(110, 40, 0.45, 'sawtooth', 0.24); burst(0.3, 0.26, 600, 80); break;
      case 'gold': [0, 1, 2, 3].forEach(function (i) { tone(660 * Math.pow(1.26, i), 660 * Math.pow(1.26, i), 0.12, 'sine', 0.14, i * 0.06); }); break;
      case 'boss': tone(440, 440, 0.2, 'sawtooth', 0.14); tone(330, 330, 0.2, 'sawtooth', 0.14, 0.24); tone(440, 440, 0.2, 'sawtooth', 0.14, 0.48); break;
      case 'bossdown': burst(0.9, 0.34, 3000, 100); tone(220, 40, 0.8, 'sawtooth', 0.22); [0, 1, 2].forEach(function (i) { tone(520 * Math.pow(1.33, i), 520 * Math.pow(1.33, i), 0.14, 'sine', 0.14, 0.5 + i * 0.1); }); break;
      case 'wave': [0, 1, 2].forEach(function (i) { tone(440 * Math.pow(1.26, i), 440 * Math.pow(1.26, i), 0.12, 'triangle', 0.14, i * 0.08); }); break;
      case 'over': tone(300, 60, 0.9, 'sawtooth', 0.2); break;
      case 'on': tone(500, 900, 0.1, 'triangle', 0.12); break;
      default: break;
    }
  }

  /* ========== medidas e tamanho do canvas ========== */
  var lite = false;
  function resize() {
    var r = stage.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    DPR = Math.min(window.devicePixelRatio || 1, lite ? 1 : 2);
    var cw = Math.round(r.width * DPR), ch = Math.round(r.height * DPR);
    canvas.width = cw; canvas.height = ch;
    W = clamp(Math.round(H * cw / ch), 432, 1260);
    var s = Math.min(cw / W, ch / H);
    view = { s: s, ox: (cw - W * s) / 2, oy: (ch - H * s) / 2, cw: cw, ch: ch };
    drawBackground();
    measureUi();
    if (state !== 'running') { render(); }
  }

  // Faixas do céu cobertas pelo placar (esquerda/topo) e pelos botões (direita/topo), em unidades do mundo.
  // Drones, dourado e chefão nascem fora delas, para nunca ficarem atrás de um botão.
  var ui = { l: 210, r: 180, b: 100 };
  function measureUi() {
    var r = canvas.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    var toWX = function (px) { return (px * (view.cw / r.width) - view.ox) / view.s; };
    var toWY = function (py) { return (py * (view.ch / r.height) - view.oy) / view.s; };
    // o placar cresce com os pontos e o combo: mede com o texto de pior caso e devolve o original
    var oldScore = elScore.textContent, oldCombo = elCombo.textContent, oldHidden = elCombo.hidden;
    elScore.textContent = '9.999.999'; elCombo.textContent = 'Combo x8 · 99 seguidos'; elCombo.hidden = false;
    var hudR = 0, hudB = 0;
    [].forEach.call(document.querySelectorAll('.hud__main, .hud__chips, .citybar'), function (el) {
      var b = el.getBoundingClientRect();
      hudR = Math.max(hudR, b.right - r.left); hudB = Math.max(hudB, b.bottom - r.top);
    });
    elScore.textContent = oldScore; elCombo.textContent = oldCombo; elCombo.hidden = oldHidden;
    var tb = document.querySelector('.topbtns').getBoundingClientRect();
    ui.l = clamp(toWX(hudR) + 14, 60, W * 0.42);
    ui.r = clamp(W - toWX(tb.left - r.left) + 14, 60, W * 0.3);
    ui.b = clamp(Math.max(toWY(hudB), toWY(tb.bottom - r.top)) + 14, 60, 220);
  }

  function toWorld(e) {
    var r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * (view.cw / r.width) - view.ox) / view.s,
      y: ((e.clientY - r.top) * (view.ch / r.height) - view.oy) / view.s
    };
  }

  /* ========== partida ========== */
  function resetRun() {
    runCount++;
    if (seedBase !== null) { rand = mulberry32(seedBase + runCount - 1); }
    score = 0; combo = 0; bestCombo = 0; shots = 0; hits = 0; kills = 0; bossesKilled = 0;
    ammo = AMMO_MAX; reloadT = 0; reloadTotal = 1; lastShot = -9;
    emp = 0; cityHP = CITY_MAX; wave = startWave;
    drones = []; boss = null; parts = []; rings = []; floats = []; queue = []; spawnT = 0;
    waveState = 'banner'; waveT = 0; waveShots = 0; waveHits = 0;
    trauma = 0; flash = 0; cityFlash = 0; empFlash = 0; bannerT = 0; bannerText = ''; bannerSub = '';
    tGame = 0; dyingT = 0; lastCityNote = -9; lastComboAnn = 0;
    aim.x = W / 2; aim.y = H * 0.42; aim.vis = false; aim.key = false; aim.touchT = 0;
    beginWave();
  }

  function beginWave() {
    waveState = 'banner'; waveT = 0; waveShots = 0; waveHits = 0; queue = []; spawnT = 0.6;
    var isBoss = wave % BOSS_EVERY === 0;
    if (isBoss) {
      bannerText = 'ALERTA: CHEFÃO'; bannerSub = 'Onda ' + wave + ' — mire nos pontos brilhantes';
      sfx('boss');
    } else {
      var n = Math.min(40, 4 + 3 * wave);
      if (calm) { n = Math.round(n * 0.75); }
      var wFast = wave >= 2 ? Math.min(0.4, 0.12 + 0.035 * wave) : 0;
      var wArm = wave >= 3 ? Math.min(0.3, 0.05 + 0.03 * (wave - 2)) : 0;
      for (var i = 0; i < n; i++) {
        var r = rand();
        queue.push(r < wArm ? 'armor' : (r < wArm + wFast ? 'fast' : 'common'));
      }
      if (wave >= 2) { queue.splice(Math.floor(2 + rand() * Math.max(1, n - 3)), 0, 'gold'); }
      var sub = wave === 1 ? 'Drones comuns: toque neles' : (wave === 2 ? 'Chegam os rápidos e o dourado' : (wave === 3 ? 'Chegam os blindados' : 'Mantenha o combo'));
      bannerText = 'ONDA ' + wave; bannerSub = sub;
      sfx('wave');
    }
    if (state !== 'ready') { announce(bannerText + '. ' + bannerSub + '.'); }
    updateHud(true);
  }

  function spawn(type) {
    var T = TYPES[type], m = spdMul(), x, y, vx, vy, tx;
    var d = { id: uid++, type: type, r: T.r, hp: T.hp, maxhp: T.hp, age: 0, ph: rand() * TAU, wob: 0, flash: 0, score: T.pts, dmg: T.dmg, emp: T.emp };
    if (type === 'gold') {
      var fromLeft = rand() < 0.5;
      d.y = Math.min(ui.b + 6 + rand() * 100, H * 0.62); d.x = fromLeft ? -30 : W + 30;
      d.vx = (fromLeft ? 1 : -1) * T.speed * (calm ? 0.75 : 1); d.vy = 0; d.by = d.y;
    } else {
      // nasce no miolo do céu: os cantos de cima ficam sob o placar (esquerda) e os botões (direita)
      var mL = ui.l, mR = ui.r;
      if (W - mL - mR < 160) { mL = mR = Math.max(30, (W - 160) / 2); }
      x = mL + rand() * (W - mL - mR); tx = clamp(x + (rand() - 0.5) * 220, 30, W - 30);
      var sp = T.speed * m, dist = Math.hypot(tx - x, LINE + 30);
      d.x = x; d.y = -T.r - 4;
      d.vx = (tx - x) / dist * sp; d.vy = (LINE + 30) / dist * sp;
      d.wob = type === 'fast' ? 38 : (type === 'common' ? 10 : 0);
    }
    drones.push(d);
    return d;
  }

  function spawnBoss() {
    var tier = Math.floor(wave / BOSS_EVERY), hpMax = 40 + 16 * (tier - 1);
    boss = {
      tier: tier, x: W / 2, y: -80, hp: hpMax, maxhp: hpMax, t: 0, enter: true, flash: 0, spawnT: 3,
      speed: 13 + 2 * Math.min(tier, 6), dir: 1, wp: [{ dx: -70, dy: 8, r: 16 }, { dx: 70, dy: 8, r: 16 }]
    };
    if (tier >= 2) { boss.wp.push({ dx: 0, dy: -16, r: 13 }); }
  }

  function startGame() {
    unlockAudio();
    measureUi();
    state = 'running';
    resetRun();
    ovStart.hidden = true; ovPause.hidden = true; ovOver.hidden = true;
    syncOverlayClass();
    measureUi();   // com a partida rodando o botão de pausa aparece: só agora a faixa dos botões está completa
    blurActive();
    updateHud(true);
    announce('Defesa iniciada. Onda ' + wave + '.');
  }

  function syncOverlayClass() {
    var has = !ovStart.hidden || !ovPause.hidden || !ovOver.hidden;
    stage.classList.toggle('has-overlay', has);
    stage.classList.toggle('is-playing', state === 'running' || state === 'countdown');
    btnPause.disabled = !(state === 'running' || state === 'countdown' || state === 'paused');
    btnPause.classList.toggle('is-paused', state === 'paused');
    btnPause.setAttribute('aria-label', state === 'paused' ? 'Continuar' : 'Pausar');
  }
  function blurActive() { try { if (document.activeElement && document.activeElement !== document.body) { document.activeElement.blur(); } } catch (e) { /* sem foco */ } }

  function pauseGame(why) {
    if (state !== 'running' && state !== 'countdown') return;
    state = 'paused';
    var msg = { hidden: 'Você saiu da aba. O jogo foi pausado.', blur: 'A janela perdeu o foco. O jogo foi pausado.', rotate: 'A tela virou para o retrato. O jogo foi pausado.', fs: 'Saiu da tela cheia. O jogo foi pausado.', option: 'Opção alterada. Vale a partir de agora.' }[why] || '';
    elPauseWhy.textContent = msg; elPauseWhy.hidden = !msg;
    $('pausa-detalhes').textContent = fmt(score) + ' pontos · onda ' + wave + ' · cidade ' + Math.round(cityHP) + '%';
    ovPause.hidden = false;
    syncOverlayClass();
    releaseKeys();
    if (!gated) { window.setTimeout(function () { try { btnResume.focus({ preventScroll: true }); } catch (e) { /* sem foco */ } }, 0); }
    announce('Jogo pausado.');
    render();
  }
  function resumeGame() {
    if (state !== 'paused' || gated) return;
    state = 'countdown'; countdownT = 3;
    ovPause.hidden = true;
    syncOverlayClass();
    measureUi();
    blurActive();
    announce('Continuando em 3 segundos.');
  }
  function togglePause() {
    if (state === 'running' || state === 'countdown') { pauseGame(''); } else if (state === 'paused') { resumeGame(); }
  }

  function gameOver() {
    state = 'dying'; dyingT = 0;
    sfx('over');
    cityFlash = 1;
    for (var i = 0; i < 6; i++) { boom(rand() * W, LINE - 10 - rand() * 40, COLORS.amber, 18); }
    syncOverlayClass();
    releaseKeys();
  }
  function showOver() {
    state = 'over';
    var isNew = score > best && score > 0;
    var prev = best;
    if (score > best) { best = score; if (!testHook) { store(K_BEST, String(best)); } }
    $('fim-pontos').textContent = fmt(score);
    var rec = $('fim-recorde');
    rec.textContent = isNew ? (prev > 0 ? 'Novo recorde! Antes: ' + fmt(prev) + '.' : 'Primeiro recorde guardado.') : (best > 0 ? 'Recorde: ' + fmt(best) + '.' : 'Ainda sem recorde: marque pontos para guardar o primeiro.');
    var dica = $('fim-dica');
    if (dica) {
      var acc = shots ? hits / shots : 0;
      dica.textContent = shots < 6 ? 'Poucos tiros nesta defesa. Mire no drone e toque ou clique: cada acerto enche o EMP.'
        : acc < 0.5 ? 'Menos da metade dos tiros acertou, e cada erro zera o combo. Espere o drone entrar na mira antes de atirar.'
        : bossesKilled === 0 && wave >= 5 ? 'O chefão pede tiro nos pontos fracos que brilham: eles levam 5 vezes mais dano. Guarde o EMP para ele.'
        : bestCombo >= 8 ? 'Combo máximo atingido (x8). Para ir além, guarde o EMP para a onda em que a tela encher.'
        : 'Seu melhor combo foi ' + bestCombo + '. A cada 4 acertos seguidos o multiplicador sobe, até x8.';
    }
    rec.classList.toggle('is-new', isNew);
    $('fim-precisao').textContent = shots ? Math.round(hits / shots * 100) + '%' : '—';
    $('fim-onda').textContent = String(wave);
    $('fim-combo').textContent = String(bestCombo);
    $('fim-drones').textContent = String(kills);
    $('fim-chefes').textContent = String(bossesKilled);
    ovOver.hidden = false;
    syncOverlayClass();
    updateHud(true);
    announce('A cidade caiu. ' + fmt(score) + ' pontos, precisão ' + (shots ? Math.round(hits / shots * 100) : 0) + ' por cento, onda ' + wave + '.' + (isNew ? ' Novo recorde.' : ''));
    window.setTimeout(function () { if (state === 'over' && !gated) { try { btnAgain.focus({ preventScroll: true }); } catch (e) { /* sem foco */ } } }, 0);
    render();
  }

  /* ========== efeitos ========== */
  function addPart(p) { if (parts.length > 700) { parts.shift(); } parts.push(p); }
  function boom(x, y, color, n, big) {
    var count = Math.round(n * (reduced ? 0.45 : 1) * (lite ? 0.6 : 1));
    for (var i = 0; i < count; i++) {
      var a = rand() * TAU, sp = (big ? 90 : 60) + rand() * (big ? 330 : 240);
      addPart({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20, life: 0.35 + rand() * 0.55, max: 0.9, c: rand() < 0.3 ? '#ffffff' : color, s: 1.5 + rand() * 2.6, line: rand() < 0.45 });
    }
    rings.push({ x: x, y: y, r: 4, max: big ? 90 : 40, t: 0, dur: big ? 0.6 : 0.35, c: color });
  }
  function floatText(x, y, text, color, size) { floats.push({ x: x, y: y, t: 0, text: text, c: color || '#fff', size: size || 15 }); }
  function shake(v) { if (!reduced) { trauma = Math.min(1, trauma + v); } }

  /* ========== tiro ========== */
  function startReload(manual) {
    if (reloadT > 0 || ammo >= AMMO_MAX) return;
    reloadTotal = manual ? RELOAD_MANUAL : RELOAD_AUTO; reloadT = reloadTotal;
    updateHud(false);
    sfx('reload');
  }

  function pickTarget(x, y, tol) {
    var bestD = 1e9, pick = null, i, d, dd;
    for (i = 0; i < drones.length; i++) {
      d = drones[i];
      dd = Math.hypot(x - d.x, y - d.y) - (d.r + tol + (d.type === 'fast' ? 6 : 0));
      if (dd <= 0 && dd < bestD) { bestD = dd; pick = { kind: 'drone', d: d }; }
    }
    if (pick) return pick;
    if (boss && !boss.enter) {
      for (i = 0; i < boss.wp.length; i++) {
        var w = boss.wp[i];
        if (Math.hypot(x - (boss.x + w.dx), y - (boss.y + w.dy)) <= w.r + tol) { return { kind: 'weak', i: i }; }
      }
      var nx = (x - boss.x) / (104 + tol), ny = (y - (boss.y + 4)) / (40 + tol);
      if (nx * nx + ny * ny <= 1) { return { kind: 'body' }; }
    }
    return null;
  }

  function fireAt(x, y, how) {
    if (state !== 'running') return;
    if (reloadT > 0) { sfx('empty'); return; }
    if (ammo <= 0) { startReload(false); return; }
    if (tGame - lastShot < 0.07) return;
    lastShot = tGame;
    ammo--; shots++; waveShots++;
    var tol = how === 'touch' ? 18 : (how === 'key' ? 6 : 5);
    var res = pickTarget(x, y, tol);
    sfx('shot');
    // linha de disparo saindo de baixo
    addPart({ x: x, y: y, vx: 0, vy: 0, life: 0.1, max: 0.1, c: COLORS.ivory, s: 3, line: false });
    if (res) { applyHit(res, x, y); } else { miss(x, y); }
    if (ammo <= 0) { startReload(false); }
    updateHud(false);
  }

  function miss(x, y) {
    if (combo >= 3) { announceSoft('Combo perdido.'); }
    combo = 0;
    sfx('miss');
    rings.push({ x: x, y: y, r: 3, max: 16, t: 0, dur: 0.22, c: '#8a7a68' });
    shake(0.03);
  }

  function registerHit() {
    hits++; waveHits++; combo++;
    if (combo > bestCombo) { bestCombo = combo; }
    var m = mult();
    if (m > lastComboAnn) { announceSoft('Combo x' + m + '.'); }
    lastComboAnn = m;
  }

  function applyHit(res, x, y) {
    registerHit();
    var m = mult();
    if (res.kind === 'drone') {
      var d = res.d;
      d.hp--; d.flash = 0.12;
      score += 10 * m;
      if (d.hp <= 0) { killDrone(d, true); } else {
        sfx('armor'); boom(d.x, d.y, COLORS.steel, 8); shake(0.06);
        floatText(d.x, d.y - d.r - 4, d.hp + '/' + d.maxhp, COLORS.ivory, 13);
      }
    } else {
      var dmg = res.kind === 'weak' ? 5 : 1;
      boss.hp -= dmg; boss.flash = 0.12;
      score += (res.kind === 'weak' ? 40 : 10) * m;
      sfx(res.kind === 'weak' ? 'weak' : 'armor');
      boom(x, y, res.kind === 'weak' ? '#fff3a0' : COLORS.amber, res.kind === 'weak' ? 14 : 6);
      shake(res.kind === 'weak' ? 0.1 : 0.04);
      if (res.kind === 'weak') { floatText(x, y - 12, 'PONTO FRACO', COLORS.brass, 13); }
      if (boss.hp <= 0) { killBoss(); }
    }
    sfx('hit', m);
    addEmp(1);
    updateHud(false);
  }

  function killDrone(d, byShot, noEmp) {
    var m = byShot ? mult() : 1, pts = d.score * m;
    score += pts; kills++;
    var col = d.type === 'gold' ? COLORS.brass : (d.type === 'fast' ? COLORS.amber : (d.type === 'armor' ? COLORS.steel : COLORS.ember));
    boom(d.x, d.y, col, d.type === 'armor' ? 30 : 20, d.type === 'armor');
    floatText(d.x, d.y - d.r, '+' + fmt(pts) + (m > 1 ? ' x' + m : ''), d.type === 'gold' ? COLORS.brass : '#fff', d.type === 'gold' ? 20 : 15);
    sfx(d.type === 'gold' ? 'gold' : 'kill');
    shake(d.type === 'armor' ? 0.18 : 0.08);
    if (!noEmp) { addEmp(d.emp); }
    if (d.type === 'gold') {
      cityHP = Math.min(CITY_MAX, cityHP + 4);
      floatText(d.x, d.y + 12, 'cidade +4%', COLORS.ivory, 13);
      announce('Drone dourado destruído. EMP mais cheio e cidade consertada.');
    }
    d.dead = true;
  }

  function killBoss() {
    var pts = 1500 * boss.tier * mult();
    score += pts; bossesKilled++; kills++;
    for (var i = 0; i < 8; i++) { boom(boss.x + (rand() - 0.5) * 180, boss.y + (rand() - 0.5) * 50, i % 2 ? COLORS.amber : COLORS.brass, 24, true); }
    floatText(boss.x, boss.y - 40, 'CHEFÃO DESTRUÍDO +' + fmt(pts), COLORS.brass, 22);
    sfx('bossdown');
    shake(0.7); if (!reduced) { flash = 0.5; }
    drones.forEach(function (d) { if (!d.dead) { killDrone(d, false, true); } });
    cityHP = Math.min(CITY_MAX, cityHP + 25);
    emp = Math.min(EMP_MAX, emp + 40); syncEmp();
    boss = null;
    announce('Chefão destruído. Cidade consertada em 25%.');
  }

  function addEmp(v) {
    var was = emp >= EMP_MAX;
    emp = Math.min(EMP_MAX, emp + v);
    if (!was && emp >= EMP_MAX) { sfx('empready'); announce('EMP pronto. Toque no botão ou aperte Espaço.'); }
    syncEmp();
  }
  function syncEmp() {
    var pct = Math.floor(emp);
    elEmp.textContent = String(pct);
    btnEmp.style.setProperty('--n', pct + '%');
    var ready = emp >= EMP_MAX;
    btnEmp.classList.toggle('is-ready', ready);
    btnEmp.setAttribute('aria-disabled', String(!ready));
    btnEmp.setAttribute('aria-label', ready ? 'Disparar EMP: pronto' : 'EMP carregando: ' + pct + ' por cento');
  }

  function fireEmp() {
    if (state !== 'running') return;
    if (emp < EMP_MAX) { sfx('empty'); announceSoft('EMP carregando: ' + Math.floor(emp) + ' por cento.'); return; }
    emp = 0; syncEmp();
    var n = 0;
    drones.forEach(function (d) { if (!d.dead) { n++; killDrone(d, false, true); } });
    if (boss) {
      boss.hp = Math.max(1, boss.hp - boss.maxhp * 0.25); boss.flash = 0.3;
      boom(boss.x, boss.y, COLORS.ivory, 30, true);
    }
    rings.push({ x: W / 2, y: LINE, r: 10, max: Math.max(W, 700) * 0.95, t: 0, dur: 0.75, c: COLORS.ivory, big: true });
    if (!reduced) { flash = 0.55; }
    shake(0.4);
    sfx('emp');
    announce('EMP disparado: ' + n + ' drones destruídos' + (boss ? ' e o chefão perdeu 25% da vida' : '') + '.');
    updateHud(true);
  }

  function hurtCity(dmg, x, label) {
    if (godMode) { dmg = 0; }
    cityHP = Math.max(0, cityHP - dmg);
    cityFlash = 1; shake(0.35); sfx('city');
    boom(x, LINE, COLORS.signal, 26, true);
    if (dmg > 0) { floatText(x, LINE - 30, '-' + dmg + '% cidade', COLORS.signal, 17); }
    if (tGame - lastCityNote > 6) { lastCityNote = tGame; announce(label + ' passou. Cidade em ' + Math.round(cityHP) + ' por cento.'); }
    if (cityHP <= 0 && state === 'running') { gameOver(); }
  }

  /* ========== atualização ========== */
  var announceT = 0;
  function announce(msg) { elAnnounce.textContent = ''; announceT = window.setTimeout(function () { elAnnounce.textContent = msg; }, 30); }
  function announceSoft(msg) { if (tGame - (announceSoft.t || -9) > 2.5) { announceSoft.t = tGame; announce(msg); } }

  function step(dt) {
    if (state === 'countdown') {
      countdownT -= dt;
      if (countdownT <= 0) { state = 'running'; syncOverlayClass(); announce('Valendo.'); }
      return;
    }
    if (state === 'dying') {
      dyingT += dt; updateFx(dt);
      if (dyingT > 1.1) { showOver(); }
      return;
    }
    if (state !== 'running') return;
    tGame += dt;

    // mira pelo teclado
    var kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    if (kx || ky) {
      var l = Math.hypot(kx, ky), sp = 470 * (keys.slow ? 0.4 : 1);
      aim.x = clamp(aim.x + kx / l * sp * dt, 0, W); aim.y = clamp(aim.y + ky / l * sp * dt, 0, H);
      aim.key = true; aim.vis = true;
    }

    // recarga
    if (reloadT > 0) {
      reloadT -= dt;
      if (reloadT <= 0) { reloadT = 0; ammo = AMMO_MAX; sfx('empready'); }
      updateHud(false);
    }

    // ondas
    waveT += dt;
    var isBoss = wave % BOSS_EVERY === 0;
    if (waveState === 'banner') {
      if (waveT > 2.1) {
        waveState = 'spawning'; waveT = 0;
        if (isBoss) { spawnBoss(); }
      }
    } else if (waveState === 'spawning') {
      spawnT -= dt;
      var interval = Math.max(0.4, 1.5 - 0.09 * (wave - 1)) * (calm ? 1.25 : 1);
      if (!isBoss && queue.length && spawnT <= 0) {
        spawn(queue.shift());
        spawnT = interval * (0.75 + rand() * 0.5);
      }
      var live = drones.filter(function (d) { return !d.dead; }).length;
      if (!queue.length && !boss && live === 0 && (!isBoss || waveT > 0.1)) { endWave(); }
    } else if (waveState === 'interlude') {
      if (waveT > 2.6) { wave++; beginWave(); }
    }

    // drones
    var i, d;
    for (i = 0; i < drones.length; i++) {
      d = drones[i];
      if (d.dead) continue;
      d.age += dt; if (d.flash > 0) { d.flash -= dt; }
      if (d.type === 'gold') {
        d.x += d.vx * dt; d.y = d.by + Math.sin(d.age * 3) * 22;
        if (d.x < -50 || d.x > W + 50) { d.dead = true; announceSoft('O drone dourado escapou.'); }
        continue;
      }
      d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.wob) { d.x += Math.cos(d.age * (d.type === 'fast' ? 5 : 2.4) + d.ph) * d.wob * dt; }
      d.x = clamp(d.x, d.r * 0.5, W - d.r * 0.5);
      // na faixa do topo, o drone não entra atrás do placar nem dos botões
      if (d.y < ui.b + 24 && d.y > 0) { d.x = clamp(d.x, Math.min(ui.l, W / 2), Math.max(W - ui.r, W / 2)); }
      if (d.y >= LINE) {
        d.dead = true;
        hurtCity(d.dmg, d.x, 'Um drone ' + TYPES[d.type].name);
        sfx('lost');
        if (state !== 'running') { return; }
      }
    }
    drones = drones.filter(function (q) { return !q.dead; });

    // chefão
    if (boss) {
      boss.t += dt; if (boss.flash > 0) { boss.flash -= dt; }
      if (boss.enter) {
        boss.y += 70 * dt;
        var hover = Math.max(92, ui.b + 36);
        if (boss.y >= hover) { boss.y = hover; boss.enter = false; }
      } else {
        boss.x += boss.dir * (60 + 4 * boss.tier) * dt;
        if (boss.x > W - 120) { boss.dir = -1; } else if (boss.x < 120) { boss.dir = 1; }
        boss.y += boss.speed * (calm ? 0.75 : 1) * dt;
        boss.spawnT -= dt;
        if (boss.spawnT <= 0) {
          boss.spawnT = Math.max(2.4, 4.2 - 0.3 * boss.tier);
          var nm = Math.min(3, 1 + Math.floor(boss.tier / 2));
          for (var k = 0; k < nm; k++) {
            var q = spawn(rand() < 0.3 && boss.tier > 1 ? 'fast' : 'common');
            q.x = clamp(boss.x + (k - (nm - 1) / 2) * 50, 30, W - 30); q.y = boss.y + 30;
            q.vx = (rand() - 0.5) * 40; q.vy = Math.max(q.vy, 46);
          }
          sfx('empty');
        }
        if (boss.y > LINE - 52) {
          hurtCity(40, boss.x, 'O chefão');
          boom(boss.x, boss.y, COLORS.amber, 40, true);
          boss = null;
          announce('O chefão chegou à linha de defesa.');
        }
      }
    }

    updateFx(dt);
    updateHud(false);
  }

  function endWave() {
    waveState = 'interlude'; waveT = 0;
    var acc = waveShots ? waveHits / waveShots : 0;
    var bonus = 150 * wave + (waveShots >= 8 && acc >= 0.8 ? 250 : 0);
    score += bonus;
    waveBonusText = 'Onda ' + wave + ' concluída  +' + fmt(bonus) + (acc >= 0.8 && waveShots >= 8 ? '  (bônus de precisão)' : '');
    bannerText = 'ONDA ' + wave + ' CONCLUÍDA'; bannerSub = '+' + fmt(bonus) + ' pontos · precisão ' + Math.round(acc * 100) + '%';
    announce('Onda ' + wave + ' concluída. Bônus ' + fmt(bonus) + '. Precisão ' + Math.round(acc * 100) + ' por cento.');
    sfx('wave');
    updateHud(true);
  }

  function updateFx(dt) {
    var i, p;
    for (i = parts.length - 1; i >= 0; i--) {
      p = parts[i]; p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985; p.vy = p.vy * 0.985 + 120 * dt;
    }
    for (i = rings.length - 1; i >= 0; i--) { rings[i].t += dt; if (rings[i].t >= rings[i].dur) { rings.splice(i, 1); } }
    for (i = floats.length - 1; i >= 0; i--) { floats[i].t += dt; if (floats[i].t > 1.1) { floats.splice(i, 1); } }
    trauma = Math.max(0, trauma - dt * 1.6);
    flash = Math.max(0, flash - dt * 1.8);
    cityFlash = Math.max(0, cityFlash - dt * 1.6);
    if (aim.touchT > 0) { aim.touchT -= dt; if (aim.touchT <= 0 && !aim.key && lastPointer === 'touch') { aim.vis = false; } }
  }

  /* ========== HUD (DOM) ========== */
  var hudCache = {};
  function setText(el, key, val) { if (hudCache[key] !== val) { hudCache[key] = val; el.textContent = val; } }
  function updateHud(force) {
    if (force) { hudCache = {}; }
    setText(elScore, 's', fmt(score || 0));
    setText(elBest, 'b', fmt(Math.max(best, 0)));
    setText(elWave, 'w', String(wave || 1));
    if (elAmmo) { setText(elAmmo, 'a', reloadT > 0 ? 'recarga' : String(ammo === undefined ? AMMO_MAX : ammo)); }
    var c = Math.round(cityHP === undefined ? CITY_MAX : cityHP);
    setText(elCity, 'c', String(c));
    if (hudCache.cbar !== c) {
      hudCache.cbar = c;
      elCityBar.style.width = c + '%';
      elCityWrap.classList.toggle('is-low', c <= 50 && c > 25);
      elCityWrap.classList.toggle('is-crit', c <= 25);
    }
    var m = combo ? mult() : 1;
    var ctext = combo >= 2 ? (m > 1 ? 'Combo x' + m + ' · ' : '') + combo + ' seguidos' : '';
    if (hudCache.combo !== ctext) { hudCache.combo = ctext; elCombo.textContent = ctext; elCombo.hidden = !ctext; }
  }

  /* ========== desenho ========== */
  function drawSprite(spr, x, y, scale, rot, alpha) {
    ctx.save();
    ctx.translate(x, y);
    if (rot) { ctx.rotate(rot); }
    if (alpha !== undefined) { ctx.globalAlpha = alpha; }
    var s = spr.half * 2 * (scale || 1);
    ctx.drawImage(spr.c, -s / 2, -s / 2, s, s);
    ctx.restore();
  }

  function render() {
    var g = ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (bg.width > 0 && bg.height > 0) { g.drawImage(bg, 0, 0); }
    var sx = 0, sy = 0;
    if (trauma > 0 && !reduced) { var a = trauma * trauma * 9; sx = (rand() - 0.5) * a; sy = (rand() - 0.5) * a; }
    g.setTransform(view.s, 0, 0, view.s, view.ox + sx * view.s, view.oy + sy * view.s);

    // estrelas que piscam (só sem movimento reduzido)
    if (!reduced) {
      g.fillStyle = '#ffffff';
      for (var i = 0; i < stars.length; i += 3) {
        var st = stars[i];
        g.globalAlpha = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(tGame * 1.7 + st.p));
        g.fillRect(st.x, st.y, st.s + 0.6, st.s + 0.6);
      }
      g.globalAlpha = 1;
    }

    var d, n;
    // drones
    if (drones) {
      for (n = 0; n < drones.length; n++) {
        d = drones[n];
        var spr = d.type === 'armor' ? sprites['armor' + d.hp] : sprites[d.type];
        var bob = d.type === 'gold' ? 1 + 0.06 * Math.sin(d.age * 8) : 1;
        if (d.type === 'gold') { // rastro dourado
          g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(232,182,74,.16)';
          for (var tl = 1; tl <= 4; tl++) { g.beginPath(); g.arc(d.x - d.vx * tl * 0.02, d.y, d.r * (1 - tl * 0.17), 0, TAU); g.fill(); }
          g.globalCompositeOperation = 'source-over';
        }
        drawSprite(spr, d.x, d.y, bob, d.type === 'gold' ? 0 : clamp(d.vx * 0.006, -0.35, 0.35) + (d.type === 'armor' ? d.age * 0.4 : 0));
        if (d.flash > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(d.x, d.y, d.r * 0.9, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; }
      }
    }
    // chefão
    if (boss) { drawBoss(g); }

    // anéis e partículas
    g.globalCompositeOperation = 'lighter';
    rings.forEach(function (r) {
      var k = r.t / r.dur, rad = lerp(r.r, r.max, 1 - Math.pow(1 - k, 2));
      g.globalAlpha = (1 - k) * (r.big ? 0.9 : 0.8); g.strokeStyle = r.c; g.lineWidth = r.big ? 6 * (1 - k) + 1 : 2.2;
      g.beginPath(); g.arc(r.x, r.y, rad, 0, TAU); g.stroke();
    });
    parts.forEach(function (p) {
      var k = clamp(p.life / p.max, 0, 1);
      g.globalAlpha = k; g.strokeStyle = p.c; g.fillStyle = p.c;
      if (p.line) { g.lineWidth = p.s * 0.7; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); g.stroke(); } else { g.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
    });
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';

    // textos flutuantes
    g.textAlign = 'center'; g.textBaseline = 'middle';
    floats.forEach(function (f) {
      var k = f.t / 1.1;
      g.globalAlpha = 1 - k * k; g.font = '800 ' + f.size + 'px ' + FONT;
      g.lineWidth = 4; g.strokeStyle = 'rgba(20,17,22,.85)'; g.strokeText(f.text, f.x, f.y - k * 34);
      g.fillStyle = f.c; g.fillText(f.text, f.x, f.y - k * 34);
    });
    g.globalAlpha = 1;

    // faixa de onda
    if (state === 'running' && (waveState === 'banner' || waveState === 'interlude')) {
      var bt = waveState === 'banner' ? waveT : waveT, life = waveState === 'banner' ? 2.1 : 2.6;
      var al = clamp(Math.min(bt / 0.25, (life - bt) / 0.35), 0, 1);
      g.globalAlpha = al; g.fillStyle = 'rgba(20,17,22,.55)'; g.fillRect(0, H * 0.3, W, 92);
      g.fillStyle = waveText() === 'ALERTA: CHEFÃO' ? COLORS.amber : COLORS.ivory; g.font = '800 38px ' + FONT; g.fillText(waveText(), W / 2, H * 0.3 + 34);
      g.fillStyle = '#f6eee2'; g.font = '600 17px ' + FONT; g.fillText(bannerSub, W / 2, H * 0.3 + 70);
      g.globalAlpha = 1;
    }
    if (state === 'countdown') {
      g.fillStyle = 'rgba(20,17,22,.45)'; g.fillRect(0, 0, W, H);
      g.fillStyle = COLORS.ivory; g.font = '800 96px ' + FONT; g.fillText(String(Math.max(1, Math.ceil(countdownT))), W / 2, H / 2 - 10);
    }

    // barra do chefão (o texto fica no painel escuro, acima da barra, para ter contraste)
    if (boss && !boss.enter) {
      var bw = Math.min(420, W - 200), bx = W / 2 - bw / 2, by = 30;
      g.fillStyle = 'rgba(20,17,22,.8)'; g.fillRect(bx - 6, by - 24, bw + 12, 46);
      g.fillStyle = '#ffffff'; g.font = '800 12px ' + FONT; g.fillText('CHEFÃO  ·  ' + Math.max(0, Math.ceil(boss.hp)) + ' / ' + boss.maxhp, W / 2, by - 11);
      g.fillStyle = 'rgba(246,238,226,.22)'; g.fillRect(bx, by, bw, 12);
      g.fillStyle = boss.hp / boss.maxhp < 0.3 ? COLORS.ember : COLORS.amber; g.fillRect(bx, by, bw * clamp(boss.hp / boss.maxhp, 0, 1), 12);
    }

    // munição
    if (ammo !== undefined && (state === 'running' || state === 'countdown' || state === 'paused')) {
      var pw = 7, gap = 4, total = AMMO_MAX * (pw + gap) - gap, px = W / 2 - total / 2, py = H - 24;
      for (var a2 = 0; a2 < AMMO_MAX; a2++) {
        var full = reloadT > 0 ? (a2 < Math.floor((1 - reloadT / reloadTotal) * AMMO_MAX)) : a2 < ammo;
        g.fillStyle = full ? (reloadT > 0 ? COLORS.brass : COLORS.ivory) : 'rgba(246,238,226,.22)';
        g.fillRect(px + a2 * (pw + gap), py, pw, 16);
      }
      if (reloadT > 0) { g.fillStyle = COLORS.brass; g.font = '800 12px ' + FONT; g.fillText('RECARREGANDO', W / 2, py - 10); }
    }

    // clarões e vinheta
    if (cityFlash > 0 && !reduced) { var gr = g.createLinearGradient(0, H * 0.6, 0, H); gr.addColorStop(0, 'rgba(255,98,48,0)'); gr.addColorStop(1, 'rgba(255,98,48,' + (0.55 * cityFlash) + ')'); g.fillStyle = gr; g.fillRect(-300, H * 0.6, W + 600, H * 0.4 + 300); }
    if (flash > 0 && !reduced) { g.fillStyle = 'rgba(255,240,215,' + (flash * 0.5) + ')'; g.fillRect(-300, -300, W + 600, H + 600); }

    // mira
    if (aim.vis && (state === 'running' || state === 'countdown')) { drawReticle(g); }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  function waveText() { return bannerText; }

  function drawBoss(g) {
    var b = boss, spr = sprites['boss' + ((b.tier - 1) % 3)];
    drawSprite(spr, b.x, b.y + 4, 1, Math.sin(b.t * 1.4) * 0.03);
    if (b.flash > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(b.x, b.y + 6, 100, 30, 0, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; }
    var pulse = 0.5 + 0.5 * Math.sin(b.t * 6);
    b.wp.forEach(function (w) {
      var wx = b.x + w.dx, wy = b.y + w.dy;
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = 'rgba(255,230,120,' + (0.28 + 0.22 * pulse) + ')'; g.beginPath(); g.arc(wx, wy, w.r + 5 + pulse * 3, 0, TAU); g.fill();
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#fff6b0'; g.beginPath(); g.arc(wx, wy, w.r * 0.55, 0, TAU); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.beginPath(); g.arc(wx, wy, w.r, 0, TAU); g.stroke();
      g.lineWidth = 1.6; g.beginPath(); g.moveTo(wx - w.r - 4, wy); g.lineTo(wx - w.r + 5, wy); g.moveTo(wx + w.r - 5, wy); g.lineTo(wx + w.r + 4, wy); g.stroke();
    });
  }

  function drawReticle(g) {
    var x = aim.x, y = aim.y, r = 17;
    var rel = reloadT > 0, col = rel ? COLORS.brass : COLORS.ivory;
    g.save();
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(20,17,22,.8)'; g.lineWidth = 6;
    ret(g, x, y, r, rel);
    g.strokeStyle = col; g.lineWidth = 2.6;
    ret(g, x, y, r, rel);
    g.fillStyle = col; g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill();
    if (rel) { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 7, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - reloadT / reloadTotal)); g.stroke(); }
    g.restore();
  }
  function ret(g, x, y, r, dashed) {
    g.beginPath(); if (dashed) { g.setLineDash([5, 5]); } g.arc(x, y, r, 0, TAU); g.stroke(); g.setLineDash([]);
    g.beginPath();
    g.moveTo(x - r - 8, y); g.lineTo(x - r + 5, y); g.moveTo(x + r - 5, y); g.lineTo(x + r + 8, y);
    g.moveTo(x, y - r - 8); g.lineTo(x, y - r + 5); g.moveTo(x, y + r - 5); g.lineTo(x, y + r + 8);
    g.stroke();
  }

  /* ========== laço principal ========== */
  var lastT = 0, slowFrames = 0, acc = 0;
  function frame(ts) {
    window.requestAnimationFrame(frame);
    if (manualClock) { return; }
    var dt = lastT ? (ts - lastT) / 1000 : 0.016;
    lastT = ts;
    if (dt > 0.1) { dt = 0.1; }
    acc += dt;
    var guard = 0;
    while (acc >= 1 / 60 && guard++ < 6) { step(1 / 60); acc -= 1 / 60; }
    if (guard >= 6) { acc = 0; }
    if (dt > 0.034 && (state === 'running')) { slowFrames++; } else if (slowFrames > 0) { slowFrames--; }
    if (slowFrames > 90 && !lite) { lite = true; resize(); }
    render();
  }

  /* ========== entradas ========== */
  var lastPointer = 'mouse';
  canvas.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    lastPointer = 'mouse';
    var p = toWorld(e); aim.x = clamp(p.x, 0, W); aim.y = clamp(p.y, 0, H); aim.vis = true; aim.key = false;
  });
  canvas.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch' && !aim.key) { aim.vis = false; } });
  canvas.addEventListener('pointerdown', function (e) {
    noteTouch(e);
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var p = toWorld(e);
    var how = e.pointerType === 'touch' ? 'touch' : 'mouse';
    lastPointer = how;
    aim.x = clamp(p.x, 0, W); aim.y = clamp(p.y, 0, H); aim.vis = true; aim.key = false;
    if (how === 'touch') { aim.touchT = 0.5; }
    fireAt(p.x, p.y, how);
  });
  stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  function releaseKeys() { keys = {}; }
  var CODE = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ShiftLeft: 'slow', ShiftRight: 'slow' };
  // Espaço/Enter só começam a partida se o jogo está à vista; senão o Espaço continua rolando a página.
  function stageInView() {
    var r = stage.getBoundingClientRect(), vh = window.innerHeight || 1;
    return r.top < vh * 0.5 && r.bottom > vh * 0.5;
  }
  function onButton(e) { var t = e.target; return t && (t.tagName === 'BUTTON' || t.tagName === 'A'); }
  document.addEventListener('keydown', function (e) {
    if (gated || e.ctrlKey || e.metaKey || e.altKey) return;
    var c = e.code;
    if (c === 'KeyF') { if (fsSupported()) { e.preventDefault(); toggleFs(); } return; }
    if (c === 'KeyM') { toggleSound(); return; }
    if (state === 'running' || state === 'countdown') {
      if (CODE[c]) { e.preventDefault(); keys[CODE[c]] = true; if (state === 'running') { aim.vis = true; } return; }
      if (c === 'KeyP' || c === 'Escape') { e.preventDefault(); pauseGame(''); return; }
      if (state !== 'running') return;
      if (c === 'KeyZ' || c === 'KeyJ' || c === 'KeyK' || (c === 'Enter' && !onButton(e))) { e.preventDefault(); if (!e.repeat) { aim.key = true; aim.vis = true; fireAt(aim.x, aim.y, 'key'); } return; }
      if (c === 'KeyE' || (c === 'Space' && !onButton(e))) { e.preventDefault(); if (!e.repeat) { fireEmp(); } return; }
      if (c === 'KeyR') { if (!e.repeat) { startReload(true); } return; }
    } else if (state === 'paused') {
      if (c === 'KeyP' || c === 'Escape') { e.preventDefault(); resumeGame(); }
    } else if ((state === 'ready' || state === 'over') && !onButton(e) && stageInView()) {
      if (c === 'Space' || c === 'Enter') { e.preventDefault(); startGame(); }
    }
  });
  document.addEventListener('keyup', function (e) { if (CODE[e.code]) { keys[CODE[e.code]] = false; } });

  btnEmp.addEventListener('click', function (e) { fireEmp(); if (e.detail > 0) { blurActive(); } });
  btnReload.addEventListener('click', function (e) { if (state === 'running') { startReload(true); } if (e.detail > 0) { blurActive(); } });
  btnStart.addEventListener('click', startGame);
  btnAgain.addEventListener('click', startGame);
  btnResume.addEventListener('click', resumeGame);
  btnPause.addEventListener('click', function (e) { togglePause(); if (e.detail > 0) { blurActive(); } });

  /* ========== tela cheia, celular deitado e aviso "vire o celular" ========== */
  var touchMode = false, portraitOverride = false, gated = false;
  function detectTouch() {
    var mm = window.matchMedia ? window.matchMedia.bind(window) : null;
    return !!((mm && mm('(pointer: coarse)').matches) || ((navigator.maxTouchPoints || 0) > 0 && mm && mm('(hover: none)').matches));
  }
  touchMode = detectTouch();
  function noteTouch(e) { if (e && e.pointerType === 'touch' && !touchMode) { touchMode = true; syncLayout(); } }

  function fsActive() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function fsSupported() {
    var d = root;
    return !!(d.requestFullscreen || d.webkitRequestFullscreen) && document.fullscreenEnabled !== false && document.webkitFullscreenEnabled !== false;
  }
  function enterFs() {
    var rq = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!rq) return;
    try {
      var p = rq.call(root, { navigationUI: 'hide' });
      if (p && p.then) {
        p.then(function () {
          try { if (touchMode && window.screen && screen.orientation && screen.orientation.lock) { screen.orientation.lock('landscape').catch(noop); } } catch (e1) { /* sem trava */ }
        }).catch(noop);
      }
    } catch (e) { /* o navegador recusou: segue sem tela cheia */ }
  }
  function exitFs() {
    var ex = document.exitFullscreen || document.webkitExitFullscreen;
    try { if (ex) { var p = ex.call(document); if (p && p.catch) { p.catch(noop); } } } catch (e) { /* já saiu */ }
    try { if (window.screen && screen.orientation && screen.orientation.unlock) { screen.orientation.unlock(); } } catch (e2) { /* sem trava */ }
  }
  function toggleFs() { if (!fsSupported()) return; if (fsActive()) { exitFs(); } else { enterFs(); } }
  btnFs.addEventListener('click', function (e) { toggleFs(); if (e.detail > 0) { blurActive(); } });

  function syncLayout() {
    var iw = window.innerWidth, ih = window.innerHeight;
    var portrait = ih > iw, small = Math.min(iw, ih) < 620;
    var wantGate = touchMode && portrait && small && !portraitOverride;
    if (!portrait) { portraitOverride = false; }
    var app = fsActive() || (touchMode && !portrait && ih <= 700) || (touchMode && portrait && small && portraitOverride);
    root.classList.toggle('touch', touchMode);
    root.classList.toggle('app', app);
    root.classList.toggle('gated', wantGate);
    var was = gated;
    gated = wantGate;
    gate.hidden = !gated;
    try { document.querySelector('.wrap').inert = gated; } catch (e0) { /* sem inert */ }
    if (gated && !was) {
      if (state === 'running' || state === 'countdown') { pauseGame('rotate'); }
      try { gate.focus({ preventScroll: true }); } catch (e) { /* sem foco */ }
      announce('Vire o celular para jogar deitado. O jogo está pausado.');
    } else if (!gated && was) {
      blurActive();
      if (state === 'paused') { try { btnResume.focus({ preventScroll: true }); } catch (e2) { /* sem foco */ } }
    }
    btnFs.hidden = !fsSupported();
    btnFs.setAttribute('aria-pressed', String(fsActive()));
  }
  btnGatePortrait.addEventListener('click', function () { portraitOverride = true; syncLayout(); });
  window.addEventListener('resize', syncLayout);
  window.addEventListener('orientationchange', syncLayout);
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);
  function onFsChange() {
    syncLayout();
    if (!fsActive() && (state === 'running' || state === 'countdown')) { pauseGame('fs'); }
  }

  /* ========== opções ========== */
  function syncOptions() {
    optCalm.setAttribute('aria-pressed', String(calm));
    optCalm.textContent = 'Modo calmo: ' + (calm ? 'ligado' : 'desligado');
    optSound.setAttribute('aria-pressed', String(sound));
    optSound.textContent = 'Som: ' + (sound ? 'ligado' : 'desligado');
    optFx.setAttribute('aria-pressed', String(reduced));
    optFx.textContent = 'Efeitos reduzidos: ' + (reduced ? 'ligado' : 'desligado');
    btnMute.setAttribute('aria-pressed', String(!sound));
  }
  function toggleSound() {
    sound = !sound; store(K_SOUND, sound ? '1' : '0'); syncOptions();
    if (sound) { unlockAudio(); sfx('on'); }
  }
  optFx.addEventListener('click', function () {
    reduced = !reduced; fxStored = reduced ? '1' : '0'; store(K_FX, fxStored); syncOptions();
    if (reduced) { trauma = 0; flash = 0; }
    announce('Efeitos reduzidos ' + (reduced ? 'ligados: sem tremor, clarão nem estrelas piscando.' : 'desligados.'));
    render();
  });
  optCalm.addEventListener('click', function () {
    calm = !calm; store(K_CALM, calm ? '1' : '0'); syncOptions();
    announce('Modo calmo ' + (calm ? 'ligado. Vale na próxima defesa.' : 'desligado. Vale na próxima defesa.'));
  });
  optSound.addEventListener('click', toggleSound);
  btnMute.addEventListener('click', toggleSound);

  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, unlockAudio, { capture: true, passive: true });
  });

  /* ========== pausa automática ========== */
  document.addEventListener('visibilitychange', function () { if (document.hidden) { pauseGame('hidden'); } });
  window.addEventListener('blur', function () { releaseKeys(); pauseGame('blur'); });
  if (motionQuery && motionQuery.addEventListener) {
    motionQuery.addEventListener('change', function () {
      osReduced = motionQuery.matches;
      if (fxStored === null) { reduced = osReduced; syncOptions(); }
    });
  }
  if ('ResizeObserver' in window) { new ResizeObserver(resize).observe(stage); } else { window.addEventListener('resize', resize); }

  /* ========== ganchos de teste (leitura e relógio determinísticos) ========== */
  window.render_game_to_text = function () {
    var ds = (drones || []).filter(function (d) { return !d.dead; }).map(function (d) {
      return { id: d.id, type: d.type, x: +d.x.toFixed(1), y: +d.y.toFixed(1), r: d.r, hp: d.hp, vx: +d.vx.toFixed(1), vy: +d.vy.toFixed(1) };
    });
    return JSON.stringify({
      coords: 'mundo ' + W + 'x' + H + ', y cresce para baixo; linha de defesa em y=' + LINE,
      mode: state, wave: wave, waveState: waveState, queue: queue ? queue.length : 0,
      score: score, combo: combo, mult: combo ? mult() : 1, bestCombo: bestCombo, shots: shots, hits: hits, kills: kills, bossesKilled: bossesKilled,
      accuracy: shots ? +(hits / shots).toFixed(3) : null,
      ammo: ammo, reloading: reloadT > 0, emp: Math.floor(emp || 0), city: Math.round(cityHP), best: best,
      drones: ds, fx: { parts: parts ? parts.length : 0, rings: rings ? rings.length : 0, floats: floats ? floats.length : 0 },
      boss: boss ? { x: +boss.x.toFixed(1), y: +boss.y.toFixed(1), hp: boss.hp, max: boss.maxhp, enter: boss.enter, tier: boss.tier, weak: boss.wp.map(function (w) { return { x: +(boss.x + w.dx).toFixed(1), y: +(boss.y + w.dy).toFixed(1), r: w.r }; }) } : null,
      aim: { x: +aim.x.toFixed(1), y: +aim.y.toFixed(1), vis: aim.vis },
      options: { calm: calm, sound: sound, reduced: reduced },
      layout: { ui: { l: Math.round(ui.l), r: Math.round(ui.r), b: Math.round(ui.b) }, app: root.classList.contains('app'), touch: touchMode, gated: gated, fullscreen: fsActive(), lite: lite, dpr: +DPR.toFixed(2), W: W, H: H, scale: +view.s.toFixed(3) },
      t: +tGame.toFixed(2)
    });
  };
  window.advanceTime = function (ms) {
    var n = Math.max(1, Math.round(ms / (1000 / 60)));
    for (var i = 0; i < n; i++) { step(1 / 60); }
    render();
  };
  // converte coordenadas do mundo para pixels da janela (os testes clicam de verdade com o mouse)
  window.__mira = {
    toClient: function (x, y) {
      var r = canvas.getBoundingClientRect();
      return { x: r.left + (view.ox + x * view.s) * (r.width / view.cw), y: r.top + (view.oy + y * view.s) * (r.height / view.ch) };
    },
    setEmp: function (v) { emp = v; syncEmp(); },
    state: function () { return state; }
  };

  /* ========== início ========== */
  buildSprites();
  bitmapSprites();
  resetRun();
  state = 'ready';
  syncOptions();
  syncEmp();
  syncOverlayClass();
  updateHud(true);
  syncLayout();
  if (best > 0) { elBestStart.hidden = false; elBestStart.textContent = 'Seu recorde: ' + fmt(best) + ' pontos.'; }
  if (osReduced) { $('aviso-reduzir').hidden = false; }
  window.requestAnimationFrame(frame);
  resize();
})();
