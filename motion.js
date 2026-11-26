/* Confluență Summit 2027 · immersion layer (v2)
   Pointer depth in the hero, a live terminal, words that rise, scroll zoom on photos,
   counting figures, the day's progress line, wristband spotlight, the arrival. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  var pOf = function (el) { var v = parseFloat(el.style.getPropertyValue('--sc-p')); return isNaN(v) ? 0 : v; };

  /* ---- split headings into words (hero lines get one mask per line) */
  document.querySelectorAll('.hero__line').forEach(function (l) { l.innerHTML = '<span>' + l.innerHTML + '</span>'; });
  document.querySelectorAll('[data-words]').forEach(function (h) {
    var words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    h.innerHTML = words.map(function (w, i) {
      return '<span class="w" aria-hidden="true"><span style="--wi:' + i + '">' + w + '</span></span>';
    }).join(' ');
  });

  /* ---- entrance */
  requestAnimationFrame(function () { requestAnimationFrame(function () { document.body.classList.add('is-loaded'); }); });

  /* ---- reveal on entry: words + counters */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      if (el.hasAttribute('data-words')) el.classList.add('is-in');
      if (el.classList.contains('editions')) countUp(el);
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('[data-words]:not(#close-title), .editions').forEach(function (el) { io.observe(el); });

  function countUp(fig) {
    fig.querySelectorAll('[data-count]').forEach(function (t, i) {
      var to = +t.getAttribute('data-count');
      if (reduce) { t.textContent = to; return; }
      var t0 = performance.now() + i * 90, dur = 1100;
      t.textContent = '0';
      (function step(now) {
        var k = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
        t.textContent = Math.round(to * e);
        if (k < 1) requestAnimationFrame(step);
      })(performance.now());
    });
  }

  /* ---- hero pointer depth (lerped, desktop pointers only) */
  var hero = document.querySelector('.hero');
  var mx = 0, my = 0, tx = 0, ty = 0;
  if (fine && !reduce) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    });
    hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; });
  }

  /* ---- live terminal: one tick every couple of seconds while visible */
  var px = document.querySelector('.terminal__px');
  var last = document.querySelector('.terminal__chart g:last-child');
  if (last) last.classList.add('c-last');
  var lastRect = last && last.querySelector('rect');
  var price = 5842.30, heroVisible = true;
  new IntersectionObserver(function (e) { heroVisible = e[0].isIntersecting; }).observe(hero);
  var nf = new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (!reduce) setInterval(function () {
    if (!heroVisible || document.hidden) return;
    var d = (Math.random() - 0.46) * 3.2;
    price += d;
    px.textContent = nf.format(price);
    px.classList.toggle('is-up', d >= 0); px.classList.toggle('is-dn', d < 0);
    if (lastRect) lastRect.style.transform = 'scaleY(' + (0.7 + Math.random() * 0.6).toFixed(2) + ')';
  }, 2200);

  /* ---- wristband spotlight */
  var spot = document.querySelector('.spot');
  document.querySelectorAll('[data-spot]').forEach(function (row) {
    var xy = row.getAttribute('data-spot').split(' ');
    var on = function () { spot.style.setProperty('--sx', xy[0] + '%'); spot.style.setProperty('--sy', xy[1] + '%'); spot.classList.add('is-lit'); };
    var off = function () { spot.classList.remove('is-lit'); };
    row.addEventListener('pointerenter', on); row.addEventListener('pointerleave', off);
    row.addEventListener('focus', on); row.addEventListener('blur', off);
  });

  /* ---- per-frame: pointer lerp, photo zoom, day progress, arrival */
  var zooms = Array.prototype.slice.call(document.querySelectorAll('.zoomable'));
  var day = document.getElementById('ziua');
  var clock = day.querySelector('.clock__t');
  var cap = day.querySelector('.day__caption');
  var close = document.getElementById('rezerva');
  var closeTitle = document.getElementById('close-title');
  var lastClock = clock.textContent;

  function frame() {
    mx += (tx - mx) * 0.08; my += (ty - my) * 0.08;
    hero.style.setProperty('--mx', mx.toFixed(4));
    hero.style.setProperty('--my', my.toFixed(4));

    var vh = window.innerHeight;
    zooms.forEach(function (z) {
      var r = z.getBoundingClientRect();
      z.style.setProperty('--zp', clamp((vh - r.top) / (vh + r.height), 0, 1).toFixed(4));
    });

    root.style.setProperty('--day-p', clamp(pOf(day) / 0.9, 0, 1).toFixed(4));
    if (clock.textContent !== lastClock) {
      lastClock = clock.textContent;
      clock.classList.remove('is-tick'); void clock.offsetWidth; clock.classList.add('is-tick');
      cap.classList.add('is-swap'); setTimeout(function () { cap.classList.remove('is-swap'); }, 140);
    }

    var cp = pOf(close);
    if (cp > 0.5 && !close.classList.contains('is-arrived')) { close.classList.add('is-arrived'); closeTitle.classList.add('is-in'); }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
