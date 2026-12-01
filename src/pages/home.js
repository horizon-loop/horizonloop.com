/* Home: the scroll moves the camera. Act 1 falls straight toward the hole, tilting over the disk, and crosses the
 * horizon into black; the products rise out of a dust ring; act 3 meets the hole again from below the disk as the page
 * closes (the loop in HorizonLoop). The hole opens tilted 15° counter-clockwise and rolls on to 45° as the camera falls;
 * the closing return is back at 15°. */
import { dustRing, driftField, smooth, mix } from '../lib/site.js';
import { createBlackHole } from '../lib/blackhole.js';

const $ = (id) => document.getElementById(id);
const phone = matchMedia('(max-width: 760px)');
const bh = createBlackHole($('bh'), { scale: phone.matches ? .5 : .6 });
const dustEl = $('dust');
const dust = dustRing(dustEl, phone.matches ? { count: 1200, radius: .44, cx: .5, cy: .3, paused: true } : { count: 2400, radius: .36, cx: .74, cy: .52, paused: true });
const motes = driftField($('motes'), { count: phone.matches ? 70 : 140 });
const fading = ['h-side', 'h-coords', 'h-cue', 'h-bot'].map($);
// The nav logo opens large in the hero (top left) and settles into the nav over the first half screen of scroll;
// on phones it stays in the nav throughout.
const logo = document.querySelector('.hl-nav .hl-logo');
const logoHome = logo.parentElement;

function placeLogo(s) {
  if (phone.matches) { logo.style.transform = ''; return; }
  // The logo's real size is the hero size (CSS); it scales down to the nav size as you scroll. Scaling down keeps the
  // vector crisp, where scaling a small one up showed its pixels.
  const t = smooth(0, .45, s), navH = 22, heroTop = 128;
  const base = logoHome.getBoundingClientRect(), navBar = logo.closest('.hl-nav').offsetHeight, h = logo.offsetHeight;
  const top = mix(heroTop, (navBar - navH) / 2, t), k = mix(1, navH / h, t);
  logo.style.transform = `translateY(${top - base.top - (base.height - h) / 2}px) scale(${k})`;
}

function frame() {
  const vh = $('bh').clientHeight, s = scrollY / vh;   // the stage is one viewport tall (100vh), also in tall preview frames
  const closeS = $('close').getBoundingClientRect().top / vh;
  const e = smooth(0, 1.7, s), dive = 1 - smooth(1.25, 1.85, s), back = 1 - smooth(.15, 1, closeS);
  const fall = phone.matches
    ? { dist: mix(30, 5.2, e), incl: mix(.12, .42, e), zoom: mix(.78, .85, e), yaw: 0, shiftX: 0, shiftY: mix(.2, .02, e) }
    : { dist: mix(28, 5.2, e), incl: mix(.09, .42, e), zoom: mix(1.7, 1.05, e), yaw: 0, shiftX: 0, shiftY: 0 };
  const loop = phone.matches
    ? { dist: 30, incl: -.13, zoom: 1.3, yaw: .55, shiftX: .05, shiftY: .3 }
    : { dist: 30, incl: -.13, zoom: 1.9, yaw: .55, shiftX: .36, shiftY: .06 };
  const roll = (back > dive ? 15 : mix(15, 45, e)) * Math.PI / 180;
  bh.set({ ...(back > dive ? loop : fall), roll, fade: Math.max(dive, back) });
  motes.set({ opacity: Math.max(dive, back), hole: bh.shadow() });   // the motes share the hole's scenes

  const hero = 1 - smooth(0, .55, s);
  fading.forEach((el) => (el.style.opacity = hero));
  placeLogo(s);
  $('h-bot').style.transform = `translateY(${s * 60}px)`;
  $('cross').style.opacity = smooth(1.0, 1.4, s) * (1 - smooth(1.75, 2.1, s));

  // The dust ring forms behind "What we build" and stays; it only gives way when the hole returns at the close.
  const d = smooth(1.8, 2.5, s) * (1 - back);
  dustEl.style.opacity = d;
  dust.set({ form: smooth(1.8, 2.9, s), paused: d < .01 });
}
let queued = false;
const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; frame(); }); } };
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
frame();
