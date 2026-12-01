/* HorizonLoop black hole: a real-time lensing ray tracer in one WebGL1 fragment shader.
 * Rays bend around a Schwarzschild hole (r_s = 1) with the photon-orbit force -1.5 h^2 r / |r|^5; an accretion disk
 * between r_in and r_out glows violet to white-hot with Doppler beaming, so the lensed far side arcs over the shadow.
 * createBlackHole(canvas, opts) -> { set(params), frame(), destroy() }; params: dist, incl, yaw (an orbit camera that
 * always looks at the hole), roll, zoom, shiftX, shiftY, fade, glow. Falls back to a CSS gradient when WebGL is
 * missing; one still frame under reduced motion. */
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uTime, uZoom, uFade, uGlow, uRoll;
uniform vec3 uPos, uFw;
uniform vec2 uShift; uniform vec3 uC0, uC1, uC2, uC3;
const float RIN = 2.6, ROUT = 13.0;
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
vec3 ramp(float h){
h = clamp(h, 0.0, 1.0);
if (h < 0.3) return mix(uC0, uC1, h / 0.3);
if (h < 0.65) return mix(uC1, uC2, (h - 0.3) / 0.35);
return mix(uC2, uC3, (h - 0.65) / 0.35);
}
vec3 sky(vec3 d){
// The whole sky drifts slowly and steadily about the vertical axis, so stars glide in straight lines and bend as they
// pass the hole.
float sa = uTime * 0.006, cs = cos(sa), sn = sin(sa);
d = vec3(cs * d.x - sn * d.z, d.y, sn * d.x + cs * d.z);
vec3 c = vec3(0.0);
for (int l = 0; l < 3; l++) {
  float s = l == 0 ? 140.0 : l == 1 ? 260.0 : 420.0, th = l == 2 ? 0.975 : 0.982;
  vec3 g = d * s, cell = floor(g); float h = hash(cell + float(l) * 13.0);
  if (h > th) { vec3 o = vec3(hash(cell + 1.7), hash(cell + 3.1), hash(cell + 5.3));
    float dd = length(fract(g) - o); float b = smoothstep(0.12, 0.0, dd) * (h - th) / (1.0 - th);
    b *= 0.6 + 0.4 * sin(uTime * (1.0 + h * 3.0) + h * 40.0);
    c += b * mix(vec3(0.8, 0.85, 1.0), uC3, 0.3) * (l == 0 ? 1.6 : l == 1 ? 0.9 : 0.55); }
}
float n = fbm(d.xy * 2.2 + d.z * 1.3);
c += uC1 * 0.05 * smoothstep(0.45, 0.9, n) + uC0 * 0.10 * n;
return c;
}
// Disk texture at radius rr, angle phi, after spinning for tt seconds: inner radii turn faster (Keplerian).
float diskTex(float rr, float phi, float tt){
  float ang = phi + tt * 1.8 * pow(rr, -1.5);
  vec2 q = vec2(cos(ang), sin(ang));
  float n = fbm(vec2(rr * 1.3, 0.0) + q * 3.2);
  float m = fbm(q * 7.0 + vec2(rr * 3.1, n * 2.0));
  float rings = 0.72 + 0.28 * sin(rr * 4.3 + n * 9.0) * (0.6 + 0.8 * m);
  return rings * (0.45 + 0.9 * n * m + 0.3 * m);
}
void main(){
vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y - uShift;
// Roll the view about the hole's centre: positive uRoll turns the image counter-clockwise.
uv = mat2(cos(uRoll), -sin(uRoll), sin(uRoll), cos(uRoll)) * uv;
vec3 ro = uPos;
vec3 fw = uFw, rt = normalize(cross(vec3(0, 1, 0), fw)), up = cross(fw, rt);
vec3 v = normalize(fw * uZoom + uv.x * rt + uv.y * up), p = ro;
vec3 hv = cross(p, v); float h2 = dot(hv, hv), b = sqrt(h2);
// Rays within a hair of the critical impact parameter (b = 3√3/2 ≈ 2.598 for r_s = 1) orbit the photon sphere and then
// hit the disk at near-random spots, which shows as a dotted ring. Hits after a ray's closest approach fade out there
// (hits on the way in, such as the disk passing in front of the shadow, always count).
float nearRing = smoothstep(0.006, 0.09, abs(b - 2.598));
vec3 col = vec3(0.0); float a = 0.0; bool hole = false, esc = false; int orbits = 0;
for (int i = 0; i < 300; i++) {
  float r2 = dot(p, p), r = sqrt(r2);
  if (r < 1.0) { hole = true; break; }
  // Small steps near the photon sphere keep grazing rays on their true paths instead of scattering into speckle.
  float dt = clamp((r < 3.0 ? 0.02 : 0.045) * r, 0.01, 0.9);
  v += -1.5 * h2 * p / (r2 * r2 * r) * dt;
  vec3 np = p + v * dt;
  // Thin glow hugging the disk plane: the volumetric haze around the disk.
  float rr0 = length(p.xz);
  if (rr0 > RIN * 0.9 && rr0 < ROUT * 1.4) {
    float k = exp(-abs(p.y) * 3.0) * smoothstep(ROUT * 1.4, RIN, rr0);
    col += (1.0 - a) * ramp(0.35 + 0.4 * (RIN / rr0)) * k * dt * 0.035 * uGlow;
  }
  if (p.y * np.y < 0.0) {
    vec3 hit = mix(p, np, p.y / (p.y - np.y));
    float rr = length(hit.xz);
    // Rays near the critical impact parameter loop the hole and hit the disk again and again; those higher-order
    // images are thinner than a pixel and break into dots. Keep the direct image and the first lensed one only.
    if (rr > RIN && rr < ROUT && orbits < 2) {
      float wHit = dot(p, v) < 0.0 ? 1.0 : nearRing;
      orbits++;
      float x = (rr - RIN) / (ROUT - RIN);
      // Differential rotation winds the texture tighter every second, until it aliases into moiré. Two copies,
      // each spinning for at most SPIN seconds and cross-faded half a period apart, keep the shear bounded.
      const float SPIN = 8.0;
      float phi = atan(hit.z, hit.x), f1 = fract(uTime / SPIN), f2 = fract(uTime / SPIN + 0.5);
      float w1 = 1.0 - abs(2.0 * f1 - 1.0);
      float tex = w1 * diskTex(rr, phi, f1 * SPIN) + (1.0 - w1) * diskTex(rr, phi + 2.1, f2 * SPIN);
      vec3 vd = normalize(vec3(-hit.z, 0.0, hit.x));
      float beam = pow(clamp(1.0 + 0.28 * dot(vd, -normalize(v)), 0.5, 1.5), 2.0);
      float heat = pow(1.0 - x, 2.3);
      float I = heat * tex * beam;
      float edge = smoothstep(0.0, 0.04, x) * smoothstep(1.0, 0.55, x);
      vec3 c = ramp(0.12 + 0.95 * pow(heat, 0.8) * min(beam, 1.25));
      float ad = clamp(I * 1.4, 0.0, 1.0) * edge * wHit;
      col += (1.0 - a) * c * I * 1.9 * edge * wHit;
      a += (1.0 - a) * ad;
      if (a > 0.98) break;
    }
  }
  p = np;
  if (r > 60.0 && dot(p, v) > 0.0) { esc = true; break; }
}
// Starlight right at the shadow's edge is lensed into noise, so it fades there.
if (esc && a < 1.0) col += (1.0 - a) * sky(normalize(v)) * smoothstep(0.08, 0.5, b - 2.598);
col = 1.0 - exp(-col * 1.35);
col = pow(col, vec3(0.92));
gl_FragColor = vec4(col * uFade, 1.0);
}`;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const PALETTE = ['#2A0B6E', '#5C21D4', '#6E8CFF', '#FFFFFF'];

export function createBlackHole(canvas, opts = {}) {
  const scale = opts.scale || 0.6;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || opts.still;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: !!opts.preserve });
  const params = Object.assign({ dist: 26, incl: 0.1, yaw: 0, roll: 0, zoom: 1.6, shiftX: 0, shiftY: 0, fade: 1, glow: 1 }, opts.params);
  if (!gl) {
    canvas.style.background = 'radial-gradient(ellipse 40% 8% at 50% 50%, #fff 0, #6E8CFF 30%, #5C21D4 60%, transparent 75%), #05040B';
    return { set(p) { Object.assign(params, p); }, frame() {}, destroy() {}, shadow: () => null };
  }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['uRes', 'uTime', 'uPos', 'uFw', 'uRoll', 'uZoom', 'uFade', 'uGlow', 'uShift', 'uC0', 'uC1', 'uC2', 'uC3']
    .forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));
  // The disk takes the page's light tokens (--c0 … --c3) when set, so a theme re-colours it.
  const css = getComputedStyle(document.documentElement);
  const palette = opts.palette || PALETTE.map((d, i) => { const v = css.getPropertyValue('--c' + i).trim(); return /^#[0-9a-f]{6}$/i.test(v) ? v : d; });
  palette.forEach((c, i) => gl.uniform3fv(U['uC' + i], hex(c)));
  let raf = 0, t0 = performance.now(), visible = true, drawn = -1;
  const resize = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth * scale * Math.min(devicePixelRatio || 1, 2)));
    const h = Math.max(1, Math.round(canvas.clientHeight * scale * Math.min(devicePixelRatio || 1, 2)));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); drawn = -1; }
  };
  const frame = () => {
    resize();
    const t = reduce ? 4 : (performance.now() - t0) / 1000 + (opts.t0 || 0);
    gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform1f(U.uTime, t);
    const { dist, incl, yaw } = params;
    const pos = [-dist * Math.cos(incl) * Math.sin(yaw), dist * Math.sin(incl), -dist * Math.cos(incl) * Math.cos(yaw)];
    const fw = pos.map((x) => -x / dist);
    gl.uniform3fv(U.uPos, pos); gl.uniform3fv(U.uFw, fw);
    gl.uniform1f(U.uZoom, params.zoom); gl.uniform1f(U.uFade, params.fade); gl.uniform1f(U.uGlow, params.glow);
    gl.uniform2f(U.uShift, params.shiftX, params.shiftY); gl.uniform1f(U.uRoll, params.roll);
    gl.drawArrays(gl.TRIANGLES, 0, 3); drawn = params.fade;
  };
  // Faded out: draw the one black frame, then idle until the hole is visible again.
  const loop = () => { if (visible && !document.hidden && (params.fade > 0.001 || drawn !== 0)) frame(); if (!reduce) raf = requestAnimationFrame(loop); };
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting)); io.observe(canvas);
  if (reduce) frame(); else raf = requestAnimationFrame(loop);
  return {
    set(p) { Object.assign(params, p); if (reduce) frame(); },
    frame,
    // The shadow's outline on screen, in CSS px of the canvas: a ray leaves the camera at angle θ to the view axis
    // with impact parameter b = dist·sin θ and falls in below b = 3√3/2; on screen |uv| = zoom·tan θ, in canvas heights.
    shadow() {
      const w = canvas.clientWidth, h = canvas.clientHeight, s = Math.min(.999, 2.598 / params.dist);
      return { x: w / 2 + params.shiftX * h, y: h / 2 - params.shiftY * h, r: params.zoom * Math.tan(Math.asin(s)) * h };
    },
    destroy() { cancelAnimationFrame(raf); io.disconnect(); },
  };
}
