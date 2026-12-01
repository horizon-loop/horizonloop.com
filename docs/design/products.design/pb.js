/* Product marks. CRISP and Agent Collective keep their own artwork (pb-marks.js, from crisp-mark.svg and
 * collective-cube.svg); Agent Cache Meter's gauge is drawn here on a 120-unit grid with 7-unit round strokes.
 * Every accent comes from CSS variables --a0 (deep), --a1 (main), --a2 (light), --a3 (white-hot), so a scheme class or
 * inline style recolours a mark. <span class="pmark" data-pmark="hui|crisp|meter|collective"></span> fills in place. */
(function () {
  let n = 0;
  const stop = (o, c) => `<stop offset="${o}" style="stop-color:${c}"/>`;
  const defs = (id) => `<defs>
    <linearGradient id="${id}l" x1="0" x2="1">${stop(0, 'var(--a1)')}${stop(.55, 'var(--a2)')}${stop(1, 'var(--a3)')}</linearGradient>
    <radialGradient id="${id}r">${stop(0, '#fff')}${stop(.45, 'color-mix(in oklab, var(--a2) 35%, white)')}${stop(.75, 'var(--a2)')}${stop(1, 'var(--a1)')}</radialGradient>
    <filter id="${id}g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
  const S = 'fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"';
  const art = (name, id) => window.PBM[name].svg.replaceAll('__', id);
  const marks = {
    // CRISP's own bubble; its lines carry the accent light.
    crisp: (id) => `<svg x="0" y="0" width="120" height="120" viewBox="${PBM.crisp.viewBox}"><defs>
      <linearGradient id="${id}l" x1="0" x2="1">${stop(0, 'var(--a1)')}${stop(.55, 'var(--a2)')}${stop(1, 'var(--a3)')}</linearGradient>
      <filter id="${id}g" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="40" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>${art('crisp', id)}</svg>`,
    // A gauge three-quarters round: the hit rate, with a hot dot where it stands now; the core is the warm cache.
    meter: (id) => `${defs(id)}<circle cx="60" cy="60" r="44" ${S} stroke-opacity=".22" stroke-dasharray="207.3 276.5" transform="rotate(135 60 60)"/>
      <circle cx="60" cy="60" r="44" fill="none" stroke="url(#${id}l)" stroke-width="7" stroke-linecap="round" stroke-dasharray="150 276.5" transform="rotate(135 60 60)"/>
      <circle cx="98.6" cy="38.9" r="7.5" fill="#fff" filter="url(#${id}g)"/>
      <circle cx="60" cy="60" r="13" fill="url(#${id}r)" filter="url(#${id}g)"/>
      <path ${S} d="M60 60 L78 48" stroke-width="5"/>`,
    // HorizonUI's keycap: a sun rising over the horizon line, the sun in the accent light.
    hui: (id) => `${defs(id)}<rect x="5.6" y="5.6" width="108.8" height="108.8" rx="32" fill="#16141f" stroke="currentColor" stroke-opacity=".18" stroke-width="3"/>
      <path d="M31.9 73.1a28.1 28.1 0 0 1 56.2 0z" fill="url(#${id}l)" filter="url(#${id}g)"/>
      <path ${S} d="M24.4 73.1h71.2"/><path ${S} stroke-opacity=".35" d="M39.4 88.1h41.2"/>`,
    // Agent Collective's circuit cube: every panel kept, its lime now the accent.
    collective: (id) => `<svg x="4" y="0" width="112" height="120" viewBox="${PBM.cube.viewBox}">${art('cube', id)}</svg>`,
  };
  const fill = (root) => {
    if (window.HL) HL.paint(root);   // the studio's own mark in [data-mark], from the site kit
    root.querySelectorAll('[data-pmark]').forEach((el) => {
      const id = 'pm' + (n++) + '_';
      el.innerHTML = `<svg viewBox="0 0 120 120" role="img" aria-label="${el.dataset.pmark}">${marks[el.dataset.pmark](id)}</svg>`;
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => fill(document)); else fill(document);
})();
