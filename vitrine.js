/* Vitrine do Henrique Magalhães — a linha do tempo em 3D (sala Tempo).
   JavaScript puro, sem biblioteca. Sem ele a sala mostra a lista em ordem. A viagem automática dura ~3 s, roda uma vez
   e não roda com "reduzir movimento". O hero e o resto da página não têm animação. */
(function () {
  'use strict';
  var doc = document;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var reduced = mq.matches;
  if (mq.addEventListener) { mq.addEventListener('change', function () { reduced = mq.matches; render(); }); }

  var listEl = doc.getElementById('tl-list'), stack = doc.getElementById('tl-stack'), range = doc.getElementById('tl-range');
  var out = doc.getElementById('tl-out'), txt = doc.getElementById('tl-text'), openA = doc.getElementById('tl-open');
  if (!(listEl && stack && range && out && txt && openA)) { return; }

  var items = Array.prototype.map.call(listEl.children, function (li) {
    var st = li.querySelector('strong'), name = (st ? st.textContent : '').replace(/\.\s*$/, '');
    return { img: li.getAttribute('data-img'), w: li.getAttribute('data-w'), h: li.getAttribute('data-h'), href: li.getAttribute('data-href'), name: name, text: li.textContent.replace(st ? st.textContent : '', '').trim() };
  });
  var sel = items.length - 1;
  var els = items.map(function (it, i) {
    var li = doc.createElement('li'), im = doc.createElement('img');
    li.className = 'tl__item'; im.src = it.img; im.alt = ''; im.width = Number(it.w); im.height = Number(it.h); im.loading = 'lazy'; im.decoding = 'async';
    li.appendChild(im); stack.appendChild(li);
    li.addEventListener('click', function () { select(i); });
    return li;
  });
  function render() {
    els.forEach(function (el, i) {
      var r = i - sel, a = Math.abs(r);
      el.style.transform = reduced ? (a ? 'scale(.9)' : 'none') : 'translate3d(' + (r * 34) + '%,0,' + (-a * 130) + 'px) rotateY(' + (-r * 15) + 'deg) scale(' + (1 - a * 0.03) + ')';
      el.style.opacity = a > 3 ? '0' : String(a === 0 ? 1 : Math.max(0.12, 0.72 - a * 0.2));
      el.style.zIndex = String(50 - a);
      el.style.pointerEvents = a > 3 ? 'none' : '';
      el.style.cursor = a ? 'pointer' : 'default';
    });
  }
  function select(i, quiet) {
    sel = clamp(i, 0, items.length - 1);
    var it = items[sel], label = (sel + 1) + ' de ' + items.length + ': ' + it.name;
    range.value = String(sel + 1);
    range.setAttribute('aria-valuetext', 'Passo ' + label);
    out.textContent = label; txt.textContent = it.text;
    openA.href = it.href; openA.textContent = 'Abrir ' + it.name;
    render();
  }
  range.addEventListener('input', function () { select(Number(range.value) - 1); writeStep(); });
  // o passo vai para o endereço (?passo=N#tempo), para poder ser compartilhado
  function writeStep() {
    if (!(window.history && history.replaceState)) { return; }
    try { history.replaceState(null, '', '?passo=' + (sel + 1) + '#tempo'); } catch (e) { /* arquivo local: sem endereço */ }
  }
  var fromUrl = /[?&]passo=(\d+)/.exec(window.location.search), wanted = fromUrl ? Number(fromUrl[1]) : 0;
  var hasWanted = wanted >= 1 && wanted <= items.length;
  select(hasWanted ? wanted - 1 : items.length - 1, true);

  // quando a sala aparece, a linha do tempo "viaja" do primeiro ao último projeto uma vez
  var tl = doc.getElementById('tl');
  if (tl && 'IntersectionObserver' in window && !reduced && !hasWanted) {
    var played = false, tIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting || played) { return; }
        played = true; tIO.disconnect();
        var i = 0; select(0, true);
        var timer = window.setInterval(function () {
          i++; select(i, true);
          if (i >= items.length - 1) { window.clearInterval(timer); select(i); }
        }, 320);
        range.addEventListener('pointerdown', function () { window.clearInterval(timer); }, { once: true });
        range.addEventListener('keydown', function () { window.clearInterval(timer); }, { once: true });
      });
    }, { threshold: 0.45 });
    tIO.observe(tl);
  }
})();
