/* Shared by every page: the mark as inline SVG, the mobile menu, reveal-on-scroll and the dust ring (the event horizon
 * drawn in particles, Keplerian speeds, white-hot inside to violet outside). */
import '../styles/site.css';
import './telemetry.js';

document.documentElement.classList.add('js');

// horizonui.dev's live titan panels (iframe.titan-embed) post their content height. Each frame gets its own, except that
// frames sitting side by side all take the tallest one's; their cards stretch to fill (the embed's ?fill).
const embedHeights = new Map();
const fitEmbeds = () => {
  const frames = [...document.querySelectorAll('iframe.titan-embed')];
  for (const frame of frames) {
    const top = frame.getBoundingClientRect().top;
    const row = frames.filter((f) => Math.abs(f.getBoundingClientRect().top - top) < 2);
    frame.style.height = `${Math.max(...row.map((f) => embedHeights.get(f) ?? 0))}px`;
  }
};
addEventListener('message', (e) => {
  if (e.origin !== 'https://horizonui.dev' || !e.data?.titanEmbed) return;
  const frame = [...document.querySelectorAll('iframe.titan-embed')].find((f) => f.contentWindow === e.source);
  if (!frame || embedHeights.get(frame) === e.data.height) return;
  embedHeights.set(frame, e.data.height);
  fitEmbeds();
});
addEventListener('resize', fitEmbeds);

const MARK = 'M5.6 88.2C7.7 80.8 6.9 72.3 4.7 64.6C0 48.5 4.1 29.5 16.8 16.7C29.2 4.3 47.6 0 63.4 4.2C70.7 6.1 80.9 6.9 88.2 5.3L70.7 22.9C67.9 25.7 63.8 26.5 60.2 25.1C50.4 21.4 38.8 22.9 30.9 30.8C22.9 38.8 21.6 50.4 25.3 60.3C26.7 63.9 25.8 67.9 23.1 70.6L13.9 79.9L5.6 88.2M67.4 49.8C67.4 59.5 59.6 67.3 50 67.3C40.4 67.3 32.6 59.5 32.6 49.8C32.6 40.2 40.4 32.4 50 32.4C59.6 32.4 67.4 40.2 67.4 49.8M95.3 35C93.1 27.3 92.3 18.8 94.4 11.5L86.1 19.9L76.9 29.1C74.1 31.9 73.3 35.7 74.7 39.4C78.4 49.3 77.1 60.9 69.1 68.8C61.2 76.8 49.6 78.3 39.8 74.5C36.2 73.1 32.1 74 29.4 76.7L11.8 94.4C19.1 92.8 29.3 93.5 36.6 95.4C52.4 99.6 70.8 95.3 83.2 82.9C95.9 70.2 100 51.2 95.3 35';
const markSvg = `<svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="${MARK}"/></svg>`;
document.querySelectorAll('[data-mark]').forEach((el) => (el.innerHTML = markSvg));

export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;

// Mobile menu.
const nav = document.getElementById('nav');
const burger = nav?.querySelector('.hl-burger');
burger?.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  burger.setAttribute('aria-expanded', String(open));
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav?.classList.contains('open')) burger.click(); });

// Reveal-on-scroll.
const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { threshold: 0.12 });
document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));

const mulberry = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const sprite = (rgb) => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(.18, `rgba(${rgb},.55)`);
  g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return c; };

/** driftField(canvas, {count, hole}) -> { set({opacity, hole}) }: near-camera motes gliding in straight lines at constant
 * speed, nearer ones larger, brighter and faster, wrapping at the edges. `hole` ({x, y, r} in CSS px) hides motes inside
 * the black hole's shadow, which nothing shows through. One still frame under reduced motion. */
