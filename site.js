const OUTLET = {'Shorthand (MA)': 'University of Sheffield', 'Mirror': 'The Mirror'};
const ORDER = ['IGN India', 'Destructoid', 'India Today Gaming', 'Sheffield Wire', 'Shorthand (MA)', 'Mirror'];
const VAR = {'IGN India': '--ign', 'Destructoid': '--des', 'India Today Gaming': '--itg', 'Sheffield Wire': '--shw', 'Shorthand (MA)': '--uni', 'Mirror': '--mir'};
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const outlet = o => OUTLET[o] || o;
const when = (d, opt) => new Date((d.length === 7 ? d + '-01' : d) + 'T00:00').toLocaleDateString('en-GB', opt);
const longDate = d => when(d, d.length === 7 ? {month: 'long', year: 'numeric'} : {day: 'numeric', month: 'long', year: 'numeric'});

/* The stack: page scroll moves through the cards. */
function stack(top) {
  if (calm) return;
  const stage = top.querySelector('.stage'), name = top.querySelector('.name');
  const cards = [...top.querySelectorAll('.card')], n = cards.length;
  const size1 = d => 1 / (1 + .09 * d), back = d => Math.log(1 + .09 * d);
  let H, front, k, step, vh, roof, pos = 0, raf = 0, born = 0;
  top.classList.add('stacked');
  cards.forEach((c, i) => c.style.zIndex = n - i);

  function size() {
    const narrow = innerWidth <= 820;
    vh = stage.clientHeight;
    const fs = narrow ? Math.max(21, innerWidth * .034) : Math.min(32, Math.max(24, innerWidth * .022));
    const strip = fs * 1.1 + (narrow ? 13 : 16);
    H = narrow ? Math.min(250, vh * .34) : Math.min(320, vh * .31);
    front = vh - H - (narrow ? 16 : 32);
    roof = narrow ? name.offsetHeight + 4 : 88;
    k = Math.max((front - roof) / back(n - 1), strip / back(1));
    step = narrow ? 90 : 120;
    top.style.height = vh + step * (n - 1) + 'px';
    top.style.setProperty('--h', H + 'px');
    top.style.setProperty('--fs', fs + 'px');
    ask();
  }
  function goal() {
    const s = Math.min(n - 1, Math.max(0, (scrollY - top.offsetTop) / step));
    const whole = Math.floor(s), f = s - whole;
    return whole + f * f * (3 - 2 * f);
  }
  function draw(t) {
    raf = 0;
    born = born || t;
    const g = goal();
    pos += (g - pos) * .2;
    if (Math.abs(g - pos) < .001) pos = g;
    let busy = pos !== g;
    cards.forEach((c, i) => {
      const d = i - pos;
      const a = Math.min(1, Math.max(0, (t - born - (n - i) * 35) / 650));
      if (a < 1) busy = true;
      const rise = Math.pow(1 - a, 3) * vh;
      const y = d >= 0 ? front - k * back(d) : front, clear = Math.min(1, (y - roof) / 24 + 1);
      c.style.visibility = d <= -1 || clear <= 0 ? 'hidden' : '';
      c.style.opacity = Math.max(0, clear);
      c.style.transform = d >= 0
        ? `translate3d(0,${front - k * back(d) + rise}px,0) scale(${size1(d)})`
        : `perspective(1200px) translate3d(0,${front - d * (H + 90)}px,0) rotateX(${d * 38}deg)`;
    });
    if (busy) ask();
  }
  const ask = () => { raf = raf || requestAnimationFrame(draw); };
  addEventListener('scroll', ask, {passive: true});
  addEventListener('resize', size);
  cards.forEach((c, i) => c.addEventListener('focus', () => {
    if (c.matches(':focus-visible')) scrollTo(0, top.offsetTop + i * step);
  }));
  top.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const i = cards.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
    if (cards[i]) cards[i].style.visibility = '';
  });
  size();
  document.fonts.ready.then(size);
}

