// Entrada ao rolar: curta e discreta. Sem JS ou com prefers-reduced-motion, tudo já aparece.
(function () {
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

      openingStatus.textContent = isOpen ? 'Aberta agora' : 'Fechada, abre às 17h';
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

    styleFilter.addEventListener('change', updateTapList);
    updateTapList();
  }

  var reservationCount = document.querySelector('[data-reservation-count]');
  var whatsappLinks = document.querySelectorAll('[data-whatsapp-link]');

  if (reservationCount && whatsappLinks.length) {
    var updateReservationLinks = function () {
      var people = Number(reservationCount.value);
      var noun = people === 1 ? 'pessoa' : 'pessoas';
      var message = 'Oi! Quero reservar uma mesa para ' + people + ' ' + noun + '.';
      var href = 'https://wa.me/?text=' + encodeURIComponent(message);

      Array.prototype.forEach.call(whatsappLinks, function (link) {
        link.href = href;
      });
    };

    reservationCount.addEventListener('change', updateReservationLinks);
    updateReservationLinks();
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
