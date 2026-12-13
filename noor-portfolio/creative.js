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

// scrolling down: the MEET-N00R picture frame rises ahead of the page and pushes the chrome name off the top
(function () {
  const hero = document.querySelector('.hero'), name = hero && hero.querySelector('h1');
  const frame = document.querySelector('.meet'), desk = document.querySelector('.desktop');
  if (!name || !frame || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const LEAD = .74;                 // the frame reaches its place after this share of the first screen
  let H, rest, bottom, queued = false;
  function measure() {
    H = hero.offsetHeight;
    const t = frame.style.translate;
    frame.style.transform = ''; frame.style.translate = '';
    rest = frame.getBoundingClientRect().top - desk.getBoundingClientRect().top;   // where the frame ends up on screen
    frame.style.translate = t;
    bottom = name.offsetTop + name.offsetHeight * .93;                             // underside of the letters
    draw();
  }
  function draw() {
    queued = false;
    const y = Math.max(0, scrollY), deskTop = H - y;
    let edge = deskTop;
    frame.parentNode.classList.toggle('lead', y < H);    // in front of the grey bar until it settles
    if (y < H) {
      const top = Math.max(rest, H - (H - rest) * y / (H * LEAD));
      frame.style.transform = `translateY(${top - deskTop - rest}px)`;
      if (!frame.classList.contains('closed')) edge = Math.min(edge, top);
    } else frame.style.transform = '';
    // last stretch: a little extra so the name is fully gone when the frame stops
    const near = Math.max(0, 1 - Math.max(0, edge - rest) / (H * .3));
    const extra = edge < bottom ? (rest + 20) * near * near : 0;
    name.style.transform = `translateY(${Math.min(0, edge - bottom) - extra}px)`;
  }
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(draw); } }, { passive: true });
  addEventListener('resize', measure);
  addEventListener('load', measure);
  document.fonts.ready.then(measure);
  measure();
})();
