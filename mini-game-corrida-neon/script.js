/* Corrida Futurista (ex-Corrida Neon) — pista pseudo-3D em canvas, JavaScript puro, sem biblioteca. Rodada 6 (sem perseguição) e rodada 7 (veículos 3D, água e céu, rampas com sentido). */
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
  // Rodada 4: ?curve=X fixa a curvatura da pista (-1 esquerda ... 1 direita; sem isso a pista tem curvas suaves próprias),
  // ?beam=straight faz o farol apontar reto (controle de teste: é o comportamento da rodada 3), ?beam=off apaga o feixe (para isolá-lo em teste), ?npc=0 desliga a troca de faixa dos carros.
  var curveMatch = /[?&]curve=(-?[0-9.]+)/.exec(window.location.search);
  var curveFixed = curveMatch ? clamp(parseFloat(curveMatch[1]), -1, 1) : null;
  var beamMode = (/[?&]beam=(straight|off)/.exec(window.location.search) || [])[1] || ''; // straight: feixe reto (controle); off: sem feixe (para isolar o feixe numa diferença de prints)
  var testBeamStraight = beamMode === 'straight';
  var noNpcChange = /[?&]npc=0/.test(window.location.search);
  var rampHook = (/[?&]ramp=(\d)/.exec(window.location.search) || [])[1]; // teste: ?ramp=1 põe rampa sempre que pode, ?ramp=0 tira
  // Rodada 5 (ganchos de teste, nada aparece na interface): ?zone=open|hills|bridge|tunnel fixa o tipo de trecho do mapa, ?hill=X (-1.5 a 1.5) fixa a
  // curvatura vertical (subida ou descida) e ?probe=1 liga um medidor do nível do áudio (para medir se o som sai).
  var zoneMatch = /[?&]zone=(open|hills|bridge|tunnel)/.exec(window.location.search);
  var zoneForce = zoneMatch ? zoneMatch[1] : null;
  var hillMatch = /[?&]hill=(-?[0-9.]+)/.exec(window.location.search);
  var hillFixed = hillMatch ? clamp(parseFloat(hillMatch[1]), -1.5, 1.5) : null;
  var probeAudio = /[?&]probe=1/.test(window.location.search);
  var rand2 = seedBase === null ? Math.random : mulberry32(seedBase * 7 + 13); // sorteio separado das decisões dos carros: não muda a sequência das fileiras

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
  var fsNota = $('fs-nota'), fsNotaTxt = $('fs-nota-txt'), fsNotaClose = $('fs-nota-fechar'), dicaInstalar = $('dica-instalar'), btnInstalar = $('opt-instalar');
  var optCalm = $('opt-calmo'), optPractice = $('opt-treino'), optSound = $('opt-som'), optFx = $('opt-fx'), optsPanel = $('opts');
  var elBestStart = $('inicio-recorde');
  var elHud = document.querySelector('.hud'), elAnnounce = $('anuncio'), elPauseWhy = $('pausa-motivo'), elEndInfo = $('fim-detalhes');
  var gate = $('gate'), gateMsg = $('gate-msg'), btnGatePortrait = $('btn-gate-retrato');
  var elGems = $('gemas'), elSoundStatus = $('som-status'), optTest = $('opt-teste'), elEndTitle = $('ov-fim-t');

  /* ========== preferências ========== */
  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var osReduced = !!(motionQuery && motionQuery.matches);
  var fxStored = store(K_FX); // '1' efeitos reduzidos, '0' normais, null = segue o sistema
  var reduced = fxStored === null ? osReduced : fxStored === '1';

  var best = parseInt(store(K_BEST), 10) || 0;
  var calmStored = store(K_CALM);
  var calm = calmStored === null ? osReduced : calmStored === '1';
  var practice = store('corrida-neon-treino') === '1';
  var practiceInvulnUntil = 0;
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
  // Carros do tráfego: todos são obstáculos iguais (a carroceria muda, o risco não): táxi âmbar, SUV azul, esportivo violeta e hatch prata.
  var CAR_COLORS = [
    { kind: 'sedan', body: '#f0b429', hi: '#ffe08a', lo: '#9a6a05', edge: '#5e3f02', glow: '255,201,51', tail: 'rgba(255,40,70,' },
    { kind: 'suv',   body: '#2f6fd6', hi: '#7fb0ff', lo: '#142f6b', edge: '#0b1d44', glow: '89,180,255', tail: 'rgba(255,40,70,' },
    { kind: 'sport', body: '#8a55e8', hi: '#cdb0ff', lo: '#3f2290', edge: '#24104f', glow: '192,139,255', tail: 'rgba(255,40,70,' },
    { kind: 'hatch', body: '#c9d2de', hi: '#f6f9ff', lo: '#6f7a8c', edge: '#3a4352', glow: '210,225,255', tail: 'rgba(255,40,70,' }
  ];
  var CAR_ME = { kind: 'sport', body: '#12b497', hi: '#6dffe3', lo: '#06594b', edge: '#032e27', rim: '#3dffd4', spoiler: true };
  // Rodada 5: barcos (mundo Baía) e jatos (mundo Céu) no tráfego, o jogador nos três veículos. Todos os obstáculos valem o mesmo: muda só a figura.
  var BOAT_COLORS = [
    { body: '#eef2f8', hi: '#ffffff', lo: '#9aa6bb', edge: '#27324a', glow: '210,225,255' },
    { body: '#ff8a3d', hi: '#ffc496', lo: '#a8470f', edge: '#5a2406', glow: '255,160,90' },
    { body: '#3aa0ff', hi: '#a6d6ff', lo: '#12508f', edge: '#082b52', glow: '89,180,255' }
  ];
  var JET_COLORS = [
    { body: '#c9d2de', hi: '#f6f9ff', lo: '#6f7a8c', edge: '#2e3644', glow: '210,225,255', acc: '#ff5a7a' },
    { body: '#8a55e8', hi: '#cdb0ff', lo: '#3f2290', edge: '#24104f', glow: '192,139,255', acc: '#ffc933' },
    { body: '#f0b429', hi: '#ffe08a', lo: '#9a6a05', edge: '#5e3f02', glow: '255,201,51', acc: '#2f6fd6' }
  ];
  var BOAT_ME = { body: '#12b497', hi: '#6dffe3', lo: '#06594b', edge: '#032e27', rim: '#3dffd4' };
  var JET_ME = { body: '#12b497', hi: '#6dffe3', lo: '#06594b', edge: '#032e27', rim: '#3dffd4', acc: '#ffc933' };
  var VEH_NAME = ['Carro', 'Barco', 'Jato'];
  var WORLD_NAME = ['Cidade', 'Baía', 'Céu'];
  var NPC_KINDS = [CAR_COLORS.length, BOAT_COLORS.length, JET_COLORS.length];
  var TIER_LEVELS = 3; // níveis por veículo: 1-3 carro, 4-6 barco, 7-9 jato, 10-12 carro...
  function vehIdxOf(lv) { return Math.floor((Math.max(1, lv) - 1) / TIER_LEVELS) % 3; }

  var MODES = {
    //          vel. inicial, vel. máx. do nível 1, subida por segundo, folga máx. do teto por nível, teto extra, tempo entre fileiras
    // Rodada 8 (feedback jogando no celular: "o mapa troca rápido demais e a dificuldade sobe rápido demais"): a subida de velocidade por segundo
    // caiu de 0,085 para 0,04 (normal) e de 0,048 para 0,025 (calmo). Antes o teto de velocidade vinha em ~76 s; agora em ~160 s.
    normal: { vMin: 6.0, vMax: 12.5, rate: 0.04,  capStep: 0.4, capMax: 2, gapMax: 1.15, gapMin: 0.85 },
    calm:   { vMin: 4.6, vMax: 8.8,  rate: 0.025, capStep: 0.2, capMax: 1, gapMax: 1.35, gapMin: 1.0 }
  };
  var LEVEL_STEP = 4800;                       // pontos por nível (1.500 até a rodada 4, 2.100 até a rodada 6). Rodada 8: com o teto de velocidade, cada nível dura ~35 s (antes ~14 s) e o portal que troca veículo e mapa chega depois de ~2,6 min (antes ~68 s)
  var NITRO = { boost: 0.45, drain: 34, start: 50, gem: 40, near: 6, max: 100, gate: 20 }; // +45% de velocidade, 34%/s, losango +40%
  var POINTS = { perDist: 10, gem: 50, near: 25 };
  var OVERTAKE = { pts: 30, nitro: 10, window: 5, maxChain: 4, behindD: 9, reach: 1.3, steerWin: 1.6 };
  var COMBO = { max: 5, window: 4 };           // até x5, zera após 4 s sem losango
  var CAR_K = [0.85, 0.93];                    // carros andam a 85–93% da velocidade da pista
  var STEER = { dry: 16, wet: 10, hold: 0.26, repeat: 0.17 }; // resposta da direção (1/s) e repetição ao segurar. Rodada 8: eram 20 e 12, para o carro ganhar peso. Sair da zona de batida (0,62 faixa) leva ~0,06 s no seco (antes ~0,05 s) e ~0,10 s na chuva (antes ~0,08 s): as fileiras chegam com 0,85 s ou mais entre si, então a justiça não muda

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
  var bgs = false, skyline = [], hudBottom = 0;
  // Rodada 5: veículo e mundo (0 carro/cidade, 1 barco/baía, 2 jato/céu), rampa e trechos especiais
  var pVeh = 0, worldPrev = 0, worldCur = 0, worldMix = 1, morphT = 0;
  var crashT = 0;
  var overs = 0, air = 0, jumps = 0, airWas = false, AIR_DUR = 0.9, CRASH_TOTAL = 0.9;
  var tunnelAmt = 0, bridgeAmt = 0, hcLane = 1.4;
  var skySets = [null, null, null], skyKind = 0, popBoxes = [];
  /* ---------- física do carro (rodada 8) ----------
     Antes a inclinação era uma conta instantânea (a diferença entre a faixa pedida e a posição) e o carro só trocava de imagem. Agora o veículo tem massa:
     quatro molas amortecidas (rolagem, arfagem, balanço vertical e giro do nariz) que respondem ao movimento de verdade: velocidade lateral da troca de
     faixa, curva (força centrífuga cresce com o quadrado da velocidade), relevo debaixo do carro, aceleração do nitro, pouso de salto e batida.
     É só uma camada visual: a posição em faixas (px), a colisão e a justiça das fileiras não mudam. Rolagem negativa = carroceria inclina para a esquerda. */
  var car = { roll: 0, rollV: 0, pitch: 0, pitchV: 0, heave: 0, heaveV: 0, yaw: 0, yawV: 0, latV: 0, vPrev: 0, pxPrev: MID, accel: 0, skidT: 0 };
  var CAR_PH = { rollW: 10.5, rollZ: 0.42, pitchW: 8.5, pitchZ: 0.5, heaveW: 13, heaveZ: 0.36, yawW: 15, yawZ: 0.8 };

  /* ========== áudio ========== */
  // Um só contexto, com ganho geral e compressor para nada estourar. Criado e retomado dentro de gestos do jogador (necessário no iOS/Safari).
  // Rodada 5: no celular o som estava baixo demais (ganho geral 0,5 e efeitos de 0,05 a 0,1, que alto-falante pequeno mal reproduz; o motor era
  // um tom grave de 55 a 200 Hz, que o alto-falante do celular nem toca) e, no iPhone, o interruptor de silêncio cala o Web Audio. Agora: ganho
  // maior com compressor, motor com harmônicos médios, "audioSession = playback", e o botão "Testar som" mostra na tela se o navegador liberou o áudio.
  var actx = null, master = null, comp = null, probeNode = null, silentPlayed = false, audioOk = false;
  var noiseBuf = null, engine = null, rainSnd = null;
  var audioStats = { created: 0, ended: 0 };
  var AUD = { master: 1.0, vol: 1.8 };
  // motor por veículo: carro (serra média), barco (quadrada grave com borbulho de água), jato (turbina aguda com ruído)
  var ENG = [
    { type: 'sawtooth', f0: 95, fv: 11, fb: 30, cut: 950, vol: 0.06, noise: 0, nf: 900 },
    { type: 'square', f0: 62, fv: 7, fb: 20, cut: 560, vol: 0.05, noise: 0.05, nf: 700 },
    { type: 'sawtooth', f0: 230, fv: 20, fb: 60, cut: 1900, vol: 0.04, noise: 0.07, nf: 2600 }
  ];

  function ensureAudio() {
    if (!actx) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; } } catch (e0) { /* sem audioSession */ }
        actx = new AC();
        comp = actx.createDynamicsCompressor();
        comp.threshold.value = -10; comp.knee.value = 10; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.2;
        master = actx.createGain();
        master.gain.value = AUD.master;
        master.connect(comp); comp.connect(actx.destination);
        if (probeAudio) { probeNode = actx.createAnalyser(); probeNode.fftSize = 2048; comp.connect(probeNode); }
        actx.onstatechange = function () { audioOk = actx.state === 'running'; syncAudioStatus(); };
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
    if (!a) return;
    if (a.state === 'running') { audioOk = true; }
    if (silentPlayed) return;
    try { // toque silencioso: o truque que libera o áudio no iOS. Só conta como feito quando o contexto está de fato rodando.
      var b = a.createBuffer(1, 1, 22050), s = a.createBufferSource();
      s.buffer = b; s.connect(a.destination); s.start(0);
      if (a.state === 'running') { silentPlayed = true; }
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
      g.gain.exponentialRampToValueAtTime(Math.min(1, (vol || 0.1) * AUD.vol), t0 + 0.012); // ataque curto: sem estalo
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
      g.gain.setValueAtTime(Math.min(1, (vol || 0.2) * AUD.vol), t0);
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
      case 'morph': tone(160, 1500, 0.55, 'sawtooth', 0.07); noise(0.5, 0.09, 3200); tone(660, 1320, 0.3, 'triangle', 0.09, 0.3); tone(990, 1760, 0.3, 'triangle', 0.08, 0.45); break;
      case 'jump': tone(220, 760, 0.18, 'triangle', 0.11); break;
      case 'land': noise(0.18, 0.16, 520); tone(140, 70, 0.14, 'triangle', 0.1); break;
      case 'test': tone(523, 523, 0.12, 'triangle', 0.12); tone(659, 659, 0.12, 'triangle', 0.12, 0.14); tone(784, 784, 0.2, 'triangle', 0.12, 0.28); break;
      default: break;
    }
  }

  function engineStart() {
    if (!sound || engine) return;
    var a = ensureAudio();
    if (!a) return;
    try {
      var sp = ENG[pVeh], o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(), t0 = a.currentTime;
      o.type = sp.type; o.frequency.value = sp.f0;
      f.type = 'lowpass'; f.frequency.value = sp.cut;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(sp.vol * AUD.vol, t0 + 0.15);
      o.connect(f); f.connect(g); g.connect(master);
      o.onended = function () { audioStats.ended++; try { g.disconnect(); f.disconnect(); } catch (e) { /* já solto */ } };
      audioStats.created++;
      o.start();
      var nz = null;
      if (sp.noise) { // barco e jato: ruído filtrado junto do tom (água batendo no casco, turbina)
        var ns = a.createBufferSource(), nf = a.createBiquadFilter(), ng = a.createGain();
        ns.buffer = getNoise(a); ns.loop = true; nf.type = 'bandpass'; nf.frequency.value = sp.nf; nf.Q.value = 0.7;
        ng.gain.value = sp.noise * AUD.vol;
        ns.connect(nf); nf.connect(ng); ng.connect(master);
        ns.onended = function () { audioStats.ended++; try { ng.disconnect(); nf.disconnect(); } catch (e) { /* já solto */ } };
        audioStats.created++;
        ns.start();
        nz = { s: ns, g: ng };
      }
      engine = { o: o, g: g, nz: nz, veh: pVeh };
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
      if (e.nz) { e.nz.g.gain.cancelScheduledValues(t0); e.nz.g.gain.setValueAtTime(e.nz.g.gain.value, t0); e.nz.g.gain.linearRampToValueAtTime(0, t0 + 0.1); e.nz.s.stop(t0 + 0.12); }
    } catch (err) { try { e.o.stop(); if (e.nz) { e.nz.s.stop(); } } catch (e2) { /* já parado */ } }
  }
  function engineUpdate(dt) {
    if (!engine || !actx) return;
    engineTick -= dt;
    if (engineTick > 0) return;
    engineTick = 0.1;
    var sp = ENG[engine.veh], f = sp.f0 + v * sp.fv + boostAmt * sp.fb;
    if (!isFinite(f)) return;
    try {
      var t0 = actx.currentTime;
      engine.o.frequency.setTargetAtTime(f, t0, 0.08);
      engine.g.gain.setTargetAtTime(sp.vol * AUD.vol * (1 + 0.5 * boostAmt), t0, 0.1);
    } catch (e) { /* som é opcional */ }
  }

  // Chuva: ruído filtrado em laço, bem baixo, que sobe e desce com a chuva. Parado em pausa, batida e fim. Dentro do túnel não chove.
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
    var amt = rainAmt * (1 - tunnelAmt);
    var want = sound && state === 'running' && amt > 0.04;
    if (want && !rainSnd) { rainStart(); }
    if (!want && rainSnd) { rainStop(); return; }
    if (rainSnd && actx) {
      try { rainSnd.g.gain.setTargetAtTime(0.07 * amt, actx.currentTime, 0.2); } catch (e) { /* som é opcional */ }
    }
  }
  function stopAllLoops() { engineStop(); rainStop(); }

  // Estado do áudio escrito na tela (e lido pelo leitor de tela): o navegador do celular pode bloquear o som sem avisar.
  function syncAudioStatus() {
    var txt;
    if (!sound) { txt = 'Som desligado.'; }
    else if (!actx) { txt = 'Som ligado. Ele só começa depois do seu primeiro toque.'; }
    else if (actx.state === 'running') { txt = 'Som liberado pelo navegador.'; }
    else { txt = 'O navegador ainda não liberou o som. Toque em Testar som' + (touchMode ? ' e confira se o celular não está no modo silencioso.' : '.'); }
    if (elSoundStatus && elSoundStatus.textContent !== txt) { elSoundStatus.textContent = txt; }
    if (elSoundStatus) { elSoundStatus.classList.toggle('is-quiet', !sound || !!(actx && actx.state === 'running') || !actx); } // só aparece quando há problema
  }
  function testSound() {
    sound = true; store(K_SOUND, '1'); syncOptions();
    var a = ensureAudio();
    if (!a) { elSoundStatus.textContent = 'Este navegador não tem áudio.'; return; }
    unlockAudio();
    var go = function () { audioOk = a.state === 'running'; if (audioOk) { sfx('test'); } syncAudioStatus(); announce(elSoundStatus.textContent); };
    try { var p = a.resume(); if (p && p.then) { p.then(go).catch(go); } else { go(); } } catch (e) { go(); }
  }

  /* ========== avisos para leitor de tela ========== */
  function announce(msg) {
    elAnnounce.textContent = '';
    window.setTimeout(function () { elAnnounce.textContent = msg; }, 30);
  }

  /* ========== cores que mudam com a luz ========== */
  function rgbMix(a, b, k) {
    return 'rgb(' + Math.round(lerp(a[0], b[0], k)) + ',' + Math.round(lerp(a[1], b[1], k)) + ',' + Math.round(lerp(a[2], b[2], k)) + ')';
  }
  // Paleta de pista e chão por mundo (cada mundo: [cor de dia, cor de noite]). Na troca de veículo as duas paletas se misturam em ~1,7 s.
  var PALW = [
    { roadTop: [[34, 48, 74], [10, 18, 34]], roadBot: [[46, 65, 99], [14, 26, 49]], gndTop: [[24, 56, 82], [7, 17, 31]], gndBot: [[16, 40, 62], [3, 7, 16]] },
    { roadTop: [[40, 92, 126], [8, 32, 58]], roadBot: [[56, 122, 160], [12, 48, 82]], gndTop: [[60, 146, 180], [8, 40, 70]], gndBot: [[34, 100, 138], [4, 22, 44]] },
    { roadTop: [[128, 138, 184], [26, 24, 66]], roadBot: [[156, 168, 214], [36, 32, 86]], gndTop: [[206, 224, 248], [30, 26, 70]], gndBot: [[176, 200, 238], [14, 12, 42]] }
  ];
  var GRID_RGB = [[61, 255, 212], [150, 224, 255], [214, 204, 255]]; // grade do chão por mundo (menta na cidade: é a marca do jogo)
  function palArr(w, name) { var p = PALW[w][name]; return [lerp(p[0][0], p[1][0], light), lerp(p[0][1], p[1][1], light), lerp(p[0][2], p[1][2], light)]; }
  function worldW(w) { return (worldPrev === w ? 1 - worldMix : 0) + (worldCur === w ? worldMix : 0); } // peso do mundo w agora (1 = só ele, 0 = nada)
  function pal(name) {
    var a = palArr(worldPrev, name), b = palArr(worldCur, name), k = worldMix;
    return 'rgb(' + Math.round(lerp(a[0], b[0], k)) + ',' + Math.round(lerp(a[1], b[1], k)) + ',' + Math.round(lerp(a[2], b[2], k)) + ')';
  }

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
    hcLane = (H - HY) / laneW(); // altura da câmera sobre a pista, em larguras de faixa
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
  // horizonte de cada mundo: Cidade = prédios; Baía = morros e ilhas ao longe; Céu = mar de nuvens e algumas torres
  function drawSkyline(g, fill, winColor, density, cloud) {
    var i;
    if (skyKind === 1) {
      g.fillStyle = fill;
      g.beginPath(); g.moveTo(0, HY);
      for (var x = 0; x <= W + 8; x += 8) {
        var m = Math.sin(x * 0.011 + 1.3) * 0.6 + Math.sin(x * 0.027 + 0.4) * 0.4 + 0.25;
        g.lineTo(x, HY - HY * (0.04 + 0.17 * Math.max(0, m)));
      }
      g.lineTo(W + 8, HY); g.closePath(); g.fill();
      g.fillStyle = winColor;
      for (i = 0; i < 14; i++) { g.fillRect(seeded(i + 60) * W, HY - 3 - seeded(i + 80) * HY * 0.07, 2.4, 2.4); }
      return;
    }
    if (skyKind === 2) {
      g.fillStyle = fill;
      skyline.forEach(function (b) { if (b.k % 5 === 0) { g.fillRect(b.x, HY - b.h * 1.25, b.w * 0.7, b.h * 1.25 + 1); } });
      g.fillStyle = cloud;
      for (i = 0; i < 26; i++) {
        var cx0 = seeded(i + 500) * W, cy0 = HY - seeded(i + 530) * HY * 0.05, rw = 40 + seeded(i + 560) * 90;
        g.beginPath(); g.ellipse(cx0, cy0, rw, rw * 0.16, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(cx0 + rw * 0.4, cy0 - rw * 0.1, rw * 0.55, rw * 0.14, 0, 0, Math.PI * 2); g.fill();
      }
      return;
    }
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

  var SKY_FILL = [['#2a4a78', '#050b19', '#03060f'], ['#3d8a86', '#06182c', '#03080f'], ['#7ea0d8', '#101a36', '#070a1c']];
  // céu de um mundo (0 Cidade, 1 Baía, 2 Céu), nos três horários: dia, entardecer e noite
  function buildSkySet(kind) {
    skyKind = kind;
    var R, cx = W / 2, cy, i, s, g, sky, F = SKY_FILL[kind];

    // ---- dia ----
    var d = skyCanvas(); g = d.g;
    sky = g.createLinearGradient(0, 0, 0, HY);
    sky.addColorStop(0, kind === 2 ? '#0f58b4' : '#1d6fc4'); sky.addColorStop(0.6, '#4fb0f2'); sky.addColorStop(1, '#b9e3ff');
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
    drawSkyline(g, F[0], 'rgba(255,255,255,.3)', 0.12, 'rgba(255,255,255,.92)');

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
    drawSkyline(g, F[1], 'rgba(255,201,51,.75)', 0.14, 'rgba(255,170,150,.9)');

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
    drawSkyline(g, F[2], 'rgba(255,214,120,.85)', 0.26, 'rgba(48,58,110,.96)');

    return { day: d.c, dusk: e.c, night: nn.c };
  }
  function skySet(k) { if (!skySets[k]) { skySets[k] = buildSkySet(k); } return skySets[k]; }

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
    skySets = [null, null, null];
    skySet(worldCur);
    if (worldPrev !== worldCur) { skySet(worldPrev); }
    bgs = true;
  }

  /* ========== projeção ========== */
  function roadHalf() { return W * 0.62; }
  function laneW() { return roadHalf() * 2 / LANES; }
  function proj(d) { return 1 / d; }
  // Altura da pista na profundidade d: zAt(d) em frações da altura da câmera (0 = plano, positivo = a pista sobe à frente). É só visual.
  function yAt(d) { var p = 1 / d; return HY + (H - HY) * p * (1 - zAt(d)); }
  function sm(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }

  /* ---------- trechos do mapa ----------
     O mapa anda em trechos de 180 de distância (de 13 a 30 s). Tipos: aberto, morros (subidas e descidas fortes), ponte e túnel. O que o trecho
     é muda com o mundo: na Cidade a ponte passa sobre a água e o túnel é submerso; na Baía a "ponte" são arcos por cima do barco; no Céu são anéis.
     zoneEnv(tipo, s) vai de 0 a 1 (entra e sai suavemente em 14 de distância): quanto o ponto s do caminho já é daquele tipo. */
  var ZONE_LEN = 180;
  var ZONE_SEQ = ['hills', 'bridge', 'open', 'tunnel', 'hills', 'open', 'tunnel', 'bridge'];
  function zoneIdxOf(s) { return Math.floor(Math.max(0, s) / ZONE_LEN); }
  function zoneTypeAt(s) {
    if (zoneForce) { return zoneForce; }
    var i = zoneIdxOf(s);
    return i === 0 ? 'open' : ZONE_SEQ[(i - 1) % ZONE_SEQ.length];
  }
  function zoneEnv(type, s) {
    if (zoneForce) { return zoneForce === type ? 1 : 0; }
    var i = zoneIdxOf(s);
    if (zoneTypeAt(s) !== type) { return 0; }
    var u = s - i * ZONE_LEN;
    return sm(u / 14) * sm((ZONE_LEN - u) / 14);
  }
  // Padrões de fileira por trecho: livre, funil (só duas faixas abertas, juntas) e zigue-zague (uma faixa aberta que anda de lado). Sempre com a regra de justiça.
  var PATTERNS = ['free', 'funnel', 'free', 'zig', 'funnel', 'free'];
  function patternAt(s) {
    if (calm || s < ZONE_LEN * 0.6) { return 'free'; }
    var i = zoneIdxOf(s), u = s - i * ZONE_LEN;
    if (u < 28 || u > ZONE_LEN - 28) { return 'free'; }
    var p = zoneTypeAt(s) === 'tunnel' ? 'funnel' : PATTERNS[i % PATTERNS.length]; // túnel estreito
    if (p === 'zig' && level < 3) { return 'free'; }
    if (p === 'funnel' && level < 2) { return 'free'; }
    return p;
  }
  var zigDir = 1, funA = 1;
  function patternBlock(pat) {
    var open = [], i;
    if (pat === 'zig') {
      var base = prevOpen.length === 1 ? prevOpen[0] : prevOpen[Math.floor(rand() * prevOpen.length)];
      var n = base + zigDir;
      if (n < 0 || n >= LANES) { zigDir = -zigDir; n = base + zigDir; }
      open = [clamp(n, 0, LANES - 1)];
    } else {
      var a = clamp(funA + (rand() < 0.5 ? -1 : 1), 0, LANES - 2);
      funA = a; open = [a, a + 1];
    }
    var blocked = [];
    for (i = 0; i < LANES; i++) { if (open.indexOf(i) === -1) { blocked.push(i); } }
    return reachable(blocked) ? blocked : null;
  }
  /* ---------- curvas ----------
     A pista tem curvas suaves e só visuais: a lógica continua em faixas (a faixa 2 é sempre a do meio, a colisão usa a posição em faixas),
     então curva nenhuma muda a justiça. cv(d) é o deslocamento lateral do centro da pista, em faixas, na profundidade d. Vem da dupla
     integração da curvatura ao longo da pista (como nos jogos de corrida clássicos): zero e tangente reta no carro, e vai ficando mais
     deslocado conforme a pista se afasta. Um quadro calcula a tabela uma vez; depois é só interpolar. */
  var CV_N = 50, CV_H = 25 / CV_N, CV_S = 0.13;
  var cvTab = new Float32Array(CV_N + 1), curveNow = 0;
  function curvatureAt(s) {
    if (curveFixed !== null) { return curveFixed; }
    var ramp = clamp((s - 40) / 80, 0, 1); // começa reta
    var c = 0.85 * Math.sin(s * 0.021 + 1.3) * (0.65 + 0.35 * Math.sin(s * 0.0073 + 0.6)) + 0.3 * Math.sin(s * 0.047 + 0.4);
    return clamp(c, -1, 1) * ramp;
  }
  function curveScale() { return reduced ? 0.35 : calm ? 0.6 : 1; } // movimento reduzido e modo calmo: curvas mais suaves
  function updateCurve() {
    var amp = curveScale() * CV_S, slope = 0, x = 0;
    cvTab[0] = 0;
    for (var i = 0; i < CV_N; i++) {
      var c = curvatureAt(dist + (i + 0.5) * CV_H) * amp;
      x += slope * CV_H + 0.5 * c * CV_H * CV_H;
      slope += c * CV_H;
      cvTab[i + 1] = x;
    }
    curveNow = curvatureAt(dist) * curveScale();
  }
  function cv(d) {
    var f = (d - 1) / CV_H;
    if (f <= 0) { return 0; }
    var i = Math.floor(f);
    if (i >= CV_N) { return cvTab[CV_N]; }
    return cvTab[i] + (cvTab[i + 1] - cvTab[i]) * (f - i);
  }
  /* ---------- subidas e descidas ----------
     A mesma ideia das curvas, na vertical: dupla integração de uma "curvatura vertical" a partir do carro (plano e sem inclinação onde você está).
     Subida: a pista à frente sobe e se aproxima do horizonte. Descida: ela cai e some atrás da crista. Só a imagem muda; a lógica continua em faixas. */
  var HV_S = 0.042, hzTab = new Float32Array(CV_N + 1);
  function hillCurvAt(s) {
    var ramp = clamp((s - 25) / 60, 0, 1);
    if (hillFixed !== null) { return hillFixed * ramp; }
    var env = zoneEnv('hills', s);
    var c = Math.sin(s * 0.055 + 0.7) * 0.7 + Math.sin(s * 0.0231 + 2.1) * 0.5 + Math.sin(s * 0.118 + 1.0) * 0.28 * env;
    return clamp(c * (0.3 + 0.7 * env) * (1 + 0.6 * env), -1.6, 1.6) * ramp;
  }
  function hillScale() { return reduced ? 0.4 : calm ? 0.65 : 1; }
  function updateHill() {
    var amp = hillScale() * HV_S, slope = 0, z = 0;
    hzTab[0] = 0;
    for (var i = 0; i < CV_N; i++) {
      var c = hillCurvAt(dist + (i + 0.5) * CV_H) * amp;
      z += slope * CV_H + 0.5 * c * CV_H * CV_H;
      slope += c * CV_H;
      hzTab[i + 1] = z;
    }
  }
  function zAt(d) {
    var f = (d - 1) / CV_H;
    if (f <= 0) { return 0; }
    var i = Math.floor(f), z;
    if (i >= CV_N) { z = hzTab[CV_N]; } else { z = hzTab[i] + (hzTab[i + 1] - hzTab[i]) * (f - i); }
    z = z / 1.4;
    return z > 0 ? 0.8 * Math.tanh(z / 0.8) : Math.max(z, -2.2); // a subida nunca passa do horizonte; a descida tem fundo
  }
  function sxAt(X, d) { return W / 2 + (X + cv(d)) * laneW() * proj(d); }              // X em faixas a partir do centro da pista
  function syAt(Y, d) { return yAt(d) - Y * laneW() * proj(d); }                        // Y em faixas acima da pista
  function xAt(lane, d) { return W / 2 + (lane - MID + cv(d)) * laneW() * proj(d); }

  // Fatias da pista do horizonte até o carro (mais densas perto do horizonte). roadPts(u, buf) escreve em buf os pontos (x, y) da linha
  // que fica a u faixas do centro: o ponto 0 é o ponto de fuga, que continua a tangente das duas fatias mais distantes.
  var RD_N = 28, RD_TMIN = 1 / 24, rdT = [], rdD = [];
  (function () { for (var i = 0; i <= RD_N; i++) { var tau = RD_TMIN * Math.pow(1 / RD_TMIN, i / RD_N); rdT.push(tau); rdD.push(1 / tau); } }());
  var rdZ = new Float32Array(RD_N + 1), rdC = new Float32Array(RD_N + 1), rdY = new Float32Array(RD_N + 1);
  function refreshRoad() { for (var i = 0; i <= RD_N; i++) { rdC[i] = cv(rdD[i]); rdZ[i] = zAt(rdD[i]); rdY[i] = HY + (H - HY) * rdT[i] * (1 - rdZ[i]); } } // uma vez por quadro
  // Altura da crista: a linha mais alta da tela que o terreno MAIS PERTO que df alcança. Tudo que está depois de df e abaixo dessa linha está escondido atrás do morro
  // (descida: a pista some atrás da crista e os prédios de lá só podem aparecer de cima da crista para cima).
  function crestY(df) { var m = 1e9; for (var i = 0; i <= RD_N; i++) { if (rdD[i] < df && rdY[i] < m) { m = rdY[i]; } } return m; }
  function roadPts(u, buf) {
    var lw = laneW(), hh = H - HY, cx = W / 2;
    for (var i = 0; i <= RD_N; i++) {
      var tau = rdT[i];
      buf[2 * (i + 1)] = cx + (u + rdC[i]) * lw * tau;
      buf[2 * (i + 1) + 1] = HY + hh * tau * (1 - rdZ[i]);
    }
    // ponto de fuga: continua a tangente do eixo da pista nas duas fatias mais distantes (todas as linhas convergem para ele)
    var r = rdT[0] / (rdT[1] - rdT[0]);
    var cA = cx + rdC[0] * lw * rdT[0], cB = cx + rdC[1] * lw * rdT[1];
    var yA = HY + hh * rdT[0] * (1 - rdZ[0]), yB = HY + hh * rdT[1] * (1 - rdZ[1]);
    buf[0] = cA + (cA - cB) * r;
    buf[1] = yA + (yA - yB) * r;
  }
  function tracePts(buf, from, to) { // from/to: índices de ponto
    var step = from <= to ? 1 : -1;
    for (var i = from; ; i += step) { ctx.lineTo(buf[2 * i], buf[2 * i + 1]); if (i === to) { break; } }
  }

  /* ========== lógica ========== */
  function mode() { return calm ? MODES.calm : MODES.normal; }

  function nitroHeld() { return nitroPtr || nitroToggle || Object.keys(nitroKeys).length > 0; }
  function releaseInputs() {
    nitroKeys = {}; nitroPtr = false; nitroToggle = false; steerHold = null;
    btnNitro.classList.remove('is-down'); btnLeft.classList.remove('is-down'); btnRight.classList.remove('is-down');
  }
  function addNitro(n) { nitro = Math.min(NITRO.max, nitro + n); if (nitro > 0) { nitroEmptyShown = false; } }

  function resetGame() {
    if (seedBase !== null) { rand = mulberry32(seedBase + runCount); rand2 = mulberry32(seedBase * 7 + 13 + runCount); }
    runCount++;
    t = 0; dist = 0; score = (startLevel - 1) * LEVEL_STEP; spawnTimer = 0.6; npcStarted = 0;
    px = MID; targetLane = MID; objs = []; parts = []; pops = [];
    prevOpen = [MID]; rows = []; trauma = 0; flash = 0; crashTimer = 0; hitStop = 0; countdown = 0;
    level = startLevel; combo = 0; comboTimer = 0; nitro = NITRO.start; boostAmt = 0; wasBoosting = false;
    nearMisses = 0; nearCool = 0; maxCombo = 0; gemsGot = 0; nitroEmptyShown = false;
    overtakes = 0; otChain = 0; otTimer = 0; maxChain = 0; lastSteer = -99; gatesPassed = 0;
    var st = stageOf(level);
    light = st.light; rainAmt = st.rain; wet = rainAmt > 0.35 ? (rainAmt - 0.35) / 0.65 : 0; rainClock = 0;
    banner = { text: '', sub: '', t: 0 };
    pVeh = vehIdxOf(level); worldPrev = pVeh; worldCur = pVeh; worldMix = 1; morphT = 0;
    crashT = 0; rampPlan = null; rampCool = 3; overs = 0; air = 0; jumps = 0; airWas = false;
    zigDir = 1; funA = 1; tunnelAmt = zoneEnv('tunnel', 4); bridgeAmt = zoneEnv('bridge', 4);
    releaseInputs();
    vBase = mode().vMin; v = vBase;
    car.roll = car.rollV = car.pitch = car.pitchV = car.heave = car.heaveV = car.yaw = car.yawV = car.latV = car.accel = car.skidT = 0; car.pxPrev = px; car.vPrev = 0;
    updateHud(true);
  }

  // Cada fileira bloqueia de 1 a 4 faixas (3 no modo calmo) e sempre deixa uma livre. Regra de justiça:
  // de QUALQUER faixa que estava aberta na fileira anterior dá para chegar a uma faixa aberta da próxima
  // com no máximo 1 troca de faixa (ninguém fica preso por ter escolhido a faixa "errada"). Se o sorteio
  // não cumpre a regra, bloqueia menos faixas. O tempo até a próxima fileira soma a folga dos carros
  // (que chegam depois das barreiras): a ordem de chegada nunca se inverte.
  function reachable(blocked) {
    // Rodada 5: usa a fileira anterior como ela está AGORA (um carro que já trocou de faixa, ou está trocando, conta nas duas faixas), e não a "foto"
    // de quando ela nasceu. Antes, um carro que trocava de faixa antes de a fileira seguinte nascer podia deixar uma faixa sem saída (defeito antigo, raro).
    var prevRow = rows.length ? rows[rows.length - 1] : null;
    if (prevRow) { return chainOK(rowOcc(prevRow), { uni: blocked }); }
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

  /* ---------- carros que trocam de faixa ----------
     Alguns carros dão seta (piscando) e depois passam para a faixa ao lado. Regras de justiça:
     1) a seta pisca por 0,8 a 1,4 s e a troca leva 0,4 s; só começa se o carro ainda levar pelo menos isso mais 0,25 s para chegar até você
        (em velocidade máxima quase nunca sobra tempo, e então o carro não troca);
     2) enquanto a seta pisca e o carro troca, ele conta como se ocupasse as DUAS faixas (a que deixa e a que pega);
     3) a troca só vale se a fileira continuar com pelo menos uma faixa livre (no máximo 4 bloqueadas, 3 no modo calmo) e se a regra de
        "de qualquer faixa aberta da fileira anterior dá para chegar a uma aberta da seguinte com 1 troca" continuar valendo nos dois
        lados (fileira anterior e seguinte), contando as duas faixas do carro que se mexe;
     4) nunca pega a faixa de um losango da própria fileira;
     5) se o carro se aproximar rápido demais durante a seta (nitro), ele desiste e não troca. */
  var NPC = { sigMin: 0.8, sigMax: 1.4, move: 0.4, margin: 0.25, chance: 0.82, calmChance: 0.5, blink: 0.4 };
  var rows = [], rowSeq = 0, npcStarted = 0, objSeq = 0;
  /* ---------- rampa com sentido (rodada 6) ----------
     De vez em quando (cerca de uma vez a cada 20 a 55 s (medido com robô), nunca em padrões de funil/zigue-zague nem no túnel, no mínimo 6 fileiras entre uma e outra) uma rampa
     aparece numa faixa livre, e a fileira seguinte, 0,45 s depois, tem barreiras justamente nessa faixa (e em até mais duas). Quem pega a rampa SALTA
     e passa por cima das barreiras dessa fileira; o pouso fica numa folga de pelo menos 0,8 s até a fileira seguinte. Quem não pega a rampa continua
     com a mesma saída de sempre: a regra de justiça vale igual (a fileira de salto passa pelo mesmo teste "de qualquer faixa aberta dá para chegar
     a uma aberta"). Fileira de rampa só tem barreiras (sem carros, que andam mais devagar e desalinhariam o tempo). */
  var RAMP = { chance: 0.35, calmChance: 0.15, cool: 6, jumpGap: 0.45, landGap: 0.8, maxBlock: 3 };
  var rampPlan = null, rampCool = 3;
  function blockCap() { return calm ? 3 : LANES - 1; }
  function rowOcc(row, skip, extra) {
    var uni = [], stat = [];
    row.objs.forEach(function (q) {
      var moving = !!(q.chg && q.chg.state !== 'done'), lanes = moving ? [q.lane, q.chg.to] : [q.lane];
      if (q === skip) { lanes = [q.lane, extra]; moving = true; }
      lanes.forEach(function (l) { if (uni.indexOf(l) === -1) { uni.push(l); } });
      if (!moving && stat.indexOf(q.lane) === -1) { stat.push(q.lane); }
    });
    return { uni: uni, stat: stat };
  }
  // a = ocupação da fileira mais perto de você, b = a da seguinte: de qualquer faixa que pode estar aberta em a, sobra vizinha aberta em b
  function chainOK(a, b) {
    for (var l = 0; l < LANES; l++) {
      if (a.stat.indexOf(l) !== -1) { continue; }
      var ok = false;
      for (var d = -1; d <= 1; d++) { var n = l + d; if (n >= 0 && n < LANES && b.uni.indexOf(n) === -1) { ok = true; break; } }
      if (!ok) { return false; }
    }
    return true;
  }
  function planOK(o, L) {
    var row = o.rowRef, idx = rows.indexOf(row);
    if (idx < 0) { return false; }
    if (row.gem && !row.gem.got && row.gem.lane === L) { return false; }
    if (row.ramp && row.ramp.lane === L) { return false; }
    var occ = rowOcc(row, o, L);
    if (occ.uni.length > blockCap()) { return false; }
    if (idx > 0 && !chainOK(rowOcc(rows[idx - 1]), occ)) { return false; }
    if (idx < rows.length - 1 && !chainOK(occ, rowOcc(rows[idx + 1]))) { return false; }
    return true;
  }
  function carAI(o, dt) {
    var c = o.chg;
    if (!c) {
      if (!o.plan || noNpcChange) { return; }
      o.coolT -= dt;
      if (o.coolT > 0 || o.d > o.startD) { return; }
      o.coolT = 0.1;
      var avail = (o.d - PLAYER_D) / Math.max(v * o.k, 0.5);
      var sig = Math.min(NPC.sigMax * (calm ? 1.25 : 1), avail - NPC.move - NPC.margin);
      if (sig < NPC.sigMin) { o.plan = false; return; } // tempo curto demais para dar seta com folga: este carro não troca
      var dirs = rand2() < 0.5 ? [-1, 1] : [1, -1];
      for (var i = 0; i < 2; i++) {
        var L = o.lane + dirs[i];
        if (L < 0 || L >= LANES) { continue; }
        if (planOK(o, L)) { o.chg = { state: 'signal', t: 0, age: 0, sig: sig, to: L, from: o.lane, dir: dirs[i] }; o.plan = false; npcStarted++; return; }
      }
      return;
    }
    c.t += dt; c.age += dt;
    if (c.state === 'signal') {
      if ((o.d - PLAYER_D) / Math.max(v * o.k, 0.5) < NPC.move + 0.1) { o.chg = null; o.x = o.lane; return; } // acelerou demais: desiste
      if (c.t >= c.sig) { c.state = 'move'; c.t = 0; }
    }
    if (c.state === 'move') {
      var k = clamp(c.t / NPC.move, 0, 1), e = k * k * (3 - 2 * k);
      o.x = c.from + (c.to - c.from) * e;
      if (k >= 1) { // terminou a troca: pode dar uma segunda seta mais adiante (sempre com as mesmas folgas)
        o.x = c.to; o.lane = c.to; o.chg = null; o.nChg = (o.nChg || 0) + 1;
        o.coolT = 0.35; o.startD = o.d - 0.4; o.plan = o.nChg < 2 && rand2() < (calm ? 0.1 : 0.5);
      }
    }
  }

  function spawnRow() {
    var m = mode();
    var diff = clamp((vBase - m.vMin) / (m.vMax + m.capMax - m.vMin), 0, 1);
    var nb = 1 + (rand() < 0.5 + diff * 0.5 ? 1 : 0) + (rand() < diff * 0.9 ? 1 : 0) + (rand() < diff * 0.65 ? 1 : 0);
    nb = Math.min(nb, calm ? 3 : LANES - 1);

    var pat = patternAt(dist + (D_FAR - PLAYER_D));
    var jumpPlan = rampPlan; // há uma rampa logo adiante: esta é a fileira de salto
    if (jumpPlan && pat !== 'free') { if (jumpPlan.obj) { var ri = objs.indexOf(jumpPlan.obj); if (ri >= 0) { objs.splice(ri, 1); } } if (jumpPlan.row) { jumpPlan.row.ramp = null; } rampPlan = null; jumpPlan = null; }
    if (jumpPlan) { nb = Math.min(nb, RAMP.maxBlock); }
    var toBlock = pat !== 'free' ? patternBlock(pat) : null;
    for (; nb >= 1 && !toBlock; nb--) {
      for (var tries = 0; tries < 24; tries++) {
        var lanes = [];
        for (var j = 0; j < LANES; j++) { lanes.push(j); }
        for (var k = lanes.length - 1; k > 0; k--) { // embaralha (Fisher-Yates) com o sorteio do jogo
          var r = Math.floor(rand() * (k + 1)), tmp = lanes[k]; lanes[k] = lanes[r]; lanes[r] = tmp;
        }
        var cand = lanes.slice(0, nb);
        if (jumpPlan && cand.indexOf(jumpPlan.lane) === -1) { cand[nb - 1] = jumpPlan.lane; } // a faixa da rampa leva barreira
        if (reachable(cand)) { toBlock = cand; break; }
      }
    }
    if (!toBlock) { toBlock = []; } // não acontece com 1 faixa bloqueada; proteção contra laço
    if (jumpPlan && toBlock.indexOf(jumpPlan.lane) === -1) { // não deu para pôr barreira na faixa da rampa sem quebrar a justiça: desfaz a rampa
      if (jumpPlan.obj) { var rj = objs.indexOf(jumpPlan.obj); if (rj >= 0) { objs.splice(rj, 1); } }
      if (jumpPlan.row) { jumpPlan.row.ramp = null; }
      rampPlan = null; jumpPlan = null;
    }
    var open = [];
    for (var q = 0; q < LANES; q++) { if (toBlock.indexOf(q) === -1) { open.push(q); } }
    prevOpen = open;

    var vi = vehIdxOf(level); // veículo do tráfego nesta fileira (a troca acontece no portal; o que já estava na pista fica como era)
    var carChance = Math.min(0.55, 0.2 + Math.max(0, level - 1) * 0.05);
    var kMin = 1;
    var rowInfo = { id: ++rowSeq, objs: [], gem: null };
    rows.push(rowInfo);
    if (rows.length > 16) { rows.shift(); }
    toBlock.forEach(function (l) {
      var isCar = rand() < carChance && !jumpPlan;
      var kk = isCar ? lerp(CAR_K[0], CAR_K[1], rand()) : 1;
      var col = isCar ? Math.floor(rand() * NPC_KINDS[vi]) : 0;
      if (isCar) { kMin = Math.min(kMin, kk); }
      var ob = { id: ++objSeq, type: isCar ? 'car' : 'bar', lane: l, x: l, d: D_FAR, k: kk, col: col, minGap: 9, done: false, behind: false, rowRef: rowInfo, chg: null, veh: vi, nChg: 0, jump: !!jumpPlan };
      if (isCar) { ob.plan = rand2() < (calm ? NPC.calmChance : NPC.chance); ob.startD = 11 + rand2() * 8.5; ob.coolT = 0; }
      objs.push(ob); rowInfo.objs.push(ob);
    });

    // losango numa faixa sem barreira nem carro (a fileira de salto não leva losango)
    if (!jumpPlan && rand() < 0.45) {
      var gm = { id: ++objSeq, type: 'gem', lane: open[Math.floor(rand() * open.length)], x: 0, d: D_FAR + 0.8, k: 1, got: false };
      gm.x = gm.lane; rowInfo.gem = gm; objs.push(gm);
    }
    rampCool = Math.max(0, rampCool - 1);
    var jumpedNow = false;
    if (jumpPlan) { rampPlan = null; rampCool = RAMP.cool; jumpedNow = true; }
    else if (!rowInfo.gem && kMin === 1 && pat === 'free' && rampCool <= 0 && zoneTypeAt(dist + (D_FAR - PLAYER_D)) !== 'tunnel' && rampHook !== '0' &&
             (rampHook === '1' || rand2() < (calm ? RAMP.calmChance : RAMP.chance))) {
      // rampa numa faixa livre desta fileira; a próxima fileira (fileira de salto) vai ter barreira nessa faixa. Sorteio separado, para não mexer na sequência das fileiras.
      var rl = open[Math.floor(rand2() * open.length)];
      var rp = { id: ++objSeq, type: 'ramp', lane: rl, x: rl, d: D_FAR, k: 1, used: false, veh: vi };
      rowInfo.ramp = rp; objs.push(rp);
      rampPlan = { lane: rl, obj: rp, row: rowInfo };
    }

    var lag = (D_FAR - PLAYER_D) / Math.max(vBase, 1) * (1 / kMin - 1);
    spawnTimer = (lerp(m.gapMax, m.gapMin, diff) + lag * 1.1) * (1 + WET_GAP * wet);
    if (rampPlan) { spawnTimer = RAMP.jumpGap; }                            // a fileira de salto vem logo depois da rampa
    else if (jumpedNow) { spawnTimer = Math.max(spawnTimer, RAMP.landGap); } // folga para o pouso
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
    var vi = vehIdxOf(level), portal = vi !== vehIdxOf(level - 1) ? vi : undefined;
    measureHud();
    banner = { text: 'Nível ' + level + ' · ' + st.name, sub: portal !== undefined ? 'Portal à frente: ' + VEH_NAME[pVeh] + ' vira ' + VEH_NAME[portal].toLowerCase() : stageHint(st), t: 2.6 };
    var msg = 'Nível ' + level + '. ' + st.name + '. ';
    if (portal !== undefined) { msg += 'Portal à frente: seu ' + VEH_NAME[pVeh].toLowerCase() + ' vira ' + VEH_NAME[portal].toLowerCase() + ' e o mapa muda para ' + WORLD_NAME[portal] + '. '; }
    if (st.rain && !prev.rain) { msg += 'Chuva à frente: a pista fica molhada e o veículo derrapa mais. As fileiras ganham mais espaço.'; }
    else if (!st.rain && prev.rain) { msg += 'A chuva passou. A pista está secando.'; }
    else if (st.light >= 0.9 && prev.light < 0.9) { msg += 'Faróis ligados.'; }
    else { msg += 'A pista ficou mais rápida.'; }
    announce(msg);
    sfx('level');
    addTrauma(0.15);
    objs.push({ type: 'gate', lane: MID, d: D_FAR, k: 1, done: false, portal: portal });
  }

  // Troca de veículo ao cruzar o portal: o jogador e o mapa mudam juntos (o mapa se mistura em ~1,7 s).
  function switchVehicle(idx) {
    if (idx === pVeh) { return; }
    pVeh = idx; worldPrev = worldCur; worldCur = idx; worldMix = 0; morphT = 1;
    skySet(idx);
    measureHud();
    banner = { text: VEH_NAME[idx] + ' · ' + WORLD_NAME[idx], sub: '', t: 2.8 };
    announce('Portal atravessado. Agora você é ' + (idx === 0 ? 'um carro' : idx === 1 ? 'um barco' : 'um jato') + ', no mapa ' + WORLD_NAME[idx] + '. ');
    sfx('morph');
    addTrauma(0.2);
    if (!reduced) { flash = 0.75; }
    stopAllLoops(); engineStart();
    updateHud(true);
  }

  // Salto de rampa: o veículo sobe por 0,9 s e passa por cima das barreiras da fileira de salto (as outras batidas continuam valendo; dá para trocar de faixa no ar).
  function startJump(o) {
    o.used = true; air = AIR_DUR; jumps++; airWas = true;
    score += 40; addNitro(8);
    pop('Salto +40', COLORS.amber);
    sfx('jump');
    addTrauma(0.08);
  }
  function overJump() {
    score += 60; addNitro(6); overs++;
    pop('Por cima! +60', COLORS.amber);
    sfx('pass');
  }
  function landJump() {
    airWas = false;
    sfx('land');
    addTrauma(0.1);
    car.heaveV -= 2.4; car.pitchV += 1.1; // o pouso comprime a suspensão e balança o nariz
    burst(xAt(px, PLAYER_D), yAt(PLAYER_D), pVeh === 1 ? '#bfe4ff' : COLORS.amber, 10, 120);
  }

  function collectGem(o) {
    o.got = true; gemsGot++;
    combo = Math.min(COMBO.max, combo + 1); comboTimer = COMBO.window;
    maxCombo = Math.max(maxCombo, combo);
    var pts = POINTS.gem * combo;
    score += pts;
    addNitro(NITRO.gem);
    pop('Losango +' + pts + (combo > 1 ? ' x' + combo : ''), COLORS.amber);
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
    pop('Ultrapassou +' + pts + (otChain > 1 ? ' x' + otChain : ''), COLORS.mint);
    sfx('pass');
    addTrauma(0.12);
  }

  // uma mola amortecida (integração semi-implícita; passos curtos para não perder estabilidade com quadro lento)
  function springStep(key, vKey, target, w, z, dt) {
    car[vKey] += (w * w * (target - car[key]) - 2 * z * w * car[vKey]) * dt;
    car[key] += car[vKey] * dt;
  }
  function carPhysics(dt) {
    if (dt <= 0) { return; }
    dt = Math.min(dt, 1 / 30);
    var k = reduced ? 0.4 : calm ? 0.7 : 1;                       // efeitos reduzidos e modo calmo: mesma direção, menos amplitude
    var run = state === 'running' || state === 'crashing';
    var vel = run ? v : 0;
    // velocidade lateral de verdade (faixas por segundo), suavizada: é o que "empurra" a carroceria
    var lat = (px - car.pxPrev) / dt; car.pxPrev = px;
    car.latV += (lat - car.latV) * Math.min(1, dt * 28);
    var sp = clamp(vel / 12, 0, 1.3), sp2 = sp * sp;
    var vf = pVeh === 2 ? 1.7 : pVeh === 1 ? 1.25 : 1;           // barco e jato inclinam mais que o carro
    // aceleração longitudinal (nitro empurra, soltar o nitro e bater freiam)
    var a = run ? (vel - car.vPrev) / dt : 0; car.vPrev = vel;
    car.accel += (a - car.accel) * Math.min(1, dt * 12);
    // relevo debaixo do carro: inclinação da pista e curvatura vertical (crista alivia o peso, vale comprime)
    var grade = clamp((zAt(2.4) - zAt(1.2)) * 2.6, -1, 1);
    var crest = clamp(hillCurvAt(dist) / 1.4, -1, 1);
    // alvos
    var rollT = -clamp(car.latV * 0.024, -0.34, 0.34) * (1 + 0.15 * wet) * vf - curveNow * 0.22 * sp2 * vf;
    var yawT = clamp(car.latV * 0.05, -0.3, 0.3) + curveNow * 0.06;
    var pitchT = clamp(car.accel * 0.05, -1, 1) * 0.9 + grade * 1.2 * sp;
    var heaveT = -crest * 0.55 * sp - (air > 0 ? 0.2 : 0);
    if (!reduced && run && state === 'running') { heaveT += Math.sin(t * 43) * 0.045 * sp + Math.sin(t * 17.3) * 0.03 * sp; } // vibração do motor e da pista
    var n = dt > 1 / 45 ? 2 : 1, h = dt / n;
    for (var i = 0; i < n; i++) {
      springStep('roll', 'rollV', rollT * k, CAR_PH.rollW, CAR_PH.rollZ, h);
      springStep('yaw', 'yawV', yawT * k, CAR_PH.yawW, CAR_PH.yawZ, h);
      springStep('pitch', 'pitchV', pitchT * k, CAR_PH.pitchW, CAR_PH.pitchZ, h);
      springStep('heave', 'heaveV', heaveT * k, CAR_PH.heaveW, CAR_PH.heaveZ, h);
    }
    // marcas de borracha: fumaça atrás da roda de fora quando a troca de faixa é forte (só no carro, e não com efeitos reduzidos)
    car.skidT = Math.max(0, car.skidT - dt);
    if (!reduced && state === 'running' && pVeh === 0 && air <= 0 && Math.abs(car.latV) > 6.5 && car.skidT <= 0 && parts.length < 100) {
      var sc = laneW() * proj(PLAYER_D), side = car.latV > 0 ? -1 : 1;
      parts.push({ x: xAt(px, PLAYER_D) + side * sc * 0.27, y: yAt(PLAYER_D) - sc * 0.02, vx: -car.latV * sc * 0.05 + side * 14, vy: -26, life: 0.5, c: 'rgba(210,225,240,.5)', sz: 3 + sc * 0.05 });
      car.skidT = 0.045;
    }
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
    // veículo, mundo e trechos especiais mudam aos poucos
    morphT = Math.max(0, morphT - rdt * 1.4);
    worldMix = Math.min(1, worldMix + rdt / 1.7);
    tunnelAmt += (zoneEnv('tunnel', dist + 4) - tunnelAmt) * Math.min(1, rdt * 4);
    bridgeAmt += (zoneEnv('bridge', dist + 4) - bridgeAmt) * Math.min(1, rdt * 4);

    if (state === 'running') {
      t += dt;
      var newLevel = 1 + Math.floor(score / LEVEL_STEP);
      if (newLevel > level && !freezeLevel) { level = newLevel; levelUp(); }
      if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) { combo = 0; } }
      if (otTimer > 0) { otTimer -= dt; if (otTimer <= 0) { otChain = 0; } }
      if (nearCool > 0) { nearCool -= dt; }
      if (air > 0) { air -= dt; if (air <= 0) { air = 0; landJump(); } }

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
      if (pVeh === 1 && parts.length < 100 && Math.random() < rdt * (reduced ? 8 : 30)) { spray(); } // barco: esteira de água atrás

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
        if (o.type === 'car') { carAI(o, dt); }
        o.d -= v * o.k * dt;
        if (o.type === 'gem') {
          if (!o.got && prev > HIT_NEAR && o.d < HIT_FAR && Math.abs(o.lane - px) < HIT_W) { collectGem(o); }
        } else if (o.type === 'ramp') {
          if (!o.used && prev > HIT_NEAR && o.d < HIT_FAR && Math.abs(o.lane - px) < HIT_W) { startJump(o); }
        } else if (o.type === 'gate') {
          if (!o.done && o.d <= PLAYER_D) {
            o.done = true; gatesPassed++; addNitro(NITRO.gate);
            pop((o.portal !== undefined ? 'Portal' : 'Checkpoint') + ' +' + NITRO.gate + '% nitro', COLORS.mint); sfx('near');
            if (o.portal !== undefined) { switchVehicle(o.portal); }
          }
        } else {
          if (o.type === 'car' && !o.behind && o.d < OVERTAKE.behindD && o.d > HIT_FAR + 0.5 && Math.abs(o.x - px) < OVERTAKE.reach) { o.behind = true; }
          if (prev > HIT_NEAR && o.d < HIT_FAR) { // colisão varrida: não atravessa em quadro lento
            var gap = Math.abs(o.x - px);
            if (gap < o.minGap) { o.minGap = gap; }
            if (gap < HIT_W && !noHit) {
              if (o.jump && air > 0.05) { if (!o.over) { o.over = true; overJump(); } } // salto: passa por cima da fileira da rampa
              else { crash(); break; }
            }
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
      crashT = CRASH_TOTAL - crashTimer;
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
    carPhysics(rdt);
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

  // A batida não é o fim na hora: o veículo balança por uma fração de segundo (tela tremendo, faíscas) e então aparece o fim da corrida.
  // No Modo treino, a batida não encerra a corrida: dá um breve escudo e desconta 50 pontos.
  function crash() {
    if (practice) {
      if (t < practiceInvulnUntil) { return; }
      practiceInvulnUntil = t + 1.5;
      score = Math.max(0, score - 50);
      if (!reduced) { trauma = Math.max(trauma, 0.35); }
      pop('Modo treino · −50 pts', COLORS.amber);
      sfx('near');
      return;
    }
    stopAllLoops();
    releaseInputs(); boostAmt = 0; wasBoosting = false; air = 0; airWas = false;
    state = 'crashing';
    crashTimer = CRASH_TOTAL; crashT = 0;
    car.pitchV -= 3.2; car.rollV += (car.latV >= 0 ? -1 : 1) * 2.2; // a batida joga o nariz para baixo e a carroceria de lado
    var x = xAt(px, PLAYER_D), y = yAt(PLAYER_D);
    burst(x, y - 20, COLORS.coral, 36, 260);
    burst(x, y - 20, COLORS.mint, 18, 200);
    if (!reduced) { trauma = 1; flash = 1; hitStop = 0.12; }
    sfx('crash');
  }

  function endGame() {
    state = 'over';
    stopAllLoops();
    elEndTitle.textContent = 'Fim da corrida';
    var final = Math.floor(score);
    var isNew = !practice && final > best;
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

  function startGame() {
    if (gated) return;
    if (optsPanel) { optsPanel.open = false; }
    practiceInvulnUntil = 0;
    resetGame();
    state = 'running';
    hideAll();
    blurActive();
    setPauseButton();
    announce('A corrida começou. Setas ou A e D trocam de faixa. Shift segura o nitro.');
    unlockAudio(); sfx('start'); engineStart();
    window.setTimeout(function () { // o som pode ser bloqueado sem aviso (celular): diz na tela
      syncAudioStatus();
      if (sound && state === 'running' && (!actx || actx.state !== 'running')) { pop('Sem som? Pause e use Testar som', COLORS.coral); }
    }, 700);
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
    var st = stageOf(level), ph = st.name + ' · ' + VEH_NAME[pVeh];
    if (elPhase.textContent !== ph) { elPhase.textContent = ph; }
    elGems.textContent = String(gemsGot);
    elPhase.classList.toggle('is-wet', st.rain > 0);
    elNitro.textContent = String(Math.round(nitro));
    btnNitro.style.setProperty('--n', Math.round(nitro) + '%');
    btnNitro.classList.toggle('is-boost', boostAmt > 0.4);
    elCombo.hidden = combo < 2;
    if (combo >= 2) { elCombo.textContent = 'Combo x' + combo; }
  }

  /* ========== desenho ========== */
  function lamp() { return Math.max(clamp((light - 0.4) / 0.5, 0, 1), tunnelAmt * 0.9); } // faróis: apagados de dia, plenos à noite e dentro do túnel

  function draw() {
    updateCurve(); updateHill(); refreshRoad();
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
    drawBridgeWater();

    drawGrid();
    drawBelow(worldW(2));
    // cenário dos dois lados (cidade em caixas, ilhas, nuvens); some dentro do túnel
    // Rodada 8: a pista é pintada ANTES dos prédios. Antes era depois, e na curva a linha da pista (que está atrás) passava por cima da face de um prédio que está na frente.
    // Os prédios saem de longe para perto, e o que está mais perto cobre o que está atrás, como deve ser. Nenhum prédio chega a cobrir a pista na mesma distância (começam a 3,5 faixas do centro).
    var sa = 1 - tunnelAmt;
    drawTunnelBack();
    drawRoad();
    if (worldMix < 1) { drawSide(worldPrev, (1 - worldMix) * sa); }
    drawSide(worldCur, (worldMix < 1 ? worldMix : 1) * sa);
    drawBridge();
    drawFrames();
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

  function drawSkyWorld(set, ox, alpha) {
    var l = clamp(light, 0, 1);
    ctx.globalAlpha = alpha;
    if (l <= 0.5) {
      ctx.drawImage(set.day, ox, 0, W + 20, HY);
      if (l > 0.01) { ctx.globalAlpha = alpha * l * 2; ctx.drawImage(set.dusk, ox, 0, W + 20, HY); }
    } else {
      ctx.drawImage(set.dusk, ox, 0, W + 20, HY);
      ctx.globalAlpha = alpha * (l - 0.5) * 2; ctx.drawImage(set.night, ox, 0, W + 20, HY);
    }
    ctx.globalAlpha = 1;
  }
  function drawSky() {
    if (!bgs) return;
    var ox = -10 + (MID - px) * 4;
    if (worldMix < 1) { drawSkyWorld(skySet(worldPrev), ox, 1); drawSkyWorld(skySet(worldCur), ox, worldMix); }
    else { drawSkyWorld(skySet(worldCur), ox, 1); }
    if (rainAmt > 0.02) { // céu fechado: cinza-azulado por cima
      ctx.fillStyle = 'rgba(58,70,96,' + (0.5 * rainAmt).toFixed(3) + ')';
      ctx.fillRect(-10, 0, W + 20, HY);
    }
  }

  var bufA = new Float32Array(2 * (RD_N + 2)), bufB = new Float32Array(2 * (RD_N + 2));
  function gridRgb() {
    var a = GRID_RGB[worldPrev], b = GRID_RGB[worldCur], k = worldMix;
    var c = [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
    if (worldCur === 0 && bridgeAmt > 0.02) { c = [lerp(c[0], 150, bridgeAmt), lerp(c[1], 224, bridgeAmt), lerp(c[2], 255, bridgeAmt)]; } // sobre a água: ondas claras
    return Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]);
  }
  function drawGrid() {
    var rgb = gridRgb();
    // linhas horizontais do chão, correndo com a pista
    var off = dist % 1.6;
    var ga = (0.55 + 0.45 * light) * (1 - 0.8 * worldW(1) - 0.9 * worldW(2));
    ctx.lineWidth = 1.5;
    for (var n = 0; n < 24; n++) {
      var d = 1 + n * 1.6 - off;
      if (d < 1 || d > D_FAR) continue;
      var y = yAt(d);
      var a = 0.5 * ga * (1 - (d - 1) / D_FAR);
      ctx.strokeStyle = 'rgba(' + rgb + ',' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // linhas que fogem para o ponto de fuga, acompanhando as curvas (um traço só, todas juntas)
    if (ga < 0.03) { return; }
    ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.28 * ga).toFixed(3) + ')';
    ctx.beginPath();
    var kstep = lite ? 2 : 1;
    for (var k = -12; k <= 12; k += kstep) {
      roadPts(k, bufA);
      ctx.moveTo(bufA[0], bufA[1]); tracePts(bufA, 1, RD_N + 1);
    }
    ctx.stroke();
  }

  // Cidade sobre a ponte: a água aparece nos dois lados da pista
  function drawBridgeWater() {
    if (bridgeAmt < 0.02 || worldCur !== 0) { return; }
    var a = palArr(1, 'gndTop'), b = palArr(1, 'gndBot'), g = ctx.createLinearGradient(0, HY, 0, H);
    g.addColorStop(0, 'rgba(' + Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(a[2]) + ',' + bridgeAmt.toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + Math.round(b[0]) + ',' + Math.round(b[1]) + ',' + Math.round(b[2]) + ',' + bridgeAmt.toFixed(3) + ')');
    ctx.fillStyle = g; ctx.fillRect(-20, HY, W + 40, H - HY + 20);
  }

  function quad(x1, y1, x2, y2, x3, y3, x4, y4) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath();
  }

  function roadPath() { // contorno da pista: borda esquerda do horizonte até o carro, depois a direita de volta
    roadPts(-LANES / 2, bufA); roadPts(LANES / 2, bufB);
    ctx.beginPath(); ctx.moveTo(bufA[0], bufA[1]); tracePts(bufA, 1, RD_N + 1); tracePts(bufB, RD_N + 1, 1); ctx.lineTo(bufB[0], bufB[1]); ctx.closePath();
  }

  // A pista muda com o veículo: asfalto (carro), água (barco) e corredor de vidro sobre nuvens (jato). Na troca de portal as três camadas se misturam.
  function drawRoad() {
    var wA = worldW(0), wW = worldW(1), wS = worldW(2);
    if (wA > 0.02) { drawAsphalt(wA); }
    if (wW > 0.02) { drawWaterRoad(wW); }
    if (wS > 0.02) { drawSkyRoad(wS); }
  }
  function roadDashes(alphaFill, wobble, wid) {
    var lw = laneW(), off = dist % 2;
    ctx.fillStyle = alphaFill;
    for (var s = 0; s < 14; s++) {
      var d1 = 1 + s * 2 - off, d2 = d1 + 0.9;
      if (d2 < 1 || d1 > D_FAR) continue;
      d1 = Math.max(d1, 1);
      var c1 = cv(d1), c2 = cv(d2);
      for (var bi = 1; bi < LANES; bi++) {
        var b = bi - LANES / 2, wb1 = wobble ? Math.sin(dist * 2.2 + s * 1.7 + bi) * 0.05 : 0, wb2 = wobble ? Math.sin(dist * 2.2 + s * 1.7 + bi + 0.9) * 0.05 : 0;
        var w1 = wid * lw * proj(d1), w2 = wid * lw * proj(d2);
        var x1 = W / 2 + (b + c1 + wb1) * lw * proj(d1), x2 = W / 2 + (b + c2 + wb2) * lw * proj(d2);
        quad(x1 - w1, yAt(d1), x1 + w1, yAt(d1), x2 + w2, yAt(d2), x2 - w2, yAt(d2));
        ctx.fill();
      }
    }
  }
  function drawAsphalt(a) {
    var g = ctx.createLinearGradient(0, HY, 0, H), t1 = palArr(0, 'roadTop'), t2 = palArr(0, 'roadBot');
    g.addColorStop(0, 'rgb(' + Math.round(t1[0]) + ',' + Math.round(t1[1]) + ',' + Math.round(t1[2]) + ')');
    g.addColorStop(1, 'rgb(' + Math.round(t2[0]) + ',' + Math.round(t2[1]) + ',' + Math.round(t2[2]) + ')');
    ctx.globalAlpha = a;
    ctx.fillStyle = g;
    roadPath(); ctx.fill();

    // pista molhada: brilho de céu no asfalto, mais forte perto de quem dirige
    if (wet > 0.02) {
      var sg = ctx.createLinearGradient(0, HY, 0, H);
      sg.addColorStop(0, 'rgba(150,190,255,0)'); sg.addColorStop(1, 'rgba(150,190,255,' + (0.26 * wet).toFixed(3) + ')');
      ctx.fillStyle = sg;
      roadPath(); ctx.fill();
    }

    // bordas neon (esquentam para âmbar com o nitro): traço largo e fraco por baixo do traço forte
    ctx.strokeStyle = boostAmt > 0.4 ? COLORS.amber : COLORS.mint;
    roadPts(-LANES / 2, bufA); roadPts(LANES / 2, bufB);
    ctx.beginPath();
    ctx.moveTo(bufA[0], bufA[1]); tracePts(bufA, 1, RD_N + 1);
    ctx.moveTo(bufB[0], bufB[1]); tracePts(bufB, 1, RD_N + 1);
    ctx.globalAlpha = a * (0.18 + 0.12 * lamp()); ctx.lineWidth = 11; ctx.stroke();
    ctx.globalAlpha = a; ctx.lineWidth = 3; ctx.stroke();

    // faixas tracejadas que correm (uma por divisória entre faixas), seguindo a curva
    roadDashes('rgba(233,242,255,' + (0.85 + 0.15 * wet).toFixed(2) + ')', false, 0.035);
    ctx.globalAlpha = 1;
  }

  // Baía: o barco anda na ÁGUA. A pista vira um canal de água mais clara, com ondas que correm, espuma nas bordas e divisórias de espuma que ondulam.
  function drawWaterRoad(a) {
    var lw = laneW(), i;
    var t1 = palArr(1, 'roadTop'), t2 = palArr(1, 'roadBot'), g = ctx.createLinearGradient(0, HY, 0, H);
    g.addColorStop(0, 'rgba(' + Math.round(t1[0] * 1.15 + 14) + ',' + Math.round(t1[1] * 1.25 + 24) + ',' + Math.round(t1[2] * 1.2 + 24) + ',.62)');
    g.addColorStop(1, 'rgba(' + Math.round(t2[0] * 1.1 + 18) + ',' + Math.round(t2[1] * 1.3 + 30) + ',' + Math.round(t2[2] * 1.2 + 30) + ',.7)');
    ctx.globalAlpha = a; ctx.fillStyle = g; roadPath(); ctx.fill();
    // ondas e reflexos: traços curtos que correm com a pista, no canal e no mar aberto dos dois lados (um traço só por faixa de brilho)
    var STEP = 0.9, rows = lite ? 14 : 22, off = dist % STEP, base = Math.floor(dist / STEP), bright = 0.3 + 0.45 * (1 - light * 0.55);
    for (var pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass === 0 ? 'rgba(235,250,255,' + (0.5 * bright).toFixed(3) + ')' : 'rgba(150,215,240,' + (0.38 * bright).toFixed(3) + ')';
      ctx.lineWidth = pass === 0 ? 1.8 : 3;
      ctx.beginPath();
      for (var n = 0; n < rows; n++) {
        var d = 1.05 + n * STEP - off, id = base + n;
        if (d < 1.05 || d > D_FAR) { continue; }
        var fade = 1 - (d - 1) / D_FAR;
        if (fade < 0.12) { continue; }
        var yy = yAt(d), sc = lw * proj(d), cc = cv(d);
        for (i = 0; i < (lite ? 3 : 5); i++) {
          var rx = seeded(id * 3.7 + i * 11.3 + pass * 5.1) * 19 - 9.5, rl = 0.3 + seeded(id * 1.3 + i * 7.9) * 0.55;
          var cx = W / 2 + (rx + cc) * sc + (pass ? 0.12 * sc : 0);
          ctx.moveTo(cx - rl * sc * 0.5, yy); ctx.quadraticCurveTo(cx, yy - (pass ? 0.05 : 0.035) * sc, cx + rl * sc * 0.5, yy);
        }
      }
      ctx.globalAlpha = a * (pass === 0 ? 1 : 0.7); ctx.stroke();
    }
    ctx.globalAlpha = a;
    // bordas do canal: espuma branca larga e fraca por baixo, fio menta (a marca do jogo) por cima
    roadPts(-LANES / 2, bufA); roadPts(LANES / 2, bufB);
    ctx.beginPath(); ctx.moveTo(bufA[0], bufA[1]); tracePts(bufA, 1, RD_N + 1); ctx.moveTo(bufB[0], bufB[1]); tracePts(bufB, 1, RD_N + 1);
    ctx.strokeStyle = 'rgba(235,250,255,.55)'; ctx.lineWidth = 9; ctx.globalAlpha = a * 0.5; ctx.stroke();
    ctx.strokeStyle = boostAmt > 0.4 ? COLORS.amber : COLORS.mint; ctx.lineWidth = 2.2; ctx.globalAlpha = a * 0.85; ctx.stroke();
    // divisórias de espuma (macias e ondulando, não tinta de asfalto)
    ctx.globalAlpha = a;
    roadDashes('rgba(236,250,255,.26)', true, 0.03);
    ctx.globalAlpha = 1;
  }

  // Céu: o jato VOA. Por baixo da pista há nuvens e, entre elas, a cidade lá embaixo; a pista é um corredor de vidro com trilhos de luz.
  function drawBelow(a) {
    if (a < 0.02) { return; }
    var lw = laneW(), STEP = 1.7, rows = lite ? 12 : 19, off = dist % STEP, base = Math.floor(dist / STEP), n, i, nightK = clamp((light - 0.3) / 0.6, 0, 1);
    // cidade lá embaixo: quarteirões que correm com a pista (um traço só)
    ctx.globalAlpha = a;
    var bc = [Math.round(lerp(112, 56, light)), Math.round(lerp(134, 48, light)), Math.round(lerp(186, 112, light))];
    ctx.fillStyle = 'rgba(' + bc[0] + ',' + bc[1] + ',' + bc[2] + ',.5)';
    ctx.beginPath();
    var lit = [];
    for (n = 0; n < rows; n++) {
      var d = 1.1 + n * STEP - off, id = base + n;
      if (d < 2 || d > D_FAR - 0.5) { continue; } // bem perto de quem voa os quarteirões ficariam enormes: só a partir de 2
      var d2 = d + STEP * 0.62, sc = lw * proj(d), sc2 = lw * proj(d2), cc = cv(d), cc2 = cv(d2), y1 = yAt(d), y2 = yAt(d2);
      for (i = -7; i <= 7; i++) {
        var rr = seeded(id * 5.3 + i * 3.1);
        if (rr < 0.45 || (Math.abs(i) < 3 && rr < 0.8)) { continue; }
        var x0 = i * 1.8, x1 = x0 + 1.15;
        ctx.moveTo(W / 2 + (x0 + cc) * sc, y1); ctx.lineTo(W / 2 + (x1 + cc) * sc, y1); ctx.lineTo(W / 2 + (x1 + cc2) * sc2, y2); ctx.lineTo(W / 2 + (x0 + cc2) * sc2, y2); ctx.closePath();
        if (nightK > 0.1 && rr > 0.7) { lit.push(W / 2 + (x0 + 0.5 + cc) * sc, y1 - (y1 - y2) * 0.4, Math.max(1.2, sc * 0.07)); }
      }
    }
    ctx.fill();
    if (lit.length) { ctx.fillStyle = 'rgba(255,214,120,' + (0.8 * nightK).toFixed(3) + ')'; ctx.beginPath(); for (i = 0; i < lit.length; i += 3) { ctx.rect(lit[i], lit[i + 1], lit[i + 2] * 1.6, lit[i + 2]); } ctx.fill(); }
    // nuvens por cima da cidade: três elipses por nuvem, duas passadas (sombra azulada e topo claro)
    var CS = 2.3, crow = lite ? 7 : 11, coff = dist % CS, cbase = Math.floor(dist / CS);
    var topC = 'rgba(' + Math.round(lerp(255, 120, light)) + ',' + Math.round(lerp(255, 110, light)) + ',' + Math.round(lerp(255, 190, light)) + ',.9)', shC = 'rgba(' + Math.round(lerp(176, 52, light)) + ',' + Math.round(lerp(196, 48, light)) + ',' + Math.round(lerp(236, 110, light)) + ',.7)';
    for (var pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass === 0 ? shC : topC;
      ctx.beginPath();
      for (n = 0; n < crow; n++) {
        var dc = 1.2 + n * CS - coff, cid = cbase + n;
        if (dc < 2.6 || dc > D_FAR - 0.5) { continue; }
        var csc = lw * proj(dc), ccv = cv(dc), cy = yAt(dc);
        for (i = 0; i < 2; i++) {
          var cr = seeded(cid * 2.9 + i * 13.7);
          if (cr < 0.25) { continue; }
          var cx = W / 2 + ((seeded(cid * 4.1 + i * 3.3) * 2 - 1) * 8 + ccv) * csc, rw = (1.1 + cr * 1.8) * csc, dy = pass === 0 ? 0.04 * csc : 0;
          ctx.moveTo(cx + rw, cy + dy); ctx.ellipse(cx, cy + dy, rw, rw * 0.19, 0, 0, Math.PI * 2);
          ctx.moveTo(cx + rw * 0.5, cy + dy - rw * 0.08); ctx.ellipse(cx - rw * 0.28, cy + dy - rw * 0.08, rw * 0.55, rw * 0.16, 0, 0, Math.PI * 2);
          ctx.moveTo(cx + rw * 0.9, cy + dy - rw * 0.05); ctx.ellipse(cx + rw * 0.4, cy + dy - rw * 0.05, rw * 0.5, rw * 0.15, 0, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawSkyRoad(a) {
    var g = ctx.createLinearGradient(0, HY, 0, H), t1 = palArr(2, 'roadTop'), t2 = palArr(2, 'roadBot');
    g.addColorStop(0, 'rgba(' + Math.round(t1[0]) + ',' + Math.round(t1[1]) + ',' + Math.round(t1[2]) + ',.34)');
    g.addColorStop(1, 'rgba(' + Math.round(t2[0]) + ',' + Math.round(t2[1]) + ',' + Math.round(t2[2]) + ',.5)');
    ctx.globalAlpha = a; ctx.fillStyle = g; roadPath(); ctx.fill();
    // brilho de vidro: faixa clara no meio que corre
    var sh = ctx.createLinearGradient(0, HY, 0, H); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(255,255,255,' + (0.18 * (1 - light * 0.6)).toFixed(3) + ')');
    ctx.fillStyle = sh; roadPath(); ctx.fill();
    // trilhos de luz nas bordas
    roadPts(-LANES / 2, bufA); roadPts(LANES / 2, bufB);
    ctx.beginPath(); ctx.moveTo(bufA[0], bufA[1]); tracePts(bufA, 1, RD_N + 1); ctx.moveTo(bufB[0], bufB[1]); tracePts(bufB, 1, RD_N + 1);
    ctx.strokeStyle = boostAmt > 0.4 ? COLORS.amber : 'rgb(190,170,255)'; ctx.globalAlpha = a * 0.22; ctx.lineWidth = 12; ctx.stroke();
    ctx.globalAlpha = a * 0.95; ctx.lineWidth = 3; ctx.stroke();
    // marcas de luz da pista aérea: tracinhos finos e luminosos (não tinta)
    ctx.globalAlpha = a;
    roadDashes('rgba(236,244,255,.75)', false, 0.02);
    ctx.globalAlpha = 1;
  }

  /* ---------- cenário dos lados ----------
     Cidade "leve" em 3D: prédios são caixas (face da frente, face de lado e telhado) projetadas com a mesma perspectiva, curvas e subidas da pista, em
     fatias de 2,6 de profundidade, sempre as mesmas para a mesma distância (nada é sorteado a cada quadro). Janelas só nos mais próximos. Na Baía são
     ilhas e faróis; no Céu, nuvens e torres. Tudo plano, sem sombra nem brilho: o custo é de ~20 polígonos por lado. */
  var SC = [
    { f: [[96, 124, 164], [14, 24, 48]], s: [[66, 90, 128], [8, 15, 32]], r: [[132, 160, 198], [22, 36, 66]] },
    { f: [[70, 150, 120], [8, 26, 30]], s: [[44, 110, 92], [5, 17, 22]], r: [[112, 192, 152], [14, 36, 40]] },
    { f: [[205, 218, 245], [44, 46, 100]], s: [[160, 178, 222], [30, 30, 76]], r: [[238, 244, 255], [64, 66, 130]] }
  ];
  function scCol(w, key) {
    var p = SC[w][key];
    return 'rgb(' + Math.round(lerp(p[0][0], p[1][0], light)) + ',' + Math.round(lerp(p[0][1], p[1][1], light)) + ',' + Math.round(lerp(p[0][2], p[1][2], light)) + ')';
  }
  function box(sd, xin, wd, h, df, db, cf, cs, cr, win, seedK) {
    var xi = sd * xin, xo = sd * (xin + wd);
    var x1 = sxAt(xi, df), x2 = sxAt(xo, df), xb = sxAt(xi, db), xob = sxAt(xo, db);
    var yf0 = yAt(df), yfT = syAt(h, df), yb0 = yAt(db), ybT = syAt(h, db);
    // Rodada 8: só desenha a face que está DE FRENTE para a câmera. Na curva e no relevo a face da lateral podia ficar de costas e era pintada mesmo assim
    // (dava para ver "por dentro" do prédio). A face lateral aparece quando sua área na tela (fórmula do cadarço) tem o sinal oposto ao lado do prédio;
    // o telhado aparece quando a borda de trás está mais alta na tela que a da frente (câmera acima do telhado).
    var area = (x1 * yfT - x1 * yf0) + (x1 * ybT - xb * yfT) + (xb * yb0 - xb * ybT) + (xb * yf0 - x1 * yb0);
    if (sd * area < 0) { ctx.fillStyle = cs; ctx.beginPath(); ctx.moveTo(x1, yf0); ctx.lineTo(x1, yfT); ctx.lineTo(xb, ybT); ctx.lineTo(xb, yb0); ctx.closePath(); ctx.fill(); }
    if (ybT < yfT - 0.5) { ctx.fillStyle = cr; ctx.beginPath(); ctx.moveTo(x1, yfT); ctx.lineTo(x2, yfT); ctx.lineTo(xob, ybT); ctx.lineTo(xb, ybT); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = cf; ctx.beginPath(); ctx.moveTo(x1, yf0); ctx.lineTo(x2, yf0); ctx.lineTo(x2, yfT); ctx.lineTo(x1, yfT); ctx.closePath(); ctx.fill();
    if (win && df > 2.4 && df < 8.5 && !lite) { // sem janelas nos prédios mais próximos (ficavam enormes)
      var lit = clamp((light - 0.25) / 0.5, 0, 1), frac = 0.16 + 0.5 * lit, r, c;
      ctx.fillStyle = lit > 0.05 ? 'rgba(255,214,120,' + (0.4 + 0.5 * lit).toFixed(2) + ')' : 'rgba(255,255,255,.2)';
      var cols = Math.max(2, Math.floor(wd / 0.42)), rows = Math.min(14, Math.floor(h / 0.55));
      var xl = Math.min(x1, x2), fw = Math.abs(x2 - x1), fh = yf0 - yfT;
      ctx.beginPath();
      for (r = 0; r < rows; r++) {
        for (c = 0; c < cols; c++) {
          if (seeded(seedK * 3.1 + r * 11.7 + c * 5.3) > frac) { continue; }
          ctx.rect(xl + fw * (c + 0.28) / cols, yfT + fh * (r + 0.25) / rows, fw / cols * 0.44, fh / rows * 0.5);
        }
      }
      var lc = Math.max(2, Math.floor((db - df) / 0.6));
      for (r = 0; r < rows; r++) {
        for (c = 0; c < lc; c++) {
          if (seeded(seedK * 7.7 + r * 9.1 + c * 4.3) > frac) { continue; }
          var d0 = df + (db - df) * (c + 0.25) / lc, d1 = df + (db - df) * (c + 0.7) / lc;
          var ya = h * (r + 0.25) / rows, yb = h * (r + 0.75) / rows, xa = sxAt(xi, d0), xc = sxAt(xi, d1);
          ctx.moveTo(xa, syAt(ya, d0)); ctx.lineTo(xc, syAt(ya, d1)); ctx.lineTo(xc, syAt(yb, d1)); ctx.lineTo(xa, syAt(yb, d0)); ctx.closePath();
        }
      }
      ctx.fill();
    }
  }
  function mound(sd, xin, wd, h, df, col, hi) { // ilha: meia elipse
    var cxm = sxAt(sd * (xin + wd / 2), df), cy = yAt(df), p = proj(df) * laneW();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(cxm, cy, wd / 2 * p, h * p, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = hi; ctx.beginPath(); ctx.ellipse(cxm - sd * wd * 0.1 * p, cy, wd * 0.28 * p, h * 0.62 * p, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
  }
  function puff(sd, X, Y, R, df, col) { // nuvem: três elipses
    var cx0 = sxAt(sd * X, df), cy0 = syAt(Y, df), r = R * laneW() * proj(df);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(cx0, cy0, r * 1.3, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx0 + r * 0.7, cy0 - r * 0.12, r * 0.85, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx0 - r * 0.8, cy0 + r * 0.1, r * 0.8, r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
  }
  function cloudCol() {
    var a = light < 0.5 ? [255, 255, 255] : [255, 178, 160], b = light < 0.5 ? [255, 178, 160] : [60, 70, 124], k = light < 0.5 ? light * 2 : (light - 0.5) * 2;
    return 'rgb(' + Math.round(lerp(a[0], b[0], k)) + ',' + Math.round(lerp(a[1], b[1], k)) + ',' + Math.round(lerp(a[2], b[2], k)) + ')';
  }
  function drawSide(world, alpha) {
    if (alpha < 0.03) { return; }
    var SP = world === 1 ? 3.4 : 2.6;
    var jEnd = Math.floor((dist + (D_FAR - PLAYER_D)) / SP), jStart = Math.floor((dist - 0.5) / SP);
    var cf = scCol(world, 'f'), cs = scCol(world, 's'), cr = scCol(world, 'r'), cc = world === 2 ? cloudCol() : '';
    for (var j = jEnd; j >= jStart; j--) {
      var sj = j * SP, df = PLAYER_D + sj - dist;
      if (df > D_FAR + 0.5 || df < 0.8) { continue; }
      var env = 1 - Math.max(zoneEnv('bridge', sj), zoneEnv('tunnel', sj));
      // Rodada 8: nada de transparência. O fade por globalAlpha (no horizonte, nas pontes e túneis e na troca de mundo) deixava ver o fundo através dos
      // prédios, do farol e das torres. Agora tudo é opaco e some "afundando no chão": o fator abaixo (0 a 1) multiplica a ALTURA.
      var hs = alpha * env * clamp((D_FAR - df) / 4, 0, 1);
      if (hs < 0.03) { continue; }
      // morro à frente: o que está depois da crista e abaixo dela fica escondido (corte só quando há crista; em pista plana o corte nem existe)
      var cut = crestY(df), clipped = cut < yAt(df) - 1;
      if (clipped) { ctx.save(); ctx.beginPath(); ctx.rect(-40, -40, W + 80, cut + 40); ctx.clip(); }
      for (var sd = -1; sd <= 1; sd += 2) {
        var k0 = j * 2.31 + (sd + 1) * 5.17 + world * 13.7;
        var r1 = seeded(k0), r2 = seeded(k0 + 1.7), r3 = seeded(k0 + 3.3), r4 = seeded(k0 + 5.1);
        if (world === 0) {
          if (r1 < 0.1) { continue; }
          box(sd, 3.5 + r4 * 2.0, 1.0 + r3 * 1.5, (1.1 + r2 * r2 * 5.2 + r3 * 0.8) * hs, df, df + SP * 0.72, cf, cs, cr, true, k0);
        } else if (world === 1) {
          if (r1 < 0.4) { continue; }
          if (r1 > 0.9) { // farol: torre fina com a lâmpada acesa
            box(sd, 4.4 + r2 * 2, 0.5, 4.2 * hs, df, df + 0.5, cs, cs, cr, false, k0);
            var lx = sxAt(sd * (4.65 + r2 * 2), df), ly = syAt(4.3 * hs, df), lr = Math.max(2, 0.22 * laneW() * proj(df)) * hs;
            ctx.fillStyle = 'rgb(255,226,150)'; ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();
          } else {
            mound(sd, 3.6 + r2 * 2.5, 2.4 + r3 * 2.6, (0.5 + r3 * 0.8) * hs, df, cf, cr);
          }
        } else if (r1 < 0.55) {
          puff(sd, 3.4 + r2 * 5, -0.3 + r3 * 2.8, (1.1 + r4 * 1.4) * hs, df, cc);
        } else if (r1 > 0.8) {
          box(sd, 3.4 + r4 * 2, 0.9, (3 + r2 * 7) * hs, df, df + SP * 0.6, cf, cs, cr, true, k0);
        }
      }
      if (clipped) { ctx.restore(); }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- ponte (Cidade), arcos (Baía), anéis (Céu) e túnel ---------- */
  function railLine(X, Y, type, color, w) { // linha ao longo da pista, só onde o trecho é do tipo pedido
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath();
    var on = false;
    for (var i = 0; i <= RD_N; i++) {
      var d = rdD[i];
      if (zoneEnv(type, dist + d - PLAYER_D) < 0.5) { on = false; continue; }
      var x = sxAt(X, d), y = syAt(Y, d);
      if (on) { ctx.lineTo(x, y); } else { ctx.moveTo(x, y); on = true; }
    }
    ctx.stroke();
  }
  function drawBridge() { // Cidade: guarda-corpo, postes e cabos
    if (worldCur !== 0 || zoneForce === 'tunnel' || zoneForce === 'hills' || zoneForce === 'open') { return; }
    var sd, n, d, x;
    ctx.globalAlpha = 1;
    railLine(-2.75, 0.62, 'bridge', 'rgba(214,224,240,.85)', 2.4);
    railLine(2.75, 0.62, 'bridge', 'rgba(214,224,240,.85)', 2.4);
    railLine(-2.75, 0.3, 'bridge', 'rgba(214,224,240,.5)', 1.6);
    railLine(2.75, 0.3, 'bridge', 'rgba(214,224,240,.5)', 1.6);
    var off = dist % 1.6;
    ctx.strokeStyle = 'rgba(214,224,240,.7)';
    for (n = 0; n < 14; n++) {
      d = 1.15 + n * 1.6 - off;
      if (d < 1.15 || d > D_FAR || zoneEnv('bridge', dist + d - PLAYER_D) < 0.5) { continue; }
      ctx.lineWidth = Math.max(1, 0.05 * laneW() * proj(d));
      ctx.beginPath();
      for (sd = -1; sd <= 1; sd += 2) { x = sxAt(sd * 2.75, d); ctx.moveTo(x, yAt(d)); ctx.lineTo(x, syAt(0.62, d)); }
      ctx.stroke();
    }
    // pilares com cabos a cada 26 de distância
    for (var j = Math.floor((dist - 2) / 26); j <= Math.floor((dist + D_FAR) / 26); j++) {
      var s = j * 26 + 13, dp = PLAYER_D + s - dist;
      if (dp < 1.4 || dp > D_FAR - 1 || zoneEnv('bridge', s) < 0.6) { continue; }
      var wl = Math.max(1.5, 0.16 * laneW() * proj(dp));
      for (sd = -1; sd <= 1; sd += 2) {
        var px0 = sxAt(sd * 3.0, dp), yb = yAt(dp), yt = syAt(6.5, dp);
        ctx.strokeStyle = 'rgba(190,202,222,.95)'; ctx.lineWidth = wl;
        ctx.beginPath(); ctx.moveTo(px0, yb); ctx.lineTo(px0, yt); ctx.stroke();
        ctx.lineWidth = Math.max(1, wl * 0.45); ctx.strokeStyle = 'rgba(190,202,222,.55)';
        ctx.beginPath();
        [-5, -2.5, 2.5, 5].forEach(function (dd) { var dq = dp + dd; if (dq > 1.05 && dq < D_FAR) { ctx.moveTo(px0, yt); ctx.lineTo(sxAt(sd * 2.75, dq), syAt(0.62, dq)); } });
        ctx.stroke();
      }
    }
  }
  function drawFrames() { // quadros do túnel (todos os mundos), arcos (Baía) e anéis (Céu): "corredor" de quadros que passam por você
    var SPF = 7, jEnd = Math.floor((dist + D_FAR - PLAYER_D) / SPF), jStart = Math.floor((dist - 1) / SPF), any = false;
    for (var j = jEnd; j >= jStart; j--) {
      var s = j * SPF, d = PLAYER_D + s - dist;
      if (d < 1.05 || d > D_FAR) { continue; }
      var eT = zoneEnv('tunnel', s), eB = worldCur !== 0 ? zoneEnv('bridge', s) : 0, e = Math.max(eT, eB);
      if (e < 0.5) { continue; }
      any = true;
      var kind = eT >= eB ? 0 : (worldCur === 1 ? 1 : 2), a = clamp((D_FAR - d) / 5, 0, 1);
      var xl = sxAt(-2.9, d), xr = sxAt(2.9, d), y0 = yAt(d), yT = syAt(3.1, d), p = laneW() * proj(d), lw = Math.max(1.5, p * 0.13), rr = Math.min(p * 0.9, (xr - xl) / 3);
      ctx.globalAlpha = a;
      ctx.lineJoin = 'round';
      if (kind === 0) {
        ctx.beginPath(); ctx.moveTo(xl, y0); ctx.lineTo(xl, yT + rr); ctx.quadraticCurveTo(xl, yT, xl + rr, yT); ctx.lineTo(xr - rr, yT); ctx.quadraticCurveTo(xr, yT, xr, yT + rr); ctx.lineTo(xr, y0);
        ctx.strokeStyle = worldCur === 2 ? 'rgba(40,30,110,.95)' : 'rgba(5,44,66,.95)'; ctx.lineWidth = lw * 1.9; ctx.stroke();
        ctx.strokeStyle = worldCur === 2 ? 'rgba(186,170,255,.95)' : 'rgba(110,226,255,.95)'; ctx.lineWidth = Math.max(1, lw * 0.5); ctx.stroke();
      } else if (kind === 1) { // arco de aço sobre a água
        ctx.beginPath(); ctx.moveTo(xl, y0); ctx.lineTo(xl, yT); ctx.lineTo(xr, yT); ctx.lineTo(xr, y0);
        ctx.strokeStyle = 'rgba(30,44,66,.95)'; ctx.lineWidth = lw * 1.7; ctx.stroke();
        ctx.strokeStyle = 'rgba(200,214,236,.95)'; ctx.lineWidth = Math.max(1, lw * 0.6); ctx.stroke();
        ctx.fillStyle = 'rgb(255,226,150)'; ctx.beginPath(); ctx.arc((xl + xr) / 2, yT, Math.max(1.5, lw * 0.5), 0, Math.PI * 2); ctx.fill();
      } else { // anel de luz
        ctx.beginPath(); ctx.ellipse((xl + xr) / 2, (y0 + yT) / 2, (xr - xl) / 2 * 1.02, (y0 - yT) / 2 * 1.02, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(120,90,255,.35)'; ctx.lineWidth = lw * 2.4; ctx.stroke();
        ctx.strokeStyle = 'rgba(230,222,255,.95)'; ctx.lineWidth = Math.max(1, lw * 0.6); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    if (any || tunnelAmt > 0.2) { // faixas de luz ao longo das paredes do túnel
      var col = worldCur === 2 ? 'rgba(186,170,255,.8)' : 'rgba(110,226,255,.8)';
      railLine(-2.85, 2.5, 'tunnel', col, 2);
      railLine(2.85, 2.5, 'tunnel', col, 2);
    }
  }
  function drawTunnelBack() { // fundo do túnel: água (Cidade e Baía) ou tubo de energia (Céu), com peixes e bolhas
    if (tunnelAmt < 0.02) { return; }
    var sky = worldCur === 2, g = ctx.createLinearGradient(0, 0, 0, H);
    if (sky) { g.addColorStop(0, '#1b1458'); g.addColorStop(1, '#07051f'); }
    else { g.addColorStop(0, '#0a4a66'); g.addColorStop(0.55, '#05293d'); g.addColorStop(1, '#031826'); }
    ctx.globalAlpha = tunnelAmt * 0.97; ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.globalAlpha = 1;
    if (!sky && tunnelAmt > 0.3) { drawFish(); }
  }
  function drawFish() {
    var n = lite ? 4 : 8, i;
    for (i = 0; i < n; i++) {
      var sp = seeded(i + 800), side = i % 2 ? 1 : -1;
      var d = D_FAR - ((dist * (0.55 + 0.3 * sp) + i * 7.7) % 18.5);
      if (d < 1.6) { continue; }
      var X = 3.4 + seeded(i + 820) * 2.2, Y = 0.5 + seeded(i + 840) * 2.2, fx = sxAt(side * X, d), fy = syAt(Y, d), r = laneW() * proj(d) * 0.34;
      ctx.globalAlpha = tunnelAmt * clamp((D_FAR - d) / 4, 0, 1) * 0.8;
      ctx.fillStyle = 'rgb(176,232,255)';
      ctx.beginPath(); ctx.ellipse(fx, fy, r, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(fx - side * r * 0.8, fy); ctx.lineTo(fx - side * r * 1.55, fy - r * 0.45); ctx.lineTo(fx - side * r * 1.55, fy + r * 0.45); ctx.closePath(); ctx.fill();
    }
    if (!reduced) {
      ctx.strokeStyle = 'rgba(200,240,255,.7)'; ctx.lineWidth = 1.2;
      for (i = 0; i < (lite ? 5 : 12); i++) {
        var bd = D_FAR - ((dist * 0.9 + i * 3.1) % 18.5), bx = sxAt((i % 2 ? 1 : -1) * (3.2 + seeded(i + 860) * 2.5), bd), by = syAt(((t * 0.35 + seeded(i + 880)) % 1) * 3.2, bd);
        if (bd < 1.6) { continue; }
        ctx.globalAlpha = tunnelAmt * 0.6;
        ctx.beginPath(); ctx.arc(bx, by, Math.max(1.5, 0.07 * laneW() * proj(bd)), 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  // postes dos dois lados: o que mais dá sensação de velocidade. À noite as lâmpadas acendem. Cidade: postes de luz; Baía: boias-farol; Céu: faróis de luz.
  var POLE = [{ h: 1.35, rgb: '255,224,150', always: 0 }, { h: 0.5, rgb: '190,236,255', always: 0.75 }, { h: 2.2, rgb: '222,210,255', always: 0.8 }];
  function drawPoles() {
    if (tunnelAmt > 0.5) { return; }
    var lw = laneW(), side = LANES / 2 + 0.45, spacing = 3.2, ps = POLE[worldCur];
    var off = dist % spacing, lp = Math.max(lamp(), ps.always);
    var headColor = lp > 0.2 ? ps.rgb : '120,150,190';
    for (var n = 0; n < 8; n++) {
      var d = 1.15 + n * spacing - off;
      if (d < 1.15 || d > D_FAR) continue;
      var p = proj(d), yb = yAt(d), hp = lw * p * ps.h;
      var a = clamp((D_FAR - d) / 4, 0, 1) * (1 - tunnelAmt * 2) * (1 - worldW(2));
      if (a < 0.02) { continue; }
      for (var sd = -1; sd <= 1; sd += 2) {
        var x = W / 2 + (sd * side + cv(d)) * lw * p;
        ctx.globalAlpha = a;
        ctx.strokeStyle = 'rgb(' + Math.round(lerp(70, 28, light)) + ',' + Math.round(lerp(100, 46, light)) + ',' + Math.round(lerp(140, 78, light)) + ')';
        ctx.lineWidth = Math.max(1.5, 6 * p);
        ctx.beginPath(); ctx.moveTo(x, yb); ctx.lineTo(x, yb - hp); ctx.stroke();
        if (lp > 0.05) { // lâmpada acesa: halo (círculo grande e fraco, sem sombra: bem mais barato) e foco no asfalto
          var r = Math.max(2, 9 * p);
          ctx.fillStyle = 'rgb(' + ps.rgb + ')';
          ctx.globalAlpha = a * lp * 0.10;
          ctx.beginPath(); ctx.arc(x, yb - hp, r * 3.4, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = a * lp * 0.16;
          ctx.beginPath(); ctx.arc(x, yb - hp, r * 2.1, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = a * lp;
          ctx.fillStyle = 'rgb(' + headColor + ')';
          ctx.beginPath(); ctx.arc(x, yb - hp, r, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = a * lp * 0.16;
          ctx.fillStyle = 'rgb(' + ps.rgb + ')';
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
    var ra = rainAmt * (1 - tunnelAmt);
    if (ra < 0.02) return;
    var g = ctx.createLinearGradient(0, HY, 0, HY + (H - HY) * 0.4);
    g.addColorStop(0, 'rgba(110,128,160,' + (0.4 * ra).toFixed(3) + ')'); g.addColorStop(1, 'rgba(110,128,160,0)');
    ctx.fillStyle = g; ctx.fillRect(-20, HY, W + 40, (H - HY) * 0.4);
  }

  // rastros de velocidade saindo do ponto de fuga: aparecem com a velocidade e o nitro
  function drawSpeedLines() {
    if (reduced) return;
    var m = mode();
    var k = clamp((vBase - m.vMin) / (m.vMax - m.vMin), 0, 1) * 0.45 + boostAmt * 0.85;
    if (k < 0.12 || state === 'paused') return;
    var R = Math.sqrt(W * W + (H - HY) * (H - HY)), vx = xAt(MID, D_FAR), vy = yAt(D_FAR);
    ctx.lineWidth = 1.6;
    for (var i = 0; i < (lite ? 10 : 18); i++) {
      var ang = Math.PI * (0.04 + 0.92 * seeded(i + 11));
      var phase = (dist * 0.35 + i * 0.618034) % 1;
      var r0 = (0.18 + 0.82 * phase * phase) * R;
      var r1 = r0 + (0.03 + 0.12 * k) * R * phase;
      ctx.strokeStyle = 'rgba(233,242,255,' + (0.35 * k * phase).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(vx + Math.cos(ang) * r0, vy + Math.sin(ang) * r0);
      ctx.lineTo(vx + Math.cos(ang) * r1, vy + Math.sin(ang) * r1);
      ctx.stroke();
    }
  }

  // farol: feixe quente à frente do carro, só de noite. O feixe é um polígono feito de fatias de profundidade: cada fatia usa a mesma projeção
  // da pista (xAt, que inclui a curva), então ele acompanha o asfalto em vez de apontar reto. Dois cones: a luz baixa (larga, curta) e a luz
  // alta (estreita, mais longa). Desenhado antes dos objetos, que ficam por cima. ?beam=straight liga o feixe reto da rodada 3 (controle de teste).
  function beamX(lane, d) { return testBeamStraight ? W / 2 + (lane - MID) * laneW() * proj(d) : xAt(lane, d); }
  function beamCone(hw0, hw1, d0, d1, alpha, power) {
    var N = 12, i, t, d, hw, yA = yAt(d0), yB = yAt(d1);
    var g = ctx.createLinearGradient(0, yA, 0, yB);
    g.addColorStop(0, 'rgba(255,246,205,' + alpha.toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,246,205,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    for (i = 0; i <= N; i++) { t = i / N; d = d0 * Math.pow(d1 / d0, t); hw = hw0 + (hw1 - hw0) * Math.pow(t, power); ctx[i ? 'lineTo' : 'moveTo'](beamX(px - hw, d), yAt(d)); }
    for (i = N; i >= 0; i--) { t = i / N; d = d0 * Math.pow(d1 / d0, t); hw = hw0 + (hw1 - hw0) * Math.pow(t, power); ctx.lineTo(beamX(px + hw, d), yAt(d)); }
    ctx.closePath(); ctx.fill();
  }
  function drawHeadlight() {
    var lp = lamp();
    if (lp < 0.03 || state === 'over' || beamMode === 'off') return;
    var s = laneW() * proj(PLAYER_D), d0 = PLAYER_D + 0.25, y0 = yAt(d0);
    var a = 0.36 * lp * (1 + 0.25 * wet);
    beamCone(0.3, 1.25, d0, 9, a, 0.8);          // luz baixa
    beamCone(0.16, 0.5, d0, 17, a * 0.85, 0.9);  // luz alta
    var cx = beamX(px, d0);
    var pg = ctx.createRadialGradient(cx, y0, 0, cx, y0, s * 0.9);
    pg.addColorStop(0, 'rgba(255,246,205,' + (0.22 * lp).toFixed(3) + ')'); pg.addColorStop(1, 'rgba(255,246,205,0)');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.ellipse(cx, y0, s * 0.8, s * 0.22, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawRain() {
    var ra = rainAmt * (1 - tunnelAmt);
    if (ra < 0.02) return;
    var n = Math.round((reduced ? 22 : lite ? 36 : 70) * ra);
    var speed = reduced ? 0.55 : 1.15, slant = 0.16;
    ctx.strokeStyle = 'rgba(205,222,255,' + ((reduced ? 0.22 : 0.32) * ra).toFixed(3) + ')';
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
  function rrect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  /* ---------- veículos em 3D (rodada 6) ----------
     Cada veículo é uma malha 3D de verdade (polígonos com normais), montada em código e desenhada UMA vez num sprite: câmera atrás e um pouco acima
     (a tampa do porta-malas, o teto e as asas aparecem), luz fixa de cima e da esquerda, sombreamento por face com a paleta do veículo (escuro, tinta,
     claro), brilho especular, vidro com reflexo, pneus, lanternas acesas e sombra de contato. No jogo continua sendo um drawImage por veículo (o custo
     por quadro não muda); só o jogador ganha variações de giro (para ele "virar" ao trocar de faixa). Unidade "u" = 1% da largura do veículo.
     Eixos: x para a direita, y para cima, z para a frente (para longe de quem olha). */
  var V3 = (function () {
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function nrm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
    function hex(c) { var n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    function mixc(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
    function rgb(c, a) { return (a === undefined || a >= 1) ? 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')' : 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')'; }
    var LIGHT = nrm([-0.45, 0.85, -0.5]);            // de onde vem a luz (esquerda, em cima, atrás)
    var CAM_D = 760, CAM_H = 200, AIM = [0, 18, 70];   // câmera atrás do veículo, um pouco acima

    // cena: lista de faces {p: pontos, m: material, L: camada, out: dica de lado de fora}
    function Scene() { this.f = []; this.lines = []; this.layer = 2; }
    Scene.prototype.face = function (pts, m, out, o) { // out = direção para fora da face (sinal da normal)
      var q = o || {}; this.f.push({ p: pts, m: m, L: q.L === undefined ? this.layer : q.L, out: out || null, e: q.e || 0 });
    };
    function cenOf(pts) { var c = [0, 0, 0]; for (var i = 0; i < pts.length; i++) { c[0] += pts[i][0]; c[1] += pts[i][1]; c[2] += pts[i][2]; } return [c[0] / pts.length, c[1] / pts.length, c[2] / pts.length]; }
    // loft entre anéis de mesma quantidade de pontos; fecha o anel; centro da peça serve de "lado de fora"
    Scene.prototype.loft = function (rings, m, o) {
      var c = [0, 0, 0], n = 0, i, j;
      for (i = 0; i < rings.length; i++) { for (j = 0; j < rings[i].length; j++) { c[0] += rings[i][j][0]; c[1] += rings[i][j][1]; c[2] += rings[i][j][2]; n++; } }
      c = [c[0] / n, c[1] / n, c[2] / n];
      var q = o || {};
      for (i = 0; i < rings.length - 1; i++) {
        var a = rings[i], b = rings[i + 1], N = a.length;
        for (j = 0; j < N; j++) {
          var j2 = (j + 1) % N, mm = (typeof m === 'function') ? m(i, j) : m;
          if (mm) { var qp = [a[j], a[j2], b[j2], b[j]]; this.face(qp, mm, sub(cenOf(qp), c), q); }
        }
      }
    };
    Scene.prototype.cap = function (ring, m, dirZ, o) { this.face(ring, m, [0, 0, dirZ], o); };
    Scene.prototype.box = function (x0, x1, y0, y1, z0, z1, m, o) {
      var c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], q = o || {}, f = this;
      function F(pts) { f.face(pts, m, sub(cenOf(pts), c), q); }
      F([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]]); F([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]);
      F([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]); F([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]);
      F([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]]); F([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]);
    };
    // anel arredondado (retângulo com cantos) no plano xy, na profundidade z
    function rr(hw, y0, y1, r, z, segs, cx) {
      var pts = [], k, a, c0 = cx || 0;
      var cs = [[c0 + hw - r, y0 + r, -Math.PI / 2], [c0 + hw - r, y1 - r, 0], [c0 - hw + r, y1 - r, Math.PI / 2], [c0 - hw + r, y0 + r, Math.PI]];
      for (var i = 0; i < 4; i++) { for (k = 0; k <= segs; k++) { a = cs[i][2] + (Math.PI / 2) * k / segs; pts.push([cs[i][0] + Math.cos(a) * r, cs[i][1] + Math.sin(a) * r, z]); } }
      return pts;
    }
    function ell(cx, cy, rx, ry, z, n) { var p = []; for (var i = 0; i < n; i++) { var a = Math.PI * 2 * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z]); } return p; }
    // cilindro com eixo em x (pneus) ou z (escapamentos, bocais)
    function cylX(s, xc, w, cy, cz, r, mTread, mCap, n) {
      var a = [], b = [], i;
      for (i = 0; i < n; i++) { var t = Math.PI * 2 * i / n; a.push([xc - w / 2, cy + Math.sin(t) * r, cz + Math.cos(t) * r]); b.push([xc + w / 2, cy + Math.sin(t) * r, cz + Math.cos(t) * r]); }
      s.loft([a, b], mTread);
      s.face(b.slice(), mCap, [1, 0, 0]); s.face(a.slice().reverse(), mCap, [-1, 0, 0]);
    }
    function cylZ(s, cx, cy, z0, z1, rx, ry, m, mCap, n) {
      var a = ell(cx, cy, rx, ry, z0, n), b = ell(cx, cy, rx, ry, z1, n);
      s.loft([a, b], m);
      if (mCap) { s.face(a.slice().reverse(), mCap, [0, 0, -1]); }
    }

    // materiais
    function paint(pal, o) { return { k: 'paint', pal: pal, g: o && o.g, sp: o && o.sp }; }
    function flat(c, o) { return { k: 'flat', c: hex(c), a: o && o.a, sp: o && o.sp, rim: o && o.rim }; }
    function glass() { return { k: 'glass' }; }
    function emit(c1, c2) { return { k: 'emit', c1: hex(c1), c2: hex(c2 || c1) }; }
    function rubber() { return { k: 'flat', c: hex('#0a0c10'), sp: 0.15 }; }

    // desenha a cena num sprite: devolve {c, ox, oy}. opts: u (px por unidade), yaw (rad), bounds (se só quiser medir), under(g, proj) desenho antes, over(g, proj) depois
    function project(P, cam) {
      var rx = P[0] - cam.C[0], ry = P[1] - cam.C[1], rz = P[2] - cam.C[2];
      var a = rx * cam.r[0] + ry * cam.r[1] + rz * cam.r[2], b = rx * cam.u[0] + ry * cam.u[1] + rz * cam.u[2], c = rx * cam.f[0] + ry * cam.f[1] + rz * cam.f[2];
      return [a * cam.F / c, -b * cam.F / c, c];
    }
    function makeCam(u) {
      var C = [0, CAM_H, -CAM_D], f = nrm(sub(AIM, C)), r = nrm(cross([0, 1, 0], f)), up = cross(f, r);
      return { C: C, f: f, r: r, u: up, F: CAM_D * u };
    }
    function yawPt(p, ang) {
      if (!ang) { return p; }
      var c = Math.cos(ang), s = Math.sin(ang), pz = 24;
      return [p[0] * c + (p[2] - pz) * s, p[1], -p[0] * s + (p[2] - pz) * c + pz];
    }
    function yawDir(n, ang) { if (!ang) { return n; } var c = Math.cos(ang), s = Math.sin(ang); return [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c]; }

    function prepare(scene, ang) {
      // gira, calcula normal, centro e profundidade de cada face
      var out = [];
      for (var i = 0; i < scene.f.length; i++) {
        var f = scene.f[i], P = f.p.map(function (p) { return yawPt(p, ang); });
        var n = nrm(cross(sub(P[1], P[0]), sub(P[2], P[0]))), cen = [0, 0, 0];
        for (var j = 0; j < P.length; j++) { cen[0] += P[j][0]; cen[1] += P[j][1]; cen[2] += P[j][2]; }
        cen = [cen[0] / P.length, cen[1] / P.length, cen[2] / P.length];
        if (f.out && dot(n, yawDir(f.out, ang)) < 0) { n = [-n[0], -n[1], -n[2]]; }
        out.push({ f: f, P: P, n: n, c: cen });
      }
      return out;
    }

    function shade(face, n, cen) {
      var lam = Math.max(0, dot(n, LIGHT));
      var top = Math.max(0, n[1]);
      var ao = 0.82 + 0.18 * Math.min(1, Math.max(0, (cen[1] - 8) / 36));      // mais escuro perto do chão
      return Math.min(1, (0.2 + 0.62 * lam + 0.22 * top) * ao);
    }

    function render(scene, opts) {
      var u = opts.u, cam = makeCam(u), ang = opts.yaw || 0;
      var faces = prepare(scene, ang), vis = [], i, j;
      var view = function (cen) { return nrm(sub(cam.C, cen)); };
      for (i = 0; i < faces.length; i++) {
        var q = faces[i];
        if (dot(q.n, view(q.c)) <= 0.001) { continue; }
        q.S = q.P.map(function (p) { return project(p, cam); });
        vis.push(q);
      }
      // anchor: pé do veículo (traseira, centro) em (0,0)
      var A = project([0, 0, 0], cam);
      var minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
      var bnd = opts.bnd || { l: 0, r: 0, t: 0, b: 0 };
      faces.forEach(function (q) { q.P.forEach(function (p) { var s = project(p, cam); minx = Math.min(minx, s[0] - A[0]); maxx = Math.max(maxx, s[0] - A[0]); miny = Math.min(miny, s[1] - A[1]); maxy = Math.max(maxy, s[1] - A[1]); }); });
      if (opts.measure) { return { minx: minx, maxx: maxx, miny: miny, maxy: maxy }; }
      var pad = opts.pad === undefined ? 14 : opts.pad;
      var L = Math.floor(Math.min(minx, bnd.minx === undefined ? minx : bnd.minx) - pad), R = Math.ceil(Math.max(maxx, bnd.maxx === undefined ? maxx : bnd.maxx) + pad);
      var T = Math.floor(Math.min(miny, bnd.miny === undefined ? miny : bnd.miny) - pad), B = Math.ceil(Math.max(maxy, bnd.maxy === undefined ? maxy : bnd.maxy) + pad);
      var cv = document.createElement('canvas'); cv.width = R - L; cv.height = B - T;
      var g = cv.getContext('2d');
      g.translate(-L, -T); g.translate(-A[0], -A[1]);
      g.lineJoin = 'round'; g.lineCap = 'round';
      var proj = function (p) { var s = project(yawPt(p, ang), cam); return [s[0], s[1]]; };
      if (opts.under) { opts.under(g, proj, u); }
      // ordem: camada, depois do mais longe para o mais perto
      vis.sort(function (a, b) { if (a.f.L !== b.f.L) { return a.f.L - b.f.L; } var da = 0, db = 0, k; for (k = 0; k < a.S.length; k++) { da += a.S[k][2]; } for (k = 0; k < b.S.length; k++) { db += b.S[k][2]; } return db / b.S.length - da / a.S.length; });
      for (i = 0; i < vis.length; i++) { paintFace(g, vis[i], u, ang); }
      if (opts.over) { opts.over(g, proj, u); }
      return { c: cv, ox: -L + -A[0] + A[0], oy: -T };
    }
    // (o desenho já foi deslocado por -A; o ponto (0,0) do sprite é o pé do veículo)

    function paintFace(g, q, u, ang) {
      var m = q.f.m, S = q.S, n = q.n, k = shade(q.f, n, q.c), i, col, fillStyle;
      g.beginPath(); g.moveTo(S[0][0], S[0][1]);
      for (i = 1; i < S.length; i++) { g.lineTo(S[i][0], S[i][1]); }
      g.closePath();
      var V = nrm(sub([0, 0, 0], q.c)); // só para o brilho: direção aproximada do olhar
      var H = nrm([LIGHT[0] + 0, LIGHT[1] + 0.2, LIGHT[2] - 1]);
      var spec = Math.pow(Math.max(0, dot(n, H)), 28);
      if (m.k === 'paint') {
        var pal = m.pal, lo = hex(pal.lo), bo = hex(pal.body), hi = hex(pal.hi);
        col = k < 0.5 ? mixc(lo, bo, k / 0.5) : mixc(bo, hi, (k - 0.5) / 0.5);
        fillStyle = rgb(col);
      } else if (m.k === 'flat') {
        col = mixc([m.c[0] * 0.45, m.c[1] * 0.45, m.c[2] * 0.45], m.c, Math.min(1, k * 1.3 + 0.1));
        fillStyle = rgb(col);
      } else if (m.k === 'glass') {
        var ys = 1e9, ye = -1e9; for (i = 0; i < S.length; i++) { ys = Math.min(ys, S[i][1]); ye = Math.max(ye, S[i][1]); }
        var gg = g.createLinearGradient(0, ys, 0, ye); gg.addColorStop(0, '#35567f'); gg.addColorStop(0.55, '#10213a'); gg.addColorStop(1, '#070d18');
        fillStyle = gg;
      } else { // emit
        var xs = 1e9, xe = -1e9; for (i = 0; i < S.length; i++) { xs = Math.min(xs, S[i][0]); xe = Math.max(xe, S[i][0]); }
        var eg = g.createLinearGradient(xs, 0, xe, 0); eg.addColorStop(0, rgb(m.c1)); eg.addColorStop(1, rgb(m.c2));
        fillStyle = eg;
      }
      g.fillStyle = fillStyle; g.fill();
      g.strokeStyle = (m.k === 'glass' || m.k === 'emit') ? 'rgba(0,0,0,.35)' : (fillStyle); g.lineWidth = m.k === 'emit' ? 0.4 * u : 0.9;
      g.stroke();
      if (m.k === 'glass') { // reflexo diagonal do céu
        g.save(); g.clip();
        var bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9; for (i = 0; i < S.length; i++) { bx0 = Math.min(bx0, S[i][0]); bx1 = Math.max(bx1, S[i][0]); by0 = Math.min(by0, S[i][1]); by1 = Math.max(by1, S[i][1]); }
        var w = bx1 - bx0, h = by1 - by0;
        g.fillStyle = 'rgba(190,225,255,.20)';
        g.beginPath(); g.moveTo(bx0 + w * 0.08, by1); g.lineTo(bx0 + w * 0.34, by1); g.lineTo(bx0 + w * 0.6, by0); g.lineTo(bx0 + w * 0.34, by0); g.closePath(); g.fill();
        g.fillStyle = 'rgba(190,225,255,.10)';
        g.beginPath(); g.moveTo(bx0 + w * 0.42, by1); g.lineTo(bx0 + w * 0.52, by1); g.lineTo(bx0 + w * 0.78, by0); g.lineTo(bx0 + w * 0.68, by0); g.closePath(); g.fill();
        g.restore();
        return;
      }
      if (spec > 0.04 && (m.k === 'paint' || m.sp)) {
        g.fillStyle = 'rgba(255,255,255,' + Math.min(0.55, spec * (m.sp || 0.7)).toFixed(3) + ')'; g.fill();
      }
      if (q.f.e) { g.strokeStyle = 'rgba(255,255,255,' + q.f.e + ')'; g.lineWidth = 0.7 * u; g.stroke(); }
    }

    return { Scene: Scene, render: render, rr: rr, ell: ell, cylX: cylX, cylZ: cylZ, paint: paint, flat: flat, glass: glass, emit: emit, rubber: rubber, hex: hex, rgb: rgb, mixc: mixc, project: project, makeCam: makeCam };
  }());

  // ---- malhas ----
  var CAR_KINDS = {
    //            comprimento, cintura, teto, meia-largura da base da cabine e do teto, traseira do porta-malas, rampa do vidro, teto reto, para-brisa
    sedan: { L: 222, sh: 31, roof: 57, bw: 38, tw: 28, zr: 34, sl: 40, rl: 62, fs: 44 },
    suv:   { L: 212, sh: 34, roof: 70, bw: 41, tw: 37, zr: 12, sl: 16, rl: 100, fs: 46 },
    sport: { L: 218, sh: 29, roof: 50, bw: 40, tw: 25, zr: 34, sl: 54, rl: 42, fs: 52 },
    hatch: { L: 196, sh: 31, roof: 60, bw: 39, tw: 32, zr: 8, sl: 38, rl: 74, fs: 40 }
  };
  function carScene(sp) {
    var K = CAR_KINDS[sp.kind], s = new V3.Scene(), pal = sp, hw = 49, L = K.L, sh = K.sh, y0 = 12;
    var body = V3.paint(pal), dark = V3.flat('#0a0e13', { sp: 0.25 }), glass = V3.glass(), tyre = V3.rubber(), rim = V3.flat('#9aa6b8', { sp: 0.9 });
    // pneus (camada 0): atrás e na frente, com o aro à vista na lateral quando o carro gira
    [-1, 1].forEach(function (sd) {
      V3.cylX(s, sd * 44, 13, 14.5, 36, 14.5, tyre, rim, 14);
      V3.cylX(s, sd * 44, 13, 14.5, L - 46, 14.5, tyre, rim, 14);
    });
    s.layer = 1;
    // carroceria inferior: anel arredondado, mais estreito no começo e no fim
    var rings = [
      V3.rr(hw * 0.93, y0 + 1, sh - 2.5, 7, 0, 5), V3.rr(hw * 0.99, y0, sh - 0.5, 8, 5, 5), V3.rr(hw, y0, sh, 9, 22, 5),
      V3.rr(hw, y0, sh, 9, L * 0.55, 5), V3.rr(hw * 0.97, y0 + 1, sh - 3, 9, L * 0.9, 5), V3.rr(hw * 0.88, y0 + 3, sh - 8, 9, L, 5)
    ];
    s.loft(rings, function (i, j) { return body; });
    s.cap(rings[0], body, -1);
    // faixa escura do para-choque e difusor
    s.layer = 4;
    var bz = -0.35;
    s.face([[-hw * 0.92, y0 + 0.5, bz], [hw * 0.92, y0 + 0.5, bz], [hw * 0.9, y0 + 5, bz], [-hw * 0.9, y0 + 5, bz]], dark, [0, 0, -50]);
    // cabine: trapézio que sobe do porta-malas ao teto e desce no para-brisa
    s.layer = 2;
    var zr = K.zr, zA = zr + K.sl, zB = zA + K.rl, zF = zB + K.fs, R = K.roof, bw = K.bw, tw = K.tw;
    function cab(z, h, hwTop) { return [[-bw, sh - 0.5, z], [-hwTop - 2.5, h - 3, z], [-hwTop, h, z], [hwTop, h, z], [hwTop + 2.5, h - 3, z], [bw, sh - 0.5, z]]; }
    var cr = [cab(zr, sh + 0.4, bw - 5), cab(zA, R, tw), cab(zB, R, tw), cab(zF, sh + 0.4, bw - 5)];
    s.loft(cr, function (i, j) { if (j === 5) { return null; } return (j === 2 ? (i === 0 ? glass : i === 1 ? body : glass) : body); });
    // moldura do vidro traseiro (um pouco para dentro) e terceira luz de freio
    s.layer = 3;
    var gi = 5;
    var rg = [[-bw + gi + 1, sh + 1.2, zr - 0.1], [-tw - 2 + 1.5, R - 4.4, zA - 0.1], [tw + 2 - 1.5, R - 4.4, zA - 0.1], [bw - gi - 1, sh + 1.2, zr - 0.1]];
    // projeta os pontos do vidro sobre o plano inclinado entre os anéis 0 e 1
    function onSlope(x, t) { return [x, sh + 0.4 + (R - (sh + 0.4)) * t + 0.15, zr + (zA - zr) * t - 0.15]; }
    s.face([onSlope(-(bw - 6.5), 0.1), onSlope(-(tw + 1), 0.88), onSlope((tw + 1), 0.88), onSlope((bw - 6.5), 0.1)], glass, [0, 0.5, -1], { L: 3 });
    s.face([[-8, sh + 2.4, zr - 0.5], [8, sh + 2.4, zr - 0.5], [8, sh + 4.2, zr - 0.5 + 1.3], [-8, sh + 4.2, zr - 0.5 + 1.3]], V3.emit('#ff5a6c', '#ff2b45'), [0, 0.5, -1], { L: 4 });
    // lanternas: faixas vermelhas nas pontas da traseira
    var tl = V3.emit('#ff6a7c', '#c2001f');
    [-1, 1].forEach(function (sd) {
      var x0 = sd * (hw - 1.6), x1 = sd * 22;
      s.face([[x0, sh - 11.5, bz - 0.1], [x1, sh - 10, bz - 0.1], [x1, sh - 4.8, bz - 0.1], [x0, sh - 4, bz - 0.1]], tl, [0, 0, -50], { L: 4 });
      s.face([[x0 - sd * 0.8, sh - 7.8, bz - 0.2], [x1 + sd * 2, sh - 7.2, bz - 0.2], [x1 + sd * 2, sh - 6.6, bz - 0.2], [x0 - sd * 0.8, sh - 7, bz - 0.2]], V3.emit('#ffd9de', '#ffd9de'), [0, 0, -50], { L: 4 });
    });
    // placa e escapamentos
    s.face([[-11, y0 + 5.2, bz - 0.15], [11, y0 + 5.2, bz - 0.15], [11, y0 + 13.8, bz - 0.15], [-11, y0 + 13.8, bz - 0.15]], V3.flat('#e8edf3', { sp: 0.2 }), [0, 0, -50], { L: 4 });
    [-1, 1].forEach(function (sd) {
      V3.cylZ(s, sd * 27, y0 - 1.2, -6, 0.5, 3.1, 2.3, V3.flat('#c8ced8', { sp: 0.8 }), V3.flat('#06080b'), 12);
      s.f[s.f.length - 1].L = 4; s.f[s.f.length - 2].L = 4;
    });
    // retrovisores
    [-1, 1].forEach(function (sd) { s.box(sd * (bw + 1.5), sd * (bw + 8), sh + 1, sh + 7, zr + 24, zr + 32, body, { L: 3 }); });
    // aerofólio do esportivo
    if (sp.kind === 'sport') {
      var wm = V3.flat('#0a0e13', { sp: 0.5 });
      [-1, 1].forEach(function (sd) { s.box(sd * 29 - 1.5, sd * 29 + 1.5, sh - 1, sh + 11, 4, 8, body, { L: 3 }); });
      s.box(-42, 42, sh + 10.5, sh + 13.5, 0, 16, wm, { L: 4 });
      s.layer = 4;
    }
    s.rimLines = (sp.rim) ? [[[-hw * 0.88, sh - 0.3, 0.2], [hw * 0.88, sh - 0.3, 0.2]], [[-tw + 6, R + 0.2, zA], [tw - 6, R + 0.2, zA]]] : null;
    s.rim = sp.rim || null;
    s.foot = { w: 110, z0: -4, z1: L, cz: L * 0.45 };
    return s;
  }

  function boatScene(sp) {
    var s = new V3.Scene(), pal = sp, hull = V3.paint(pal), deck = V3.flat('#cbd4e2', { sp: 0.4 }), dark = V3.flat('#11161d', { sp: 0.3 }), glass = V3.glass();
    var white = V3.flat('#f4f7fb', { sp: 0.5 });
    var Lh = 236, wl = 7;
    function hw(z) { return z < 40 ? 44 + z * 0.06 : z < 130 ? 46.4 - (z - 40) * 0.07 : 40 - (z - 130) * 0.35; }
    function sheer(z) { return 33 + z * 0.032; }
    var zs = [0, 24, 70, 120, 168, 206, 236], rings = zs.map(function (z) {
      var w = Math.max(3, hw(z)), top = sheer(z), taper = z > 170 ? 0.5 : 1;
      return [[-w * 0.62 * taper, wl, z], [-w * 0.93, 20, z], [-w, top - 5, z], [-w * 0.96, top, z], [w * 0.96, top, z], [w, top - 5, z], [w * 0.93, 20, z], [w * 0.62 * taper, wl, z]];
    });
    s.layer = 1;
    s.loft(rings, function (i, j) { return (j === 3) ? deck : (j >= 4 && j < 8 || j < 3) ? hull : null; });
    s.face(rings[0], hull, [0, 0, -1], { L: 1 });
    // faixa de proteção escura na linha da água e friso claro
    s.layer = 2;
    s.face([[-hw(0) * 0.64, wl, -0.2], [hw(0) * 0.64, wl, -0.2], [hw(0) * 0.96, 15, -0.2], [-hw(0) * 0.96, 15, -0.2]], V3.flat('#0b1626', { a: 0.6 }), [0, 0, -50], { L: 2 });
    s.face([[-hw(0) * 0.98, 24.5, -0.25], [hw(0) * 0.98, 24.5, -0.25], [hw(0) * 0.985, 26.2, -0.25], [-hw(0) * 0.985, 26.2, -0.25]], V3.flat('#ffffff', { sp: 0.1 }), [0, 0, -50], { L: 2 });
    // piso do convés, paredes por dentro e banco
    var fl = 24;
    s.layer = 2;
    s.face([[-hw(10) + 5, fl, 6], [hw(10) - 5, fl, 6], [hw(130) - 5, fl, 130], [-hw(130) + 5, fl, 130]], V3.flat('#2a3340', { sp: 0.2 }), [0, 100, 0], { L: 2 });
    [-1, 1].forEach(function (sd) {
      s.face([[sd * (hw(6) - 3), fl, 6], [sd * (hw(6) - 3), sheer(6) - 0.5, 6], [sd * (hw(130) - 3), sheer(130) - 0.5, 130], [sd * (hw(130) - 3), fl, 130]], V3.flat('#8a97ab', { sp: 0.3 }), [-sd * 100, 20, 0], { L: 2 });
    });
    s.box(-34, 34, fl, fl + 12, 24, 42, hull, { L: 3 });             // banco
    s.box(-34, 34, fl + 12, fl + 24, 40, 44, hull, { L: 3 });        // encosto
    // console e para-brisa
    s.box(-26, 26, fl, fl + 22, 76, 110, white, { L: 3 });
    s.box(-24, 24, fl + 22, fl + 24.5, 78, 108, dark, { L: 3 });
    var wsz = fl + 24.5;
    s.face([[-24, wsz, 80], [24, wsz, 80], [20, wsz + 22, 100], [-20, wsz + 22, 100]], glass, [0, 20, -80], { L: 4 });
    s.f[s.f.length - 1].inset = 0;
    // arco de segurança (T-top)
    [-1, 1].forEach(function (sd) { s.box(sd * 32 - 1.4, sd * 32 + 1.4, fl, fl + 46, 66, 69, V3.flat('#cfd8e6', { sp: 0.8 }), { L: 4 }); });
    s.box(-33, 33, fl + 45, fl + 48.4, 64, 70, V3.flat('#cfd8e6', { sp: 0.8 }), { L: 4 });
    // dois motores de popa, para fora do espelho de popa
    s.layer = 3;
    [-1, 1].forEach(function (sd) {
      var cx = sd * 22, mr = [V3.rr(4.6, 20, 44, 3.5, -22, 4, cx), V3.rr(6, 17, 47, 4, -18, 4, cx), V3.rr(6.4, 15, 48, 4, -8, 4, cx), V3.rr(6.4, 15, 48, 4, 4, 4, cx)];
      s.loft(mr, V3.flat('#161c25', { sp: 0.6 }), { L: 5 });
      s.face(mr[0], V3.flat('#161c25', { sp: 0.6 }), [0, 0, -1], { L: 5 });
      s.box(cx - 3, cx + 3, 6, 17, -14, -9, V3.flat('#0d1117'), { L: 5 });                // coluna do motor
      s.face([[cx - 4, 33, -22.4], [cx + 4, 33, -22.4], [cx + 4, 35, -22.4], [cx - 4, 35, -22.4]], V3.emit(pal.rim || '#8a97ab'), [0, 0, -50], { L: 6 });
      s.face([[sd * 43 - 2.5, sheer(0) - 4, -0.4], [sd * 43 + 2.5, sheer(0) - 4, -0.4], [sd * 43 + 2.5, sheer(0) - 0.8, -0.4], [sd * 43 - 2.5, sheer(0) - 0.8, -0.4]], V3.emit('#ff7a7a', '#ff3b52'), [0, 0, -50], { L: 5 });
    });
    s.rimLines = pal.rim ? [[[-hw(0) * 0.95, sheer(0), 0.2], [hw(0) * 0.95, sheer(0), 0.2]], [[-33, fl + 48.6, 64], [33, fl + 48.6, 64]]] : null;
    s.rim = pal.rim || null;
    s.foot = { w: 110, z0: -26, z1: 150, cz: 70, water: true };
    return s;
  }

  function jetScene(sp) {
    var s = new V3.Scene(), pal = sp, cy = 36, acc = sp.acc || '#ffc933';
    var body = V3.paint(pal), accM = V3.flat(acc, { sp: 0.6 }), glass = V3.glass(), dark = V3.flat('#0b0f15', { sp: 0.3 });
    var st = [[0, 10.5, 9.5], [28, 14.5, 13], [80, 16.5, 15], [140, 12, 11], [190, 5.5, 5], [214, 1.5, 1.5]];
    var rings = st.map(function (a) { return V3.ell(0, cy, a[1], a[2], a[0], 16); });
    s.layer = 2;
    s.loft(rings, body);
    s.face(rings[0], dark, [0, 0, -1], { L: 2 });
    // bocais: dois cilindros acesos
    [-1, 1].forEach(function (sd) {
      V3.cylZ(s, sd * 6.4, cy - 0.5, -9, 1, 5.6, 5.6, V3.flat('#1a212c', { sp: 0.9 }), V3.emit(pal.rim || '#ff9b3d', '#ffe9a6'), 14);
      s.f.forEach(function (f, i) { if (i >= s.f.length - 15) { f.L = 4; } });
    });
    // asas varridas (face de cima e borda de fuga), uma de cada lado
    [-1, 1].forEach(function (sd) {
      var wt = cy - 2.6, th = 2.6;
      var top = [[sd * 12, wt, 32], [sd * 70, wt - 1.5, 16], [sd * 72, wt - 1.5, 38], [sd * 14, wt, 108]];
      s.face(top, V3.paint(pal), [0, 100, 0], { L: 3 });
      s.face([[sd * 12, wt - th, 32], [sd * 70, wt - 1.5 - th, 16], [sd * 70, wt - 1.5, 16], [sd * 12, wt, 32]], V3.flat('#2c3442', { sp: 0.4 }), [0, 0, -100], { L: 3 });
      s.face([[sd * 70, wt - 1.5 - th, 16], [sd * 72, wt - 1.5 - th, 38], [sd * 72, wt - 1.5, 38], [sd * 70, wt - 1.5, 16]], accM, [sd * 100, 0, 0], { L: 3 });
      // tailplane (horizontal pequeno)
      var tt = cy + 1;
      s.face([[sd * 12, tt, 4], [sd * 38, tt - 0.5, 0], [sd * 40, tt - 0.5, 16], [sd * 12, tt, 30]], V3.paint(pal), [0, 100, 0], { L: 3 });
      s.face([[sd * 12, tt - 2, 4], [sd * 38, tt - 2.5, 0], [sd * 38, tt - 0.5, 0], [sd * 12, tt, 4]], V3.flat('#2c3442'), [0, 0, -100], { L: 3 });
    });
    // derivas verticais levemente abertas
    [-1, 1].forEach(function (sd) {
      var x0 = sd * 12, x1 = sd * 21, yb = cy + 7, yt = cy + 40, th = 2.2;
      var out = [sd * 100, 0, 0];
      s.face([[x0, yb, 6], [x1, yt, 36], [x1, yt, 60], [x0, yb, 74]], V3.paint(pal), out, { L: 4 });
      s.face([[x0 - sd * th, yb, 6], [x1 - sd * th, yt, 36], [x1 - sd * th, yt, 60], [x0 - sd * th, yb, 74]], V3.paint(pal), [-sd * 100, 0, 0], { L: 4 });
      s.face([[x0 - sd * th, yb, 6], [x1 - sd * th, yt, 36], [x1, yt, 36], [x0, yb, 6]], V3.flat('#2c3442', { sp: 0.4 }), [0, 0, -100], { L: 4 });
      s.face([[x0, yb + 2, 6.1], [x1 - sd * 0.7, yt - 12, 30], [x1 - sd * th - 0.7, yt - 12, 30.1], [x0 - sd * th, yb + 2, 6.2]], accM, [0, 0, -100], { L: 5 });
      s.face([[x1 - sd * th, yt, 36], [x1, yt, 36], [x1, yt, 60], [x1 - sd * th, yt, 60]], V3.flat('#cfd8e6', { sp: 0.6 }), [0, 100, 0], { L: 5 });
    });
    // cabine de vidro
    var cr = [V3.ell(0, cy + 8, 6.5, 5.5, 56, 12), V3.ell(0, cy + 10, 7.5, 7, 78, 12), V3.ell(0, cy + 9, 6.5, 6.5, 108, 12), V3.ell(0, cy + 6, 3, 3, 140, 12)];
    s.layer = 5;
    s.loft(cr, glass);
    s.rimLines = pal.rim ? [[[-70, cy - 4.2, 16], [-14, cy - 2.5, 30]], [[70, cy - 4.2, 16], [14, cy - 2.5, 30]]] : null;
    s.rim = pal.rim || null;
    s.foot = { w: 80, z0: 0, z1: 110, cz: 55, air: true };
    return s;
  }

  // rampa: cunha 3D com flancos, faixas de seta e luzes; Cidade (asfalto amarelo), Baía (flutuante) e Céu (placa de impulso)
  function rampScene(world) {
    var s = new V3.Scene(), W = 52, Lr = 56, Hh = 26, wt = 0.8;
    var top = world === 2 ? V3.flat('#7ee8ff', { sp: 0.7 }) : world === 1 ? V3.flat('#ffb347', { sp: 0.6 }) : V3.flat('#ffc933', { sp: 0.6 });
    var side = world === 2 ? V3.flat('#2a6fa0', { sp: 0.3 }) : world === 1 ? V3.flat('#c85a1a', { sp: 0.3 }) : V3.flat('#b87800', { sp: 0.3 });
    var dark = V3.flat('#1d1405');
    function yy(z) { return 1 + (Hh - 1) * (z / Lr); }
    s.layer = 2;
    // cunha vista por trás: borda baixa perto de quem olha, alta ao fundo; os flancos são chanfrados (visíveis) e o fundo é um paredão escuro
    s.face([[-W * wt, yy(0), 0], [W * wt, yy(0), 0], [W * wt * 0.92, yy(Lr), Lr], [-W * wt * 0.92, yy(Lr), Lr]], top, [0, 1, 0], { L: 3 });
    [-1, 1].forEach(function (sd) {
      s.face([[sd * W, 0.5, 0], [sd * W * wt, yy(0), 0], [sd * W * wt * 0.92, yy(Lr), Lr], [sd * W * 0.95, 0.5, Lr]], side, [sd, 0.6, 0], { L: 2 });
    });
    s.face([[-W * 0.95, 0.5, Lr], [W * 0.95, 0.5, Lr], [W * wt * 0.92, yy(Lr), Lr], [-W * wt * 0.92, yy(Lr), Lr]], dark, [0, 0, 1], { L: 1 });
    var ar = world === 2 ? V3.emit('#ffffff', '#c7f3ff') : V3.flat('#3b2600');
    for (var i = 0; i < 3; i++) {
      var z0 = 9 + i * 14, d = 0.35;
      s.face([[-22, yy(z0) + d, z0], [0, yy(z0 + 6) + d, z0 + 6], [22, yy(z0) + d, z0], [22, yy(z0 + 2.2) + d, z0 + 2.2], [0, yy(z0 + 8.4) + d, z0 + 8.4], [-22, yy(z0 + 2.2) + d, z0 + 2.2]], ar, [0, 1, 0], { L: 4 });
    }
    s.face([[-W * wt, 0.3, -1.4], [W * wt, 0.3, -1.4], [W * wt, yy(0) + 1.2, -0.3], [-W * wt, yy(0) + 1.2, -0.3]], V3.emit('#fff1b8', '#ffd24d'), [0, 0, -1], { L: 4 });
    s.foot = { w: 120, z0: -2, z1: Lr, cz: Lr / 2 };
    return s;
  }
  function barrierScene(world) {
    var s = new V3.Scene(), pal = { body: '#ff3d7f', hi: '#ff9cbd', lo: '#7a0f3d', edge: '#2b0b1c' };
    var coral = V3.paint(pal), dark = V3.flat('#2b0b1c', { sp: 0.2 }), light = V3.flat('#ffd7e4', { sp: 0.7 });
    s.layer = 2;
    if (world === 0) { // barreira de concreto listrada, com perfil trapezoidal
      var W = 62, Hh = 42, rings = [[[-W, 0, 0], [-W, 8, 0], [-W * 0.78, Hh, 4], [W * 0.78, Hh, 4], [W, 8, 0], [W, 0, 0]], [[-W, 0, 20], [-W, 8, 20], [-W * 0.78, Hh, 16], [W * 0.78, Hh, 16], [W, 8, 20], [W, 0, 20]]];
      s.loft(rings, function (i, j) { return j === 5 ? null : (j === 2) ? coral : coral; });
      s.face(rings[0], coral, [0, 0, -1], { L: 2 });
      // listras diagonais claras na face de trás e luzes de aviso
      for (var i = -3; i <= 3; i++) {
        var x = i * 22; s.face([[x - 6, 6, -0.3], [x + 6, 6, -0.3], [x + 18, 40, 3.8], [x + 6, 40, 3.8]].map(function (p) { return [Math.max(-W * 0.98, Math.min(W * 0.98, p[0])), p[1], p[2]]; }), V3.flat('#2b0b1c', { sp: 0.1 }), [0, 0, -50], { L: 3 });
      }
      s.face([[-W * 0.8, Hh + 0.3, 4], [W * 0.8, Hh + 0.3, 4], [W * 0.8, Hh + 0.3, 16], [-W * 0.8, Hh + 0.3, 16]], V3.emit('#ff6b9a', '#ff3d7f'), [0, 100, 0], { L: 3 });
    } else if (world === 1) { // fileira de boias listradas ligadas por uma corda
      for (var b = 0; b < 4; b++) {
        var bx = -57 + b * 38, ringsB = [];
        // anel em xz (boia vista de lado): usa elipses horizontais
        [[3, 0.55], [14, 0.95], [28, 1], [40, 0.8], [48, 0.35]].forEach(function (p) {
          var ring = []; for (var a = 0; a < 12; a++) { var an = Math.PI * 2 * a / 12; ring.push([bx + Math.cos(an) * 15 * p[1], p[0], 10 + Math.sin(an) * 15 * p[1]]); }
          ringsB.push(ring);
        });
        s.loft(ringsB, function (i, j) { return (i % 2 === 0) ? coral : V3.flat('#ffe8ee', { sp: 0.7 }); });
        s.face(V3.ell(bx, 49, 5, 5, 10, 8).map(function (q) { return [q[0], 49, 10 + (q[1] - 49)]; }), V3.emit('#ffd7e4'), [0, 100, 0], { L: 4 });
      }
      s.box(-80, 80, 18, 21, 8, 12, V3.flat('#2b0b1c'), { L: 1 });
    } else { // painel de energia suspenso: placa translúcida com moldura brilhante e dois postes
      s.box(-80, -74, 0, 62, 0, 6, dark, { L: 1 }); s.box(74, 80, 0, 62, 0, 6, dark, { L: 1 });
      s.face([[-76, 6, 2], [76, 6, 2], [76, 58, 2], [-76, 58, 2]], V3.emit('#ff7aa3', '#ff3d7f'), [0, 0, -50], { L: 2 });
      s.face([[-70, 12, 1.5], [70, 12, 1.5], [70, 52, 1.5], [-70, 52, 1.5]], V3.flat('#5a0c2c', { a: 1 }), [0, 0, -50], { L: 3 });
      for (var r = 0; r < 6; r++) { var yy = 16 + r * 6.4; s.face([[-68, yy, 1.4], [68, yy, 1.4], [68, yy + 1.6, 1.4], [-68, yy + 1.6, 1.4]], V3.emit('#ff9cbd', '#ff3d7f'), [0, 0, -50], { L: 4 }); }
    }
    s.foot = { w: 140, z0: 0, z1: 22, cz: 10 };
    return s;
  }

  // monta o sprite de uma cena: sombra/espuma por baixo, malha 3D e brilho neon por cima
  function sprite3(scene, uPx, yaw, bnd, bake) {
    var foot = scene.foot, opts = {
      u: uPx, yaw: yaw, bnd: bnd, pad: 16,
      under: function (g, P, u) {
        var a = P([0, 0, foot.cz]), l = P([-foot.w / 2, 0, foot.cz]), r = P([foot.w / 2, 0, foot.cz]), f0 = P([0, 0, foot.z0]), f1 = P([0, 0, foot.z1]);
        var rx = Math.abs(r[0] - l[0]) / 2, ry = Math.max(Math.abs(f1[1] - f0[1]) / 2, 2);
        if (foot.water) { // espuma ao redor do casco e esteira atrás
          var fg = g.createRadialGradient(a[0], a[1], 0, a[0], a[1], rx * 1.25);
          fg.addColorStop(0, 'rgba(240,250,255,.9)'); fg.addColorStop(0.5, 'rgba(210,235,255,.42)'); fg.addColorStop(1, 'rgba(210,235,255,0)');
          g.fillStyle = fg; g.beginPath(); g.ellipse(a[0], a[1] + ry * 0.25, rx * 1.25, ry * 1.1, 0, 0, Math.PI * 2); g.fill();
        } else if (!foot.air) {
          var sg = g.createRadialGradient(a[0], a[1], 0, a[0], a[1], rx * 1.05);
          sg.addColorStop(0, 'rgba(0,0,0,.6)'); sg.addColorStop(0.7, 'rgba(0,0,0,.34)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = sg; g.beginPath(); g.ellipse(a[0], a[1], rx * 1.05, ry * 1.05, 0, 0, Math.PI * 2); g.fill();
        }
      },
      over: function (g, P, u) {
        if (scene.rimLines && scene.rim) {
          g.shadowColor = scene.rim; g.shadowBlur = 6 * u; g.strokeStyle = scene.rim; g.lineWidth = 1.1 * u;
          scene.rimLines.forEach(function (ln) { var a = P(ln[0]), b = P(ln[1]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); });
          g.shadowBlur = 0; g.shadowColor = 'transparent';
        }
      }
    };
    return V3.render(scene, opts);
  }
  function measure3(scene, uPx, yaws) {
    var b = { minx: 1e9, maxx: -1e9, miny: 1e9, maxy: -1e9 };
    yaws.forEach(function (y) { var m = V3.render(scene, { u: uPx, yaw: y, measure: true }); b.minx = Math.min(b.minx, m.minx); b.maxx = Math.max(b.maxx, m.maxx); b.miny = Math.min(b.miny, m.miny); b.maxy = Math.max(b.maxy, m.maxy); });
    return b;
  }
  var YAWS = [-0.3, -0.15, 0, 0.15, 0.3];
  function vehSprite(scene, uPx, yaws) {
    var bnd = measure3(scene, uPx, yaws), out = yaws.map(function (y) { return sprite3(scene, uPx, y, bnd); });
    return out.length === 1 ? out[0] : out;
  }

  function buildSprites() {
    var tB0 = performance.now(); // teste: mede quanto custa montar todos os sprites (window.__buildMs)
    buildSpritesNow(); window.__buildMs = +(performance.now() - tB0).toFixed(1);
  }
  function buildSpritesNow() {
    var S = SPR_S, P = SPR_PAD, cw = S * 0.62;
    sprites = { npc: [[], [], []], me: [], bar: [] };
    var uPx = cw / 100;
    // barreiras em 3D: Cidade (barreira de concreto listrada), Baía (fileira de boias) e Céu (painel de energia suspenso). O risco é o mesmo.
    sprites.bar = [0, 1, 2].map(function (w) { return vehSprite(barrierScene(w), uPx, [0]); });
    // tráfego: carros (4), barcos (3) e jatos (3), todos em 3D
    sprites.npc[0] = CAR_COLORS.map(function (cc) { return vehSprite(carScene(cc), uPx, [0]); });
    sprites.npc[1] = BOAT_COLORS.map(function (cc) { return vehSprite(boatScene(cc), uPx, [0]); });
    sprites.npc[2] = JET_COLORS.map(function (cc) { return vehSprite(jetScene(cc), uPx, [0]); });
    // o jogador, nos três veículos: cinco ângulos de giro (esquerda forte ... direita forte)
    sprites.me = [vehSprite(carScene(CAR_ME), uPx, YAWS), vehSprite(boatScene(BOAT_ME), uPx, YAWS), vehSprite(jetScene(JET_ME), uPx, YAWS)];
    // rampas em 3D, uma por mundo
    sprites.ramp = [0, 1, 2].map(function (w) { return vehSprite(rampScene(w), uPx, [0]); });
    var r = S * 0.2;
    sprites.gem = makeSprite(2 * r + 2 * P, 2.5 * r + 2 * P, P + r, P + r * 1.25, function (g) {
      gl(g, COLORS.amber, 16); g.fillStyle = COLORS.amber;
      g.beginPath(); g.moveTo(0, -r * 1.25); g.lineTo(r, 0); g.lineTo(0, r * 1.25); g.lineTo(-r, 0); g.closePath(); g.fill(); ngl(g);
      g.fillStyle = 'rgba(255,255,255,.7)';
      g.beginPath(); g.moveTo(0, -r * 0.75); g.lineTo(r * 0.32, 0); g.lineTo(0, r * 0.2); g.lineTo(-r * 0.32, 0); g.closePath(); g.fill();
    });
  }
  function blit(spr, cx, y, k) { ctx.drawImage(spr.c, cx - spr.ox * k, y - spr.oy * k, spr.c.width * k, spr.c.height * k); }

  // brilho das lanternas (aparece mais à noite e na chuva; um pouco sempre, porque lanterna é luz acesa)
  function tailGlow(cx, y, s, a) {
    if (a < 0.04 || lite) { return; }
    for (var sd = -1; sd <= 1; sd += 2) {
      var lx = cx + sd * s * 0.2232, ly = y - s * 0.1426, r = s * 0.17;
      var g = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
      g.addColorStop(0, 'rgba(255,50,80,' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,50,80,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // seta do carro que vai trocar de faixa: lanterna âmbar do lado do destino e uma seta ao lado do carro, piscando (2,5 vezes por segundo,
  // abaixo do limite de 3 clarões por segundo). Com movimento reduzido a seta fica acesa, sem piscar.
  function drawSignal(o, cx, y, s) {
    var c = o.chg, dir = c.dir;
    var on = reduced || (Math.floor(c.age / (NPC.blink / 2)) % 2 === 0);
    var lx = cx + dir * s * 0.255, ly = y - s * 0.15;
    if (on) {
      var hr = Math.max(9, s * 0.26), gr = ctx.createRadialGradient(lx, ly, 0, lx, ly, hr);
      gr.addColorStop(0, 'rgba(255,176,0,.8)'); gr.addColorStop(1, 'rgba(255,176,0,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(lx, ly, hr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = on ? '#ffb300' : '#5a3b00';
    ctx.beginPath(); ctx.ellipse(lx, ly, Math.max(2.2, s * 0.08), Math.max(1.4, s * 0.04), 0, 0, Math.PI * 2); ctx.fill();
    var ar = Math.max(8.5, s * 0.2), ax = cx + dir * (s * 0.36 + ar * 1.5), ay = y - s * 0.22;
    ctx.beginPath(); ctx.moveTo(ax + dir * ar, ay); ctx.lineTo(ax - dir * ar * 0.8, ay - ar); ctx.lineTo(ax - dir * ar * 0.8, ay + ar); ctx.closePath();
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1.5, ar * 0.35); ctx.strokeStyle = 'rgba(5,10,20,' + (on ? 0.9 : 0.5) + ')'; ctx.stroke();
    ctx.fillStyle = on ? '#ffb300' : 'rgba(255,179,0,.3)'; ctx.fill();
  }

  function drawObj(o) {
    if (o.d < 0.55) { return; }
    if (!sprites) { buildSprites(); }
    var p = proj(o.d), s = laneW() * p, k = s / SPR_S;
    var cx = xAt(o.type === 'gem' || o.type === 'bar' || o.type === 'ramp' ? o.lane : o.x, o.d), y = yAt(o.d);
    if (o.d > D_FAR - 1) { ctx.globalAlpha = clamp(D_FAR - o.d, 0, 1); }
    var lit = Math.max(lamp(), wet * 0.7), vi = o.veh | 0;

    if (o.type === 'gate') {
      drawGate(o, s, y);
    } else if (o.type === 'ramp') {
      drawFloorLight(cx, y, s * 0.7, 'rgba(255,201,51,A)', Math.max(lit, 0.5));
      blit(sprites.ramp[o.veh | 0], cx, y, k);
    } else if (o.type === 'bar') {
      var bl = vi === 2 ? s * 0.16 : 0;
      drawFloorLight(cx, y, s * 0.8, 'rgba(255,61,127,A)', lit);
      blit(sprites.bar[vi], cx, y - bl, k);
      if (wet > 0.1 || vi === 1) { reflect(cx, y, s * 0.78 * 0.8, s * 0.5, 'rgba(255,61,127,', vi === 1 ? 0.55 : wet); }
    } else if (o.type === 'car') {
      var look = [CAR_COLORS, BOAT_COLORS, JET_COLORS][vi], col = (o.col || 0) % look.length, cc = look[col];
      var lift = vi === 2 ? s * 0.2 + (reduced ? 0 : Math.sin(t * 3 + (o.id || 0)) * s * 0.012) : 0;
      drawFloorLight(cx, y, s * 0.8, 'rgba(' + cc.glow + ',A)', lit);
      if (vi === 2) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(cx, y, s * 0.4, s * 0.06, 0, 0, Math.PI * 2); ctx.fill(); }
      var yaw = 0;
      if (o.chg && o.chg.state === 'move') { yaw = o.chg.dir * (vi === 2 ? 0.2 : 0.1) * Math.sin(Math.PI * clamp(o.chg.t / NPC.move, 0, 1)); }
      if (yaw) { ctx.save(); ctx.translate(cx, y - lift); ctx.rotate(yaw); blit(sprites.npc[vi][col], 0, 0, k); ctx.restore(); }
      else { blit(sprites.npc[vi][col], cx, y - lift, k); }
      tailGlow(cx, y - lift, s, 0.16 + 0.34 * lit);
      if (wet > 0.1 || vi === 1) { reflect(cx, y, s * 0.62 * 0.7, s * 0.3, vi === 1 ? 'rgba(180,225,255,' : 'rgba(255,61,127,', vi === 1 ? 0.5 : wet); }
      if (o.chg) { drawSignal(o, cx, y - lift, s); }
    } else if (!o.got) {
      var bob = reduced ? 0 : Math.sin(t * 4 + o.lane) * s * 0.04;
      drawFloorLight(cx, y, s * 0.5, 'rgba(255,201,51,A)', lit);
      blit(sprites.gem, cx, y - s * 0.34 + bob, k);
    }
    ctx.globalAlpha = 1;
  }

  function reflect(cx, y, w, h, color, str) {
    var g = ctx.createLinearGradient(0, y, 0, y + h * 0.9);
    g.addColorStop(0, color + (0.3 * (str == null ? wet : str)).toFixed(3) + ')'); g.addColorStop(1, color + '0)');
    ctx.fillStyle = g; ctx.fillRect(cx - w / 2, y, w, h * 0.9);
  }

  // portal de checkpoint: um arco de luz sobre a pista inteira, sem nada que bata. Quando é de troca de veículo, é violeta e diz para qual.
  function drawGate(o, s, y) {
    var cx = xAt(MID, o.d), half = s * LANES / 2, hh = s * 1.15, portal = o.portal !== undefined;
    var col = portal ? '#c6b8ff' : (stageOf(level).rain ? '#8fc8ff' : COLORS.mint);
    var base = ctx.globalAlpha;
    if (portal) { ctx.globalAlpha = base * 0.13; ctx.fillStyle = col; ctx.fillRect(cx - half, y - hh, half * 2, hh); ctx.globalAlpha = base; }
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx - half, y); ctx.lineTo(cx - half, y - hh); ctx.lineTo(cx + half, y - hh); ctx.lineTo(cx + half, y);
    ctx.globalAlpha = base * 0.28; ctx.lineWidth = Math.max(5, s * 0.16); ctx.stroke(); // brilho: traço largo e fraco
    ctx.globalAlpha = base; ctx.lineWidth = Math.max(2, s * 0.06); ctx.stroke();
    ctx.globalAlpha = base * 0.45; ctx.lineWidth = Math.max(1, s * 0.025);
    for (var i = 1; i < 6; i++) { var yy = y - hh * i / 6; ctx.beginPath(); ctx.moveTo(cx - half, yy); ctx.lineTo(cx + half, yy); ctx.stroke(); }
    ctx.globalAlpha = base;
    if (portal && o.d < 12) { outlinedText('PORTAL: ' + VEH_NAME[o.portal].toUpperCase(), cx, y - hh - Math.max(10, s * 0.2), clamp(s * 0.26, 11, 30), col, base); ctx.globalAlpha = base; }
  }

  var FLAME = [{ x: 0.27, y: -0.055 }, { x: 0.17, y: -0.04 }, { x: 0.075, y: -0.17 }]; // chama do nitro: posição dos escapes, motores ou bocais
  function drawPlayer() {
    if (state === 'over') { return; }
    if (!sprites) { buildSprites(); }
    var p = proj(PLAYER_D), s = laneW() * p, vi = pVeh;
    var mk = morphT > 0 ? 1 + 0.16 * Math.sin(Math.PI * clamp(1 - morphT, 0, 1)) : 1, k = s / SPR_S * mk;
    var cx = xAt(px, PLAYER_D), y = yAt(PLAYER_D), crashing = state === 'crashing';
    var hover = vi === 2 ? s * 0.2 + (reduced ? 0 : Math.sin(t * 3.1) * s * 0.012) : vi === 1 && !reduced ? Math.sin(t * 3.6) * s * 0.014 : 0; // jato paira no ar; barco balança na água
    var jump = air > 0 ? Math.sin(Math.PI * clamp(1 - air / AIR_DUR, 0, 1)) * s * 0.55 : 0;
    // balanço vertical da suspensão (crista alivia, vale e pouso comprimem)
    var lift = hover + jump + car.heave * s * 0.05;
    // rodada 8: a inclinação vem das molas do carro (troca de faixa, curva, relevo, nitro), com peso e um pequeno ressalto ao voltar ao centro
    var tilt = clamp(car.roll, -0.5, 0.5);
    if (crashing) { tilt += Math.sin(crashT * 11) * 0.1 * Math.max(0, 1 - crashT * 0.6); }
    var sqY = 1 - 0.16 * clamp(car.pitch, -1.4, 1.4), sqDy = s * 0.08 * clamp(car.pitch, -1.4, 1.4); // arfagem: o nitro agacha a traseira, frear e bater afundam o nariz
    var hot = boostAmt > 0.4;

    // sombra no asfalto e brilho neon por baixo (a sombra do salto encolhe)
    var sk = 1 - 0.35 * clamp(lift / (s * 0.6), 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath(); ctx.ellipse(cx - curveNow * s * 0.03 - car.roll * s * 0.3, y, s * (0.36 + 0.03 * clamp(-car.heave, 0, 1)) * sk, s * 0.07 * sk, 0, 0, Math.PI * 2); ctx.fill(); // a sombra escorrega para o lado da inclinação e alarga quando a suspensão comprime
    var g0 = ctx.createRadialGradient(cx, y, 0, cx, y, s * 0.7);
    g0.addColorStop(0, hot ? 'rgba(255,201,51,.38)' : 'rgba(61,255,212,.32)');
    g0.addColorStop(1, hot ? 'rgba(255,201,51,0)' : 'rgba(61,255,212,0)');
    ctx.fillStyle = g0;
    ctx.beginPath(); ctx.ellipse(cx, y, s * 0.7 * sk, s * 0.2 * sk, 0, 0, Math.PI * 2); ctx.fill();

    if (vi === 1) { // água: três ondas que se abrem em volta do casco e uma esteira de espuma dos dois lados da popa
      var ox0 = cx - curveNow * s * 0.03, spd = 0.35 + 0.5 * clamp(v / 8, 0, 1.4) + 0.4 * boostAmt;
      for (var rk = 0; rk < 3; rk++) {
        var ph = reduced ? 0.25 + rk * 0.3 : ((t * spd + rk / 3) % 1);
        ctx.strokeStyle = 'rgba(235,250,255,' + (0.5 * (1 - ph)).toFixed(3) + ')'; ctx.lineWidth = Math.max(1.5, s * 0.02);
        ctx.beginPath(); ctx.ellipse(ox0, y + s * 0.02, s * (0.34 + 0.55 * ph), s * (0.05 + 0.1 * ph), 0, 0, Math.PI * 2); ctx.stroke();
      }
      var wk = ctx.createLinearGradient(0, y - s * 0.02, 0, y + s * 0.35);
      wk.addColorStop(0, 'rgba(240,252,255,.55)'); wk.addColorStop(1, 'rgba(240,252,255,0)');
      ctx.fillStyle = wk;
      for (var ws = -1; ws <= 1; ws += 2) { ctx.beginPath(); ctx.moveTo(ox0 + ws * s * 0.26, y - s * 0.02); ctx.lineTo(ox0 + ws * s * 0.62, y + s * 0.35); ctx.lineTo(ox0 + ws * s * 0.44, y + s * 0.35); ctx.lineTo(ox0 + ws * s * 0.14, y - s * 0.02); ctx.closePath(); ctx.fill(); }
    }
    ctx.save();
    ctx.translate(cx - curveNow * s * 0.03, y - lift + sqDy);
    ctx.rotate(tilt);
    ctx.scale(1, sqY);
    var w = s * 0.62, h = s * 0.3;

    // chama do nitro por trás: duas, uma em cada escape/motor/bocal (um triângulo grande e fraco por baixo do forte: brilho sem sombra)
    if (boostAmt > 0.15 && !crashing) {
      var fl = h * (0.5 + 0.9 * boostAmt) * (reduced ? 1 : 0.85 + 0.15 * Math.sin(shakeT * 3)), F = FLAME[vi];
      for (var sd = -1; sd <= 1; sd += 2) {
        var fx = sd * w * F.x, fy = s * F.y;
        ctx.fillStyle = 'rgba(255,201,51,.3)';
        ctx.beginPath(); ctx.moveTo(fx - w * 0.1, fy); ctx.lineTo(fx, fy + fl * 1.15); ctx.lineTo(fx + w * 0.1, fy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = COLORS.amber;
        ctx.beginPath(); ctx.moveTo(fx - w * 0.06, fy); ctx.lineTo(fx, fy + fl * 0.9); ctx.lineTo(fx + w * 0.06, fy); ctx.closePath(); ctx.fill();
      }
    }
    blit(sprites.me[vi][clamp(Math.round(car.yaw / 0.15) + 2, 0, 4)], 0, 0, k); // o nariz gira para onde o veículo está indo (mola do giro, não a diferença de faixa)
    ctx.restore();
    tailGlow(cx - curveNow * s * 0.03, y - lift, s, 0.2 + 0.4 * Math.max(lamp(), wet * 0.6) + 0.25 * boostAmt);
    if (morphT > 0) { // clarão da troca de veículo
      var mg = ctx.createRadialGradient(cx, y - lift - s * 0.15, 0, cx, y - lift - s * 0.15, s * 1.1);
      mg.addColorStop(0, 'rgba(236,230,255,' + (0.6 * morphT).toFixed(3) + ')'); mg.addColorStop(1, 'rgba(198,184,255,0)');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(cx, y - lift - s * 0.15, s * 1.1, 0, Math.PI * 2); ctx.fill();
    }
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

  // Avisos de pontos (losango, raspão, ultrapassagem, salto) ficam numa coluna pequena à esquerda, logo abaixo do placar, nunca no meio da tela.
  function drawPops() {
    popBoxes = [];
    if (!pops.length) { return; }
    var size = clamp(Math.min(W * 0.034, H * 0.045), 12, 19), x0 = Math.max(10, W * 0.012), y0 = hudBottom + 10 + size * 0.75, bh = size * 1.55, n = 0;
    ctx.font = '700 ' + size + 'px "Chakra Petch", system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (var i = pops.length - 1; i >= 0 && n < 3; i--, n++) { // o mais novo em cima
      var pp = pops[i], a = clamp(pp.life / 0.4, 0, 1), tw = ctx.measureText(pp.text).width, bw = tw + size * 1.1, yc = y0 + n * (bh + 4);
      ctx.globalAlpha = a * 0.78; ctx.fillStyle = 'rgba(5,10,20,.85)'; rrect(ctx, x0, yc - bh / 2, bw, bh, bh / 2); ctx.fill();
      ctx.globalAlpha = a; ctx.fillStyle = pp.c; ctx.fillText(pp.text, x0 + size * 0.55, yc);
      popBoxes.push({ x: Math.round(x0), y: Math.round(yc - bh / 2), w: Math.round(bw), h: Math.round(bh) });
    }
    ctx.globalAlpha = 1;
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
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* sem retenção do ponteiro */ }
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
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* sem retenção do ponteiro */ }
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

  // Nitro: mouse e dedo seguram (retenção do ponteiro: arrastar para fora não solta no meio).
  // Teclado: Enter ou Espaço no botão liga e desliga, para quem não consegue segurar.
  btnNitro.addEventListener('pointerdown', function (e) {
    noteTouch(e);
    e.preventDefault();
    if (state !== 'running') return;
    nitroPtr = true; nitroEmptyShown = nitro > 0 ? false : nitroEmptyShown;
    btnNitro.classList.add('is-down');
    try { btnNitro.setPointerCapture(e.pointerId); } catch (err) { /* sem retenção do ponteiro */ }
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
  /* Rodada 8 — limite real da tela cheia, sem erro silencioso. Onde existe a API (Android, computador, iPad), o pedido vem de um gesto e, se o navegador
     recusar, aparece um aviso na tela. No iPhone o Safari NÃO tem tela cheia para páginas (só vídeo): o jogo não finge; mostra como instalar na Tela de
     Início, onde o ícone abre o jogo sem a barra de endereço. Instalado (standalone/fullscreen) o palco já é a tela inteira. */
  var UA = navigator.userAgent || '';
  var isIPhone = /iPhone|iPod/.test(UA);
  var isIOS = /iPad|iPhone|iPod/.test(UA) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
  function isStandalone() {
    try {
      var mm = window.matchMedia ? window.matchMedia.bind(window) : null;
      return !!((mm && (mm('(display-mode: standalone)').matches || mm('(display-mode: fullscreen)').matches || mm('(display-mode: minimal-ui)').matches)) || window.navigator.standalone);
    } catch (e) { return false; }
  }
  var standalone = isStandalone();
  var fsNotaTimer = 0;
  function hideFsNote() {
    window.clearTimeout(fsNotaTimer);
    if (fsNota) { fsNota.hidden = true; }
  }
  function fsNote(msg) {
    if (!fsNota) { return; }
    if (fsNotaTxt) { fsNotaTxt.textContent = msg; } else { fsNota.textContent = msg; }
    fsNota.hidden = false;
    announce(msg);
    window.clearTimeout(fsNotaTimer);
    fsNotaTimer = window.setTimeout(hideFsNote, 7000);
  }
  if (fsNotaClose) { fsNotaClose.addEventListener('click', hideFsNote); }
  function fsWhyNot(recusou) {
    if (isIPhone) { return 'No iPhone o Safari não tem tela cheia para páginas. Toque em Compartilhar e em "Adicionar à Tela de Início": o ícone abre o jogo sem a barra de endereço.'; }
    if (recusou) { return 'O navegador recusou a tela cheia agora. Toque no botão de tela cheia de novo; se persistir, instale o jogo pelo menu do navegador.'; }
    return 'Este navegador não oferece tela cheia para esta página. Instale o jogo pelo menu do navegador para abrir sem a barra de endereço.';
  }
  function enterFs() {
    var rq = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!rq || document.fullscreenEnabled === false) { fsNote(fsWhyNot(false)); return; }
    try {
      var p = rq.call(root, { navigationUI: 'hide' });
      if (p && p.then) {
        p.then(function () {
          // Android: tenta travar deitado depois da tela cheia (iPhone ignora; por isso existe o aviso)
          try { if (touchMode && window.screen && screen.orientation && screen.orientation.lock) { screen.orientation.lock('landscape').catch(noop); } } catch (e1) { /* sem trava */ }
        }).catch(function () { fsNote(fsWhyNot(true)); });
      } else {
        window.setTimeout(function () { if (!fsActive()) { fsNote(fsWhyNot(true)); } }, 500); // versões antigas do webkit: sem promessa, confere depois
      }
    } catch (e) { fsNote(fsWhyNot(true)); }
  }
  function exitFs() {
    var ex = document.exitFullscreen || document.webkitExitFullscreen;
    try { if (ex) { var p = ex.call(document); if (p && p.catch) { p.catch(noop); } } } catch (e) { /* já saiu */ }
    try { if (window.screen && screen.orientation && screen.orientation.unlock) { screen.orientation.unlock(); } } catch (e2) { /* sem trava */ }
  }
  function toggleFs() { if (fsActive()) { exitFs(); } else if (standalone) { fsNote('O jogo já está aberto como app, ocupando a tela toda.'); } else { enterFs(); } }

  /* ---------- app instalável ---------- */
  var deferredInstall = null;
  function syncInstall() {
    root.classList.toggle('standalone', standalone);
    var txt = '';
    if (!standalone) {
      if (isIOS) { txt = 'Para jogar em tela cheia, instale: toque em Compartilhar e depois em "Adicionar à Tela de Início". O ícone abre o jogo sem a barra de endereço.'; }
      else if (touchMode) { txt = 'Para jogar em tela cheia, instale: no menu do navegador, escolha "Instalar app" (ou "Adicionar à tela inicial"). O ícone abre o jogo sem a barra de endereço.'; }
    }
    if (dicaInstalar) { dicaInstalar.textContent = txt; dicaInstalar.hidden = !txt; }
    if (btnInstalar) { btnInstalar.hidden = standalone || !deferredInstall; }
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredInstall = e; syncInstall(); });
  window.addEventListener('appinstalled', function () { deferredInstall = null; standalone = true; syncInstall(); syncLayout(); announce('Jogo instalado.'); });
  if (btnInstalar) {
    btnInstalar.addEventListener('click', function () {
      if (!deferredInstall) { return; }
      var ev = deferredInstall; deferredInstall = null; syncInstall();
      try {
        ev.prompt();
        if (ev.userChoice && ev.userChoice.then) { ev.userChoice.then(function (c) { if (c && c.outcome !== 'accepted') { announce('Instalação cancelada. Dá para instalar depois pelo menu do navegador.'); } }); }
      } catch (e) { fsNote('Não consegui abrir a instalação. Use o menu do navegador: Instalar app.'); }
    });
  }
  // modo offline depois de instalado (rede primeiro; ver sw.js). Falha de registro só avisa no console, o jogo segue igual.
  if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function (err) { if (window.console) { console.warn('Corrida Futurista: sem modo offline (' + (err && err.message) + ')'); } });
    });
  }
  btnFs.addEventListener('click', toggleFs);

  function syncLayout() {
    var iw = window.innerWidth, ih = window.innerHeight;
    var portrait = ih > iw, small = Math.min(iw, ih) < 620;
    var wantGate = touchMode && portrait && small && !portraitOverride;
    if (!portrait) { portraitOverride = false; }
    // modo app: tela cheia de verdade, celular deitado, ou "jogar em pé"
    var app = standalone || fsActive() || (touchMode && !portrait && ih <= 700) || (touchMode && portrait && small && portraitOverride);
    root.classList.toggle('touch', touchMode);
    root.classList.toggle('app', app);
    root.classList.toggle('gated', wantGate);
    var was = gated;
    gated = wantGate;
    gate.hidden = !gated;
    try { document.querySelector('.wrap').inert = gated; } catch (e0) { /* sem inert */ } // o jogo atrás do aviso não recebe foco
    if (gated && !was) {
      var wasActive = state === 'running' || state === 'countdown';
      if (wasActive) { pauseGame('rotate'); }
      if (gateMsg) {
        gateMsg.textContent = (wasActive || state === 'paused')
          ? 'A Corrida Futurista se joga deitado: direção à esquerda, nitro à direita. A corrida está pausada.'
          : 'A Corrida Futurista se joga deitado: direção à esquerda, nitro à direita.';
      }
      try { gate.focus({ preventScroll: true }); } catch (e) { /* sem foco */ } // foco no próprio aviso: Espaço/Enter não ativam o botão sem querer
      announce(wasActive ? 'Vire o celular para jogar deitado. A corrida está pausada.' : 'Vire o celular para jogar deitado.');
    } else if (!gated && was) {
      blurActive();
      if (state === 'paused') { try { btnResume.focus({ preventScroll: true }); } catch (e2) { /* sem foco */ } }
    }
    var fsOk = fsSupported();
    btnFs.hidden = standalone || (!fsOk && !touchMode); // no toque o botão fica mesmo sem suporte: ao tocar, explica o limite (iPhone) em vez de sumir
    syncInstall();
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
    if (optPractice) {
      optPractice.setAttribute('aria-pressed', String(practice));
      optPractice.textContent = 'Modo treino: ' + (practice ? 'ligado' : 'desligado');
    }
    optSound.setAttribute('aria-pressed', String(sound));
    optSound.textContent = 'Som: ' + (sound ? 'ligado' : 'desligado');
    optFx.setAttribute('aria-pressed', String(reduced));
    optFx.textContent = 'Efeitos reduzidos: ' + (reduced ? 'ligado' : 'desligado');
    btnMute.setAttribute('aria-pressed', String(!sound));
  }
  if (optPractice) {
    optPractice.addEventListener('click', function () {
      practice = !practice; store('corrida-neon-treino', practice ? '1' : '0'); syncOptions();
      announce('Modo treino ' + (practice ? 'ligado: bater não encerra a corrida e o recorde não é alterado.' : 'desligado.'));
    });
  }
  function toggleSound() {
    sound = !sound; store(K_SOUND, sound ? '1' : '0'); syncOptions();
    if (sound) { unlockAudio(); sfx('on'); if (state === 'running') { engineStart(); } } else { stopAllLoops(); }
    syncAudioStatus();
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
  optTest.addEventListener('click', testSound);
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
      car: { roll: +car.roll.toFixed(4), pitch: +car.pitch.toFixed(3), heave: +car.heave.toFixed(3), yaw: +car.yaw.toFixed(3), latV: +car.latV.toFixed(2), accel: +car.accel.toFixed(2), spriteIdx: clamp(Math.round(car.yaw / 0.15) + 2, 0, 4) },
      weather: { stage: st.name, light: +light.toFixed(2), rain: +rainAmt.toFixed(2), wet: +wet.toFixed(2), headlights: +lamp().toFixed(2) },
      layout: { app: root.classList.contains('app'), touch: touchMode, gated: gated, fullscreen: fsActive(), lite: lite, dpr: +DPR.toFixed(2), w: W, h: H },
      fx: { trauma: +trauma.toFixed(2), flash: +flash.toFixed(2) },
      road: { curve: +curveNow.toFixed(3), farShiftLanes: +cv(D_FAR).toFixed(2), npcChanges: npcStarted, rise10: +zAt(10).toFixed(3), riseFar: +zAt(D_FAR).toFixed(3) },
      vehicle: { id: VEH_NAME[pVeh], idx: pVeh, world: WORLD_NAME[worldCur], worldMix: +worldMix.toFixed(2), morph: +morphT.toFixed(2) },
      zone: { type: zoneTypeAt(dist + 3), tunnel: +tunnelAmt.toFixed(2), bridge: +bridgeAmt.toFixed(2), idx: zoneIdxOf(dist) },
      jump: { air: +air.toFixed(2), jumps: jumps, overs: overs }, gems: gemsGot, pops: popBoxes,
      objects: objs.map(function (o) {
        var r = { id: o.id || 0, type: o.type, jump: o.jump ? 1 : 0, lane: o.lane, d: +o.d.toFixed(2), k: +(o.k || 1).toFixed(3), veh: o.veh | 0, row: o.rowRef ? o.rowRef.id : 0 };
        if (o.type !== 'gate') { r.x = +o.x.toFixed(2); }
        if (o.chg) { r.chg = o.chg.state; r.to = o.chg.to; r.t = +o.chg.t.toFixed(2); r.sig = +o.chg.sig.toFixed(2); }
        return r;
      }),
      audio: { ctx: actx ? actx.state : 'none', engine: !!engine, rain: !!rainSnd, oscCreated: audioStats.created, oscEnded: audioStats.ended }
    });
  };
  window.__spriteSheet = function () { // teste: devolve os sprites (como imagem) para conferir o visual dos veículos
    if (!sprites) { buildSprites(); }
    var o = { me: sprites.me.map(function (a) { return a.map(function (q) { return q.c.toDataURL(); }); }), npc: sprites.npc.map(function (a) { return a.map(function (q) { return q.c.toDataURL(); }); }), bar: sprites.bar.map(function (q) { return q.c.toDataURL(); }), ramp: sprites.ramp.map(function (q) { return q.c.toDataURL(); }), anc: { me: sprites.me.map(function (a) { return a.map(function (q) { return [q.ox, q.oy]; }); }), npc: sprites.npc.map(function (a) { return a.map(function (q) { return [q.ox, q.oy]; }); }) } };
    return o;
  };
  window.advanceTime = function (ms) {
    manualClock = true; // a partir daqui só advanceTime() move o jogo
    var steps = Math.max(1, Math.round(ms / (1000 / 60)));
    for (var i = 0; i < steps; i++) { update(1 / 60); }
    draw();
    updateHud(true);
    return Promise.resolve();
  };

  // teste: mede o nível do som que sai do jogo (só existe com ?probe=1)
  window.__audioProbe = function () {
    if (!probeNode) { return null; }
    var buf = new Float32Array(probeNode.fftSize); probeNode.getFloatTimeDomainData(buf);
    var sum = 0, peak = 0;
    for (var i = 0; i < buf.length; i++) { sum += buf[i] * buf[i]; peak = Math.max(peak, Math.abs(buf[i])); }
    return { state: actx ? actx.state : 'none', rms: +Math.sqrt(sum / buf.length).toFixed(4), peak: +peak.toFixed(4) };
  };
  // teste: troca o modo do farol ('', 'straight' ou 'off') e redesenha o mesmo quadro (serve para isolar o feixe numa diferença de prints)
  window.__setBeam = function (m) { beamMode = m || ''; testBeamStraight = beamMode === 'straight'; draw(); };

  /* ========== início ========== */
  if (osReduced) { $('aviso-reduzir').hidden = false; }
  stage.classList.add('has-overlay'); // a tela inicial já começa por cima do jogo
  level = startLevel;
  (function () { var st0 = stageOf(level); light = st0.light; rainAmt = st0.rain; wet = rainAmt > 0.35 ? (rainAmt - 0.35) / 0.65 : 0; }());
  vBase = mode().vMin; v = vBase;
  syncOptions();
  syncAudioStatus();
  setPauseButton();
  syncLayout();
  updateHud(true);
  resize();
  window.requestAnimationFrame(frame);
}());
