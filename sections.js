/* Confluență Summit 2027 · v3 sections
   Ripple (Animation.txt): the past-editions gallery, and the room photo in "Ziua" as the clock moves.
   Warp (Warp.txt): what changes in 2027, and the partners. Cards painted in the site palette. */
(function () {
  'use strict';

  /* ---------------------------------------------------------- palettes */
  // 6 x 7 mesh grids are interpolated from fewer stops; these read top-left to bottom-right.
  var MESH = {
    sapphire: ['#050a1f', '#081436', '#0b1d52', '#0a173f', '#06102c', '#0d2a7a', '#1b47c9', '#2f62f0',
               '#143aa6', '#0a1a4a', '#2a5cf2', '#5b86ff', '#8fb0ff', '#3d6bff', '#0f2a78', '#06102c', '#0b1d52', '#1b47c9'],
    gold:     ['#140e05', '#24190a', '#3a2a0e', '#2a1d0a', '#18110a', '#5c4416', '#a7823a', '#e2c27a',
               '#8a6a26', '#2b1f0c', '#c9a557', '#f2dca6', '#fff3d1', '#e2c27a', '#6b501c', '#1a1208', '#3a2a0e', '#8a6a26'],
    silver:   ['#0b0f1c', '#141a2c', '#222a40', '#1a2134', '#0e1322', '#3a445e', '#7d87a3', '#b9c1d6',
               '#5c6680', '#1c2336', '#9aa3bc', '#dfe4ef', '#f4f1e8', '#b9c1d6', '#414b66', '#10162a', '#222a40', '#5c6680'],
    royal:    ['#07081c', '#0d0f33', '#16185a', '#101248', '#090a26', '#2a2f8f', '#4a52d6', '#3d6bff',
               '#2c3fb8', '#0f1145', '#e2c27a', '#8a7bff', '#3d6bff', '#2a2f8f', '#141660', '#07081c', '#16185a', '#2c3fb8']
  };
  var INK = '#f4f1e8';
  function card(mesh, extra) {
    var c = { mesh: MESH[mesh] };
    if (mesh === 'gold') { c.numeral = ['#fff8e6', '#e2c27a']; c.accent = '#fff3d1'; c.glow = '#e2c27a'; }
    else if (mesh === 'silver') { c.numeral = ['#ffffff', '#b9c1d6']; c.accent = '#e8edf7'; c.glow = '#9fb4e8'; }
    else if (mesh === 'royal') { c.numeral = ['#ffffff', '#e2c27a']; c.accent = '#e2c27a'; c.glow = '#5b6bff'; }
    else { c.numeral = [INK, '#9fbcff']; c.accent = '#9fbcff'; c.glow = '#3d6bff'; }
    return Object.assign(c, extra);
  }
  var FONT = '"Geist", system-ui, sans-serif';
  var BG = '#070B1C';

  /* -------------------------------------- warp: what changes in 2027 */
  var improve = document.getElementById('warp-improve');
  if (improve && window.mountWarp) {
    window.mountWarp(improve, {
      ariaLabel: 'Ce se schimbă în 2027',
      background: BG, font: FONT, interval: 4.2, step: 1,
      cards: [
        card('sapphire', { title: 'Ore de networking\nstructurat', value: '3', unit: 'h', footer: 'Față de 1,5 h la ediția IV', detail: 'ring' }),
        card('gold', { title: 'Locuri la cina\nprivată', value: '60', footer: 'Dublu față de ediția IV', detail: 'slider', labels: ['30', '60'] }),
        card('silver', { title: 'Întârzierea\nstream-ului', value: '2', unit: 's', footer: 'Față de aproape 30 s anterior', detail: 'wave' }),
        card('royal', { title: 'Întrebări după\nfiecare sesiune', value: '15', unit: 'min', footer: 'Din sală și din stream', detail: 'cross', labels: ['Q&A', 'in', 'out'] })
      ]
    });
  }

  /* --------------------------------------------- warp: the partners */
  var partners = document.getElementById('warp-partners');
  if (partners && window.mountWarp) {
    window.mountWarp(partners, {
      ariaLabel: 'Partenerii ediției 2027',
      background: BG, font: FONT, interval: 4.6, step: 1,
      cards: [
        card('gold', { title: 'Halden Capital\npartener principal', value: '1,2', unit: 'mld €', footer: 'Active sub administrare', detail: 'ring' }),
        card('sapphire', { title: 'Orvia Markets\nbroker oficial', value: '4.000', unit: '+', footer: 'Instrumente tranzacționabile', detail: 'wave' }),
        card('silver', { title: 'Kestrel Data\ndate de piață', value: '30', unit: 'ani', footer: 'Istoric pe piețele europene', detail: 'slider', labels: ['1995', '2025'] }),
        card('royal', { title: 'Lumen Pay\nplăți și ticketing', value: '0,2', unit: 's', footer: 'Timp mediu de confirmare', detail: 'cross', labels: ['Instant', 'in', 'out'] })
      ]
    });
  }

  /* ---------------------------------- ripple: the past-editions gallery */
  var gallery = document.getElementById('ripple-editions');
  if (gallery && window.Ripple) {
    window.Ripple.carousel(gallery, [
      { image: 'assets/hall-full.webp', title: 'Ediția IV · mai 2026', caption: 'Sala plină la deschidere, 650 de participanți', alt: 'Sala plină aplaudând la deschiderea ediției IV' },
      { image: 'assets/room-stage.webp', title: 'Ediția III · octombrie 2025', caption: 'Prima analiză tehnică live pe ecranul mare', alt: 'Speaker pe scenă în fața unui ecran mare cu grafice' },
      { image: 'assets/lounge.webp', title: 'Ediția II · martie 2025', caption: 'Pauza de networking care a durat mai mult decât programul', alt: 'Participanți discutând în grupuri mici în lounge' },
      { image: 'assets/dinner.webp', title: 'Cina privată · ediția IV', caption: '30 de locuri, ocupate în prima săptămână', alt: 'Masă lungă cu lumânări, oaspeții ridică paharele' }
    ], { label: 'Momente din edițiile trecute', autoplay: 7000 });
  }
})();
