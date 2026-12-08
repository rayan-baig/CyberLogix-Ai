/* The front page's signature object (3.70.0): a glass fridge with a live
 * temperature ring, frost in the air around it, and a sensor pulse that
 * travels to the phone beside it, where the real Today screen is shown.
 *
 * Hand-written WebGL 1, no library: the whole scene is built here from
 * code (rounded boxes, a ring drawn by a shader, points for the frost and
 * the pulse), so there is no model file and no licence to record.
 *
 * Loaded lazily by kryo-stage.js, only once the first paint is done and
 * the hero is near the screen, and never for reduced motion, Save-Data or
 * a small device: those keep the still picture (static/gx/kryo-poster-*),
 * which is this scene rendered once. The canvas is decorative
 * (aria-hidden); the words around it carry the meaning.
 *
 * One moment on load, about three seconds: the temperature rises, the ring
 * turns amber, the pulse reaches the phone and it buzzes, "I'm on it" is
 * tapped, and the ring goes back to green. Then it idles: a slow float,
 * frost drifting, a heartbeat from the sensor. Paused off screen and in a
 * hidden tab; let go of on leaving the page.
 */

const COLD = [0.36, 0.75, 1.0];
const RIM2 = [0.55, 0.42, 0.94];
const GREEN = [0.33, 0.86, 0.56];
const AMBER = [1.0, 0.50, 0.17];
const FROST = [0.80, 0.92, 1.0];

