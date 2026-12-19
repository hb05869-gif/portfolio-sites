/* Vitrine do Henrique Magalhães: a luz que segue o cursor.
   JavaScript puro. Todo o conteúdo já está no HTML; sem este arquivo a luz só fica parada num ponto.
   Só segue mouse e caneta (toque não tem cursor) e não segue com "reduzir movimento". */
(function () {
  'use strict';
  var root = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  if (!window.requestAnimationFrame) { return; }
  var reduced = mq.matches;

  var tx = window.innerWidth * 0.7, ty = window.innerHeight * 0.24; // alvo (onde o cursor está)
  var cx = tx, cy = ty;                                             // posição atual da luz (chega devagar ao alvo)
  var running = false;

  function frame() {
    cx += (tx - cx) * 0.12;
    cy += (ty - cy) * 0.12;
    root.style.setProperty('--lx', cx.toFixed(1) + 'px');
    root.style.setProperty('--ly', cy.toFixed(1) + 'px');
    if (Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) {
      window.requestAnimationFrame(frame);
    } else { running = false; }
  }
  function kick() { if (!running) { running = true; window.requestAnimationFrame(frame); } }

  window.addEventListener('pointermove', function (e) {
    if (reduced || e.pointerType === 'touch') { return; }
    tx = e.clientX; ty = e.clientY; kick();
  }, { passive: true });

  if (mq.addEventListener) {
    mq.addEventListener('change', function () {
      reduced = mq.matches;
      if (reduced) { tx = cx; ty = cy; root.style.removeProperty('--lx'); root.style.removeProperty('--ly'); }
    });
  }
})();
