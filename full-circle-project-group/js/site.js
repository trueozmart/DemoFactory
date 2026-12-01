/* Header: solid after scrolling past 40px */
(function(){
  const header = document.getElementById('header');
  const bar    = document.getElementById('progress');
  function onScroll() {
    header.classList.toggle('scrolled', window.scrollY > 40);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
/* Mobile menu + tap-to-open dropdowns */
(function(){
  const btn = document.getElementById('navToggle');
  if (btn) btn.addEventListener('click', () => {
    const open = document.body.classList.toggle('nav-open');
    btn.setAttribute('aria-expanded', open);
  });
  document.querySelectorAll('.nav-item > .nav-link').forEach(b => {
    b.addEventListener('click', e => {
      const item = b.parentElement;
      const open = !item.classList.contains('open');
      document.querySelectorAll('.nav-item.open').forEach(i => { i.classList.remove('open'); i.firstElementChild.setAttribute('aria-expanded', 'false'); });
      item.classList.toggle('open', open);
      b.setAttribute('aria-expanded', open);
    });
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.nav-item')) document.querySelectorAll('.nav-item.open').forEach(i => { i.classList.remove('open'); i.firstElementChild.setAttribute('aria-expanded', 'false'); });
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    document.body.classList.remove('nav-open');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    document.querySelectorAll('.nav-item.open').forEach(i => i.classList.remove('open'));
  });
})();
/* Scroll reveal - siblings arrive in sequence rather than all at once */
(function(){
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    els.forEach(el => el.classList.add('visible'));
    return;
  }
  /* Stagger by arrival, not by index: elements that come into view together
     cascade, while a lone item further down a stack appears immediately. */
  const STEP = 170, MAX = 850, WINDOW = 450;
  const groups = new WeakMap();
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const parent = e.target.parentElement;
      const now = performance.now();
      let g = groups.get(parent);
      if (!g || now - g.start > WINDOW) g = { start: now, count: 0 };
      e.target.style.transitionDelay = Math.min(g.count * STEP, MAX) + 'ms';
      g.count++;
      groups.set(parent, g);
      e.target.classList.add('visible');
      io.unobserve(e.target);
    });
  }, { threshold: .12 });
  els.forEach(el => io.observe(el));
})();

/* Testimonials: native scroll row, with dots + count driven by scroll position */
(function(){
  const wrap = document.querySelector('.testi-wrap');
  const cards = wrap ? wrap.querySelectorAll('.testi-card') : [];
  const dotsWrap = document.getElementById('testiDots');
  const countEl = document.getElementById('testiCount');
  if (!wrap || !dotsWrap || cards.length < 2) return;
  const total = cards.length;
  const pad = n => String(n).padStart(2, '0');
  let current = -1;

  for (let i = 0; i < total; i++) {
    const d = document.createElement('button');
    d.className = 'gallery-dot';
    d.setAttribute('aria-label', 'Review ' + (i + 1));
    d.addEventListener('click', () => {
      wrap.scrollTo({ left: cards[i].offsetLeft - wrap.offsetLeft, behavior: 'smooth' });
    });
    dotsWrap.appendChild(d);
  }

  function sync() {
    const mid = wrap.scrollLeft + wrap.clientWidth / 2;
    let idx = 0, best = Infinity;
    cards.forEach((c, i) => {
      const centre = c.offsetLeft - wrap.offsetLeft + c.offsetWidth / 2;
      const dist = Math.abs(centre - mid);
      if (dist < best) { best = dist; idx = i; }
    });
    if (idx === current) return;
    current = idx;
    countEl.innerHTML = '<b>' + pad(idx + 1) + '</b><i>/</i><s>' + pad(total) + '</s>';
    dotsWrap.querySelectorAll('.gallery-dot').forEach((d, i) => d.classList.toggle('active', i === idx));
  }

  let queued = false;
  wrap.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; sync(); });
  }, { passive: true });
  window.addEventListener('resize', sync);
  sync();
})();

/* Gallery carousel - peek layout + counter */
(function(){
  const track    = document.getElementById('galleryTrack');
  if (!track) return;
  const slides   = track.querySelectorAll('.gallery-slide');
  const btnPrev  = document.getElementById('galPrev');
  const btnNext  = document.getElementById('galNext');
  const dotsWrap = document.getElementById('galleryDots');
  const countEl  = document.getElementById('galleryCount');
  const total    = slides.length;
  let current    = 0;
  function maxIndex() { return total - 1; }
  function step() {
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return slides[0].offsetWidth + gap;
  }
  function buildDots() {
    dotsWrap.innerHTML = '';
    if (total > 8) return;
    for (let i = 0; i < total; i++) {
      const d = document.createElement('button');
      d.className = 'gallery-dot' + (i === current ? ' active' : '');
      d.setAttribute('aria-label', 'Image ' + (i + 1));
      d.addEventListener('click', () => goTo(i));
      dotsWrap.appendChild(d);
    }
  }
  function goTo(idx) {
    current = Math.max(0, Math.min(idx, maxIndex()));
    track.style.transform = 'translateX(-' + (current * step()) + 'px)';
    btnPrev.disabled = current === 0;
    btnNext.disabled = current >= maxIndex();
    const pad = n => String(n).padStart(2, '0');
    countEl.innerHTML = '<b>' + pad(current + 1) + '</b><i>/</i><s>' + pad(total) + '</s>';
    dotsWrap.querySelectorAll('.gallery-dot').forEach((d, i) => d.classList.toggle('active', i === current));
    slides.forEach((s, i) => s.classList.toggle('is-active', i === current));
  }
  btnPrev.addEventListener('click', () => goTo(current - 1));
  btnNext.addEventListener('click', () => goTo(current + 1));
  let startX = 0, isDragging = false, dragDelta = 0;
  track.addEventListener('mousedown', e => { isDragging = true; startX = e.clientX; track.classList.add('dragging'); });
  window.addEventListener('mousemove', e => { if (!isDragging) return; dragDelta = e.clientX - startX; });
  window.addEventListener('mouseup', () => {
    if (!isDragging) return;
    isDragging = false; track.classList.remove('dragging');
    if (dragDelta < -50) goTo(current + 1);
    else if (dragDelta > 50) goTo(current - 1);
    dragDelta = 0;
  });
  track.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - startX;
    if (dx < -50) goTo(current + 1);
    else if (dx > 50) goTo(current - 1);
  });
  window.addEventListener('resize', () => { buildDots(); goTo(Math.min(current, maxIndex())); });
  buildDots();
  goTo(0);
})();

document.querySelectorAll('.yr').forEach(e => e.textContent = new Date().getFullYear());