const LIMIT = 41;          // the ring's limit mark, °F
const T_LOW = 32, T_HIGH = 50;
const START = 38.1, PEAK = 46.5;

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/* ---- a few 4x4 matrices, column-major as WebGL wants them ---- */
function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function lookAt(eye, target) {
  const z = norm(sub(eye, target)), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
  return {
    m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
      -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]),
    x, y, z,
  };
}
function multiply(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
function model(tx, ty, tz, yaw, mirror) {
  const c = Math.cos(yaw), s = Math.sin(yaw), m = mirror ? -1 : 1;
  return new Float32Array([c, 0, -s, 0, 0, m, 0, 0, s, 0, c, 0, tx, ty * m, tz, 1]);
}
function apply(m, p) {
  return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
    m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
    m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
}

/* ---- shaders ---- */
const GLASS_VS = `
attribute vec3 aPos; attribute vec3 aNor;
uniform mat4 uVP; uniform mat4 uM; uniform vec3 uOff;
varying vec3 vN; varying vec3 vW; varying vec3 vL;
void main() {
  vL = aPos;
  vec4 w = uM * vec4(aPos + uOff, 1.0);
  vW = w.xyz;
  vN = mat3(uM) * aNor;
  gl_Position = uVP * w;
}`;
const GLASS_FS = `
precision mediump float;
varying vec3 vN; varying vec3 vW; varying vec3 vL;
uniform vec3 uCam; uniform vec3 uTint; uniform vec3 uRim; uniform vec3 uRim2; uniform vec3 uHalf;
uniform float uAlpha; uniform float uEdge; uniform float uFade; uniform float uGain; uniform vec3 uWall;
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(uCam - vW);
  float ndv = abs(dot(N, V));
  float fres = pow(1.0 - ndv, 2.4);
  vec3 L = normalize(vec3(-0.55, 0.55, 0.85));
  float spec = pow(max(dot(N, normalize(L + V)), 0.0), 140.0) * (1.0 - 0.75 * max(N.y, 0.0));
  float back = pow(max(dot(N, normalize(vec3(0.9, 0.25, -0.5))), 0.0), 2.0) * fres;
  vec3 e = abs(vL) / uHalf;
  float mx = max(e.x, max(e.y, e.z)), mn = min(e.x, min(e.y, e.z));
  float edge = smoothstep(1.0 - uEdge, 1.0, e.x + e.y + e.z - mx - mn);
  float sky = 0.5 + 0.5 * N.y;
  vec3 col = uTint * (0.16 + 0.30 * fres + 0.10 * sky)
           + uRim * (fres * 0.85 + edge * 0.95)
           + uRim2 * back * 0.8
           + vec3(1.0) * spec * 0.9;
  float a = clamp(uAlpha + fres * 0.40 + edge * 0.55 + spec * 0.6, 0.0, 1.0);
  col += uWall * (0.55 - 0.25 * vL.y / uHalf.y) * (0.5 + 0.5 * ndv);
  col *= uGain;
  if (uFade > 0.5) { float f = smoothstep(-0.85, 0.0, vW.y) * 0.20; col *= f; a *= f; }
  gl_FragColor = vec4(col * a, a * 0.85);
}`;
const QUAD_VS = `
attribute vec2 aUV;
uniform mat4 uVP; uniform mat4 uM; uniform vec3 uCenter; uniform vec2 uSize; uniform float uFloor;
varying vec2 vUV; varying vec3 vW;
void main() {
  vUV = aUV;
  vec3 p = uFloor > 0.5 ? vec3(aUV.x * uSize.x, 0.0, aUV.y * uSize.y) + uCenter
                        : vec3(aUV * uSize, 0.0) + uCenter;
  vec4 w = uFloor > 0.5 ? vec4(p, 1.0) : uM * vec4(p, 1.0);
  vW = w.xyz;
  gl_Position = uVP * w;
}`;
const RING_FS = `
precision mediump float;
varying vec2 vUV;
uniform float uFill; uniform float uLimit; uniform vec3 uCol; uniform float uAlpha; uniform float uTime;
uniform sampler2D uText;
const float R = 0.74;
vec2 at(float u) { float a = u * 5.23599 - 2.61799; return vec2(sin(a), cos(a)); }
void main() {
  vec2 p = vUV;
  float d = length(p);
  float u = (atan(p.x, p.y) + 2.61799) / 5.23599;
  float inArc = step(0.0, u) * step(u, 1.0);
  float off = abs(d - R);
  float band = 1.0 - smoothstep(0.040, 0.056, off);
  float filled = inArc * (1.0 - smoothstep(uFill - 0.003, uFill + 0.003, u));
  vec3 col = vec3(0.0); float a = 0.0;
  // the track, the filled arc and its glow
  col += vec3(0.55, 0.70, 0.95) * band * inArc * 0.16; a += band * inArc * 0.16;
  col += uCol * band * filled * 0.95; a += band * filled * 0.95;
  float glow = exp(-off * 18.0) * filled * 0.40;
  col += uCol * glow; a += glow * 0.45;
  // a tick for every degree, brighter under the fill
  float r2 = R - 0.13;
  float tk = abs(fract(u * 18.0 + 0.5) - 0.5) / 18.0 * 5.236 * r2;
  float tick = inArc * (1.0 - smoothstep(0.004, 0.009, tk)) * (1.0 - smoothstep(0.022, 0.03, abs(d - r2)));
  float lit = 1.0 - smoothstep(uFill - 0.01, uFill + 0.01, u);
  col += mix(vec3(0.35, 0.45, 0.6), uCol, lit) * tick * 0.8; a += tick * 0.5;
  // the head of the arc
  float head = exp(-length(p - at(uFill) * R) * 20.0);
  col += (uCol * 0.6 + vec3(0.4)) * head; a += head * 0.6;
  // the limit, a small amber mark outside the ring
  float lim = 1.0 - smoothstep(0.022, 0.034, length(p - at(uLimit) * (R + 0.115)));
  col += vec3(0.95, 0.70, 0.25) * lim; a += lim * 0.9;
  // the glass disc behind the number
  float disc = (1.0 - smoothstep(R - 0.20, R - 0.18, d)) * (0.30 + 0.10 * (1.0 - d));
  col += mix(vec3(0.03, 0.06, 0.11), uCol * 0.18, 0.35) * disc; a += disc;
  // the number
  vec2 tuv = vec2(p.x / 0.84 + 0.5, 0.5 - p.y / 0.42);
  if (tuv.x > 0.0 && tuv.x < 1.0 && tuv.y > 0.0 && tuv.y < 1.0) {
    vec4 t = texture2D(uText, tuv);
    col += t.rgb; a += t.a;
  }
  a = clamp(a, 0.0, 1.0) * uAlpha;
  gl_FragColor = vec4(col * uAlpha, a);
}`;
const FLOOR_FS = `
precision mediump float;
varying vec2 vUV; varying vec3 vW;
uniform vec3 uCol; uniform vec3 uCol2; uniform float uTime;
void main() {
  vec2 p = vUV * vec2(0.77, 1.07);
  float d = length(p);
  float pool = exp(-d * d * 3.2) * 0.55;
  float pad = (1.0 - smoothstep(0.0, 0.012, abs(d - 0.46))) * 0.45;
  float pad2 = (1.0 - smoothstep(0.0, 0.008, abs(d - 0.56))) * 0.18;
  float sweep = pow(max(0.0, cos(atan(p.y, p.x) - uTime * 0.6)), 24.0) * pad * 1.4;
  vec2 g = abs(fract(vW.xz * 4.0) - 0.5);
  float grid = (1.0 - smoothstep(0.0, 0.03, min(g.x, g.y))) * exp(-d * 2.4) * 0.10;
  float fade = 1.0 - smoothstep(0.55, 1.0, d);
  vec3 col = uCol * (pool + pad + pad2 + grid) + uCol2 * sweep;
  float a = (pool * 0.6 + pad + pad2 + grid + sweep) * fade;
  gl_FragColor = vec4(col * fade, a * 0.8);
}`;
const FROST_VS = `
attribute vec4 aSeed;
uniform mat4 uV; uniform mat4 uP; uniform float uTime; uniform float uScale; uniform float uWarm; uniform vec3 uCenter;
varying float vA;
void main() {
  float fall = fract(aSeed.y - uTime * 0.03 * (0.5 + aSeed.w));
  float y = fall * 2.7 - 0.25;
  float ph = aSeed.y * 40.0;
  vec3 p = vec3(aSeed.x + sin(uTime * 0.35 + ph) * 0.07, y, aSeed.z + cos(uTime * 0.27 + ph) * 0.07) + uCenter;
  vec4 v = uV * vec4(p, 1.0);
  gl_Position = uP * v;
  gl_PointSize = uScale * (0.5 + aSeed.w * aSeed.w * 2.2) / -v.z;
  float life = smoothstep(0.0, 0.18, fall) * (1.0 - smoothstep(0.78, 1.0, fall));
  float tw = 0.75 + 0.25 * sin(uTime * 2.0 + ph);
  vA = life * tw * (0.35 + 0.65 * (1.0 - aSeed.w * 0.6)) * (1.0 - uWarm * 0.8);
}`;
const FROST_FS = `
precision mediump float;
varying float vA; uniform vec3 uCol;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d); a *= a * vA;
  gl_FragColor = vec4(uCol * a, a * 0.7);
}`;
const PULSE_VS = `
attribute float aT;
uniform mat4 uVP; uniform vec3 uP0; uniform vec3 uP1; uniform vec3 uP2;
uniform float uHead; uniform float uTrail; uniform float uSize; uniform float uDpr;
varying float vA;
void main() {
  float t = aT; float s = 1.0 - t;
  vec3 p = s * s * uP0 + 2.0 * s * t * uP1 + t * t * uP2;
  gl_Position = uVP * vec4(p, 1.0);
  float behind = uHead - t;
  float trail = step(0.0, behind) * (1.0 - smoothstep(0.0, uTrail, behind));
  float isHead = 1.0 - smoothstep(0.0, 0.03, abs(behind));
  vA = max(trail * 0.9, 0.16 * step(t, uHead + 0.0001));
  gl_PointSize = uDpr * (uSize * (1.0 + 3.2 * isHead) * (0.35 + 0.65 * trail) + 2.0);
}`;
const PULSE_FS = `
precision mediump float;
varying float vA; uniform vec3 uCol; uniform float uRing; uniform float uAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = uRing > 0.5 ? (1.0 - smoothstep(0.0, 0.14, abs(d - 0.82))) * (1.0 - d * 0.3)
                        : pow(smoothstep(1.0, 0.0, d), 1.6);
  a *= vA * uAlpha;
  gl_FragColor = vec4((uCol + vec3(0.25) * (1.0 - d)) * a, a);
}`;

/* ---- geometry ---- */
function roundedBox(hx, hy, hz, r, n) {
  const pos = [], nor = [], idx = [];
  const h = [hx, hy, hz], inner = h.map((v) => Math.max(v - r, 0));
  const faces = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]];
  for (const [a, b, c, s] of faces) {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const cube = [0, 0, 0];
      cube[a] = (i / n) * 2 - 1; cube[b] = (j / n) * 2 - 1; cube[c] = s;
      const q = [0, 0, 0], v = [0, 0, 0];
      for (let k = 0; k < 3; k++) {
        const pk = cube[k] * h[k];
        q[k] = Math.max(-inner[k], Math.min(inner[k], pk));
        v[k] = pk - q[k];
      }
      const nn = norm(v[0] || v[1] || v[2] ? v : [0, 0, s]);
      pos.push(q[0] + nn[0] * r, q[1] + nn[1] * r, q[2] + nn[2] * r);
      nor.push(nn[0], nn[1], nn[2]);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const k = base + i * (n + 1) + j;
      if (s > 0) idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
      else idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
    }
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint16Array(idx), half: h };
}

