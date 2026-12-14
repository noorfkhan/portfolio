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
      const w = win.getBoundingClientRect(), a = document.querySelector('.about').getBoundingClientRect();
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
