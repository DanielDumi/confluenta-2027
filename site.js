/* Confluență Summit 2027 · page behaviour on top of the scrollcraft engine.
   1. The split: one divider position for the whole page, keyed per section.
   2. The day: the agenda tape plays under the scroll.
   3. The sign-up form. */
(function () {
  'use strict';
  ScrollCraft.mount(document.body);

  var root = document.documentElement;
  var clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var phone = window.matchMedia('(max-width: 860px)');

  /* ---------------------------------------------------------- the split */
  // data-split="p value, p value, ..." : divider position in % of width, keyed on the act's own progress.
  var keyed = Array.prototype.map.call(document.querySelectorAll('[data-split]'), function (el) {
    var keys = el.getAttribute('data-split').split(',').map(function (pair) {
      var v = pair.trim().split(/\s+/).map(Number); return { p: v[0], v: v[1] };
    });
    return { el: el, keys: keys };
  });
  var divider = document.querySelector('.divider');
  var mbar = document.querySelector('.mbar');
  var close = document.getElementById('rezerva');
  var day = document.getElementById('ziua');

  function actP(el) {
    var v = parseFloat(el.style.getPropertyValue('--sc-p'));
    return isNaN(v) ? 0 : v;
  }
  function valueAt(keys, p) {
    if (p <= keys[0].p) return keys[0].v;
    for (var i = 1; i < keys.length; i++) {
      if (p <= keys[i].p) {
        var t = (p - keys[i - 1].p) / (keys[i].p - keys[i - 1].p);
        return keys[i - 1].v + (keys[i].v - keys[i - 1].v) * ease(t);
      }
    }
    return keys[keys.length - 1].v;
  }
  function targetSplit() {
    var mid = window.innerHeight * 0.5;
    for (var i = 0; i < keyed.length; i++) {
      var r = keyed[i].el.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) return valueAt(keyed[i].keys, actP(keyed[i].el));
    }
    return 50;
  }

  var cur = 50;
  function frame() {
    var w = root.clientWidth;
    var target = targetSplit();
    cur = reduce.matches ? target : cur + (target - cur) * 0.2;
    if (Math.abs(target - cur) < 0.02) cur = target;
    root.style.setProperty('--split-x', (cur / 100 * w).toFixed(1) + 'px');

    var max = document.documentElement.scrollHeight - window.innerHeight;
    root.style.setProperty('--page-p', (max > 0 ? window.scrollY / max : 0).toFixed(4));

    var cp = actP(close);
    root.style.setProperty('--close-p', cp.toFixed(3));
    var closeIn = close.getBoundingClientRect().top < window.innerHeight * 0.5;
    divider.classList.toggle('is-gone', cur < 3 || (closeIn && cp > 0.3));
    mbar.classList.toggle('is-gone', closeIn && cp > 0.4);
    var inHero = window.scrollY < window.innerHeight * 0.6;
    divider.classList.toggle('is-hero', inHero);
    mbar.classList.toggle('is-hero', inHero);

    tick();
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------- the day, as a tape */
  var rows = Array.prototype.slice.call(day.querySelectorAll('.tape li'));
  var mins = rows.map(function (li) { var t = li.getAttribute('data-t').split(':'); return +t[0] * 60 + +t[1]; });
  var imgs = Array.prototype.slice.call(day.querySelectorAll('[data-room-img]'));
  var clockEl = day.querySelector('.clock__t');
  var capT = day.querySelector('.day__cap-t');
  var capS = day.querySelector('.day__cap-s');
  var START = mins[0], END = mins[mins.length - 1];
  var lastM = -1;
  var fmt = function (m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

  function tick() {
    // reach 20:30 a little before the act ends, so the last row holds
    var p = clamp(actP(day) / 0.9, 0, 1);
    var m = Math.round((START + (END - START) * p) / 5) * 5;
    if (m === lastM) return;
    lastM = m;
    var now = 0;
    for (var i = 0; i < mins.length; i++) if (mins[i] <= m) now = i;
    rows.forEach(function (li, i) {
      li.classList.toggle('is-done', i < now);
      li.classList.toggle('is-now', i === now);
    });
    clockEl.textContent = fmt(m);
    capT.textContent = rows[now].getAttribute('data-t');
    capS.textContent = rows[now].querySelector('span').textContent;
    setRoom(rows[now].getAttribute('data-room'));
  }

  /* the room photo follows the hour; each change ripples in (Animation.txt), one ripple at a time */
  var roomHost = day.querySelector('.day__room');
  var shownRoom = 'lounge', wantRoom = 'lounge', rippling = false;
  var srcOf = function (r) { return day.querySelector('[data-room-img="' + r + '"]').getAttribute('src'); };
  function showRoom(r) {
    shownRoom = r;
    imgs.forEach(function (img) { img.classList.toggle('is-on', img.getAttribute('data-room-img') === r); });
  }
  function setRoom(r) {
    wantRoom = r;
    if (rippling || r === shownRoom) return;
    if (!window.Ripple || phone.matches) { showRoom(r); return; }
    rippling = true;
    var from = shownRoom;
    roomHost.classList.add('is-rippling');
    window.Ripple.transition(roomHost, srcOf(from), srcOf(r), { duration: 1300, strength: 0.9 }).then(function () {
      roomHost.classList.add('is-snap');
      showRoom(r);
      setTimeout(function () { roomHost.classList.remove('is-snap'); }, 60);
      roomHost.classList.remove('is-rippling');
      rippling = false;
      if (wantRoom !== shownRoom) setRoom(wantRoom);
    });
  }

  /* the close now leads to the tickets and the cart (cart.js) */

  requestAnimationFrame(frame);
})();
