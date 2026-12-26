// Light that lamps throw on walls and floors: the wash up a wall, the glowing outline of an arch, a line along the water,
// the scallop of a spotlight. Working it out in the shader of every surface would cost time by day as well; instead flat
// cards a few centimetres in front of what is lit add it to the picture after dark. By day they are not drawn at all.
import * as THREE from 'three';
import { SHARED, OUT_DECL } from '../render/chunks.js';
import { Mesher } from '../build/mesher.js';

const WASH = 0, LINE = 1, CONE = 2, POOL = 3, BARS = 4, PANE = 5, FALL = 6, HALO = 8; // HALO: reach of the soft light round a line, in half widths

/**
 * Writer of the cards. The colour of a card is that of the lamp on the lit surface, `power` its brightness between 1/16 and
 * 13 (white in sunlight is about 1.5). Points are [x, y, height].
 */
export class Shine extends Mesher {
  lamp(kind, color, power) { return this.use(kind * 32 + Math.max(0, Math.min(31, Math.round(Math.log2(power) * 4) + 16)), color); }

  /** Net between two lines of equally many points. u: metres along the first (divided by `every`), v: from `v0` on it to `v1` on the second. */
  between(A, B, v0 = 0, v1 = 1, every = 1) {
    this.at(0, 0, 1, 0, 0).grow(A.length * 2, (A.length - 1) * 6);
    let u = 0, a = 0;
    A.forEach((p, i) => {
      if (i) u += Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1], p[2] - A[i - 1][2]) / every;
      const q = B[i], e = this.vert(p[0], p[2], -p[1], 0, 1, 0, u, v0);
      this.vert(q[0], q[2], -q[1], 0, 1, 0, u, v1);
      if (i) { this.idx.set([a, e, e + 1, a, e + 1, a + 1], this.ni); this.ni += 6; }
      a = e;
    });
    return this.mark(1e3);
  }

  /** A wall lit by a row of lamps along its foot, up to the line `head`. */
  wash(foot, head, color, power) { return this.lamp(WASH, color, power).between(foot, head); }

  /** A wall lit from its upper edge down; nothing is left of the light at the line `foot`. */
  fall(head, foot, color, power) { return this.lamp(FALL, color, power).between(head, foot); }

  /** Glowing line `w` metres wide with a soft halo; `across(point, i)`: unit vector across it. */
  line(pts, across, w, color, power) {
    const side = (k) => pts.map((p, i) => across(p, i).map((d, q) => p[q] + (d * k * HALO * w) / 2));
    return this.lamp(LINE, color, power).between(side(-1), side(1), -HALO, HALO);
  }

  /** Light of a spot close to a wall that runs along (ux, uy): `w` wide, reaching `h` metres up (below zero: down). */
  cone([x, y, z], [ux, uy], w, h, color, power) {
    const e = w / 2, row = (k) => [[x - ux * e, y - uy * e, z + k], [x + ux * e, y + uy * e, z + k]];
    return this.lamp(CONE, color, power).between(row(0), row(h), 0, 1, w);
  }

  /** Round pool of light on the ground. */
  pool([x, y, z], r, color, power) { return this.lamp(POOL, color, power).between([[x - r, y - r, z], [x + r, y - r, z]], [[x - r, y + r, z], [x + r, y + r, z]], 0, 1, 2 * r); }

  /** Light that falls out between columns `every` metres apart, from the line `near` to the line `far`. */
  bars(near, far, every, color, power) { return this.lamp(BARS, color, power).between(near, far, 0, 1, every); }

  /** Plain light, for lit panes and soffits: faded from `far` (share left there) to full on the line `near`. */
  pane(near, far, color, power, left = 1) { return this.lamp(PANE, color, power).between(near, far, 1, left); }
}

export function shineMaterial() {
  return new THREE.ShaderMaterial({
    name: 'shine', side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3,
    uniforms: { uLamps: SHARED.uLamps, uNoise: SHARED.uNoise },
    vertexShader: /* glsl */`
attribute vec4 aSurf;
varying vec2 vAt; varying vec3 vTint; flat varying int vCode;
void main() {
  vAt = uv; vTint = aSurf.rgb * aSurf.rgb; vCode = int(aSurf.w * 255.0 + 0.5);
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: /* glsl */`
${OUT_DECL}
uniform float uLamps;
uniform sampler2D uNoise;
varying vec2 vAt; varying vec3 vTint; flat varying int vCode;
void main() {
  int kind = vCode >> 5;
  float x = vAt.x, y = vAt.y, l = 1.0;
  if (kind == ${WASH} || kind == ${FALL}) {
    // single lamps show at the foot, higher up their light has run together; the sheets of a wall shine unevenly
    float a = texture2D(uNoise, vec2(x * 0.137, 0.37)).x, b = texture2D(uNoise, vec2(x * 0.61, 0.71)).y;
    l = (0.26 + 0.74 * exp(-y * 2.6)) * (0.84 + 0.32 * b) + exp(-y * 6.0) * smoothstep(0.38, 0.66, a) * 1.1;
    if (kind == ${FALL}) l *= (1.0 - y) * (1.0 - y);
  } else if (kind == ${LINE}) {
    float v = abs(y), e = 1.0 - v / ${HALO.toFixed(1)};
    l = smoothstep(1.5, 0.6, v) + 0.09 * e * e / (1.0 + v * v * 0.25);
  } else if (kind == ${CONE}) {
    float w = (x - 0.5) / (0.09 + 0.41 * sqrt(y));
    l = exp(-w * w * 3.2) * (1.0 - y) * (0.7 + 1.8 * exp(-y * 8.0));
  } else if (kind == ${POOL}) {
    vec2 q = vAt * 2.0 - 1.0; l = max(1.0 - dot(q, q), 0.0); l *= l;
  } else if (kind == ${BARS}) {
    float soft = 0.05 + 0.3 * y;
    l = smoothstep(0.27 + soft, 0.27 - soft, abs(fract(x) - 0.5)) * (1.0 - y) * (0.45 + 0.55 * exp(-y * 3.0));
  } else l = y;
  gl_FragColor = vec4(vTint * (l * exp2(float((vCode & 31) - 16) * 0.25) * uLamps), 1.0);
  gAmbient = vec4(0.0);
}`,
  });
}
