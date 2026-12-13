(function () {
  // A página só esconde os blocos "para revelar" depois que este script roda: se ele falhar, tudo continua visível.
  document.documentElement.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1) Controle antes/depois
  var stage = document.getElementById('ba');
  var range = document.getElementById('ba-range');
  if (stage && range) {
    var update = function () {
      stage.style.setProperty('--p', range.value);
      var v = Number(range.value);
      range.setAttribute('aria-valuetext', v + '% da foto mostrando o antes e ' + (100 - v) + '% o depois');
    };
    range.addEventListener('input', update);
    // Teclado: setas movem de 5 em 5 (o passo de 1% era lento demais para quem não usa mouse)
    range.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 5 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -5 : 0;
      if (!d) return;
      e.preventDefault();
      range.value = Math.max(0, Math.min(100, Number(range.value) + d));
      update();
    });
    update();
  }

  // 2) Entrada ao rolar
  var items = document.querySelectorAll('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  // 3) Botão fixo no celular: aparece depois do topo e some quando a oferta está na tela
  var sticky = document.getElementById('sticky');
  var hero = document.querySelector('.hero');
  var offer = document.getElementById('oferta');
  if (sticky && hero && 'IntersectionObserver' in window) {
    var heroOut = false, offerIn = false, quizIn = false;
    var apply = function () { sticky.classList.toggle('is-visible', heroOut && !offerIn && !quizIn); };
    new IntersectionObserver(function (en) { heroOut = !en[0].isIntersecting; apply(); }).observe(hero);
    new IntersectionObserver(function (en) { offerIn = en[0].isIntersecting; apply(); }, { threshold: 0.25 }).observe(offer);
    // o botão fixo também sai da frente enquanto a pessoa responde o quiz
    var quizEl = document.getElementById('quiz');
    if (quizEl) new IntersectionObserver(function (en) { quizIn = en[0].isIntersecting; apply(); }, { threshold: 0.1 }).observe(quizEl);
  } else if (sticky) {
    sticky.classList.add('is-visible');
  }

  // 4) Barra de progresso da rolagem
  var bar = document.getElementById('progress');
  if (bar) {
    var ticking = false;
    var paint = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var r = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = 'scaleX(' + r + ')';
      ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(paint); }
    }, { passive: true });
    window.addEventListener('resize', paint);
    paint();
  }

  // Botão de compra: o curso é fictício, então leva ao aviso de demonstração (nada abre fora da página)
  var demo = document.getElementById('demo');
  Array.prototype.forEach.call(document.querySelectorAll('[data-demo]'), function (a) {
    a.addEventListener('click', function (e) {
      if (!demo) return;
      e.preventDefault();
      demo.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
      demo.classList.add('is-flash');
      try { demo.focus({ preventScroll: true }); } catch (err) { /* sem foco */ }
      window.setTimeout(function () { demo.classList.remove('is-flash'); }, 2400);
    });
  });

  // 5) Quiz "Por onde começar?"
  var form = document.getElementById('quiz-form');
  var out = document.getElementById('quiz-result');
  if (form && out) {
    var names = {
      1: 'O celular como câmera', 2: 'Luz: o que separa foto boa de foto comum',
      3: 'Enquadramento sem regra decorada', 4: 'Retratos que parecem de revista',
      5: 'Edição em 5 minutos', 6: 'Seu estilo e seu portfólio'
    };
    var why = {
      1: 'Antes de tudo, vale conhecer o que o seu celular já faz sozinho.',
      2: 'A luz é o que mais muda a cara das suas fotos.',
      3: 'O corte certo resolve cenas bonitas que saem bagunçadas.',
      4: 'Gente fotografada com naturalidade pede menos pose e mais luz.',
      5: 'Cinco ajustes bem feitos transformam fotos boas em fotos prontas.',
      6: 'Hora de transformar boas fotos em um estilo reconhecível.'
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var picks = ['q1', 'q2', 'q3'].map(function (n) {
        var c = form.querySelector('input[name="' + n + '"]:checked');
        return c ? Number(c.value) : null;
      });
      out.textContent = '';
      if (picks.indexOf(null) !== -1) {
        var err = document.createElement('p');
        err.className = 'quiz__error';
        var faltam = ['q1', 'q2', 'q3'].filter(function (n, i) { return picks[i] === null; });
        err.textContent = faltam.length === 3
          ? 'Responda as três perguntas para ver a recomendação.'
          : 'Falta responder ' + (faltam.length === 1 ? 'a pergunta ' : 'as perguntas ') + faltam.map(function (n) { return n.charAt(1); }).join(' e ') + ' para ver a recomendação.';
        out.appendChild(err);
        var missing = faltam[0];
        var f = form.querySelector('input[name="' + missing + '"]');
        if (f) f.focus();
        return;
      }
      // Mais votado vence; em empate, vale a resposta do objetivo (3ª pergunta), depois a 1ª.
      var count = {}, best = picks[2];
      picks.forEach(function (m) { count[m] = (count[m] || 0) + 1; });
      [picks[2], picks[0], picks[1]].forEach(function (m) { if (count[m] > count[best]) best = m; });
      var eb = document.createElement('p'); eb.className = 'eyebrow'; eb.textContent = 'Comece pelo módulo ' + best;
      var st = document.createElement('strong'); st.textContent = names[best];
      var pp = document.createElement('p'); pp.textContent = why[best];
      var a = document.createElement('a'); a.href = '#mod-' + best; a.textContent = 'Ver o módulo ' + best + ' na lista';
      var cta = document.createElement('a'); cta.className = 'btn'; cta.href = '#oferta'; cta.textContent = 'Quero entrar no curso →';
      out.append(eb, st, pp, a, cta);
      Array.prototype.forEach.call(document.querySelectorAll('.mod.is-pick'), function (m) { m.classList.remove('is-pick'); });
      var target = document.getElementById('mod-' + best);
      if (target) target.classList.add('is-pick');
      out.focus();
    });
    form.addEventListener('change', function () { if (out.querySelector('.quiz__error')) out.textContent = ''; });
  }
})();
