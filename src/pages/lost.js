import '../lib/site.js';
import { createBlackHole } from '../lib/blackhole.js';

createBlackHole(document.getElementById('bh'), { scale: .6, params: { dist: 12, incl: .34, zoom: 1.2, fade: .55 } });
