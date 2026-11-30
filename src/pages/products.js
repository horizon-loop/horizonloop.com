import { dustRing } from '../lib/site.js';

const phone = matchMedia('(max-width: 760px)').matches;
dustRing(document.getElementById('dust'), phone
  ? { count: 1400, radius: .5, cx: .62, cy: .82, tilt: .3 }
  : { count: 2600, radius: .42, cx: .72, cy: .5, tilt: .3 });
