/* HorizonLoop black hole: a real-time lensing ray tracer in one WebGL1 fragment shader.
 * Rays bend around a Schwarzschild hole (r_s = 1) with the photon-orbit force -1.5 h^2 r / |r|^5; an accretion disk
 * between r_in and r_out glows violet to white-hot with Doppler beaming, so the lensed far side arcs over the shadow.
 * HLBlackHole(canvas, opts) -> { set(params), frame(), destroy() }; params: dist, incl, yaw, zoom, shiftX, shiftY,
 * fade, glow. Falls back to a CSS gradient when WebGL is missing; one still frame under reduced motion. */
(function () {
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uTime, uDist, uIncl, uYaw, uZoom, uFade, uGlow;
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
  vec3 c = vec3(0.0);
  for (int l = 0; l < 2; l++) {
    float s = l == 0 ? 140.0 : 320.0;
    vec3 g = d * s, cell = floor(g); float h = hash(cell + float(l) * 13.0);
    if (h > 0.985) { vec3 o = vec3(hash(cell + 1.7), hash(cell + 3.1), hash(cell + 5.3));
      float dd = length(fract(g) - o); float b = smoothstep(0.12, 0.0, dd) * (h - 0.985) / 0.015;
      b *= 0.6 + 0.4 * sin(uTime * (1.0 + h * 3.0) + h * 40.0);
      c += b * mix(vec3(0.8, 0.85, 1.0), uC3, 0.3) * (l == 0 ? 1.6 : 0.9); }
  }
  float n = fbm(d.xy * 2.2 + d.z * 1.3);
  c += uC1 * 0.05 * smoothstep(0.45, 0.9, n) + uC0 * 0.10 * n;
  return c;
}
void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y - uShift;
  float ci = cos(uIncl), si = sin(uIncl), cy = cos(uYaw), sy = sin(uYaw);
  vec3 ro = uDist * vec3(-cos(uIncl) * sy, si, -ci * cy);
  vec3 fw = normalize(-ro), rt = normalize(cross(vec3(0, 1, 0), fw)), up = cross(fw, rt);
  vec3 v = normalize(fw * uZoom + uv.x * rt + uv.y * up), p = ro;
  vec3 hv = cross(p, v); float h2 = dot(hv, hv);
  vec3 col = vec3(0.0); float a = 0.0; bool hole = false, esc = false;
  for (int i = 0; i < 220; i++) {
    float r2 = dot(p, p), r = sqrt(r2);
    if (r < 1.0) { hole = true; break; }
    float dt = clamp(0.045 * r, 0.02, 0.9);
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
      if (rr > RIN && rr < ROUT) {
        float x = (rr - RIN) / (ROUT - RIN);
        float ang = atan(hit.z, hit.x) + uTime * 1.8 * pow(rr, -1.5);
        vec2 q = vec2(cos(ang), sin(ang));
        float n = fbm(vec2(rr * 1.3, 0.0) + q * 3.2);
        float m = fbm(q * 7.0 + vec2(rr * 3.1, n * 2.0));
        float rings = 0.72 + 0.28 * sin(rr * 4.3 + n * 9.0) * (0.6 + 0.8 * m);
        vec3 vd = normalize(vec3(-hit.z, 0.0, hit.x));
        float beam = pow(clamp(1.0 + 0.28 * dot(vd, -normalize(v)), 0.5, 1.5), 2.0);
        float heat = pow(1.0 - x, 2.3);
        float I = heat * rings * (0.45 + 0.9 * n * m + 0.3 * m) * beam;
        float edge = smoothstep(0.0, 0.04, x) * smoothstep(1.0, 0.55, x);
        vec3 c = ramp(0.12 + 0.95 * pow(heat, 0.8) * min(beam, 1.25));
        float ad = clamp(I * 1.4, 0.0, 1.0) * edge;
        col += (1.0 - a) * c * I * 1.9 * edge;
        a += (1.0 - a) * ad;
        if (a > 0.98) break;
      }
    }
    p = np;
    if (r > 60.0 && dot(p, v) > 0.0) { esc = true; break; }
  }
  if (esc && a < 1.0) col += (1.0 - a) * sky(normalize(v));
  col = 1.0 - exp(-col * 1.35);
  col = pow(col, vec3(0.92));
  gl_FragColor = vec4(col * uFade, 1.0);
}`;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const PALETTE = ['#2A0B6E', '#5C21D4', '#6E8CFF', '#FFFFFF'];

  window.HLBlackHole = function (canvas, opts = {}) {
    const scale = opts.scale || 0.6;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || opts.still;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: !!opts.preserve });
    const params = Object.assign({ dist: 26, incl: 0.1, yaw: 0, zoom: 1.6, shiftX: 0, shiftY: 0, fade: 1, glow: 1 }, opts.params);
    if (!gl) {
      canvas.style.background = 'radial-gradient(ellipse 40% 8% at 50% 50%, #fff 0, #6E8CFF 30%, #5C21D4 60%, transparent 75%), #05040B';
      return { set(p) { Object.assign(params, p); }, frame() {}, destroy() {} };
    }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ['uRes', 'uTime', 'uDist', 'uIncl', 'uYaw', 'uZoom', 'uFade', 'uGlow', 'uShift', 'uC0', 'uC1', 'uC2', 'uC3']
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
      gl.uniform1f(U.uDist, params.dist); gl.uniform1f(U.uIncl, params.incl); gl.uniform1f(U.uYaw, params.yaw);
      gl.uniform1f(U.uZoom, params.zoom); gl.uniform1f(U.uFade, params.fade); gl.uniform1f(U.uGlow, params.glow);
      gl.uniform2f(U.uShift, params.shiftX, params.shiftY);
      gl.drawArrays(gl.TRIANGLES, 0, 3); drawn = params.fade;
    };
    // Faded out: draw the one black frame, then idle until the hole is visible again.
    const loop = () => { if (visible && !document.hidden && (params.fade > 0.001 || drawn !== 0)) frame(); if (!reduce) raf = requestAnimationFrame(loop); };
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting)); io.observe(canvas);
    if (reduce) frame(); else raf = requestAnimationFrame(loop);
    return {
      set(p) { Object.assign(params, p); if (reduce) frame(); },
      frame,
      destroy() { cancelAnimationFrame(raf); io.disconnect(); },
    };
  };
})();
