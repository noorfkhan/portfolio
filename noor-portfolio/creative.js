// gliding scroll, same library and settings as the main portfolio (site.js), off for reduced motion
(function () {
  if (!window.Lenis || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lenis = window.lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.9, smoothWheel: true, syncTouch: false });
  (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
  document.querySelectorAll('dialog').forEach(d => d.setAttribute('data-lenis-prevent', '')); // pop-up windows scroll on their own
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const to = document.querySelector(a.hash);
    if (!to || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); history.pushState(null, '', a.hash);
    to.tabIndex = -1; to.style.outline = 'none'; to.focus({ preventScroll: true });
    lenis.scrollTo(to);
  }));
})();

// taskbar clock: the visitor's own date and time
(function () {
  const d = document.querySelector('.date'), t = document.querySelector('.time');
  function tick() {
    const n = new Date();
    d.textContent = n.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
    t.textContent = n.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  tick(); setInterval(tick, 10000);
})();

// start menu closes when you click elsewhere or press escape
(function () {
  const s = document.querySelector('.start');
  addEventListener('click', e => { if (!s.contains(e.target)) s.open = false; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && s.open) { s.open = false; s.querySelector('summary').focus(); } });
})();

// windows: drag by the blue bar, X closes, bottom bar reopens
(function () {
  const dock = document.querySelector('.dock');
  if (!dock) return;
  let top = 5;
  document.querySelectorAll('.windows .win').forEach(win => {
    const bar = win.querySelector('.win-bar'), x = win.querySelector('.x');
    let dx = 0, dy = 0, from = null;
    win.addEventListener('pointerdown', () => { win.style.zIndex = ++top; });
    bar.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button || e.target.closest('.x')) return;
      const w = win.getBoundingClientRect(), a = win.closest('.about').getBoundingClientRect();
      from = { x: e.clientX - dx, y: e.clientY - dy,
        l: dx + a.left - w.left, r: dx + a.right - w.right, t: dy + a.top - w.top, b: dy + a.bottom - w.bottom };
      bar.setPointerCapture(e.pointerId); e.preventDefault();
    });
    bar.addEventListener('pointermove', e => {
      if (!from) return;
      dx = Math.max(from.l, Math.min(from.r, e.clientX - from.x));
      dy = Math.max(from.t, Math.min(from.b, e.clientY - from.y));
      win.style.translate = dx + 'px ' + dy + 'px';
    });
    ['pointerup', 'pointercancel'].forEach(n => bar.addEventListener(n, () => { from = null; }));
    x.addEventListener('click', () => {
      win.classList.add('closed');
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tab'; b.textContent = win.getAttribute('aria-label').toLowerCase();
      b.setAttribute('aria-label', 'Reopen ' + b.textContent);
      b.addEventListener('click', () => { win.classList.remove('closed'); b.remove(); x.focus(); });
      dock.append(b); b.focus({ preventScroll: true });
    });
  });
})();

// scrolling down: the Start bar touches the bottom of the chrome name and pushes it off the top
(function () {
  const name = document.querySelector('.hero h1'), bar = document.querySelector('.desktop'), top = document.querySelector('.hero-top');
  if (!name) return;
  let queued = false;
  function draw() {
    queued = false;
    const gap = bar.getBoundingClientRect().top - (name.offsetTop + name.offsetHeight);
    name.style.transform = gap < 0 ? `translateY(${gap}px)` : '';
    // and the name pushes the logo and menu up in turn
    const over = name.offsetTop + Math.min(0, gap) - (top.offsetTop + top.offsetHeight);
    top.style.transform = over < 0 ? `translateY(${over}px)` : '';
  }
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(draw); } }, { passive: true });
  addEventListener('resize', draw);
  addEventListener('load', draw);
  draw();
})();

// contents page: folders without a page yet open a small "coming soon" window
(function () {
  const win = document.querySelector('.soon');
  if (!win) return;
  document.querySelectorAll('[data-soon]').forEach(b => b.addEventListener('click', () => {
    win.querySelector('h2').textContent = b.dataset.soon;
    win.showModal();
  }));
  win.addEventListener('click', e => { if (e.target === win || e.target.closest('.x')) win.close(); });
})();

