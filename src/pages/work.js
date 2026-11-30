import '../lib/site.js';
import { createBlackHole } from '../lib/blackhole.js';

const phone = matchMedia('(max-width: 760px)').matches;
createBlackHole(document.getElementById('bh'), {
  scale: .6,
  params: phone ? { dist: 34, incl: .06, zoom: 1.2, yaw: .2, shiftX: .1, shiftY: .22 } : { dist: 34, incl: .06, zoom: 2.1, yaw: .2, shiftX: .55, shiftY: .02 },
});
