// Sun, sky and image-based lighting.
// The sun follows the real solar position for the campus (NOAA simplified solar equations, Beijing time UTC+8).
// Sky colours, light colours and intensities are keyed to the sun altitude, so morning, noon, golden hour,
// dusk and night all come from one set of curves. The environment map (PMREM) is rendered from the same sky,
// so reflections on glass and water and the ambient light always match the visible sky.
import * as THREE from 'three';

const RAD = Math.PI / 180;
export const SITE = { lat: 22.8914, lon: 113.4776, tz: 8 }; // GEO.origin, China Standard Time

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function dayOfYear(y, m, d) {
  return Math.round((Date.UTC(y, m, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;
}

/** Sun altitude / azimuth (radians; azimuth clockwise from north) for a day of year and local clock hours. */
export function solarPosition(doy, hours, site = SITE) {
  const g = ((2 * Math.PI) / 365) * (doy - 1 + (hours - 12) / 24);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g)
    + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const tst = hours * 60 + eqt + 4 * site.lon - 60 * site.tz; // true solar time, minutes
  const ha = (tst / 4 - 180) * RAD;
  const phi = site.lat * RAD;
  const cosZ = Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(ha);
  const alt = Math.PI / 2 - Math.acos(clamp(cosZ, -1, 1));
  const az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(phi) - Math.tan(decl) * Math.cos(phi)) + Math.PI;
  return { alt, az };
}

/** Clock time (hours) at which the sun crosses `altDeg` (rising: morning = true). Bisection on a monotonic half-day. */
export function sunCrossing(doy, altDeg, morning) {
  let a = morning ? 0 : 12.4, b = morning ? 12.4 : 24;
  const f = (h) => solarPosition(doy, h).alt / RAD - altDeg;
  if (Math.sign(f(a)) === Math.sign(f(b))) return null;
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (Math.sign(f(m)) === Math.sign(f(a))) a = m; else b = m;
  }
  return (a + b) / 2;
}

export function sunVector(alt, az, out = new THREE.Vector3()) {
  const c = Math.cos(alt);
  return out.set(Math.sin(az) * c, Math.sin(alt), -Math.cos(az) * c);
}

export const formatClock = (h) => {
  const t = ((h % 24) + 24) % 24;
  const hh = Math.floor(t), mm = Math.floor((t - hh) * 60 + 1e-6);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
};

const DIRS = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
export const compassWord = (azRad) => DIRS[Math.round((((azRad / RAD) % 360) + 360) % 360 / 45) % 8];

