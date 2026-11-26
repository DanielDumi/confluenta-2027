/* Vanilla port of the Water Ripple Carousel (Animation.txt).
   window.Ripple.transition(host, fromSrc, toSrc, opts) runs one ripple over any box: a ring of
   bending water spreads from (x, y), refracting the old picture at its edge, the new one inside it.
   window.Ripple.carousel(host, slides, opts) is the full carousel: tap, arrows, swipe, keys, autoplay.
   Without WebGL, or with reduced motion, it falls back to a short fade. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // #region logic (unchanged from the component)
  function wrap(i, n) { return n ? ((i % n) + n) % n : 0; }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function defaultOrigin(dir, w, h, r) { return [w * (dir >= 0 ? 0.62 + r * 0.25 : 0.13 + r * 0.25), h * (0.3 + r * 0.4)]; }
  function coverScale(w, h, iw, ih) { var box = w / h, img = iw / ih; return box > img ? [1, img / box] : [box / img, 1]; }
  function ringRadius(t, x, y, w, h) {
    var far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) / h;
    return Math.min(1, Math.max(0, t)) * (far + 0.18);
  }
  // #endregion

  var VERT = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  var FRAG = [
    'precision highp float;',
    'varying vec2 uv;',
    'uniform sampler2D A,B;',
    'uniform vec2 c,ca,cb;',
    'uniform float r,asp,str;',
    'vec2 cov(vec2 u,vec2 s){return (u-.5)*s+.5;}',
    'void main(){',
    '  vec2 q=(uv-c)*vec2(asp,1.);',
    '  float d=length(q);',
    '  float w=exp(-pow((d-r)*7.,2.));',
    '  vec2 off=normalize(q+1e-5)*sin((d-r)*70.)*.014*str*w/vec2(asp,1.);',
    '  vec2 u2=clamp(uv+off,0.,1.);',
    '  vec3 a=texture2D(A,cov(u2,ca)).rgb;',
    '  vec3 b=texture2D(B,cov(u2,cb)).rgb;',
    '  float m=smoothstep(r+.03,r-.03,d);',
    '  gl_FragColor=vec4(mix(a,b,m)+w*.07*str,1.);',
    '}'
  ].join('\n');

  var cache = {};
  function load(src) {
    if (!cache[src]) cache[src] = new Promise(function (res, rej) {
      var im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = function () { (im.decode ? im.decode().catch(function () {}) : Promise.resolve()).then(function () { res(im); }); };
      im.onerror = rej;
      im.src = src;
    });
    return cache[src];
  }

  /* one ripple over `host`; resolves when the new picture fills it */
  function transition(host, from, to, opt) {
    opt = opt || {};
    var w = host.clientWidth, h = host.clientHeight;
    var x = opt.x != null ? opt.x : defaultOrigin(1, w, h, Math.random())[0];
    var y = opt.y != null ? opt.y : defaultOrigin(1, w, h, Math.random())[1];
    var duration = opt.duration || 1900, strength = opt.strength == null ? 1 : opt.strength;
    var pos = opt.position || [0.5, 0.5];

    if (reduce) return fade(host, to, pos);
    var cv = document.createElement('canvas');
    cv.className = 'ripple__layer';
    cv.setAttribute('aria-hidden', 'true');
    var gl = cv.getContext('webgl', { premultipliedAlpha: false });
    if (!gl) return fade(host, to, pos);
    host.appendChild(cv);

    return Promise.all([load(from), load(to)]).then(function (list) {
      var sh = function (type, code) { var o = gl.createShader(type); gl.shaderSource(o, code); gl.compileShader(o); return o; };
      var prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      var U = function (k) { return gl.getUniformLocation(prog, k); };
      var a = list[0], b = list[1];
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      [a, b].forEach(function (im, i) {
        gl.activeTexture(i ? gl.TEXTURE1 : gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      });
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform1i(U('A'), 0); gl.uniform1i(U('B'), 1);
      gl.uniform2f(U('c'), x / w, 1 - y / h);
      // cover crop, shifted toward the image's object-position
      gl.uniform2fv(U('ca'), coverScale(w, h, a.naturalWidth, a.naturalHeight));
      gl.uniform2fv(U('cb'), coverScale(w, h, b.naturalWidth, b.naturalHeight));
      gl.uniform1f(U('asp'), w / h);
      gl.uniform1f(U('str'), strength);
      return new Promise(function (done) {
        var t0 = performance.now();
        (function frame(now) {
          var t = Math.min(1, (now - t0) / duration);
          gl.uniform1f(U('r'), ringRadius(Math.pow(t, 0.85), x, y, w, h));
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          if (t < 1) requestAnimationFrame(frame); else done();
        })(t0);
      });
    }).catch(function () {}).then(function () {
      requestAnimationFrame(function () { cv.remove(); var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); });
    });
  }
  function fade(host, to, pos) {
    var im = document.createElement('img');
    im.className = 'ripple__layer ripple__fade';
    im.src = to; im.alt = ''; im.setAttribute('aria-hidden', 'true');
    im.style.objectPosition = (pos[0] * 100) + '% ' + (pos[1] * 100) + '%';
    host.appendChild(im);
    return new Promise(function (res) { setTimeout(function () { requestAnimationFrame(function () { im.remove(); }); res(); }, 380); });
  }

  /* the full carousel */
  function carousel(host, slides, opt) {
    opt = Object.assign({ autoplay: 6500, duration: 1900, strength: 1, label: 'Galerie' }, opt || {});
    var n = slides.length, index = 0, busy = false, seq = 0, timer = 0, seen = true;
    host.classList.add('ripple');
    host.setAttribute('role', 'region');
    host.setAttribute('aria-roledescription', 'carousel');
    host.setAttribute('aria-label', opt.label);
    host.tabIndex = 0;
    host.innerHTML =
      '<div class="ripple__base"><img class="ripple__img" alt="" draggable="false"></div>' +
      '<div class="ripple__shade" aria-hidden="true"></div>' +
      '<div class="ripple__text" aria-hidden="true"></div>' +
      '<div class="ripple__nav"><span class="ripple__count" aria-hidden="true"></span>' +
      '<button type="button" class="ripple__btn" aria-label="Imaginea anterioară"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10 3 5 8l5 5" stroke="currentColor" stroke-width="1.4"/></svg></button>' +
      '<button type="button" class="ripple__btn" aria-label="Imaginea următoare"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m6 3 5 5-5 5" stroke="currentColor" stroke-width="1.4"/></svg></button></div>' +
      '<div class="ripple__track" aria-hidden="true"><div class="ripple__fill"></div></div>' +
      '<div class="sr-only" aria-live="polite"></div>';
    var img = host.querySelector('.ripple__img');
    var text = host.querySelector('.ripple__text');
    var count = host.querySelector('.ripple__count');
    var fillEl = host.querySelector('.ripple__fill');
    var live = host.querySelector('[aria-live]');
    var btns = host.querySelectorAll('.ripple__btn');
    slides.forEach(function (s) { load(s.image); });

    function paint(i) {
      var s = slides[i];
      img.src = s.image; img.alt = s.alt || s.title || '';
      text.innerHTML = '<span class="ripple__line ripple__title"><span>' + s.title + '</span></span>' +
        (s.caption ? '<span class="ripple__line ripple__cap"><span>' + s.caption + '</span></span>' : '');
      count.textContent = pad2(i + 1) + ' / ' + pad2(n);
      live.textContent = 'Imaginea ' + (i + 1) + ' din ' + n + ': ' + s.title;
    }
    function runFill() {
      clearTimeout(timer);
      fillEl.classList.remove('is-run'); void fillEl.offsetWidth;
      if (!opt.autoplay || reduce || !seen) return;
      fillEl.style.animationDuration = opt.autoplay + 'ms';
      fillEl.classList.add('is-run');
      timer = setTimeout(function () { go(1); }, opt.autoplay);
    }
    function go(dir, px, py) {
      if (busy || n < 2) return;
      busy = true;
      var to = wrap(index + dir, n);
      var w = host.clientWidth, h = host.clientHeight;
      seq += 1;
      var d = defaultOrigin(dir, w, h, (seq * 0.618) % 1);
      // the text for the incoming slide rises while the water spreads
      var s = slides[to];
      text.innerHTML = '<span class="ripple__line ripple__title"><span>' + s.title + '</span></span>' +
        (s.caption ? '<span class="ripple__line ripple__cap"><span>' + s.caption + '</span></span>' : '');
      count.textContent = pad2(to + 1) + ' / ' + pad2(n);
      transition(host.querySelector('.ripple__base'), slides[index].image, s.image,
        { x: px != null ? px : d[0], y: py != null ? py : d[1], duration: opt.duration, strength: opt.strength })
        .then(function () { index = to; paint(index); busy = false; runFill(); });
    }

    var down = null;
    host.addEventListener('pointerdown', function (e) { if (!e.target.closest('.ripple__nav')) down = { x: e.clientX, y: e.clientY }; });
    host.addEventListener('pointerup', function (e) {
      var s = down; down = null;
      if (!s) return;
      var dx = e.clientX - s.x, b = host.getBoundingClientRect();
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(dx < 0 ? 1 : -1);
      else if (Math.abs(dx) < 8) go(1, e.clientX - b.left, e.clientY - b.top);
    });
    btns[0].addEventListener('click', function () { go(-1); });
    btns[1].addEventListener('click', function () { go(1); });
    host.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else return;
      e.preventDefault();
    });
    new IntersectionObserver(function (es) { seen = es[0].isIntersecting && !document.hidden; runFill(); }).observe(host);
    document.addEventListener('visibilitychange', function () { seen = !document.hidden; runFill(); });

    paint(0);
    return { go: go };
  }

  window.Ripple = { transition: transition, carousel: carousel, defaultOrigin: defaultOrigin, preload: load };
})();
