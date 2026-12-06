/* Corrida Neon — pista pseudo-3D em canvas, JavaScript puro, sem biblioteca. */
(function () {
  'use strict';

  /* ========== utilidades ========== */
  var $ = function (id) { return document.getElementById(id); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var fmt = function (n) { return Math.floor(n).toLocaleString('pt-BR'); };
  var noop = function () {};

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

  var K_BEST = 'corrida-neon:recorde';
  var K_CALM = 'corrida-neon:calmo';
  var K_SOUND = 'corrida-neon:som';
  var K_FX = 'corrida-neon:efeitos';

  /* ========== elementos ========== */
  var canvas = $('tela');
  var ctx = canvas.getContext('2d');
  var stage = $('palco');
  var elScore = $('pontos'), elBest = $('recorde'), elSpeed = $('velocidade');
  var elLevel = $('nivel'), elNitro = $('nitro'), elNitroBar = $('nitro-barra'), elCombo = $('combo');
  var ovStart = $('ov-inicio'), ovPause = $('ov-pausa'), ovOver = $('ov-fim');
  var btnStart = $('btn-iniciar'), btnResume = $('btn-continuar'), btnAgain = $('btn-reiniciar');
  var btnLeft = $('btn-esq'), btnRight = $('btn-dir');
  var btnNitro = $('btn-nitro');
  var btnPause = $('btn-pausa'), btnPauseTxt = $('btn-pausa-txt');
  var optCalm = $('opt-calmo'), optSound = $('opt-som'), optFx = $('opt-fx');
  var elBestStart = $('inicio-recorde');
  var elAnnounce = $('anuncio'), elPauseWhy = $('pausa-motivo'), elEndInfo = $('fim-detalhes');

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
  var LANES = 3;
  var D_FAR = 20;          // profundidade em que as fileiras nascem (horizonte)
  var PLAYER_D = 1.25;     // profundidade do carro (1 = borda inferior da tela)
  var HIT_NEAR = PLAYER_D - 0.5, HIT_FAR = PLAYER_D + 0.2; // janela de colisão
  var HIT_W = 0.62;        // distância lateral (em faixas) que conta como batida
  var NEAR_MAX = 0.97;     // raspão: passar a menos de 0,97 faixa do obstáculo (parado na faixa ao lado = 1,0, não conta)
  var COLORS = {
    mint: '#3dffd4', coral: '#ff3d7f', amber: '#ffc933',
    road: '#0a1222', road2: '#0e1a31', grid: '61,255,212'
  };

  var MODES = {
    //          vel. inicial, vel. máx. do nível 1, subida por segundo, folga máx. do teto por nível, teto extra, tempo entre fileiras
    normal: { vMin: 5.5, vMax: 12,  rate: 0.075, capStep: 0.4, capMax: 2, gapMax: 1.15, gapMin: 0.85 },
    calm:   { vMin: 4.4, vMax: 8.5, rate: 0.045, capStep: 0.2, capMax: 1, gapMax: 1.35, gapMin: 1.0 }
  };
  var LEVEL_STEP = 1500;                       // pontos por nível
  var NITRO = { boost: 0.45, drain: 34, start: 50, gem: 25, max: 100 }; // +45% de velocidade, 34%/s
  var POINTS = { perDist: 10, gem: 50, near: 25 };
  var COMBO = { max: 5, window: 4 };           // até x5, zera após 4 s sem losango
  var CAR_K = [0.85, 0.93];                    // carros andam a 85–93% da velocidade da pista

  /* ========== estado ========== */
  var state = 'ready'; // ready | running | countdown | paused | crashing | over
  var W = 0, H = 0, DPR = 1, HY = 0;
  var t = 0, dist = 0, score = 0, v = 0, vBase = 0, spawnTimer = 0;
  var px = 1, targetLane = 1;
  var objs = [], parts = [], pops = [];
  var prevFree = 1;
  var trauma = 0, shakeT = 0, flash = 0, crashTimer = 0, hitStop = 0, countdown = 0;
  var level = 1, combo = 0, comboTimer = 0, nitro = NITRO.start, boostAmt = 0, wasBoosting = false;
  var nearMisses = 0, nearCool = 0, maxCombo = 0, gemsGot = 0, nitroEmptyShown = false;
  var banner = { text: '', t: 0 };
  var nitroKeys = {}, nitroPtr = false, nitroToggle = false;
  var hudTimer = 0, lastFrame = 0, engineTick = 0, manualClock = false, errorLogged = false;
  var bg = null, skyline = [];

  /* ========== áudio ========== */
  // Um só contexto, com ganho geral e compressor para nada estourar. Criado e retomado
  // dentro de gestos do jogador (necessário no iOS/Safari).
  var actx = null, master = null, silentPlayed = false;
  var noiseBuf = null, engine = null;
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
  function noise(dur, vol, cutoff) {
    if (!sound) return;
    var a = ensureAudio();
    if (!a) return;
    try {
      if (!noiseBuf) {
        noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
        var d = noiseBuf.getChannelData(0);
        for (var i = 0; i < d.length; i++) { d[i] = Math.random() * 2 - 1; }
      }
      var s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t0 = a.currentTime;
      s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = cutoff || 900;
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

  /* ========== avisos para leitor de tela ========== */
  function announce(msg) {
    elAnnounce.textContent = '';
    window.setTimeout(function () { elAnnounce.textContent = msg; }, 30);
  }

  /* ========== tamanho e fundo ========== */
  function resize() {
    var r = stage.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    HY = Math.round(H * (W < H ? 0.33 : 0.38));
    buildBackground();
    if (state !== 'running' && state !== 'crashing' && state !== 'countdown') { draw(); }
  }

  function seeded(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function buildBackground() {
    var c = document.createElement('canvas');
    c.width = Math.round(W * DPR); c.height = Math.round(HY * DPR);
    var g = c.getContext('2d');
    g.scale(DPR, DPR);

    var sky = g.createLinearGradient(0, 0, 0, HY);
    sky.addColorStop(0, '#02040b');
    sky.addColorStop(0.55, '#0a2142');
    sky.addColorStop(1, '#1b3d6b');
    g.fillStyle = sky; g.fillRect(0, 0, W, HY);

    // estrelas fixas
    g.fillStyle = 'rgba(233,242,255,.8)';
    for (var s = 0; s < 46; s++) {
      g.fillRect(seeded(s) * W, seeded(s + 90) * HY * 0.62, 1.4, 1.4);
    }

    // sol listrado
    var R = Math.min(W * 0.26, HY * 0.78);
    var cx = W / 2, cy = HY - R * 0.12;
    var sun = g.createLinearGradient(0, cy - R, 0, cy + R);
    sun.addColorStop(0, COLORS.amber);
    sun.addColorStop(1, COLORS.coral);
    g.save();
    g.beginPath(); g.rect(0, 0, W, HY); g.clip();
    g.shadowColor = 'rgba(255,61,127,.55)'; g.shadowBlur = R * 0.5 * DPR;
    g.fillStyle = sun;
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
    g.shadowBlur = 0;
    g.fillStyle = '#1b3d6b';
    for (var i = 0; i < 6; i++) {
      var yy = cy + R * (0.02 + i * 0.16);
      g.fillRect(cx - R, yy, R * 2, R * (0.015 + i * 0.012));
    }
    g.restore();

    // horizonte de prédios
    skyline = [];
    var x = -10, n = 0;
    while (x < W + 10) {
      var bw = 14 + seeded(n + 5) * 34;
      var bh = HY * (0.1 + seeded(n + 40) * 0.26);
      skyline.push({ x: x, w: bw, h: bh, k: n });
      x += bw + 2 + seeded(n + 70) * 6; n++;
    }
    g.fillStyle = '#050b19';
    skyline.forEach(function (b) { g.fillRect(b.x, HY - b.h, b.w, b.h + 1); });
    g.fillStyle = 'rgba(255,201,51,.75)';
    skyline.forEach(function (b) {
      for (var wy = HY - b.h + 5; wy < HY - 4; wy += 9) {
        for (var wx = b.x + 3; wx < b.x + b.w - 4; wx += 7) {
          if (seeded(b.k * 31 + wx + wy) > 0.86) { g.fillRect(wx, wy, 2.4, 3.2); }
        }
      }
    });
    bg = c;
  }

  /* ========== projeção ========== */
  function roadHalf() { return W * 0.56; }
  function laneW() { return roadHalf() * 2 / LANES; }
  function proj(d) { return 1 / d; }
  function yAt(d) { return HY + (H - HY) * proj(d); }
  function xAt(lane, d) { return W / 2 + (lane - 1) * laneW() * proj(d); }

  /* ========== lógica ========== */
  function mode() { return calm ? MODES.calm : MODES.normal; }

  function nitroHeld() { return nitroPtr || nitroToggle || Object.keys(nitroKeys).length > 0; }
  function releaseNitro() { nitroKeys = {}; nitroPtr = false; nitroToggle = false; }

  function resetGame() {
    if (seedBase !== null) { rand = mulberry32(seedBase + runCount); }
    runCount++;
    t = 0; dist = 0; score = 0; spawnTimer = 0.6;
    px = 1; targetLane = 1; objs = []; parts = []; pops = [];
    prevFree = 1; trauma = 0; flash = 0; crashTimer = 0; hitStop = 0; countdown = 0;
    level = 1; combo = 0; comboTimer = 0; nitro = NITRO.start; boostAmt = 0; wasBoosting = false;
    nearMisses = 0; nearCool = 0; maxCombo = 0; gemsGot = 0; nitroEmptyShown = false;
    banner = { text: '', t: 0 };
    releaseNitro();
    vBase = mode().vMin; v = vBase;
    updateHud(true);
  }

  // Cada fileira bloqueia 1 ou 2 faixas e sempre deixa uma livre. A faixa livre fica a no
  // máximo 1 faixa da livre da fileira anterior. O tempo até a próxima fileira soma a folga
  // dos carros (que chegam depois das barreiras): a ordem de chegada nunca se inverte.
  function spawnRow() {
    var m = mode();
    var diff = clamp((vBase - m.vMin) / (m.vMax + m.capMax - m.vMin), 0, 1);
    var twoBlocked = diff > 0.15 && rand() < Math.min(0.65, 0.12 + diff * 0.55);

    var options = [];
    for (var i = 0; i < LANES; i++) { if (Math.abs(i - prevFree) <= 1) options.push(i); }
    var free = options[Math.floor(rand() * options.length)];
    prevFree = free;

    var others = [];
    for (var j = 0; j < LANES; j++) { if (j !== free) others.push(j); }
    var toBlock = twoBlocked ? others : [others[Math.floor(rand() * others.length)]];

    var carChance = Math.min(0.35, Math.max(0, level - 1) * 0.12); // carros só a partir do nível 2
    var kMin = 1;
    toBlock.forEach(function (l) {
      var isCar = rand() < carChance;
      var k = isCar ? lerp(CAR_K[0], CAR_K[1], rand()) : 1;
      if (isCar) { kMin = Math.min(kMin, k); }
      objs.push({ type: isCar ? 'car' : 'bar', lane: l, d: D_FAR, k: k, minGap: 9, done: false });
    });

    // losango numa faixa sem barreira nem carro
    if (rand() < 0.38) {
      var open = [];
      for (var q = 0; q < LANES; q++) { if (toBlock.indexOf(q) === -1) open.push(q); }
      objs.push({ type: 'gem', lane: open[Math.floor(rand() * open.length)], d: D_FAR + 0.8, k: 1, got: false });
    }

    var lag = (D_FAR - PLAYER_D) / Math.max(vBase, 1) * (1 / kMin - 1);
    spawnTimer = lerp(m.gapMax, m.gapMin, diff) + lag * 1.1;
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

  function levelUp() {
    banner = { text: 'Nível ' + level, t: 1.6 };
    announce('Nível ' + level + '. A pista ficou mais rápida.');
    sfx('level');
    addTrauma(0.15);
  }

  function collectGem(o) {
    o.got = true; gemsGot++;
    combo = Math.min(COMBO.max, combo + 1); comboTimer = COMBO.window;
    maxCombo = Math.max(maxCombo, combo);
    var pts = POINTS.gem * combo;
    score += pts;
    nitro = Math.min(NITRO.max, nitro + NITRO.gem);
    nitroEmptyShown = false;
    pop('+' + pts + (combo > 1 ? '  x' + combo : ''), COLORS.amber);
    burst(xAt(px, PLAYER_D), yAt(PLAYER_D) - laneW() * proj(PLAYER_D) * 0.3, COLORS.amber, 14, 160);
    sfx('gem', combo);
  }

  function nearMiss() {
    nearMisses++; nearCool = 0.6;
    score += POINTS.near;
    pop('Raspão +' + POINTS.near, COLORS.mint);
    sfx('near');
    addTrauma(0.1);
  }

  function update(rdt) {
    var m = mode();
    var dt = rdt; // dt = tempo do mundo (o hit-stop desacelera); rdt = tempo real (efeitos)
    if (hitStop > 0) { hitStop -= rdt; dt = rdt * 0.05; }

    if (state === 'running') {
      t += dt;
      var newLevel = 1 + Math.floor(score / LEVEL_STEP);
      if (newLevel > level) { level = newLevel; levelUp(); }
      if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) { combo = 0; } }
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
      engineUpdate(rdt);
      if (boostAmt > 0.5 && !reduced) { burst(xAt(px, PLAYER_D), yAt(PLAYER_D), COLORS.coral, 1, 90); }

      px += (targetLane - px) * Math.min(1, dt * 16);

      spawnTimer -= dt;
      if (spawnTimer <= 0) { spawnRow(); }

      for (var i = objs.length - 1; i >= 0; i--) {
        var o = objs[i];
        var prev = o.d;
        o.d -= v * o.k * dt;
        if (o.type === 'gem') {
          if (!o.got && prev > HIT_NEAR && o.d < HIT_FAR && Math.abs(o.lane - px) < HIT_W) { collectGem(o); }
        } else {
          if (prev > HIT_NEAR && o.d < HIT_FAR) { // colisão varrida: não atravessa em quadro lento
            var gap = Math.abs(o.lane - px);
            if (gap < o.minGap) { o.minGap = gap; }
            if (gap < HIT_W) { crash(); break; }
          }
          if (!o.done && o.d <= HIT_NEAR) {
            o.done = true;
            if (o.minGap >= HIT_W && o.minGap < NEAR_MAX && nearCool <= 0) { nearMiss(); }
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
      dist += 2.2 * dt; // pista andando devagar atrás da tela inicial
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

  function crash() {
    engineStop();
    releaseNitro(); boostAmt = 0; wasBoosting = false;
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
    elEndInfo.textContent = 'Nível ' + level + ' · ' + gemsGot + (gemsGot === 1 ? ' losango' : ' losangos') + ' · ' + nearMisses + (nearMisses === 1 ? ' raspão' : ' raspões') + (maxCombo > 1 ? ' · combo máximo x' + maxCombo : '');
    showOverlay(ovOver, btnAgain);
    setPauseButton(false);
    announce('Fim da corrida. Você fez ' + fmt(final) + ' pontos. ' + (isNew ? 'Novo recorde!' : 'Seu recorde é ' + fmt(best) + '.'));
  }

  /* ========== controle de estado / telas ========== */
  function hideAll() { ovStart.hidden = true; ovPause.hidden = true; ovOver.hidden = true; stage.classList.remove('has-overlay'); }
  function showOverlay(el, focusEl) {
    hideAll(); el.hidden = false; stage.classList.add('has-overlay'); // o placar some enquanto há tela por cima
    if (focusEl) { window.setTimeout(function () { focusEl.focus({ preventScroll: true }); }, 0); }
  }
  function setPauseButton(active) {
    btnPauseTxt.textContent = state === 'paused' ? 'Continuar' : 'Pausar';
    btnPause.disabled = !active && state !== 'paused';
  }
  function blurActive() {
    if (document.activeElement && document.activeElement !== document.body) { document.activeElement.blur(); }
  }

  function startGame() {
    resetGame();
    state = 'running';
    hideAll();
    blurActive();
    setPauseButton(true);
    announce('Corrida começou. Setas ou A e D trocam de faixa. Shift segura o nitro.');
    unlockAudio(); sfx('start'); engineStart();
  }

  var PAUSE_WHY = {
    blur: 'Pausei porque a janela perdeu o foco.',
    hidden: 'Pausei porque você saiu desta aba.',
    option: 'Pausei para você mudar a opção.',
    manual: ''
  };
  function pauseGame(reason) {
    if (state !== 'running' && state !== 'countdown') return;
    engineStop();
    releaseNitro(); boostAmt = 0; wasBoosting = false; // nitro nunca fica preso ao pausar
    state = 'paused';
    var why = PAUSE_WHY[reason || 'manual'] || '';
    elPauseWhy.textContent = why; elPauseWhy.hidden = !why;
    $('pausa-detalhes').textContent = fmt(score) + ' pontos · nível ' + level;
    showOverlay(ovPause, btnResume);
    setPauseButton(true);
    draw();
    announce('Jogo pausado. ' + why);
  }
  function resumeGame() {
    if (state !== 'paused') return;
    state = 'countdown'; countdown = 2.4; // 3, 2, 1: tempo de se ajeitar antes de voltar
    hideAll();
    blurActive();
    setPauseButton(true);
    unlockAudio();
    announce('Retomando em 3 segundos.');
  }
  function togglePause() {
    if (state === 'running' || state === 'countdown') { pauseGame('manual'); } else if (state === 'paused') { resumeGame(); }
  }

  function moveLane(dir) {
    if (state !== 'running') return;
    var n = clamp(targetLane + dir, 0, LANES - 1);
    if (n !== targetLane) { targetLane = n; sfx('lane'); }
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
    elNitro.textContent = String(Math.round(nitro));
    elNitroBar.style.width = Math.round(nitro) + '%';
    btnNitro.classList.toggle('is-boost', boostAmt > 0.4);
    elCombo.hidden = combo < 2;
    if (combo >= 2) { elCombo.textContent = 'Combo x' + combo; }
  }

  /* ========== desenho ========== */
  function glow(color, blur) { ctx.shadowColor = color; ctx.shadowBlur = blur * DPR; }
  function noGlow() { ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; }

  function draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // tremor: trauma ao quadrado, senos em ritmos diferentes (suave, nunca estático)
    var sh = reduced ? 0 : trauma * trauma;
    var sx = sh > 0 ? 14 * sh * Math.sin(shakeT * 1.7) : 0;
    var sy = sh > 0 ? 10 * sh * Math.sin(shakeT * 2.3) : 0;
    ctx.save();
    ctx.translate(sx, sy);

    // céu, sol e prédios (pré-renderizados), levemente deslocados pela direção
    if (bg) { ctx.drawImage(bg, -10 + (1 - px) * 8, 0, W + 20, HY); }

    // chão
    var gr = ctx.createLinearGradient(0, HY, 0, H);
    gr.addColorStop(0, '#07111f'); gr.addColorStop(1, '#030710');
    ctx.fillStyle = gr; ctx.fillRect(-20, HY, W + 40, H - HY + 20);

    drawGrid();
    drawRoad();
    drawSpeedLines();

    // objetos do mais longe ao mais perto
    var list = objs.slice().sort(function (a, b) { return b.d - a.d; });
    for (var i = 0; i < list.length; i++) { drawObj(list[i]); }

    drawPlayer();
    drawParts();
    ctx.restore();

    drawVignette();
    drawPops();
    drawBanner();
    drawCountdown();

    if (flash > 0 && !reduced) { ctx.fillStyle = 'rgba(255,255,255,' + (flash * 0.3) + ')'; ctx.fillRect(0, 0, W, H); }
  }

  function drawGrid() {
    // linhas horizontais do chão, correndo com a pista
    var off = dist % 1.6;
    ctx.lineWidth = 1.5;
    for (var n = 0; n < 24; n++) {
      var d = 1 + n * 1.6 - off;
      if (d < 1 || d > D_FAR) continue;
      var y = yAt(d);
      var a = 0.5 * (1 - (d - 1) / D_FAR);
      ctx.strokeStyle = 'rgba(' + COLORS.grid + ',' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // linhas que fogem para o ponto de fuga
    ctx.strokeStyle = 'rgba(' + COLORS.grid + ',.28)';
    for (var k = -9; k <= 9; k++) {
      ctx.beginPath(); ctx.moveTo(W / 2 + k * laneW() * proj(D_FAR), HY); ctx.lineTo(W / 2 + k * laneW(), H); ctx.stroke();
    }
  }

  function quad(x1, y1, x2, y2, x3, y3, x4, y4) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath();
  }

  function drawRoad() {
    var lw = laneW(), cx = W / 2;
    var nearHalf = lw * 1.5, farHalf = lw * 1.5 * proj(D_FAR);
    var g = ctx.createLinearGradient(0, HY, 0, H);
    g.addColorStop(0, COLORS.road); g.addColorStop(1, COLORS.road2);
    ctx.fillStyle = g;
    quad(cx - farHalf, HY, cx + farHalf, HY, cx + nearHalf, H, cx - nearHalf, H);
    ctx.fill();

    // bordas neon (esquentam para âmbar com o nitro)
    ctx.lineWidth = 3;
    ctx.strokeStyle = boostAmt > 0.4 ? COLORS.amber : COLORS.mint;
    glow(ctx.strokeStyle, 12);
    ctx.beginPath(); ctx.moveTo(cx - farHalf, HY); ctx.lineTo(cx - nearHalf, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + farHalf, HY); ctx.lineTo(cx + nearHalf, H); ctx.stroke();
    noGlow();

    // faixas tracejadas que correm
    var off = dist % 2;
    ctx.fillStyle = 'rgba(233,242,255,.85)';
    for (var s = 0; s < 14; s++) {
      var d1 = 1 + s * 2 - off, d2 = d1 + 0.9;
      if (d2 < 1 || d1 > D_FAR) continue;
      d1 = Math.max(d1, 1);
      [-0.5, 0.5].forEach(function (b) {
        var w1 = 0.035 * lw * proj(d1), w2 = 0.035 * lw * proj(d2);
        var x1 = cx + b * lw * proj(d1), x2 = cx + b * lw * proj(d2);
        quad(x1 - w1, yAt(d1), x1 + w1, yAt(d1), x2 + w2, yAt(d2), x2 - w2, yAt(d2));
        ctx.fill();
      });
    }
  }

  // rastros de velocidade saindo do ponto de fuga: aparecem com a velocidade e o nitro
  function drawSpeedLines() {
    if (reduced) return;
    var m = mode();
    var k = clamp((vBase - m.vMin) / (m.vMax - m.vMin), 0, 1) * 0.45 + boostAmt * 0.85;
    if (k < 0.12 || state === 'paused') return;
    var R = Math.sqrt(W * W + (H - HY) * (H - HY));
    ctx.lineWidth = 1.6;
    for (var i = 0; i < 18; i++) {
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

  function drawVignette() {
    var a = boostAmt * (reduced ? 0.12 : 0.3);
    if (a < 0.02) return;
    var g = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(255,61,127,0)');
    g.addColorStop(1, 'rgba(255,61,127,' + a.toFixed(3) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  function drawObj(o) {
    if (o.d < 0.55) { return; }
    var p = proj(o.d), s = laneW() * p;
    var cx = xAt(o.lane, o.d), y = yAt(o.d);
    if (o.d > D_FAR - 1) { ctx.globalAlpha = clamp(D_FAR - o.d, 0, 1); }

    if (o.type === 'bar') {
      var w = s * 0.78, h = s * 0.5;
      glow(COLORS.coral, 14);
      ctx.fillStyle = '#2b0b1c';
      ctx.fillRect(cx - w / 2, y - h, w, h);
      noGlow();
      ctx.save();
      ctx.beginPath(); ctx.rect(cx - w / 2, y - h, w, h); ctx.clip();
      ctx.strokeStyle = COLORS.coral; ctx.lineWidth = Math.max(2, s * 0.09);
      for (var x = -h; x < w + h; x += s * 0.2) {
        ctx.beginPath(); ctx.moveTo(cx - w / 2 + x, y); ctx.lineTo(cx - w / 2 + x + h, y - h); ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = COLORS.coral; ctx.lineWidth = Math.max(2, s * 0.05);
      glow(COLORS.coral, 10);
      ctx.strokeRect(cx - w / 2, y - h, w, h);
      noGlow();
    } else if (o.type === 'car') {
      var cw = s * 0.62, ch = s * 0.3;
      ctx.save(); ctx.translate(cx, y);
      glow(COLORS.amber, 12);
      ctx.fillStyle = '#3a2405'; ctx.strokeStyle = COLORS.amber; ctx.lineWidth = Math.max(2, s * 0.035);
      ctx.beginPath();
      ctx.moveTo(-cw / 2, 0); ctx.lineTo(-cw / 2 + cw * 0.05, -ch * 0.55);
      ctx.lineTo(-cw * 0.34, -ch * 0.62); ctx.lineTo(-cw * 0.25, -ch * 1.12);
      ctx.lineTo(cw * 0.25, -ch * 1.12); ctx.lineTo(cw * 0.34, -ch * 0.62);
      ctx.lineTo(cw / 2 - cw * 0.05, -ch * 0.55); ctx.lineTo(cw / 2, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke(); noGlow();
      ctx.fillStyle = '#140d02'; ctx.fillRect(-cw * 0.21, -ch * 1.02, cw * 0.42, ch * 0.38);
      glow(COLORS.coral, 10); ctx.fillStyle = COLORS.coral;
      ctx.fillRect(-cw * 0.45, -ch * 0.4, cw * 0.24, ch * 0.17);
      ctx.fillRect(cw * 0.21, -ch * 0.4, cw * 0.24, ch * 0.17); noGlow();
      ctx.fillStyle = '#02060c';
      ctx.fillRect(-cw * 0.52, -ch * 0.2, cw * 0.1, ch * 0.26);
      ctx.fillRect(cw * 0.42, -ch * 0.2, cw * 0.1, ch * 0.26);
      ctx.restore();
    } else if (!o.got) {
      var bob = reduced ? 0 : Math.sin(t * 4 + o.lane) * s * 0.04;
      var r = s * 0.2, gy = y - s * 0.34 + bob;
      glow(COLORS.amber, 16);
      ctx.fillStyle = COLORS.amber;
      ctx.beginPath(); ctx.moveTo(cx, gy - r * 1.25); ctx.lineTo(cx + r, gy); ctx.lineTo(cx, gy + r * 1.25); ctx.lineTo(cx - r, gy); ctx.closePath(); ctx.fill();
      noGlow();
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      ctx.beginPath(); ctx.moveTo(cx, gy - r * 0.75); ctx.lineTo(cx + r * 0.32, gy); ctx.lineTo(cx, gy + r * 0.2); ctx.lineTo(cx - r * 0.32, gy); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer() {
    if (state === 'crashing' || state === 'over') { return; }
    var p = proj(PLAYER_D), s = laneW() * p;
    var cx = xAt(px, PLAYER_D), y = yAt(PLAYER_D);
    var tilt = clamp((targetLane - px) * 0.16, -0.25, 0.25);
    var hot = boostAmt > 0.4;

    // brilho no asfalto
    var gl = ctx.createRadialGradient(cx, y, 0, cx, y, s * 0.7);
    gl.addColorStop(0, hot ? 'rgba(255,201,51,.45)' : 'rgba(61,255,212,.4)');
    gl.addColorStop(1, hot ? 'rgba(255,201,51,0)' : 'rgba(61,255,212,0)');
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.ellipse(cx, y, s * 0.7, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(cx, y);
    ctx.rotate(tilt);
    var w = s * 0.62, h = s * 0.3;

    // corpo
    glow(COLORS.mint, 16);
    ctx.fillStyle = '#0c3b34';
    ctx.strokeStyle = COLORS.mint; ctx.lineWidth = Math.max(2, s * 0.035);
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2 + w * 0.05, -h * 0.55);
    ctx.lineTo(-w * 0.34, -h * 0.62); ctx.lineTo(-w * 0.25, -h * 1.12);
    ctx.lineTo(w * 0.25, -h * 1.12); ctx.lineTo(w * 0.34, -h * 0.62);
    ctx.lineTo(w / 2 - w * 0.05, -h * 0.55); ctx.lineTo(w / 2, 0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    noGlow();

    // vidro traseiro
    ctx.fillStyle = '#06121c';
    ctx.fillRect(-w * 0.21, -h * 1.02, w * 0.42, h * 0.38);

    // lanternas
    glow(COLORS.coral, 12);
    ctx.fillStyle = COLORS.coral;
    ctx.fillRect(-w * 0.45, -h * 0.4, w * 0.24, h * 0.17);
    ctx.fillRect(w * 0.21, -h * 0.4, w * 0.24, h * 0.17);
    noGlow();

    // pneus
    ctx.fillStyle = '#02060c';
    ctx.fillRect(-w * 0.52, -h * 0.2, w * 0.1, h * 0.26);
    ctx.fillRect(w * 0.42, -h * 0.2, w * 0.1, h * 0.26);

    // chama do nitro
    if (boostAmt > 0.15) {
      var fl = h * (0.5 + 0.9 * boostAmt) * (reduced ? 1 : 0.85 + 0.15 * Math.sin(shakeT * 3));
      glow(COLORS.amber, 14);
      ctx.fillStyle = COLORS.amber;
      ctx.beginPath(); ctx.moveTo(-w * 0.14, h * 0.02); ctx.lineTo(0, fl); ctx.lineTo(w * 0.14, h * 0.02); ctx.closePath(); ctx.fill();
      noGlow();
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
    var size = clamp(W * 0.045, 16, 30);
    for (var i = 0; i < pops.length; i++) {
      var pp = pops[i], prog = 1 - pp.life / pp.max;
      var y = yAt(PLAYER_D) - laneW() * proj(PLAYER_D) * 0.75 - i * size * 1.25 - (reduced ? 0 : prog * 36);
      outlinedText(pp.text, W / 2, y, size, pp.c, clamp(pp.life / 0.4, 0, 1));
    }
  }

  function drawBanner() {
    if (banner.t <= 0) return;
    var size = clamp(W * 0.085, 28, 64);
    var a = clamp(banner.t / 0.5, 0, 1);
    outlinedText(banner.text, W / 2, HY + (H - HY) * 0.28, size, COLORS.mint, a);
  }

  function drawCountdown() {
    if (state !== 'countdown') return;
    ctx.fillStyle = 'rgba(5,10,20,.4)'; ctx.fillRect(0, 0, W, H);
    var n = Math.max(1, Math.ceil(countdown / 0.8));
    outlinedText('Retomando', W / 2, H * 0.36, clamp(W * 0.04, 16, 26), '#e9f2ff', 1);
    outlinedText(String(n), W / 2, H * 0.5, clamp(W * 0.18, 56, 120), COLORS.amber, 1);
  }

  /* ========== laço principal ========== */
  function frame(ts) {
    window.requestAnimationFrame(frame); // agenda primeiro: um erro nunca mata o laço
    if (!lastFrame) { lastFrame = ts; }
    var dt = Math.min((ts - lastFrame) / 1000, 1 / 30);
    lastFrame = ts;
    if (manualClock) { return; } // nos testes, advanceTime() manda no relógio
    try {
      if (state === 'running' || state === 'crashing' || state === 'countdown' || (state === 'ready' && !reduced) || parts.length || pops.length || trauma > 0 || flash > 0 || banner.t > 0) {
        update(dt);
        draw();
        if (state === 'running') { updateHud(false); }
      }
    } catch (err) {
      if (!errorLogged) { errorLogged = true; console.error('Corrida Neon:', err); }
    }
  }

  /* ========== entrada: teclado ========== */
  var NITRO_KEYS = { Shift: 1, ArrowUp: 1, w: 1, W: 1 };

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    var onControl = e.target && e.target.closest && e.target.closest('button, a, input, select, textarea');

    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { if (state === 'running') { e.preventDefault(); if (!e.repeat) moveLane(-1); } return; }
    if (k === 'ArrowRight' || k === 'd' || k === 'D') { if (state === 'running') { e.preventDefault(); if (!e.repeat) moveLane(1); } return; }
    if (NITRO_KEYS[k]) {
      if (state === 'running' || state === 'countdown') { e.preventDefault(); if (state === 'running') { nitroKeys[k] = true; } }
      return;
    }
    if (k === 'p' || k === 'P' || k === 'Escape') { if (state === 'running' || state === 'paused' || state === 'countdown') { e.preventDefault(); togglePause(); } return; }
    if ((k === ' ' || k === 'Spacebar') && !onControl) {
      e.preventDefault();
      if (e.repeat) return;
      if (state === 'ready' || state === 'over') { startGame(); } else { togglePause(); }
    }
  });

  document.addEventListener('keyup', function (e) {
    if (NITRO_KEYS[e.key]) { delete nitroKeys[e.key]; }
  });

  /* ========== entrada: toque e mouse no palco ========== */
  var touch = null;
  canvas.addEventListener('pointerdown', function (e) {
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
  [stage, $('btn-esq').parentNode, btnNitro].forEach(blockMenu);
  document.addEventListener('selectionchange', function () {
    if (state === 'running' || state === 'countdown') {
      var sel = window.getSelection && window.getSelection();
      if (sel && sel.rangeCount && !sel.isCollapsed) { sel.removeAllRanges(); }
    }
  });

  /* ========== entrada: botões ========== */
  function padButton(btn, dir) {
    btn.addEventListener('pointerdown', function (e) { e.preventDefault(); moveLane(dir); });
    btn.addEventListener('click', function (e) { if (e.detail === 0) { moveLane(dir); } }); // teclado
  }
  padButton(btnLeft, -1);
  padButton(btnRight, 1);

  // Nitro: mouse e dedo seguram (captura do ponteiro: arrastar para fora não solta no meio).
  // Teclado: Enter ou Espaço no botão liga e desliga, para quem não consegue segurar.
  btnNitro.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    if (state !== 'running') return;
    nitroPtr = true; nitroEmptyShown = nitro > 0 ? false : nitroEmptyShown;
    try { btnNitro.setPointerCapture(e.pointerId); } catch (err) { /* sem captura */ }
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) {
    btnNitro.addEventListener(ev, function () { nitroPtr = false; });
  });
  btnNitro.addEventListener('click', function (e) {
    if (e.detail === 0 && state === 'running') { nitroToggle = !nitroToggle; }
  });

  btnStart.addEventListener('click', startGame);
  btnAgain.addEventListener('click', startGame);
  btnResume.addEventListener('click', resumeGame);
  btnPause.addEventListener('click', togglePause);

  function syncOptions() {
    optCalm.setAttribute('aria-pressed', String(calm));
    optCalm.textContent = 'Modo calmo: ' + (calm ? 'ligado' : 'desligado');
    optSound.setAttribute('aria-pressed', String(sound));
    optSound.textContent = 'Som: ' + (sound ? 'ligado' : 'desligado');
    optFx.setAttribute('aria-pressed', String(reduced));
    optFx.textContent = 'Efeitos reduzidos: ' + (reduced ? 'ligado' : 'desligado');
  }
  optFx.addEventListener('click', function () {
    reduced = !reduced; fxStored = reduced ? '1' : '0'; store(K_FX, fxStored); syncOptions();
    if (reduced) { trauma = 0; flash = 0; }
    announce('Efeitos reduzidos ' + (reduced ? 'ligados: sem tremor, clarão nem rastros de velocidade.' : 'desligados.'));
  });
  optCalm.addEventListener('click', function () {
    calm = !calm; store(K_CALM, calm ? '1' : '0'); syncOptions();
    if (state === 'ready' || state === 'over') { vBase = mode().vMin; v = vBase; updateHud(true); }
    announce('Modo calmo ' + (calm ? 'ligado. Vale na próxima corrida.' : 'desligado. Vale na próxima corrida.'));
    if (state === 'running' || state === 'countdown') { pauseGame('option'); }
  });
  optSound.addEventListener('click', function () {
    sound = !sound; store(K_SOUND, sound ? '1' : '0'); syncOptions();
    if (sound) { unlockAudio(); sfx('on'); if (state === 'running') { engineStart(); } } else { engineStop(); }
  });

  // Primeiro gesto do jogador libera o áudio (iOS/Safari só liberam em toque, clique ou tecla)
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, unlockAudio, { capture: true, passive: true });
  });

  /* ========== pausa automática ========== */
  // Sair da aba ou perder o foco da janela pausa, com o motivo escrito na tela; voltar exige
  // apertar Continuar e vem com contagem de 3 segundos.
  document.addEventListener('visibilitychange', function () { if (document.hidden) { pauseGame('hidden'); } });
  window.addEventListener('blur', function () { releaseNitro(); pauseGame('blur'); });
  window.addEventListener('pagehide', engineStop);

  if (motionQuery && motionQuery.addEventListener) {
    motionQuery.addEventListener('change', function () {
      osReduced = motionQuery.matches;
      if (fxStored === null) { reduced = osReduced; syncOptions(); }
    });
  }
  if ('ResizeObserver' in window) { new ResizeObserver(resize).observe(stage); } else { window.addEventListener('resize', resize); }

  /* ========== ganchos de teste (leitura e relógio determinísticos) ========== */
  window.render_game_to_text = function () {
    var kmh = Math.round(v * 22);
    return JSON.stringify({
      coords: 'faixas 0..2 da esquerda para a direita; d = profundidade (1,25 = seu carro, 20 = horizonte)',
      mode: state,
      score: Math.floor(score), best: best, level: level, speedKmh: kmh,
      nitro: Math.round(nitro), boost: +boostAmt.toFixed(2), combo: combo,
      near: nearMisses, calm: calm, sound: sound, reduced: reduced, t: +t.toFixed(2),
      player: { lane: targetLane, x: +px.toFixed(2) },
      fx: { trauma: +trauma.toFixed(2), flash: +flash.toFixed(2) },
      objects: objs.map(function (o) { return { type: o.type, lane: o.lane, d: +o.d.toFixed(2) }; }),
      audio: { ctx: actx ? actx.state : 'none', engine: !!engine, oscCreated: audioStats.created, oscEnded: audioStats.ended }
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
  vBase = mode().vMin; v = vBase;
  syncOptions();
  setPauseButton(false);
  updateHud(true);
  resize();
  window.requestAnimationFrame(frame);
}());