function frostSeeds(count) {
  const out = new Float32Array(count * 4);
  let s = 7;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < count; i++) {
    const near = i < count * 0.72;
    const ang = rnd() * Math.PI * 2;
    const rad = near ? 0.5 + rnd() * 0.45 : 0.9 + rnd() * 1.1;
    out[i * 4] = Math.cos(ang) * rad;
    out[i * 4 + 1] = rnd();
    out[i * 4 + 2] = Math.sin(ang) * rad * 0.8 + (near ? 0 : 0.35);
    out[i * 4 + 3] = near ? rnd() * 0.7 : 0.4 + rnd() * 0.6;
  }
  return out;
}

/* What is inside the fridge, in its own coordinates: [hx, hy, hz, r, x, y, z, kind]. */
const BODY = [0.5, 0.93, 0.42, 0.065, 0, 0.98, 0];
const PARTS = [
  [0.44, 0.011, 0.35, 0.008, 0, 0.42, -0.02, "shelf"],
  [0.44, 0.011, 0.35, 0.008, 0, 0.74, -0.02, "shelf"],
  [0.44, 0.011, 0.35, 0.008, 0, 1.06, -0.02, "shelf"],
  [0.44, 0.011, 0.35, 0.008, 0, 1.60, -0.02, "shelf"],
  [0.12, 0.085, 0.10, 0.02, -0.22, 0.52, 0.0, "box", 0],
  [0.07, 0.13, 0.07, 0.03, 0.04, 0.56, -0.06, "box", 2],
  [0.15, 0.075, 0.12, 0.02, 0.24, 0.82, 0.02, "box", 1],
  [0.10, 0.11, 0.10, 0.02, -0.25, 0.86, -0.06, "box", 2],
  [0.18, 0.065, 0.14, 0.02, -0.10, 1.13, 0.0, "box", 0],
  [0.045, 0.13, 0.045, 0.044, 0.24, 1.20, -0.10, "box", 1],
  [0.045, 0.13, 0.045, 0.044, 0.34, 1.20, -0.04, "box", 1],
  [0.14, 0.08, 0.12, 0.02, -0.20, 1.69, 0.0, "box", 0],
  [0.12, 0.10, 0.10, 0.02, 0.17, 1.71, -0.02, "box", 2],
  [0.05, 0.05, 0.018, 0.018, 0.34, 1.30, -0.39, "sensor"],
  [0.49, 0.006, 0.012, 0.004, 0, 1.38, 0.425, "seam"],
  [0.40, 0.008, 0.012, 0.006, 0, 1.84, 0.30, "seam"],
  [0.018, 0.15, 0.026, 0.016, 0.40, 1.62, 0.46, "handle"],
  [0.018, 0.26, 0.026, 0.016, 0.40, 1.02, 0.46, "handle"],
];
const SENSOR = [0.34, 1.30, -0.37];
const RING_AT = [0, 0.98, 0.50];
const RING_HALF = 0.40;