// before & after clip: both cuts are stacked in one video, so they always stay in step.
// the canvas shows the top half (before) left of the bar and the bottom half (after) right of it.
// the cuts only differ for the first 0.3 seconds, so it holds the first frame for a second, plays by itself, and loops back to that frame.
(function () {
  const win = document.querySelector('#compare');
  if (!win) return;
  const stage = win.querySelector('.stage'), canvas = win.querySelector('canvas'), ctx = canvas.getContext('2d');
  const range = win.querySelector('input'), video = win.querySelector('video'), play = win.querySelector('.play');
  const bar = win.querySelector('.track i'), tags = win.querySelectorAll('.tag'), still = new Image();
  const W = canvas.width, H = canvas.height;
  let at = 50, started = false, hold;

  function draw() {
    const src = started && video.readyState > 1 ? video : still, x = Math.round(W * at / 100);
    if (src === still && !(still.complete && still.naturalWidth)) return;
    if (x > 0) ctx.drawImage(src, 0, 0, x, H, 0, 0, x, H);
    if (x < W) ctx.drawImage(src, x, H, W - x, H, x, 0, W - x, H);
    const done = started && video.duration ? video.currentTime / video.duration : 0;
    bar.style.clipPath = `inset(0 ${100 - done * 100}% 0 0)`;
  }
  function slide(v) {
    at = Math.max(0, Math.min(100, v));
    range.value = at;
    range.setAttribute('aria-valuetext', `${Math.round(at)}% before, ${100 - Math.round(at)}% after`);
    stage.style.setProperty('--at', at + '%');
    const w = stage.clientWidth, px = w * at / 100;
    tags.forEach((t, i) => t.classList.toggle('off', (i ? w - px : px) < t.offsetWidth + 16));
    draw();
  }
  function loop() { draw(); if (!video.paused && !video.ended) requestAnimationFrame(loop); }
  function rest() { clearTimeout(hold); video.pause(); started = false; if (video.readyState) video.currentTime = 0; draw(); }

  function soon() { hold = setTimeout(() => video.play().catch(() => {}), 1000); }

  still.onload = draw;
  document.querySelector('[data-opens="compare"]').addEventListener('click', () => {
    if (!still.src) { still.src = video.dataset.poster; video.src = video.dataset.src; video.preload = 'auto'; }
    win.showModal(); win.scrollTop = 0; slide(50);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) soon();
  });
  range.addEventListener('input', () => slide(+range.value));
  addEventListener('resize', () => { if (win.open) slide(at); });

  let dragging = false;
  const follow = e => { const b = canvas.getBoundingClientRect(); slide((e.clientX - b.left) / b.width * 100); };
  stage.addEventListener('pointerdown', e => {
    if (e.button) return;
    dragging = true; stage.setPointerCapture(e.pointerId); follow(e);
    e.preventDefault(); range.focus({ preventScroll: true, focusVisible: false });
  });
  stage.addEventListener('pointermove', e => { if (dragging) follow(e); });
  ['pointerup', 'pointercancel'].forEach(n => stage.addEventListener(n, () => { dragging = false; }));

  play.addEventListener('click', () => { clearTimeout(hold); if (video.paused) video.play().catch(() => {}); else video.pause(); });
  video.addEventListener('play', () => { play.textContent = 'pause'; });
  video.addEventListener('playing', () => { started = true; loop(); });
  video.addEventListener('pause', () => { play.textContent = 'play'; draw(); });
  video.addEventListener('ended', () => { rest(); soon(); }); // loop, holding the first frame, where the two cuts differ
  win.addEventListener('close', rest);
  win.addEventListener('click', e => {
    const b = win.getBoundingClientRect();
    const outside = e.target === win && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom);
    if (outside || e.target.closest('.x')) win.close();
  });
})();

// clips that play by themselves hold still for visitors who prefer reduced motion
if (matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelectorAll('video[autoplay]').forEach(v => { v.autoplay = false; v.pause(); });

// editing page: the video folders open a player window, and closing it stops the video
(function () {
  document.querySelectorAll('[data-plays]').forEach(b => {
    const win = document.getElementById(b.dataset.plays), video = win.querySelector('video');
    b.addEventListener('click', () => { win.showModal(); video.play().catch(() => {}); });
    win.addEventListener('click', e => { if (e.target === win || e.target.closest('.x')) win.close(); });
    win.addEventListener('close', () => video.pause());
  });
})();

// social media page: clicking an analytics card opens it bigger
(function () {
  const win = document.querySelector('.zoom');
  if (!win) return;
  const big = win.querySelector('img');
  document.querySelectorAll('[data-zoom]').forEach(b => b.addEventListener('click', () => {
    big.src = b.dataset.zoom; big.alt = b.querySelector('img').alt;
    win.showModal();
  }));
  win.addEventListener('click', e => { if (e.target === win || e.target.closest('.x')) win.close(); });
})();
