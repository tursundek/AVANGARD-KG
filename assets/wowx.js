/* Test version (wow.html): extra "wow" entrances on top of the normal site.
   Headings assemble from scattered letters, blocks arrive from deep space, photos appear
   through a dissolving mosaic, and a light beam crosses each section as it begins.
   Loaded after app.js; only changes how things enter, never the text or the layout. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches && !root.classList.contains('motion-on');
  if (reduced) return;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const phone = innerWidth <= 700;

  /* 1. Section headings: letters fly in from all sides and lock into the word. */
  document.querySelectorAll('h2[data-split]').forEach(h => {
    const text = h.getAttribute('aria-label') || h.textContent.trim();
    h.setAttribute('aria-label', text);
    h.textContent = '';
    const spread = phone ? 110 : 240;
    let i = 0;
    text.split(/(\s+)/).forEach(part => {
      if (/^\s+$/.test(part)) { h.append(' '); return; }
      const w = document.createElement('span'); w.className = 'wl-word'; w.setAttribute('aria-hidden', 'true');
      [...part].forEach(c => {
        const s = document.createElement('span'); s.className = 'wl'; s.textContent = c;
        s.style.cssText = `--sx:${rnd(-spread, spread).toFixed(0)}px;--sy:${rnd(-spread * .7, spread * .7).toFixed(0)}px;--sr:${rnd(-110, 110).toFixed(0)}deg;--d:${(i++ * 24 + rnd(0, 140)).toFixed(0)}ms`;
        w.append(s);
      });
      h.append(w);
    });
  });

  /* 2. Hero title letters start scattered too, then assemble after the intro. */
  document.querySelectorAll('.hero-title .ch').forEach(ch => {
    const s = phone ? 90 : 220;
    ch.style.setProperty('--sx', rnd(-s, s).toFixed(0) + 'px');
    ch.style.setProperty('--sy', rnd(-s * .8, s * .5).toFixed(0) + 'px');
    ch.style.setProperty('--sr', rnd(-120, 120).toFixed(0) + 'deg');
  });

  /* 3. Blocks arrive from deep space: far away, tilted and blurred, then they land. */
  ['.facts', '.section-text', '.info', '.contact-main', '.regulation', '.social-links', '.foot-top']
    .forEach(sel => document.querySelectorAll(sel).forEach(el => { if (el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', 'warp'); }));

  /* 4. Photos appear through a mosaic of dark tiles that dissolve in random order. */
  function mosaic(box) {
    if (!box) return;
    const cols = phone ? 7 : 12, rows = phone ? 6 : 7;
    const m = document.createElement('div'); m.className = 'wx-mosaic'; m.setAttribute('aria-hidden', 'true');
    m.style.setProperty('--cols', cols); m.style.setProperty('--rows', rows);
    for (let i = 0; i < cols * rows; i++) {
      const t = document.createElement('i');
      t.style.setProperty('--d', rnd(0, 950).toFixed(0) + 'ms');
      m.append(t);
    }
    box.append(m);
    const go = () => { m.classList.add('go'); setTimeout(() => m.remove(), 2200); };
    if (box.classList.contains('in')) go();
    else new MutationObserver((_, o) => { if (box.classList.contains('in')) { o.disconnect(); go(); } }).observe(box, { attributes: true, attributeFilter: ['class'] });
  }
  mosaic(document.getElementById('heroMedia'));
  mosaic(document.querySelector('.about-img'));

  /* 5. A light beam runs across the top of each section as it comes into view. */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('wx-on'); io.unobserve(e.target);
    }), { threshold: 0.12 });
    document.querySelectorAll('main .section').forEach(s => {
      const b = document.createElement('span'); b.className = 'wx-beam'; b.setAttribute('aria-hidden', 'true');
      s.prepend(b); io.observe(s);
    });
  }
})();