export function start(stage, options) {
  const opts = options || {};
  const box = stage.querySelector(".kryo-box") || stage;
  const phone = stage.querySelector(".kryo-phone");
  // A software renderer (no graphics chip, or one the browser has turned
  // off) draws every pixel on the processor: there the scene is drawn at
  // one pixel per CSS pixel and without multisampling, which is most of
  // its cost.
  function context(antialias) {
    const c = document.createElement("canvas");
    c.className = "kryo-canvas";
    c.setAttribute("aria-hidden", "true");
    return { c, gl: c.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias,
      powerPreference: "high-performance" }) };
  }
  let made = context(true);
  if (!made.gl) return null;
  const info = made.gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = info ? String(made.gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  const software = /swiftshader|llvmpipe|software|basic render/i.test(renderer);
  if (software) {
    const lose = made.gl.getExtension("WEBGL_lose_context");
    if (lose) lose.loseContext();
    made = context(false);
    if (!made.gl) return null;
  }
  const canvas = made.c, gl = made.gl;
  const poster = box.querySelector(".kryo-poster");
  if (poster && poster.nextSibling) box.insertBefore(canvas, poster.nextSibling);
  else box.appendChild(canvas);

  /* -- programs -- */
  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
    const u = {}, a = {};
    const nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < nu; i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < na; i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); }
    return { p, u, a };
  }
  let glass, ring, floor, frost, pulse;
  try {
    glass = program(GLASS_VS, GLASS_FS);
    ring = program(QUAD_VS, RING_FS);
    floor = program(QUAD_VS, FLOOR_FS);
    frost = program(FROST_VS, FROST_FS);
    pulse = program(PULSE_VS, PULSE_FS);
  } catch (err) {
    canvas.remove();
    return null;
  }
  const buffer = (data, target) => {
    const b = gl.createBuffer();
    gl.bindBuffer(target || gl.ARRAY_BUFFER, b);
    gl.bufferData(target || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  };
  function mesh(spec) {
    const g = roundedBox(spec[0], spec[1], spec[2], spec[3], spec[3] > 0.03 ? 8 : 4);
    return { pos: buffer(g.pos), nor: buffer(g.nor), idx: buffer(g.idx, gl.ELEMENT_ARRAY_BUFFER),
      count: g.idx.length, half: g.half, off: [spec[4], spec[5], spec[6]], kind: spec[7] || "body",
      hue: spec[8] || 0 };
  }
  const body = mesh(BODY);
  const parts = PARTS.map(mesh);
  const quad = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  const FROST_N = 420;
  const frostBuf = buffer(frostSeeds(FROST_N));
  const PULSE_N = 90;
  const pulseBuf = buffer(new Float32Array(Array.from({ length: PULSE_N }, (_, i) => i / (PULSE_N - 1))));
  const oneBuf = buffer(new Float32Array([0]));

  /* -- the number in the ring, drawn on a 2D canvas and uploaded when it changes -- */
  const text = document.createElement("canvas");
  text.width = 512; text.height = 256;
  const tx = text.getContext("2d");
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const family = (getComputedStyle(document.body).getPropertyValue("--display") || "").trim()
    || "system-ui, sans-serif";
  const mono = (getComputedStyle(document.body).getPropertyValue("--mono") || "").trim() || "monospace";
  let shownText = "";
  function drawNumber(value, warm) {
    const label = value.toFixed(1);
    const key = label + (warm > 0.5 ? "w" : "c");
    if (key === shownText) return;
    shownText = key;
    tx.clearRect(0, 0, 512, 256);
    tx.textAlign = "center"; tx.textBaseline = "middle";
    tx.fillStyle = "#EAF2FF";
    tx.shadowColor = warm > 0.5 ? "rgba(240,170,60,.55)" : "rgba(90,200,255,.45)";
    tx.shadowBlur = 18;
    tx.font = `400 140px ${family}`;
    const w = tx.measureText(label).width;
    tx.fillText(label, 256 - 22, 118);
    tx.font = `400 46px ${family}`;
    tx.textAlign = "left";
    tx.fillText("°F", 256 - 22 + w / 2 + 6, 86);
    tx.textAlign = "center";
    tx.shadowBlur = 0;
    tx.font = `600 34px ${mono}`;
    tx.fillStyle = warm > 0.5 ? "rgba(244,190,90,.95)" : "rgba(140,220,180,.95)";
    tx.fillText(warm > 0.5 ? "TOO WARM" : "IN RANGE", 256, 214);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, text);
  }

  /* -- size -- */
  const phoneLike = matchMedia("(pointer: coarse)").matches || innerWidth < 720;
  const maxDpr = software ? 1 : phoneLike ? 1.5 : 2;
  let quality = 1, W = 1, H = 1, dpr = 1;
  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.max(1, Math.min(devicePixelRatio || 1, maxDpr) * quality);
    W = Math.max(1, Math.round(r.width * dpr)); H = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  }
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => { resize(); if (!running) draw(state(clock)); }) : null;
  if (ro) ro.observe(canvas);

  /* -- the pointer, a few degrees of parallax -- */
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  function onPointer(e) {
    if (e.pointerType === "touch") return;
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
  }
  addEventListener("pointermove", onPointer, { passive: true });

  /* -- the moment, then the idle -- */
  const M = { rise: [0.0, 0.95], out: [0.8, 1.3], buzz: 1.3, tap: 1.8, ack: 1.9, back: [2.0, 2.95], ret: [1.9, 2.3] };
  const fired = {};
  let idleTemp = 38.2, idleFrom = 38.2, idleTo = 38.2, idleAt = 0;
  function state(t) {
    let temp;
    if (t < M.rise[1]) temp = START + (PEAK - START) * easeInOut(clamp01((t - M.rise[0]) / (M.rise[1] - M.rise[0])));
    else if (t < M.back[0]) temp = PEAK;
    else if (t < M.back[1]) temp = PEAK + (idleTemp - PEAK) * easeInOut((t - M.back[0]) / (M.back[1] - M.back[0]));
    else {
      // live: the reading drifts a tenth or two, every few seconds
      if (t - idleAt > 3.4) {
        idleFrom = idleTo; idleAt = t;
        idleTo = Math.round((38.0 + ((Math.sin(t * 12.9898) * 43758.5453) % 1 + 1) % 1 * 0.5) * 10) / 10;
      }
      temp = idleFrom + (idleTo - idleFrom) * smooth(0, 1.2, t - idleAt);
    }
    const out = clamp01((t - M.out[0]) / (M.out[1] - M.out[0]));
    const ret = clamp01((t - M.ret[0]) / (M.ret[1] - M.ret[0]));
    return { t, temp, warm: smooth(40.2, 42.4, temp), out: t >= M.out[0] && t < M.out[1] + 0.35 ? out : -1,
      ret: t >= M.ret[0] && t < M.ret[1] + 0.3 ? ret : -1, arrive: t - M.out[1] };
  }
  function cue(t) {
    if (opts.still) return;
    const once = (k, at, fn) => { if (!fired[k] && t >= at) { fired[k] = true; fn(); } };
    once("buzz", M.buzz, () => { stage.classList.add("is-buzz"); setTimeout(() => stage.classList.remove("is-buzz"), 650); });
    once("tap", M.tap, () => stage.classList.add("is-tap"));
    once("ack", M.ack, () => stage.classList.add("is-ack"));
  }

  /* -- one frame -- */
  function draw(s) {
    const t = s.t;
    pointer.sx += (pointer.x - pointer.sx) * 0.05;
    pointer.sy += (pointer.y - pointer.sy) * 0.05;
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const aspect = W / H;
    const fov = 0.52, tn = Math.tan(fov / 2);
    const fx = aspect > 1.15 ? -0.62 : -0.42;
    const dist = Math.max(1.32 / tn, 1.18 / (tn * aspect));
    const yaw = 0.24 + pointer.sx * 0.07;
    const pitch = 0.25 + pointer.sy * 0.04;
    const target = [fx + 0.42, 0.92, 0];
    const eye = [target[0] + Math.sin(yaw) * Math.cos(pitch) * dist, target[1] + Math.sin(pitch) * dist,
      Math.cos(yaw) * Math.cos(pitch) * dist];
    const view = lookAt(eye, target);
    const proj = perspective(fov, aspect, 0.1, 30);
    const vp = multiply(proj, view.m);
    const float = Math.sin(t * Math.PI * 2 / 7) * 0.022;
    const sway = Math.sin(t * Math.PI * 2 / 11) * 0.09 - 0.05;
    const fridge = model(fx, float, 0, sway, false);
    const mirror = model(fx, float, 0, sway, true);
    const warm = s.warm;
    const rim = mix(COLD, AMBER, warm * 0.38);
    const inner = mix([0.30, 0.62, 0.95], [0.95, 0.55, 0.28], warm * 0.55);

    // the floor: a pool of light, a pad and a sweep
    gl.useProgram(floor.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(floor.a.aUV);
    gl.vertexAttribPointer(floor.a.aUV, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(floor.u.uVP, false, vp);
    gl.uniformMatrix4fv(floor.u.uM, false, fridge);
    gl.uniform3fv(floor.u.uCenter, [fx, 0, 0]);
    gl.uniform2fv(floor.u.uSize, [1.15, 0.95]);
    gl.uniform1f(floor.u.uFloor, 1);
    gl.uniform3fv(floor.u.uCol, mix([0.20, 0.55, 0.95], [0.95, 0.60, 0.25], warm * 0.8));
    gl.uniform3fv(floor.u.uCol2, mix(GREEN, AMBER, warm));
    gl.uniform1f(floor.u.uTime, t);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disableVertexAttribArray(floor.a.aUV);

    // glass: the reflection, then back faces, the contents, the front faces
    gl.useProgram(glass.p);
    gl.enableVertexAttribArray(glass.a.aPos);
    gl.enableVertexAttribArray(glass.a.aNor);
    gl.uniformMatrix4fv(glass.u.uVP, false, vp);
    gl.uniform3fv(glass.u.uCam, eye);
    gl.uniform3fv(glass.u.uRim2, RIM2);
    gl.enable(gl.CULL_FACE);
    function drawMesh(m, matrix, look) {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.pos);
      gl.vertexAttribPointer(glass.a.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.nor);
      gl.vertexAttribPointer(glass.a.aNor, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.idx);
      gl.uniformMatrix4fv(glass.u.uM, false, matrix);
      gl.uniform3fv(glass.u.uOff, m.off);
      gl.uniform3fv(glass.u.uHalf, m.half);
      gl.uniform3fv(glass.u.uTint, look.tint);
      gl.uniform3fv(glass.u.uRim, look.rim);
      gl.uniform1f(glass.u.uAlpha, look.alpha);
      gl.uniform1f(glass.u.uEdge, look.edge);
      gl.uniform1f(glass.u.uGain, look.gain || 1);
      gl.uniform3fv(glass.u.uWall, look.wall || [0, 0, 0]);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    }
    const sensorGlow = 0.6 + 0.4 * Math.sin(t * 3.0);
    const looks = {
      body: { tint: [0.30, 0.50, 0.80], rim, alpha: 0.035, edge: 0.035 },
      shelf: { tint: inner, rim: mix(rim, [1, 1, 1], 0.2), alpha: 0.10, edge: 0.10, gain: 0.9 },
      box: { tint: inner, rim: mix(inner, [1, 1, 1], 0.25), alpha: 0.05, edge: 0.10, gain: 1.0 },
      box1: { tint: mix([0.45, 0.85, 0.80], AMBER, warm * 0.6), rim: mix([0.55, 0.95, 0.85], AMBER, warm * 0.6), alpha: 0.05, edge: 0.10 },
      box2: { tint: mix([0.62, 0.52, 0.98], AMBER, warm * 0.5), rim: mix([0.72, 0.62, 1.0], AMBER, warm * 0.5), alpha: 0.05, edge: 0.10 },
      sensor: { tint: mix(GREEN, AMBER, warm), rim: mix(GREEN, AMBER, warm), alpha: 0.5, edge: 0.3, gain: 1.2 + sensorGlow * 0.3 },
      seam: { tint: rim, rim, alpha: 0.35, edge: 0.4 },
      handle: { tint: [0.75, 0.85, 1.0], rim: [0.85, 0.92, 1.0], alpha: 0.30, edge: 0.3, gain: 1.1 },
    };
    // the reflection on the floor, faint and fading downwards
    gl.uniform1f(glass.u.uFade, 1);
    gl.frontFace(gl.CW); gl.cullFace(gl.BACK);
    drawMesh(body, mirror, looks.body);
    for (const m of parts) if (m.kind === "box" || m.kind === "shelf") drawMesh(m, mirror, looks[m.kind + (m.hue ? m.hue : "")]);
    gl.frontFace(gl.CCW);
    gl.uniform1f(glass.u.uFade, 0);
    gl.cullFace(gl.FRONT);
    drawMesh(body, fridge, { ...looks.body, wall: inner.map((v) => v * 0.16) });
    gl.cullFace(gl.BACK);
    for (const m of parts) if (m.kind !== "seam" && m.kind !== "handle") drawMesh(m, fridge, looks[m.kind + (m.hue ? m.hue : "")]);
    drawMesh(body, fridge, looks.body);
    for (const m of parts) if (m.kind === "seam" || m.kind === "handle") drawMesh(m, fridge, looks[m.kind]);
    gl.disable(gl.CULL_FACE);
    gl.disableVertexAttribArray(glass.a.aPos);
    gl.disableVertexAttribArray(glass.a.aNor);

    // the ring, on the door
    drawNumber(s.temp, warm);
    gl.useProgram(ring.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(ring.a.aUV);
    gl.vertexAttribPointer(ring.a.aUV, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(ring.u.uVP, false, vp);
    gl.uniformMatrix4fv(ring.u.uM, false, fridge);
    gl.uniform3fv(ring.u.uCenter, RING_AT);
    gl.uniform2fv(ring.u.uSize, [RING_HALF, RING_HALF]);
    gl.uniform1f(ring.u.uFloor, 0);
    gl.uniform1f(ring.u.uFill, clamp01((s.temp - T_LOW) / (T_HIGH - T_LOW)));
    gl.uniform1f(ring.u.uLimit, (LIMIT - T_LOW) / (T_HIGH - T_LOW));
    gl.uniform3fv(ring.u.uCol, mix(GREEN, AMBER, warm));
    gl.uniform1f(ring.u.uAlpha, 1);
    gl.uniform1f(ring.u.uTime, t);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(ring.u.uText, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disableVertexAttribArray(ring.a.aUV);

    // frost
    gl.useProgram(frost.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, frostBuf);
    gl.enableVertexAttribArray(frost.a.aSeed);
    gl.vertexAttribPointer(frost.a.aSeed, 4, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(frost.u.uV, false, view.m);
    gl.uniformMatrix4fv(frost.u.uP, false, proj);
    gl.uniform1f(frost.u.uTime, t + 40);
    gl.uniform1f(frost.u.uScale, H * 0.022);
    gl.uniform1f(frost.u.uWarm, warm);
    gl.uniform3fv(frost.u.uCenter, [fx, 0, 0]);
    gl.uniform3fv(frost.u.uCol, FROST);
    gl.drawArrays(gl.POINTS, 0, FROST_N);
    gl.disableVertexAttribArray(frost.a.aSeed);

    // the sensor, the pulse to the phone and back
    const sensor = apply(fridge, SENSOR);
    const goal = phoneTarget(view, eye, tn, aspect, dist);
    gl.useProgram(pulse.p);
    gl.uniformMatrix4fv(pulse.u.uVP, false, vp);
    gl.uniform1f(pulse.u.uDpr, dpr);
    gl.enableVertexAttribArray(pulse.a.aT);
    const spot = (at, size, alpha, col, isRing) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, oneBuf);
      gl.vertexAttribPointer(pulse.a.aT, 1, gl.FLOAT, false, 0, 0);
      gl.uniform3fv(pulse.u.uP0, at); gl.uniform3fv(pulse.u.uP1, at); gl.uniform3fv(pulse.u.uP2, at);
      gl.uniform1f(pulse.u.uHead, 0); gl.uniform1f(pulse.u.uTrail, 1);
      gl.uniform1f(pulse.u.uSize, size / 3.6);
      gl.uniform1f(pulse.u.uAlpha, alpha);
      gl.uniform3fv(pulse.u.uCol, col);
      gl.uniform1f(pulse.u.uRing, isRing ? 1 : 0);
      gl.drawArrays(gl.POINTS, 0, 1);
    };
    const tone = mix(GREEN, AMBER, warm);
    spot(sensor, 16 + sensorGlow * 6, 0.9, tone, false);
    const beat = (t % 4.2) / 4.2;
    spot(sensor, 14 + beat * 70, (1 - beat) * 0.8, tone, true);
    const arc = (from, to, head, col) => {
      const mid = [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + 0.55, (from[2] + to[2]) / 2 + 0.35];
      gl.bindBuffer(gl.ARRAY_BUFFER, pulseBuf);
      gl.vertexAttribPointer(pulse.a.aT, 1, gl.FLOAT, false, 0, 0);
      gl.uniform3fv(pulse.u.uP0, from); gl.uniform3fv(pulse.u.uP1, mid); gl.uniform3fv(pulse.u.uP2, to);
      gl.uniform1f(pulse.u.uHead, head); gl.uniform1f(pulse.u.uTrail, 0.5);
      gl.uniform1f(pulse.u.uSize, 12.0);
      gl.uniform1f(pulse.u.uAlpha, 1 - smooth(1.0, 1.25, head));
      gl.uniform3fv(pulse.u.uCol, col);
      gl.uniform1f(pulse.u.uRing, 0);
      gl.drawArrays(gl.POINTS, 0, PULSE_N);
    };
    if (goal && s.out >= 0) arc(sensor, goal, s.out * 1.25, AMBER);
    if (goal && s.ret >= 0) arc(goal, sensor, s.ret * 1.25, GREEN);
    if (goal && s.arrive > 0 && s.arrive < 0.7) {
      const k = s.arrive / 0.7;
      spot(goal, 20 + k * 110, (1 - k) * 0.9, AMBER, true);
      spot(goal, 26 * (1 - k), (1 - k), AMBER, false);
    }
    gl.disableVertexAttribArray(pulse.a.aT);

    // the phone leans with the pointer, the same few degrees
    if (phone && !opts.still) {
      phone.style.setProperty("--kx", (pointer.sy * -3).toFixed(2) + "deg");
      phone.style.setProperty("--ky", (pointer.sx * 4).toFixed(2) + "deg");
    }
  }

  // The pulse lands on the phone's edge, beside the alert card (the phone is
  // in front of the canvas, so a landing further in would be hidden).
  function phoneTarget(view, eye, tn, aspect, dist) {
    if (!phone) return null;
    const c = canvas.getBoundingClientRect(), p = phone.getBoundingClientRect();
    if (!c.width || !p.width) return null;
    const sx = (p.left + p.width * 0.02 - c.left) / c.width, sy = (p.top + p.height * 0.24 - c.top) / c.height;
    const nx = sx * 2 - 1, ny = 1 - sy * 2;
    const d = dist * 0.82;
    const vx = nx * tn * aspect * d, vy = ny * tn * d;
    return [eye[0] + view.x[0] * vx + view.y[0] * vy - view.z[0] * d,
      eye[1] + view.x[1] * vx + view.y[1] * vy - view.z[1] * d,
      eye[2] + view.x[2] * vx + view.y[2] * vy - view.z[2] * d];
  }

  /* -- the loop -- */
  let running = false, raf = 0, visible = true, last = 0, clock = 0, began = 0;
  let frames = 0, slow = 0, drawnAt = 0;
  const startDelay = 0.35;
  function frame(now) {
    raf = 0;
    if (!running) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    clock += dt;
    const t = Math.max(0, clock - startDelay);
    // Too slow a machine draws fewer pixels rather than stutter.
    frames++;
    if (frames > 20 && frames < 140) {
      slow += dt > 0.026 ? 1 : 0;
      if (frames % 40 === 0 && slow > 20 && quality > 0.6) { quality -= 0.25; slow = 0; resize(); }
    }
    cue(t);
    // On a software renderer, about 30 drawn frames a second: the rest of
    // the page (the background, scrolling) keeps the processor it needs.
    if (!software || now - drawnAt >= 30 || !began) { drawnAt = now; draw(state(t)); }
    if (!began) { began = 1; canvas.classList.add("is-live"); stage.classList.add("is-live"); }
    raf = requestAnimationFrame(frame);
  }
  function play() {
    if (running || !visible || document.hidden) return;
    running = true; last = 0;
    raf = requestAnimationFrame(frame);
  }
  function pause() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  const io = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible) play(); else pause();
  });
  io.observe(stage);
  const onVis = () => (document.hidden ? pause() : play());
  document.addEventListener("visibilitychange", onVis);
  function stop() {
    pause();
    io.disconnect();
    if (ro) ro.disconnect();
    removeEventListener("pointermove", onPointer);
    document.removeEventListener("visibilitychange", onVis);
    const lose = gl.getExtension("WEBGL_lose_context");
    if (lose) lose.loseContext();
  }
  addEventListener("pagehide", stop, { once: true });

  resize();
  if (opts.still) {
    draw(state(opts.at == null ? 6 : opts.at));
    canvas.classList.add("is-live");
  } else {
    play();
  }

  // For the tool that renders the poster (tools/kryo_poster.py): the scene
  // as it is drawn at one moment, read back in the same task.
  const api = {
    stop,
    // `px`: the width to draw at, whatever the screen's pixel ratio;
    // `type` null leaves the frame on the canvas and returns nothing.
    snapshot(at, type, px) {
      pause();
      pointer.x = pointer.y = pointer.sx = pointer.sy = 0;
      resize();
      if (px) {
        const r = canvas.getBoundingClientRect();
        W = canvas.width = Math.round(px); H = canvas.height = Math.round(px * r.height / r.width);
        dpr = px / r.width;
      }
      draw(state(at));
      return type === null ? "" : canvas.toDataURL(type || "image/webp", 0.9);
    },
    get quality() { return quality; },
    get software() { return software; },
  };
  stage.kryo = api;
  return api;
}