/* The chart: one small card per article, piled up by month. */
function chart(box, all, shrink) {
  const cv = box.querySelector('canvas'), years = box.querySelector('.years'), read = box.querySelector('.read');
  const css = getComputedStyle(document.documentElement);
  const col = Object.fromEntries(ORDER.map(o => [o, css.getPropertyValue(VAR[o]).trim()]));
  const mi = d => +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1;
  const first = Math.min(...all.map(x => mi(x.d))), last = Math.max(...all.map(x => mi(x.d)));
  const months = last - first + 1;
  const piles = Array.from({length: months}, () => []);
  all.slice().sort((a, b) => a.d.localeCompare(b.d)).forEach(x => piles[mi(x.d) - first].push({x, on: true, y: 0, ty: 0, tx: 0, px: 0}));
  const tiles = piles.flat();
  let W, h, cw, ch, subs, mw, hot = null, raf = 0, ready = false;

  function place() {
    const tall = Math.max(shrink ? 8 : 1, ...piles.map(p => shrink ? p.filter(t => t.on).length : p.length));
    const nh = Math.ceil(tall / subs) * ch + 14;
    if (nh !== h) {
      const r = Math.min(devicePixelRatio || 1, 2);
      if (h) tiles.forEach(t => { t.y += nh - h; });
      h = nh;
      cv.width = W * r; cv.height = h * r; cv.style.height = h + 'px';
      cv.getContext('2d').setTransform(r, 0, 0, r, 0, 0);
    }
    piles.forEach((p, m) => p.filter(t => t.on).forEach((t, i) => {
      t.tx = m * mw + (i % subs) * cw;
      t.ty = h - (Math.floor(i / subs) + 1) * ch;
    }));
    tiles.forEach(t => { if (!t.on) t.ty = h + 40; if (!ready || calm) { t.y = t.ty; t.px = t.tx; } });
    ready = true;
    ask();
  }
  function size() {
    W = box.clientWidth;
    mw = W / months;
    subs = mw < 16 ? 2 : mw < 28 ? 3 : 4;
    cw = (mw - (mw < 16 ? 2 : 6)) / subs;
    ch = Math.max(5, Math.min(12, cw * .95));
    h = 0;
    years.replaceChildren(...Array.from({length: months}, (_, m) => m)
      .filter(m => (first + m) % 12 === 0)
      .map(m => { const s = document.createElement('span'); s.textContent = (first + m) / 12; s.style.left = m * mw + 'px'; return s; }));
    ready = false;
    place();
  }
  function draw() {
    raf = 0;
    const g = cv.getContext('2d');
    let busy = false;
    g.clearRect(0, 0, W, h);
    for (const t of tiles) {
      t.y += (t.ty - t.y) * .16; t.px += (t.tx - t.px) * .16;
      if (Math.abs(t.ty - t.y) + Math.abs(t.tx - t.px) > .3) busy = true; else { t.y = t.ty; t.px = t.tx; }
      if (t.y > h || t === hot) continue;
      g.fillStyle = col[t.x.o];
      g.fillRect(t.px, t.y, cw - 1, ch - 1);
    }
    if (hot && hot.on) {
      const w = Math.max(26, cw * 2.2), hh = w * .7;
      const x = Math.min(W - w - 2, Math.max(2, hot.px + cw / 2 - w / 2)), y = Math.min(h - hh - 2, Math.max(2, hot.y + ch / 2 - hh / 2));
      g.fillStyle = '#fff'; g.fillRect(x - 2, y - 2, w + 4, hh + 4);
      g.fillStyle = col[hot.x.o]; g.fillRect(x, y, w, hh);
    }
    if (busy) ask();
  }
  const ask = () => { raf = raf || requestAnimationFrame(draw); };
  function show(t) {
    hot = t;
    read.hidden = !t;
    if (t) {
      read.href = t.x.u;
      read.dataset.o = t.x.o;
      read.querySelector('span').textContent = outlet(t.x.o) + ', ' + longDate(t.x.d);
      read.querySelector('b').textContent = t.x.h;
    }
    ask();
  }
  /* Nearest card under the pointer; above a pile picks its top card. */
  function at(e) {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null, bd = 1e9;
    for (const t of tiles) {
      if (!t.on) continue;
      const d = Math.abs(t.tx + cw / 2 - x) * 3 + Math.abs(t.ty + ch / 2 - y);
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }
  cv.addEventListener('pointermove', e => show(at(e)));
  cv.addEventListener('pointerdown', e => show(at(e)));
  let kind = 'mouse';
  cv.addEventListener('pointerup', e => { kind = e.pointerType; });
  cv.addEventListener('click', () => { if (kind === 'mouse' && hot) open(hot.x.u, '_blank', 'noopener'); });
  const latest = () => tiles.filter(t => t.on).pop() || null;
  new ResizeObserver(() => { if (box.clientWidth !== W) size(); }).observe(box);
  size();
  show(latest());
  return test => { tiles.forEach(t => { t.on = test(t.x); }); place(); show(latest()); };
}

/* A row of filter buttons. */
function keys(el, values, label, pick, isOutlet) {
  const make = (v, text) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = text;
    if (v && isOutlet) b.dataset.o = v;
    b.setAttribute('aria-pressed', String(!v));
    b.onclick = () => { [...el.children].forEach(c => c.setAttribute('aria-pressed', String(c === b))); pick(v); };
    return b;
  };
  el.replaceChildren(make('', 'All'), ...values.map(v => make(v, label(v))));
}