// ------------------------------------------------------------------------------------------
// Keyframes by sun altitude (degrees). Colours are sRGB hex; interpolation happens in linear space.
//   zen / hor / gnd : sky zenith, horizon (also fog), below-horizon tint (ground bounce in the env map)
//   sun / sunI      : direct light colour and intensity          hs / hg / hI : hemisphere fill
//   env             : environment (IBL) intensity                 exp          : tone-mapping exposure
// Balance: three.js scales IBL irradiance by PI, so a modest `env` already lights shadowed ground a lot.
// Fill light (env + hemi) is kept at roughly a third of the direct sun on flat ground, which gives
// readable, cool-tinted shadows (≈ 3:1) instead of a flat, washed-out image. At golden hour the fill
// turns blue-lavender while only sunlit faces go warm. Exposure falls as the sun climbs (a simple
// auto-exposure), so a summer noon is not blown out.
const KEYS = [
  { a: -20, zen: '#040a1a', hor: '#121c36', gnd: '#080b12', sun: '#9fb6ff', sunI: 0, hs: '#3d5288', hg: '#0c0f16', hI: 0.6, env: 0.42, exp: 1.22 },
  { a: -8, zen: '#0d1a3d', hor: '#30365f', gnd: '#13141c', sun: '#ff9a6a', sunI: 0, hs: '#4f5e98', hg: '#17171f', hI: 0.58, env: 0.42, exp: 1.18 },
  { a: -2, zen: '#24407a', hor: '#c88a7c', gnd: '#2e2937', sun: '#ff7f45', sunI: 0.2, hs: '#8590c0', hg: '#2f2a36', hI: 0.56, env: 0.42, exp: 1.14 },
  { a: 4, zen: '#3e69a0', hor: '#eab590', gnd: '#4f4a47', sun: '#ffa35a', sunI: 1.8, hs: '#b6c0dc', hg: '#55504a', hI: 0.56, env: 0.42, exp: 1.16 },
  { a: 12, zen: '#5384bf', hor: '#ebd8c0', gnd: '#6b6758', sun: '#ffc893', sunI: 2.6, hs: '#cbd5e8', hg: '#6a6553', hI: 0.48, env: 0.38, exp: 1.1 },
  { a: 25, zen: '#5a8fcb', hor: '#dee4e3', gnd: '#7a7766', sun: '#ffe5c4', sunI: 3.0, hs: '#d3e0f0', hg: '#7a7462', hI: 0.42, env: 0.34, exp: 1.04 },
  { a: 45, zen: '#5691cf', hor: '#d8e4ee', gnd: '#807b69', sun: '#fff1dd', sunI: 3.1, hs: '#d7e3f3', hg: '#7f7967', hI: 0.4, env: 0.33, exp: 0.95 },
  { a: 90, zen: '#528ecf', hor: '#d9e5f0', gnd: '#807b69', sun: '#fff6ea', sunI: 3.15, hs: '#d7e3f3', hg: '#7f7967', hI: 0.4, env: 0.33, exp: 0.86 },
];
const MOON_COLOR = new THREE.Color('#aebfff');
const COLOR_FIELDS = ['zen', 'hor', 'gnd', 'sun', 'hs', 'hg'];
const NUM_FIELDS = ['sunI', 'hI', 'env', 'exp'];
const KEYS_LIN = KEYS.map((k) => {
  const o = { a: k.a };
  for (const f of COLOR_FIELDS) o[f] = new THREE.Color(k[f]);
  for (const f of NUM_FIELDS) o[f] = k[f];
  return o;
});

function sampleKeys(altDeg, out) {
  let i = 0;
  while (i < KEYS_LIN.length - 2 && altDeg > KEYS_LIN[i + 1].a) i++;
  const A = KEYS_LIN[i], B = KEYS_LIN[i + 1];
  const t = smoothstep(A.a, B.a, altDeg);
  for (const f of COLOR_FIELDS) (out[f] || (out[f] = new THREE.Color())).lerpColors(A[f], B[f], t);
  for (const f of NUM_FIELDS) out[f] = A[f] + (B[f] - A[f]) * t;
  return out;
}

