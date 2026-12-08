/* Arena das Lendas — mini game de luta 1x1 em canvas. HTML, CSS e JS puros, sem imagens e sem biblioteca.
   Lutadores 100% originais: inspirados em arquétipos de filme e HQ, sem nome, rosto, uniforme ou arte de personagem protegido. */
(function () {
  'use strict';

  /* ========== constantes e utilidades ========== */
  var W = 960, H = 540, FLOOR = 470, WALL_L = 46, WALL_R = W - 46;
  var GRAV = 0.7;
  var ROUND_TIME = 60 * 60;            // 60 s a 60 passos por segundo
  var KEYS = ['l', 'r', 'u', 'd', 'lp', 'hp', 'sp', 'su', 'bl'];

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function noop() {}
  function $(id) { return document.getElementById(id); }

  // números do jogo vêm de um gerador com semente (mesma luta, mesmo resultado); efeitos visuais usam Math.random
  var seed = (Date.now() ^ 0x9e3779b9) >>> 0;
  function setSeed(s) { seed = (s >>> 0) || 1; }
  function rnd() {
    seed = (seed + 0x6D2B79F5) >>> 0;
    var t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function pr() { return Math.random(); }

  /* ========== golpes ==========
     s = início (frames até acertar), a = ativo, r = recuperação.
     x0..x1 = alcance à frente do centro do lutador; y0..y1 = altura acima do chão (px).
     d = dano, st = atordoamento, bs = atordoamento na defesa, pu = empurrão, hs = hitstop,
     g = energia ganha, kd = derruba, gb = quebra defesa. */
  function M(o) {
    var d = { s: 6, a: 3, r: 12, d: 4, x0: 10, x1: 90, y0: 50, y1: 130, st: 13, bs: 9, pu: 3, hs: 5, g: 1,
      kd: false, gb: false, pull: 0, anim: 'jab', tip: 'handF', trail: '#ffffff', snd: 'hitL', cost: 0, chain: null,
      fx: null, endOnLand: false, fly: false, sup: false, air: false };
    for (var k in o) { d[k] = o[k]; }
    return d;
  }

  /* ========== lutadores ==========
     spd = velocidade andando (px/passo), jump = impulso do pulo, gv = peso (gravidade relativa), h = altura do corpo, hw = meia largura.
     Cada um tem golpe leve, forte, especial e super próprios, com animação, som e efeito diferentes. */
  var FIGHTERS = [
    {
      id: 'aracnideo', name: 'Aracnídeo Urbano', arch: 'Herói acrobata de teia', style: 'Rápido e aéreo',
      hp: 92, spd: 4.0, jump: 17.2, gv: 1, h: 164, hw: 24, dash: { kind: 'leap', dist: 190, f: 14 }, cost: 30,
      look: { skin: '#f0c9a3', suit: '#e0502a', suit2: '#1c2230', accent: '#7ae8ff', hair: '#1c2230', head: 1.18, build: 0.86, legs: 1.0, arms: 1.05, deco: 'aracnideo' },
      stance: { drop: 16, t: 16, a1: 28, a2: 70, b1: 14, b2: 60, f1: 28, f2: -6, g1: -26, g2: -34 },
      light: M({ s: 3, a: 3, r: 7, d: 3, x1: 86, y0: 70, y1: 132, st: 11, bs: 7, pu: 2, hs: 3, g: 4, anim: 'jab', chain: ['lp', 'hp'], trail: '#ff6a73', snd: 'hitL' }),
      heavy: M({ s: 9, a: 4, r: 16, d: 8, x0: 20, x1: 126, y0: 50, y1: 122, st: 18, bs: 11, pu: 6, hs: 7, g: 7, anim: 'round', tip: 'footF', trail: '#ff6a73', snd: 'hitH' }),
      special: M({ name: 'Teia que puxa', s: 10, a: 1, r: 17, d: 0, cost: 30, anim: 'cast', snd: 'web',
        onFrame: function (f, n) { if (n === 10) { proj(f, { kind: 'web', dx: 56, y: 104, vx: 15, w: 46, h: 24, d: 5, st: 26, bs: 12, pu: 0, pull: 96, life: 52, hs: 5, g: 6, col: '#f4f7ff', snd: 'web' }); } } }),
      superm: M({ name: 'Chuva de teias', s: 18, a: 1, r: 26, d: 0, anim: 'cast', sup: true, snd: 'super',
        onFrame: function (f, n, o) {
          if (n >= 18 && n < 58 && (n - 18) % 8 === 0) {
            var i = (n - 18) / 8, off = [0, -64, 64, -32, 32][i];
            proj(f, { kind: 'webfall', abs: true, x: clamp(o.x + off, WALL_L + 20, WALL_R - 20), y: 520, vx: 0, vy: -11, w: 54, h: 70, d: 6, st: 34, bs: 14, pu: 0, life: 70, kd: i === 4, hs: 6, g: 4, col: '#f4f7ff', sup: true, snd: 'web', pull: 0 });
          }
        } }),
      ai: { ideal: 80, sp: [210, 640], su: [120, 600] },
      quote: 'Preso na minha teia. De novo.',
      voice: { wave: 'triangle', pitch: 360, hit: 520 }
    },
    {
      id: 'tirano', name: 'Capitão Tirano', arch: 'Soldado supremo de capa', style: 'Lento e devastador',
      hp: 124, spd: 2.6, jump: 13.4, gv: 1.1, h: 192, hw: 33, dash: { kind: 'step', dist: 90, f: 12 }, cost: 35,
      look: { skin: '#e8b88e', suit: '#13265c', suit2: '#d4a017', accent: '#e6e8f2', hair: '#2a1b10', head: 1.0, build: 1.28, legs: 0.95, arms: 1.1, deco: 'tirano' },
      stance: { drop: 4, t: -3, a1: 78, a2: 168, b1: 70, b2: 160, f1: 14, f2: -4, g1: -12, g2: -14 },
      light: M({ s: 6, a: 3, r: 12, d: 7, x1: 106, y0: 90, y1: 160, st: 15, bs: 9, pu: 4, hs: 6, g: 6, anim: 'hook', trail: '#c8d4ff', snd: 'hitH' }),
      heavy: M({ s: 14, a: 5, r: 22, d: 16, x0: 20, x1: 124, y0: 60, y1: 170, st: 24, bs: 14, pu: 9, hs: 11, g: 9, kd: true, anim: 'axe', trail: '#c8d4ff', snd: 'hitXL' }),
      special: M({ name: 'Raio dos olhos', s: 17, a: 14, r: 16, d: 15, x0: 34, x1: 780, y0: 112, y1: 186, st: 22, bs: 12, pu: 8, hs: 8, g: 8, cost: 35, anim: 'beam', fx: 'beam', snd: 'beam', trail: null }),
      superm: M({ name: 'Voo rasante com raio', s: 20, a: 30, r: 20, d: 32, x0: 10, x1: 150, y0: 20, y1: 200, st: 30, bs: 16, pu: 12, hs: 12, g: 0, kd: true, anim: 'fly', fx: 'beam', fly: true, sup: true, snd: 'super', trail: null,
        onStart: function (f) { f.flyY = 0; },
        onFrame: function (f, n) { if (n >= 20 && n < 50) { f.vx = f.face * 15; f.flyY = Math.min(78, (f.flyY || 0) + 12); f.y = f.flyY; } else if (n >= 50) { f.vx *= 0.6; f.y = Math.max(0, f.y - 14); } } }),
      ai: { ideal: 92, sp: [190, 720], su: [120, 700] },
      quote: 'Obediência é a única saída.',
      voice: { wave: 'sawtooth', pitch: 110, hit: 180 }
    },
    {
      id: 'chefao', name: 'Chefão de Miami', arch: 'Gângster de terno claro', style: 'Atirador arrogante',
      hp: 100, spd: 3.0, jump: 14.4, gv: 1, h: 172, hw: 27, dash: { kind: 'step', dist: 120, f: 11 }, cost: 30,
      look: { skin: '#d9a47a', suit: '#f1ece0', suit2: '#c9a24a', accent: '#8a1020', hair: '#15110e', head: 1.05, build: 1.05, legs: 1.0, arms: 1.0, deco: 'chefao' },
      stance: { drop: 0, t: -5, a1: 24, a2: 40, b1: 10, b2: 20, f1: 10, f2: -4, g1: -10, g2: -12 },
      light: M({ s: 5, a: 3, r: 10, d: 4, x1: 94, y0: 80, y1: 140, st: 12, bs: 8, pu: 3, hs: 4, g: 5, anim: 'jab', trail: '#ffe9a8', snd: 'hitL' }),
      heavy: M({ s: 11, a: 4, r: 17, d: 9, x0: 20, x1: 134, y0: 20, y1: 90, st: 20, bs: 12, pu: 10, hs: 8, g: 7, anim: 'front', tip: 'footF', trail: '#ffe9a8', snd: 'hitH' }),
      special: M({ name: 'Rajada', s: 12, a: 1, r: 20, d: 0, cost: 30, anim: 'gun', snd: 'shot',
        onFrame: function (f, n) { if (n === 12 || n === 20 || n === 28) { proj(f, { kind: 'bullet', dx: 70, y: 112, vx: 17, w: 30, h: 12, d: 4, st: 10, bs: 6, pu: 2, life: 58, hs: 3, g: 3, col: '#ffe38a', snd: 'shot' }); } } }),
      superm: M({ name: 'Rajada longa', s: 14, a: 1, r: 26, d: 0, anim: 'gun', sup: true, snd: 'super',
        onFrame: function (f, n) {
          if (n >= 14 && n < 56) {
            f.vx = -f.face * 1.6;
            if ((n - 14) % 3 === 0) { var i = (n - 14) / 3; proj(f, { kind: 'bullet', dx: 70, y: 104 + ((i % 3) - 1) * 12, vx: 19, w: 32, h: 12, d: 3.4, st: 9, bs: 5, pu: 1.5, life: 60, kd: i === 13, hs: 2, g: 2, col: '#ffe38a', sup: true, snd: 'shot' }); }
          }
        } }),
      ai: { ideal: 120, sp: [150, 700], su: [100, 650] },
      quote: 'Negócios são negócios. Você perdeu.',
      voice: { wave: 'square', pitch: 150, hit: 240 }
    },
    {
      id: 'ninja', name: 'Ninja Sombrio', arch: 'Assassino das sombras', style: 'Furtivo e imprevisível',
      hp: 98, spd: 3.7, jump: 15.6, gv: 0.95, h: 148, hw: 22, dash: { kind: 'teleport', dist: 230, f: 10 }, cost: 30,
      look: { skin: '#caa07a', suit: '#15151f', suit2: '#3a3a52', accent: '#e8283c', hair: '#15151f', head: 1.0, build: 0.82, legs: 1.0, arms: 1.0, deco: 'ninja' },
      stance: { drop: 18, t: 10, a1: 48, a2: 96, b1: -10, b2: 36, f1: 30, f2: -4, g1: -30, g2: -36 },
      light: M({ s: 4, a: 3, r: 8, d: 4.4, x1: 90, y0: 60, y1: 116, st: 12, bs: 7, pu: 2, hs: 3, g: 5, anim: 'stab', trail: '#e8283c', snd: 'hitL' }),
      heavy: M({ s: 9, a: 4, r: 15, d: 9.5, x0: 10, x1: 122, y0: 70, y1: 136, st: 18, bs: 11, pu: 7, hs: 7, g: 7, anim: 'round', tip: 'footF', trail: '#9a9ab8', snd: 'hitH' }),
      special: M({ name: 'Lâminas giratórias', s: 9, a: 1, r: 18, d: 0, cost: 30, anim: 'throw', snd: 'blade',
        onFrame: function (f, n) {
          if (n === 9) { proj(f, { kind: 'blade', dx: 50, y: 70, vx: 11.5, w: 38, h: 38, d: 6.5, st: 14, bs: 8, pu: 3, life: 70, hs: 4, g: 4, col: '#cfd4ff', snd: 'blade' }); }
          if (n === 15) { proj(f, { kind: 'blade', dx: 50, y: 118, vx: 11.5, w: 38, h: 38, d: 6.5, st: 14, bs: 8, pu: 3, life: 70, hs: 4, g: 4, col: '#cfd4ff', snd: 'blade' }); }
        } }),
      superm: M({ name: 'Clones de sombra', s: 22, a: 1, r: 30, d: 0, anim: 'cast', sup: true, snd: 'super',
        onFrame: function (f, n, o) {
          var sp = [[22, -210], [32, 210], [42, -120]];
          for (var i = 0; i < 3; i++) {
            if (n === sp[i][0]) {
              var sx = clamp(o.x + sp[i][1], WALL_L + 10, WALL_R - 10), dir = o.x >= sx ? 1 : -1;
              proj(f, { kind: 'clone', abs: true, x: sx, y: 74, vx: 13 * dir, w: 50, h: 140, d: 11, st: 20, bs: 10, pu: 5, life: 60, kd: i === 2, hs: 7, g: 3, col: '#15151f', sup: true, snd: 'blade', face: dir });
            }
          }
        } }),
      ai: { ideal: 72, sp: [170, 560], su: [120, 520] },
      quote: 'Nem me viu chegar.',
      voice: { wave: 'sine', pitch: 520, hit: 640 }
    },
    {
      id: 'amazona', name: 'Amazona da Selva', arch: 'Guerreira lanceira da selva', style: 'Equilibrada, longo alcance',
      hp: 100, spd: 3.2, jump: 15.4, gv: 1, h: 170, hw: 25, dash: { kind: 'step', dist: 130, f: 11 }, cost: 30,
      look: { skin: '#b9774e', suit: '#1f7a45', suit2: '#e8b73a', accent: '#e8b73a', hair: '#2a160c', head: 1.06, build: 0.95, legs: 1.05, arms: 1.0, deco: 'amazona' },
      stance: { drop: 8, t: 8, a1: 56, a2: 78, b1: 40, b2: 66, f1: 26, f2: -4, g1: -22, g2: -26 },
      light: M({ s: 5, a: 3, r: 11, d: 4.6, x0: 20, x1: 130, y0: 70, y1: 126, st: 13, bs: 8, pu: 3, hs: 5, g: 5, anim: 'stab', trail: '#ffe08a', snd: 'hitL' }),
      heavy: M({ s: 11, a: 4, r: 18, d: 9, x0: 10, x1: 148, y0: 40, y1: 140, st: 20, bs: 12, pu: 8, hs: 8, g: 8, anim: 'slash', trail: '#ffe08a', snd: 'hitH' }),
      special: M({ name: 'Chicote de energia', s: 10, a: 3, r: 17, d: 7, x0: 30, x1: 262, y0: 56, y1: 126, st: 24, bs: 11, pu: 0, pull: 84, hs: 6, g: 7, cost: 30, anim: 'whip', fx: 'whip', snd: 'whip', trail: null }),
      superm: M({ name: 'Salto giratório', s: 10, a: 44, r: 14, d: 24, x0: -70, x1: 86, y0: -30, y1: 170, st: 30, bs: 16, pu: 8, hs: 10, g: 0, kd: true, anim: 'spin', endOnLand: true, sup: true, snd: 'super', trail: '#9dff9a',
        onStart: function (f) { f.shock = false; },
        onFrame: function (f, n) {
          if (n === 10) { f.vy = 21; f.vx = f.face * 5.2; }
          if (n > 14 && f.y <= 0 && !f.shock) { f.shock = true; proj(f, { kind: 'shock', abs: true, x: f.x, y: 20, vx: 0, w: 380, h: 44, d: 8, st: 24, bs: 10, pu: 8, life: 6, kd: true, hs: 8, g: 0, col: '#9dff9a', sup: true, snd: 'boom', ground: true }); }
        } }),
      ai: { ideal: 120, sp: [120, 260], su: [90, 500] },
      quote: 'A selva sempre vence.',
      voice: { wave: 'triangle', pitch: 280, hit: 380 }
    },
    {
      id: 'robo', name: 'Robô de Aço', arch: 'Máquina de guerra', style: 'Pesado e resistente',
      hp: 146, spd: 2.3, jump: 12.6, gv: 1.15, h: 188, hw: 35, dash: { kind: 'step', dist: 80, f: 13 }, cost: 40,
      look: { skin: '#9aa4b4', suit: '#5a6478', suit2: '#2a3040', accent: '#34d6ff', hair: '#2a3040', head: 0.92, build: 1.3, legs: 0.92, arms: 1.0, deco: 'robo' },
      stance: { drop: 2, t: 0, a1: 44, a2: 72, b1: 36, b2: 64, f1: 14, f2: -2, g1: -14, g2: -12 },
      light: M({ s: 8, a: 3, r: 15, d: 8, x1: 110, y0: 80, y1: 150, st: 18, bs: 10, pu: 4, hs: 7, g: 6, anim: 'hook', trail: '#9fb2d0', snd: 'hitH' }),
      heavy: M({ s: 15, a: 4, r: 24, d: 17, x0: 20, x1: 128, y0: 70, y1: 170, st: 26, bs: 14, pu: 10, hs: 12, g: 9, kd: true, anim: 'axe', trail: '#9fb2d0', snd: 'hitXL' }),
      special: M({ name: 'Míssil teleguiado', s: 14, a: 1, r: 24, d: 0, cost: 40, anim: 'cannon', snd: 'missile',
        onFrame: function (f, n) { if (n === 14) { proj(f, { kind: 'missile', dx: 64, y: 134, vx: 4.2, w: 60, h: 34, d: 14, st: 26, bs: 12, pu: 8, life: 170, hs: 8, g: 7, homing: true, kd: false, col: '#ff7a2a', snd: 'missile' }); } } }),
      superm: M({ name: 'Rajada do peito', s: 22, a: 1, r: 30, d: 0, anim: 'cannon', sup: true, snd: 'super',
        onFrame: function (f, n) {
          if (n >= 22 && n < 62 && (n - 22) % 5 === 0) { var i = (n - 22) / 5; proj(f, { kind: 'bolt', dx: 50, y: 128 + (i % 2) * 8, vx: 15, w: 34, h: 16, d: 5, st: 12, bs: 7, pu: 3, life: 60, kd: i === 7, hs: 3, g: 2, col: '#34d6ff', sup: true, snd: 'bolt' }); }
        } }),
      ai: { ideal: 98, sp: [230, 720], su: [140, 650] },
      quote: 'Análise concluída. Vitória confirmada.',
      voice: { wave: 'square', pitch: 90, hit: 130 }
    },
    {
      id: 'feiticeira', name: 'Feiticeira Rubra', arch: 'Maga carmesim flutuante', style: 'Controle à média distância',
      hp: 80, spd: 2.9, jump: 14.2, gv: 0.62, h: 168, hw: 24, dash: { kind: 'float', dist: 150, f: 15 }, cost: 35, hover: true,
      look: { skin: '#f0cfae', suit: '#a1122e', suit2: '#2a0a18', accent: '#ff5a7a', hair: '#7a0c1e', head: 1.1, build: 0.88, legs: 0.95, arms: 1.0, deco: 'feiticeira' },
      stance: { drop: 0, t: 2, a1: 72, a2: 108, b1: 60, b2: 100, f1: 6, f2: 22, g1: -8, g2: 14 },
      light: M({ s: 6, a: 3, r: 13, d: 4.4, x0: 30, x1: 170, y0: 90, y1: 160, st: 14, bs: 8, pu: 5, hs: 5, g: 5, anim: 'cast', fx: 'burst', trail: null, snd: 'hitMagic' }),
      heavy: M({ s: 13, a: 4, r: 22, d: 11, x0: 30, x1: 214, y0: 60, y1: 176, st: 24, bs: 13, pu: 10, hs: 9, g: 8, kd: true, anim: 'cast', fx: 'burst', trail: null, snd: 'hitMagic' }),
      special: M({ name: 'Onda carmesim', s: 14, a: 1, r: 24, d: 0, cost: 35, anim: 'cast', snd: 'wave',
        onFrame: function (f, n) { if (n === 14) { proj(f, { kind: 'wave', dx: 60, y: 90, vx: 7.4, w: 64, h: 150, d: 7.4, st: 26, bs: 20, pu: 15, gb: true, life: 78, hs: 7, g: 7, col: '#ff3d5a', snd: 'wave' }); } } }),
      superm: M({ name: 'Explosão rubra', s: 36, a: 5, r: 26, d: 30, x0: -250, x1: 250, y0: -30, y1: 300, st: 34, bs: 18, pu: 16, gb: true, hs: 14, g: 0, kd: true, anim: 'power', fx: 'nova', sup: true, snd: 'nova', trail: null }),
      ai: { ideal: 150, sp: [150, 620], su: [0, 230] },
      quote: 'O escarlate nunca perdoa.',
      voice: { wave: 'sine', pitch: 440, hit: 600 }
    },
    {
      id: 'cacadora', name: 'Caçadora Noturna', arch: 'Vigilante de adagas', style: 'Combos rápidos',
      hp: 84, spd: 4.3, jump: 16.2, gv: 1, h: 158, hw: 23, dash: { kind: 'step', dist: 170, f: 10 }, cost: 30,
      look: { skin: '#ddb090', suit: '#26202e', suit2: '#6a2a8c', accent: '#c9a6ff', hair: '#1a1220', head: 1.08, build: 0.84, legs: 1.04, arms: 1.0, deco: 'cacadora' },
      stance: { drop: 14, t: 12, a1: 44, a2: 118, b1: 26, b2: 110, f1: 30, f2: -6, g1: -28, g2: -32 },
      light: M({ s: 3, a: 2, r: 7, d: 3, x1: 76, y0: 64, y1: 124, st: 11, bs: 6, pu: 1.5, hs: 3, g: 5, anim: 'slash', chain: ['lp', 'hp'], trail: '#d8c2ff', snd: 'hitL' }),
      heavy: M({ s: 8, a: 3, r: 14, d: 6.2, x0: 10, x1: 112, y0: 56, y1: 126, st: 17, bs: 10, pu: 5, hs: 6, g: 7, anim: 'lunge', trail: '#d8c2ff', snd: 'hitH',
        onFrame: function (f, n) { if (n >= 6 && n < 12) { f.vx = f.face * 7; } } }),
      special: M({ name: 'Salto giratório', s: 7, a: 40, r: 10, d: 10, x0: -46, x1: 72, y0: -10, y1: 150, st: 20, bs: 10, pu: 4, hs: 7, g: 5, cost: 30, anim: 'spin', endOnLand: true, trail: '#d8c2ff', snd: 'whip',
        onFrame: function (f, n, o) {
          if (n === 7) { var tx = o.x + f.face * 120, fr = 30; f.vy = 13.2; f.vx = clamp((tx - f.x) / fr, -9, 9); }
          if (f.state === 'atk' && f.atk && n > 12 && f.y <= 0) { f.vx = 0; }
        } }),
      superm: M({ name: 'Chuva de adagas', s: 18, a: 1, r: 26, d: 0, anim: 'throw', sup: true, snd: 'super',
        onFrame: function (f, n, o) {
          if (n >= 18 && n < 46 && (n - 18) % 4 === 0) {
            var i = (n - 18) / 4;
            proj(f, { kind: 'dagger', abs: true, x: clamp(o.x + (i - 3) * 62, WALL_L + 10, WALL_R - 10), y: 500, vx: (i - 3) * -0.4, vy: -12.5, w: 30, h: 56, d: 4.2, st: 14, bs: 7, pu: 2, life: 70, kd: i === 6, hs: 3, g: 2, col: '#d8c2ff', sup: true, snd: 'blade' });
          }
        } }),
      ai: { ideal: 70, sp: [100, 330], su: [100, 560] },
      quote: 'A noite é minha.',
      voice: { wave: 'triangle', pitch: 400, hit: 560 }
    }
  ];

  // ataques no ar, iguais em estrutura para todos e escalados pelo golpe leve e forte de cada um
  FIGHTERS.forEach(function (fd) {
    fd.airL = M({ s: 4, a: 9, r: 3, d: fd.light.d + 1, x0: 4, x1: Math.round(fd.light.x1 * 0.78), y0: -34, y1: 52, st: 14, bs: 8, pu: 3, hs: 4, g: 3, anim: 'airkick', tip: 'footF', trail: fd.light.trail, snd: 'hitL', air: true });
    fd.airH = M({ s: 7, a: 9, r: 4, d: Math.round(fd.heavy.d * 0.7), x0: 4, x1: Math.round(fd.heavy.x1 * 0.7), y0: -40, y1: 60, st: 18, bs: 10, pu: 6, hs: 6, g: 4, anim: 'airkick', tip: 'footF', trail: fd.heavy.trail, snd: 'hitH', air: true });
    fd.sp = fd.special; fd.su = fd.superm;
  });
  var BYID = {};
  FIGHTERS.forEach(function (fd, i) { BYID[fd.id] = fd; fd.index = i; });

  // barras da tela de seleção, calculadas dos números reais (nada decorativo)
  function stat1to5(v, lo, hi) { return clamp(Math.round(1 + (v - lo) / (hi - lo) * 4), 1, 5); }
  FIGHTERS.forEach(function (fd) {
    fd.bars = {
      vel: stat1to5(fd.spd, 2.0, 4.5),
      forca: stat1to5((fd.heavy.d * 2 + fd.light.d * 3 + 12) / 6, 6, 12),
      vida: stat1to5(fd.hp, 82, 142),
      alcance: stat1to5(fd.heavy.x1, 112, 160)
    };
  });

  /* ========== poses ==========
     Ângulos em graus a partir de "pendurado para baixo"; positivo = para frente.
     t = tronco (inclinação), h = cabeça, a1/a2 = braço da frente (alto, antebraço), b1/b2 = braço de trás,
     f1/f2 = perna da frente (coxa, canela), g1/g2 = perna de trás, drop = quanto o quadril desce, ox = avanço, oy = altura extra. */
  var BASE = { t: 6, h: 0, a1: 40, a2: 108, b1: 28, b2: 120, f1: 18, f2: -6, g1: -16, g2: -22, drop: 6, ox: 0, oy: 0, rot: 0 };
  var POSE_KEYS = ['t', 'h', 'a1', 'a2', 'b1', 'b2', 'f1', 'f2', 'g1', 'g2', 'drop', 'ox', 'oy', 'rot'];
  var ANIMS = {
    jab:     { w: { t: -6, a1: -10, a2: 60, b1: 70, b2: 126 },            h: { t: 14, a1: 92, a2: 92, b1: 30, b2: 104, f1: 36, f2: 10, ox: 12 } },
    hook:    { w: { t: -16, a1: -34, a2: 28, b1: 50, b2: 110 },           h: { t: 24, a1: 100, a2: 64, b1: 20, b2: 100, f1: 30, f2: 6, ox: 16 } },
    stab:    { w: { t: -2, a1: 20, a2: 70, drop: 12 },                    h: { t: 18, a1: 90, a2: 90, b1: 60, b2: 130, f1: 44, f2: 8, g1: -30, ox: 16, drop: 14 } },
    slash:   { w: { t: -10, a1: 170, a2: 150 },                           h: { t: 22, a1: 50, a2: 28, b1: 80, b2: 120, f1: 34, f2: 6, ox: 10 } },
    round:   { w: { t: -18, f1: 58, f2: -28, a1: 40, b1: 120, b2: 110 },  h: { t: -30, f1: 104, f2: 102, g1: -8, g2: -12, a1: 150, a2: 120, b1: 100, ox: 6 } },
    front:   { w: { t: -8, f1: 72, f2: -24 },                              h: { t: -14, f1: 96, f2: 92, a1: 60, a2: 100, b1: 70, b2: 90, ox: 10 } },
    axe:     { w: { t: -20, a1: 175, a2: 170, b1: 170, b2: 165 },         h: { t: 34, a1: 38, a2: 30, b1: 40, b2: 30, f1: 34, f2: 4, ox: 14, drop: 14 } },
    lunge:   { w: { t: -10, a1: -30, a2: 30, g1: -40, drop: 18 },         h: { t: 38, a1: 96, a2: 96, b1: 90, b2: 96, f1: 54, f2: 0, g1: -42, g2: -30, ox: 34, drop: 18 } },
    cast:    { w: { t: -8, a1: 46, a2: 156, b1: 46, b2: 156 },            h: { t: 10, a1: 96, a2: 96, b1: 94, b2: 96, ox: 6 } },
    gun:     { w: { t: -2, a1: 70, a2: 110 },                             h: { t: 4, a1: 94, a2: 94, b1: 30, b2: 50, ox: 4 } },
    beam:    { w: { t: -8, h: -8, a1: 30, a2: 150, b1: 30, b2: 150 },     h: { t: 10, h: 10, a1: 70, a2: 160, b1: 70, b2: 160, f1: 24, g1: -20 } },
    cannon:  { w: { t: -4, a1: 40, a2: 100, b1: 20, b2: 90 },             h: { t: 6, a1: 94, a2: 94, b1: 50, b2: 90, ox: 6, f1: 24 } },
    throw:   { w: { t: -10, a1: 160, a2: 140, b1: 150, b2: 130 },         h: { t: 12, a1: 90, a2: 70, b1: 100, b2: 80, ox: 8 } },
    whip:    { w: { t: -14, a1: 160, a2: 150 },                           h: { t: 18, a1: 94, a2: 90, f1: 34, ox: 14 } },
    power:   { w: { t: -4, a1: 100, a2: 150, b1: 100, b2: 150, drop: 10 }, h: { t: -8, a1: 170, a2: 170, b1: 170, b2: 170, drop: -2 } },
    fly:     { w: { t: -6, a1: 140, a2: 160, drop: 10 },                  h: { t: 74, a1: 100, a2: 100, b1: 96, b2: 96, f1: -6, f2: -30, g1: -14, g2: -50, ox: 0, rot: 0 } },
    spin:    { w: { t: -6, a1: 80, a2: 120, drop: 12 },                   h: { t: 0, a1: 110, a2: 80, b1: 110, b2: 80, f1: 70, f2: -40, g1: 60, g2: -50 } },
    airkick: { w: { t: -10, f1: 60, f2: 30, a1: 70, a2: 110 },            h: { t: -14, f1: 96, f2: 90, g1: -30, g2: -60, a1: 90, a2: 130, b1: 60, b2: 100 } }
  };

  /* ========== estado do jogo ========== */
  var G = {
    mode: 'select',            // select, intro, fight, ko, roundEnd, matchEnd
    frames: 0, mt: 0, hitstop: 0, shake: 0, flash: 0, slow: 0,
    fighters: [], proj: [], fx: [], time: ROUND_TIME, round: 1, wins: [0, 0],
    execN: 0, hid: 0, log: [], sim: false, ann: null, result: null, level: 'normal',
    koWho: -1, drawRound: false, banner: null, camX: 0, bg: 0, maxLog: 4000, lastHitT: -999, comboShow: { n: 0, who: -1, t: 0 }
  };
  var ctl = [null, null];       // quem controla cada lutador: 'human' ou 'ai'
  var events = { onAnnounce: noop, onRoundEnd: noop, onMatchEnd: noop };
  var LEVELS = {
    facil:   { name: 'Fácil',   rt: 26, pBlock: 0.22, pProj: 0.2,  aggr: 0.55, think: 12, mistake: 0.22, chain: 0.3, adapt: 0.15 },
    normal:  { name: 'Normal',  rt: 17, pBlock: 0.5,  pProj: 0.45, aggr: 1.0,  think: 8,  mistake: 0.1, chain: 0.6, adapt: 0.5 },
    dificil: { name: 'Difícil', rt: 10, pBlock: 0.72, pProj: 0.7,  aggr: 1.35, think: 5,  mistake: 0.04, chain: 0.85, adapt: 0.75 },
    pro:     { name: 'Teste',   rt: 5,  pBlock: 0.85, pProj: 0.85, aggr: 1.6,  think: 3,  mistake: 0.01, chain: 1, adapt: 0.85 }
  };

  function blank() { return { l: 0, r: 0, u: 0, d: 0, lp: 0, hp: 0, sp: 0, su: 0, bl: 0 }; }
  function newFighter(idx, def, x) {
    return {
      idx: idx, def: def, x: x, y: 0, vx: 0, vy: 0, face: idx === 0 ? 1 : -1, state: 'free', n: 0, hp: def.hp, en: 25,
      atk: null, stun: 0, kdPend: false, inp: blank(), prev: blank(), buf: [], guard: false, crouch: false, combo: 0,
      dashCd: 0, tapL: -99, tapR: -99, inv: 0, animT: 0, airUsed: false, pullT: 0, pullTo: 0, hv: 0, flash: 0,
      wins: 0, dealt: 0, taken: 0, hidden: false, flyY: 0, landed: false, ai: null, lastTipX: null, lastTipY: null, dashDir: 1, dashFrom: 0
    };
  }
  function hurtbox(f) {
    var d = f.def, hh = f.crouch && f.state === 'free' ? d.h * 0.62 : d.h;
    if (f.state === 'down' || f.state === 'ko') { return { x0: f.x - d.h * 0.5, x1: f.x + d.h * 0.5, y0: f.y, y1: f.y + 34 }; }
    var y0 = f.y + (f.hv > 0 && !f.crouch ? f.hv : 0);
    return { x0: f.x - d.hw, x1: f.x + d.hw, y0: y0, y1: y0 + hh };
  }
  function pub(f) {              // o que o outro lado "enxerga": nada de teclas, só o que aparece na tela
    var a = f.atk, ph = null, reach = 0;
    if (f.state === 'atk' && a) {
      var mv = a.mv;
      ph = a.n < mv.s ? 'startup' : (a.n < mv.s + mv.a || (mv.endOnLand && a.land === undefined) ? 'active' : 'recover');
      reach = Math.max(Math.abs(mv.x1), Math.abs(mv.x0));
      if (mv.fx === 'nova') { reach = 250; }
    }
    return { x: f.x, y: f.y, face: f.face, st: f.state, ph: ph, reach: reach, crouch: f.crouch && f.state === 'free', air: f.y > 6, hp: f.hp, en: f.en, hh: f.def.h };
  }

  /* ========== projéteis ========== */
  function proj(f, o) {
    var abs = !!o.abs;
    var p = {
      owner: f.idx, x: abs ? o.x : f.x + f.face * o.dx, y: o.y, vx: abs ? (o.vx || 0) : f.face * (o.vx || 0), vy: o.vy || 0,
      w: o.w, h: o.h, d: o.d, st: o.st || 12, bs: o.bs || 8, pu: o.pu || 0, pull: o.pull || 0, kd: !!o.kd, gb: !!o.gb, life: o.life || 60,
      kind: o.kind, hs: o.hs || 4, g: o.g || 0, col: o.col || '#fff', homing: !!o.homing, sup: !!o.sup, ground: !!o.ground,
      face: o.face || f.face, hid: ++G.hid, exec: f.atk ? f.atk.exec : 0, born: G.frames, snd: o.snd, spin: 0
    };
    G.proj.push(p);
    if (!G.sim) { sfx(o.snd || 'shot', f.def.voice); }
    return p;
  }

  /* ========== acertos ========== */
  function overlap(a, b) { return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0; }
  function canBlock(def, fromX) {
    return (def.state === 'free' || def.state === 'bstun') && def.guard && def.y <= 0 && ((fromX > def.x) === (def.face > 0));
  }
  var COMBO_SCALE = [1, 1, 0.92, 0.82, 0.72, 0.62, 0.5];

  function resolveHit(att, def, h) {
    if (G.mode !== 'fight') return false;
    if (def.state === 'down' || def.state === 'getup' || def.state === 'ko' || def.inv > 0 || def.hidden) return false;
    var dir = def.x >= h.fromX ? 1 : -1;
    var guarded = canBlock(def, h.fromX);
    var blocked = guarded && !h.gb;
    var entry = { f: G.frames, att: att.idx, def: def.idx, exec: h.exec, hid: h.hid, src: h.src, d: 0, blocked: blocked, gb: guarded && h.gb, kind: h.kind || '' };
    var mx = (Math.max(att.x, def.x) + Math.min(att.x, def.x)) / 2, my = Math.min(def.y + def.def.h * 0.62, def.y + 150);
    if (blocked) {
      var chip = Math.max(0.2, h.d * (h.sup ? 0.22 : 0.1));
      var before = def.hp;
      def.hp = Math.max(1, def.hp - chip);
      entry.d = before - def.hp;
      def.state = 'bstun'; def.n = 0; def.stun = h.bs; def.vx = dir * h.pu * 0.55; def.atk = null; def.pullT = 0;
      def.en = Math.min(100, def.en + 2);
      att.en = Math.min(100, att.en + 1);
      if (att.atk && h.src === 'melee') { att.atk.connected = true; }
      G.hitstop = Math.max(G.hitstop, 3);
      if (!G.sim) { fxSpark(h.hx != null ? h.hx : mx, h.hy != null ? h.hy : my, 'block', 0, def.def.look.accent); sfx('block', def.def.voice); }
      att.vx -= dir * Math.min(2, h.pu * 0.25);
      logHit(entry);
      return true;
    }
    var scale = COMBO_SCALE[Math.min(def.combo, 6)];
    var counter = def.state === 'atk';
    var dmg = h.d * scale * (counter ? 1.1 : 1);
    if (h.gb && guarded) { dmg *= 0.8; }
    dmg = Math.round(dmg * 10) / 10;
    def.hp -= dmg; def.taken += dmg; att.dealt += dmg; entry.d = dmg; entry.combo = def.combo + 1;
    def.combo++;
    if (att.idx !== def.idx) { G.comboShow = { n: def.combo, who: att.idx, t: 70 }; }
    if (!h.sup) { att.en = Math.min(100, att.en + h.g + dmg * 0.8); }
    def.en = Math.min(100, def.en + dmg * 0.9);
    def.atk = null; def.crouch = false; def.guard = false; def.flash = 6;
    def.pullT = 0;
    if (h.pull > 0) { def.pullT = 10; def.pullTo = clamp(h.fromOwnerX + (h.ownerFace) * h.pull, WALL_L, WALL_R); }
    var air = def.y > 2;
    if (def.hp <= 0) {
      def.hp = 0; def.state = 'ko'; def.n = 0; def.vy = 9; def.vx = dir * 7; def.kdPend = false;
      G.koWho = def.idx; entry.ko = true;
    } else if (h.kd || air) {
      def.state = 'hurt'; def.kdPend = true; def.n = 0; def.stun = 999; def.vy = h.kd ? 8.5 : 5.5; def.vx = dir * Math.max(h.pu, h.kd ? 5.5 : 2.5);
    } else {
      def.state = 'hurt'; def.kdPend = false; def.n = 0; def.stun = h.st; def.vx = dir * h.pu; def.vy = 0;
    }
    // atacante empurrado de volta quando o outro está encurralado
    if ((def.x <= WALL_L + 2 || def.x >= WALL_R - 2) && h.src === 'melee') { att.vx -= dir * h.pu * 0.6; }
    G.hitstop = Math.max(G.hitstop, h.hs);
    G.shake = Math.max(G.shake, h.hs * 0.9 + (h.kd ? 4 : 0) + (def.hp <= 0 ? 6 : 0));
    if (att.atk && h.src === 'melee') { att.atk.connected = true; }
    if (!G.sim) {
      fxSpark(h.hx != null ? h.hx : mx, h.hy != null ? h.hy : my, h.sup || h.kd || h.d >= 9 ? 'big' : 'hit', h.hs, att.def.look.accent);
      sfx(h.snd || (h.d >= 8 ? 'hitH' : 'hitL'), att.def.voice);
      if (h.kd || def.hp <= 0) { G.flash = Math.max(G.flash, h.sup ? 0.5 : 0.22); }
    }
    logHit(entry);
    return true;
  }
  function logHit(e) { if (G.log.length < G.maxLog) { G.log.push(e); } }

  function checkMelee(att, def) {
    var a = att.atk;
    if (!a || a.hit.m || att.state !== 'atk') return;
    var mv = a.mv;
    if (mv.d <= 0) return;
    var act = a.n >= mv.s && (mv.endOnLand ? a.land === undefined : a.n < mv.s + mv.a);
    if (!act) return;
    var xa = att.x + att.face * mv.x0, xb = att.x + att.face * mv.x1;
    var box = { x0: Math.min(xa, xb), x1: Math.max(xa, xb), y0: att.y + mv.y0, y1: att.y + mv.y1 };
    if (!overlap(box, hurtbox(def))) return;
    var hitSnd = (mv.cost || mv.sup) ? (mv.fx ? 'hitMagic' : 'hitH') : mv.snd;
    if (att.def.id === 'feiticeira' && !mv.sup) { hitSnd = 'hitMagic'; }
    var ok = resolveHit(att, def, {
      d: mv.d, st: mv.st, bs: mv.bs, pu: mv.pu, hs: mv.hs, g: mv.g, kd: mv.kd, gb: mv.gb, pull: mv.pull, sup: mv.sup,
      fromX: att.x, fromOwnerX: att.x, ownerFace: att.face, exec: a.exec, hid: 'm', src: 'melee', snd: hitSnd, kind: mv.anim,
      hx: (Math.max(box.x0, hurtbox(def).x0) + Math.min(box.x1, hurtbox(def).x1)) / 2, hy: (Math.max(box.y0, hurtbox(def).y0) + Math.min(box.y1, hurtbox(def).y1)) / 2
    });
    if (ok) { a.hit.m = true; }
  }

  function updateProjectiles() {
    for (var i = G.proj.length - 1; i >= 0; i--) {
      var p = G.proj[i], owner = G.fighters[p.owner], tgt = G.fighters[1 - p.owner];
      if (p.homing) {
        var ty = tgt.y + tgt.def.h * 0.5;
        p.vy = clamp((ty - p.y) * 0.07, -2.3, 2.3);
        var dirx = tgt.x > p.x ? 1 : -1;
        if (Math.abs(p.vx) < 7.4) { p.vx += dirx * 0.07; }
      }
      p.x += p.vx; p.y += p.vy; p.life--; p.spin += 0.5;
      var dead = p.life <= 0 || p.x < -90 || p.x > W + 90;
      if (!p.ground && p.vy < 0 && p.y - p.h / 2 <= 0) { dead = true; if (!G.sim) { fxSpark(p.x, 4, 'dust', 0, p.col); } }
      if (!dead && G.mode === 'fight') {
        var box = { x0: p.x - p.w / 2, x1: p.x + p.w / 2, y0: p.y - p.h / 2, y1: p.y + p.h / 2 };
        if (overlap(box, hurtbox(tgt))) {
          var ok = resolveHit(owner, tgt, {
            d: p.d, st: p.st, bs: p.bs, pu: p.pu, hs: p.hs, g: p.g, kd: p.kd, gb: p.gb, pull: p.pull, sup: p.sup,
            fromX: p.x, fromOwnerX: owner.x, ownerFace: owner.face, exec: p.exec, hid: p.hid, src: 'proj', kind: p.kind,
            snd: p.kind === 'wave' ? 'hitMagic' : (p.d >= 7 ? 'hitH' : 'hitL'), hx: p.x, hy: p.y
          });
          if (ok) { dead = true; if (!G.sim && (p.kind === 'missile')) { fxSpark(p.x, p.y, 'boom', 0, '#ff9a3a'); sfx('boom', owner.def.voice); } }
        }
      }
      if (dead) {
        if (!G.sim && p.kind === 'missile' && p.life <= 0) { fxSpark(p.x, p.y, 'boom', 0, '#ff9a3a'); }
        G.proj.splice(i, 1);
      }
    }
  }

  /* ========== lutadores ========== */
  function startAttack(f, mv, key) {
    f.atk = { mv: mv, n: 0, exec: ++G.execN, hit: {}, key: key, connected: false, depth: 0, land: undefined };
    f.state = 'atk'; f.guard = false;
    if (mv.cost) { f.en -= mv.cost; }
    if (mv.sup) { f.en = 0; if (!G.sim) { G.flash = Math.max(G.flash, 0.35); G.superT = 40; G.superWho = f.idx; sfx('superCast', f.def.voice); } }
    f.lastTipX = null;
    if (mv.onStart) { mv.onStart(f, G.fighters[1 - f.idx]); }
    if (!G.sim) { sfx(mv.cost || mv.sup ? mv.snd : 'swing', f.def.voice); }
  }
  function bufTake(f, keys) {
    for (var i = 0; i < f.buf.length; i++) {
      if (keys.indexOf(f.buf[i].k) >= 0) { var k = f.buf[i].k; f.buf.splice(i, 1); return k; }
    }
    return null;
  }
  function startDash(f, dd) {
    var d = f.def.dash;
    f.state = 'dash'; f.n = 0; f.dashDir = dd; f.dashFrom = f.x; f.dashCd = 30 + d.f; f.guard = false; f.crouch = false;
    if (d.kind === 'teleport') { f.inv = 8; f.hidden = true; if (!G.sim) { fxSpark(f.x, f.def.h * 0.5, 'smoke', 0, '#6a6a8a'); sfx('teleport', f.def.voice); } }
    else if (!G.sim) { sfx('dash', f.def.voice); }
  }
  function landed(f) {
    f.y = 0; f.vy = 0; f.airUsed = false;
    if (!G.sim && f.def.dash) { fxSpark(f.x, 2, 'dust', 0, '#cfd4ff'); }
  }

  function updateFighter(f, o) {
    var def = f.def, inp = f.inp, pv = f.prev, E = {};
    f.animT++;
    if (f.dashCd > 0) { f.dashCd--; }
    if (f.inv > 0) { f.inv--; }
    if (f.flash > 0) { f.flash--; }
    for (var i = 0; i < KEYS.length; i++) { var k = KEYS[i]; E[k] = inp[k] && !pv[k]; }
    if (E.lp) { f.buf.push({ k: 'lp', t: G.frames }); }
    if (E.hp) { f.buf.push({ k: 'hp', t: G.frames }); }
    if (E.sp) { f.buf.push({ k: 'sp', t: G.frames }); }
    if (E.su) { f.buf.push({ k: 'su', t: G.frames }); }
    f.buf = f.buf.filter(function (b) { return G.frames - b.t <= 7; });
    if (G.mode === 'fight') { f.en = Math.min(100, f.en + 0.03); }

    var dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    f.n++;

    switch (f.state) {
      case 'free': {
        f.hidden = false;
        if (f.combo) { f.combo = 0; }
        f.face = o.x >= f.x ? 1 : -1;
        f.crouch = !!inp.d; f.guard = !!inp.bl;
        if (E.l || E.r) {
          var dd = E.r ? 1 : -1, last = dd > 0 ? f.tapR : f.tapL;
          if (G.frames - last <= 14 && f.dashCd <= 0 && !f.crouch) { startDash(f, dd); }
          if (dd > 0) { f.tapR = G.frames; } else { f.tapL = G.frames; }
        }
        if (f.state !== 'free') { break; }
        if (f.crouch || f.guard) { f.vx = 0; } else { f.vx = dir * def.spd * ((dir * f.face) < 0 ? 0.88 : 1); }
        var want = null;
        if (f.en >= 100) { want = bufTake(f, ['su']); }
        if (!want && f.en >= def.special.cost) { want = bufTake(f, ['sp']); }
        if (!want) { want = bufTake(f, ['hp', 'lp']); }
        if (want) {
          f.buf = [];
          var mv = want === 'su' ? def.superm : want === 'sp' ? def.special : want === 'hp' ? def.heavy : def.light;
          if (!(want === 'sp' && f.en < mv.cost)) { f.vx = 0; startAttack(f, mv, want); break; }
        }
        if (E.u && !f.crouch && !f.guard) {
          f.vy = def.jump; f.vx = dir * def.spd * 1.15; f.state = 'air'; f.n = 0; f.airUsed = false;
          if (!G.sim) { sfx('jump', def.voice); }
          break;
        }
        f.x += f.vx;
        break;
      }
      case 'air': {
        f.hidden = false;
        if (!f.airUsed && (E.lp || E.hp)) {
          f.airUsed = true; f.buf = [];
          startAttack(f, E.hp ? def.airH : def.airL, E.hp ? 'hp' : 'lp');
          break;
        }
        f.vy -= GRAV * def.gv; f.y += f.vy; f.x += f.vx;
        if (f.y <= 0) { landed(f); f.state = 'free'; f.n = 0; f.vx = 0; }
        break;
      }
      case 'atk': {
        var a = f.atk, mv2 = a.mv;
        if (mv2.onFrame) { mv2.onFrame(f, a.n, o); }
        if (mv2.fly) {
          f.x += f.vx;
          if (a.n >= mv2.s + mv2.a) { f.vy = 0; }
        } else if (f.y > 0 || f.vy > 0 || mv2.endOnLand && a.n >= mv2.s) {
          f.vy -= GRAV * def.gv; f.y += f.vy; f.x += f.vx;
          if (f.y <= 0 && f.vy < 0) {
            landed(f);
            if (mv2.endOnLand && a.land === undefined) { a.land = a.n; }
            f.vx = 0;
          }
        } else { f.x += f.vx; f.vx *= 0.8; }
        if (mv2.fx === 'nova' && a.n === mv2.s && !G.sim) { fxSpark(f.x, 90, 'nova', 0, '#ff3d5a'); G.shake = Math.max(G.shake, 10); }
        // cancelamento em sequência: só depois de acertar, só leve para leve ou forte, no máximo 3 golpes
        if (mv2.chain && a.connected && a.depth < 3 && a.n >= mv2.s + mv2.a - 1 && f.y <= 0) {
          var nk = bufTake(f, mv2.chain);
          if (nk) {
            var depth = a.depth + 1, nmv = nk === 'hp' ? def.heavy : def.light;
            startAttack(f, nmv, nk); f.atk.depth = nmv === def.heavy ? 3 : depth; f.vx = 0;
            break;
          }
        }
        a.n++;
        var done;
        if (mv2.endOnLand) { done = a.land !== undefined && a.n >= a.land + mv2.r; }
        else { done = a.n >= mv2.s + mv2.a + mv2.r; }
        if (mv2.air && f.y <= 0) { done = true; }
        if (done) {
          f.atk = null; f.vx = 0; f.n = 0; f.hidden = false;
          f.state = f.y > 0 ? 'air' : 'free';
          if (f.y > 0) { f.vy = Math.min(f.vy, 0); }
        }
        break;
      }
      case 'dash': {
        var dk = def.dash, p = f.n / dk.f;
        if (dk.kind === 'teleport') {
          if (f.n === 4) {
            var tx = clamp(f.dashFrom + f.dashDir * dk.dist, WALL_L, WALL_R);
            f.x = tx; f.hidden = false;
            if (!G.sim) { fxSpark(f.x, def.h * 0.5, 'smoke', 0, '#6a6a8a'); }
          }
          if (f.n < 4) { f.hidden = true; }
        } else if (dk.kind === 'leap') {
          f.x = clamp(f.dashFrom + f.dashDir * dk.dist * (1 - Math.pow(1 - p, 2)), WALL_L, WALL_R);
          f.y = 36 * Math.sin(Math.PI * clamp(p, 0, 1));
        } else if (dk.kind === 'float') {
          f.x = clamp(f.dashFrom + f.dashDir * dk.dist * (1 - Math.pow(1 - p, 2)), WALL_L, WALL_R);
          f.y = 14 * Math.sin(Math.PI * clamp(p, 0, 1));
        } else {
          f.x = clamp(f.dashFrom + f.dashDir * dk.dist * (1 - Math.pow(1 - p, 2)), WALL_L, WALL_R);
        }
        f.face = o.x >= f.x ? 1 : -1;
        if (f.n >= dk.f) { f.state = 'free'; f.n = 0; f.y = 0; f.hidden = false; f.vx = 0; }
        break;
      }
      case 'hurt': {
        f.hidden = false;
        if (f.pullT > 0) { f.pullT--; var dxp = f.pullTo - f.x; f.x += clamp(dxp, -22, 22); }
        f.x += f.vx; f.vx *= 0.86;
        var air2 = f.y > 0 || f.vy !== 0 || f.kdPend;
        if (air2) {
          f.vy -= GRAV * def.gv; f.y += f.vy;
          if (f.y <= 0 && f.vy < 0) {
            landed(f);
            if (f.kdPend) { f.state = 'down'; f.n = 0; f.kdPend = false; f.vx = f.vx * 0.6; if (!G.sim) { fxSpark(f.x, 2, 'dust', 0, '#cfd4ff'); sfx('thud', def.voice); G.shake = Math.max(G.shake, 5); } break; }
          }
        }
        if (f.kdPend) { break; }
        f.stun--;
        if (f.stun <= 0 && f.y <= 0) { f.state = 'free'; f.n = 0; f.vx = 0; }
        else if (f.stun <= 0) { f.state = 'air'; }
        break;
      }
      case 'bstun': {
        f.guard = !!inp.bl;
        f.x += f.vx; f.vx *= 0.82;
        f.stun--;
        if (f.stun <= 0) { f.state = 'free'; f.n = 0; f.vx = 0; }
        break;
      }
      case 'down': {
        f.x += f.vx; f.vx *= 0.88;
        if (f.n >= 34) { f.state = 'getup'; f.n = 0; f.inv = 22; }
        break;
      }
      case 'getup': {
        if (f.n >= 18) { f.state = 'free'; f.n = 0; }
        break;
      }
      case 'ko': {
        f.vy -= GRAV; f.y += f.vy; f.x += f.vx; f.vx *= 0.97;
        if (f.y <= 0 && f.vy < 0) {
          f.y = 0;
          if (f.vy < -4) { f.vy = -f.vy * 0.35; if (!G.sim) { sfx('thud', def.voice); G.shake = Math.max(G.shake, 6); } } else { f.vy = 0; f.vx = 0; }
        }
        break;
      }
      default: { // win, intro
        f.x += f.vx; f.vx *= 0.8;
        f.face = o.x >= f.x ? 1 : -1;
        if (f.y > 0) { f.vy -= GRAV; f.y += f.vy; if (f.y <= 0) { f.y = 0; f.vy = 0; } }
      }
    }
    f.x = clamp(f.x, WALL_L, WALL_R);
    // pairar sobre o chão (Feiticeira)
    var wantHv = def.hover && f.state === 'free' && !f.crouch ? 16 : 0;
    f.hv += (wantHv - f.hv) * 0.2;
    for (var j = 0; j < KEYS.length; j++) { pv[KEYS[j]] = inp[KEYS[j]]; }
  }

  function separate(a, b) {
    var ga = a.y < 46 && a.state !== 'ko' && a.state !== 'down' && !a.hidden, gb = b.y < 46 && b.state !== 'ko' && b.state !== 'down' && !b.hidden;
    if (!ga || !gb) { return; }
    var min = (a.def.hw + b.def.hw) * 0.85, dx = b.x - a.x;
    if (Math.abs(dx) < min) {
      var push = (min - Math.abs(dx)) / 2, dir = dx === 0 ? (a.idx === 0 ? 1 : -1) : (dx > 0 ? 1 : -1);
      var na = a.x - dir * push, nb = b.x + dir * push;
      if (na < WALL_L) { nb += WALL_L - na; na = WALL_L; }
      if (nb > WALL_R) { na -= nb - WALL_R; nb = WALL_R; }
      if (na > WALL_R) { nb -= na - WALL_R; na = WALL_R; }
      if (nb < WALL_L) { na += WALL_L - nb; nb = WALL_L; }
      a.x = na; b.x = nb;
    }
  }

  /* ========== rodadas ========== */
  function resetRound() {
    var f0 = G.fighters[0], f1 = G.fighters[1];
    [f0, f1].forEach(function (f, i) {
      var keepWins = f.wins, keepEn = f.en;
      var nf = newFighter(i, f.def, i === 0 ? 300 : 660);
      nf.wins = keepWins; nf.en = Math.max(25, Math.min(keepEn, 60)); nf.ai = f.ai; nf.dealt = f.dealt; nf.taken = f.taken;
      G.fighters[i] = nf;
    });
    G.proj = []; G.fx = [];
    G.time = ROUND_TIME; G.mt = 0; G.mode = 'intro'; G.koWho = -1; G.hitstop = 0; G.shake = 0; G.flash = 0; G.slow = 0;
    G.bg = (G.round - 1) % 3;
    G.ann = { text: 'RODADA ' + G.round, t: 0 };
    G.comboShow = { n: 0, who: -1, t: 0 };
    events.onAnnounce('Rodada ' + G.round + '. ' + G.fighters[0].def.name + ' contra ' + G.fighters[1].def.name + '.');
    if (!G.sim) { sfx('round', G.fighters[0].def.voice); }
  }
  function startMatch(id1, id2, opts) {
    opts = opts || {};
    G.level = opts.level || G.level || 'normal';
    var d0 = BYID[id1], d1 = BYID[id2];
    G.fighters = [newFighter(0, d0, 300), newFighter(1, d1, 660)];
    ctl[0] = opts.p1 || 'human'; ctl[1] = opts.p2 || 'ai';
    G.fighters[0].ai = ctl[0] === 'ai' ? newAI(opts.level0 || G.level) : null;
    G.fighters[1].ai = ctl[1] === 'ai' ? newAI(opts.level1 || G.level) : null;
    G.wins = [0, 0]; G.round = 1; G.result = null; G.matchOver = false; G.koDraw = false; G.log = []; G.execN = 0; G.hid = 0; G.frames = 0; G.paused = false;
    G.matchStats = { rounds: [] };
    resetRound();
  }
  function endRound(winner) {
    G.mode = 'roundEnd'; G.mt = 0;
    var f0 = G.fighters[0], f1 = G.fighters[1];
    if (winner < 0) { G.wins[0]++; G.wins[1]++; f0.wins = G.wins[0]; f1.wins = G.wins[1]; }
    else { G.wins[winner]++; G.fighters[winner].wins = G.wins[winner]; }
    G.matchStats.rounds.push({ winner: winner, time: Math.round((ROUND_TIME - G.time) / 60), hp: [Math.round(f0.hp), Math.round(f1.hp)] });
    G.matchOver = G.wins[0] >= 2 || G.wins[1] >= 2;
    if (G.matchOver) {
      var w = G.wins[0] > G.wins[1] ? 0 : G.wins[1] > G.wins[0] ? 1 : -1;
      G.result = { winner: w, wins: G.wins.slice(), rounds: G.round };
    }
    [f0, f1].forEach(function (f) { if (f.state !== 'ko') { f.atk = null; f.vx = 0; f.guard = false; f.crouch = false; f.hidden = false; f.state = f.y > 0 ? 'air' : 'free'; } });
    if (winner >= 0) {
      var wf = G.fighters[winner]; wf.state = 'win'; wf.n = 0; wf.vx = 0; wf.atk = null; wf.crouch = false; wf.guard = false; wf.hidden = false;
      if (wf.y > 0) { wf.vy = Math.min(0, wf.vy); }
      G.ann = { text: wf.def.name.toUpperCase() + ' VENCE', t: 0 };
      events.onAnnounce(wf.def.name + ' vence a rodada.');
    } else {
      G.ann = { text: 'EMPATE', t: 0 };
      events.onAnnounce('Rodada empatada.');
    }
    events.onRoundEnd(winner);
  }

  function readInputs() {
    for (var i = 0; i < 2; i++) {
      var f = G.fighters[i], o = G.fighters[1 - i], src;
      if (G.mode !== 'fight') { src = blank(); }
      else if (ctl[i] === 'human') { src = humanInput(i); }
      else { src = aiInput(f, o); }
      for (var k = 0; k < KEYS.length; k++) { f.inp[KEYS[k]] = src[KEYS[k]] ? 1 : 0; }
      if (f.state === 'ko') { for (var z = 0; z < KEYS.length; z++) { f.inp[KEYS[z]] = 0; } }
    }
  }

  // um passo de lógica (1/60 s)
  function tick() {
    if (G.mode === 'select' || G.mode === 'matchEnd' && G.sim) { return; }
    if (G.hitstop > 0) { G.hitstop--; fxUpdate(); return; }
    G.frames++;
    var f0 = G.fighters[0], f1 = G.fighters[1];
    if (G.shake > 0) { G.shake = Math.max(0, G.shake - 0.9); }
    if (G.flash > 0) { G.flash = Math.max(0, G.flash - 0.035); }
    if (G.superT > 0) { G.superT--; }
    if (G.comboShow.t > 0) { G.comboShow.t--; }
    if (G.ann) { G.ann.t++; }
    if (G.mode === 'intro') {
      G.mt++;
      readInputs();
      updateFighter(f0, f1); updateFighter(f1, f0);
      if (G.mt === 78) { G.ann = { text: 'LUTEM!', t: 0 }; events.onAnnounce('Lutem!'); if (!G.sim) { sfx('fight', f0.def.voice); } }
      if (G.mt >= 112) { G.mode = 'fight'; G.mt = 0; }
      fxUpdate();
      return;
    }
    if (G.mode === 'fight') {
      readInputs();
      updateFighter(f0, f1); updateFighter(f1, f0);
      checkMelee(f0, f1); checkMelee(f1, f0);
      updateProjectiles();
      separate(f0, f1);
      G.time--;
      fxUpdate();
      var k0 = f0.hp <= 0, k1 = f1.hp <= 0;
      if (k0 || k1) {
        G.mode = 'ko'; G.mt = 0; G.slow = 1;
        G.ann = { text: 'K.O.!', t: 0 };
        events.onAnnounce('K.O.!');
        if (!G.sim) { sfx('ko', f0.def.voice); G.flash = 0.5; }
        G.koDraw = k0 && k1;
      } else if (G.time <= 0) {
        var p0 = f0.hp / f0.def.hp, p1 = f1.hp / f1.def.hp;
        G.ann = { text: 'TEMPO!', t: 0 };
        events.onAnnounce('Tempo esgotado.');
        endRound(Math.abs(p0 - p1) < 0.0005 ? -1 : (p0 > p1 ? 0 : 1));
        G.mode = 'roundEnd';
      }
      return;
    }
    if (G.mode === 'ko') {
      G.mt++;
      if (G.mt % 2 === 0 || G.sim) { readInputs(); updateFighter(f0, f1); updateFighter(f1, f0); updateProjectiles(); }
      fxUpdate();
      if (G.mt >= 96) { endRound(G.koDraw ? -1 : (f0.hp <= 0 ? 1 : 0)); }
      return;
    }
    if (G.mode === 'roundEnd') {
      G.mt++;
      readInputs();
      updateFighter(f0, f1); updateFighter(f1, f0);
      updateProjectiles();
      fxUpdate();
      if (G.mt >= 130) {
        if (G.matchOver) { G.mode = 'matchEnd'; G.mt = 0; events.onMatchEnd(G.result); }
        else { G.round++; resetRound(); }
      }
    }
  }

  /* ========== entrada humana (teclado, toque e ganchos de teste) ========== */
  var kbHeld = blank(), touchHeld = blank(), testHeld = [blank(), blank()], humanOut = blank(), latch = { lp: 0, hp: 0, sp: 0, su: 0, u: 0 };
  function humanInput(i) {
    if (i !== 0) { return testHeld[i]; }
    for (var k = 0; k < KEYS.length; k++) { var key = KEYS[k]; humanOut[key] = (kbHeld[key] || touchHeld[key] || latch[key] > 0 || testHeld[0][key]) ? 1 : 0; }
    return humanOut;
  }

  /* ========== CPU ==========
     A CPU usa os mesmos comandos que o jogador (botões), nunca lê as teclas dele e só enxerga o que aparece na tela
     (posição, fase do golpe, projéteis), com atraso de reação por nível. Sem bônus de dano nem de vida. */
  function newAI(levelKey) {
    var L = LEVELS[levelKey] || LEVELS.normal;
    return { L: L, key: levelKey, hist: [], keys: {}, think: 0, atkCd: 24, press: 0, maxReach: 60, lastPh: null };
  }
  function aiPress(st, k, n) { st.keys[k] = G.frames + n; }
  function aiInput(f, o) {
    var st = f.ai;
    if (!st) { st = f.ai = newAI(G.level); }
    var L = st.L, out = blank(), i;
    var mine = [];
    for (i = 0; i < G.proj.length; i++) {
      var p = G.proj[i];
      if (p.owner === o.idx) { mine.push({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, h: p.h, w: p.w }); }
    }
    st.hist.push({ o: pub(o), pr: mine });
    if (st.hist.length > 40) { st.hist.shift(); }
    var view = st.hist[Math.max(0, st.hist.length - 1 - L.rt)];
    if (st.atkCd > 0) { st.atkCd--; }
    // adapta-se a quem repete golpes: conta os ataques que viu começar (com o mesmo atraso) e perde o interesse aos poucos
    if (view.o.ph === 'startup' && st.lastPh !== 'startup') { st.press += 1; st.maxReach = Math.max(view.o.reach, st.maxReach * 0.9); }
    st.lastPh = view.o.ph; st.press *= 0.985;
    // sequência de golpes: depois que o leve acertou, aperta de novo (uma vez por golpe), como um jogador faria
    if (f.state === 'atk' && f.atk && f.atk.mv.chain && f.atk.connected && st.chainExec !== f.atk.exec && rnd() < L.chain) {
      st.chainExec = f.atk.exec; aiPress(st, f.atk.depth >= 2 ? 'hp' : 'lp', 3);
    }
    st.think--;
    if (st.think <= 0 && f.state === 'free') {
      st.think = L.think;
      aiPlan(f, st, view, L);
    }
    for (var k in st.keys) { if (st.keys[k] > G.frames) { out[k] = 1; } }
    return out;
  }
  function aiPlan(f, st, view, L) {
    var def = f.def, ov = view.o, d = Math.abs(ov.x - f.x), toward = ov.x >= f.x ? 'r' : 'l', away = toward === 'r' ? 'l' : 'r', ai = def.ai;
    var reach = ov.reach + 36 + def.hw;
    // limpa o que sobrou do plano anterior (menos a defesa, que acaba sozinha)
    st.keys = {};
    if (rnd() < L.mistake) { return; }
    // 0. o outro vem atacando sem parar: segura a defesa perto dele, como um jogador que percebeu o padrão
    if (st.press >= 2 && d <= st.maxReach + 50 && rnd() < L.adapt) { aiPress(st, 'bl', 16 + Math.floor(rnd() * 10)); return; }
    // 1. golpe vindo
    if ((ov.ph === 'startup' || ov.ph === 'active') && d <= reach) {
      if (rnd() < L.pBlock) { aiPress(st, 'bl', 14 + Math.floor(rnd() * 12)); return; }
      if (rnd() < 0.3) { aiPress(st, away, 9); return; }
    }
    // 2. projétil vindo
    for (var i = 0; i < view.pr.length; i++) {
      var p = view.pr[i], dx = f.x - p.x;
      if (Math.abs(dx) < 300 && p.vx * dx > 0 && Math.abs(dx) > 20) {
        if (rnd() < L.pProj) {
          var r = rnd();
          if (r < 0.55) { aiPress(st, 'bl', 22); }
          else if (r < 0.8) { aiPress(st, 'd', 22); }
          else { aiPress(st, 'u', 3); aiPress(st, toward, 10); }
          return;
        }
        break;
      }
    }
    // 3. pulo do outro por cima: tenta acertar no ar ou defender
    if (ov.air && d < 170 && rnd() < 0.5 * L.aggr) { aiPress(st, 'hp', 2); return; }
    // 4. castigo: o outro está se recuperando de um golpe e ao alcance
    if (ov.ph === 'recover' && d <= def.heavy.x1 - 4 && st.atkCd <= 0 && rnd() < 0.6 * L.aggr) {
      aiPress(st, d <= def.light.x1 - 6 && rnd() < 0.5 ? 'lp' : 'hp', 2); st.atkCd = Math.round(26 / L.aggr); return;
    }
    // 5. super
    if (f.en >= 100 && d >= ai.su[0] && d <= ai.su[1] && ov.st !== 'down' && rnd() < 0.55) { aiPress(st, 'su', 2); st.atkCd = 40; return; }
    // 6. especial
    if (f.en >= def.special.cost && d >= ai.sp[0] && d <= ai.sp[1] && st.atkCd <= 0 && rnd() < 0.3 * L.aggr) { aiPress(st, 'sp', 2); st.atkCd = Math.round(60 / L.aggr); return; }
    // 7. aproximar, manter distância ou atacar
    var inL = d <= def.light.x1 - 6, inH = d <= def.heavy.x1 - 6;
    if (st.atkCd <= 0 && inH) {
      var heavy = !inL ? true : rnd() < 0.32;
      aiPress(st, heavy ? 'hp' : 'lp', 2);
      st.atkCd = Math.round((24 + rnd() * 28) / L.aggr);
      return;
    }
    if (!inH || d > ai.ideal + 40) {
      aiPress(st, toward, 14);
      if (d < 380 && d > 200 && rnd() < 0.05) { aiPress(st, 'u', 3); }
      return;
    }
    if (d < ai.ideal - 45 && rnd() < 0.3) { aiPress(st, away, 10); return; }
    if (rnd() < 0.2) { aiPress(st, toward, 8); }
  }

  /* ========== efeitos (partículas, impactos) ========== */
  var MAXFX = 260;
  function fxAdd(o) { if (G.fx.length < MAXFX) { G.fx.push(o); } }
  function fxSpark(x, h, kind, hs, col) {
    if (G.sim) { return; }
    var i, a, sp, n;
    if (kind === 'hit' || kind === 'big') {
      var big = kind === 'big';
      fxAdd({ k: 'star', x: x, h: h, life: big ? 13 : 9, max: big ? 13 : 9, size: big ? 78 : 52, col: col, rot: pr() * 3 });
      fxAdd({ k: 'ring', x: x, h: h, life: 12, max: 12, size: big ? 90 : 56, col: '#ffffff' });
      n = big ? 16 : 8;
      for (i = 0; i < n; i++) { a = pr() * 6.283; sp = 2 + pr() * (big ? 8 : 5); fxAdd({ k: 'dot', x: x, h: h, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + 1, life: 16 + pr() * 12, max: 28, size: 2 + pr() * 3, col: i % 3 ? col : '#fff', g: 0.25 }); }
    } else if (kind === 'block') {
      fxAdd({ k: 'ring', x: x, h: h, life: 10, max: 10, size: 50, col: '#9fe8ff' });
      for (i = 0; i < 6; i++) { a = pr() * 6.283; sp = 1 + pr() * 3; fxAdd({ k: 'dot', x: x, h: h, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 12, max: 12, size: 2.5, col: '#9fe8ff', g: 0.1 }); }
    } else if (kind === 'dust') {
      for (i = 0; i < 5; i++) { fxAdd({ k: 'puff', x: x + (pr() - 0.5) * 30, h: h + 4, vx: (pr() - 0.5) * 3, vy: 0.6 + pr(), life: 18 + pr() * 10, max: 28, size: 8 + pr() * 8, col: '#b9b3d8' }); }
    } else if (kind === 'smoke') {
      for (i = 0; i < 9; i++) { fxAdd({ k: 'puff', x: x + (pr() - 0.5) * 36, h: h + (pr() - 0.5) * 80, vx: (pr() - 0.5) * 2.4, vy: pr() * 1.6, life: 24 + pr() * 12, max: 36, size: 12 + pr() * 12, col: col || '#6a6a8a' }); }
    } else if (kind === 'boom') {
      fxAdd({ k: 'ring', x: x, h: h, life: 14, max: 14, size: 100, col: '#ffb04a' });
      fxAdd({ k: 'star', x: x, h: h, life: 12, max: 12, size: 90, col: '#ff7a2a', rot: 0.3 });
      for (i = 0; i < 12; i++) { a = pr() * 6.283; sp = 1 + pr() * 6; fxAdd({ k: 'dot', x: x, h: h, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 20, max: 20, size: 3 + pr() * 4, col: i % 2 ? '#ffb04a' : '#ff5a2a', g: 0.15 }); }
    } else if (kind === 'nova') {
      fxAdd({ k: 'ring', x: x, h: h, life: 26, max: 26, size: 360, col: '#ff3d5a', thick: 10 });
      fxAdd({ k: 'ring', x: x, h: h, life: 20, max: 20, size: 250, col: '#ffffff', thick: 6 });
    }
  }
  function fxUpdate() {
    for (var i = G.fx.length - 1; i >= 0; i--) {
      var e = G.fx[i];
      e.life--;
      if (e.life <= 0) { G.fx.splice(i, 1); continue; }
      if (e.vx !== undefined) { e.x += e.vx; e.h += e.vy; if (e.g) { e.vy -= e.g; } if (e.k === 'puff') { e.vx *= 0.96; } }
    }
  }

  /* ========== desenho ========== */
  var cv = null, ctx = null, FONT = '"Russo One", "Arial Black", Impact, system-ui, sans-serif';
  var OUT = '#0b0818', RAD = Math.PI / 180;
  var reducedFx = false;

  function hexRgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function adj(h, f) {                         // f < 0 escurece, f > 0 clareia
    var c = hexRgb(h), i;
    for (i = 0; i < 3; i++) { c[i] = f < 0 ? Math.round(c[i] * (1 + f)) : Math.round(c[i] + (255 - c[i]) * f); }
    return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
  }
  function rgba(h, a) { var c = hexRgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function mkCanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function lcg(s) { var v = s >>> 0; return function () { v = (Math.imul(v, 1664525) + 1013904223) >>> 0; return v / 4294967296; }; }

  /* ----- cenário: três luzes (pôr do sol, noite, amanhecer), uma por rodada ----- */
  var PAL = [
    { name: 'Pôr do sol', sky: ['#1d1038', '#6c2a5c', '#ff8d4d'], orb: '#ffd98a', orbY: 210, far: '#2c1a44', wall: ['#3a2540', '#1d1226'], floor: ['#3b2540', '#140b1a'], glow: '#ffb04a', stars: 0, crowd: '#120a18' },
    { name: 'Noite', sky: ['#04051a', '#0f1538', '#27306a'], orb: '#dfe6ff', orbY: 130, far: '#0b0e2c', wall: ['#1e2144', '#0a0b1e'], floor: ['#1c2142', '#070818'], glow: '#34d6ff', stars: 70, crowd: '#05060f' },
    { name: 'Amanhecer', sky: ['#1b1040', '#8c3d6c', '#ffc590'], orb: '#fff1c6', orbY: 240, far: '#3b2250', wall: ['#4a2c44', '#20122a'], floor: ['#4b2a42', '#1a0e22'], glow: '#ff7a9a', stars: 14, crowd: '#160b1a' }
  ];
  var BGW = W + 220, WALLTOP = 150, WALLBASE = 432;
  var bgCache = [];
  function buildBg(pi) {
    var P = PAL[pi], r = lcg(77 + pi * 13), i, x, g, sky = mkCanvas(BGW, WALLBASE), c = sky.getContext('2d');
    g = c.createLinearGradient(0, 0, 0, WALLBASE);
    g.addColorStop(0, P.sky[0]); g.addColorStop(0.55, P.sky[1]); g.addColorStop(1, P.sky[2]);
    c.fillStyle = g; c.fillRect(0, 0, BGW, WALLBASE);
    for (i = 0; i < P.stars; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + r() * 0.6) + ')'; c.fillRect(r() * BGW, r() * 170, 1.6, 1.6); }
    g = c.createRadialGradient(BGW * 0.6, P.orbY, 4, BGW * 0.6, P.orbY, 150);
    g.addColorStop(0, rgba(P.orb, 0.95)); g.addColorStop(0.25, rgba(P.orb, 0.3)); g.addColorStop(1, rgba(P.orb, 0));
    c.fillStyle = g; c.fillRect(0, 0, BGW, WALLBASE);
    c.fillStyle = P.orb; c.beginPath(); c.arc(BGW * 0.6, P.orbY, 34, 0, 7); c.fill();
    c.fillStyle = P.far;                       // horizonte de torres
    x = 0;
    while (x < BGW) {
      var bw = 26 + r() * 50, bh = 80 + r() * 150;
      c.fillRect(x, WALLBASE - bh, bw, bh);
      if (r() < 0.4) { c.fillRect(x + bw * 0.4, WALLBASE - bh - 24, 3, 24); }
      x += bw + r() * 10;
    }
    c.fillStyle = rgba(P.glow, 0.5);
    for (i = 0; i < 60; i++) { c.fillRect(r() * BGW, 260 + r() * 150, 2, 3); }
    // muro da arena com arcos
    var wall = mkCanvas(BGW, WALLBASE + 20); c = wall.getContext('2d');
    g = c.createLinearGradient(0, WALLTOP, 0, WALLBASE); g.addColorStop(0, P.wall[0]); g.addColorStop(1, P.wall[1]);
    c.fillStyle = g; c.fillRect(0, WALLTOP + 56, BGW, WALLBASE - WALLTOP - 56);
    c.fillStyle = adj(P.wall[0], -0.35); c.fillRect(0, WALLTOP + 50, BGW, 10);        // cornija
    var arches = [];
    for (x = 40; x < BGW - 80; x += 150) {
      c.fillStyle = P.crowd; c.beginPath(); c.moveTo(x, WALLBASE - 12); c.lineTo(x, WALLTOP + 150); c.arc(x + 55, WALLTOP + 150, 55, Math.PI, 0); c.lineTo(x + 110, WALLBASE - 12); c.closePath(); c.fill();
      c.strokeStyle = rgba(P.glow, 0.35); c.lineWidth = 3; c.stroke();
      arches.push(x + 55);
      c.fillStyle = adj(P.wall[0], 0.08); c.fillRect(x + 112, WALLTOP + 62, 24, WALLBASE - WALLTOP - 62);       // pilar
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 130, WALLTOP + 62, 6, WALLBASE - WALLTOP - 62);
    }
    for (x = 100; x < BGW - 100; x += 300) {   // faixas penduradas
      c.fillStyle = '#9a1428'; c.beginPath(); c.moveTo(x, WALLTOP + 6); c.lineTo(x + 46, WALLTOP + 6); c.lineTo(x + 46, WALLTOP + 100); c.lineTo(x + 23, WALLTOP + 84); c.lineTo(x, WALLTOP + 100); c.closePath(); c.fill();
      c.fillStyle = '#ffc43d'; c.fillRect(x, WALLTOP + 6, 46, 5);
      c.beginPath(); c.arc(x + 23, WALLTOP + 44, 11, 0, 7); c.strokeStyle = '#ffc43d'; c.lineWidth = 3; c.stroke();
    }
    // chão
    var fl = mkCanvas(W, H - WALLBASE + 4); c = fl.getContext('2d');
    g = c.createLinearGradient(0, 0, 0, fl.height); g.addColorStop(0, P.floor[0]); g.addColorStop(1, P.floor[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, fl.height);
    c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 1;
    for (i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(W / 2 + i * 22, 0); c.lineTo(W / 2 + i * 120, fl.height); c.stroke(); }
    for (i = 0; i < 6; i++) { var yy = 4 + Math.pow(i / 5, 1.8) * (fl.height - 6); c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke(); }
    c.strokeStyle = rgba(P.glow, 0.55); c.lineWidth = 3;
    c.beginPath(); c.ellipse(W / 2, FLOOR - WALLBASE + 8, 360, 26, 0, 0, 7); c.stroke();
    c.strokeStyle = rgba(P.glow, 0.2); c.lineWidth = 9; c.stroke();
    c.fillStyle = rgba(P.glow, 0.5); c.fillRect(0, 0, W, 3);
    return { sky: sky, wall: wall, floor: fl, arches: arches, pal: P };
  }
  function getBg(pi) { if (!bgCache[pi]) { bgCache[pi] = buildBg(pi); } return bgCache[pi]; }

  function drawBackground(c, t) {
    var pi = G.bg, B = getBg(pi), P = B.pal;
    var mid = G.fighters.length ? (G.fighters[0].x + G.fighters[1].x) / 2 : W / 2, off = (mid - W / 2);
    c.drawImage(B.sky, -110 - off * 0.04, 0);
    c.drawImage(B.wall, -110 - off * 0.12, 0);
    // torcidas nos arcos (sobem e descem em tempos diferentes)
    var base = -110 - off * 0.12;
    c.fillStyle = P.crowd;
    for (var i = 0; i < B.arches.length; i++) {
      var ax = base + B.arches[i];
      if (ax < -60 || ax > W + 60) { continue; }
      for (var j = 0; j < 5; j++) {
        var bob = reducedFx ? 0 : Math.sin(t * 0.07 + i * 1.7 + j * 2.1) * (G.mode === 'ko' || G.superT > 0 ? 7 : 3);
        var px = ax - 36 + j * 18, py = WALLBASE - 58 - (j % 2) * 8 + bob;
        c.beginPath(); c.arc(px, py, 8, 0, 7); c.fill();
        c.fillRect(px - 9, py + 6, 18, 60);
      }
      c.fillStyle = rgba(P.glow, 0.55);
      for (j = 0; j < 3; j++) { c.fillRect(ax - 30 + j * 30 + Math.sin(t * 0.1 + j) * 1.5, WALLBASE - 78 - ((i + j) % 2) * 10, 3, 3); }
      c.fillStyle = P.crowd;
    }
    // tochas
    for (i = 0; i < B.arches.length; i += 2) {
      var tx = base + B.arches[i] + 78;
      if (tx < -20 || tx > W + 20) { continue; }
      var fl = reducedFx ? 1 : 1 + Math.sin(t * 0.3 + i * 5) * 0.18 + Math.sin(t * 0.77 + i) * 0.1;
      c.fillStyle = '#2a1a14'; c.fillRect(tx - 3, WALLBASE - 150, 6, 30);
      var g = c.createRadialGradient(tx, WALLBASE - 160, 2, tx, WALLBASE - 160, 70 * fl);
      g.addColorStop(0, 'rgba(255,200,90,.7)'); g.addColorStop(1, 'rgba(255,120,40,0)');
      c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(tx - 80, WALLBASE - 240, 160, 160); c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#ffd36a'; c.beginPath(); c.ellipse(tx, WALLBASE - 160, 6 * fl, 12 * fl, 0, 0, 7); c.fill();
      c.fillStyle = '#ff8a3a'; c.beginPath(); c.ellipse(tx, WALLBASE - 158, 4 * fl, 8 * fl, 0, 0, 7); c.fill();
    }
    c.drawImage(B.floor, 0, WALLBASE - 2);
    // feixes de luz
    if (!reducedFx) {
      c.globalCompositeOperation = 'lighter';
      for (i = 0; i < 2; i++) {
        var sx = i ? 780 : 180, sw = Math.sin(t * 0.012 + i * 3) * 60;
        var lg = c.createLinearGradient(sx, 0, sx + sw, WALLBASE);
        lg.addColorStop(0, rgba(P.glow, 0.12)); lg.addColorStop(1, rgba(P.glow, 0));
        c.fillStyle = lg; c.beginPath(); c.moveTo(sx - 12, 0); c.lineTo(sx + 12, 0); c.lineTo(sx + sw + 90, WALLBASE); c.lineTo(sx + sw - 90, WALLBASE); c.closePath(); c.fill();
      }
      c.globalCompositeOperation = 'source-over';
    }
  }
  function drawForeground(c) {
    var P = PAL[G.bg], mid = G.fighters.length ? (G.fighters[0].x + G.fighters[1].x) / 2 : W / 2, off = (mid - W / 2) * -0.1;
    [[-30 + off, 1], [W - 24 + off, -1]].forEach(function (p) {
      var g = c.createLinearGradient(p[0], 0, p[0] + 54, 0);
      g.addColorStop(p[1] > 0 ? 0 : 1, 'rgba(6,4,12,.95)'); g.addColorStop(p[1] > 0 ? 1 : 0, 'rgba(6,4,12,.7)');
      c.fillStyle = g; c.fillRect(p[0], 0, 54, H);
      c.fillStyle = rgba(P.glow, 0.5); c.fillRect(p[0] + (p[1] > 0 ? 50 : 0), 0, 3, H);
    });
  }

  /* ----- esqueleto e poses ----- */
  function mergePose(a, b) { var o = {}, i; for (i = 0; i < POSE_KEYS.length; i++) { var k = POSE_KEYS[i]; o[k] = b && b[k] !== undefined ? b[k] : a[k]; } return o; }
  function lerpPose(a, b, t) { var o = {}, i; for (i = 0; i < POSE_KEYS.length; i++) { var k = POSE_KEYS[i]; o[k] = lerp(a[k], b[k] !== undefined ? b[k] : a[k], t); } return o; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  var baseCache = {};
  function basePose(def) { return baseCache[def.id] || (baseCache[def.id] = mergePose(BASE, def.stance)); }

  function poseOf(f) {
    var def = f.def, B = basePose(def), s = f.animT, P, sw, ph, i;
    var breathe = reducedFx ? 0 : Math.sin(s * 0.09);
    var vxm = f.vx * f.face;
    switch (f.state) {
      case 'free':
        if (f.crouch) {
          P = mergePose(B, { drop: 44, t: 24, a1: 70, a2: 130, b1: 60, b2: 130, f1: 70, f2: -62, g1: 30, g2: -70, h: -6 });
          if (def.hover) { P.f1 = 12; P.f2 = 30; P.g1 = -6; P.g2 = 26; P.drop = 22; P.oy = 0; }
        } else if (f.guard) {
          P = mergePose(B, { t: 12, a1: 60, a2: 150, b1: 55, b2: 150, drop: B.drop + 6, h: 4, f1: 22, g1: -22 });
        } else if (Math.abs(f.vx) > 0.15) {
          ph = s * 0.2 * Math.max(0.6, def.spd / 3) * (vxm >= 0 ? 1 : -1); sw = Math.sin(ph);
          P = mergePose(B, {});
          if (def.hover) {
            P.t = 14 * (vxm >= 0 ? 1 : -0.4); P.f1 = 10 + 6 * sw; P.g1 = -6 - 6 * sw; P.f2 = 24; P.g2 = 20; P.drop = 0;
          } else {
            P.f1 = 4 + 32 * sw; P.g1 = 4 - 32 * sw;
            P.f2 = P.f1 - 8 - 34 * Math.max(0, -Math.cos(ph)); P.g2 = P.g1 - 8 - 34 * Math.max(0, Math.cos(ph));
            P.drop = B.drop + 3 + 3 * Math.abs(Math.cos(ph));
            P.a1 = B.a1 + 8 * sw; P.b1 = B.b1 - 8 * sw;
          }
        } else {
          P = mergePose(B, {});
          P.drop = B.drop + breathe * 1.6; P.a1 = B.a1 + breathe * 2.5; P.b1 = B.b1 - breathe * 2.5; P.t = B.t + breathe * 1.2;
          if (def.hover) { P.f1 = B.f1 + breathe * 3; P.g1 = B.g1 - breathe * 3; }
        }
        P.oy = (P.oy || 0) + (f.hv || 0);
        break;
      case 'air':
        P = f.vy > 0
          ? mergePose(B, { t: 4, f1: 62, f2: -42, g1: 18, g2: -70, a1: 80, a2: 120, b1: 70, b2: 110, drop: 0 })
          : mergePose(B, { t: 4, f1: 26, f2: 4, g1: -14, g2: -26, a1: 110, a2: 140, b1: 100, b2: 130, drop: 0 });
        if (def.id === 'tirano' || def.id === 'robo') { P.f1 = f.vy > 0 ? 30 : 12; P.f2 = -10; P.g1 = -6; P.g2 = -14; P.a1 = B.a1; P.a2 = B.a2; }
        if (def.hover) { P.f1 = 8; P.f2 = 24; P.g1 = -8; P.g2 = 20; P.a1 = 120; P.a2 = 150; P.b1 = 110; P.b2 = 150; }
        break;
      case 'dash':
        P = mergePose(B, { t: 30 * (f.dashDir * f.face), drop: 22, f1: 50, f2: -10, g1: -36, g2: -20, a1: 20, a2: 40 });
        if (def.dash.kind === 'leap') { P.f1 = 80; P.f2 = -60; P.g1 = 40; P.g2 = -80; P.drop = 0; P.rot = 0; }
        break;
      case 'atk': {
        var a = f.atk, mv = a.mv, A = ANIMS[mv.anim] || ANIMS.jab, n = a.n, W0 = mergePose(B, A.w), H0 = mergePose(B, A.h), pe;
        if (mv.endOnLand) {
          pe = ease((n - mv.s + 3) / 5);
          P = n < mv.s ? lerpPose(B, W0, ease(n / mv.s)) : lerpPose(W0, H0, pe);
          if (n >= mv.s && a.land === undefined) { P.rot = (n - mv.s) * (mv.anim === 'spin' ? 34 : 0); }
          if (a.land !== undefined) { P = lerpPose(H0, B, ease((n - a.land) / mv.r)); P.rot = 0; }
        } else if (n < mv.s) { P = lerpPose(B, W0, ease(n / Math.max(1, mv.s))); }
        else if (n < mv.s + mv.a) { P = lerpPose(W0, H0, ease((n - mv.s + 1) / Math.max(1, Math.min(mv.a, 3)))); }
        else {
          var holdLong = mv.cost || mv.sup || mv.fx === 'burst';
          var rp = (n - mv.s - mv.a) / Math.max(1, mv.r);
          P = holdLong ? (rp < 0.55 ? H0 : lerpPose(H0, B, ease((rp - 0.55) / 0.45))) : lerpPose(H0, B, ease(rp));
        }
        if (mv.anim === 'fly') { P.rot = 76 * ease((n - 4) / 12) * (n < mv.s + mv.a + 8 ? 1 : 1 - ease((n - mv.s - mv.a - 8) / 8)); P.t = 0; }
        if (def.hover && (mv.fx === 'burst' || mv.anim === 'cast' || mv.anim === 'power')) { P.oy = (P.oy || 0) + 14; }
        break;
      }
      case 'hurt':
        P = mergePose(B, { t: -22, h: -16, a1: -30, a2: 30, b1: -20, b2: 40, f1: 12, f2: -14, g1: -22, g2: -30, drop: 8 });
        if (f.kdPend || f.y > 4) { P = mergePose(B, { t: -44, h: -20, a1: -60, a2: -20, b1: -50, b2: -10, f1: 50, f2: 20, g1: 30, g2: 10, drop: 0, oy: 0 }); }
        break;
      case 'bstun':
        P = mergePose(B, { t: 4, a1: 60, a2: 150, b1: 55, b2: 150, f1: 20, g1: -24, drop: 12 });
        break;
      case 'down':
        P = mergePose(B, { t: 0, h: 0, a1: -50, a2: -40, b1: -70, b2: -60, f1: 6, f2: 8, g1: -4, g2: -6, drop: 0, rot: -90 }); P.lying = true;
        break;
      case 'getup':
        P = mergePose(B, { t: 20, drop: 40, f1: 60, f2: -60, g1: 20, g2: -70, a1: 60, a2: 90 });
        P = lerpPose(P, B, ease(f.n / 18)); P.lying = false;
        break;
      case 'ko':
        P = mergePose(B, { t: 0, a1: -60, a2: -40, b1: -80, b2: -50, f1: 8, f2: 10, g1: -4, g2: -6, drop: 0, rot: f.y > 10 ? -40 : -90 }); P.lying = f.y <= 10;
        break;
      case 'win':
        P = mergePose(B, { t: -4, a1: 150, a2: 160, b1: 20, b2: 80, f1: 14, g1: -14, drop: 2 + Math.sin(s * 0.15) * 1.5 });
        if (def.hover) { P.oy = 18; }
        break;
      default:
        P = mergePose(B, {});
        P.drop = B.drop + breathe * 1.6;
        if (def.hover) { P.oy = 16 + breathe * 2; }
    }
    return P;
  }

  function skel(def, P) {
    var h = def.h, L = def.look, J = {}, thigh = h * 0.215 * L.legs, shin = h * 0.205 * L.legs, torso = h * 0.3, hr = h * 0.112 * L.head;
    var up = h * 0.15 * L.arms, fo = h * 0.15 * L.arms;
    function dx(a) { return Math.sin(a * RAD); }
    function dy(a) { return Math.cos(a * RAD); }
    var dF = thigh * dy(P.f1) + shin * dy(P.f2), dB = thigh * dy(P.g1) + shin * dy(P.g2);
    var hipH = Math.max(dF, dB) - P.drop + P.oy;
    if (P.lying) { hipH = 14; }
    J.hip = { x: P.ox, y: -hipH };
    J.sh = { x: J.hip.x + torso * dx(P.t), y: J.hip.y - torso * dy(P.t) };
    J.head = { x: J.sh.x + hr * 1.02 * dx(P.t + P.h), y: J.sh.y - hr * 1.02 * dy(P.t + P.h), r: hr };
    var sF = { x: J.sh.x + 2, y: J.sh.y + 5 }, sB = { x: J.sh.x - 2, y: J.sh.y + 5 };
    J.sF = sF; J.sB = sB;
    J.elF = { x: sF.x + up * dx(P.a1), y: sF.y + up * dy(P.a1) }; J.hF = { x: J.elF.x + fo * dx(P.a2), y: J.elF.y + fo * dy(P.a2) };
    J.elB = { x: sB.x + up * dx(P.b1), y: sB.y + up * dy(P.b1) }; J.hB = { x: J.elB.x + fo * dx(P.b2), y: J.elB.y + fo * dy(P.b2) };
    J.knF = { x: J.hip.x + 2 + thigh * dx(P.f1), y: J.hip.y + thigh * dy(P.f1) }; J.ftF = { x: J.knF.x + shin * dx(P.f2), y: J.knF.y + shin * dy(P.f2) };
    J.knB = { x: J.hip.x - 2 + thigh * dx(P.g1), y: J.hip.y + thigh * dy(P.g1) }; J.ftB = { x: J.knB.x + shin * dx(P.g2), y: J.knB.y + shin * dy(P.g2) };
    J.limb = h * 0.068 * L.build; J.tw = h * 0.19 * L.build; J.t = P.t; J.torso = torso; J.up = up; J.fo = fo; J.P = P;
    return J;
  }

  function limb(c, p0, p1, p2, w, col, outline) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(p0.x, p0.y); c.lineTo(p1.x, p1.y); if (p2) { c.lineTo(p2.x, p2.y); }
    c.strokeStyle = outline; c.lineWidth = w + 5; c.stroke();
    c.strokeStyle = col; c.lineWidth = w; c.stroke();
  }
  function blob(c, x, y, r, col, outline) {
    c.beginPath(); c.arc(x, y, r + 2.4, 0, 7); c.fillStyle = outline; c.fill();
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill();
  }
  function poly(c, pts, col, outline) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) { c.lineTo(pts[i][0], pts[i][1]); }
    c.closePath();
    if (outline) { c.lineWidth = 4; c.strokeStyle = outline; c.lineJoin = 'round'; c.stroke(); }
    c.fillStyle = col; c.fill();
  }
  function lineSeg(c, a, b, w, col) { c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.stroke(); }
  function dirOf(a, b) { var dx = b.x - a.x, dy = b.y - a.y, l = Math.sqrt(dx * dx + dy * dy) || 1; return { x: dx / l, y: dy / l }; }

  /* ----- um lutador completo ----- */
  function drawFighter(c, f, X, Y, sc, alpha, forceT) {
    var def = f.def, L = def.look, P = poseOf(f), J = skel(def, P), s = forceT !== undefined ? forceT : f.animT;
    var skin = L.skin, suit = L.suit, suit2 = L.suit2, acc = L.accent, id = L.deco;
    var lw = J.limb, outline = OUT;
    c.save();
    c.translate(X, Y); c.scale(f.face * sc, sc);
    if (alpha !== undefined && alpha < 1) { c.globalAlpha = alpha; }
    if (P.rot) { c.translate(J.hip.x, J.hip.y); c.rotate(P.rot * RAD); c.translate(-J.hip.x, -J.hip.y); }
    var hurt = f.flash > 0;
    var wind = reducedFx ? 0 : Math.sin(s * 0.12);

    // sombra deslocada no chão é feita fora; aqui só o corpo
    // --- peças de trás ---
    if (id === 'tirano') {                      // capa vermelha
      var cx0 = J.sh.x - 4, cy0 = J.sh.y + 2, fl = (Math.abs(f.vx) > 0.2 ? 18 : 6) + wind * 4;
      poly(c, [[cx0, cy0], [cx0 - 30 - fl, cy0 + 60], [cx0 - 38 - fl * 1.2, J.hip.y + 52 + wind * 3], [cx0 - 6, J.hip.y + 40], [cx0 + 10, cy0 + 20]], '#b3162a', outline);
      c.beginPath(); c.moveTo(cx0 - 10, cy0 + 24); c.lineTo(cx0 - 26 - fl, J.hip.y + 40); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 3; c.stroke();
    }
    if (id === 'feiticeira') {                  // cabelo comprido e manto
      var hx = J.head.x - 4, hy = J.head.y - 2, sway = Math.abs(f.vx) > 0.2 ? 14 : 0;
      c.beginPath(); c.moveTo(hx + 6, hy - 14);
      c.bezierCurveTo(hx - 34 - sway, hy - 6 + wind * 4, hx - 40 - sway, hy + 50, hx - 24 - sway - wind * 5, hy + 84);
      c.bezierCurveTo(hx - 10, hy + 54, hx + 4, hy + 30, hx + 8, hy + 12); c.closePath();
      c.fillStyle = L.hair; c.fill(); c.lineWidth = 3.5; c.strokeStyle = outline; c.stroke();
      poly(c, [[J.sh.x - 4, J.sh.y + 4], [J.sh.x - 34 - sway - wind * 4, J.hip.y + 70], [J.hip.x - 8, J.hip.y + 82], [J.sh.x + 8, J.sh.y + 16]], '#3a0a1c', outline);
    }
    if (id === 'cacadora') {                    // capa curta
      var fl2 = Math.abs(f.vx) > 0.2 ? 14 : 4;
      poly(c, [[J.sh.x - 2, J.sh.y + 2], [J.sh.x - 22 - fl2, J.hip.y + 6 + wind * 3], [J.hip.x - 6, J.hip.y + 20], [J.sh.x + 6, J.sh.y + 14]], '#1a1422', outline);
    }
    if (id === 'ninja') {                       // lenço ao vento
      var lx = J.head.x - J.head.r * 0.8, ly = J.head.y + 2, tl = 34 + (Math.abs(f.vx) > 0.2 ? 18 : 0);
      c.beginPath(); c.moveTo(lx, ly); c.quadraticCurveTo(lx - tl * 0.6, ly - 8 + wind * 6, lx - tl, ly + 6 + wind * 8);
      c.quadraticCurveTo(lx - tl * 0.6, ly + 12, lx, ly + 9); c.fillStyle = acc; c.fill(); c.lineWidth = 3; c.strokeStyle = outline; c.stroke();
      lineSeg(c, { x: J.sh.x - 10, y: J.sh.y - 10 }, { x: J.sh.x + 14, y: J.sh.y + 22 }, 4, '#8c8ca8');     // espada nas costas
    }
    if (id === 'robo') {
      c.fillStyle = '#2a3040'; c.fillRect(J.sh.x - J.tw * 0.7, J.sh.y - 4, 12, 18);
    }
    // braço de trás e perna de trás
    var darkSuit = adj(suit2, -0.1);
    limb(c, J.hip, J.knB, J.ftB, lw, id === 'chefao' ? '#e9e2d0' : (id === 'amazona' || id === 'feiticeira' ? skin : (id === 'tirano' ? adj(suit, -0.25) : suit2)), outline);
    blob(c, J.ftB.x + 3, J.ftB.y - 2, lw * 0.72, id === 'robo' ? '#3a4152' : adj(suit2, -0.25), outline);
    limb(c, J.sB, J.elB, J.hB, lw * 0.9, id === 'ninja' ? '#2a2a3a' : (id === 'chefao' || id === 'amazona' || id === 'feiticeira' ? skin : suit), outline);
    blob(c, J.hB.x, J.hB.y, lw * 0.62, id === 'robo' ? '#3a4152' : (id === 'aracnideo' || id === 'tirano' || id === 'ninja' || id === 'cacadora' ? suit2 : skin), outline);

    // --- tronco ---
    var cs = Math.cos(J.t * RAD), sn = Math.sin(J.t * RAD), hipW = J.tw * 0.42, shW = J.tw * 0.52;
    var tp = [[J.hip.x - hipW * cs, J.hip.y - hipW * sn], [J.hip.x + hipW * cs, J.hip.y + hipW * sn], [J.sh.x + shW * cs, J.sh.y + shW * sn], [J.sh.x - shW * cs, J.sh.y - shW * sn]];
    var torsoCol = id === 'chefao' ? '#f1ece0' : id === 'amazona' ? '#1f7a45' : id === 'robo' ? '#6c768c' : suit;
    if (hurt) { torsoCol = '#ffffff'; }
    if (id === 'robo') {
      poly(c, tp, torsoCol, outline);
      var mx = (J.hip.x + J.sh.x) / 2, my = (J.hip.y + J.sh.y) / 2 - 2;
      c.fillStyle = '#2a3040'; c.fillRect(mx - 9, my - 10, 18, 22);
      var rg = c.createRadialGradient(mx, my, 1, mx, my, 12); rg.addColorStop(0, '#d8f8ff'); rg.addColorStop(1, L.accent);
      c.fillStyle = rg; c.beginPath(); c.arc(mx, my, 7 + (reducedFx ? 0 : Math.sin(s * 0.12) * 0.9), 0, 7); c.fill();
      lineSeg(c, tp[0] ? { x: tp[0][0], y: tp[0][1] - 6 } : J.hip, { x: tp[1][0], y: tp[1][1] - 6 }, 3, '#2a3040');
    } else {
      poly(c, tp, torsoCol, outline);
      // acabamento do traje
      var m2 = { x: (J.hip.x + J.sh.x) / 2, y: (J.hip.y + J.sh.y) / 2 };
      if (id === 'aracnideo') {
        lineSeg(c, { x: J.sh.x - 6, y: J.sh.y + 4 }, { x: J.hip.x + 4, y: J.hip.y - 4 }, 2, suit2);
        lineSeg(c, { x: J.sh.x + 8, y: J.sh.y + 6 }, { x: J.hip.x - 3, y: J.hip.y - 6 }, 2, suit2);
        c.beginPath(); c.arc(m2.x + 1, m2.y + 4, 7, 0, 7); c.fillStyle = suit2; c.fill();
        lineSeg(c, { x: m2.x - 9, y: m2.y + 4 }, { x: m2.x + 11, y: m2.y + 4 }, 1.6, acc);
        lineSeg(c, { x: m2.x + 1, y: m2.y - 5 }, { x: m2.x + 1, y: m2.y + 13 }, 1.6, acc);
      } else if (id === 'tirano') {
        poly(c, [[m2.x - 11, m2.y - 6], [m2.x + 11, m2.y - 6], [m2.x + 8, m2.y + 10], [m2.x, m2.y + 16], [m2.x - 8, m2.y + 10]], suit2, outline);
        lineSeg(c, { x: m2.x - 6, y: m2.y + 4 }, { x: m2.x, y: m2.y - 2 }, 2.4, '#7a1020'); lineSeg(c, { x: m2.x, y: m2.y - 2 }, { x: m2.x + 6, y: m2.y + 4 }, 2.4, '#7a1020');
      } else if (id === 'chefao') {
        poly(c, [[J.sh.x - 2, J.sh.y + 2], [J.sh.x + 9, J.sh.y + 2], [J.hip.x + 4, J.hip.y - 6], [J.hip.x - 4, J.hip.y - 6]], acc, null);
        lineSeg(c, { x: J.sh.x + 4, y: J.sh.y + 4 }, { x: J.hip.x + 1, y: J.hip.y - 14 }, 3.5, '#1a1218');
        c.beginPath(); c.arc(J.sh.x + 6, J.sh.y + 8, 3, 0, 7); c.strokeStyle = suit2; c.lineWidth = 2; c.stroke();
      } else if (id === 'ninja') {
        lineSeg(c, { x: J.hip.x - hipW, y: J.hip.y - 4 }, { x: J.hip.x + hipW, y: J.hip.y - 4 }, 4, acc);
      } else if (id === 'amazona') {
        poly(c, [[J.hip.x - hipW - 2, J.hip.y - 6], [J.hip.x + hipW + 2, J.hip.y - 6], [J.hip.x + hipW + 10, J.hip.y + 26], [J.hip.x - hipW - 8, J.hip.y + 26]], '#7a4a22', outline);
        lineSeg(c, { x: J.hip.x - hipW - 6, y: J.hip.y + 18 }, { x: J.hip.x + hipW + 6, y: J.hip.y + 18 }, 3, acc);
        poly(c, [[J.sh.x - 6, J.sh.y + 4], [J.sh.x + 8, J.sh.y + 4], [J.sh.x + 5, J.sh.y + 16], [J.sh.x - 4, J.sh.y + 16]], '#e8b73a', null);
      } else if (id === 'feiticeira') {
        poly(c, [[J.hip.x - hipW - 4, J.hip.y - 4], [J.hip.x + hipW + 8, J.hip.y - 4], [J.hip.x + hipW + 18 + wind * 3, J.hip.y + 52], [J.hip.x - hipW - 14 - wind * 3, J.hip.y + 56]], suit, outline);
        lineSeg(c, { x: J.hip.x - hipW, y: J.hip.y }, { x: J.hip.x + hipW, y: J.hip.y }, 4, acc);
        c.beginPath(); c.arc(m2.x + 2, m2.y + 2, 4, 0, 7); c.fillStyle = acc; c.fill();
      } else if (id === 'cacadora') {
        lineSeg(c, { x: J.sh.x - 6, y: J.sh.y + 4 }, { x: J.hip.x + 8, y: J.hip.y - 6 }, 3.5, '#4a2a6a');
        lineSeg(c, { x: J.hip.x - hipW, y: J.hip.y - 4 }, { x: J.hip.x + hipW, y: J.hip.y - 4 }, 4, acc);
      }
    }
    // perna da frente
    limb(c, J.hip, J.knF, J.ftF, lw * 1.04, id === 'chefao' ? '#f1ece0' : (id === 'amazona' || id === 'feiticeira' ? skin : (id === 'ninja' ? '#222230' : (id === 'tirano' ? adj(suit, -0.12) : suit2))), outline);
    blob(c, J.ftF.x + 4, J.ftF.y - 2, lw * 0.8, id === 'robo' ? '#4a5266' : (id === 'chefao' ? '#241a18' : adj(suit2, -0.3)), outline);
    if (id === 'robo') { blob(c, J.knF.x, J.knF.y, lw * 0.55, '#3a4152', outline); blob(c, J.knB.x, J.knB.y, lw * 0.5, '#3a4152', outline); }
    if (id === 'tirano') { blob(c, J.ftF.x + 3, J.ftF.y - 8, lw * 0.5, '#d4a017', outline); }

    // --- cabeça ---
    var hd = J.head, hr = hd.r, face = hd;
    c.save();
    c.translate(hd.x, hd.y); c.rotate((J.t + J.P.h) * RAD * 0.8);
    var headCol = hurt ? '#ffffff' : skin;
    if (id === 'aracnideo') { headCol = suit; }
    if (id === 'robo') { headCol = '#7c869c'; }
    if (id === 'ninja') { headCol = '#1b1b26'; }
    if (id === 'robo') {
      c.fillStyle = outline; c.fillRect(-hr - 2.5, -hr - 2.5, hr * 2 + 5, hr * 2 + 5);
      c.fillStyle = headCol; c.fillRect(-hr, -hr, hr * 2, hr * 2);
      c.fillStyle = '#10141e'; c.fillRect(-hr * 0.2, -hr * 0.5, hr * 1.25, hr * 0.7);
      c.fillStyle = L.accent; c.fillRect(hr * 0.1, -hr * 0.3, hr * 0.85, hr * 0.28);
      lineSeg(c, { x: -hr * 0.2, y: -hr }, { x: -hr * 0.2, y: -hr - 12 }, 3, '#2a3040'); blob(c, -hr * 0.2, -hr - 13, 3, '#ff5a5a', outline);
    } else {
      blob(c, 0, 0, hr, headCol, outline);
      if (id === 'aracnideo') {
        c.fillStyle = acc; c.strokeStyle = outline; c.lineWidth = 2;
        c.beginPath(); c.moveTo(hr * 0.05, -hr * 0.42); c.lineTo(hr * 0.9, -hr * 0.28); c.lineTo(hr * 0.78, hr * 0.12); c.lineTo(hr * 0.12, hr * 0.02); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(-hr * 0.55, -hr * 0.3); c.lineTo(-hr * 0.1, -hr * 0.38); c.lineTo(-hr * 0.05, hr * 0.0); c.lineTo(-hr * 0.5, hr * 0.08); c.closePath(); c.fill(); c.stroke();
        for (var wi = 0; wi < 3; wi++) { lineSeg(c, { x: 0, y: -hr }, { x: hr * 0.9 * Math.cos(0.5 + wi * 0.7), y: hr * 0.9 * Math.sin(0.5 + wi * 0.7) - hr * 0.1 }, 1, 'rgba(28,34,48,.55)'); }
      } else if (id === 'ninja') {
        c.fillStyle = skin; c.fillRect(-hr * 0.2, -hr * 0.34, hr * 1.2, hr * 0.5);
        c.fillStyle = '#10101a'; c.fillRect(hr * 0.3, -hr * 0.22, hr * 0.55, hr * 0.17);
        c.fillStyle = '#ffffff'; c.fillRect(hr * 0.55, -hr * 0.2, hr * 0.2, hr * 0.12);
        lineSeg(c, { x: -hr * 0.1, y: -hr * 0.46 }, { x: hr * 0.95, y: -hr * 0.52 }, 3, acc);
      } else if (id === 'tirano') {
        c.fillStyle = L.hair; c.beginPath(); c.arc(0, -hr * 0.15, hr * 1.02, Math.PI * 1.05, Math.PI * 1.98); c.fill();
        c.fillStyle = '#ff3a3a'; c.fillRect(hr * 0.3, -hr * 0.2, hr * 0.45, hr * 0.17);
        lineSeg(c, { x: hr * 0.2, y: -hr * 0.38 }, { x: hr * 0.85, y: -hr * 0.28 }, 3, L.hair);
        lineSeg(c, { x: hr * 0.35, y: hr * 0.38 }, { x: hr * 0.7, y: hr * 0.38 }, 2, '#6a3a2a');
      } else if (id === 'chefao') {
        c.fillStyle = L.hair; c.beginPath(); c.arc(0, -hr * 0.1, hr * 1.04, Math.PI * 1.02, Math.PI * 1.95); c.lineTo(hr * 0.2, -hr * 0.5); c.closePath(); c.fill();
        c.fillStyle = '#0c0a10'; c.fillRect(hr * 0.1, -hr * 0.28, hr * 0.92, hr * 0.32);
        lineSeg(c, { x: hr * 0.1, y: -hr * 0.2 }, { x: -hr * 0.7, y: -hr * 0.3 }, 2.5, '#0c0a10');
        lineSeg(c, { x: hr * 0.3, y: hr * 0.42 }, { x: hr * 0.75, y: hr * 0.36 }, 2.2, '#5a2a22');
        c.fillStyle = '#c9a24a'; c.fillRect(-hr * 0.6, hr * 0.85, hr * 1.2, 3);
      } else if (id === 'amazona') {
        c.fillStyle = L.hair; c.beginPath(); c.arc(0, -hr * 0.1, hr * 1.04, Math.PI * 1.0, Math.PI * 2.0); c.fill();
        c.strokeStyle = acc; c.lineWidth = 3; c.beginPath(); c.moveTo(-hr * 0.9, -hr * 0.45); c.lineTo(hr * 0.95, -hr * 0.55); c.stroke();
        // trança
        c.beginPath(); c.moveTo(-hr * 0.8, -hr * 0.2); c.bezierCurveTo(-hr * 1.6, hr * 0.2 + wind * 3, -hr * 1.9, hr * 1.4, -hr * 1.5 - wind * 6, hr * 2.3);
        c.lineWidth = 7; c.strokeStyle = outline; c.stroke(); c.lineWidth = 4; c.strokeStyle = L.hair; c.stroke();
        c.fillStyle = '#10080a'; c.fillRect(hr * 0.35, -hr * 0.18, hr * 0.3, hr * 0.22);
        lineSeg(c, { x: hr * 0.2, y: -hr * 0.34 }, { x: hr * 0.75, y: -hr * 0.3 }, 2.2, L.hair);
        lineSeg(c, { x: hr * 0.3, y: hr * 0.38 }, { x: hr * 0.7, y: hr * 0.36 }, 2, '#6a2a22');
      } else if (id === 'feiticeira') {
        c.fillStyle = L.hair; c.beginPath(); c.arc(0, -hr * 0.12, hr * 1.06, Math.PI * 1.0, Math.PI * 2.0); c.fill();
        c.fillStyle = '#10080a'; c.fillRect(hr * 0.35, -hr * 0.2, hr * 0.3, hr * 0.22);
        lineSeg(c, { x: hr * 0.2, y: -hr * 0.36 }, { x: hr * 0.8, y: -hr * 0.28 }, 2.2, L.hair);
        lineSeg(c, { x: hr * 0.35, y: hr * 0.4 }, { x: hr * 0.68, y: hr * 0.38 }, 2, '#a1122e');
        poly(c, [[-hr * 0.3, -hr * 1.0], [-hr * 0.55, -hr * 1.65], [-hr * 0.05, -hr * 1.1]], acc, outline);
        poly(c, [[hr * 0.1, -hr * 1.04], [hr * 0.35, -hr * 1.7], [hr * 0.5, -hr * 1.0]], acc, outline);
      } else if (id === 'cacadora') {
        c.fillStyle = '#26202e'; c.beginPath(); c.arc(-hr * 0.1, -hr * 0.1, hr * 1.1, Math.PI * 0.85, Math.PI * 2.0); c.lineTo(hr * 1.0, hr * 0.1); c.lineTo(hr * 0.1, hr * 0.3); c.closePath(); c.fill();
        c.lineWidth = 2.4; c.strokeStyle = outline; c.stroke();
        c.fillStyle = skin; c.beginPath(); c.ellipse(hr * 0.42, hr * 0.12, hr * 0.5, hr * 0.5, 0, 0, 7); c.fill();
        c.fillStyle = '#10080a'; c.fillRect(hr * 0.42, -hr * 0.02, hr * 0.28, hr * 0.2);
        lineSeg(c, { x: hr * 0.2, y: -hr * 0.12 }, { x: hr * 0.78, y: -hr * 0.1 }, 2, '#1a1220');
        lineSeg(c, { x: hr * 0.45, y: hr * 0.5 }, { x: hr * 0.72, y: hr * 0.48 }, 2, '#6a2a3a');
      }
      // expressão
      if (f.state === 'hurt' || f.state === 'ko' || f.state === 'down') {
        if (id !== 'ninja' && id !== 'aracnideo') { lineSeg(c, { x: hr * 0.3, y: -hr * 0.2 }, { x: hr * 0.7, y: hr * 0.04 }, 2.5, '#10080a'); lineSeg(c, { x: hr * 0.7, y: -hr * 0.2 }, { x: hr * 0.3, y: hr * 0.04 }, 2.5, '#10080a'); }
      }
    }
    c.restore();

    // --- braço da frente ---
    var sleeve = id === 'ninja' ? '#2a2a3a' : (id === 'chefao' || id === 'amazona' || id === 'feiticeira' ? skin : suit);
    if (id === 'chefao') { limb(c, J.sF, J.elF, null, lw * 0.95, '#f1ece0', outline); limb(c, J.elF, J.hF, null, lw * 0.9, '#f1ece0', outline); }
    else { limb(c, J.sF, J.elF, J.hF, lw * 0.95, sleeve, outline); }
    if (id === 'amazona' || id === 'cacadora' || id === 'ninja') { lineSeg(c, lerpPt(J.elF, J.hF, 0.45), lerpPt(J.elF, J.hF, 0.85), lw * 0.95 + 1, id === 'amazona' ? acc : (id === 'ninja' ? '#8c8ca8' : '#4a2a6a')); }
    var handCol = id === 'robo' ? '#3a4152' : (id === 'aracnideo' || id === 'tirano' || id === 'ninja' || id === 'cacadora' ? suit2 : skin);
    if (id === 'robo') { c.fillStyle = outline; c.fillRect(J.hF.x - lw * 0.8 - 2, J.hF.y - lw * 0.8 - 2, lw * 1.6 + 4, lw * 1.6 + 4); c.fillStyle = handCol; c.fillRect(J.hF.x - lw * 0.8, J.hF.y - lw * 0.8, lw * 1.6, lw * 1.6); }
    else { blob(c, J.hF.x, J.hF.y, lw * 0.66, handCol, outline); }

    // armas e brilhos nas mãos
    var A = f.atk, anim = (f.state === 'atk' && A) ? A.mv.anim : '';
    if (id === 'amazona') {                         // lança acompanha o antebraço
      var d1 = dirOf(J.elF, J.hF), tail = { x: J.hF.x - d1.x * 34, y: J.hF.y - d1.y * 34 }, tipS = { x: J.hF.x + d1.x * 112, y: J.hF.y + d1.y * 112 };
      lineSeg(c, tail, tipS, 6, outline); lineSeg(c, tail, tipS, 3.2, '#8a5a2a');
      poly(c, [[tipS.x + d1.x * 20, tipS.y + d1.y * 20], [tipS.x - d1.y * 6, tipS.y + d1.x * 6], [tipS.x + d1.y * 6, tipS.y - d1.x * 6]], '#e6edf5', outline);
      J.tipX = tipS.x; J.tipY = tipS.y;
    }
    if (id === 'cacadora') {
      [[J.elF, J.hF], [J.elB, J.hB]].forEach(function (p) { var d = dirOf(p[0], p[1]); var e = { x: p[1].x + d.x * 38, y: p[1].y + d.y * 38 }; lineSeg(c, p[1], e, 5.5, outline); lineSeg(c, p[1], e, 2.6, '#e6edf5'); });
    }
    if (id === 'ninja' && (anim === 'stab' || anim === 'throw')) { var dn = dirOf(J.elF, J.hF); lineSeg(c, J.hF, { x: J.hF.x + dn.x * 30, y: J.hF.y + dn.y * 30 }, 5, outline); lineSeg(c, J.hF, { x: J.hF.x + dn.x * 30, y: J.hF.y + dn.y * 30 }, 2.4, '#e6edf5'); }
    if (id === 'chefao' && anim === 'gun') {
      var dg = dirOf(J.elF, J.hF); var ge = { x: J.hF.x + dg.x * 36, y: J.hF.y + dg.y * 36 };
      lineSeg(c, J.hF, ge, 9, outline); lineSeg(c, J.hF, ge, 5.5, '#3a3d48');
      if (A && A.n >= A.mv.s && !reducedFx && (A.n % 4 < 2)) { c.fillStyle = 'rgba(255,230,120,.9)'; c.beginPath(); c.arc(ge.x + dg.x * 6, ge.y + dg.y * 6, 9, 0, 7); c.fill(); }
    }
    if (id === 'feiticeira' || (id === 'robo' && (anim === 'cannon'))) {
      var ga = anim === 'cast' || anim === 'power' || id === 'robo' ? 1 : 0.55, gcol = id === 'robo' ? '#34d6ff' : '#ff3d5a';
      c.globalCompositeOperation = 'lighter';
      [J.hF, J.hB].forEach(function (hp2, ix) {
        if (id === 'robo' && ix === 1) { return; }
        var rr = (14 + (reducedFx ? 0 : Math.sin(s * 0.2 + ix) * 3)) * (anim ? 1.5 : 1), g2 = c.createRadialGradient(hp2.x, hp2.y, 1, hp2.x, hp2.y, rr * 1.8);
        g2.addColorStop(0, rgba('#ffffff', 0.9 * ga)); g2.addColorStop(0.3, rgba(gcol, 0.7 * ga)); g2.addColorStop(1, rgba(gcol, 0));
        c.fillStyle = g2; c.beginPath(); c.arc(hp2.x, hp2.y, rr * 1.8, 0, 7); c.fill();
      });
      c.globalCompositeOperation = 'source-over';
    }
    if (id === 'aracnideo' && anim === 'cast') { lineSeg(c, J.hF, { x: J.hF.x + 22, y: J.hF.y }, 2.2, 'rgba(255,255,255,.8)'); }

    c.restore();
    return J;
  }
  function lerpPt(a, b, t) { return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) }; }

  /* ----- projéteis ----- */
  function drawProjectile(c, p, t) {
    var x = p.x, y = FLOOR - p.y, dir = p.vx >= 0 ? 1 : -1, k = p.kind;
    c.save(); c.translate(x, y);
    if (k === 'web' || k === 'webfall') {
      var len = k === 'web' ? Math.min(150, (G.frames - p.born) * 15 + 20) : 60;
      c.strokeStyle = '#f4f7ff'; c.lineWidth = 3; c.lineCap = 'round';
      if (k === 'web') {
        c.beginPath(); c.moveTo(-dir * len, 0); c.lineTo(0, 0); c.stroke();
        c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 16, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, 8, 0, 7); c.stroke();
        for (var i = 0; i < 4; i++) { var a = i * Math.PI / 4; c.beginPath(); c.moveTo(-Math.cos(a) * 17, -Math.sin(a) * 17); c.lineTo(Math.cos(a) * 17, Math.sin(a) * 17); c.stroke(); }
      } else {
        c.beginPath(); c.moveTo(0, -p.h * 0.5 - 40); c.lineTo(0, -p.h * 0.1); c.stroke();
        c.lineWidth = 1.6; c.beginPath(); c.arc(0, 8, 22, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 8, 11, 0, 7); c.stroke();
        for (var j = 0; j < 4; j++) { var b = j * Math.PI / 4; c.beginPath(); c.moveTo(-Math.cos(b) * 23, 8 - Math.sin(b) * 23); c.lineTo(Math.cos(b) * 23, 8 + Math.sin(b) * 23); c.stroke(); }
      }
    } else if (k === 'bullet') {
      var g = c.createLinearGradient(-dir * 40, 0, 0, 0); g.addColorStop(0, 'rgba(255,227,138,0)'); g.addColorStop(1, 'rgba(255,240,170,.95)');
      c.fillStyle = g; c.fillRect(Math.min(-dir * 40, 0), -3, 40, 6);
      c.fillStyle = '#fff6c8'; c.beginPath(); c.ellipse(0, 0, 9, 4.5, 0, 0, 7); c.fill();
    } else if (k === 'blade') {
      c.rotate(p.spin * 1.4);
      c.fillStyle = '#e6edf5'; c.strokeStyle = OUT; c.lineWidth = 2.4;
      for (var q = 0; q < 4; q++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(14, -4, 19, -17); c.quadraticCurveTo(8, -16, 0, -5); c.closePath(); c.fill(); c.stroke(); }
      c.fillStyle = '#e8283c'; c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fill();
    } else if (k === 'missile') {
      c.rotate(Math.atan2(-p.vy, Math.abs(p.vx)) * -dir * 0 + (p.vy * -0.15) * dir);
      c.scale(dir, 1);
      c.globalCompositeOperation = 'lighter';
      var fg = c.createRadialGradient(-34, 0, 1, -34, 0, 26); fg.addColorStop(0, 'rgba(255,230,140,.95)'); fg.addColorStop(1, 'rgba(255,90,30,0)');
      c.fillStyle = fg; c.beginPath(); c.arc(-34, 0, 26, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#c9ced8'; c.strokeStyle = OUT; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-26, -9); c.lineTo(14, -9); c.lineTo(30, 0); c.lineTo(14, 9); c.lineTo(-26, 9); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#e8283c'; c.beginPath(); c.moveTo(14, -9); c.lineTo(30, 0); c.lineTo(14, 9); c.closePath(); c.fill();
      c.fillStyle = '#5a6478'; c.beginPath(); c.moveTo(-26, -9); c.lineTo(-34, -17); c.lineTo(-14, -9); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-26, 9); c.lineTo(-34, 17); c.lineTo(-14, 9); c.closePath(); c.fill();
    } else if (k === 'bolt') {
      c.globalCompositeOperation = 'lighter';
      var bg = c.createLinearGradient(-dir * 36, 0, 0, 0); bg.addColorStop(0, 'rgba(52,214,255,0)'); bg.addColorStop(1, 'rgba(120,240,255,.95)');
      c.fillStyle = bg; c.fillRect(Math.min(-dir * 36, 0), -5, 36, 10);
      c.fillStyle = '#e8fdff'; c.beginPath(); c.ellipse(0, 0, 11, 6, 0, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
    } else if (k === 'wave') {
      c.scale(dir, 1);
      c.globalCompositeOperation = 'lighter';
      for (var w = 0; w < 3; w++) {
        c.beginPath(); c.moveTo(-18 + w * 10, -p.h / 2); c.quadraticCurveTo(26 + w * 8, 0, -18 + w * 10, p.h / 2); c.quadraticCurveTo(10 + w * 8, 0, -18 + w * 10, -p.h / 2);
        c.fillStyle = w === 0 ? 'rgba(255,61,90,.55)' : (w === 1 ? 'rgba(255,120,140,.6)' : 'rgba(255,230,235,.8)'); c.fill();
      }
      c.globalCompositeOperation = 'source-over';
    } else if (k === 'dagger') {
      c.rotate(Math.atan2(p.vx, -p.vy) * -1 + Math.PI);
      c.fillStyle = '#e6edf5'; c.strokeStyle = OUT; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(0, -26); c.lineTo(6, 6); c.lineTo(0, 14); c.lineTo(-6, 6); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#6a2a8c'; c.fillRect(-8, 10, 16, 4);
    } else if (k === 'clone') {
      c.scale(p.face, 1);
      c.globalAlpha = 0.78;
      c.fillStyle = '#10101a'; c.strokeStyle = 'rgba(232,40,60,.9)'; c.lineWidth = 2.4;
      c.beginPath(); c.ellipse(0, -52, 15, 20, 0, 0, 7); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-16, -34); c.lineTo(20, -30); c.lineTo(14, 36); c.lineTo(-14, 36); c.closePath(); c.fill(); c.stroke();
      lineSeg(c, { x: 16, y: -22 }, { x: 44, y: -34 }, 4, '#e6edf5');
      c.fillStyle = '#e8283c'; c.fillRect(2, -56, 12, 4);
      c.globalAlpha = 1;
      lineSeg(c, { x: -22, y: -10 }, { x: -70, y: -10 }, 3, 'rgba(232,40,60,.5)');
    } else if (k === 'shock') {
      c.globalCompositeOperation = 'lighter';
      var sg = c.createRadialGradient(0, 18, 4, 0, 18, 190); sg.addColorStop(0, 'rgba(157,255,154,.85)'); sg.addColorStop(1, 'rgba(157,255,154,0)');
      c.fillStyle = sg; c.fillRect(-190, -10, 380, 60); c.globalCompositeOperation = 'source-over';
    }
    c.restore();
  }

  /* ----- efeitos de golpe (raio, chicote, explosão) ----- */
  function scaleJ(J, s) {
    var o = { tipX: J.tipX !== undefined ? J.tipX * s : undefined, tipY: J.tipY !== undefined ? J.tipY * s : undefined, head: { x: J.head.x * s, y: J.head.y * s, r: J.head.r * s } }, k, ks = ['hF', 'ftF', 'hB'];
    for (k = 0; k < ks.length; k++) { o[ks[k]] = { x: J[ks[k]].x * s, y: J[ks[k]].y * s }; }
    return o;
  }
  function drawMoveFx(c, f, J0, X, Y, vs) {
    var a = f.atk; if (!a || f.state !== 'atk') { return; }
    var J = scaleJ(J0, vs);
    var mv = a.mv, n = a.n, face = f.face;
    if (mv.fx === 'beam') {
      var on = n >= mv.s && n < mv.s + mv.a;
      var eye = { x: X + face * (J.head.x + J.head.r * 0.5), y: Y + J.head.y - 2 };
      if (n < mv.s) {                                   // olhos acendendo
        c.globalCompositeOperation = 'lighter'; var gl = c.createRadialGradient(eye.x, eye.y, 1, eye.x, eye.y, 22); gl.addColorStop(0, 'rgba(255,255,255,.95)'); gl.addColorStop(1, 'rgba(255,60,60,0)');
        c.fillStyle = gl; c.globalAlpha = n / mv.s; c.beginPath(); c.arc(eye.x, eye.y, 22, 0, 7); c.fill(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      } else if (on) {
        var len = (mv.fly ? 240 : Math.min(mv.x1, 150 + (n - mv.s + 1) * 120)), th = 12 + (reducedFx ? 0 : Math.sin(n * 1.7) * 3), ex = eye.x + face * len;
        c.globalCompositeOperation = 'lighter';
        var bg = c.createLinearGradient(0, eye.y - th * 2, 0, eye.y + th * 2); bg.addColorStop(0, 'rgba(255,40,40,0)'); bg.addColorStop(0.5, 'rgba(255,200,200,.95)'); bg.addColorStop(1, 'rgba(255,40,40,0)');
        c.fillStyle = bg; c.fillRect(Math.min(eye.x, ex), eye.y - th * 2, Math.abs(ex - eye.x), th * 4);
        c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(Math.min(eye.x, ex), eye.y - 2.5, Math.abs(ex - eye.x), 5);
        var g3 = c.createRadialGradient(eye.x, eye.y, 1, eye.x, eye.y, 26); g3.addColorStop(0, 'rgba(255,255,255,.95)'); g3.addColorStop(1, 'rgba(255,60,60,0)'); c.fillStyle = g3; c.beginPath(); c.arc(eye.x, eye.y, 26, 0, 7); c.fill();
        c.globalCompositeOperation = 'source-over';
      }
    } else if (mv.fx === 'whip') {
      if (n >= mv.s - 3 && n < mv.s + mv.a + 6) {
        var hand = { x: X + face * J.hF.x, y: Y + J.hF.y }, pe = clamp((n - mv.s + 4) / 5, 0, 1), endX = hand.x + face * (mv.x1 - 40) * pe, sag = (1 - pe) * 40 + 14;
        var retract = n >= mv.s + mv.a ? 1 - (n - mv.s - mv.a) / 6 : 1; endX = hand.x + (endX - hand.x) * clamp(retract, 0, 1);
        c.globalCompositeOperation = 'lighter';
        for (var pass = 0; pass < 2; pass++) {
          c.beginPath(); c.moveTo(hand.x, hand.y); c.bezierCurveTo(hand.x + (endX - hand.x) * 0.3, hand.y - sag, hand.x + (endX - hand.x) * 0.7, hand.y + sag * 0.7, endX, hand.y - 2);
          c.lineCap = 'round'; c.strokeStyle = pass ? 'rgba(255,255,255,.95)' : 'rgba(157,255,154,.6)'; c.lineWidth = pass ? 3 : 10; c.stroke();
        }
        c.globalCompositeOperation = 'source-over';
      }
    } else if (mv.fx === 'burst') {
      if (n >= mv.s - 2 && n < mv.s + mv.a + 8) {
        var cxb = X + face * (mv.x1 * 0.62), cyb = Y - (mv.y0 + mv.y1) / 2, rr = (mv.y1 - mv.y0) * 0.5 * clamp((n - mv.s + 3) / 5, 0.2, 1);
        var fade = n < mv.s + mv.a ? 1 : 1 - (n - mv.s - mv.a) / 8;
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = clamp(fade, 0, 1);
        var gb = c.createRadialGradient(cxb, cyb, 2, cxb, cyb, rr * 1.4); gb.addColorStop(0, 'rgba(255,255,255,.95)'); gb.addColorStop(0.35, 'rgba(255,61,90,.7)'); gb.addColorStop(1, 'rgba(255,61,90,0)');
        c.fillStyle = gb; c.beginPath(); c.arc(cxb, cyb, rr * 1.4, 0, 7); c.fill();
        c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      }
    } else if (mv.fx === 'nova') {
      var cxn = X, cyn = Y - 90;
      if (n < mv.s) {
        var pr2 = n / mv.s, rad = 30 + pr2 * 210;
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = 'rgba(255,61,90,' + (0.25 + pr2 * 0.6) + ')'; c.lineWidth = 3 + pr2 * 6; c.beginPath(); c.arc(cxn, cyn, rad, 0, 7); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,' + pr2 * 0.6 + ')'; c.lineWidth = 2; c.beginPath(); c.arc(cxn, cyn, rad * 0.55, 0, 7); c.stroke();
        var gn = c.createRadialGradient(cxn, cyn, 1, cxn, cyn, 70 + pr2 * 60); gn.addColorStop(0, 'rgba(255,230,235,' + pr2 + ')'); gn.addColorStop(1, 'rgba(255,61,90,0)');
        c.fillStyle = gn; c.beginPath(); c.arc(cxn, cyn, 70 + pr2 * 60, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
      } else if (n < mv.s + mv.a + 10) {
        var q = (n - mv.s) / (mv.a + 10), rn = 240 + q * 60;
        c.globalCompositeOperation = 'lighter';
        var gx = c.createRadialGradient(cxn, cyn, 10, cxn, cyn, rn); gx.addColorStop(0, 'rgba(255,255,255,' + (0.95 - q * 0.7) + ')'); gx.addColorStop(0.5, 'rgba(255,61,90,' + (0.6 - q * 0.5) + ')'); gx.addColorStop(1, 'rgba(255,61,90,0)');
        c.fillStyle = gx; c.beginPath(); c.arc(cxn, cyn, rn, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
      }
    }
    // rastro da arma
    if (mv.trail && n >= mv.s && n < mv.s + mv.a + 2 && !G.sim) {
      var tipP = mv.tip === 'footF' ? J.ftF : (J.tipX !== undefined && f.def.id === 'amazona' ? { x: J.tipX, y: J.tipY } : J.hF);
      var tx = X + face * tipP.x, ty = Y + tipP.y;
      if (f.lastTipX !== null && f.trailFrame !== G.frames) {
        fxAdd({ k: 'trail', x: f.lastTipX, y: f.lastTipY, x2: tx, y2: ty, life: 9, max: 9, col: mv.trail, w: mv.tip === 'footF' ? 9 : 7 });
      }
      if (f.trailFrame !== G.frames) { f.lastTipX = tx; f.lastTipY = ty; f.trailFrame = G.frames; }
    }
  }

  function drawFx(c) {
    for (var i = 0; i < G.fx.length; i++) {
      var e = G.fx[i], a = e.life / e.max;
      if (e.k === 'trail') {
        c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        c.strokeStyle = rgba(e.col, 0.55 * a); c.lineWidth = e.w * a + 1; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x2, e.y2); c.stroke();
        c.globalCompositeOperation = 'source-over'; continue;
      }
      var x = e.x, y = FLOOR - e.h;
      if (e.k === 'star') {
        var s = e.size * (1 - a * 0.35); c.save(); c.translate(x, y); c.rotate(e.rot); c.globalCompositeOperation = 'lighter';
        c.fillStyle = rgba(e.col, 0.85 * a);
        c.beginPath();
        for (var j = 0; j < 8; j++) { var ang = j * Math.PI / 4, r = j % 2 ? s * 0.22 : s * 0.55; c.lineTo(Math.cos(ang) * r, Math.sin(ang) * r); }
        c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,' + a + ')'; c.beginPath(); c.arc(0, 0, s * 0.14, 0, 7); c.fill();
        c.restore(); c.globalCompositeOperation = 'source-over';
      } else if (e.k === 'ring') {
        c.strokeStyle = rgba(e.col, a * 0.9); c.lineWidth = (e.thick || 3) * a + 1; c.beginPath(); c.arc(x, y, e.size * (1 - a) * 0.9 + 6, 0, 7); c.stroke();
      } else if (e.k === 'dot') {
        c.fillStyle = rgba(e.col, a); c.beginPath(); c.arc(x, y, e.size * (0.4 + a * 0.6), 0, 7); c.fill();
      } else if (e.k === 'puff') {
        c.fillStyle = rgba(e.col, a * 0.4); c.beginPath(); c.arc(x, y, e.size * (1.4 - a * 0.6), 0, 7); c.fill();
      }
    }
  }

  /* ========== HUD ========== */
  function txt(c, s, x, y, size, col, align, stroke) {
    c.font = size + 'px ' + FONT; c.textAlign = align || 'left'; c.textBaseline = 'middle';
    if (stroke) { c.lineWidth = stroke; c.strokeStyle = OUT; c.lineJoin = 'round'; c.strokeText(s, x, y); }
    c.fillStyle = col; c.fillText(s, x, y);
  }
  function bar(c, x, y, w, h, ratio, lag, col0, col1, flip) {
    var sk = 10;
    function shape(xx, ww) {
      c.beginPath();
      if (!flip) { c.moveTo(xx, y); c.lineTo(xx + ww, y); c.lineTo(xx + ww - sk * (ww > 0 ? 1 : 0), y + h); c.lineTo(xx - sk, y + h); }
      else { c.moveTo(xx, y); c.lineTo(xx - ww, y); c.lineTo(xx - ww + sk * (ww > 0 ? 1 : 0), y + h); c.lineTo(xx + sk, y + h); }
      c.closePath();
    }
    c.fillStyle = 'rgba(8,6,16,.78)'; shape(x, w); c.fill();
    if (lag > ratio) { c.fillStyle = '#ffffff'; shape(x, w * lag); c.fill(); }
    if (ratio > 0) {
      var g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, col0); g.addColorStop(1, col1);
      c.fillStyle = g; shape(x, w * ratio); c.fill();
      c.fillStyle = 'rgba(255,255,255,.28)'; c.save(); shape(x, w * ratio); c.clip(); c.fillRect(Math.min(x, x + (flip ? -w : w)), y, w, 3); c.restore();
    }
    c.lineWidth = 3; c.strokeStyle = OUT; shape(x, w); c.stroke();
    c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.55)'; shape(x, w); c.stroke();
  }
  var hudClock = 0;
  function drawHud(c) {
    if (!G.fighters.length) { return; }
    hudClock++;
    var bx = 44, bw = 368, by = 24, bh = 24, i;
    for (i = 0; i < 2; i++) {
      var f = G.fighters[i], flip = i === 1, x0 = flip ? W - bx : bx, r = clamp(f.hp / f.def.hp, 0, 1);
      if (f.hpD === undefined) { f.hpD = r; }
      f.hpD = r < f.hpD ? Math.max(r, f.hpD - 0.01) : r;
      var low = r < 0.28 && r > 0 && !reducedFx && (hudClock % 30 < 15);
      bar(c, x0, by, bw, bh, r, f.hpD, low ? '#ff6a4a' : (i ? '#ff9a3a' : '#43e0ff'), low ? '#b3162a' : (i ? '#d4401a' : '#2a7bff'), flip);
      var tx = flip ? W - bx : bx;
      txt(c, f.def.name.toUpperCase(), tx, 13, 15, '#ffffff', flip ? 'right' : 'left', 4);
      txt(c, (i === 0 ? 'VOCÊ' : (ctl[1] === 'ai' ? 'CPU' : 'P2')), flip ? tx - bw : tx + bw, 13, 12, '#ffc43d', flip ? 'left' : 'right', 4);
      // energia
      var ex = flip ? W - bx : bx, ew = 250, ey = by + bh + 7, er = clamp(f.en / 100, 0, 1), full = f.en >= 99.9;
      c.fillStyle = 'rgba(8,6,16,.78)'; c.fillRect(flip ? ex - ew : ex, ey, ew, 9);
      var eg = full && !reducedFx && hudClock % 24 < 12 ? '#fff3a0' : (full ? '#ffe35a' : '#ffc43d');
      c.fillStyle = eg; c.fillRect(flip ? ex - ew * er : ex, ey, ew * er, 9);
      var costX = ew * f.def.special.cost / 100;
      c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(flip ? ex - costX - 1 : ex + costX - 1, ey - 1, 2, 11);
      c.lineWidth = 2; c.strokeStyle = OUT; c.strokeRect(flip ? ex - ew : ex, ey, ew, 9);
      if (full) { txt(c, 'SUPER PRONTO', flip ? ex - ew - 8 : ex + ew + 8, ey + 5, 12, '#ffe35a', flip ? 'right' : 'left', 3); }
      else if (f.en >= f.def.special.cost) { txt(c, 'ESPECIAL', flip ? ex - ew - 8 : ex + ew + 8, ey + 5, 11, '#ffffff', flip ? 'right' : 'left', 3); }
      // vitórias
      for (var w = 0; w < 2; w++) {
        var px = flip ? W - bx - 8 - w * 20 : bx + 8 + w * 20, py = ey + 24;
        c.beginPath(); c.arc(px, py, 7, 0, 7); c.fillStyle = w < G.wins[i] ? '#ffc43d' : 'rgba(8,6,16,.7)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
        c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,255,255,.6)'; c.stroke();
      }
    }
    // relógio
    var secs = Math.max(0, Math.ceil(G.time / 60));
    c.beginPath(); c.arc(W / 2, 42, 31, 0, 7); c.fillStyle = 'rgba(8,6,16,.85)'; c.fill(); c.lineWidth = 3.5; c.strokeStyle = OUT; c.stroke();
    c.lineWidth = 2; c.strokeStyle = secs <= 10 ? '#ff6a4a' : '#ffc43d'; c.stroke();
    txt(c, String(secs), W / 2, 44, 32, secs <= 10 ? '#ff8a6a' : '#ffffff', 'center', 0);
    txt(c, 'RODADA ' + G.round, W / 2, 84, 12, '#e9e5ff', 'center', 4);
    // sequência de golpes
    if (G.comboShow.t > 0 && G.comboShow.n >= 2) {
      var cs = G.comboShow, left = cs.who === 0, a = Math.min(1, cs.t / 14), pop = 1 + Math.max(0, (cs.t - 60) / 10) * 0.3;
      c.save(); c.globalAlpha = a; c.translate(left ? 110 : W - 110, 140); c.scale(pop, pop);
      txt(c, cs.n + ' GOLPES', 0, 0, 30, '#ffc43d', 'center', 7);
      c.restore();
    }
  }
  function drawAnnounce(c) {
    var a = G.ann; if (!a || G.mode === 'matchEnd') { return; }
    if (G.mode === 'fight' && a.t > 38) { return; }
    var s = ease(a.t / 9), size = a.text.length > 14 ? 54 : (a.text.length > 8 ? 78 : 96), sc = 0.6 + 0.4 * s + (a.t < 9 ? (1 - s) * 0.4 : 0), al = a.t < 5 ? a.t / 5 : 1;
    c.save(); c.globalAlpha = al; c.translate(W / 2, 236); c.scale(sc, sc);
    c.font = size + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
    var g = c.createLinearGradient(0, -size / 2, 0, size / 2); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#ffc43d'); g.addColorStop(1, '#e8283c');
    c.lineWidth = 14; c.strokeStyle = OUT; c.lineJoin = 'round'; c.strokeText(a.text, 0, 0);
    c.lineWidth = 5; c.strokeStyle = '#ffffff'; c.strokeText(a.text, 0, 0);
    c.fillStyle = g; c.fillText(a.text, 0, 0);
    c.restore();
    if (G.mode === 'roundEnd' && G.matchOver && G.result && G.result.winner >= 0 && a.t > 24) {
      var wf = G.fighters[G.result.winner];
      c.save(); c.globalAlpha = clamp((a.t - 24) / 14, 0, 1);
      txt(c, '“' + wf.def.quote + '”', W / 2, 312, 24, '#ffffff', 'center', 6);
      c.restore();
    }
  }

  /* ========== desenho da cena ========== */
  var clock = 0, VS = 1.1;
  function render() {
    if (!ctx) { return; }
    clock++;
    var k = cv.width / W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    var sh = (!reducedFx && G.shake > 0) ? G.shake : 0;
    ctx.save();
    if (sh) { ctx.translate((pr() - 0.5) * sh * 1.5, (pr() - 0.5) * sh * 1.5); }
    drawBackground(ctx, clock);
    var fs = G.fighters, i;
    if (fs.length) {
      // sombras
      for (i = 0; i < 2; i++) {
        var f = fs[i]; if (f.hidden) { continue; }
        var sa = 0.4 * (1 - clamp(f.y / 320, 0, 0.8)), srx = f.def.hw * 1.7 * (1 - clamp(f.y / 500, 0, 0.5));
        ctx.fillStyle = 'rgba(0,0,0,' + sa + ')'; ctx.beginPath(); ctx.ellipse(f.x, FLOOR + 5, srx, 8, 0, 0, 7); ctx.fill();
      }
      var order = (fs[0].state === 'hurt' || fs[0].state === 'down' || fs[0].state === 'ko') && !(fs[1].state === 'hurt' || fs[1].state === 'down' || fs[1].state === 'ko') ? [0, 1] : (fs[1].state === 'hurt' || fs[1].state === 'down' || fs[1].state === 'ko' ? [1, 0] : (fs[0].atk ? [1, 0] : [0, 1]));
      var Js = [null, null];
      for (i = 0; i < 2; i++) {
        var fi = fs[order[i]];
        if (fi.hidden) { continue; }
        var yy = FLOOR - fi.y;
        if (G.superT > 0 && G.superWho === fi.idx && !reducedFx) { drawAura(ctx, fi, yy); }
        Js[order[i]] = drawFighter(ctx, fi, fi.x, yy, VS);
      }
      for (i = 0; i < 2; i++) { if (Js[i]) { drawMoveFx(ctx, fs[i], Js[i], fs[i].x, FLOOR - fs[i].y, VS); } }
    }
    for (i = 0; i < G.proj.length; i++) { drawProjectile(ctx, G.proj[i], clock); }
    drawFx(ctx);
    drawForeground(ctx);
    ctx.restore();
    ctx.globalAlpha = 1;
    if (G.flash > 0 && !reducedFx) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.3, G.flash * 0.6) + ')'; ctx.fillRect(0, 0, W, H); }
    if (G.superT > 0 && !reducedFx) {
      var vg = ctx.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, 620); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,0,20,' + (0.6 * G.superT / 40) + ')');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
    if (G.mode !== 'select') { drawHud(ctx); drawAnnounce(ctx); }
  }
  function drawAura(c, f, yy) {
    var col = f.def.look.accent, r = 90 + Math.sin(clock * 0.4) * 8;
    c.globalCompositeOperation = 'lighter';
    var g = c.createRadialGradient(f.x, yy - 90, 8, f.x, yy - 90, r * 1.5); g.addColorStop(0, rgba('#ffffff', 0.5)); g.addColorStop(0.4, rgba(col, 0.35)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.beginPath(); c.arc(f.x, yy - 90, r * 1.5, 0, 7); c.fill();
    c.globalCompositeOperation = 'source-over';
  }

  /* ========== áudio sintetizado (opcional) ========== */
  var actx = null, master = null, noiseBuf = null, sound = true, liveNodes = 0, audioStats = { created: 0, ended: 0 };
  function unlockAudio() {
    if (!sound) { return; }
    try {
      if (!actx) {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) { return; }
        actx = new AC(); master = actx.createGain(); master.gain.value = 0.55; master.connect(actx.destination);
        noiseBuf = actx.createBuffer(1, actx.sampleRate * 0.6, actx.sampleRate);
        var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) { d[i] = Math.random() * 2 - 1; }
      }
      if (actx.state === 'suspended') { actx.resume(); }
    } catch (e) { actx = null; }
  }
  function tone(freq, dur, type, vol, to, delay) {
    if (!actx || liveNodes > 40) { return; }
    var t0 = actx.currentTime + (delay || 0), o = actx.createOscillator(), g = actx.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (to) { o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur); }
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); liveNodes++; audioStats.created++;
    o.onended = function () { liveNodes--; audioStats.ended++; try { o.disconnect(); g.disconnect(); } catch (e) { /* já solto */ } };
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, f0, f1, type, delay) {
    if (!actx || liveNodes > 40) { return; }
    var t0 = actx.currentTime + (delay || 0), s = actx.createBufferSource(), fl = actx.createBiquadFilter(), g = actx.createGain();
    s.buffer = noiseBuf; fl.type = type || 'lowpass'; fl.frequency.setValueAtTime(f0, t0); if (f1) { fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur); }
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(fl); fl.connect(g); g.connect(master); liveNodes++; audioStats.created++;
    s.onended = function () { liveNodes--; audioStats.ended++; try { s.disconnect(); fl.disconnect(); g.disconnect(); } catch (e) { /* já solto */ } };
    s.start(t0, 0, dur + 0.02);
  }
  function sfx(name, v) {
    if (!sound || !actx || G.sim) { return; }
    v = v || { wave: 'square', pitch: 220, hit: 300 };
    var p = v.pitch, w = v.wave;
    switch (name) {
      case 'swing': noise(0.09, 0.14, 700 + p, 2400 + p * 2, 'bandpass'); break;
      case 'hitL': noise(0.07, 0.3, 3000, 900); tone(v.hit * 0.7, 0.09, w, 0.12, v.hit * 0.35); break;
      case 'hitH': noise(0.13, 0.45, 2200, 400); tone(120, 0.16, 'sine', 0.45, 48); tone(v.hit, 0.12, w, 0.14, v.hit * 0.4); break;
      case 'hitXL': noise(0.2, 0.55, 1800, 250); tone(90, 0.24, 'sine', 0.6, 36); tone(v.hit * 0.8, 0.18, w, 0.16, v.hit * 0.3); break;
      case 'hitMagic': tone(900, 0.16, 'triangle', 0.2, 260); tone(v.hit * 1.2, 0.2, 'sine', 0.14, v.hit * 0.5); noise(0.1, 0.18, 5000, 1500, 'highpass'); break;
      case 'block': noise(0.06, 0.22, 4000, 1800, 'bandpass'); tone(260, 0.07, 'square', 0.1, 180); break;
      case 'web': noise(0.16, 0.14, 1200, 5000, 'bandpass'); tone(p * 2, 0.18, 'triangle', 0.1, p * 0.8); break;
      case 'beam': tone(170, 0.5, 'sawtooth', 0.16, 240); tone(340, 0.5, 'square', 0.05, 480); noise(0.5, 0.16, 600, 2200, 'bandpass'); break;
      case 'shot': noise(0.05, 0.3, 4500, 700, 'highpass'); tone(220, 0.07, 'square', 0.16, 60); break;
      case 'blade': tone(880, 0.07, 'sawtooth', 0.07, 520); tone(1040, 0.07, 'sawtooth', 0.06, 600, 0.07); noise(0.18, 0.1, 3000, 6000, 'bandpass'); break;
      case 'whip': noise(0.07, 0.3, 2500, 5000, 'bandpass'); tone(1800, 0.09, 'sawtooth', 0.1, 260); break;
      case 'missile': noise(0.4, 0.25, 700, 200); tone(130, 0.4, 'sawtooth', 0.12, 62); break;
      case 'bolt': tone(900, 0.07, 'square', 0.07, 300); break;
      case 'wave': tone(p, 0.4, 'triangle', 0.2, p * 2.2); tone(p * 0.5, 0.4, 'sine', 0.18, p * 1.2); noise(0.35, 0.14, 500, 2500, 'bandpass'); break;
      case 'nova': tone(70, 0.7, 'sawtooth', 0.22, 420); noise(0.7, 0.3, 300, 4000, 'bandpass'); tone(880, 0.5, 'triangle', 0.12, 1760, 0.35); break;
      case 'boom': noise(0.4, 0.5, 900, 120); tone(100, 0.4, 'sine', 0.55, 36); break;
      case 'superCast': tone(p, 0.12, 'triangle', 0.18, p * 1.5); tone(p * 1.5, 0.12, 'triangle', 0.18, p * 2, 0.1); tone(p * 2, 0.24, 'triangle', 0.2, p * 3, 0.2); noise(0.4, 0.14, 400, 3500, 'bandpass'); break;
      case 'super': break;
      case 'ko': tone(420, 0.9, 'sawtooth', 0.22, 50); noise(0.7, 0.4, 2000, 150); tone(80, 0.7, 'sine', 0.5, 30); break;
      case 'round': tone(330, 0.14, 'square', 0.14); tone(440, 0.2, 'square', 0.14, 0, 0.16); break;
      case 'fight': tone(440, 0.1, 'square', 0.16); tone(660, 0.1, 'square', 0.16, 0, 0.1); tone(880, 0.3, 'square', 0.18, 0, 0.2); break;
      case 'jump': tone(260, 0.1, 'sine', 0.1, 560); break;
      case 'dash': noise(0.11, 0.16, 600, 3000, 'bandpass'); break;
      case 'teleport': tone(1400, 0.16, 'sine', 0.12, 180); noise(0.14, 0.14, 4000, 800, 'highpass'); break;
      case 'thud': tone(90, 0.16, 'sine', 0.4, 38); noise(0.1, 0.2, 500, 150); break;
      case 'select': tone(660, 0.05, 'triangle', 0.12); break;
      case 'confirm': tone(520, 0.08, 'square', 0.12); tone(780, 0.12, 'square', 0.12, 0, 0.08); break;
      case 'win': tone(523, 0.14, 'square', 0.13); tone(659, 0.14, 'square', 0.13, 0, 0.14); tone(784, 0.14, 'square', 0.13, 0, 0.28); tone(1047, 0.4, 'square', 0.15, 0, 0.42); break;
      case 'on': tone(600, 0.08, 'triangle', 0.1); break;
    }
  }

  /* ========== interface ========== */
  var root = document.documentElement;
  var stage = $('palco'), field = $('campo'), gate = $('gate');
  cv = $('tela'); ctx = cv.getContext('2d', { alpha: false });
  var ovSel = $('ov-sel'), ovPause = $('ov-pausa'), ovEnd = $('ov-fim');
  var announceEl = $('anuncio');
  var touchMode = false, portraitOverride = false, gated = false, sel = { p1: 0, p2: 3, rand: true, target: 0, focus: 0 };
  var optionsLS = {};
  function store(k, v) { try { localStorage.setItem('arena.' + k, v); } catch (e) { /* sem armazenamento */ } }
  function load(k) { try { return localStorage.getItem('arena.' + k); } catch (e) { return null; } }
  function announce(s) { announceEl.textContent = ''; window.setTimeout(function () { announceEl.textContent = s; }, 30); }
  events.onAnnounce = function (s) { announce(s); };

  var params = new URLSearchParams(location.search);
  if (params.get('seed')) { setSeed(parseInt(params.get('seed'), 10) || 1); }
  var manualClock = params.get('manual') === '1';
  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var osReduced = !!(motionQuery && motionQuery.matches);
  var fxStored = load('fx');
  reducedFx = fxStored === null ? osReduced : fxStored === '1';
  if (load('sound') === '0') { sound = false; }
  var savedP1 = parseInt(load('p1'), 10); if (savedP1 >= 0 && savedP1 < FIGHTERS.length) { sel.p1 = savedP1; sel.focus = savedP1; }
  var savedLevel = load('level'); if (savedLevel && LEVELS[savedLevel]) { G.level = savedLevel; }

  /* --- seleção de lutadores --- */
  var gridEl = $('grade'), cards = [], prevCv = $('prev'), prevCtx = prevCv.getContext('2d'), prevFighter = null;
  function ghost(def) {
    return { def: def, state: 'free', animT: 0, vx: 0, vy: 0, y: 0, face: 1, crouch: false, guard: false, hv: def.hover ? 16 : 0, atk: null, flash: 0, n: 0, dashDir: 1 };
  }
  function drawThumb(c2, def, w, h) {
    var g = ghost(def); c2.clearRect(0, 0, w, h);
    var sc = (h * 0.8) / def.h; drawFighterTo(c2, g, w * 0.46, h * 0.93, sc, 0);
  }
  function drawFighterTo(c2, g, x, y, sc, t) { var lastReduced = reducedFx; if (t === 0) { reducedFx = true; } drawFighter(c2, g, x, y, sc, 1, t); reducedFx = lastReduced; }
  function barRow(label, v) {
    var s = '<div class="bar"><span class="bar__l">' + label + '</span><span class="bar__m" role="img" aria-label="' + label + ' ' + v + ' de 5">';
    for (var i = 1; i <= 5; i++) { s += '<i class="' + (i <= v ? 'on' : '') + '"></i>'; }
    return s + '</span></div>';
  }
  function buildSelect() {
    var html = '';
    FIGHTERS.forEach(function (fd, i) {
      html += '<button type="button" class="card" role="radio" aria-checked="false" tabindex="' + (i === 0 ? 0 : -1) + '" data-i="' + i + '" style="--c:' + fd.look.suit + ';--c2:' + fd.look.accent + '">' +
        '<canvas width="132" height="160" aria-hidden="true"></canvas><span class="card__n">' + fd.name + '</span>' +
        '<span class="card__tag card__tag--1" hidden>VOCÊ</span><span class="card__tag card__tag--2" hidden>CPU</span></button>';
    });
    gridEl.innerHTML = html;
    cards = Array.prototype.slice.call(gridEl.querySelectorAll('.card'));
    cards.forEach(function (b, i) {
      drawThumb(b.querySelector('canvas').getContext('2d'), FIGHTERS[i], 132, 160);
      b.addEventListener('click', function () { chooseFighter(i); });
      b.addEventListener('mouseenter', function () { setFocusFighter(i, false); });
      b.addEventListener('focus', function () { setFocusFighter(i, false); });
      b.addEventListener('keydown', function (e) {
        var n = FIGHTERS.length, cols = 4, j = i;
        if (e.key === 'ArrowRight') { j = (i + 1) % n; } else if (e.key === 'ArrowLeft') { j = (i + n - 1) % n; }
        else if (e.key === 'ArrowDown') { j = (i + cols) % n; } else if (e.key === 'ArrowUp') { j = (i + n - cols) % n; }
        else { return; }
        e.preventDefault(); cards[j].focus(); sfx('select');
      });
    });
  }
  var DESC = {
    aracnideo: 'Magro e ágil, pula mais alto que todos. Golpes rápidos de pouco dano que encadeiam. Teia que prende e puxa; o super faz chover teias.',
    tirano: 'Grande, de capa, o mais lento e um dos que mais batem. Raio dos olhos em linha reta (agache para passar por baixo); o super é um voo rasante com raio.',
    chefao: 'Terno claro e postura arrogante, médio em tudo e melhor à distância. Rajada de três tiros; o super é uma rajada longa que o empurra para trás.',
    ninja: 'Pequeno e silencioso, com pouca vida. Teleporte curto no duplo toque, lâminas giratórias em duas alturas e super com três clones de sombra.',
    amazona: 'Equilibrada, com lança de longo alcance. Chicote de energia que puxa o oponente; o super é um salto giratório com onda de choque no chão.',
    robo: 'Pesado e lento, com a maior vida e golpes fortes. Míssil teleguiado lento, que dá tempo de defender; o super é uma rajada do peito.',
    feiticeira: 'Flutua ao andar e bate de média distância com energia. Onda que empurra e quebra a defesa; o super é uma explosão rubra em área.',
    cacadora: 'A mais rápida no chão, com combos curtos de adaga. Salto giratório por cima do oponente; o super é uma chuva de adagas.'
  };
  function buildCast() {
    $('elenco').innerHTML = FIGHTERS.map(function (fd) {
      return '<li style="--c:' + fd.look.suit + '"><strong>' + fd.name + '</strong> <span>(' + fd.arch + ')</span><br>' + DESC[fd.id] +
        '<br><em>Especial:</em> ' + fd.special.name + ' · <em>Super:</em> ' + fd.superm.name + ' · <em>Vida</em> ' + fd.hp + '</li>';
    }).join('');
  }
  var btnSu = $('btn-su'), btnSp = $('btn-sp');
  function syncCtlMeters() {
    var f = G.fighters[0]; if (!f) { return; }
    btnSu.style.setProperty('--n', Math.min(100, f.en).toFixed(0) + '%'); btnSu.classList.toggle('is-ready', f.en >= 99.9); btnSp.classList.toggle('is-dim', f.en < f.def.special.cost);
  }
  function setFocusFighter(i, quiet) {
    sel.focus = i;
    cards.forEach(function (b, j) { b.tabIndex = (j === i ? 0 : -1); });
    var fd = FIGHTERS[i];
    $('i-nome').textContent = fd.name;
    $('i-arq').textContent = fd.arch + ' · ' + fd.style;
    $('i-esp').textContent = fd.special.name + ' (custa ' + fd.special.cost + ')';
    $('i-sup').textContent = fd.superm.name + ' (barra cheia)';
    $('i-extra').textContent = fd.dash.kind === 'teleport' ? 'Toque duas vezes para o lado: teleporte curto.' : fd.dash.kind === 'leap' ? 'Toque duas vezes para o lado: salto veloz.' : fd.hover ? 'Flutua ao andar; toque duas vezes para deslizar no ar.' : 'Toque duas vezes para o lado: avanço curto.';
    $('i-frase').textContent = '“' + fd.quote + '”';
    $('i-bars').innerHTML = barRow('Velocidade', fd.bars.vel) + barRow('Força', fd.bars.forca) + barRow('Vida', fd.bars.vida) + barRow('Alcance', fd.bars.alcance);
    prevFighter = ghost(fd);
    if (!quiet) { sfx('select'); }
  }
  function syncSelection() {
    cards.forEach(function (b, i) {
      var is1 = sel.p1 === i, is2 = !sel.rand && sel.p2 === i;
      b.setAttribute('aria-checked', String(sel.target === 0 ? is1 : is2));
      b.classList.toggle('is-p1', is1); b.classList.toggle('is-p2', is2);
      b.querySelector('.card__tag--1').hidden = !is1; b.querySelector('.card__tag--2').hidden = !is2;
    });
    $('slot1').textContent = FIGHTERS[sel.p1].name;
    $('slot2').textContent = sel.rand ? 'Aleatório' : FIGHTERS[sel.p2].name;
    $('btn-slot1').setAttribute('aria-pressed', String(sel.target === 0));
    $('btn-slot2').setAttribute('aria-pressed', String(sel.target === 1));
    $('btn-rand').setAttribute('aria-pressed', String(sel.rand));
    $('btn-rand').textContent = 'Oponente aleatório';
    ['facil', 'normal', 'dificil'].forEach(function (lv) { var b = $('lv-' + lv); b.setAttribute('aria-checked', String(G.level === lv)); b.classList.toggle('is-on', G.level === lv); });
  }
  function chooseFighter(i) {
    if (sel.target === 0) { sel.p1 = i; store('p1', i); if (!sel.rand) { sel.target = 1; } }
    else { sel.p2 = i; sel.rand = false; }
    setFocusFighter(i, true); sfx('confirm'); syncSelection();
    announce((sel.target === 1 && !sel.rand ? 'Oponente: ' : 'Você: ') + FIGHTERS[i].name);
  }

  /* --- telas --- */
  function showOverlay(el) {
    [ovSel, ovPause, ovEnd].forEach(function (o) { o.hidden = o !== el; });
    stage.classList.toggle('has-overlay', !!el);
    field.classList.toggle('has-overlay', !!el);
    if (el) { window.setTimeout(function () { focusFirst(el); }, 0); }
  }
  function focusFirst(el) {
    if (gated) { return; }
    var t = el.querySelector('[data-first]') || el.querySelector('button');
    if (t) { try { t.focus({ preventScroll: true }); } catch (e) { /* sem foco */ } }
  }
  function showSelect() {
    G.mode = 'select'; G.paused = false; G.fighters = []; G.proj = []; G.fx = []; G.ann = null; G.bg = 0;
    syncSelection(); setFocusFighter(sel.focus, true);
    showOverlay(ovSel);
    $('btn-pausa').disabled = true; $('btn-pausa').classList.remove('is-paused');
    releaseInputs();
    announce('Escolha seu lutador.');
  }
  function startFight() {
    unlockAudio();
    var o = sel.rand ? (function () { var r = Math.floor(Math.random() * FIGHTERS.length); if (r === sel.p1) { r = (r + 1 + Math.floor(Math.random() * (FIGHTERS.length - 1))) % FIGHTERS.length; } return r; })() : sel.p2;
    lastPick = [FIGHTERS[sel.p1].id, FIGHTERS[o].id];
    startMatch(lastPick[0], lastPick[1], { level: G.level, p1: 'human', p2: 'ai' });
    store('p1', sel.p1); store('level', G.level);
    showOverlay(null);
    $('btn-pausa').disabled = false;
    blurActive();
    sfx('confirm');
  }
  var lastPick = null;
  function rematch() { unlockAudio(); startMatch(lastPick[0], lastPick[1], { level: G.level, p1: 'human', p2: 'ai' }); showOverlay(null); $('btn-pausa').disabled = false; blurActive(); }
  function blurActive() { try { if (document.activeElement && document.activeElement !== document.body) { document.activeElement.blur(); } } catch (e) { /* nada */ } }

  events.onMatchEnd = function (res) {
    var human = 0, won = res.winner === human, draw = res.winner < 0;
    var wf = !draw ? FIGHTERS[BYID[G.fighters[res.winner].def.id].index] : null;
    $('fim-titulo').textContent = draw ? 'Empate' : (won ? 'Vitória!' : 'Derrota');
    $('fim-detalhe').textContent = draw ? 'Os dois lutadores venceram uma rodada cada vez.' : wf.name + ' venceu por ' + res.wins[res.winner] + ' a ' + res.wins[1 - res.winner] + '.';
    $('fim-frase').textContent = draw ? '' : '“' + wf.quote + '”';
    var st = G.matchStats.rounds.map(function (r, i) { return 'Rodada ' + (i + 1) + ': ' + (r.winner < 0 ? 'empate' : (r.winner === 0 ? 'você' : 'CPU')) + ' (' + r.time + ' s)'; }).join(' · ');
    $('fim-rodadas').textContent = st;
    $('fim-titulo').classList.toggle('is-win', won);
    window.setTimeout(function () { if (G.mode === 'matchEnd') { showOverlay(ovEnd); $('btn-pausa').disabled = true; sfx(won ? 'win' : 'ko'); announce($('fim-titulo').textContent + '. ' + $('fim-detalhe').textContent); } }, 450);
  };

  /* --- pausa --- */
  function canPause() { return G.mode === 'intro' || G.mode === 'fight' || G.mode === 'ko' || G.mode === 'roundEnd'; }
  function pauseGame(reason) {
    if (!canPause() || G.paused) { return; }
    G.paused = true; releaseInputs();
    var why = { blur: 'A janela perdeu o foco.', hidden: 'Você saiu da aba.', rotate: 'A tela foi virada.', fs: 'Saiu da tela cheia.', option: '' }[reason] || '';
    $('pausa-motivo').textContent = why; $('pausa-motivo').hidden = !why;
    showOverlay(ovPause); $('btn-pausa').classList.add('is-paused'); $('btn-pausa').setAttribute('aria-label', 'Continuar');
    announce('Jogo pausado.');
  }
  function resumeGame() {
    if (!G.paused || gated) { return; }
    G.paused = false; showOverlay(null); $('btn-pausa').classList.remove('is-paused'); $('btn-pausa').setAttribute('aria-label', 'Pausar'); blurActive();
    announce('Luta retomada.');
  }
  function togglePause() { if (G.paused) { resumeGame(); } else { pauseGame(''); } }

  /* --- teclado e toque --- */
  var CODEMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyJ: 'lp', KeyZ: 'lp', KeyK: 'hp', KeyX: 'hp', KeyL: 'sp', KeyC: 'sp', KeyI: 'su', KeyV: 'su', KeyU: 'bl', ShiftLeft: 'bl', ShiftRight: 'bl' };
  function releaseInputs() { for (var i = 0; i < KEYS.length; i++) { kbHeld[KEYS[i]] = 0; touchHeld[KEYS[i]] = 0; } for (var k in latch) { latch[k] = 0; } ctrlBtns.forEach(function (b) { b.classList.remove('is-down'); }); }
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) { return; }
    var playing = G.mode !== 'select' && !G.paused && !gated;
    if (e.code === 'KeyF' && !e.repeat) { toggleFs(); return; }
    if (e.code === 'KeyM' && !e.repeat) { toggleSound(); return; }
    if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat && (canPause() || G.paused)) { if (e.code === 'Escape' && fsActive()) { return; } e.preventDefault(); togglePause(); return; }
    var k = CODEMAP[e.code];
    if (k && playing) {
      e.preventDefault(); kbHeld[k] = 1; if (latch[k] !== undefined) { latch[k] = 4; } unlockAudio();
    }
  });
  document.addEventListener('keyup', function (e) { var k = CODEMAP[e.code]; if (k) { kbHeld[k] = 0; } });
  var ctrlBtns = Array.prototype.slice.call(document.querySelectorAll('.ctl'));
  ctrlBtns.forEach(function (b) {
    var k = b.getAttribute('data-k'), downs = 0;
    function down(e) {
      e.preventDefault(); noteTouch(e); unlockAudio();
      touchHeld[k] = 1; b.classList.add('is-down'); downs++;
      if (latch[k] !== undefined) { latch[k] = 4; }
      try { b.setPointerCapture(e.pointerId); } catch (x) { /* sem captura */ }
    }
    function up() { touchHeld[k] = 0; b.classList.remove('is-down'); }
    b.addEventListener('pointerdown', down);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { b.addEventListener(ev, up); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    b.addEventListener('click', function (e) { // ativação por teclado (Enter/Espaço no botão): um toque curto
      if (e.detail === 0) { touchHeld[k] = 1; if (latch[k] !== undefined) { latch[k] = 4; } window.setTimeout(function () { touchHeld[k] = 0; }, 140); }
    });
    b.addEventListener('keydown', function (e) { if (e.code === 'Space') { e.stopPropagation(); } });
  });
  function latchTick() { for (var k in latch) { if (latch[k] > 0) { latch[k]--; } } }
  stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* --- layout: toque, tela cheia, celular deitado --- */
  function detectTouch() {
    var mm = window.matchMedia ? window.matchMedia.bind(window) : null;
    return !!((mm && mm('(pointer: coarse)').matches) || ((navigator.maxTouchPoints || 0) > 0 && mm && mm('(hover: none)').matches));
  }
  touchMode = detectTouch();
  function noteTouch(e) { if (e && e.pointerType === 'touch' && !touchMode) { touchMode = true; syncLayout(); } }
  function fsActive() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function fsSupported() { return !!(root.requestFullscreen || root.webkitRequestFullscreen) && document.fullscreenEnabled !== false && document.webkitFullscreenEnabled !== false; }
  function enterFs() {
    var rq = root.requestFullscreen || root.webkitRequestFullscreen; if (!rq) { return; }
    try {
      var p = rq.call(root, { navigationUI: 'hide' });
      if (p && p.then) { p.then(function () { try { if (touchMode && window.screen && screen.orientation && screen.orientation.lock) { screen.orientation.lock('landscape').catch(noop); } } catch (e1) { /* sem trava */ } }).catch(noop); }
    } catch (e) { /* o navegador recusou */ }
  }
  function exitFs() {
    var ex = document.exitFullscreen || document.webkitExitFullscreen;
    try { if (ex) { var p = ex.call(document); if (p && p.catch) { p.catch(noop); } } } catch (e) { /* já saiu */ }
    try { if (window.screen && screen.orientation && screen.orientation.unlock) { screen.orientation.unlock(); } } catch (e2) { /* sem trava */ }
  }
  function toggleFs() { if (!fsSupported()) { return; } if (fsActive()) { exitFs(); } else { enterFs(); } }
  $('btn-tela').addEventListener('click', toggleFs);

  function layout() {
    var sw = stage.clientWidth, sh = stage.clientHeight;
    if (!sw || !sh) { return; }
    var fw = Math.min(sw, sh * 16 / 9), fh = fw * 9 / 16;
    field.style.width = Math.floor(fw) + 'px'; field.style.height = Math.floor(fh) + 'px';
    field.style.left = Math.floor((sw - fw) / 2) + 'px'; field.style.top = Math.floor((sh - fh) / 2) + 'px';
    stage.style.setProperty('--u', Math.max(8.5, fw / 60).toFixed(2) + 'px');
    var dpr = Math.min(window.devicePixelRatio || 1, 2), cw = Math.round(fw * dpr);
    if (cv.width !== cw) { cv.width = cw; cv.height = Math.round(cw * 9 / 16); }
  }
  function syncLayout() {
    var iw = window.innerWidth, ih = window.innerHeight, portrait = ih > iw, small = Math.min(iw, ih) < 620;
    var wantGate = touchMode && portrait && small && !portraitOverride;
    if (!portrait) { portraitOverride = false; }
    var app = fsActive() || (touchMode && !portrait && ih <= 700) || (touchMode && portrait && small && portraitOverride);
    root.classList.toggle('touch', touchMode); root.classList.toggle('app', app); root.classList.toggle('gated', wantGate);
    var was = gated; gated = wantGate; gate.hidden = !gated;
    try { document.querySelector('.wrap').inert = gated; } catch (e0) { /* sem inert */ }
    if (gated && !was) {
      if (canPause()) { pauseGame('rotate'); }
      try { gate.focus({ preventScroll: true }); } catch (e) { /* sem foco */ }
      announce('Vire o celular para jogar deitado. A luta está pausada.');
    } else if (!gated && was) { blurActive(); if (G.paused) { var rb = $('btn-continuar'); try { rb.focus({ preventScroll: true }); } catch (e2) { /* sem foco */ } } }
    var fsOk = fsSupported(); $('btn-tela').hidden = !fsOk; $('btn-tela').setAttribute('aria-pressed', String(fsActive()));
    layout();
  }
  $('btn-gate-retrato').addEventListener('click', function () { portraitOverride = true; syncLayout(); });
  window.addEventListener('resize', syncLayout);
  window.addEventListener('orientationchange', syncLayout);
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);
  function onFsChange() { syncLayout(); if (!fsActive() && canPause() && !G.paused) { pauseGame('fs'); } }
  if ('ResizeObserver' in window) { new ResizeObserver(layout).observe(stage); }

  /* --- opções --- */
  function syncOptions() {
    $('opt-fx').setAttribute('aria-pressed', String(reducedFx)); $('opt-fx').textContent = 'Efeitos reduzidos';
    $('opt-som2').setAttribute('aria-pressed', String(sound)); $('opt-som2').textContent = 'Som';
    $('opt-fx2').setAttribute('aria-pressed', String(reducedFx)); $('opt-fx2').textContent = 'Efeitos reduzidos';
    $('btn-mudo').setAttribute('aria-pressed', String(!sound));
  }
  function toggleSound() { sound = !sound; store('sound', sound ? '1' : '0'); syncOptions(); if (sound) { unlockAudio(); sfx('on'); } }
  function toggleFx() { reducedFx = !reducedFx; fxStored = reducedFx ? '1' : '0'; store('fx', fxStored); syncOptions(); announce('Efeitos reduzidos ' + (reducedFx ? 'ligados: sem tremor, clarões nem movimento extra.' : 'desligados.')); }
  ['opt-som2', 'btn-mudo'].forEach(function (id) { $(id).addEventListener('click', toggleSound); });
  ['opt-fx', 'opt-fx2'].forEach(function (id) { $(id).addEventListener('click', toggleFx); });

  /* --- botões das telas --- */
  $('btn-slot1').addEventListener('click', function () { sel.target = 0; syncSelection(); });
  $('btn-slot2').addEventListener('click', function () { sel.target = 1; sel.rand = false; syncSelection(); });
  $('btn-rand').addEventListener('click', function () { sel.rand = !sel.rand; if (sel.rand) { sel.target = 0; } else { sel.target = 1; } syncSelection(); sfx('select'); });
  ['facil', 'normal', 'dificil'].forEach(function (lv) { $('lv-' + lv).addEventListener('click', function () { G.level = lv; store('level', lv); syncSelection(); sfx('select'); }); });
  $('btn-lutar').addEventListener('click', startFight);
  $('btn-continuar').addEventListener('click', resumeGame);
  $('btn-pausa').addEventListener('click', togglePause);
  $('btn-reiniciar').addEventListener('click', function () { if (lastPick) { rematch(); } });
  $('btn-sel1').addEventListener('click', showSelect);
  $('btn-revanche').addEventListener('click', rematch);
  $('btn-sel2').addEventListener('click', showSelect);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { pauseGame('hidden'); } });
  window.addEventListener('blur', function () { releaseInputs(); pauseGame('blur'); });
  window.addEventListener('pagehide', function () { try { if (actx) { actx.close(); } } catch (e) { /* nada */ } });
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (ev) { document.addEventListener(ev, unlockAudio, { capture: true, passive: true }); });
  if (motionQuery && motionQuery.addEventListener) { motionQuery.addEventListener('change', function () { osReduced = motionQuery.matches; if (fxStored === null) { reducedFx = osReduced; syncOptions(); } }); }

  /* ========== laço principal ========== */
  var lastT = 0, acc = 0, STEP = 1000 / 60;
  function frame(now) {
    window.requestAnimationFrame(frame);
    var dt = Math.min(100, now - lastT || 16.7); lastT = now;
    if (!manualClock && !G.paused && !gated && G.mode !== 'select' && G.mode !== 'matchEnd') {
      acc += dt;
      while (acc >= STEP) { tick(); latchTick(); acc -= STEP; }
    } else if (!manualClock && G.mode === 'matchEnd' && !G.paused) {
      acc += dt; while (acc >= STEP) { tick(); acc -= STEP; }
    } else { acc = 0; }
    render();
    if (touchMode) { syncCtlMeters(); }
    if (G.mode === 'select' && !ovSel.hidden) { drawPreview(); }
  }
  function drawPreview() {
    if (!prevFighter) { return; }
    var pw = prevCv.width, ph = prevCv.height, c2 = prevCtx;
    c2.clearRect(0, 0, pw, ph);
    var g = c2.createRadialGradient(pw / 2, ph * 0.7, 10, pw / 2, ph * 0.7, pw * 0.7); g.addColorStop(0, rgba(prevFighter.def.look.accent, 0.25)); g.addColorStop(1, 'rgba(0,0,0,0)');
    c2.fillStyle = g; c2.fillRect(0, 0, pw, ph);
    c2.fillStyle = 'rgba(0,0,0,.4)'; c2.beginPath(); c2.ellipse(pw / 2, ph * 0.93 + 4, 60, 9, 0, 0, 7); c2.fill();
    prevFighter.animT++;
    var sc = (ph * 0.78) / prevFighter.def.h, lastR = reducedFx;
    drawFighter(c2, prevFighter, pw / 2, ph * 0.93, sc, 1);
    reducedFx = lastR;
  }

  /* ========== ganchos de teste (leitura de estado e relógio determinístico) ========== */
  window.render_game_to_text = function () {
    return JSON.stringify({
      coords: 'x 0..960 da esquerda para a direita; y = altura do chão em px; passo fixo de 1/60 s',
      mode: G.mode, paused: G.paused, round: G.round, wins: G.wins, time: Math.ceil(G.time / 60), frames: G.frames, level: G.level,
      fighters: G.fighters.map(function (f) { return { id: f.def.id, x: +f.x.toFixed(1), y: +f.y.toFixed(1), hp: +f.hp.toFixed(1), en: +f.en.toFixed(1), state: f.state, face: f.face, combo: f.combo, ctl: ctl[f.idx], crouch: !!f.crouch, guard: !!f.guard, mv: f.atk ? (f.atk.mv.name || f.atk.mv.anim) : '' }; }),
      proj: G.proj.map(function (p) { return { kind: p.kind, x: +p.x.toFixed(1), y: +p.y.toFixed(1), owner: p.owner }; }),
      layout: { app: root.classList.contains('app'), touch: touchMode, gated: gated, fullscreen: fsActive(), reduced: reducedFx, canvas: [cv.width, cv.height] },
      audio: { sound: sound, ctx: actx ? actx.state : 'none', created: audioStats.created, ended: audioStats.ended }
    });
  };
  window.advanceTime = function (ms) { var n = Math.round(ms / STEP); for (var i = 0; i < n; i++) { tick(); latchTick(); } render(); };

  window.__arena = {
    FIGHTERS: FIGHTERS, LEVELS: LEVELS, G: G, tick: tick, setSeed: setSeed,
    input: function (idx, keys) { var h = testHeld[idx]; for (var i = 0; i < KEYS.length; i++) { h[KEYS[i]] = 0; } (keys || []).forEach(function (k) { h[k] = 1; }); },
    start: function (a, b, o) { showOverlay(null); startMatch(a, b, o); },
    select: showSelect,
    setCtl: function (i, k) { ctl[i] = k; },
    log: function () { return G.log; },
    // luta completa sem desenhar: devolve o resultado
    simulate: function (cfg) {
      cfg = cfg || {};
      var keepSound = sound; sound = false;
      setSeed(cfg.seed || 1); G.sim = true;
      if (cfg.l1) { LEVELS.__t1 = cfg.l1; } if (cfg.l2) { LEVELS.__t2 = cfg.l2; }
      startMatch(cfg.p1, cfg.p2, { level: 'normal', p1: cfg.c1 || 'ai', p2: cfg.c2 || 'ai', level0: cfg.l1 ? '__t1' : (cfg.k1 || 'normal'), level1: cfg.l2 ? '__t2' : (cfg.k2 || 'normal') });
      var guard = 0, max = cfg.max || 60 * 60 * 6;
      while (G.mode !== 'matchEnd' && guard++ < max) {
        if (cfg.c1 === 'jab') { botJab(0); }
        tick();
      }
      if (cfg.c1 === 'jab') { __arenaRelease(0); }
      var res = { winner: G.result ? G.result.winner : -2, wins: G.wins.slice(), frames: guard, hp: G.fighters.map(function (f) { return Math.round(f.hp); }), dealt: G.fighters.map(function (f) { return Math.round(f.dealt); }), rounds: G.matchStats.rounds.length, log: cfg.keepLog ? G.log.slice() : undefined, nlog: G.log.length };
      var dup = {}, viol = 0;
      G.log.forEach(function (e) { var key = e.att + '|' + e.exec + '|' + e.hid + '|' + G.round; if (e.exec) { var k2 = e.att + '|' + e.exec + '|' + e.hid; dup[k2] = (dup[k2] || 0) + 1; } });
      for (var kk in dup) { if (dup[kk] > 1) { viol++; } }
      res.violations = viol;
      G.sim = false; sound = keepSound; delete LEVELS.__t1; delete LEVELS.__t2;
      return res;
    },
    // mede o dano de um golpe contra um oponente parado (sem defesa), à distância dada
    measure: function (id, key, dist, o) {
      o = o || {};
      var keepSound = sound; sound = false; G.sim = true; setSeed(5);
      startMatch(id, o.target || 'robo', { p1: 'human', p2: 'human' });
      var guard = 0;
      while (G.mode !== 'fight' && guard++ < 400) { tick(); }
      var f0 = G.fighters[0], f1 = G.fighters[1];
      f1.hp = 99999; f1.def = Object.assign({}, f1.def, { hp: 99999 }); f0.en = 100; f0.x = 300; f1.x = 300 + dist; f1.face = -1;
      if (o.opCrouch) { testHeld[1].d = 1; } if (o.opAir) { f1.state = 'air'; f1.y = 80; f1.vy = 0; }
      G.log = []; var before = f1.hp, self0 = f0.hp;
      __arenaPress(0, key);
      for (var i = 0; i < 160; i++) { tick(); if (i === 1) { __arenaRelease(0); } }
      testHeld[1].d = 0;
      var dmg = before - f1.hp, hits = G.log.filter(function (e) { return e.att === 0 && !e.blocked; }).length;
      var dup = {}, viol = 0; G.log.forEach(function (e) { var k2 = e.att + '|' + e.exec + '|' + e.hid; dup[k2] = (dup[k2] || 0) + 1; });
      for (var kk in dup) { if (dup[kk] > 1) { viol++; } }
      var r = { dmg: Math.round(dmg * 10) / 10, hits: hits, viol: viol, en: Math.round(f0.en), moved: Math.round(f0.x) };
      G.sim = false; sound = keepSound; G.mode = 'select';
      return r;
    }
  };
  // bot de teste: anda até o alcance e dá um soco leve a cada 24 passos
  function botJab(i) {
    var f = G.fighters[i], o = G.fighters[1 - i], h = testHeld[i], d = Math.abs(o.x - f.x);
    for (var j = 0; j < KEYS.length; j++) { h[KEYS[j]] = 0; }
    if (d > f.def.light.x1 - 10) { h[o.x > f.x ? 'r' : 'l'] = 1; } else if ((G.frames % 24) < 3) { h.lp = 1; }
  }
  function __arenaPress(i, key) { var h = testHeld[i]; for (var j = 0; j < KEYS.length; j++) { h[KEYS[j]] = 0; } h[key] = 1; }
  function __arenaRelease(i) { var h = testHeld[i]; for (var j = 0; j < KEYS.length; j++) { h[KEYS[j]] = 0; } }

  /* ========== início ========== */
  buildSelect(); buildCast(); syncSelection(); setFocusFighter(sel.focus, true); syncOptions();
  syncLayout();
  showSelect();
  if (document.fonts && document.fonts.load) { document.fonts.load('40px "Russo One"').catch(noop); }
  if (!manualClock) { window.requestAnimationFrame(frame); } else { render(); }
  if (manualClock) { window.requestAnimationFrame(function loop() { window.requestAnimationFrame(loop); render(); if (G.mode === 'select' && !ovSel.hidden) { drawPreview(); } }); }
})();
