/* Pomo: timer Pomodoro de foco (projeto de teste).
   Tudo roda no navegador e fica salvo em localStorage. Nada é enviado a servidor. */
(function () {
  'use strict';

  // O tempo vem do relógio real (Date.now), não de contar ticks, então não atrasa em aba escondida.
  // `window.__pomodoroClock` existe só para os testes automáticos poderem avançar o tempo.
  var clock = window.__pomodoroClock || { now: function () { return Date.now(); } };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var KEY = 'pomodoro-foco:v1';
  var BASE_TITLE = 'Pomo | Timer Pomodoro de foco';
  var NAMES = { focus: 'Foco', short: 'Pausa curta', long: 'Pausa longa' };
  var LIMITS = { focus: [1, 120], short: [1, 60], long: [1, 90] };
  var CYCLES_PER_LONG = 4;
  var CIRC = 2 * Math.PI * 84;

  var $ = function (id) { return document.getElementById(id); };
  var els = {
    arc: $('arc'), ticks: $('ticks'), dial: document.querySelector('.dial'),
    vis: $('time-vis'), sr: $('time-sr'), live: $('live'), dialMode: $('dial-mode'), dialNext: $('dial-next'),
    start: $('btn-start'), reset: $('btn-reset'), skip: $('btn-skip'), sound: $('btn-sound'),
    notice: $('notice'), noticeText: $('notice-text'), noticeActions: $('notice-actions'),
    setFocus: $('set-focus'), setShort: $('set-short'), setLong: $('set-long'), setAuto: $('set-auto'), setErr: $('set-err'),
    stCycles: $('st-cycles'), stMinutes: $('st-minutes'), stHint: $('st-hint'),
    taskForm: $('task-form'), taskInput: $('task-input'), taskErr: $('task-err'), taskList: $('task-list'), taskEmpty: $('task-empty'),
    taskUndo: $('task-undo'), taskUndoText: $('task-undo-text'), btnTaskUndo: $('btn-task-undo'),
    histList: $('hist-list'), histEmpty: $('hist-empty'), pastList: $('past-list'), pastEmpty: $('past-empty'), clearHist: $('btn-clear-history'),
    timerBox: $('timer'), peek: $('peek'), peekMode: $('peek-mode'), peekTime: $('peek-time')
  };

  /* =============== estado e armazenamento =============== */
  var settings = { focus: 25, short: 5, long: 15, sound: true, auto: false };
  var data = { days: {}, tasks: [], active: null };
  var st = { mode: 'focus', running: false, endAt: null, remaining: 25 * 60000, total: 25 * 60000 };

  function dayKey(ts) {
    var d = new Date(ts === undefined ? clock.now() : ts);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function today() {
    var k = dayKey();
    if (!data.days[k]) data.days[k] = { cycles: 0, minutes: 0, log: [] };
    return data.days[k];
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ settings: settings, data: data, st: { mode: st.mode, running: st.running, endAt: st.endAt, remaining: st.remaining, total: st.total } })); } catch (e) { /* sem localStorage: segue sem salvar */ }
  }
  function load() {
    var away = null;
    try {
      var raw = localStorage.getItem(KEY); if (!raw) return null;
      var s = JSON.parse(raw); if (!s || typeof s !== 'object') return null;
      if (s.settings) {
        ['focus', 'short', 'long'].forEach(function (m) { var v = Number(s.settings[m]); if (v >= LIMITS[m][0] && v <= LIMITS[m][1] && Math.floor(v) === v) settings[m] = v; });
        settings.sound = s.settings.sound !== false; settings.auto = s.settings.auto === true;
      }
      if (s.data && typeof s.data === 'object') {
        if (s.data.days && typeof s.data.days === 'object') {
          Object.keys(s.data.days).forEach(function (k) {
            var d = s.data.days[k];
            if (/^\d{4}-\d{2}-\d{2}$/.test(k) && d && Array.isArray(d.log)) data.days[k] = { cycles: Number(d.cycles) || 0, minutes: Number(d.minutes) || 0, log: d.log.slice(-200) };
          });
        }
        if (Array.isArray(s.data.tasks)) data.tasks = s.data.tasks.filter(function (t) { return t && typeof t.text === 'string'; }).slice(0, 100).map(function (t) { return { id: String(t.id), text: t.text.slice(0, 80), done: t.done === true, cycles: Number(t.cycles) || 0 }; });
        data.active = typeof s.data.active === 'string' ? s.data.active : null;
      }
      if (s.st && NAMES[s.st.mode]) {
        st.mode = s.st.mode; st.total = Number(s.st.total) > 0 ? Number(s.st.total) : settings[st.mode] * 60000;
        st.remaining = Math.max(0, Math.min(st.total, Number(s.st.remaining) || st.total));
        if (s.st.running && Number(s.st.endAt) > 0) {
          if (Number(s.st.endAt) > clock.now()) { st.running = true; st.endAt = Number(s.st.endAt); }
          else away = st.mode; // o tempo acabou com a página fechada
        }
      }
    } catch (e) { /* dados inválidos: começa do zero */ }
    return away;
  }

  /* =============== som suave (só depois de uma interação) =============== */
  var audio = null;
  function unlockAudio() {
    if (!audio) { try { var AC = window.AudioContext || window.webkitAudioContext; if (AC) audio = new AC(); } catch (e) { audio = null; } }
    if (audio && audio.state === 'suspended') { try { audio.resume(); } catch (e) { /* ignora */ } }
  }
  function chime(restNext) {
    if (!settings.sound || !audio) return;
    var notes = restNext ? [784, 659, 523] : [523, 659, 784], t0 = audio.currentTime + 0.02;
    notes.forEach(function (f, i) {
      var o = audio.createOscillator(), g = audio.createGain(), t = t0 + i * 0.28;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + 1.2);
    });
  }

  /* =============== mostrador =============== */
  (function buildTicks() {
    var NS = 'http://www.w3.org/2000/svg';
    for (var i = 0; i < 60; i++) {
      var five = i % 5 === 0, a = i * 6 * Math.PI / 180, r1 = five ? 90.5 : 92.5, r2 = 97;
      var l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', (100 + r1 * Math.sin(a)).toFixed(2)); l.setAttribute('y1', (100 - r1 * Math.cos(a)).toFixed(2));
      l.setAttribute('x2', (100 + r2 * Math.sin(a)).toFixed(2)); l.setAttribute('y2', (100 - r2 * Math.cos(a)).toFixed(2));
      l.setAttribute('class', five ? 'tick tick--five' : 'tick'); els.ticks.appendChild(l);
    }
    els.arc.setAttribute('stroke-dasharray', CIRC.toFixed(2));
  })();

  function fmt(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60), r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }
  function paintDigits(text) {
    if (els.vis.getAttribute('data-t') === text) return;
    els.vis.setAttribute('data-t', text); els.vis.textContent = '';
    for (var i = 0; i < text.length; i++) {
      var s = document.createElement('span'); s.className = text.charAt(i) === ':' ? 'c' : 'd'; s.textContent = text.charAt(i); els.vis.appendChild(s);
    }
  }
  function nextLabel() {
    if (st.mode === 'focus') { var upcoming = today().cycles % CYCLES_PER_LONG === CYCLES_PER_LONG - 1 ? 'long' : 'short'; return 'Depois, ' + NAMES[upcoming].toLowerCase(); }
    return 'Depois, foco';
  }

  var lastAnnounceMin = null;
  function announceMinutes(rem, force) {
    var n = Math.ceil(rem / 60000);
    if (!force && n === lastAnnounceMin) return;
    lastAnnounceMin = n;
    els.sr.textContent = rem <= 0 ? 'Tempo esgotado' : (n <= 1 ? 'Falta 1 minuto ou menos' : 'Faltam ' + n + ' minutos');
  }

  function render() {
    var rem = st.running ? Math.max(0, st.endAt - clock.now()) : st.remaining;
    var text = fmt(rem);
    paintDigits(text);
    var frac = st.total > 0 ? rem / st.total : 0;
    els.arc.style.strokeDashoffset = (CIRC * (1 - frac)).toFixed(2);
    document.body.setAttribute('data-mode', st.mode);
    els.dialMode.textContent = NAMES[st.mode];
    els.dialNext.textContent = nextLabel();
    Array.prototype.forEach.call(document.querySelectorAll('.mode'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-mode') === st.mode ? 'true' : 'false'); });
    els.start.textContent = st.running ? 'Pausar' : (rem < st.total && rem > 0 ? 'Continuar' : 'Iniciar');
    els.peekMode.textContent = NAMES[st.mode]; els.peekTime.textContent = text;
    els.peek.setAttribute('aria-label', 'Voltar ao timer: ' + NAMES[st.mode] + ', ' + text);
    document.title = st.running ? text + ' ' + NAMES[st.mode] + ' | Pomo' : BASE_TITLE;
    if (st.running) announceMinutes(rem, false);
    peekToggle();
  }

  /* =============== aviso e tarefas =============== */
  var removedTask = null;
  function clearTaskUndo() { removedTask = null; els.taskUndo.hidden = true; }
  function notify(msg, actions) {
    els.noticeText.textContent = msg; els.noticeActions.textContent = '';
    (actions || []).forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn--small' + (a.main ? ' btn--main' : ''); b.textContent = a.label;
      b.addEventListener('click', function () { a.run(); }); els.noticeActions.appendChild(b);
    });
    els.notice.hidden = false;
  }
  function clearNotice() { els.notice.hidden = true; els.noticeText.textContent = ''; els.noticeActions.textContent = ''; }
  function taskById(id) { for (var i = 0; i < data.tasks.length; i++) if (data.tasks[i].id === id) return data.tasks[i]; return null; }

  function renderTasks() {
    els.taskList.textContent = '';
    data.tasks.forEach(function (t, idx) {
      var li = document.createElement('li'); li.className = 'task' + (t.done ? ' is-done' : '') + (data.active === t.id && !t.done ? ' is-active' : '');
      var lab = document.createElement('label'); lab.className = 'task__label';
      var cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = t.done; cb.id = 'task-' + t.id; cb.name = 'task-done-' + t.id;
      cb.addEventListener('change', function () { clearTaskUndo(); t.done = cb.checked; if (t.done && data.active === t.id) data.active = null; save(); renderTasks(); say(t.done ? 'Tarefa marcada como feita.' : 'Tarefa reaberta.'); });
      var tx = document.createElement('span'); tx.className = 'task__text'; tx.textContent = t.text;
      lab.append(cb, tx);
      var meta = document.createElement('div'); meta.className = 'task__meta';
      var cyc = document.createElement('span'); cyc.textContent = t.cycles === 1 ? '1 ciclo' : t.cycles + ' ciclos'; meta.appendChild(cyc);
      if (!t.done) {
        var fb = document.createElement('button'); fb.type = 'button'; fb.className = 'task__btn'; fb.setAttribute('aria-pressed', data.active === t.id ? 'true' : 'false');
        fb.textContent = data.active === t.id ? 'Em foco' : 'Focar nesta'; fb.setAttribute('aria-label', (data.active === t.id ? 'Tirar o foco de: ' : 'Focar nesta tarefa: ') + t.text);
        fb.addEventListener('click', function () { data.active = data.active === t.id ? null : t.id; save(); renderTasks(); });
        meta.appendChild(fb);
      }
      var del = document.createElement('button'); del.type = 'button'; del.className = 'task__btn task__btn--del'; del.textContent = 'Remover'; del.setAttribute('aria-label', 'Remover tarefa: ' + t.text);
      del.addEventListener('click', function () {
        var wasActive = data.active === t.id;
        removedTask = { task: t, index: idx, wasActive: wasActive };
        data.tasks = data.tasks.filter(function (x) { return x.id !== t.id; });
        if (wasActive) data.active = null;
        save(); renderTasks();
        els.taskUndoText.textContent = 'Tarefa removida: “' + t.text + '”.';
        els.taskUndo.hidden = false;
        els.btnTaskUndo.focus();
        say('Tarefa removida. Você pode desfazer.');
      });
      meta.appendChild(del);
      li.append(lab, meta); els.taskList.appendChild(li);
    });
    els.taskEmpty.hidden = data.tasks.length > 0;
  }

  /* =============== histórico =============== */
  function timeLabel(ts) { return new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  function renderDay() {
    var d = today();
    els.stCycles.textContent = d.cycles; els.stMinutes.textContent = d.minutes;
    var inCycle = d.cycles % CYCLES_PER_LONG;
    els.stHint.textContent = d.cycles === 0 ? 'Ciclos completos: o tempo só conta quando o foco chega ao fim.' : 'Ciclo ' + (inCycle + 1) + ' de ' + CYCLES_PER_LONG + ' até a próxima pausa longa.';
    els.histList.textContent = '';
    d.log.slice().reverse().forEach(function (e) {
      var li = document.createElement('li');
      var tm = document.createElement('time'); tm.dateTime = new Date(e.t).toISOString(); tm.textContent = timeLabel(e.t);
      var what = document.createElement('span'); what.className = e.type === 'focus' ? 'h-focus' : ''; what.textContent = NAMES[e.type] + ' ' + e.min + ' min';
      li.append(tm, what);
      if (e.task) { var tk = document.createElement('span'); tk.className = 'h-task'; tk.textContent = e.task; li.appendChild(tk); }
      els.histList.appendChild(li);
    });
    els.histEmpty.hidden = d.log.length > 0;
    var keys = Object.keys(data.days).filter(function (k) { return k !== dayKey() && (data.days[k].cycles > 0 || data.days[k].log.length); }).sort().reverse().slice(0, 6);
    els.pastList.textContent = '';
    keys.forEach(function (k) {
      var p = k.split('-'), li = document.createElement('li');
      var a = document.createElement('span'); a.textContent = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
      var b = document.createElement('span'); b.textContent = data.days[k].cycles + (data.days[k].cycles === 1 ? ' ciclo, ' : ' ciclos, ') + data.days[k].minutes + ' min';
      li.append(a, b); els.pastList.appendChild(li);
    });
    els.pastEmpty.hidden = keys.length > 0;
  }
  function pruneDays() {
    var keys = Object.keys(data.days).sort();
    while (keys.length > 30) delete data.days[keys.shift()];
  }

  /* =============== o timer =============== */
  var ticker = 0;
  function say(msg) { els.live.textContent = ''; setTimeout(function () { els.live.textContent = msg; }, 30); }
  function startTicker() { if (!ticker) ticker = setInterval(tick, 250); }
  function stopTicker() { clearInterval(ticker); ticker = 0; }

  function setMode(mode, keepNotice) {
    st.mode = mode; st.running = false; st.endAt = null; st.total = settings[mode] * 60000; st.remaining = st.total;
    stopTicker(); lastAnnounceMin = null; els.dial.classList.remove('is-done');
    if (!keepNotice) clearNotice();
    render(); renderDay(); save();
  }
  function start(silent) {
    unlockAudio();
    if (st.running) return;
    if (st.remaining <= 0) st.remaining = st.total;
    st.endAt = clock.now() + st.remaining; st.running = true; els.dial.classList.remove('is-done');
    startTicker(); lastAnnounceMin = Math.ceil(st.remaining / 60000); render(); save();
    if (!silent) say(NAMES[st.mode] + ' iniciado. ' + Math.round(st.remaining / 60000 * 10) / 10 + ' minutos.');
  }
  function pause() {
    if (!st.running) return;
    st.remaining = Math.max(0, st.endAt - clock.now()); st.running = false; st.endAt = null;
    stopTicker(); render(); save(); say('Timer pausado em ' + fmt(st.remaining) + '.');
  }
  function resetTimer() {
    setMode(st.mode); say(NAMES[st.mode] + ' reiniciado em ' + fmt(st.total) + '.');
  }
  function skipMode() {
    var from = st.mode;
    var inProgressFocus = from === 'focus' && (st.running || st.remaining < st.total);
    if (inProgressFocus && !window.confirm('Pular o foco atual sem contar o ciclo?')) return;
    var next = from === 'focus' ? (today().cycles % CYCLES_PER_LONG === CYCLES_PER_LONG - 1 ? 'long' : 'short') : 'focus';
    setMode(next);
    say(NAMES[from] + ' pulado. Modo ' + NAMES[next].toLowerCase() + ', ' + settings[next] + ' minutos.');
  }

  function complete() {
    var finished = st.mode, d = today(), t = taskById(data.active);
    var ranMin = Math.round(st.total / 60000); // a duração que de fato rodou, mesmo que o ajuste tenha mudado no meio
    if (finished === 'focus') {
      d.cycles += 1; d.minutes += ranMin;
      d.log.push({ t: clock.now(), type: 'focus', min: ranMin, task: t && !t.done ? t.text : null });
      if (t && !t.done) t.cycles += 1;
    } else {
      d.log.push({ t: clock.now(), type: finished, min: ranMin, task: null });
    }
    if (d.log.length > 200) d.log = d.log.slice(-200);
    pruneDays();
    var next = nextAfterCompleted(finished, d.cycles);
    chime(finished === 'focus');
    setMode(next, true);
    els.dial.classList.add('is-done');
    renderTasks(); renderDay();
    if (finished === 'focus') {
      var msg = 'Foco concluído. Ciclo ' + d.cycles + ' do dia. Hora da ' + NAMES[next].toLowerCase() + '.';
      var actions = [];
      if (t && !t.done) {
        msg += ' Você terminou “' + t.text + '”?';
        actions.push({ label: 'Marcar como feita', main: true, run: function () { t.done = true; if (data.active === t.id) data.active = null; save(); renderTasks(); clearNotice(); say('Tarefa marcada como feita.'); } });
        actions.push({ label: 'Ainda não', run: function () { clearNotice(); } });
      }
      notify(msg, actions); say(msg);
      if (document.hidden) document.title = 'Foco concluído | Pomo';
    } else {
      var m2 = NAMES[finished] + ' terminada. Hora de focar.'; notify(m2, []); say(m2);
      if (document.hidden) document.title = 'Pausa terminada | Pomo';
    }
    save();
    if (settings.auto) start(true);
  }
  function nextAfterCompleted(finished, cycles) {
    if (finished !== 'focus') return 'focus';
    return cycles % CYCLES_PER_LONG === 0 ? 'long' : 'short';
  }

  function tick() {
    if (!st.running) { stopTicker(); return; }
    if (st.endAt - clock.now() <= 0) { complete(); return; }
    render();
  }
  window.__pomodoroTick = tick; // usado só pelos testes automáticos

  /* =============== eventos =============== */
  els.start.addEventListener('click', function () { if (st.running) pause(); else start(); });
  els.reset.addEventListener('click', function () { resetTimer(); });
  els.skip.addEventListener('click', function () { skipMode(); });
  els.btnTaskUndo.addEventListener('click', function () {
    if (!removedTask) return;
    var pos = Math.min(removedTask.index, data.tasks.length);
    data.tasks.splice(pos, 0, removedTask.task);
    if (removedTask.wasActive) data.active = removedTask.task.id;
    clearTaskUndo(); save(); renderTasks();
    say('Tarefa restaurada.');
  });
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var target = e.target;
    var tag = target && target.tagName ? target.tagName.toLowerCase() : '';
    var isEditable = tag === 'input' || tag === 'textarea' || tag === 'select' || (target && target.isContentEditable);
    if (isEditable) return;
    if (e.code === 'Space') {
      if (tag === 'button' || tag === 'a' || tag === 'summary') return;
      e.preventDefault();
      if (st.running) pause(); else start();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      resetTimer();
    }
  });
  Array.prototype.forEach.call(document.querySelectorAll('.mode'), function (b) {
    b.addEventListener('click', function () {
      var m = b.getAttribute('data-mode'); if (m === st.mode) return;
      var inProgress = st.running || st.remaining < st.total;
      if (inProgress && !window.confirm('O tempo atual será perdido. Trocar para ' + NAMES[m].toLowerCase() + '?')) return;
      setMode(m); say('Modo ' + NAMES[m].toLowerCase() + ', ' + settings[m] + ' minutos.');
    });
  });
  els.sound.addEventListener('click', function () {
    settings.sound = !settings.sound; unlockAudio(); paintSound(); save(); say(settings.sound ? 'Som ligado.' : 'Som desligado.');
    if (settings.sound) chime(false);
  });
  function paintSound() { els.sound.setAttribute('aria-pressed', settings.sound ? 'true' : 'false'); els.sound.textContent = settings.sound ? 'Som ligado' : 'Som desligado'; }

  // ajustes de tempo
  var inputs = { focus: els.setFocus, short: els.setShort, long: els.setLong };
  function paintSettings() {
    Object.keys(inputs).forEach(function (m) { inputs[m].value = String(settings[m]); inputs[m].removeAttribute('aria-invalid'); $('min-' + m).textContent = settings[m] + '\u00A0min'; });
    els.setAuto.checked = settings.auto; els.setErr.textContent = '';
  }
  Object.keys(inputs).forEach(function (m) {
    inputs[m].addEventListener('input', function () {
      var raw = inputs[m].value.trim(), v = Number(raw), ok = /^\d+$/.test(raw) && v >= LIMITS[m][0] && v <= LIMITS[m][1];
      if (!ok) { inputs[m].setAttribute('aria-invalid', 'true'); els.setErr.textContent = 'Use um número inteiro de ' + LIMITS[m][0] + ' a ' + LIMITS[m][1] + ' minutos para ' + NAMES[m].toLowerCase() + '.'; return; }
      inputs[m].removeAttribute('aria-invalid'); els.setErr.textContent = '';
      settings[m] = v; $('min-' + m).textContent = v + '\u00A0min';
      // só muda o tempo na tela se esse modo estiver parado, do começo
      if (st.mode === m && !st.running && st.remaining === st.total) { st.total = v * 60000; st.remaining = st.total; render(); }
      save();
    });
    inputs[m].addEventListener('blur', function () { if (!inputs[m].hasAttribute('aria-invalid')) inputs[m].value = String(settings[m]); });
  });
  els.setAuto.addEventListener('change', function () { settings.auto = els.setAuto.checked; save(); });

  // tarefas
  els.taskForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = els.taskInput.value.trim(); els.taskErr.textContent = '';
    if (!text) { els.taskErr.textContent = 'Escreva o nome da tarefa antes de adicionar.'; els.taskInput.focus(); return; }
    if (data.tasks.length >= 100) { els.taskErr.textContent = 'Limite de 100 tarefas. Remova alguma para adicionar outra.'; return; }
    var t = { id: String(clock.now()) + Math.floor(Math.random() * 1000), text: text.slice(0, 80), done: false, cycles: 0 };
    clearTaskUndo();
    data.tasks.push(t); if (!data.active) data.active = t.id;
    els.taskInput.value = ''; save(); renderTasks(); say('Tarefa adicionada e em foco: ' + t.text + '.'); els.taskInput.focus();
  });
  els.taskInput.addEventListener('input', function () { els.taskErr.textContent = ''; });

  els.clearHist.addEventListener('click', function () {
    if (!window.confirm('Apagar todo o histórico de ciclos e minutos deste navegador? As tarefas continuam.')) return;
    data.days = {}; save(); renderDay(); say('Histórico apagado.');
  });

  // pílula do tempo no celular
  var timerInView = true;
  function peekToggle() {
    var hide = timerInView || !(st.running || st.remaining < st.total);
    els.peek.hidden = hide;
    els.peek.classList.toggle('is-hidden', hide);
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { timerInView = en[0].isIntersecting; peekToggle(); }, { threshold: 0.1 }).observe(els.timerBox);
  els.peek.addEventListener('click', function () {
    els.timerBox.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    els.start.focus({ preventScroll: true });
  });

  document.addEventListener('visibilitychange', function () { if (!document.hidden) { tick(); render(); } });

  /* =============== início =============== */
  var away = load();
  paintSettings(); paintSound(); renderTasks();
  if (away) {
    // o tempo acabou enquanto a página estava fechada: não conta o ciclo, porque não dá para saber se houve foco
    var nextMode = away === 'focus' ? (today().cycles % CYCLES_PER_LONG === CYCLES_PER_LONG - 1 ? 'long' : 'short') : 'focus';
    setMode(nextMode, true);
    notify('O tempo de ' + NAMES[away].toLowerCase() + ' acabou enquanto a página estava fechada. Esse ciclo não foi contado. Modo atual: ' + NAMES[nextMode].toLowerCase() + '.', []);
  } else {
    if (!st.running && st.total !== settings[st.mode] * 60000 && st.remaining === st.total) { st.total = settings[st.mode] * 60000; st.remaining = st.total; }
    if (st.running) startTicker();
    render(); renderDay();
  }
  if (!away) save();
})();
