// Sun, sky and image-based lighting.
// The sun follows the real solar position for the campus (NOAA simplified solar equations, Beijing time UTC+8).
// Sky colours, light colours and intensities are keyed to the sun altitude, so morning, noon, golden hour,
// dusk and night all come from one set of curves. The environment map (PMREM) is rendered from the same sky,
// so reflections on glass and water and the ambient light always match the visible sky.
// There is no separate fill light: all ambient light comes from this sky and is occluded by the massing (skyvis.js).
import * as THREE from 'three';
import { SHARED, OUT_DECL } from './chunks.js';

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
//   sun / sunI      : direct light colour and intensity (irradiance; a white surface returns sunI / PI)
//   env             : strength of the ambient light from the sky      exp : exposure before tone mapping
//   clear           : how fast the pale colour of the horizon gives way to that of the zenith (exponent)
//   haze            : light the hazy air scatters around the sun: towards it the sky is white, away from it blue, and so is the shade
//   cloud           : brightness of sunlit cloud tops
// Balance: the hazy sky of the delta is pale and lights flat ground with nearly a third of what the sun gives, so shadows are
// readable and tinted by the sky; walls in the shade come out as bright as in the architects' photographs of the campus. Exposure
// falls as the sun climbs, as a camera's would.
const GREY = new THREE.Color();
const KEYS = [
  { a: -20, zen: '#0a142c', hor: '#263048', gnd: '#0b0d13', sun: '#9fb6ff', sunI: 0, env: 3.1, clear: 3.1, haze: 0, exp: 2.15, cloud: 0.014 },
  { a: -8, zen: '#16284f', hor: '#3c4b6e', gnd: '#15161d', sun: '#c79a94', sunI: 0, env: 2.7, clear: 3.1, haze: 0, exp: 2.05, cloud: 0.04 },
  { a: -2, zen: '#46659c', hor: '#dabfac', gnd: '#25232a', sun: '#ff9462', sunI: 0.25, env: 1.68, clear: 3.1, haze: 0.06, exp: 1.92, cloud: 0.3 },
  { a: 4, zen: '#587db0', hor: '#d9bfb4', gnd: '#3b342f', sun: '#ffa868', sunI: 2.6, env: 1.0, clear: 2.4, haze: 0.35, exp: 1.4, cloud: 0.85 },
  { a: 12, zen: '#84a8da', hor: '#c9d6e8', gnd: '#4f4a3e', sun: '#ffddb8', sunI: 3.6, env: 1.0, clear: 1.8, haze: 0.8, exp: 1.2, cloud: 1.0 },
  { a: 25, zen: '#6c9ed7', hor: '#cfdeed', gnd: '#5a5646', sun: '#fff0df', sunI: 4.5, env: 1.1, clear: 2.0, haze: 0.55, exp: 1.05, cloud: 1.05 },
  { a: 45, zen: '#5f97d3', hor: '#d3e0ec', gnd: '#5f5b4a', sun: '#fff4e6', sunI: 4.9, env: 1.1, clear: 2.2, haze: 0.35, exp: 0.97, cloud: 1.1 },
  { a: 90, zen: '#5b93d2', hor: '#d1dfee', gnd: '#5f5b4a', sun: '#fff8ef', sunI: 5.0, env: 1.1, clear: 2.2, haze: 0.3, exp: 0.9, cloud: 1.1 },
];
const MOON_COLOR = new THREE.Color('#c0cbf4');
const COLOR_FIELDS = ['zen', 'hor', 'gnd', 'sun'];
const NUM_FIELDS = ['sunI', 'env', 'clear', 'haze', 'exp', 'cloud'];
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
  gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww; // behind everything
}`;

const SKY_FRAG = /* glsl */`
${OUT_DECL}
uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uGround;
uniform vec3 uSunDir; uniform vec3 uSunColor; uniform float uSunGlow; uniform float uSunDisc; uniform float uDiscGain;
uniform vec3 uMoonDir; uniform float uMoon;
uniform sampler2D uNoise; uniform float uCloud; uniform float uCover; uniform float uSkyline; uniform float uClear; uniform float uHaze;
varying vec3 vDir;
float cloudField(vec2 p) {
  float a = texture2D(uNoise, p).x, b = texture2D(uNoise, p * 2.7 + 0.21).y, c = texture2D(uNoise, p * 7.9 + 0.57).y;
  return a * 0.62 + b * 0.30 + c * 0.13;
}
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  float up = clamp(h, 0.0, 1.0);
  vec3 sky = mix(uHorizon, uZenith, 1.0 - pow(1.0 - up, uClear));
  sky = mix(sky, uHorizon * 1.05, (1.0 - smoothstep(0.0, 0.16, up)) * 0.5);
  float turned = dot(d, uSunDir), sd = max(turned, 0.0);
  float near = 0.5 + 0.5 * turned;
  sky += mix(uSunColor, vec3(1.0), 0.6) * uHaze * (0.5 * pow(near, 3.0) + 0.9 * pow(near, 14.0));
  // Mie-like forward scattering around the sun, stronger near the horizon
  float horizonBoost = 1.0 - smoothstep(0.0, 0.5, up);
  sky += uSunColor * uSunGlow * (pow(sd, 6.0) * (0.06 + 0.22 * horizonBoost) + pow(sd, 64.0) * 0.30);
  // fair-weather cumulus on a flat layer, denser towards the horizon
  if (h > 0.0) {
    vec2 p = d.xz / (up + 0.13) * 0.145 + vec2(0.13, 0.61);
    float f = cloudField(p);
    float k = smoothstep(uCover, uCover + 0.17, f) * smoothstep(0.015, 0.13, up);
    if (k > 0.0) {
      vec2 toSun = normalize(uSunDir.xz + 1e-4) * 0.012;
      float thick = clamp((f - uCover) * 3.2, 0.0, 1.0);
      float lit = clamp(0.62 + (f - cloudField(p + toSun)) * 5.5, 0.0, 1.0) * (1.0 - 0.38 * thick);
      vec3 shade = mix(uZenith, uHorizon, 0.72) * 0.74, sun = mix(uSunColor, vec3(1.0), 0.45) * uCloud;
      vec3 cl = mix(shade, max(sun, shade), lit) + uSunColor * uSunGlow * pow(sd, 14.0) * 0.5 * (1.0 - thick);
      cl = mix(cl, uHorizon, 1.0 - smoothstep(0.02, 0.34, up)); // aerial perspective
      sky = mix(sky, cl, k * 0.94);
    }
  }
  vec3 col = mix(uGround, sky, smoothstep(-0.035, 0.012, h));
  // what a façade mirrors at eye level is not the horizon but trees and neighbouring buildings; where the campus itself is mirrored (relief.js), low and hazy land remains
  if (uSkyline > 0.0) {
    float az = atan(d.z, d.x) * 0.15915494;
    float top = uSkyline * (0.030 + 0.075 * pow(texture2D(uNoise, vec2(az * 3.0, 0.37)).x, 2.0) + 0.03 * texture2D(uNoise, vec2(az * 11.0, 0.81)).z);
    vec3 far = mix(uGround * vec3(0.55, 0.62, 0.55), uHorizon * 0.55, 0.30);
    col = mix(col, far, uSkyline * smoothstep(top + 0.02, top - 0.015, h) * smoothstep(-0.30, -0.02, h));
  }
  col += uSunColor * uDiscGain * uSunGlow * smoothstep(uSunDisc, mix(uSunDisc, 1.0, 0.35), sd) * smoothstep(-0.02, 0.01, h);
  float md = max(dot(d, uMoonDir), 0.0);
  col += vec3(0.86, 0.9, 1.0) * uMoon * (smoothstep(0.99988, 0.99992, md) * 1.6 + pow(md, 180.0) * 0.06);
  gl_FragColor = vec4(col, 1.0);
  gAmbient = vec4(0.0);
}`;

function skyMaterial(env) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: !env, fog: false, toneMapped: false,
    uniforms: {
      uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uGround: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunColor: { value: new THREE.Color() },
      uSunGlow: { value: 1 }, uSunDisc: { value: Math.cos(0.5 * RAD) }, uDiscGain: { value: env ? 0 : 26 },
      uMoonDir: { value: new THREE.Vector3(0, 1, 0) }, uMoon: { value: 0 },
      uNoise: SHARED.uNoise, uCloud: { value: 1 }, uCover: { value: 0.585 }, uSkyline: { value: env ? 1 : 0 }, uClear: { value: 3 }, uHaze: { value: 0 },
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
  /** @param o sun: the light · skyline: how much of the horizon is hidden in what windows mirror */
  constructor(renderer, scene, { sun, skyline = 1 }) {
    this.renderer = renderer;
    this.scene = scene;
    this.sun = sun;
    this.state = {};
    this.lightDir = new THREE.Vector3(0.4, 0.8, -0.4);
    this.sunDir = new THREE.Vector3();
    this.moonDir = new THREE.Vector3(-0.35, 0.82, 0.45).normalize();
    this.listeners = new Set();

    this.skyGroup = new THREE.Group();
    this.skyMat = skyMaterial(false);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(9500, 48, 24), this.skyMat);
    sky.renderOrder = 2; // last of the opaque things, where nothing else has been drawn
    sky.frustumCulled = false;
    this.stars = makeStars();
    this.skyGroup.add(sky, this.stars);
    scene.add(this.skyGroup);

    this.envScene = new THREE.Scene();
    this.envMat = skyMaterial(true);
    this.envMat.uniforms.uSkyline.value = skyline;
    this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 64, 32), this.envMat));
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envRT = null;
    this.envSize = 512;
    this.envDirty = true;
    this.lastEnv = -1e9;

    scene.fog = new THREE.FogExp2(0xdce8f1, 0.00013); // hardly any haze over the campus, a third at 5 km, most of it at the horizon
    scene.background = null; // the sky dome covers everything

    const today = new Date();
    this.date = { y: today.getFullYear(), m: today.getMonth(), d: today.getDate() };
    this.hours = 10;
    this.shadows = 1; // 0: shadows switched off by the user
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
    this.sun.intensity = useMoon ? 0.24 * moonF : S.sunI * sunF;
    this.sun.shadow.intensity = this.shadows;
    this.sun.position.copy(this.lightDir).multiplyScalar(1000);
    this.sun.updateMatrixWorld();
    this.scene.environmentIntensity = S.env;
    this.exposure = S.exp;
    this.scene.fog.color.copy(S.hor).multiplyScalar(0.92);
    SHARED.uSunDirW.value.copy(this.lightDir);
    SHARED.uSunLit.value.copy(this.sun.color).multiplyScalar(this.sun.intensity);

    // below the horizon: haze in the visible sky; in the environment map the light the ground really returns
    // (albedo × (sun + sky) / π), which walls and windows see in their lower half
    this.skyMat.uniforms.uGround.value.copy(this.scene.fog.color);
    const g = this.envMat.uniforms.uGround.value, k = (this.sun.intensity * Math.max(this.lightDir.y, 0)) / (Math.PI * S.env);
    g.setRGB(0.27 * (this.sun.color.r * k + 0.5 * (S.zen.r + S.hor.r)), 0.275 * (this.sun.color.g * k + 0.5 * (S.zen.g + S.hor.g)), 0.225 * (this.sun.color.b * k + 0.5 * (S.zen.b + S.hor.b)));
    SHARED.uGroundE.value.copy(g).multiplyScalar(Math.PI * S.env);

    const glow = smoothstep(-7, 1, altDeg) * (1 + 0.9 * (1 - smoothstep(0, 25, altDeg)));
    for (const m of [this.skyMat, this.envMat]) {
      const u = m.uniforms;
      u.uZenith.value.copy(S.zen); u.uHorizon.value.copy(S.hor);
      // the camera balances its white between sun and shade: the light of the sky is less blue than the sky looks,
      // and after sunset less red
      if (m === this.envMat) { const l = 0.2126 * S.zen.r + 0.7152 * S.zen.g + 0.0722 * S.zen.b, w = 0.06 + 0.52 * smoothstep(4, -5, altDeg), h = 0.2126 * S.hor.r + 0.7152 * S.hor.g + 0.0722 * S.hor.b; u.uZenith.value.lerp(GREY.setRGB(l, l, l), w); u.uHorizon.value.lerp(GREY.setRGB(h, h, h), 0.6 * smoothstep(7, -1, altDeg)); }
      u.uSunDir.value.copy(this.sunDir); u.uSunColor.value.copy(S.sun); u.uSunGlow.value = glow;
      u.uMoonDir.value.copy(this.moonDir); u.uMoon.value = moonF;
      u.uCloud.value = S.cloud; u.uClear.value = S.clear; u.uHaze.value = S.haze;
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
    const rt = this.pmrem.fromScene(this.envScene, 0, 0.1, 100, { size: this.envSize });
    this.scene.environment = rt.texture;
    if (this.envRT) this.envRT.dispose();
    this.envRT = rt;
    return true;
  }

  /** Mean radiance of the sky and the ground in front of a window. */
  skyLight(out = new THREE.Color()) {
    const u = this.envMat.uniforms, k = 0.5 * this.scene.environmentIntensity;
    return out.copy(u.uZenith.value).add(u.uHorizon.value).multiplyScalar(k);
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
