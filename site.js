const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Coloured light behind the page, taken from whichever picture is in view. */
const glow = (() => {
  const box = document.getElementById('glow'), made = new Map();
  let now = '';
  return name => {
    if (!name || name === now || !GLOWS[name]) return;
    now = name;
    if (!made.has(name)) {
      const im = new Image();
      im.alt = ''; im.src = GLOWS[name];
      box.append(im); made.set(name, im);
      im.offsetWidth;
    }
    made.forEach((im, k) => im.classList.toggle('on', k === name));
  };
})();

function slices(one) {
  const row = one.querySelector('.row'), refl = one.querySelector('.refl'), cap = one.querySelector('.cap');
  const S = [...row.querySelectorAll('.s')].map(a => {
    const m = document.createElement('div'), im = a.firstElementChild.cloneNode();
    m.className = 'r'; im.loading = 'eager'; m.append(im); refl.append(m);
    return {a, m, img: a.firstElementChild, im, x: +a.dataset.x, y: +a.dataset.y, r: +a.dataset.r, g: 0, v: 0, at: 0};
  });
  let W, H, tall, gap, open = 4, raf = 0, last = 0, px = 0, py = 0, tx = 0, ty = 0, timer = 0, seen = true;

  function size() {
    W = row.clientWidth; H = row.clientHeight; tall = W < 660; gap = tall ? 4 : 6;
    ask();
  }
  function draw(t) {
    raf = 0;
    const dt = Math.min(.032, (t - last) / 1000 || .016); last = t;
    let busy = false;
    S.forEach((s, i) => {
      const to = i === open ? 1 : 0;
      if (calm) { s.g = to; return; }
      s.v += ((to - s.g) * 95 - s.v * 19) * dt;
      s.g += s.v * dt;
      if (Math.abs(to - s.g) + Math.abs(s.v) > .002) busy = true; else { s.g = to; s.v = 0; }
    });
    px += (tx - px) * .08; py += (ty - py) * .08;
    if (Math.abs(tx - px) + Math.abs(ty - py) > .002) busy = true;
    const L = tall ? H : W, C = tall ? W : H, n = S.length, room = L - gap * (n - 1);
    const big = tall ? Math.min(room * .5, C * .8) : Math.min(room * .62, C * 1.45);
    const sum = S.reduce((q, s) => q + Math.max(0, s.g), 0);
    const thin = (room - big * Math.min(1, sum)) / (n - Math.min(1, sum));
    const hold = (v, lo) => Math.min(0, Math.max(lo, v));
    let at = 0;
    S.forEach(s => {
      const len = thin + (big - thin) * Math.max(0, s.g) / Math.max(1, sum);
      const w = tall ? C : len, h = tall ? len : C;
      const iw = Math.max(tall ? C : big, (tall ? big : C) * s.r) * 1.05, ih = iw / s.r;
      const X = hold(w / 2 - iw * s.x - px * iw * .02, w - iw), Y = hold(h / 2 - ih * s.y - py * ih * .02, h - ih);
      const move = tall ? `translate3d(0,${at}px,0)` : `translate3d(${at}px,0,0)`;
      if (s.iw !== iw) {
        s.iw = iw;
        for (const im of [s.img, s.im]) { im.style.width = iw + 'px'; im.style.height = ih + 'px'; }
      }
      s.a.style.width = w + 'px'; s.a.style.height = h + 'px'; s.a.style.transform = move;
      s.img.style.transform = `translate3d(${X}px,${Y}px,0)`;
      if (!tall) {
        s.m.style.width = w + 'px'; s.m.style.height = h + 'px';
        s.m.style.transform = move + ' scaleY(-1)';
        s.im.style.transform = `translate3d(${X}px,${Y}px,0)`;
      }
      s.at = at;
      at += len + gap;
    });
    cap.style.transform = `translateX(${tall ? 0 : Math.max(0, Math.min(S[open].at, W - cap.offsetWidth))}px)`;
    if (busy) ask();
  }
  const ask = () => { raf = raf || requestAnimationFrame(draw); };
  function say() {
    const a = S[open].a;
    cap.href = a.href;
    cap.firstElementChild.textContent = a.getAttribute('aria-label');
    cap.lastElementChild.textContent = a.dataset.m;
    if (seen) glow(a.dataset.g);
  }
  function go(i) { if (i !== open) { open = i; say(); ask(); } }
  const stop = () => { clearInterval(timer); timer = 0; };
  S.forEach((s, i) => {
    s.a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { stop(); go(i); } });
    s.a.addEventListener('focus', () => { if (s.a.matches(':focus-visible')) { stop(); go(i); } });
    s.a.addEventListener('click', e => { stop(); if (i !== open) { e.preventDefault(); go(i); } });
  });
  row.addEventListener('pointermove', e => {
    if (calm || e.pointerType !== 'mouse') return;
    const r = row.getBoundingClientRect();
    tx = (e.clientX - r.left) / W * 2 - 1; ty = (e.clientY - r.top) / H * 2 - 1; ask();
  });
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) glow(S[open].a.dataset.g); }, {rootMargin: '-45% 0px -45% 0px'});
  io.observe(one);
  addEventListener('resize', size);
  if (!calm) timer = setInterval(() => { if (seen && !document.hidden) go((open + 1) % S.length); }, 3800);
  say(); size();
  document.fonts.ready.then(ask);
}

/* Pictures drift inside their frames as the page scrolls, and light the page. */
function drift(pics) {
  const live = new Set();
  let raf = 0;
  const draw = () => {
    raf = 0;
    let best = null, near = innerHeight * .5;
    live.forEach(f => {
      const r = f.getBoundingClientRect(), mid = r.top + r.height / 2 - innerHeight / 2;
      const off = Math.max(0, r.top - innerHeight / 2, innerHeight / 2 - r.bottom);
      if (!calm && !('lit' in f.dataset)) f.firstElementChild.style.transform = `translate3d(0,${-mid / innerHeight * r.height * .075}px,0)`;
      if (off < near) { near = off; best = f; }
    });
    if (best) glow(best.dataset.g);
  };
  const ask = () => { raf = raf || requestAnimationFrame(draw); };
  const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? live.add(e.target) : live.delete(e.target)); ask(); }, {rootMargin: '15% 0px'});
  pics.forEach(p => io.observe(p));
  addEventListener('scroll', ask, {passive: true});
}

/* Picture beside the list of article types. */
function types() {
  const shown = [...document.querySelectorAll('.show img')], links = [...document.querySelectorAll('.cats a')];
  let cur, at = 0, held = false, near = false;
  const show = i => {
    if (cur === shown[i]) return;
    shown.forEach(im => im.classList.remove('was', 'on'));
    if (cur) cur.classList.add('was');
    cur = shown[at = i];
    cur.style.zIndex = 1; shown.forEach(im => { if (im !== cur) im.style.zIndex = 0; });
    cur.offsetWidth; cur.classList.add('on');
  };
  show(0);
  links.forEach((a, i) => { a.addEventListener('pointerenter', () => { held = true; show(i); }); a.addEventListener('focus', () => { held = true; show(i); }); });
  document.querySelector('.cats').addEventListener('pointerleave', () => { held = false; });
  new IntersectionObserver(e => { near = e[0].isIntersecting; }).observe(document.querySelector('.show'));
  if (!calm) setInterval(() => { if (near && !held && !document.hidden) show((at + 1) % shown.length); }, 2600);
}
