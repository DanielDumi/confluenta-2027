/* Confluență Summit 2027 · cart
   Tiers, a cart kept in localStorage, a drawer with steppers, and a two-step demo checkout.
   Practice build: no payment is taken and no card details are ever asked for. */
(function () {
  'use strict';

  var TIERS = {
    'stream':       { name: 'Stream',       kind: 'Online',  price: 79,   band: 'screen',   max: 10 },
    'stream-vip':   { name: 'Stream VIP',   kind: 'Online',  price: 129,  band: 'screen2',  max: 10 },
    'trader':       { name: 'Trader',       kind: 'În sală', price: 349,  band: 'silver',   max: 10 },
    'market-maker': { name: 'Market Maker', kind: 'În sală', price: 699,  band: 'sapphire', max: 10 },
    'fund-manager': { name: 'Fund Manager', kind: 'În sală', price: 1990, band: 'gold',     max: 2 }
  };
  var ORDER = ['stream', 'stream-vip', 'trader', 'market-maker', 'fund-manager'];
  var UPGRADE = { 'trader': 'market-maker', 'market-maker': 'fund-manager', 'stream': 'stream-vip' };
  var KEY = 'confluenta-cart';
  var nf = new Intl.NumberFormat('ro-RO');
  var lei = function (n) { return nf.format(n) + ' lei'; };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var cart = {};
  try { cart = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { cart = {}; }
  Object.keys(cart).forEach(function (k) { if (!TIERS[k] || !(cart[k] > 0)) delete cart[k]; });
  var save = function () { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} };
  var count = function () { return Object.keys(cart).reduce(function (s, k) { return s + cart[k]; }, 0); };
  var total = function () { return Object.keys(cart).reduce(function (s, k) { return s + cart[k] * TIERS[k].price; }, 0); };

  var root = document.getElementById('cart');
  var panel = root.querySelector('.cart__panel');
  var list = root.querySelector('.cart__items');
  var empty = root.querySelector('.cart__empty');
  var upsell = root.querySelector('.cart__upsell');
  var totalEl = root.querySelector('[data-cart-total]');
  var next = root.querySelector('[data-cart-next]');
  var back = root.querySelector('[data-cart-back]');
  var form = root.querySelector('.cart__form');
  var err = root.querySelector('.cart__err');
  var steps = root.querySelectorAll('[data-step]');
  var foot = root.querySelector('.cart__foot');
  var toast = document.querySelector('.toast');
  var step = 'items';

  /* ------------------------------------------------------------- render */
  function render() {
    var n = count(), t = total();
    document.querySelectorAll('[data-cart-count]').forEach(function (el) { el.textContent = n; el.parentNode.classList.toggle('has-items', n > 0); });
    document.querySelectorAll('.cartbtn').forEach(function (b) { b.setAttribute('aria-label', 'Coșul tău, ' + n + (n === 1 ? ' bilet' : ' bilete')); });
    document.querySelectorAll('[data-cart-total-inline]').forEach(function (el) { el.textContent = n ? '· ' + lei(t) : ''; });
    document.querySelectorAll('[data-add]').forEach(function (b) {
      var k = b.getAttribute('data-add'), q = cart[k] || 0;
      b.classList.toggle('is-in', q > 0);
      b.disabled = q >= TIERS[k].max;
      b.lastChild.textContent = q >= TIERS[k].max ? 'Maxim' : q > 0 ? 'În coș · ' + q : 'Adaugă';
    });
    totalEl.textContent = lei(t);

    list.innerHTML = ORDER.filter(function (k) { return cart[k]; }).map(function (k) {
      var tr = TIERS[k], q = cart[k];
      return '<li class="ci" data-k="' + k + '">' +
        '<i class="band band--' + tr.band + '"></i>' +
        '<div class="ci__main"><b>' + tr.name + '</b><span>' + tr.kind + ' · ' + lei(tr.price) + '</span></div>' +
        '<div class="step" role="group" aria-label="Cantitate ' + tr.name + '">' +
          '<button type="button" data-dec="' + k + '" aria-label="Scade un bilet ' + tr.name + '"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button>' +
          '<output aria-live="polite">' + q + '</output>' +
          '<button type="button" data-inc="' + k + '" aria-label="Adaugă un bilet ' + tr.name + '"' + (q >= tr.max ? ' disabled' : '') + '><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>' +
        '</div>' +
        '<b class="ci__sum">' + lei(q * tr.price) + '</b>' +
        '<button type="button" class="ci__rm" data-rm="' + k + '">Elimină</button>' +
      '</li>';
    }).join('');
    empty.hidden = n > 0;

    // one quiet suggestion: the next tier up, with the real difference
    var up = ORDER.slice().reverse().filter(function (k) { return cart[k] && UPGRADE[k] && !cart[UPGRADE[k]]; })[0];
    if (up && step === 'items') {
      var to = TIERS[UPGRADE[up]];
      upsell.hidden = false;
      upsell.innerHTML = '<span>Cu ' + nf.format(to.price - TIERS[up].price) + ' lei în plus pe bilet treci la <b>' + to.name + '</b></span>' +
        '<button type="button" class="ci__rm" data-upgrade="' + up + '">Schimbă</button>';
    } else upsell.hidden = true;

    foot.hidden = n === 0 && step !== 'done';
    next.textContent = step === 'items' ? 'Continuă' : step === 'details' ? 'Rezervă · ' + lei(t) : 'Închide';
    back.hidden = step !== 'details';
    foot.classList.toggle('is-done', step === 'done');
  }

  function setQty(k, q) {
    q = Math.max(0, Math.min(TIERS[k].max, q));
    if (q) cart[k] = q; else delete cart[k];
    save(); render();
  }

  /* -------------------------------------------------------------- toast */
  var tt = 0;
  function say(text) {
    toast.querySelector('.toast__t').textContent = text;
    toast.classList.add('is-on');
    clearTimeout(tt);
    tt = setTimeout(function () { toast.classList.remove('is-on'); }, 3200);
  }
  function bump() {
    document.querySelectorAll('.cartbtn').forEach(function (b) {
      if (reduce) return;
      b.classList.remove('is-bump'); void b.offsetWidth; b.classList.add('is-bump');
    });
  }

  /* ------------------------------------------------------------- drawer */
  var lastFocus = null;
  function open() {
    lastFocus = document.activeElement;
    setStep(count() ? 'items' : 'items');
    root.classList.add('is-open');
    root.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('cart-lock');
    toast.classList.remove('is-on');
    setTimeout(function () { panel.focus(); }, 30);
  }
  function close() {
    root.classList.remove('is-open');
    root.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('cart-lock');
    if (step === 'done') { setStep('items'); }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function setStep(s) {
    step = s;
    steps.forEach(function (el) { el.hidden = el.getAttribute('data-step') !== s; });
    render();
  }

  /* ------------------------------------------------------------- events */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-add],[data-inc],[data-dec],[data-rm],[data-upgrade],[data-cart-open],[data-cart-close],[data-cart-next],[data-cart-back]');
    if (!t) return;
    var k;
    if ((k = t.getAttribute('data-add'))) {
      setQty(k, (cart[k] || 0) + 1); bump();
      say(TIERS[k].name + ' adăugat în coș · ' + lei(total()));
    } else if ((k = t.getAttribute('data-inc'))) setQty(k, cart[k] + 1);
    else if ((k = t.getAttribute('data-dec'))) setQty(k, cart[k] - 1);
    else if ((k = t.getAttribute('data-rm'))) setQty(k, 0);
    else if ((k = t.getAttribute('data-upgrade'))) {
      var to = UPGRADE[k], q = cart[k];
      delete cart[k];
      cart[to] = Math.min(TIERS[to].max, (cart[to] || 0) + q);
      save(); render();
    }
    else if (t.hasAttribute('data-cart-open')) { e.preventDefault(); open(); }
    else if (t.hasAttribute('data-cart-close')) { close(); }
    else if (t.hasAttribute('data-cart-back')) setStep('items');
    else if (t.hasAttribute('data-cart-next')) {
      if (step === 'items') { setStep('details'); form.querySelector('input').focus(); }
      else if (step === 'details') submit();
      else close();
    }
  });
  function submit() {
    var bad = Array.prototype.filter.call(form.querySelectorAll('input'), function (i) { return !i.checkValidity(); })[0];
    if (bad) {
      err.textContent = bad.type === 'email' ? 'Verifică adresa de email' : bad.type === 'checkbox' ? 'Confirmă termenii și condițiile' : 'Completează numele';
      bad.focus();
      return;
    }
    err.textContent = '';
    // Practice build: this is where a real payment provider would take over.
    cart = {}; save();
    form.reset();
    setStep('done');
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); submit(); });
  form.addEventListener('input', function () { err.textContent = ''; });

  document.addEventListener('keydown', function (e) {
    if (!root.classList.contains('is-open')) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    var f = Array.prototype.filter.call(panel.querySelectorAll('button, a[href], input'), function (el) { return !el.disabled && el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  setStep('items');
})();
