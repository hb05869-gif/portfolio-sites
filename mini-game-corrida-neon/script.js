/* Corrida Neon — pista pseudo-3D em canvas, JavaScript puro, sem biblioteca. Rodada 3. */
(function () {
  'use strict';

  /* ========== utilidades ========== */
  var $ = function (id) { return document.getElementById(id); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var fmt = function (n) { return Math.floor(n).toLocaleString('pt-BR'); };
  var noop = function () {};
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
  var seedMatch = /[?&]seed=(\d+)/.exec(window.location.search);
  var seedBase = seedMatch ? parseInt(seedMatch[1], 10) : null;
  var rand = seedBase === null ? Math.random : mulberry32(seedBase);
  var runCount = 0;
  // Ganchos de teste (nada disso aparece na interface): ?level=N começa no nível N, ?freeze=1 fixa o nível, ?nohit=1 desliga a batida e ?lite=1 liga o modo leve.
  var levelMatch = /[?&]level=(\d+)/.exec(window.location.search);
  var startLevel = levelMatch ? clamp(parseInt(levelMatch[1], 10), 1, 60) : 1;
  var freezeLevel = /[?&]freeze=1/.test(window.location.search); // teste: o nível não sobe, o clima do estágio fica fixo
  var forceLite = /[?&]lite=1/.test(window.location.search);   // teste: liga o modo leve (sem brilhos) desde o começo
  var noHit = /[?&]nohit=1/.test(window.location.search);       // teste: modo ensaio, nada bate (serve para testar toque e layout sem morrer)

  var K_BEST = 'corrida-neon:recorde';
  var K_CALM = 'corrida-neon:calmo';
  var K_SOUND = 'corrida-neon:som';
  var K_FX = 'corrida-neon:efeitos';

  /* ========== elementos ========== */
  var canvas = $('tela');
  var ctx = canvas.getContext('2d');
  var stage = $('palco');
  var elScore = $('pontos'), elBest = $('recorde'), elSpeed = $('velocidade');
  var elLevel = $('nivel'), elNitro = $('nitro'), elCombo = $('combo'), elPhase = $('fase');
  var ovStart = $('ov-inicio'), ovPause = $('ov-pausa'), ovOver = $('ov-fim');
  var btnStart = $('btn-iniciar'), btnResume = $('btn-continuar'), btnAgain = $('btn-reiniciar');
  var btnLeft = $('btn-esq'), btnRight = $('btn-dir');
  var btnNitro = $('btn-nitro');
  var btnPause = $('btn-pausa'), btnMute = $('btn-mudo'), btnFs = $('btn-tela');
  var optCalm = $('opt-calmo'), optSound = $('opt-som'), optFx = $('opt-fx');
  var elBestStart = $('inicio-recorde');
  var elHud = document.querySelector('.hud'), elAnnounce = $('anuncio'), elPauseWhy = $('pausa-motivo'), elEndInfo = $('fim-detalhes');
  var gate = $('gate'), btnGatePortrait = $('btn-gate-retrato');

  /* ========== preferências ========== */
  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var osReduced = !!(motionQuery && motionQuery.matches);
  var fxStored = store(K_FX); // '1' efeitos reduzidos, '0' normais, null = segue o sistema
  var reduced = fxStored === null ? osReduced : fxStored === '1';

  var best = parseInt(store(K_BEST), 10) || 0;
  var calmStored = store(K_CALM);
  var calm = calmStored === null ? osReduced : calmStored === '1';
  var sound = store(K_SOUND) !== '0'; // ligado por padrão; só desliga se o jogador desligou

  /* ========== constantes do jogo ========== */
  var LANES = 5, MID = (LANES - 1) / 2;
  var D_FAR = 20;          // profundidade em que as fileiras nascem (horizonte)
  var PLAYER_D = 1.25;     // profundidade do carro (1 = borda inferior da tela)
  var HIT_NEAR = PLAYER_D - 0.5, HIT_FAR = PLAYER_D + 0.2; // janela de colisão
  var HIT_W = 0.62;        // distância lateral (em faixas) que conta como batida
  var NEAR_MAX = 0.97;     // raspão: passar a menos de 0,97 faixa do obstáculo (parado na faixa ao lado = 1,0, não conta)
  var COLORS = {
    mint: '#3dffd4', coral: '#ff3d7f', amber: '#ffc933',
    road: '#0a1222', road2: '#0e1a31', grid: '61,255,212'
  };
  // Carros do tráfego: todos são obstáculos iguais, só a cor muda (âmbar, azul, violeta).
  var CAR_COLORS = [
    { edge: '#ffc933', fill: '#3a2405' },
    { edge: '#59b4ff', fill: '#0a2340' },
    { edge: '#c08bff', fill: '#26103f' }
  ];

  var MODES = {
    //          vel. inicial, vel. máx. do nível 1, subida por segundo, folga máx. do teto por nível, teto extra, tempo entre fileiras
    normal: { vMin: 6.0, vMax: 12.5, rate: 0.085, capStep: 0.4, capMax: 2, gapMax: 1.15, gapMin: 0.85 },
    calm:   { vMin: 4.6, vMax: 8.8,  rate: 0.048, capStep: 0.2, capMax: 1, gapMax: 1.35, gapMin: 1.0 }
  };
  var LEVEL_STEP = 1500;                       // pontos por nível
  var NITRO = { boost: 0.45, drain: 34, start: 50, gem: 40, near: 6, max: 100, gate: 20 }; // +45% de velocidade, 34%/s, losango +40%
  var POINTS = { perDist: 10, gem: 50, near: 25 };
  var OVERTAKE = { pts: 30, nitro: 10, window: 5, maxChain: 4, behindD: 9, reach: 1.3, steerWin: 1.6 };
  var COMBO = { max: 5, window: 4 };           // até x5, zera após 4 s sem losango
  var CAR_K = [0.85, 0.93];                    // carros andam a 85–93% da velocidade da pista
  var STEER = { dry: 20, wet: 12, hold: 0.26, repeat: 0.17 }; // resposta da direção (1/s) e repetição ao segurar

  // Clima e luz por nível: a luz (0 dia, 1 noite) e a chuva mudam aos poucos, nunca de uma vez.
  var STAGES = [
    { name: 'Dia', light: 0, rain: 0 },
    { name: 'Entardecer', light: 0.5, rain: 0 },
    { name: 'Noite', light: 1, rain: 0 },
    { name: 'Noite com chuva', light: 1, rain: 1 },
    { name: 'Amanhecer', light: 0.5, rain: 0 },
    { name: 'Chuva de dia', light: 0.1, rain: 1 }
  ];
  function stageOf(lv) { return STAGES[(lv - 1) % STAGES.length]; }
  var WET_GAP = 0.12; // chuva: +12% de tempo entre fileiras (compensa a direção mais lenta)

  /* ========== estado ========== */
  var state = 'ready'; // ready | running | countdown | paused | crashing | over
  var W = 0, H = 0, DPR = 1, HY = 0;
  var t = 0, dist = 0, score = 0, v = 0, vBase = 0, spawnTimer = 0;
  var px = MID, targetLane = MID;
  var objs = [], parts = [], pops = [];
  var prevOpen = [MID];
  var trauma = 0, shakeT = 0, flash = 0, crashTimer = 0, hitStop = 0, countdown = 0;
  var level = 1, combo = 0, comboTimer = 0, nitro = NITRO.start, boostAmt = 0, wasBoosting = false;
  var nearMisses = 0, nearCool = 0, maxCombo = 0, gemsGot = 0, nitroEmptyShown = false;
  var overtakes = 0, otChain = 0, otTimer = 0, maxChain = 0, lastSteer = -99, gatesPassed = 0;
  var light = 0, rainAmt = 0, wet = 0, rainClock = 0;
  var banner = { text: '', sub: '', t: 0 };
  var nitroKeys = {}, nitroPtr = false, nitroToggle = false, steerHold = null;
  var hudTimer = 0, lastFrame = 0, engineTick = 0, rainTick = 0, manualClock = false, errorLogged = false;
  var emaDt = 1 / 60, slowFrames = 0, lite = forceLite;
  var bgs = null, skyline = [], hudBottom = 0;

  /* ========== áudio ========== */
  // Um só contexto, com ganho geral e compressor para nada estourar. Criado e retomado
  // dentro de gestos do jogador (necessário no iOS/Safari).
  var actx = null, master = null, silentPlayed = false;
  var noiseBuf = null, engine = null, rainSnd = null;
  var audioStats = { created: 0, ended: 0 };

  function ensureAudio() {
    if (!actx) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        actx = new AC();
        var comp = actx.createDynamicsCompressor();
        master = actx.createGain();
        master.gain.value = 0.5;
        master.connect(comp); comp.connect(actx.destination);
      } catch (e) { actx = null; return null; }
    }
    if (actx.state === 'suspended' || actx.state === 'interrupted') {
      try { var p = actx.resume(); if (p && p.catch) { p.catch(noop); } } catch (e2) { /* sem retomar */ }
    }
    return actx;
  }
  function unlockAudio() {
    if (!sound) return;
    var a = ensureAudio();
    if (!a || silentPlayed) return;
    try { // toque silencioso: o truque que libera o áudio no iOS
      var b = a.createBuffer(1, 1, 22050), s = a.createBufferSource();
      s.buffer = b; s.connect(a.destination); s.start(0);
      silentPlayed = true;
    } catch (e) { /* tenta no próximo gesto */ }
  }
  function tone(f1, f2, dur, type, vol, delay) {
    if (!sound) return;
    var a = ensureAudio();
    if (!a) return;
    try {
      var o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + (delay || 0);
      o.type = type || 'square';
      o.frequency.setValueAtTime(f1, t0);
      o.frequency.exponentialRampToValueAtTime(Math.max(f2, 20), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.1, t0 + 0.012); // ataque curto: sem estalo
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master);
      o.onended = function () { audioStats.ended++; try { g.disconnect(); } catch (e) { /* já solto */ } };
      audioStats.created++;
      o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e) { /* som é opcional */ }
  }
  function getNoise(a) {
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) { d[i] = Math.random() * 2 - 1; }
    }
    return noiseBuf;
  }
  function noise(dur, vol, cutoff) {
    if (!sound) return;
    var a = ensureAudio();
    if (!a) return;
    try {
      var s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t0 = a.currentTime;
      s.buffer = getNoise(a); f.type = 'lowpass'; f.frequency.value = cutoff || 900;
      g.gain.setValueAtTime(vol || 0.2, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(master);
      s.onended = function () { try { g.disconnect(); f.disconnect(); } catch (e) { /* já solto */ } };
      s.start(t0); s.stop(t0 + dur + 0.03);
    } catch (e) { /* som é opcional */ }
  }
  function sfx(name, n) {
    switch (name) {
      case 'start': tone(523, 784, 0.14, 'square', 0.1); break;
      case 'lane': tone(300, 380, 0.06, 'triangle', 0.09); break;
      case 'gem': tone(660 * Math.pow(1.12, n || 1), 1100 * Math.pow(1.12, n || 1), 0.14, 'square', 0.1); break;
      case 'near': tone(1175, 1568, 0.08, 'triangle', 0.09); break;
      case 'pass': tone(880, 1320, 0.09, 'triangle', 0.09); tone(1320, 1760, 0.1, 'triangle', 0.08, 0.07); break;
      case 'level': tone(659, 988, 0.14, 'square', 0.1); tone(988, 1318, 0.18, 'square', 0.1, 0.12); break;
      case 'nitro': tone(180, 620, 0.28, 'sawtooth', 0.08); noise(0.3, 0.07, 1400); break;
      case 'crash': noise(0.55, 0.28, 700); tone(200, 40, 0.5, 'sawtooth', 0.14); break;
      case 'count': tone(440, 440, 0.07, 'triangle', 0.08); break;
      case 'on': tone(660, 990, 0.12, 'square', 0.09); break;
      default: break;
    }
  }

  function engineStart() {
    if (!sound || engine) return;
    var a = ensureAudio();
    if (!a) return;
    try {
      var o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(), t0 = a.currentTime;
      o.type = 'sawtooth'; o.frequency.value = 70;
      f.type = 'lowpass'; f.frequency.value = 520;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.15);
      o.connect(f); f.connect(g); g.connect(master);
      o.onended = function () { audioStats.ended++; try { g.disconnect(); f.disconnect(); } catch (e) { /* já solto */ } };
      audioStats.created++;
      o.start();
      engine = { o: o, g: g };
    } catch (e) { engine = null; }
  }
  function engineStop() {
    if (!engine) return;
    var e = engine; engine = null; // solta já: a próxima corrida cria um motor novo
    try {
      var t0 = actx.currentTime;
      e.g.gain.cancelScheduledValues(t0);
      e.g.gain.setValueAtTime(Math.max(e.g.gain.value, 0.0001), t0);
      e.g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.1); // fade curto: sem estalo
      e.o.stop(t0 + 0.12);
    } catch (err) { try { e.o.stop(); } catch (e2) { /* já parado */ } }
  }
  function engineUpdate(dt) {
    if (!engine || !actx) return;
    engineTick -= dt;
    if (engineTick > 0) return;
    engineTick = 0.1;
    var f = 55 + v * 9 + boostAmt * 20;
    if (!isFinite(f)) return;
    try {
      var t0 = actx.currentTime;
      engine.o.frequency.setTargetAtTime(f, t0, 0.08);
      engine.g.gain.setTargetAtTime(0.05 + 0.025 * boostAmt, t0, 0.1);
    } catch (e) { /* som é opcional */ }
  }

  // Chuva: ruído filtrado em laço, bem baixo, que sobe e desce com a chuva. Parado em pausa, batida e fim.
  function rainStart() {
    if (!sound || rainSnd) return;
    var a = ensureAudio();
    if (!a) return;
    try {
      var s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t0 = a.currentTime;
      s.buffer = getNoise(a); s.loop = true;
      f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.5;
      g.gain.setValueAtTime(0.0001, t0);
      s.connect(f); f.connect(g); g.connect(master);
      s.onended = function () { audioStats.ended++; try { g.disconnect(); f.disconnect(); } catch (e) { /* já solto */ } };
      audioStats.created++;
      s.start();
      rainSnd = { s: s, g: g };
    } catch (e) { rainSnd = null; }
  }
  function rainStop() {
    if (!rainSnd) return;
    var r = rainSnd; rainSnd = null;
    try {
      var t0 = actx.currentTime;
      r.g.gain.cancelScheduledValues(t0);
      r.g.gain.setValueAtTime(Math.max(r.g.gain.value, 0.0001), t0);
      r.g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      r.s.stop(t0 + 0.22);
    } catch (err) { try { r.s.stop(); } catch (e2) { /* já parado */ } }
  }
  function rainUpdate(dt) {
    rainTick -= dt;
    if (rainTick > 0) return;
    rainTick = 0.15;
    var want = sound && state === 'running' && rainAmt > 0.04;
    if (want && !rainSnd) { rainStart(); }
    if (!want && rainSnd) { rainStop(); return; }
    if (rainSnd && actx) {
      try { rainSnd.g.gain.setTargetAtTime(0.045 * rainAmt, actx.currentTime, 0.2); } catch (e) { /* som é opcional */ }
    }
  }
  function stopAllLoops() { engineStop(); rainStop(); }

  /* ========== avisos para leitor de tela ========== */
  function announce(msg) {
    elAnnounce.textContent = '';
    window.setTimeout(function () { elAnnounce.textContent = msg; }, 30);
  }

  /* ========== cores que mudam com a luz ========== */
  function rgbMix(a, b, k) {
    return 'rgb(' + Math.round(lerp(a[0], b[0], k)) + ',' + Math.round(lerp(a[1], b[1], k)) + ',' + Math.round(lerp(a[2], b[2], k)) + ')';
  }
  var PAL = {
    roadTop: [[34, 48, 74], [10, 18, 34]], roadBot: [[46, 65, 99], [14, 26, 49]],
    gndTop: [[24, 56, 82], [7, 17, 31]], gndBot: [[16, 40, 62], [3, 7, 16]]
  };
  function pal(name) { return rgbMix(PAL[name][0], PAL[name][1], light); }

  /* ========== tamanho e fundo ========== */
  function resize() {
    var r = stage.getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    var css = Math.min(window.devicePixelRatio || 1, 2);
    // Tela grande (tela cheia em monitor 4K, por exemplo): limita os pixels do canvas, que é o que custa.
    var cap = Math.sqrt(3200000 / (w * h));
    var nd = Math.max(0.75, Math.min(css, cap));
    if (lite) { nd = Math.max(0.6, nd * 0.65); } // modo leve: canvas com ~65% da resolução, esticado pelo CSS
    if (w === W && h === H && nd === DPR && bgs) { return; }
    W = w; H = h; DPR = nd;
    measureHud();
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    HY = Math.round(H * (W < H ? 0.33 : 0.38));
    buildBackground();
    if (state !== 'running' && state !== 'crashing' && state !== 'countdown') { draw(); }
  }

  // altura do placar (em px, dentro do palco): o aviso de nível desce até ficar abaixo dele
  function measureHud() {
    var a = elHud.getBoundingClientRect(), b = stage.getBoundingClientRect();
    hudBottom = Math.max(0, a.bottom - b.top);
  }

  function seeded(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function skyCanvas() {
    var c = document.createElement('canvas');
    c.width = Math.round(W * DPR); c.height = Math.round(HY * DPR);
    var g = c.getContext('2d');
    g.scale(DPR, DPR);
    return { c: c, g: g };
  }
  function drawSkyline(g, fill, winColor, density) {
    g.fillStyle = fill;
    skyline.forEach(function (b) { g.fillRect(b.x, HY - b.h, b.w, b.h + 1); });
    g.fillStyle = winColor;
    skyline.forEach(function (b) {
      for (var wy = HY - b.h + 5; wy < HY - 4; wy += 9) {
        for (var wx = b.x + 3; wx < b.x + b.w - 4; wx += 7) {
          if (seeded(b.k * 31 + wx + wy) > 1 - density) { g.fillRect(wx, wy, 2.4, 3.2); }
        }
      }
    });
  }

  function buildBackground() {
    // prédios: os mesmos nos três céus
    skyline = [];
    var x = -10, n = 0;
    while (x < W + 10) {
      var bw = 14 + seeded(n + 5) * 34;
      var bh = HY * (0.1 + seeded(n + 40) * 0.26);
      skyline.push({ x: x, w: bw, h: bh, k: n });
      x += bw + 2 + seeded(n + 70) * 6; n++;
    }
    var R, cx = W / 2, cy, i, s;

    // ---- dia ----
    var d = skyCanvas(), g = d.g;
    var sky = g.createLinearGradient(0, 0, 0, HY);
    sky.addColorStop(0, '#1d6fc4'); sky.addColorStop(0.6, '#4fb0f2'); sky.addColorStop(1, '#b9e3ff');
    g.fillStyle = sky; g.fillRect(0, 0, W, HY);
    R = Math.min(W * 0.1, HY * 0.26); cy = HY * 0.5;
    g.save(); g.shadowColor = 'rgba(255,214,102,.9)'; g.shadowBlur = R * 1.2 * DPR;
    g.fillStyle = '#fff2b0'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill(); g.restore();
    g.fillStyle = 'rgba(255,255,255,.82)';
    for (i = 0; i < 7; i++) {
      var ccx = seeded(i + 200) * W, ccy = HY * (0.12 + seeded(i + 210) * 0.4), cw = 40 + seeded(i + 220) * 70;
      g.beginPath(); g.ellipse(ccx, ccy, cw, cw * 0.2, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(ccx + cw * 0.35, ccy - cw * 0.12, cw * 0.5, cw * 0.17, 0, 0, Math.PI * 2); g.fill();
    }
    drawSkyline(g, '#2a4a78', 'rgba(255,255,255,.3)', 0.12);

    // ---- entardecer (o visual original: sol listrado neon) ----
    var e = skyCanvas(); g = e.g;
    sky = g.createLinearGradient(0, 0, 0, HY);
    sky.addColorStop(0, '#02040b'); sky.addColorStop(0.55, '#0a2142'); sky.addColorStop(1, '#1b3d6b');
    g.fillStyle = sky; g.fillRect(0, 0, W, HY);
    g.fillStyle = 'rgba(233,242,255,.8)';
    for (s = 0; s < 46; s++) { g.fillRect(seeded(s) * W, seeded(s + 90) * HY * 0.62, 1.4, 1.4); }
    R = Math.min(W * 0.26, HY * 0.78); cy = HY - R * 0.12;
    var sun = g.createLinearGradient(0, cy - R, 0, cy + R);
    sun.addColorStop(0, COLORS.amber); sun.addColorStop(1, COLORS.coral);
    g.save();
    g.beginPath(); g.rect(0, 0, W, HY); g.clip();
    g.shadowColor = 'rgba(255,61,127,.55)'; g.shadowBlur = R * 0.5 * DPR;
    g.fillStyle = sun;
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
    g.shadowBlur = 0;
    g.fillStyle = '#1b3d6b';
    for (i = 0; i < 6; i++) {
      var yy = cy + R * (0.02 + i * 0.16);
      g.fillRect(cx - R, yy, R * 2, R * (0.015 + i * 0.012));
    }
    g.restore();
    drawSkyline(g, '#050b19', 'rgba(255,201,51,.75)', 0.14);

    // ---- noite: lua e mais estrelas ----
    var nn = skyCanvas(); g = nn.g;
    sky = g.createLinearGradient(0, 0, 0, HY);
    sky.addColorStop(0, '#01030a'); sky.addColorStop(0.6, '#050d22'); sky.addColorStop(1, '#0d2147');
    g.fillStyle = sky; g.fillRect(0, 0, W, HY);
    g.fillStyle = 'rgba(233,242,255,.9)';
    for (s = 0; s < 90; s++) { var sz = seeded(s + 400) > 0.9 ? 2.2 : 1.3; g.fillRect(seeded(s + 300) * W, seeded(s + 350) * HY * 0.7, sz, sz); }
    R = Math.min(W * 0.06, HY * 0.17);
    g.save(); g.shadowColor = 'rgba(190,215,255,.8)'; g.shadowBlur = R * 1.4 * DPR;
    g.fillStyle = '#e3ecff'; g.beginPath(); g.arc(W * 0.7, HY * 0.3, R, 0, Math.PI * 2); g.fill(); g.restore();
    g.fillStyle = 'rgba(120,140,185,.35)';
    g.beginPath(); g.arc(W * 0.7 - R * 0.3, HY * 0.3 - R * 0.15, R * 0.22, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(W * 0.7 + R * 0.28, HY * 0.3 + R * 0.25, R * 0.16, 0, Math.PI * 2); g.fill();
    drawSkyline(g, '#03060f', 'rgba(255,214,120,.85)', 0.26);

    bgs = { day: d.c, dusk: e.c, night: nn.c };
  }

  /* ========== projeção ========== */
  function roadHalf() { return W * 0.62; }
  function laneW() { return roadHalf() * 2 / LANES; }
  function proj(d) { return 1 / d; }
  function yAt(d) { return HY + (H - HY) * proj(d); }
  function xAt(lane, d) { return W / 2 + (lane - MID) * laneW() * proj(d); }

  /* ========== lógica ========== */
  function mode() { return calm ? MODES.calm : MODES.normal; }

  function nitroHeld() { return nitroPtr || nitroToggle || Object.keys(nitroKeys).length > 0; }
  function releaseInputs() {
    nitroKeys = {}; nitroPtr = false; nitroToggle = false; steerHold = null;
    btnNitro.classList.remove('is-down'); btnLeft.classList.remove('is-down'); btnRight.classList.remove('is-down');
  }
  function addNitro(n) { nitro = Math.min(NITRO.max, nitro + n); if (nitro > 0) { nitroEmptyShown = false; } }

  function resetGame() {
    if (seedBase !== null) { rand = mulberry32(seedBase + runCount); }
    runCount++;
    t = 0; dist = 0; score = (startLevel - 1) * LEVEL_STEP; spawnTimer = 0.6;
    px = MID; targetLane = MID; objs = []; parts = []; pops = [];
    prevOpen = [MID]; trauma = 0; flash = 0; crashTimer = 0; hitStop = 0; countdown = 0;
    level = startLevel; combo = 0; comboTimer = 0; nitro = NITRO.start; boostAmt = 0; wasBoosting = false;
    nearMisses = 0; nearCool = 0; maxCombo = 0; gemsGot = 0; nitroEmptyShown = false;
    overtakes = 0; otChain = 0; otTimer = 0; maxChain = 0; lastSteer = -99; gatesPassed = 0;
    var st = stageOf(level);
    light = st.light; rainAmt = st.rain; wet = rainAmt > 0.35 ? (rainAmt - 0.35) / 0.65 : 0; rainClock = 0;
    banner = { text: '', sub: '', t: 0 };
    releaseInputs();
    vBase = mode().vMin; v = vBase;
    updateHud(true);
  }

  // Cada fileira bloqueia de 1 a 4 faixas (3 no modo calmo) e sempre deixa uma livre. Regra de justiça:
  // de QUALQUER faixa que estava aberta na fileira anterior dá para chegar a uma faixa aberta da próxima
  // com no máximo 1 troca de faixa (ninguém fica preso por ter escolhido a faixa "errada"). Se o sorteio
  // não cumpre a regra, bloqueia menos faixas. O tempo até a próxima fileira soma a folga dos carros
  // (que chegam depois das barreiras): a ordem de chegada nunca se inverte.
  function reachable(blocked) {
    for (var i = 0; i < prevOpen.length; i++) {
      var l = prevOpen[i], okLane = false;
      for (var d = -1; d <= 1; d++) {
        var n = l + d;
        if (n >= 0 && n < LANES && blocked.indexOf(n) === -1) { okLane = true; break; }
      }
      if (!okLane) return false;
    }
    return true;
  }

  function spawnRow() {
    var m = mode();
    var diff = clamp((vBase - m.vMin) / (m.vMax + m.capMax - m.vMin), 0, 1);
    var nb = 1 + (rand() < 0.5 + diff * 0.5 ? 1 : 0) + (rand() < diff * 0.9 ? 1 : 0) + (rand() < diff * 0.65 ? 1 : 0);
    nb = Math.min(nb, calm ? 3 : LANES - 1);

    var toBlock = null;
    for (; nb >= 1 && !toBlock; nb--) {
      for (var tries = 0; tries < 24; tries++) {
        var lanes = [];
        for (var j = 0; j < LANES; j++) { lanes.push(j); }
        for (var k = lanes.length - 1; k > 0; k--) { // embaralha (Fisher-Yates) com o sorteio do jogo
          var r = Math.floor(rand() * (k + 1)), tmp = lanes[k]; lanes[k] = lanes[r]; lanes[r] = tmp;
        }
        var cand = lanes.slice(0, nb);
        if (reachable(cand)) { toBlock = cand; break; }
      }
    }
    if (!toBlock) { toBlock = []; } // não acontece com 1 faixa bloqueada; proteção contra laço
    var open = [];
    for (var q = 0; q < LANES; q++) { if (toBlock.indexOf(q) === -1) { open.push(q); } }
    prevOpen = open;

    var carChance = Math.min(0.42, 0.10 + Math.max(0, level - 1) * 0.06);
    var kMin = 1;
    toBlock.forEach(function (l) {
      var isCar = rand() < carChance;
      var kk = isCar ? lerp(CAR_K[0], CAR_K[1], rand()) : 1;
      var col = isCar ? Math.floor(rand() * CAR_COLORS.length) : 0;
      if (isCar) { kMin = Math.min(kMin, kk); }
      objs.push({ type: isCar ? 'car' : 'bar', lane: l, d: D_FAR, k: kk, col: col, minGap: 9, done: false, behind: false });
    });

    // losango numa faixa sem barreira nem carro
    if (rand() < 0.45) {
      objs.push({ type: 'gem', lane: open[Math.floor(rand() * open.length)], d: D_FAR + 0.8, k: 1, got: false });
    }

    var lag = (D_FAR - PLAYER_D) / Math.max(vBase, 1) * (1 / kMin - 1);
    spawnTimer = (lerp(m.gapMax, m.gapMin, diff) + lag * 1.1) * (1 + WET_GAP * wet);
  }

  function burst(x, y, color, n, power) {
    if (reduced) { n = Math.min(n, 6); }
    n = Math.min(n, 60);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = (0.4 + Math.random()) * power;
      parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - power * 0.3, life: 0.6 + Math.random() * 0.4, c: color, sz: 2 + Math.random() * 4 });
    }
    if (parts.length > 140) { parts.splice(0, parts.length - 140); }
  }

  function pop(text, color) {
    pops.push({ text: text, life: 1.1, max: 1.1, c: color || COLORS.amber });
    if (pops.length > 4) { pops.shift(); }
  }

  function addTrauma(a) { if (!reduced) { trauma = clamp(trauma + a, 0, 1); } }

  function stageHint(st) {
    if (st.rain) { return 'Chuva: pista molhada, o carro derrapa mais'; }
    if (st.light >= 0.9) { return 'Faróis ligados'; }
    if (st.light >= 0.4) { return 'A luz está mudando'; }
    return 'Pista seca';
  }

  function levelUp() {
    var st = stageOf(level), prev = stageOf(level - 1);
    measureHud();
    banner = { text: 'Nível ' + level + ' · ' + st.name, sub: stageHint(st), t: 2.4 };
    var msg = 'Nível ' + level + '. ' + st.name + '. ';
    if (st.rain && !prev.rain) { msg += 'Chuva à frente: a pista fica molhada e o carro derrapa mais. As fileiras ganham mais espaço.'; }
    else if (!st.rain && prev.rain) { msg += 'A chuva passou. A pista está secando.'; }
    else if (st.light >= 0.9 && prev.light < 0.9) { msg += 'Faróis ligados.'; }
    else { msg += 'A pista ficou mais rápida.'; }
    announce(msg);
    sfx('level');
    addTrauma(0.15);
    objs.push({ type: 'gate', lane: MID, d: D_FAR, k: 1, done: false });
  }

  function collectGem(o) {
    o.got = true; gemsGot++;
    combo = Math.min(COMBO.max, combo + 1); comboTimer = COMBO.window;
    maxCombo = Math.max(maxCombo, combo);
    var pts = POINTS.gem * combo;
    score += pts;
    addNitro(NITRO.gem);
    pop('+' + pts + (combo > 1 ? '  x' + combo : ''), COLORS.amber);
    burst(xAt(px, PLAYER_D), yAt(PLAYER_D) - laneW() * proj(PLAYER_D) * 0.3, COLORS.amber, 14, 160);
    sfx('gem', combo);
  }

  function nearMiss() {
    nearMisses++; nearCool = 0.6;
    score += POINTS.near;
    addNitro(NITRO.near);
    pop('Raspão +' + POINTS.near, COLORS.mint);
    sfx('near');
    addTrauma(0.1);
  }

  // Ultrapassagem: um carro passa colado em você (a menos de 1,3 faixa, depois de ter estado perto da sua linha
  // a menos de 9 de profundidade) e você trocou de faixa nos últimos 1,6 s. Ficar parado ao lado do tráfego não
  // paga. Encadeia em 5 s (até x4) e enche um pouco do nitro.
  function overtake() {
    otChain = otTimer > 0 ? Math.min(OVERTAKE.maxChain, otChain + 1) : 1;
    otTimer = OVERTAKE.window; maxChain = Math.max(maxChain, otChain);
    overtakes++; nearCool = 0.3;
    var pts = OVERTAKE.pts * otChain;
    score += pts;
    addNitro(OVERTAKE.nitro);
    pop('Ultrapassagem +' + pts + (otChain > 1 ? '  x' + otChain : ''), COLORS.mint);
    sfx('pass');
    addTrauma(0.12);
  }

  function update(rdt) {
    var m = mode();
    var dt = rdt; // dt = tempo do mundo (o hit-stop desacelera); rdt = tempo real (efeitos)
    if (hitStop > 0) { hitStop -= rdt; dt = rdt * 0.05; }

    // luz e chuva mudam aos poucos, em qualquer estado
    var st = stageOf(level);
    light += clamp(st.light - light, -rdt * 0.15, rdt * 0.15);
    rainAmt += clamp(st.rain - rainAmt, -rdt / 3, rdt / 3);
    wet = clamp((rainAmt - 0.35) / 0.65, 0, 1); // a pista só molha de verdade depois de a chuva aparecer
    if (rainAmt > 0.02) { rainClock += rdt; }

    if (state === 'running') {
      t += dt;
      var newLevel = 1 + Math.floor(score / LEVEL_STEP);
      if (newLevel > level && !freezeLevel) { level = newLevel; levelUp(); }
      if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) { combo = 0; } }
      if (otTimer > 0) { otTimer -= dt; if (otTimer <= 0) { otChain = 0; } }
      if (nearCool > 0) { nearCool -= dt; }

      var held = nitroHeld();
      var wants = held && nitro > 0;
      if (wants) { nitro = Math.max(0, nitro - NITRO.drain * dt); }
      if (held && nitro <= 0) {
        nitroToggle = false;
        if (!nitroEmptyShown) { nitroEmptyShown = true; pop('Nitro vazio', COLORS.coral); }
      }
      boostAmt += ((wants ? 1 : 0) - boostAmt) * Math.min(1, dt * (wants ? 8 : 5));
      if (wants && !wasBoosting) { sfx('nitro'); addTrauma(0.12); }
      wasBoosting = wants;

      var vCap = m.vMax + Math.min(m.capMax, (level - 1) * m.capStep);
      vBase = Math.min(vCap, m.vMin + t * m.rate);
      v = vBase * (1 + NITRO.boost * boostAmt);
      dist += v * dt;
      // pontos da distância: 10 x velocidade-base; o nitro dobra (nunca mais que x2)
      score += POINTS.perDist * vBase * dt * (1 + boostAmt);
      engineUpdate(rdt); rainUpdate(rdt);
      if (boostAmt > 0.5 && !reduced) { burst(xAt(px, PLAYER_D), yAt(PLAYER_D), COLORS.coral, 1, 90); }
      if (wet > 0.2 && parts.length < 100 && Math.random() < rdt * (reduced ? 12 : 40)) { spray(); }

      // direção: segurar o botão ou a tecla repete a troca de faixa depois de um instante
      if (steerHold) {
        steerHold.next -= rdt;
        if (steerHold.next <= 0) { moveLane(steerHold.dir); steerHold.next = STEER.repeat; }
      }
      // pista molhada: o carro segue o comando mais devagar (12/s em vez de 20/s)
      px += (targetLane - px) * Math.min(1, dt * lerp(STEER.dry, STEER.wet, wet));

      spawnTimer -= dt;
      if (spawnTimer <= 0) { spawnRow(); }

      for (var i = objs.length - 1; i >= 0; i--) {
        var o = objs[i];
        var prev = o.d;
        o.d -= v * o.k * dt;
        if (o.type === 'gem') {
          if (!o.got && prev > HIT_NEAR && o.d < HIT_FAR && Math.abs(o.lane - px) < HIT_W) { collectGem(o); }
        } else if (o.type === 'gate') {
          if (!o.done && o.d <= PLAYER_D) {
            o.done = true; gatesPassed++; addNitro(NITRO.gate);
            pop('Checkpoint +' + NITRO.gate + '% nitro', COLORS.mint); sfx('near');
          }
        } else {
          if (o.type === 'car' && !o.behind && o.d < OVERTAKE.behindD && o.d > HIT_FAR + 0.5 && Math.abs(o.lane - px) < OVERTAKE.reach) { o.behind = true; }
          if (prev > HIT_NEAR && o.d < HIT_FAR) { // colisão varrida: não atravessa em quadro lento
            var gap = Math.abs(o.lane - px);
            if (gap < o.minGap) { o.minGap = gap; }
            if (gap < HIT_W && !noHit) { crash(); break; }
          }
          if (!o.done && o.d <= HIT_NEAR) {
            o.done = true;
            if (o.type === 'car' && o.behind && o.minGap >= HIT_W && o.minGap < OVERTAKE.reach && t - lastSteer < OVERTAKE.steerWin) { overtake(); }
            else if (o.minGap >= HIT_W && o.minGap < NEAR_MAX && nearCool <= 0) { nearMiss(); }
          }
        }
        if (o.d < 0.55 || (o.got && o.d < HIT_NEAR)) { objs.splice(i, 1); }
      }
    } else if (state === 'crashing') {
      crashTimer -= rdt;
      v *= Math.max(0, 1 - dt * 3.2);
      dist += v * dt;
      for (var j = objs.length - 1; j >= 0; j--) {
        objs[j].d -= v * objs[j].k * dt;
        if (objs[j].d < 0.55) { objs.splice(j, 1); }
      }
      if (crashTimer <= 0) { endGame(); }
    } else if (state === 'countdown') {
      var before = Math.ceil(countdown / 0.8);
      countdown -= rdt;
      var after = Math.ceil(countdown / 0.8);
      if (after !== before && after > 0) { sfx('count'); }
      if (countdown <= 0) { state = 'running'; engineStart(); }
    } else if (state === 'ready' && !reduced) {
      dist += 2.4 * dt; // pista andando devagar atrás da tela inicial
    }

    // partículas, avisos e efeitos
    for (var p = parts.length - 1; p >= 0; p--) {
      var q = parts[p];
      q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 420 * dt;
      if (q.life <= 0) { parts.splice(p, 1); }
    }
    for (var u = pops.length - 1; u >= 0; u--) { pops[u].life -= rdt; if (pops[u].life <= 0) { pops.splice(u, 1); } }
    if (banner.t > 0) { banner.t -= rdt; }
    trauma = Math.max(0, trauma - rdt * 1.4); // o tremor decai em tempo real, nunca congela fora do centro
    shakeT += rdt * 30;
    flash = Math.max(0, flash - rdt * 3.2);
  }

  // respingo de água atrás das rodas na pista molhada (visual, usa o sorteio de efeitos, não o do jogo)
  function spray() {
    var s = laneW() * proj(PLAYER_D), side = Math.random() < 0.5 ? -1 : 1;
    parts.push({
      x: xAt(px, PLAYER_D) + side * s * 0.28, y: yAt(PLAYER_D) - s * 0.02,
      vx: side * (20 + Math.random() * 60), vy: -(50 + Math.random() * 90),
      life: 0.3 + Math.random() * 0.25, c: 'rgba(190,215,255,.75)', sz: 2 + Math.random() * 2.5
    });
  }

  function crash() {
    stopAllLoops();
    releaseInputs(); boostAmt = 0; wasBoosting = false;
    state = 'crashing';
    crashTimer = 0.9;
    var x = xAt(px, PLAYER_D), y = yAt(PLAYER_D);
    burst(x, y - 20, COLORS.coral, 36, 260);
    burst(x, y - 20, COLORS.mint, 18, 200);
    if (!reduced) { trauma = 1; flash = 1; hitStop = 0.12; }
    sfx('crash');
  }

  function endGame() {
    state = 'over';
    var final = Math.floor(score);
    var isNew = final > best;
    if (isNew) { best = final; store(K_BEST, String(best)); }
    updateHud(true);
    $('fim-pontos').textContent = fmt(final);
    var rec = $('fim-recorde');
    rec.textContent = isNew ? 'Novo recorde!' : 'Seu recorde: ' + fmt(best) + ' pontos';
    rec.className = 'overlay__record' + (isNew ? ' is-new' : '');
    elEndInfo.textContent = 'Nível ' + level + ' · ' + gemsGot + (gemsGot === 1 ? ' losango' : ' losangos') + ' · ' + overtakes + (overtakes === 1 ? ' ultrapassagem' : ' ultrapassagens') + ' · ' + nearMisses + (nearMisses === 1 ? ' raspão' : ' raspões') + (maxCombo > 1 ? ' · combo máximo x' + maxCombo : '');
    showOverlay(ovOver, btnAgain);
    setPauseButton();
    announce('Fim da corrida. Você fez ' + fmt(final) + ' pontos. ' + (isNew ? 'Novo recorde!' : 'Seu recorde é ' + fmt(best) + '.'));
  }

  /* ========== controle de estado / telas ========== */
  function hideAll() { ovStart.hidden = true; ovPause.hidden = true; ovOver.hidden = true; stage.classList.remove('has-overlay'); }
  function showOverlay(el, focusEl) {
    hideAll(); el.hidden = false; stage.classList.add('has-overlay'); // o placar some enquanto há tela por cima
    if (focusEl && !gated) { window.setTimeout(function () { focusEl.focus({ preventScroll: true }); }, 0); }
  }
  function setPauseButton() {
    var live = state === 'running' || state === 'countdown';
    btnPause.classList.toggle('is-paused', state === 'paused');
    btnPause.setAttribute('aria-label', state === 'paused' ? 'Continuar' : 'Pausar');
    btnPause.disabled = !live && state !== 'paused';
  }
  function blurActive() {
    if (document.activeElement && document.activeElement !== document.body) { document.activeElement.blur(); }
  }

  var autoFsDone = false;
  function startGame() {
    if (gated) return;
    resetGame();
    state = 'running';
    hideAll();
    blurActive();
    setPauseButton();
    announce('Corrida começou. Setas ou A e D trocam de faixa. Shift segura o nitro.');
    unlockAudio(); sfx('start'); engineStart();
    // celular deitado: na primeira corrida pede a tela cheia (o navegador só deixa dentro de um toque)
    if (touchMode && !autoFsDone && !fsActive() && fsSupported()) { autoFsDone = true; enterFs(); }
  }

  var PAUSE_WHY = {
    blur: 'Pausei porque a janela perdeu o foco.',
    hidden: 'Pausei porque você saiu desta aba.',
    option: 'Pausei para você mudar a opção.',
    rotate: 'Pausei porque o celular foi virado.',
    fs: 'Pausei porque a tela cheia fechou.',
    manual: ''
  };
  function pauseGame(reason) {
    if (state !== 'running' && state !== 'countdown') return;
    stopAllLoops();
    releaseInputs(); boostAmt = 0; wasBoosting = false; // nitro nunca fica preso ao pausar
    state = 'paused';
    var why = PAUSE_WHY[reason || 'manual'] || '';
    elPauseWhy.textContent = why; elPauseWhy.hidden = !why;
    $('pausa-detalhes').textContent = fmt(score) + ' pontos · nível ' + level;
    showOverlay(ovPause, btnResume);
    setPauseButton();
    draw();
    announce('Jogo pausado. ' + why);
  }
  function resumeGame() {
    if (state !== 'paused' || gated) return;
    state = 'countdown'; countdown = 2.4; // 3, 2, 1: tempo de se ajeitar antes de voltar
    hideAll();
    blurActive();
    setPauseButton();
    unlockAudio();
    announce('Retomando em 3 segundos.');
  }
  function togglePause() {
    if (state === 'running' || state === 'countdown') { pauseGame('manual'); } else if (state === 'paused') { resumeGame(); }
  }

  function moveLane(dir) {
    if (state !== 'running') return;
    var n = clamp(targetLane + dir, 0, LANES - 1);
    if (n !== targetLane) { targetLane = n; lastSteer = t; sfx('lane'); }
  }

  /* ========== HUD ========== */
  function updateHud(force) {
    if (!force) { hudTimer -= 1; if (hudTimer > 0) return; }
    hudTimer = 6;
    elScore.textContent = fmt(score);
    elBest.textContent = fmt(best);
    if (best > 0) { elBestStart.hidden = false; elBestStart.textContent = 'Seu recorde: ' + fmt(best) + ' pontos'; }
    elSpeed.textContent = String(Math.round(v * 22));
    elLevel.textContent = String(level);
    var st = stageOf(level);
    if (elPhase.textContent !== st.name) { elPhase.textContent = st.name; }
    elPhase.classList.toggle('is-wet', st.rain > 0);
    elNitro.textContent = String(Math.round(nitro));
    btnNitro.style.setProperty('--n', Math.round(nitro) + '%');
    btnNitro.classList.toggle('is-boost', boostAmt > 0.4);
    elCombo.hidden = combo < 2;
    if (combo >= 2) { elCombo.textContent = 'Combo x' + combo; }
  }

  /* ========== desenho ========== */
  function lamp() { return clamp((light - 0.4) / 0.5, 0, 1); } // faróis: apagados de dia, plenos à noite

  function draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // tremor: trauma ao quadrado, senos em ritmos diferentes (suave, nunca estático)
    var sh = reduced ? 0 : trauma * trauma;
    var sx = sh > 0 ? 14 * sh * Math.sin(shakeT * 1.7) : 0;
    var sy = sh > 0 ? 10 * sh * Math.sin(shakeT * 2.3) : 0;
    ctx.save();
    ctx.translate(sx, sy);

    drawSky();

    // chão
    var gr = ctx.createLinearGradient(0, HY, 0, H);
    gr.addColorStop(0, pal('gndTop')); gr.addColorStop(1, pal('gndBot'));
    ctx.fillStyle = gr; ctx.fillRect(-20, HY, W + 40, H - HY + 20);

    drawGrid();
    drawRoad();
    drawPoles();
    drawHaze();
    drawSpeedLines();
    drawHeadlight();

    // objetos do mais longe ao mais perto
    var list = objs.slice().sort(function (a, b) { return b.d - a.d; });
    for (var i = 0; i < list.length; i++) { drawObj(list[i]); }

    drawPlayer();
    drawParts();
    ctx.restore();

    drawRain();
    drawVignette();
    drawPops();
    drawBanner();
    drawCountdown();

    if (flash > 0 && !reduced) { ctx.fillStyle = 'rgba(255,255,255,' + (flash * 0.3) + ')'; ctx.fillRect(0, 0, W, H); }
  }

  function drawSky() {
    if (!bgs) return;
    var ox = -10 + (MID - px) * 4;
    var l = clamp(light, 0, 1);
    ctx.globalAlpha = 1;
    if (l <= 0.5) {
      ctx.drawImage(bgs.day, ox, 0, W + 20, HY);
      if (l > 0.01) { ctx.globalAlpha = l * 2; ctx.drawImage(bgs.dusk, ox, 0, W + 20, HY); }
    } else {
      ctx.drawImage(bgs.dusk, ox, 0, W + 20, HY);
      ctx.globalAlpha = (l - 0.5) * 2; ctx.drawImage(bgs.night, ox, 0, W + 20, HY);
    }
    ctx.globalAlpha = 1;
    if (rainAmt > 0.02) { // céu fechado: cinza-azulado por cima
      ctx.fillStyle = 'rgba(58,70,96,' + (0.5 * rainAmt).toFixed(3) + ')';
      ctx.fillRect(-10, 0, W + 20, HY);
    }
  }

  function drawGrid() {
    // linhas horizontais do chão, correndo com a pista
    var off = dist % 1.6;
    var ga = 0.55 + 0.45 * light;
    ctx.lineWidth = 1.5;
    for (var n = 0; n < 24; n++) {
      var d = 1 + n * 1.6 - off;
      if (d < 1 || d > D_FAR) continue;
      var y = yAt(d);
      var a = 0.5 * ga * (1 - (d - 1) / D_FAR);
      ctx.strokeStyle = 'rgba(' + COLORS.grid + ',' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // linhas que fogem para o ponto de fuga
    ctx.strokeStyle = 'rgba(' + COLORS.grid + ',' + (0.28 * ga).toFixed(3) + ')';
    for (var k = -12; k <= 12; k++) {
      ctx.beginPath(); ctx.moveTo(W / 2 + k * laneW() * proj(D_FAR), HY); ctx.lineTo(W / 2 + k * laneW(), H); ctx.stroke();
    }
  }

  function quad(x1, y1, x2, y2, x3, y3, x4, y4) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath();
  }

  function drawRoad() {
    var lw = laneW(), cx = W / 2, half = lw * LANES / 2;
    var nearHalf = half, farHalf = half * proj(D_FAR);
    var g = ctx.createLinearGradient(0, HY, 0, H);
    g.addColorStop(0, pal('roadTop')); g.addColorStop(1, pal('roadBot'));
    ctx.fillStyle = g;
    quad(cx - farHalf, HY, cx + farHalf, HY, cx + nearHalf, H, cx - nearHalf, H);
    ctx.fill();

    // pista molhada: brilho de céu no asfalto, mais forte perto de quem dirige
    if (wet > 0.02) {
      var sg = ctx.createLinearGradient(0, HY, 0, H);
      sg.addColorStop(0, 'rgba(150,190,255,0)'); sg.addColorStop(1, 'rgba(150,190,255,' + (0.26 * wet).toFixed(3) + ')');
      ctx.fillStyle = sg;
      quad(cx - farHalf, HY, cx + farHalf, HY, cx + nearHalf, H, cx - nearHalf, H);
      ctx.fill();
    }

    // bordas neon (esquentam para âmbar com o nitro): traço largo e fraco por baixo do traço forte
    ctx.strokeStyle = boostAmt > 0.4 ? COLORS.amber : COLORS.mint;
    ctx.beginPath();
    ctx.moveTo(cx - farHalf, HY); ctx.lineTo(cx - nearHalf, H); ctx.moveTo(cx + farHalf, HY); ctx.lineTo(cx + nearHalf, H);
    ctx.globalAlpha = 0.18 + 0.12 * lamp(); ctx.lineWidth = 11; ctx.stroke();
    ctx.globalAlpha = 1; ctx.lineWidth = 3; ctx.stroke();

    // faixas tracejadas que correm (uma por divisória entre faixas)
    var off = dist % 2;
    ctx.fillStyle = 'rgba(233,242,255,' + (0.85 + 0.15 * wet).toFixed(2) + ')';
    for (var s = 0; s < 14; s++) {
      var d1 = 1 + s * 2 - off, d2 = d1 + 0.9;
      if (d2 < 1 || d1 > D_FAR) continue;
      d1 = Math.max(d1, 1);
      for (var bi = 1; bi < LANES; bi++) {
        var b = bi - LANES / 2;
        var w1 = 0.035 * lw * proj(d1), w2 = 0.035 * lw * proj(d2);
        var x1 = cx + b * lw * proj(d1), x2 = cx + b * lw * proj(d2);
        quad(x1 - w1, yAt(d1), x1 + w1, yAt(d1), x2 + w2, yAt(d2), x2 - w2, yAt(d2));
        ctx.fill();
      }
    }
  }

  // postes dos dois lados: o que mais dá sensação de velocidade. À noite as lâmpadas acendem.
  function drawPoles() {
    var lw = laneW(), cx = W / 2, side = (LANES / 2 + 0.45) * lw, spacing = 3.2;
    var off = dist % spacing, lp = lamp();
    var headColor = lp > 0.2 ? '255,224,150' : '120,150,190';
    for (var n = 0; n < 8; n++) {
      var d = 1.15 + n * spacing - off;
      if (d < 1.15 || d > D_FAR) continue;
      var p = proj(d), yb = yAt(d), hp = lw * p * 1.35;
      var a = clamp((D_FAR - d) / 4, 0, 1);
      for (var sd = -1; sd <= 1; sd += 2) {
        var x = cx + sd * side * p;
        ctx.globalAlpha = a;
        ctx.strokeStyle = 'rgb(' + Math.round(lerp(70, 28, light)) + ',' + Math.round(lerp(100, 46, light)) + ',' + Math.round(lerp(140, 78, light)) + ')';
        ctx.lineWidth = Math.max(1.5, 6 * p);
        ctx.beginPath(); ctx.moveTo(x, yb); ctx.lineTo(x, yb - hp); ctx.stroke();
        if (lp > 0.05) { // lâmpada acesa: halo (círculo grande e fraco, sem sombra: bem mais barato) e foco no asfalto
          var r = Math.max(2, 9 * p);
          ctx.fillStyle = 'rgb(255,214,120)';
          ctx.globalAlpha = a * lp * 0.10;
          ctx.beginPath(); ctx.arc(x, yb - hp, r * 3.4, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = a * lp * 0.16;
          ctx.beginPath(); ctx.arc(x, yb - hp, r * 2.1, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = a * lp;
          ctx.fillStyle = 'rgb(' + headColor + ')';
          ctx.beginPath(); ctx.arc(x, yb - hp, r, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = a * lp * 0.16;
          ctx.fillStyle = 'rgb(255,224,150)';
          ctx.beginPath(); ctx.ellipse(x - sd * lw * p * 0.45, yb, lw * p * 0.9, lw * p * 0.16, 0, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.globalAlpha = a;
          ctx.fillStyle = 'rgb(' + headColor + ')';
          ctx.fillRect(x - 3 * p * 2, yb - hp - 2, 6 * p * 2, 4 * Math.max(0.6, p * 2));
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // chuva: névoa baixa no horizonte (os obstáculos são desenhados por cima, sempre legíveis)
  function drawHaze() {
    if (rainAmt < 0.02) return;
    var g = ctx.createLinearGradient(0, HY, 0, HY + (H - HY) * 0.4);
    g.addColorStop(0, 'rgba(110,128,160,' + (0.4 * rainAmt).toFixed(3) + ')'); g.addColorStop(1, 'rgba(110,128,160,0)');
    ctx.fillStyle = g; ctx.fillRect(-20, HY, W + 40, (H - HY) * 0.4);
  }

  // rastros de velocidade saindo do ponto de fuga: aparecem com a velocidade e o nitro
  function drawSpeedLines() {
    if (reduced) return;
    var m = mode();
    var k = clamp((vBase - m.vMin) / (m.vMax - m.vMin), 0, 1) * 0.45 + boostAmt * 0.85;
    if (k < 0.12 || state === 'paused') return;
    var R = Math.sqrt(W * W + (H - HY) * (H - HY));
    ctx.lineWidth = 1.6;
    for (var i = 0; i < (lite ? 10 : 18); i++) {
      var ang = Math.PI * (0.04 + 0.92 * seeded(i + 11));
      var phase = (dist * 0.35 + i * 0.618034) % 1;
      var r0 = (0.18 + 0.82 * phase * phase) * R;
      var r1 = r0 + (0.03 + 0.12 * k) * R * phase;
      ctx.strokeStyle = 'rgba(233,242,255,' + (0.35 * k * phase).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(ang) * r0, HY + Math.sin(ang) * r0);
      ctx.lineTo(W / 2 + Math.cos(ang) * r1, HY + Math.sin(ang) * r1);
      ctx.stroke();
    }
  }

  // farol: feixe quente à frente do carro, só de noite. Desenhado antes dos objetos, que ficam por cima.
  function drawHeadlight() {
    var lp = lamp();
    if (lp < 0.03 || state === 'over') return;
    var s = laneW() * proj(PLAYER_D), cx = xAt(px, PLAYER_D), y0 = yAt(PLAYER_D) - s * 0.3;
    var dEnd = 8, y1 = yAt(dEnd), farHalf = laneW() * proj(dEnd) * 1.15, nearHalf = s * 0.3;
    var g = ctx.createLinearGradient(0, y0, 0, y1);
    var a = 0.4 * lp * (1 + 0.25 * wet);
    g.addColorStop(0, 'rgba(255,246,205,' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,246,205,0)');
    ctx.fillStyle = g;
    quad(cx - nearHalf, y0, cx + nearHalf, y0, cx + farHalf, y1, cx - farHalf, y1);
    ctx.fill();
    var pg = ctx.createRadialGradient(cx, y0, 0, cx, y0, s * 0.9);
    pg.addColorStop(0, 'rgba(255,246,205,' + (0.34 * lp).toFixed(3) + ')'); pg.addColorStop(1, 'rgba(255,246,205,0)');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.ellipse(cx, y0, s * 0.9, s * 0.26, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawRain() {
    if (rainAmt < 0.02) return;
    var n = Math.round((reduced ? 22 : lite ? 36 : 70) * rainAmt);
    var speed = reduced ? 0.55 : 1.15, slant = 0.16;
    ctx.strokeStyle = 'rgba(205,222,255,' + ((reduced ? 0.22 : 0.32) * rainAmt).toFixed(3) + ')';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var sp = 0.8 + seeded(i + 700) * 0.7, len = 12 + seeded(i + 1100) * 18;
      var yy = (seeded(i + 900) * H + rainClock * H * speed * sp) % H;
      var xx = (seeded(i + 500) * W - yy * slant + W * 2) % W;
      ctx.moveTo(xx, yy); ctx.lineTo(xx - len * slant, yy + len);
    }
    ctx.stroke();
  }

  function drawVignette() {
    var a = boostAmt * (reduced ? 0.12 : 0.3);
    if (a < 0.02) return;
    var g = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(255,61,127,0)');
    g.addColorStop(1, 'rgba(255,61,127,' + a.toFixed(3) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  // mancha de luz e reflexo molhado embaixo de barreiras, carros e portais
  function drawFloorLight(cx, y, w, color, strength) {
    if (strength < 0.03) return;
    var g = ctx.createRadialGradient(cx, y, 0, cx, y, w * 0.8);
    g.addColorStop(0, color.replace('A', (0.3 * strength).toFixed(3))); g.addColorStop(1, color.replace('A', '0'));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx, y, w * 0.8, w * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  }

  /* ---------- sprites: barreira, carros, losango e o carro do jogador, já com o brilho neon ----------
     Desenhados uma vez só (o brilho por shadowBlur é o que mais pesa no canvas) e depois só esticados
     com drawImage. Como o brilho vai junto com o desenho, ele também encolhe com a distância. */
  var SPR_S = 360, SPR_PAD = 30, sprites = null;
  function makeSprite(w, h, ox, oy, draw) {
    var c = document.createElement('canvas');
    c.width = Math.ceil(w); c.height = Math.ceil(h);
    var g = c.getContext('2d');
    g.translate(ox, oy);
    draw(g);
    return { c: c, ox: ox, oy: oy };
  }
  function gl(g, color, blur) { g.shadowColor = color; g.shadowBlur = blur; }
  function ngl(g) { g.shadowBlur = 0; g.shadowColor = 'transparent'; }
  // carro visto por trás, com a base no ponto (0,0) do desenho
  function carShape(g, cw, ch, edge, fill, glass, lw) {
    gl(g, edge, 16);
    g.fillStyle = fill; g.strokeStyle = edge; g.lineWidth = lw;
    g.beginPath();
    g.moveTo(-cw / 2, 0); g.lineTo(-cw / 2 + cw * 0.05, -ch * 0.55);
    g.lineTo(-cw * 0.34, -ch * 0.62); g.lineTo(-cw * 0.25, -ch * 1.12);
    g.lineTo(cw * 0.25, -ch * 1.12); g.lineTo(cw * 0.34, -ch * 0.62);
    g.lineTo(cw / 2 - cw * 0.05, -ch * 0.55); g.lineTo(cw / 2, 0);
    g.closePath(); g.fill(); g.stroke(); ngl(g);
    g.fillStyle = glass; g.fillRect(-cw * 0.21, -ch * 1.02, cw * 0.42, ch * 0.38);
    gl(g, COLORS.coral, 12); g.fillStyle = COLORS.coral;
    g.fillRect(-cw * 0.45, -ch * 0.4, cw * 0.24, ch * 0.17);
    g.fillRect(cw * 0.21, -ch * 0.4, cw * 0.24, ch * 0.17); ngl(g);
    g.fillStyle = '#02060c';
    g.fillRect(-cw * 0.52, -ch * 0.2, cw * 0.1, ch * 0.26);
    g.fillRect(cw * 0.42, -ch * 0.2, cw * 0.1, ch * 0.26);
  }
  function buildSprites() {
    var S = SPR_S, P = SPR_PAD, cw = S * 0.62, ch = S * 0.3, w2 = cw * 1.12 + 2 * P, h2 = ch * 1.2 + 2 * P;
    sprites = { car: [] };
    var bw = S * 0.78, bh = S * 0.5;
    sprites.bar = makeSprite(bw + 2 * P, bh + 2 * P, P + bw / 2, P + bh, function (g) {
      gl(g, COLORS.coral, 14); g.fillStyle = '#2b0b1c'; g.fillRect(-bw / 2, -bh, bw, bh); ngl(g);
      g.save(); g.beginPath(); g.rect(-bw / 2, -bh, bw, bh); g.clip();
      g.strokeStyle = COLORS.coral; g.lineWidth = Math.max(2, S * 0.09);
      for (var x = -bh; x < bw + bh; x += S * 0.2) { g.beginPath(); g.moveTo(-bw / 2 + x, 0); g.lineTo(-bw / 2 + x + bh, -bh); g.stroke(); }
      g.restore();
      g.strokeStyle = COLORS.coral; g.lineWidth = Math.max(2, S * 0.05); gl(g, COLORS.coral, 10);
      g.strokeRect(-bw / 2, -bh, bw, bh);
    });
    CAR_COLORS.forEach(function (cc) {
      sprites.car.push(makeSprite(w2, h2, w2 / 2, P + ch * 1.12, function (g) { carShape(g, cw, ch, cc.edge, cc.fill, '#140d02', Math.max(2, S * 0.035)); }));
    });
    sprites.me = makeSprite(w2, h2, w2 / 2, P + ch * 1.12, function (g) { carShape(g, cw, ch, COLORS.mint, '#0c3b34', '#06121c', Math.max(2, S * 0.035)); });
    var r = S * 0.2;
    sprites.gem = makeSprite(2 * r + 2 * P, 2.5 * r + 2 * P, P + r, P + r * 1.25, function (g) {
      gl(g, COLORS.amber, 16); g.fillStyle = COLORS.amber;
      g.beginPath(); g.moveTo(0, -r * 1.25); g.lineTo(r, 0); g.lineTo(0, r * 1.25); g.lineTo(-r, 0); g.closePath(); g.fill(); ngl(g);
      g.fillStyle = 'rgba(255,255,255,.7)';
      g.beginPath(); g.moveTo(0, -r * 0.75); g.lineTo(r * 0.32, 0); g.lineTo(0, r * 0.2); g.lineTo(-r * 0.32, 0); g.closePath(); g.fill();
    });
  }
  function blit(spr, cx, y, k) { ctx.drawImage(spr.c, cx - spr.ox * k, y - spr.oy * k, spr.c.width * k, spr.c.height * k); }

  function drawObj(o) {
    if (o.d < 0.55) { return; }
    if (!sprites) { buildSprites(); }
    var p = proj(o.d), s = laneW() * p, k = s / SPR_S;
    var cx = xAt(o.lane, o.d), y = yAt(o.d);
    if (o.d > D_FAR - 1) { ctx.globalAlpha = clamp(D_FAR - o.d, 0, 1); }
    var lit = Math.max(lamp(), wet * 0.7);

    if (o.type === 'gate') {
      drawGate(o, s, y);
    } else if (o.type === 'bar') {
      drawFloorLight(cx, y, s * 0.8, 'rgba(255,61,127,A)', lit);
      blit(sprites.bar, cx, y, k);
      if (wet > 0.1) { reflect(cx, y, s * 0.78 * 0.8, s * 0.5, 'rgba(255,61,127,'); }
    } else if (o.type === 'car') {
      drawFloorLight(cx, y, s * 0.8, o.col === 1 ? 'rgba(89,180,255,A)' : o.col === 2 ? 'rgba(192,139,255,A)' : 'rgba(255,201,51,A)', lit);
      blit(sprites.car[o.col || 0], cx, y, k);
      if (wet > 0.1) { reflect(cx, y, s * 0.62 * 0.7, s * 0.3, 'rgba(255,61,127,'); }
    } else if (!o.got) {
      var bob = reduced ? 0 : Math.sin(t * 4 + o.lane) * s * 0.04;
      drawFloorLight(cx, y, s * 0.5, 'rgba(255,201,51,A)', lit);
      blit(sprites.gem, cx, y - s * 0.34 + bob, k);
    }
    ctx.globalAlpha = 1;
  }

  function reflect(cx, y, w, h, color) {
    var g = ctx.createLinearGradient(0, y, 0, y + h * 0.9);
    g.addColorStop(0, color + (0.3 * wet).toFixed(3) + ')'); g.addColorStop(1, color + '0)');
    ctx.fillStyle = g; ctx.fillRect(cx - w / 2, y, w, h * 0.9);
  }

  // portal de checkpoint: um arco de luz sobre a pista inteira, sem nada que bata
  function drawGate(o, s, y) {
    var cx = W / 2, half = s * LANES / 2, hh = s * 1.15;
    var col = stageOf(level).rain ? '#8fc8ff' : COLORS.mint;
    var base = ctx.globalAlpha;
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx - half, y); ctx.lineTo(cx - half, y - hh); ctx.lineTo(cx + half, y - hh); ctx.lineTo(cx + half, y);
    ctx.globalAlpha = base * 0.28; ctx.lineWidth = Math.max(5, s * 0.16); ctx.stroke(); // brilho: traço largo e fraco
    ctx.globalAlpha = base; ctx.lineWidth = Math.max(2, s * 0.06); ctx.stroke();
    ctx.globalAlpha = base * 0.45; ctx.lineWidth = Math.max(1, s * 0.025);
    for (var i = 1; i < 6; i++) { var yy = y - hh * i / 6; ctx.beginPath(); ctx.moveTo(cx - half, yy); ctx.lineTo(cx + half, yy); ctx.stroke(); }
    ctx.globalAlpha = base;
  }

  function drawPlayer() {
    if (state === 'crashing' || state === 'over') { return; }
    if (!sprites) { buildSprites(); }
    var p = proj(PLAYER_D), s = laneW() * p, k = s / SPR_S;
    var cx = xAt(px, PLAYER_D), y = yAt(PLAYER_D);
    var tilt = clamp((targetLane - px) * (0.16 + 0.08 * wet), -0.3, 0.3);
    var hot = boostAmt > 0.4;

    // brilho no asfalto
    var g0 = ctx.createRadialGradient(cx, y, 0, cx, y, s * 0.7);
    g0.addColorStop(0, hot ? 'rgba(255,201,51,.45)' : 'rgba(61,255,212,.4)');
    g0.addColorStop(1, hot ? 'rgba(255,201,51,0)' : 'rgba(61,255,212,0)');
    ctx.fillStyle = g0;
    ctx.beginPath(); ctx.ellipse(cx, y, s * 0.7, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(cx, y);
    ctx.rotate(tilt);
    var w = s * 0.62, h = s * 0.3;
    blit(sprites.me, 0, 0, k);

    // faróis (só de noite): dois pontos claros na frente do carro, com halo
    var lp = lamp();
    if (lp > 0.1) {
      ctx.fillStyle = 'rgba(255,246,205,' + (0.25 * lp).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(-w * 0.24, -h * 1.01, h * 0.22, 0, Math.PI * 2); ctx.arc(w * 0.24, -h * 1.01, h * 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,246,205,' + lp.toFixed(2) + ')';
      ctx.fillRect(-w * 0.3, -h * 1.06, w * 0.12, h * 0.1);
      ctx.fillRect(w * 0.18, -h * 1.06, w * 0.12, h * 0.1);
    }

    // chama do nitro (um triângulo grande e fraco por baixo do forte: brilho sem sombra)
    if (boostAmt > 0.15) {
      var fl = h * (0.5 + 0.9 * boostAmt) * (reduced ? 1 : 0.85 + 0.15 * Math.sin(shakeT * 3));
      ctx.fillStyle = 'rgba(255,201,51,.3)';
      ctx.beginPath(); ctx.moveTo(-w * 0.22, h * 0.02); ctx.lineTo(0, fl * 1.25); ctx.lineTo(w * 0.22, h * 0.02); ctx.closePath(); ctx.fill();
      ctx.fillStyle = COLORS.amber;
      ctx.beginPath(); ctx.moveTo(-w * 0.14, h * 0.02); ctx.lineTo(0, fl); ctx.lineTo(w * 0.14, h * 0.02); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawParts() {
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i];
      ctx.globalAlpha = clamp(q.life / 0.5, 0, 1);
      ctx.fillStyle = q.c;
      ctx.fillRect(q.x, q.y, q.sz, q.sz);
    }
    ctx.globalAlpha = 1;
  }

  function outlinedText(text, x, y, size, color, alpha) {
    ctx.globalAlpha = alpha;
    ctx.font = '700 ' + size + 'px "Chakra Petch", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, size * 0.16);
    ctx.strokeStyle = 'rgba(5,10,20,.92)'; ctx.strokeText(text, x, y);
    ctx.fillStyle = color; ctx.fillText(text, x, y);
    ctx.globalAlpha = 1;
  }

  function drawPops() {
    var size = clamp(Math.min(W * 0.045, H * 0.06), 15, 28);
    for (var i = 0; i < pops.length; i++) {
      var pp = pops[i], prog = 1 - pp.life / pp.max;
      var y = yAt(PLAYER_D) - laneW() * proj(PLAYER_D) * 0.75 - i * size * 1.25 - (reduced ? 0 : prog * 36);
      outlinedText(pp.text, W / 2, y, size, pp.c, clamp(pp.life / 0.4, 0, 1));
    }
  }

  function drawBanner() {
    if (banner.t <= 0) return;
    var size = clamp(Math.min(W * 0.07, H * 0.1), 24, 60);
    var a = clamp(banner.t / 0.5, 0, 1);
    var by = Math.max(HY * 0.5, hudBottom + size * 0.85);
    outlinedText(banner.text, W / 2, by, size, COLORS.mint, a);
    if (banner.sub) { outlinedText(banner.sub, W / 2, by + size * 0.85, size * 0.45, '#e9f2ff', a); }
  }

  function drawCountdown() {
    if (state !== 'countdown') return;
    ctx.fillStyle = 'rgba(5,10,20,.4)'; ctx.fillRect(0, 0, W, H);
    var n = Math.max(1, Math.ceil(countdown / 0.8));
    outlinedText('Retomando', W / 2, H * 0.36, clamp(Math.min(W * 0.04, H * 0.06), 16, 26), '#e9f2ff', 1);
    outlinedText(String(n), W / 2, H * 0.5, clamp(Math.min(W * 0.18, H * 0.25), 56, 120), COLORS.amber, 1);
  }

  /* ========== laço principal ========== */
  function frame(ts) {
    window.requestAnimationFrame(frame); // agenda primeiro: um erro nunca mata o laço
    if (!lastFrame) { lastFrame = ts; }
    var raw = (ts - lastFrame) / 1000;
    var dt = Math.min(raw, 1 / 30);
    lastFrame = ts;
    if (manualClock) { return; } // nos testes, advanceTime() manda no relógio
    try {
      if (state === 'running' || state === 'crashing' || state === 'countdown' || (state === 'ready' && !reduced) || parts.length || pops.length || trauma > 0 || flash > 0 || banner.t > 0) {
        update(dt);
        draw();
        if (state === 'running') { updateHud(false); watchPerformance(raw); }
      }
    } catch (err) {
      if (!errorLogged) { errorLogged = true; console.error('Corrida Neon:', err); }
    }
  }

  // Se o aparelho não dá conta (quadro médio acima de 30 ms por ~1,5 s seguidos), liga o modo leve:
  // canvas com ~65% da resolução e metade da chuva e dos rastros. Nunca volta sozinho.
  function watchPerformance(raw) {
    if (lite || raw <= 0 || raw > 0.5) return;
    emaDt = emaDt * 0.93 + raw * 0.07;
    slowFrames = emaDt > 0.030 ? slowFrames + 1 : 0;
    if (slowFrames > 90) { lite = true; resize(); }
  }

  /* ========== entrada: teclado ========== */
  var NITRO_KEYS = { Shift: 1, ArrowUp: 1, w: 1, W: 1 };

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    var onControl = e.target && e.target.closest && e.target.closest('button, a, input, select, textarea');

    if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
      if (state === 'running') { e.preventDefault(); if (!e.repeat) { moveLane(-1); steerHold = { dir: -1, next: STEER.hold, src: 'k' + k }; } }
      return;
    }
    if (k === 'ArrowRight' || k === 'd' || k === 'D') {
      if (state === 'running') { e.preventDefault(); if (!e.repeat) { moveLane(1); steerHold = { dir: 1, next: STEER.hold, src: 'k' + k }; } }
      return;
    }
    if (NITRO_KEYS[k]) {
      if (state === 'running' || state === 'countdown') { e.preventDefault(); if (state === 'running') { nitroKeys[k] = true; } }
      return;
    }
    if (k === 'f' || k === 'F') { e.preventDefault(); if (!e.repeat) { toggleFs(); } return; }
    if (k === 'm' || k === 'M') { if (!e.repeat) { toggleSound(); } return; }
    if (k === 'p' || k === 'P' || k === 'Escape') { if (state === 'running' || state === 'paused' || state === 'countdown') { e.preventDefault(); togglePause(); } return; }
    if ((k === ' ' || k === 'Spacebar') && !onControl) {
      e.preventDefault();
      if (e.repeat) return;
      if (state === 'ready' || state === 'over') { startGame(); } else { togglePause(); }
    }
  });

  document.addEventListener('keyup', function (e) {
    if (NITRO_KEYS[e.key]) { delete nitroKeys[e.key]; }
    if (steerHold && steerHold.src === 'k' + e.key) { steerHold = null; }
  });

  /* ========== entrada: toque e mouse no palco ========== */
  var touch = null;
  canvas.addEventListener('pointerdown', function (e) {
    noteTouch(e);
    if (state !== 'running') return;
    touch = { id: e.pointerId, x: e.clientX, moved: false };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* sem captura */ }
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!touch || touch.id !== e.pointerId) return;
    var dx = e.clientX - touch.x;
    if (Math.abs(dx) > 28) { moveLane(dx > 0 ? 1 : -1); touch.x = e.clientX; touch.moved = true; }
  });
  function endTouch(e) {
    if (!touch || touch.id !== e.pointerId) return;
    if (!touch.moved && e.type === 'pointerup') {
      var r = canvas.getBoundingClientRect();
      moveLane(e.clientX - r.left < r.width / 2 ? -1 : 1);
    }
    touch = null;
  }
  canvas.addEventListener('pointerup', endTouch);
  canvas.addEventListener('pointercancel', endTouch);

  // Segurar o dedo ou o mouse nos controles não pode selecionar texto nem abrir menu.
  function blockMenu(el) {
    ['contextmenu', 'selectstart', 'dragstart'].forEach(function (ev) {
      el.addEventListener(ev, function (e) { e.preventDefault(); });
    });
  }
  [stage].forEach(blockMenu);
  document.addEventListener('selectionchange', function () {
    if (state === 'running' || state === 'countdown') {
      var sel = window.getSelection && window.getSelection();
      if (sel && sel.rangeCount && !sel.isCollapsed) { sel.removeAllRanges(); }
    }
  });

  /* ========== entrada: botões na tela ========== */
  // Direção: toca uma faixa; segurando, repete a troca depois de 0,26 s (a cada 0,17 s).
  function padButton(btn, dir) {
    btn.addEventListener('pointerdown', function (e) {
      noteTouch(e);
      e.preventDefault();
      if (state !== 'running') return;
      moveLane(dir);
      steerHold = { dir: dir, next: STEER.hold, src: 'b' + dir };
      btn.classList.add('is-down');
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* sem captura */ }
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) {
      btn.addEventListener(ev, function () {
        btn.classList.remove('is-down');
        if (steerHold && steerHold.src === 'b' + dir) { steerHold = null; }
      });
    });
    btn.addEventListener('click', function (e) { if (e.detail === 0) { moveLane(dir); } }); // teclado
  }
  padButton(btnLeft, -1);
  padButton(btnRight, 1);

  // Nitro: mouse e dedo seguram (captura do ponteiro: arrastar para fora não solta no meio).
  // Teclado: Enter ou Espaço no botão liga e desliga, para quem não consegue segurar.
  btnNitro.addEventListener('pointerdown', function (e) {
    noteTouch(e);
    e.preventDefault();
    if (state !== 'running') return;
    nitroPtr = true; nitroEmptyShown = nitro > 0 ? false : nitroEmptyShown;
    btnNitro.classList.add('is-down');
    try { btnNitro.setPointerCapture(e.pointerId); } catch (err) { /* sem captura */ }
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) {
    btnNitro.addEventListener(ev, function () { nitroPtr = false; btnNitro.classList.remove('is-down'); });
  });
  btnNitro.addEventListener('click', function (e) {
    if (e.detail === 0 && state === 'running') { nitroToggle = !nitroToggle; }
  });

  btnStart.addEventListener('click', startGame);
  btnAgain.addEventListener('click', startGame);
  btnResume.addEventListener('click', resumeGame);
  btnPause.addEventListener('click', togglePause);

  /* ========== tela cheia, celular deitado e aviso "vire o celular" ========== */
  var touchMode = false, portraitOverride = false, gated = false;
  function detectTouch() {
    var mm = window.matchMedia ? window.matchMedia.bind(window) : null;
    return !!((mm && mm('(pointer: coarse)').matches) || ((navigator.maxTouchPoints || 0) > 0 && mm && mm('(hover: none)').matches));
  }
  touchMode = detectTouch();
  // um toque de verdade (computador com tela sensível, por exemplo) também liga os controles de toque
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
          // Android: tenta travar deitado depois da tela cheia (iPhone ignora; por isso existe o aviso)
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
  btnFs.addEventListener('click', toggleFs);

  function syncLayout() {
    var iw = window.innerWidth, ih = window.innerHeight;
    var portrait = ih > iw, small = Math.min(iw, ih) < 620;
    var wantGate = touchMode && portrait && small && !portraitOverride;
    if (!portrait) { portraitOverride = false; }
    // modo app: tela cheia de verdade, celular deitado, ou "jogar em pé"
    var app = fsActive() || (touchMode && !portrait && ih <= 700) || (touchMode && portrait && small && portraitOverride);
    root.classList.toggle('touch', touchMode);
    root.classList.toggle('app', app);
    root.classList.toggle('gated', wantGate);
    var was = gated;
    gated = wantGate;
    gate.hidden = !gated;
    try { document.querySelector('.wrap').inert = gated; } catch (e0) { /* sem inert */ } // o jogo atrás do aviso não recebe foco
    if (gated && !was) {
      if (state === 'running' || state === 'countdown') { pauseGame('rotate'); }
      try { gate.focus({ preventScroll: true }); } catch (e) { /* sem foco */ } // foco no próprio aviso: Espaço/Enter não ativam o botão sem querer
      announce('Vire o celular para jogar deitado. A corrida está pausada.');
    } else if (!gated && was) {
      blurActive();
      if (state === 'paused') { try { btnResume.focus({ preventScroll: true }); } catch (e2) { /* sem foco */ } }
    }
    var fsOk = fsSupported();
    btnFs.hidden = !fsOk;
    btnFs.setAttribute('aria-pressed', String(fsActive())); // rótulo fixo "Tela cheia"; o estado vai em aria-pressed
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
    if (sound) { unlockAudio(); sfx('on'); if (state === 'running') { engineStart(); } } else { stopAllLoops(); }
  }
  optFx.addEventListener('click', function () {
    reduced = !reduced; fxStored = reduced ? '1' : '0'; store(K_FX, fxStored); syncOptions();
    if (reduced) { trauma = 0; flash = 0; }
    announce('Efeitos reduzidos ' + (reduced ? 'ligados: sem tremor, clarão nem rastros de velocidade; chuva mais leve.' : 'desligados.'));
  });
  optCalm.addEventListener('click', function () {
    calm = !calm; store(K_CALM, calm ? '1' : '0'); syncOptions();
    if (state === 'ready' || state === 'over') { vBase = mode().vMin; v = vBase; updateHud(true); }
    announce('Modo calmo ' + (calm ? 'ligado. Vale na próxima corrida.' : 'desligado. Vale na próxima corrida.'));
    if (state === 'running' || state === 'countdown') { pauseGame('option'); }
  });
  optSound.addEventListener('click', toggleSound);
  btnMute.addEventListener('click', toggleSound);

  // Primeiro gesto do jogador libera o áudio (iOS/Safari só liberam em toque, clique ou tecla)
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, unlockAudio, { capture: true, passive: true });
  });

  /* ========== pausa automática ========== */
  // Sair da aba ou perder o foco da janela pausa, com o motivo escrito na tela; voltar exige
  // apertar Continuar e vem com contagem de 3 segundos.
  document.addEventListener('visibilitychange', function () { if (document.hidden) { pauseGame('hidden'); } });
  window.addEventListener('blur', function () { releaseInputs(); pauseGame('blur'); });
  window.addEventListener('pagehide', stopAllLoops);

  if (motionQuery && motionQuery.addEventListener) {
    motionQuery.addEventListener('change', function () {
      osReduced = motionQuery.matches;
      if (fxStored === null) { reduced = osReduced; syncOptions(); }
    });
  }
  if ('ResizeObserver' in window) { new ResizeObserver(resize).observe(stage); } else { window.addEventListener('resize', resize); }

  /* ========== ganchos de teste (leitura e relógio determinísticos) ========== */
  window.render_game_to_text = function () {
    var kmh = Math.round(v * 22), st = stageOf(level);
    return JSON.stringify({
      coords: 'faixas 0..' + (LANES - 1) + ' da esquerda para a direita; d = profundidade (1,25 = seu carro, 20 = horizonte)',
      mode: state, lanes: LANES,
      score: Math.floor(score), best: best, level: level, speedKmh: kmh,
      nitro: Math.round(nitro), boost: +boostAmt.toFixed(2), combo: combo,
      near: nearMisses, gates: gatesPassed, overtakes: overtakes, chain: otChain, calm: calm, sound: sound, reduced: reduced, t: +t.toFixed(2),
      player: { lane: targetLane, x: +px.toFixed(2) },
      weather: { stage: st.name, light: +light.toFixed(2), rain: +rainAmt.toFixed(2), wet: +wet.toFixed(2), headlights: +lamp().toFixed(2) },
      layout: { app: root.classList.contains('app'), touch: touchMode, gated: gated, fullscreen: fsActive(), lite: lite, dpr: +DPR.toFixed(2), w: W, h: H },
      fx: { trauma: +trauma.toFixed(2), flash: +flash.toFixed(2) },
      objects: objs.map(function (o) { return { type: o.type, lane: o.lane, d: +o.d.toFixed(2), k: +(o.k || 1).toFixed(3) }; }),
      audio: { ctx: actx ? actx.state : 'none', engine: !!engine, rain: !!rainSnd, oscCreated: audioStats.created, oscEnded: audioStats.ended }
    });
  };
  window.advanceTime = function (ms) {
    manualClock = true; // a partir daqui só advanceTime() move o jogo
    var steps = Math.max(1, Math.round(ms / (1000 / 60)));
    for (var i = 0; i < steps; i++) { update(1 / 60); }
    draw();
    updateHud(true);
    return Promise.resolve();
  };

  /* ========== início ========== */
  if (osReduced) { $('aviso-reduzir').hidden = false; }
  stage.classList.add('has-overlay'); // a tela inicial já começa por cima do jogo
  level = startLevel;
  (function () { var st0 = stageOf(level); light = st0.light; rainAmt = st0.rain; wet = rainAmt > 0.35 ? (rainAmt - 0.35) / 0.65 : 0; }());
  vBase = mode().vMin; v = vBase;
  syncOptions();
  setPauseButton();
  syncLayout();
  updateHud(true);
  resize();
  window.requestAnimationFrame(frame);
}());