// ------------------------------------------------------------------------------------------
const SKY_VERT = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SKY_FRAG = /* glsl */`
uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uGround;
uniform vec3 uSunDir; uniform vec3 uSunColor; uniform float uSunGlow; uniform float uSunDisc; uniform float uDiscGain;
uniform vec3 uMoonDir; uniform float uMoon;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  float up = clamp(h, 0.0, 1.0);
  vec3 sky = mix(uHorizon, uZenith, pow(up, 0.48));
  // a pale haze band right above the horizon
  sky = mix(sky, uHorizon * 1.04, (1.0 - smoothstep(0.0, 0.10, up)) * 0.45);
  float sd = max(dot(d, uSunDir), 0.0);
  // Mie-like forward scattering around the sun, stronger near the horizon
  float horizonBoost = 1.0 - smoothstep(0.0, 0.5, up);
  sky += uSunColor * uSunGlow * (pow(sd, 6.0) * (0.10 + 0.22 * horizonBoost) + pow(sd, 48.0) * 0.30);
  vec3 col = mix(uGround, sky, smoothstep(-0.035, 0.012, h));
  // sun disc
  col += uSunColor * uDiscGain * uSunGlow * smoothstep(uSunDisc, mix(uSunDisc, 1.0, 0.35), sd) * smoothstep(-0.02, 0.01, h);
  // moon
  float md = max(dot(d, uMoonDir), 0.0);
  col += vec3(0.86, 0.9, 1.0) * uMoon * (smoothstep(0.99988, 0.99992, md) * 1.6 + pow(md, 180.0) * 0.10);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

function skyMaterial(env) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
    uniforms: {
      uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uGround: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunColor: { value: new THREE.Color() },
      uSunGlow: { value: 1 }, uSunDisc: { value: Math.cos((env ? 2.2 : 0.55) * RAD) }, uDiscGain: { value: env ? 22 : 5 },
      uMoonDir: { value: new THREE.Vector3(0, 1, 0) }, uMoon: { value: 0 },
    },
    vertexShader: SKY_VERT, fragmentShader: SKY_FRAG,
  });
}

function makeStars(count = 1400) {
  let s = 977;
  const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pos = [], col = [];
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const y = 0.06 + R() * 0.94, a = R() * Math.PI * 2, r = Math.sqrt(1 - y * y);
    pos.push(Math.cos(a) * r * 9000, y * 9000, Math.sin(a) * r * 9000);
    c.setHSL(0.58 + (R() - 0.5) * 0.12, 0.35 * R(), 0.72 + R() * 0.28);
    col.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // transparent objects are drawn after all opaque ones whatever their renderOrder, so the stars must
  // depth-test (they sit inside the far plane) or they would shine through trees and buildings
  const m = new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, depthTest: true, fog: false });
  const p = new THREE.Points(g, m);
  p.renderOrder = -1;
  p.frustumCulled = false;
  return p;
}

// ------------------------------------------------------------------------------------------
export class SkyLighting {
  constructor(renderer, scene, { sun, hemi }) {
    this.renderer = renderer;
    this.scene = scene;
    this.sun = sun;
    this.hemi = hemi;
    this.state = {};
    this.lightDir = new THREE.Vector3(0.4, 0.8, -0.4);
    this.sunDir = new THREE.Vector3();
    this.moonDir = new THREE.Vector3(-0.35, 0.82, 0.45).normalize();
    this.listeners = new Set();

    this.skyGroup = new THREE.Group();
    this.skyMat = skyMaterial(false);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(9500, 48, 24), this.skyMat);
    sky.renderOrder = -2;
    sky.frustumCulled = false;
    this.stars = makeStars();
    this.skyGroup.add(sky, this.stars);
    scene.add(this.skyGroup);

    this.envScene = new THREE.Scene();
    this.envMat = skyMaterial(true);
    this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 64, 32), this.envMat));
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envRT = null;
    this.envDirty = true;
    this.lastEnv = -1e9;

    scene.fog = new THREE.Fog(0xdce8f1, 1800, 7000);
    scene.background = new THREE.Color(0xdce8f1);

    const today = new Date();
    this.date = { y: today.getFullYear(), m: today.getMonth(), d: today.getDate() };
    this.hours = 10;
    this.playing = false;
    this.setTime(this.hours);
  }

  get doy() { return dayOfYear(this.date.y, this.date.m, this.date.d); }

  onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }

  setDate(y, m, d) { this.date = { y, m, d }; this.setTime(this.hours); }

  /** Season shortcuts use the current year. */
  setSeason(id) {
    const y = new Date().getFullYear();
    const md = { spring: [2, 20], summer: [5, 21], autumn: [8, 23], winter: [11, 21] }[id];
    if (md) this.setDate(y, md[0], md[1]);
    else { const t = new Date(); this.setDate(t.getFullYear(), t.getMonth(), t.getDate()); }
  }

  /** Current Beijing clock time and date. */
  setNow() {
    const bj = new Date(Date.now() + SITE.tz * 3600e3);
    this.date = { y: bj.getUTCFullYear(), m: bj.getUTCMonth(), d: bj.getUTCDate() };
    this.setTime(bj.getUTCHours() + bj.getUTCMinutes() / 60);
  }

  presetHours(id) {
    const doy = this.doy;
    const rise = sunCrossing(doy, -0.833, true) ?? 6.5, set = sunCrossing(doy, -0.833, false) ?? 18.5;
    const noon = (rise + set) / 2;
    return {
      dawn: rise + 0.45, morning: Math.min(noon - 2.2, 10), noon, afternoon: noon + 2.8, dusk: set - 0.38, night: set + 1.6,
    }[id];
  }

  setTime(hours) {
    this.hours = ((hours % 24) + 24) % 24;
    const { alt, az } = solarPosition(this.doy, this.hours);
    this.alt = alt;
    this.az = az;
    this.apply();
  }

  apply() {
    const altDeg = this.alt / RAD;
    const S = sampleKeys(altDeg, this.state);
    sunVector(this.alt, this.az, this.sunDir);

    // direct light: the sun by day, a cool moon at night; the switch happens while both are almost dark
    const sunF = smoothstep(-3, 2, altDeg);
    const moonF = 1 - smoothstep(-9, -3.5, altDeg);
    const useMoon = altDeg < -3.4;
    this.lightDir.copy(useMoon ? this.moonDir : this.sunDir);
    if (!useMoon && this.lightDir.y < 0.035) { this.lightDir.y = 0.035; this.lightDir.normalize(); }
    this.sun.color.copy(useMoon ? MOON_COLOR : S.sun);
    this.sun.intensity = useMoon ? 0.42 * moonF : S.sunI * sunF;
    this.sun.shadow.intensity = useMoon ? 0.55 : THREE.MathUtils.lerp(0.62, 0.9, smoothstep(0, 20, altDeg));

    this.hemi.color.copy(S.hs);
    this.hemi.groundColor.copy(S.hg);
    this.hemi.intensity = S.hI;
    this.scene.environmentIntensity = S.env;
    this.renderer.toneMappingExposure = S.exp;
    this.scene.fog.color.copy(S.hor);
    this.scene.background.copy(S.hor);

    const glow = smoothstep(-7, 1, altDeg) * (1 + 0.9 * (1 - smoothstep(0, 25, altDeg)));
    for (const m of [this.skyMat, this.envMat]) {
      const u = m.uniforms;
      u.uZenith.value.copy(S.zen); u.uHorizon.value.copy(S.hor); u.uGround.value.copy(S.gnd);
      u.uSunDir.value.copy(this.sunDir); u.uSunColor.value.copy(S.sun); u.uSunGlow.value = glow;
      u.uMoonDir.value.copy(this.moonDir); u.uMoon.value = moonF;
    }
    this.stars.material.opacity = 1 - smoothstep(-14, -5, altDeg);
    this.stars.visible = this.stars.material.opacity > 0.01;

    // night factors used by the city lights
    this.windows = 1 - smoothstep(-5, 7, altDeg); // interior lights become visible
    this.lamps = 1 - smoothstep(-3, 3.5, altDeg); // street lights switch on around sunset
    this.daylight = sunF;
    this.envDirty = true;
    for (const fn of this.listeners) fn(this);
  }

  /** Regenerate the PMREM environment when the sky changed (throttled while the time slider moves). */
  update(now, force = false) {
    if (!this.envDirty) return false;
    if (!force && now - this.lastEnv < 140) return false;
    this.envDirty = false;
    this.lastEnv = now;
    const rt = this.pmrem.fromScene(this.envScene, 0, 0.1, 100, { size: 256 });
    this.scene.environment = rt.texture;
    if (this.envRT) this.envRT.dispose();
    this.envRT = rt;
    return true;
  }

  follow(camera) { this.skyGroup.position.copy(camera.position); }

  describe() {
    const altDeg = this.alt / RAD;
    const azDeg = (((this.az / RAD) % 360) + 360) % 360;
    let phase;
    if (altDeg < -6) phase = '夜晚';
    else if (altDeg < 0) phase = this.hours < 12 ? '破晓' : '暮色';
    else if (altDeg < 10) phase = this.hours < 12 ? '清晨' : '黄昏';
    else phase = this.hours < 11.3 ? '上午' : this.hours < 13.6 ? '正午前后' : '午后';
    return { phase, altDeg, azDeg, dir: compassWord(this.az) };
  }
}
