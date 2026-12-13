// Sem JS, ou se este arquivo falhar, tudo aparece: a classe "js" (que esconde o conteúdo para a entrada ao rolar) só é posta aqui.
(function () {
  document.documentElement.classList.add('js');

  var openingStatus = document.querySelector('[data-opening-status]');
  if (openingStatus) {
    var cuiabaClock = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Cuiaba',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    });

    var updateOpeningStatus = function () {
      var parts = cuiabaClock.formatToParts(new Date()).reduce(function (result, part) {
        result[part.type] = part.value;
        return result;
      }, {});
      var hour = Number(parts.hour);
      var isOpenDay = ['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].includes(parts.weekday);
      var isOpen = isOpenDay && hour >= 17 && hour < 23;

      var text;
      if (isOpen) text = 'Aberta agora';
      else if (isOpenDay && hour < 17) text = 'Fechada, abre hoje às 17h';
      else if (parts.weekday === 'Sun') text = 'Fechada, abre terça às 17h';
      else if (parts.weekday === 'Mon') text = 'Fechada hoje, abre amanhã às 17h';
      else text = 'Fechada, abre amanhã às 17h';
      if (openingStatus.textContent !== text) openingStatus.textContent = text;
      openingStatus.classList.toggle('is-open', isOpen);
    };

    updateOpeningStatus();
    window.setInterval(updateOpeningStatus, 60000);
  }

  var styleFilter = document.querySelector('[data-style-filter]');
  var tapItems = document.querySelectorAll('.tap[data-style]');
  var tapCount = document.querySelector('[data-tap-count]');

  if (styleFilter && tapCount) {
    var updateTapList = function () {
      var visibleCount = 0;
      Array.prototype.forEach.call(tapItems, function (tap) {
        var matches = styleFilter.value === 'all' || tap.dataset.style === styleFilter.value;
        tap.hidden = !matches;
        if (matches) visibleCount += 1;
      });

      tapCount.textContent = visibleCount + (visibleCount === 1
        ? ' cerveja disponível'
        : ' cervejas disponíveis');
    };

    var fromUrl = new URLSearchParams(window.location.search).get('estilo');
    if (fromUrl && styleFilter.querySelector('option[value="' + fromUrl + '"]')) styleFilter.value = fromUrl;

    styleFilter.addEventListener('change', function () {
      updateTapList();
      try {
        var url = new URL(window.location.href);
        if (styleFilter.value === 'all') url.searchParams.delete('estilo'); else url.searchParams.set('estilo', styleFilter.value);
        window.history.replaceState(null, '', url);
      } catch (e) { /* sem história: segue sem guardar o filtro */ }
    });
    updateTapList();
  }

  // Reserva: a casa é fictícia e não tem número de WhatsApp. O botão copia a mensagem pronta
  // e diz isso claramente; nunca abre um link de WhatsApp sem destinatário.
  var guestSelects = document.querySelectorAll('[data-reservation-count], [data-reservation-count-sticky]');
  var reserveButtons = document.querySelectorAll('[data-reserve]');
  var toast = document.querySelector('[data-reserve-toast]');
  var toastText = document.querySelector('[data-reserve-text]');

  if (guestSelects.length && reserveButtons.length && toast && toastText) {
    var reserveMessage = function () {
      var people = Number(guestSelects[0].value);
      return 'Oi! Quero reservar uma mesa para ' + people + ' ' + (people === 1 ? 'pessoa' : 'pessoas') + '.';
    };
    var closeToast = function () { toast.hidden = true; };

    Array.prototype.forEach.call(guestSelects, function (select) {
      select.addEventListener('change', function () {
        Array.prototype.forEach.call(guestSelects, function (other) { other.value = select.value; });
        closeToast();
      });
    });

    var showToast = function (copied) {
      var message = reserveMessage();
      toastText.textContent = (copied ? 'Pedido copiado: “' : 'Não deu para copiar sozinho. O pedido é: “') + message +
        '” Demonstração: a casa é fictícia e não tem número de WhatsApp.';
      toast.hidden = false;
    };

    Array.prototype.forEach.call(reserveButtons, function (button) {
      button.addEventListener('click', function () {
        var message = reserveMessage();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(message).then(function () { showToast(true); }, function () { showToast(false); });
        } else {
          showToast(false);
        }
      });
    });

    document.querySelector('[data-reserve-close]').addEventListener('click', closeToast);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !toast.hidden) closeToast(); });
  }

  // Pausa das animações (faixas rolantes e entrada ao rolar), para quem não usa prefers-reduced-motion.
  var motionToggle = document.querySelector('[data-motion-toggle]');
  if (motionToggle) {
    motionToggle.addEventListener('click', function () {
      var paused = document.documentElement.classList.toggle('is-paused');
      motionToggle.setAttribute('aria-pressed', String(paused));
      motionToggle.textContent = paused ? 'Retomar animações' : 'Pausar animações';
    });
  }

  var items = document.querySelectorAll('[data-reveal]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-in'); });
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

  items.forEach(function (el, i) {
    // pequeno atraso escalonado só entre as linhas da lista de cervejas
    if (el.classList.contains('tap')) {
      el.style.transitionDelay = (i % 6) * 50 + 'ms';
    }
    io.observe(el);
  });
})();