export function driftField(canvas, o = {}) {
  const ctx = canvas.getContext('2d'), rand = mulberry(23), S = { count: 140, opacity: 1, hole: null, ...o };
  const tints = ['255,255,255', '200,212,255', '140,160,255'].map(sprite);
  const dir = [-.94, .34];   // one heading for every mote: down and to the left
  const P = Array.from({ length: S.count }, () => {
    const z = rand();   // 0 far, 1 near
    return { x: rand(), y: rand(), z, size: 2 + z * 7, speed: 6 + z * 26, a: .15 + z * .55, tint: Math.floor(rand() * 3) };
  });
  let w = 0, h = 0, raf = 0, last = 0;
  const size = () => { const dpr = Math.min(devicePixelRatio || 1, 2); w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const draw = (t) => {
    const dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
    ctx.clearRect(0, 0, w, h); ctx.globalCompositeOperation = 'lighter';
    const H = S.hole;
    for (const p of P) {
      if (!reduceMotion) { p.x = (p.x + dir[0] * p.speed * dt / w + 1) % 1; p.y = (p.y + dir[1] * p.speed * dt / h + 1) % 1; }
      const x = p.x * w, y = p.y * h;
      // Hidden inside the shadow, fading back in across the starless band just outside it (b ≈ 2.6 to 3.1).
      const vis = H ? Math.min(1, Math.max(0, (Math.hypot(x - H.x, y - H.y) - H.r) / (H.r * .2))) : 1;
      if (vis <= 0) continue;
      ctx.globalAlpha = p.a * S.opacity * vis;
      ctx.drawImage(tints[p.tint], x - p.size / 2, y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (!reduceMotion && S.opacity > .01) raf = requestAnimationFrame(draw);
  };
  size(); new ResizeObserver(() => { size(); if (reduceMotion) draw(0); }).observe(canvas);
  raf = requestAnimationFrame(draw);
  return { set(p) { const was = S.opacity; Object.assign(S, p); if (reduceMotion) draw(0); else if (was <= .01 && S.opacity > .01) { last = 0; raf = requestAnimationFrame(draw); } } };
}

/** dustRing(canvas, {count, radius (fraction of the short side), tilt, form (0 scattered, 1 ring), cx, cy}) -> { set(params) } */
export function dustRing(canvas, o = {}) {
  const ctx = canvas.getContext('2d'), rand = mulberry(7);
  const S = { count: 2200, radius: .34, tilt: .34, form: 1, cx: .5, cy: .5, spin: -.18, paused: false, ...o };
  const tints = ['255,255,255', '200,212,255', '140,160,255', '124,82,240', '92,33,212'].map(sprite);
  const P = Array.from({ length: S.count }, () => {
    const g = (rand() + rand() + rand() - 1.5) / 1.5; // roughly gaussian
    const r = 1 + g * .16 + (rand() < .08 ? rand() * .5 : 0);
    return { a: rand() * Math.PI * 2, r, y: (rand() - .5) * .05, s: .5 + rand() * 1.6, sx: rand() * 2 - 1, sy: rand() * 2 - 1, k: rand() };
  });
  let w = 0, h = 0, raf = 0, last = 0, visible = true;
  const size = () => { const dpr = Math.min(devicePixelRatio || 1, 2); w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const draw = (t) => {
    const dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
    ctx.clearRect(0, 0, w, h); ctx.globalCompositeOperation = 'lighter';
    const R = Math.min(w, h) * S.radius, cx = w * S.cx, cy = h * S.cy, e = smooth(0, 1, S.form);
    const cs = Math.cos(S.spin), sn = Math.sin(S.spin);
    for (const p of P) {
      if (!reduceMotion) p.a += dt * .55 * Math.pow(p.r, -1.5);
      const rx = Math.cos(p.a) * p.r, rz = Math.sin(p.a) * p.r;
      const x0 = rx, y0 = rz * S.tilt + p.y;
      const x = x0 * cs - y0 * sn, y = x0 * sn + y0 * cs;
      const X = cx + (x * e + p.sx * 1.6 * (1 - e)) * R, Y = cy + (y * e + p.sy * 1.1 * (1 - e)) * R;
      // Inner particles burn white; the far side, behind the hole, dims.
      const heat = Math.max(0, Math.min(4, Math.round((p.r - .84) / .1)));
      const sz = p.s * (heat < 2 ? 5 : 4);
      ctx.globalAlpha = (.35 + .65 * p.k) * (rz < 0 ? .55 : 1) * (.3 + .7 * e);
      ctx.drawImage(tints[heat], X - sz / 2, Y - sz / 2, sz, sz);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (!reduceMotion && visible && !S.paused) raf = requestAnimationFrame(draw);
  };
  size();
  new ResizeObserver(() => { size(); if (reduceMotion) draw(0); }).observe(canvas);
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !reduceMotion) start();
  }).observe(canvas);
  raf = requestAnimationFrame(draw);
  const start = () => { cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(draw); };
  // paused: stop the loop while the ring is invisible (a page fading it out); unpausing restarts it.
  return { set(p) { const was = S.paused; Object.assign(S, p); if (reduceMotion) draw(0); else if (was && !S.paused) start(); } };
}
