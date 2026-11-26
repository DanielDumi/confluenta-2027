/* Confluență Summit 2027 · hero video
   Plays muted and inline only while the window is on screen, pauses when it leaves or the tab hides.
   With reduced motion the poster stays and nothing plays. If playback fails, the poster remains. */
(function () {
  'use strict';
  var v = document.querySelector('.hero-video__media');
  if (!v) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { v.preload = 'none'; return; }

  v.muted = true; v.defaultMuted = true; v.playsInline = true;
  var inView = false;
  var play = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };

  new IntersectionObserver(function (es) {
    inView = es[0].isIntersecting;
    if (inView && !document.hidden) play(); else v.pause();
  }, { threshold: 0.15 }).observe(v);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) v.pause(); else if (inView) play();
  });
})();
