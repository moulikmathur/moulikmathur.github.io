const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Coloured light behind the page, taken from whichever picture is in view. */
const glow = (() => {
  const box = document.getElementById('glow'), made = new Map();
  let now = '';
  return name => {
    const own = name && name.startsWith('o-');
    if (!name || name === now || !(own || GLOWS[name])) return;
    now = name;
    if (!made.has(name)) {
      const im = own ? document.createElement('div') : new Image();
      if (own) im.className = name; else { im.alt = ''; im.src = GLOWS[name]; }
      box.append(im); made.set(name, im);
      im.offsetWidth;
    }
    made.forEach((im, k) => im.classList.toggle('on', k === name));
  };
})();

/* Outlet colours start from the logo they belong to. */
function aim(el) {
  if (!el) return;
  const r = el.getBoundingClientRect(), g = document.getElementById('glow').style;
  g.setProperty('--x', (r.left + r.width / 2) / innerWidth * 100 + '%');
  g.setProperty('--y', (r.top + r.height / 2) / innerHeight * 100 + '%');
}

/* Opening logos: each lights the page when pointed at, or in turn when left alone. */
function outlets(box) {
  const L = [...box.children];
  let at = 0, held = false, near = true;
  const pick = i => {
    at = i;
    L.forEach((a, k) => a.classList.toggle('on', k === i));
    box.dataset.g = L[i].dataset.g;
    if (near) { aim(L[i]); glow(L[i].dataset.g); }
  };
  L.forEach((a, i) => {
    a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { held = true; pick(i); } });
    a.addEventListener('focus', () => { held = true; pick(i); });
    a.addEventListener('blur', () => { held = false; });
  });
  box.addEventListener('pointerleave', () => { held = false; });
  new IntersectionObserver(e => { near = e[0].isIntersecting; }, {rootMargin: '-50% 0px 0px 0px'}).observe(box);
  pick(0);
  if (!calm) setInterval(() => { if (near && !held && !document.hidden) pick((at + 1) % L.length); }, 2800);
}

/* Each part of the page brings its own light as it reaches the middle of the screen. */
function drift(parts) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) glow(e.target.dataset.g); }), {rootMargin: '-50% 0px -50% 0px'});
  parts.forEach(p => io.observe(p));
}
