import '../lib/site.js';
import { createBlackHole } from '../lib/blackhole.js';

const phone = matchMedia('(max-width: 760px)').matches;
createBlackHole(document.getElementById('bh'), {
  scale: .6,
  params: phone ? { dist: 30, incl: .16, zoom: 1.25, yaw: .3, shiftX: 0, shiftY: .27 } : { dist: 26, incl: .16, zoom: 1.75, yaw: .3, shiftX: .44, shiftY: .02 },
});

const copy = document.getElementById('copy');
copy.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText('hello@horizonloop.com'); copy.textContent = 'Copied'; }
  catch { location.href = 'mailto:hello@horizonloop.com'; return; }
  setTimeout(() => (copy.textContent = 'Copy'), 1600);
});

// cal.com booking opens in their popup over this page (data-cal-link buttons). Without the script the buttons are
// plain links to cal.com.
(function (C, A, L) {
  const p = (a, ar) => a.q.push(ar), d = C.document;
  C.Cal = C.Cal || function () {
    const cal = C.Cal, ar = arguments;
    if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement('script')).src = A; cal.loaded = true; }
    if (ar[0] === L) {
      const api = function () { p(api, arguments); }, ns = ar[1];
      api.q = api.q || [];
      if (typeof ns === 'string') { cal.ns[ns] = cal.ns[ns] || api; p(cal.ns[ns], ar); p(cal, ['initNamespace', ns]); } else p(cal, ar);
      return;
    }
    p(cal, ar);
  };
})(window, 'https://app.cal.com/embed/embed.js', 'init');
window.Cal('init', 'intro', { origin: 'https://cal.com' });
window.Cal.ns.intro('ui', { theme: 'dark', cssVarsPerTheme: { dark: { 'cal-brand': '#6E8CFF' } }, hideEventTypeDetails: false, layout: 'month_view' });

// Once cal.com's script has loaded, the 15 and 30 minute links open its booking modal; until then (or if it is
// blocked) they stay plain links to cal.com.
let calReady = false;
document.querySelector('script[src="https://app.cal.com/embed/embed.js"]')?.addEventListener('load', () => (calReady = true));
document.querySelectorAll('[data-cal]').forEach((a) => a.addEventListener('click', (e) => {
  if (!calReady) return;
  e.preventDefault();
  window.Cal.ns.intro('modal', { calLink: a.dataset.cal, config: { layout: 'month_view', theme: 'dark' } });
}));
