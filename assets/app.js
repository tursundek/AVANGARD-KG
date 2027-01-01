(() => {
  'use strict';
  const root = document.documentElement;
  const body = document.body;
  // Reduced motion from the phone setting, unless the visitor chose animations on the entry screen.
  let motionChoice = null;
  try { motionChoice = localStorage.getItem('avMotion'); } catch (e) {}
  const prefersReduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reduced = prefersReduce && motionChoice !== 'on';

  /* ---------- Entry screen ----------
     When the phone asks for reduced motion (iPhone: Settings → Accessibility → Motion), every
     effect is off. Ask once: "Войти с анимацией" remembers the choice and reloads the page with
     the intro and all effects; "Без анимации" keeps the calm version. Runs first, so it shows
     even if something later on the page fails. */
  if (prefersReduce && motionChoice === null) {
    const entry = document.createElement('div');
    entry.className = 'entry'; entry.setAttribute('role', 'dialog'); entry.setAttribute('aria-modal', 'true'); entry.setAttribute('aria-label', 'Вход на сайт');
    entry.innerHTML = `<div class="entry-card">
      <img src="assets/brand/logo-192.png?v=3" alt="" width="96" height="96">
      <h2>Avangard KG</h2>
      <p>На вашем телефоне включено «Уменьшение движения», поэтому эффекты сайта выключены. Показать сайт с анимацией?</p>
      <button class="btn btn-primary" type="button" data-motion="on"><span>Войти с анимацией</span><i aria-hidden="true">→</i></button>
      <button class="entry-skip" type="button" data-motion="off">Без анимации</button>
    </div>`;
    document.body.append(entry);
    entry.addEventListener('click', e => {
      const b = e.target.closest('[data-motion]');
      if (!b) return;
      try { localStorage.setItem('avMotion', b.dataset.motion); } catch (err) {}
      if (b.dataset.motion === 'on') {
        try { sessionStorage.removeItem('avIntro'); } catch (err) {}
        location.reload();
      } else entry.remove();
    });
    entry.querySelector('[data-motion="on"]').focus({ preventScroll: true });
  }
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const phone = matchMedia('(max-width:700px)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const onIntroDone = fn => {
    if (root.classList.contains('intro-hold')) window.addEventListener('av:intro-done', fn, { once: true });
    else fn();
  };

  /* ---------- Mobile menu ---------- */
  const menu = document.getElementById('mobileMenu');
  const menuBtn = document.getElementById('menuBtn');
  const closeBtn = document.getElementById('closeBtn');
  function setMenu(open, focus = true) {
    menu.classList.toggle('active', open);
    menu.setAttribute('aria-hidden', String(!open));
    body.classList.toggle('no-scroll', open);
    body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    if (open) closeBtn.focus({ preventScroll: true });
    else if (focus) menuBtn.focus({ preventScroll: true });
  }
  menuBtn.addEventListener('click', () => setMenu(true));
  closeBtn.addEventListener('click', () => setMenu(false));
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false, false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('active')) setMenu(false); });

  /* ---------- Split helpers (text stays in the HTML; this only wraps it) ---------- */
  function splitChars(el, masked) {
    const text = el.textContent.trim();
    el.textContent = '';
    let c = 0;
    text.split(/(\s+)/).forEach(part => {
      if (/^\s+$/.test(part)) { el.append(' '); return; }
      const word = document.createElement('span');
      word.style.display = 'inline-block';
      word.style.whiteSpace = 'nowrap';
      [...part].forEach(ch => {
        const s = document.createElement('span');
        // .ch moves; the gradient sits on the still inner .cg (Safari loses clipped text on moving elements).
        s.className = 'ch'; s.style.setProperty('--c', c++);
        const g = document.createElement('span'); g.className = 'cg'; g.textContent = ch; s.append(g);
        if (masked) { const m = document.createElement('span'); m.className = 'mk'; m.append(s); word.append(m); }
        else word.append(s);
      });
      el.append(word);
    });
  }
  function splitWords(el) {
    const text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.textContent = '';
    text.split(/\s+/).forEach((w, i) => {
      const m = document.createElement('span'); m.className = 'word-mask'; m.setAttribute('aria-hidden', 'true');
      const ink = document.createElement('span'); ink.className = 'word-ink'; ink.textContent = w; ink.style.setProperty('--w', i);
      m.append(ink); el.append(m, ' ');
    });
  }

  /* ---------- Hero title ---------- */
  const heroTitle = document.querySelector('.hero-title');
  const titleMain = heroTitle.querySelector('.title-main');
  heroTitle.setAttribute('aria-label', heroTitle.textContent.replace(/\s+/g, ' ').trim());
  if (!reduced) {
    splitChars(heroTitle.querySelector('.title-top'), true);
    splitChars(titleMain, true);
    titleMain.classList.add('is-split');
    [...heroTitle.children].forEach(c => c.setAttribute('aria-hidden', 'true'));
  }

  /* ---------- Fit big words to their column ---------- */
  const fitMax = el => el.classList.contains('title-main') ? 200 : el.classList.contains('contact-title') ? 116 : 280;
  function paintTitleGradient() {
    if (!titleMain.classList.contains('is-split')) return;
    const range = document.createRange(); range.selectNodeContents(titleMain);
    const box = range.getBoundingClientRect();
    const w = box.width, left = box.left;
    titleMain.querySelectorAll('.cg').forEach(ch => {
      // Each letter shows its own slice of one shared gradient.
      const x = ch.getBoundingClientRect().left - left;
      ch.style.backgroundSize = w + 'px 100%';
      ch.style.backgroundPosition = (-x) + 'px 0';
    });
  }
  function fitAll() {
    document.querySelectorAll('[data-fit]').forEach(el => {
      el.style.fontSize = '';
      const avail = el.parentElement.clientWidth - (parseFloat(getComputedStyle(el.parentElement).paddingLeft) || 0) - (parseFloat(getComputedStyle(el.parentElement).paddingRight) || 0);
      const range = document.createRange(); range.selectNodeContents(el);
      const natural = range.getBoundingClientRect().width;
      if (!natural || !avail) return;
      const size = parseFloat(getComputedStyle(el).fontSize);
      el.style.fontSize = Math.min(fitMax(el), size * avail / natural * .995) + 'px';
    });
    paintTitleGradient();
  }

  /* ---------- Section headings: word masks ---------- */
  if (!reduced) document.querySelectorAll('h2[data-split]').forEach(splitWords);

  /* ---------- About quote: words light up while scrolling ---------- */
  const quote = document.querySelector('[data-words]');
  let quoteWords = [];
  if (quote && !reduced) {
    const text = quote.textContent.trim();
    quote.setAttribute('aria-label', text);
    quote.textContent = '';
    // "Avangard KG" stays on one line: the two brand words share a no-wrap group.
    const pair = document.createElement('span'); pair.className = 'brand-pair';
    text.split(/\s+/).forEach((w, i) => {
      const s = document.createElement('span');
      s.className = 'w' + (i < 2 ? ' brand' : ''); s.textContent = w; s.setAttribute('aria-hidden', 'true');
      if (i === 0) { pair.append(s, ' '); quote.append(pair); }
      else if (i === 1) { pair.append(s); quote.append(' '); }
      else quote.append(s, ' ');
    });
    quoteWords = [...quote.querySelectorAll('.w')];
  }

  /* ---------- Marquee content (built from existing service names) ---------- */
  const marquee = document.querySelector('[data-marquee]');
  const words = ['Строительство', 'Проектирование', 'Сметная документация', 'Генеральный подряд', 'Тендерное сопровождение'];
  const tracks = marquee ? [...marquee.querySelectorAll('.marquee-track')] : [];
  tracks.forEach((t, i) => {
    const list = i ? [...words].reverse() : words;
    const group = `<div class="marquee-group">${list.map(w => `<span>${w}</span><b></b>`).join('')}</div>`;
    t.innerHTML = group.repeat(3);
  });

  /* ---------- Section labels decode like a terminal ---------- */
  const glyphs = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ0123456789#/+*';
  function scramble(el) {
    const final = el.textContent; const len = final.length;
    const dur = Math.min(1000, 320 + len * 55), start = performance.now(); let last = 0;
    (function step(now) {
      const t = Math.min(1, (now - start) / dur);
      if (now - last > 45 || t === 1) {
        last = now; const done = Math.floor(t * len); let out = '';
        for (let i = 0; i < len; i++) out += (i < done || final[i] === ' ') ? final[i] : glyphs[(Math.random() * glyphs.length) | 0];
        el.textContent = out;
      }
      if (t < 1) requestAnimationFrame(step); else el.textContent = final;
    })(start);
  }

  /* ---------- Blocks enter from different sides, not all from below ---------- */
  if (!reduced) {
    const dirs = [
      ['.section-index', 'left'], ['.facts', 'right'], ['.section-text', 'right'],
      ['.faq-head', 'left'], ['.contact-main', 'left'], ['.info', 'right'],
      ['.social-links', 'zoom'], ['.map-card', 'zoom'], ['.regulation', 'blur'], ['.foot-top', 'zoom'],
    ];
    dirs.forEach(([sel, d]) => document.querySelectorAll(sel).forEach(el => el.setAttribute('data-reveal', d)));
    // Full-cycle steps come in one after another, alternating sides.
    document.querySelectorAll('.process-step').forEach((el, i) => {
      el.setAttribute('data-reveal', i % 2 ? 'right' : 'left');
      el.style.setProperty('--d', i * 110 + 'ms');
    });
  }

  /* ---------- Reveal on enter ---------- */
  const revealTargets = [
    ...document.querySelectorAll('[data-reveal]'),
    ...document.querySelectorAll('h2[data-split]'),
    ...document.querySelectorAll('.service'),
  ];
  if (reduced || !('IntersectionObserver' in window)) {
    revealTargets.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.classList.add('in');
    }), { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
    // Stagger siblings that enter together (document rows).
    document.querySelectorAll('.doc[data-reveal]').forEach((el, i) => el.style.setProperty('--d', (i % 2) * 90 + 'ms'));
    onIntroDone(() => revealTargets.forEach(el => io.observe(el)));

    const labelIO = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      labelIO.unobserve(e.target);
      scramble(e.target);
    }), { threshold: 0.8 });
    document.querySelectorAll('main .label').forEach(l => { l.setAttribute('aria-label', l.textContent.trim()); labelIO.observe(l); });
  }

  const heroMedia = document.getElementById('heroMedia');
  onIntroDone(() => requestAnimationFrame(() => {
    heroTitle.classList.add('in');
    heroMedia.classList.add('in');
  }));

  /* ---------- Side index (wide screens) ---------- */
  const sideLabels = { about: 'О компании', services: 'Услуги', cycle: 'Полный цикл', documents: 'Документы', faq: 'Вопросы', contacts: 'Контакты', map: 'Карта' };
  const sideIndex = document.createElement('nav');
  sideIndex.className = 'side-index';
  sideIndex.setAttribute('aria-label', 'Разделы страницы');
  const sideSections = Object.keys(sideLabels).map(id => document.getElementById(id)).filter(Boolean);
  sideSections.forEach((s, i) => {
    const a = document.createElement('a');
    a.href = '#' + s.id;
    a.innerHTML = `<span>${sideLabels[s.id]}</span>${String(i + 1).padStart(2, '0')}`;
    sideIndex.append(a);
  });
  body.append(sideIndex);
  const sideLinks = [...sideIndex.children];

  /* ---------- Extra scroll effects (decorative; skipped with reduced motion) ---------- */
  // Big outline section numbers that drift slower than the page, for depth.
  // Numbers match the side index; "О компании" already shows its own 01, so it is skipped.
  const ghostIds = ['about', 'services', 'cycle', 'documents', 'faq', 'contacts', 'map'];
  const ghostSecs = [], ghosts = [];
  if (!reduced) ghostIds.forEach((id, i) => {
    const s = document.getElementById(id);
    if (!s || id === 'about') return;
    const g = document.createElement('div');
    g.className = 'ghost-num'; g.setAttribute('aria-hidden', 'true');
    g.textContent = String(i + 1).padStart(2, '0');
    s.prepend(g); ghostSecs.push(s); ghosts.push(g);
  });
  // Footer wordmark is "built" from the bottom up behind a laser line.
  const footWord = document.querySelector('.foot-word');
  let footRise = null;
  if (footWord && !reduced) {
    footRise = document.createElement('div'); footRise.className = 'foot-rise';
    footWord.before(footRise); footRise.append(footWord);
  }
  const contactTitle = document.querySelector('.contact-title');
  const aboutBox = document.querySelector('.about-img');
  // After the entrance, the hero letters are free to scatter while scrolling away.
  if (!reduced) onIntroDone(() => setTimeout(() => heroTitle.classList.add('settled'), 2300));
  let jLastY = scrollY, jLastT = 0, jVel = 0, skew = 0;
  // Document tiles flip up like dominoes, each with its own timing (driven by scroll).
  const docs = reduced ? [] : [...document.querySelectorAll('.doc')];
  docs.forEach(d => { d.removeAttribute('data-reveal'); d.classList.add('flip'); });
  // FAQ questions slide in from alternating sides while scrolling.
  const faqItems = reduced ? [] : [...document.querySelectorAll('.faq-item')];
  faqItems.forEach((f, i) => { f.classList.add('slide'); f.style.setProperty('--side', i % 2 ? '-1' : '1'); });
  // Company details decode like a terminal readout the first time they come into view.
  const infoBox = document.querySelector('.info');
  if (infoBox && !reduced && 'IntersectionObserver' in window) {
    const vals = [];
    infoBox.querySelectorAll('p').forEach(p => {
      const t = p.lastChild;
      if (!t || t.nodeType !== 3 || !t.textContent.trim()) return;
      const v = document.createElement('span'); v.className = 'val'; v.textContent = t.textContent;
      p.replaceChild(v, t); vals.push(v);
    });
    const infoIO = new IntersectionObserver(e => {
      if (!e[0].isIntersecting) return;
      infoIO.disconnect();
      vals.forEach((v, i) => setTimeout(() => scramble(v), i * 90));
    }, { threshold: 0.35 });
    infoIO.observe(infoBox);
  }
  // Touch screens have no hover: the row nearest the middle of the screen lights up instead.
  const focusEls = !fine.matches && !reduced ? [...document.querySelectorAll('.doc, .fact-line')] : [];
  let focused = null;

  // Services: the block pins to the screen and the cards travel right-to-left while the page
  // scrolls down. The cards stay in the HTML in their order; only their position moves.
  const hsWrap = document.querySelector('.services');
  let hs = null;
  if (hsWrap && !reduced) {
    const cards = [...hsWrap.querySelectorAll('.service')];
    const sticky = document.createElement('div'); sticky.className = 'hs-sticky';
    const track = document.createElement('div'); track.className = 'hs-track';
    cards.forEach(c => track.append(c));
    const bar = document.createElement('div'); bar.className = 'hs-bar'; bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = `<span class="hs-count">01 / ${String(cards.length).padStart(2, '0')}</span><span class="hs-line"><i></i></span><span class="hs-hint">листайте →</span>`;
    sticky.append(track, bar); hsWrap.append(sticky);
    document.getElementById('services').classList.add('hs');
    hs = { wrap: hsWrap, track, cards, fill: bar.querySelector('i'), count: bar.querySelector('.hs-count'), dist: 0, x: [], w: [], n: -1 };
  }
  function hsLayout() {
    if (!hs) return;
    hs.dist = Math.max(0, hs.track.scrollWidth - innerWidth);
    hs.wrap.style.height = (hs.dist + innerHeight) + 'px';
    hs.x = hs.cards.map(c => c.offsetLeft); hs.w = hs.cards.map(c => c.offsetWidth);
  }

  /* ---------- Scroll-linked scene (one rAF for everything) ---------- */
  const progressBar = document.getElementById('scrollProgress');
  const heroImg = heroMedia.querySelector('img');
  const aboutImg = document.querySelector('.about-img img');
  const services = [...document.querySelectorAll('.service')];
  const footerEl = document.querySelector('.foot-word');
  const processEl = document.getElementById('process');
  const processSteps = processEl ? [...processEl.children] : [];
  const navLinks = [...document.querySelectorAll('.nav-links a')];
  const sections = navLinks.map(a => document.querySelector(a.hash)).filter(Boolean);
  let frame = 0, lastY = scrollY, lastT = 0, velocity = 0, offset = 0, groupW = [1, 1], marqueeVisible = false;

  const measureMarquee = () => { groupW = tracks.map(t => t.firstElementChild ? t.firstElementChild.offsetWidth : 1); };

  // Writes a CSS variable only when its value actually changed (saves style recalculation).
  const varCache = new WeakMap();
  function setVar(el, name, val) {
    let m = varCache.get(el);
    if (!m) { m = {}; varCache.set(el, m); }
    if (m[name] !== val) { m[name] = val; el.style.setProperty(name, val); }
  }
  function setAttr(el, name, val) { if (el.getAttribute(name) !== val) el.setAttribute(name, val); }

  /* Geometry cache: blocks do not move on the page while it scrolls, only the screen does.
     So each block's page position is measured once and, per frame, the screen position is
     just "page position - scrollY": no layout reads while scrolling. Positions are measured
     again only when the page itself changes size (rotation, fonts, an opened question...). */
  const geo = new Map();
  let geoDirty = true, docH = 1;
  function measureGeo() {
    geoDirty = false;
    const sy = scrollY;
    const all = [footerEl, processEl, heroMedia, aboutImg && aboutImg.parentElement, quoteWords.length && quote,
      hs && hs.wrap, footRise, contactTitle, aboutBox, ...services, ...sections, ...sideSections, ...ghostSecs,
      ...docs, ...faqItems, ...focusEls];
    all.forEach(el => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      geo.set(el, { top: r.top + sy, height: r.height, left: r.left, width: r.width });
    });
    docH = root.scrollHeight;
  }
  const R = (el, y) => {
    const g = geo.get(el);
    return g ? { top: g.top - y, bottom: g.top + g.height - y, height: g.height, left: g.left, width: g.width } : null;
  };
  const markGeo = () => { geoDirty = true; schedule(); };
  if ('ResizeObserver' in window) new ResizeObserver(markGeo).observe(body);

  function scene(now) {
    frame = 0;
    if (geoDirty) measureGeo();
    // Read phase: positions come from the cache, so this costs no layout work.
    // iPhone "rubber band" (pulling past the top or bottom) reports scroll beyond the page;
    // effects use the position clamped to the real page, so nothing jumps while bouncing.
    const vh = innerHeight, y = clamp(scrollY, 0, Math.max(0, docH - vh));
    const max = Math.max(1, docH - vh);
    const footR = footerEl && R(footerEl, y), footTop = footR ? footR.top : Infinity;
    const pr = processEl ? R(processEl, y) : null;
    const hr = R(heroMedia, y);
    const ar = aboutImg ? R(aboutImg.parentElement, y) : null;
    const qr = quoteWords.length ? R(quote, y) : null;
    const sr = reduced || hs ? [] : services.map(c => R(c, y));
    const hsr = hs ? R(hs.wrap, y) : null;
    const secTops = sections.map(s => R(s, y).top);
    const sideTops = sideSections.map(s => R(s, y).top);
    const gr = ghostSecs.map(s => R(s, y));
    const fr = footRise ? R(footRise, y) : null;
    const ctr = contactTitle && !reduced ? R(contactTitle, y) : null;
    const abr = aboutBox && !reduced ? R(aboutBox, y) : null;
    const dr = docs.map(d => R(d, y));
    const fqr = faqItems.map(f => R(f, y));
    const vw = innerWidth;
    let best = null, bestD = vh * 0.28;
    focusEls.forEach(el => {
      const r = R(el, y), d = Math.abs(r.top + r.height / 2 - vh * 0.48);
      if (d < bestD) { bestD = d; best = el; }
    });

    // Write phase.
    body.classList.toggle('is-scrolled', y > 20);
    body.classList.toggle('past-hero', y > vh * 0.45);
    body.classList.toggle('at-footer', footTop < vh * 0.98);
    if (progressBar) progressBar.style.transform = `scaleX(${clamp(y / max, 0, 1).toFixed(4)})`;

    // Full-cycle line fills while the block crosses the screen; steps light up in turn.
    if (pr) {
      const t = reduced ? 1 : clamp((vh * 0.8 - pr.top) / (pr.height * 0.8 + vh * 0.2), 0, 1);
      setVar(processEl, '--prog', t.toFixed(3));
      processSteps.forEach((s, i) => s.classList.toggle('on', t > 0.02 && t >= i / (processSteps.length - 1) - 0.02));
    }

    if (!reduced) {
      // Hero photo opens to full width as it reaches the top (only while it is on screen).
      if (hr.bottom > 0 && hr.top < vh * 1.2) {
        const p = clamp(1 - (hr.top - vh * 0.12) / (vh * 0.6), 0, 1);
        setVar(heroMedia, '--p', p.toFixed(3));
        setVar(heroImg, '--y', (-hr.top * 0.12 - 40).toFixed(0));
      }
      if (ar && ar.bottom > 0 && ar.top < vh) setVar(aboutImg, '--py', (((ar.top + ar.height / 2) - vh / 2) * -0.08).toFixed(0));

      // Quote words light up between 85% and 35% of the viewport.
      if (qr && qr.bottom > -vh && qr.top < vh * 2) {
        const t = clamp((vh * 0.85 - qr.top) / (vh * 0.5 + qr.height * 0.5), 0, 1);
        const lit = Math.round(t * quoteWords.length);
        quoteWords.forEach((w, i) => w.classList.toggle('on', i < lit));
      }

      // Pinned services: cards move right-to-left; the one in the middle is full size and
      // bright, the ones at the edges are slightly smaller and dimmer.
      if (hs && hsr && hs.dist) {
        const p = clamp(-hsr.top / hs.dist, 0, 1), shift = p * hs.dist, vw = innerWidth;
        hs.track.style.transform = `translate3d(${(-shift).toFixed(1)}px,0,0)`;
        hs.fill.style.transform = `scaleX(${p.toFixed(4)})`;
        let near = 0, nearD = 1e9;
        hs.cards.forEach((c, i) => {
          const d = (hs.x[i] + hs.w[i] / 2 - shift - vw / 2) / vw;
          if (Math.abs(d) < nearD) { nearD = Math.abs(d); near = i; }
          const a = Math.min(1, Math.abs(d) * 1.4);
          setVar(c, '--hs', (1 - a * 0.1).toFixed(3));
          setVar(c, '--ho', (1 - a * 0.55).toFixed(3));
          setVar(c, '--hr', (clamp(d, -1, 1) * -6).toFixed(2));
        });
        if (near !== hs.n) { hs.n = near; hs.count.textContent = `${String(near + 1).padStart(2, '0')} / ${String(hs.cards.length).padStart(2, '0')}`; }
      }
      // Stacked service cards (only when the pinned version is off) shrink and dim.
      if (!hs) services.forEach((card, i) => {
        const next = sr[i + 1];
        if (!next) { setVar(card, '--s', '1'); setVar(card, '--dim', '0'); return; }
        const cr = sr[i];
        const cover = clamp((cr.bottom - next.top) / cr.height, 0, 1);
        setVar(card, '--s', (1 - cover * 0.06).toFixed(3));
        setVar(card, '--dim', (cover * 0.55).toFixed(2));
      });

      // Marquee: steady drift plus a push from scroll speed.
      if (marqueeVisible && tracks.length) {
        const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0;
        const raw = dt ? (y - lastY) / dt : 0;
        velocity += (raw - velocity) * 0.12;
        offset += dt * ((phone.matches ? 34 : 50) + Math.min(2200, Math.abs(velocity)) * 0.45);
        const skew = clamp(velocity * -0.004, -7, 7);
        tracks.forEach((t, i) => {
          const w = groupW[i] || 1, x = i ? -(w - (offset % w)) : -(offset % w);
          t.style.transform = `translate3d(${x.toFixed(1)}px,0,0) skewX(${(i ? -skew : skew).toFixed(2)}deg)`;
        });
      }
    }
    if (best !== focused) {
      if (focused) focused.classList.remove('focus');
      if (best) best.classList.add('focus');
      focused = best;
    }
    if (!reduced) {
      // Hero letters scatter upward while the first screen scrolls away.
      if (y < vh * 1.3) setVar(heroTitle, '--out', clamp(y / (vh * 0.75), 0, 1).toFixed(3));

      // "Jelly": photos lean with scroll speed and spring back when scrolling stops.
      const jdt = jLastT ? Math.max(8, now - jLastT) : 16;
      jVel += ((y - jLastY) / jdt * 1000 - jVel) * 0.2;
      jLastY = y; jLastT = now;
      skew += (clamp(jVel * -0.0022, -5, 5) - skew) * 0.18;
      if (Math.abs(skew) < 0.02) skew = 0;
      const sk = skew.toFixed(2) + 'deg';
      if (hr.bottom > 0 && hr.top < vh) setVar(heroImg, '--skew', sk);
      if (ar && ar.bottom > 0 && ar.top < vh) setVar(aboutImg, '--skew', sk);

      // Section numbers drift at 70% of the page speed.
      ghosts.forEach((g, i) => {
        const r = gr[i];
        if (r.bottom > -vh * 0.5 && r.top < vh * 1.5) setVar(g, '--gy', (r.top * -0.3).toFixed(0));
      });

      // Photo and map come in tilted back like a sheet and straighten up.
      const tilt = r => clamp((r.top - vh * 0.3) / (vh * 0.6), 0, 1).toFixed(3);
      if (abr && abr.bottom > 0 && abr.top < vh * 1.2) setVar(aboutBox, '--tilt', tilt(abr));

      // Document tiles: the right column lags a little, so the row falls like dominoes.
      docs.forEach((d, i) => {
        const r = dr[i];
        if (r.top > vh * 1.1 || r.bottom < -vh * 0.2) return;
        const lag = (r.left / vw) * vh * 0.14;
        setVar(d, '--t', clamp((vh * 0.98 - r.top - lag) / (vh * 0.32), 0, 1).toFixed(3));
      });
      // FAQ: each question glides in from its side as it enters the screen.
      faqItems.forEach((f, i) => {
        const r = fqr[i];
        if (r.top > vh * 1.1 || r.bottom < -vh * 0.2) return;
        setVar(f, '--t', clamp((vh * 0.96 - r.top) / (vh * 0.3), 0, 1).toFixed(3));
      });

      // Contact heading glides in from the right.
      if (ctr && ctr.bottom > 0 && ctr.top < vh * 1.2) setVar(contactTitle, '--cx', clamp((ctr.top - vh * 0.25) / (vh * 0.6), 0, 1).toFixed(3));

      // Footer wordmark rises floor by floor behind a laser line; complete at the page end.
      if (fr && fr.top < vh * 1.1) {
        let rise = clamp((vh * 0.95 - fr.top) / (fr.height + 20), 0, 1);
        if (y >= max - 2) rise = 1;
        setVar(footRise, '--rise', rise.toFixed(3));
        setVar(footRise, '--scan', (rise > 0 && rise < 1 ? Math.sin(rise * Math.PI) : 0).toFixed(3));
      }
    }
    lastY = y; lastT = now;

    // Active section in the desktop nav and the side index.
    let current = -1;
    secTops.forEach((top, i) => { if (top < vh * 0.45) current = i; });
    navLinks.forEach((a, i) => setAttr(a, 'aria-current', String(i === current)));
    let sideCurrent = -1;
    sideTops.forEach((top, i) => { if (top < vh * 0.45) sideCurrent = i; });
    sideLinks.forEach((a, i) => setAttr(a, 'aria-current', String(i === sideCurrent)));

    // Keep running while the marquee moves or the photos are still springing back.
    if ((marqueeVisible || skew !== 0) && !reduced && !document.hidden) frame = requestAnimationFrame(scene);
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(scene); };
  if (marquee && 'IntersectionObserver' in window) {
    new IntersectionObserver(e => { marqueeVisible = e[0].isIntersecting; lastT = 0; schedule(); }).observe(marquee);
  }
  addEventListener('scroll', schedule, { passive: true });
  // On phones "resize" also fires when the address bar hides/shows: refit only on a new width.
  let fitW = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth !== fitW) { fitW = innerWidth; fitAll(); measureMarquee(); hsLayout(); geoDirty = true; }
    schedule();
  }, { passive: true });
  document.addEventListener('visibilitychange', () => { lastT = 0; schedule(); });
  document.fonts.ready.then(() => { fitAll(); measureMarquee(); hsLayout(); geoDirty = true; schedule(); });
  addEventListener('load', () => { fitAll(); measureMarquee(); hsLayout(); geoDirty = true; schedule(); });
  fitAll(); measureMarquee(); hsLayout(); schedule();

  /* ---------- Desktop: cursor ring + magnetic buttons ---------- */
  if (reduced || !fine.matches) return;
  const cursor = document.createElement('div');
  cursor.className = 'cursor'; cursor.setAttribute('aria-hidden', 'true'); cursor.innerHTML = '<i></i>';
  body.append(cursor);
  let px = -100, py = -100, cx = -100, cy = -100, cf = 0;
  const loop = () => {
    cf = 0; cx += (px - cx) * 0.2; cy += (py - cy) * 0.2;
    cursor.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
    if (Math.abs(px - cx) > 0.1 || Math.abs(py - cy) > 0.1) cf = requestAnimationFrame(loop);
  };
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    px = e.clientX; py = e.clientY;
    if (!cursor.classList.contains('on')) { cx = px; cy = py; cursor.classList.add('on'); }
    const t = e.target instanceof Element ? e.target : null;
    cursor.classList.toggle('link', !!(t && t.closest('a,button,summary')));
    if (!cf) cf = requestAnimationFrame(loop);
  }, { passive: true });
  document.addEventListener('pointerout', e => { if (!e.relatedTarget) cursor.classList.remove('on'); });
  document.addEventListener('pointerdown', () => cursor.classList.add('down'));
  document.addEventListener('pointerup', () => cursor.classList.remove('down'));

  // Card borders light up where the pointer is.
  document.querySelectorAll('.service-inner,.fact,.contact-inner,.map-card,.info,.regulation').forEach(card => {
    card.classList.add('glow');
    const spot = document.createElement('span'); spot.className = 'spot'; spot.setAttribute('aria-hidden', 'true');
    card.append(spot);
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--gx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--gy', (e.clientY - r.top) + 'px');
    }, { passive: true });
  });

  const springs = new Set(); let sf = 0;
  const springLoop = () => {
    sf = 0;
    springs.forEach(s => {
      s.x += (s.tx - s.x) * 0.16; s.y += (s.ty - s.y) * 0.16;
      const still = Math.abs(s.tx - s.x) < 0.02 && Math.abs(s.ty - s.y) < 0.02;
      if (still && !s.tx && !s.ty) { s.el.style.translate = ''; springs.delete(s); }
      else s.el.style.translate = `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px`;
    });
    if (springs.size) sf = requestAnimationFrame(springLoop);
  };
  document.querySelectorAll('[data-magnetic]').forEach(el => {
    const s = { el, x: 0, y: 0, tx: 0, ty: 0 };
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      s.tx = (e.clientX - (r.left + r.width / 2)) * 0.25;
      s.ty = (e.clientY - (r.top + r.height / 2)) * 0.35;
      springs.add(s); if (!sf) sf = requestAnimationFrame(springLoop);
    });
    el.addEventListener('pointerleave', () => { s.tx = s.ty = 0; springs.add(s); if (!sf) sf = requestAnimationFrame(springLoop); });
  });
})();
