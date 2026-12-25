// Ground halo drawn around the footprint of the selected (or hovered) feature:
// a crisp rim at the outline, a soft glow falling off outwards and, right after selection, an expanding ripple.
import * as THREE from 'three';
import { tidyRing, offsetRing, ringArea } from './geo-utils.js';
import { OUT_DECL } from './render/chunks.js';

const VERT = /* glsl */`
attribute float aT;
varying float vT;
void main() {
  vT = aT;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAG = /* glsl */`
${OUT_DECL}
uniform vec3 uColor;
uniform float uOpacity;
uniform float uRipple;
uniform float uPhase;
varying float vT;
void main() {
  float rim = smoothstep(0.0, 0.03, vT) * (1.0 - smoothstep(0.075, 0.14, vT));
  float glow = pow(1.0 - vT, 2.4) * 0.5;
  float rp = (1.0 - smoothstep(0.0, 0.07, abs(vT - uPhase))) * (1.0 - uPhase) * uRipple;
  float a = clamp((rim * 0.95 + glow + rp * 0.85) * uOpacity, 0.0, 1.0);
  gl_FragColor = vec4(uColor * 1.15, a); // tone mapping follows in the pipeline
  gAmbient = vec4(0.0, 0.0, 0.0, a);
  #include <colorspace_fragment>
}`;

function bandGeometry(rings, inner, outer, y) {
  const pos = [], t = [], idx = [];
  for (const raw of rings) {
    let ring = tidyRing(raw, 0.8);
    if (ring.length < 3) continue;
    if (ringArea(ring) < 0) ring = ring.slice().reverse();
    const a = offsetRing(ring, inner, 2.2), b = offsetRing(ring, outer, 1.6);
    const base = pos.length / 3, n = ring.length;
    for (let i = 0; i < n; i++) {
      pos.push(a[i][0], y, -a[i][1], b[i][0], y, -b[i][1]);
      t.push(0, 1);
    }
    for (let i = 0; i < n; i++) {
      const i0 = base + i * 2, i1 = base + ((i + 1) % n) * 2;
      idx.push(i0, i0 + 1, i1 + 1, i0, i1 + 1, i1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1));
  g.setIndex(idx);
  return g;
}

export class GroundHalo {
  constructor(scene, { strength = 1, ripple = true, width = 10 } = {}) {
    this.strength = strength;
    this.rippleOn = ripple;
    this.width = width;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color() }, uOpacity: { value: 0 }, uRipple: { value: 0 }, uPhase: { value: 0 } },
      vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -30,
    });
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.mat);
    this.mesh.renderOrder = 4;
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    this.key = null;
    this.t0 = 0;
  }

  show(key, rings, color, now) {
    if (key === this.key) return;
    this.key = key;
    if (!key || !rings?.length) { this.hide(); return; }
    this.mesh.geometry.dispose();
    this.mesh.geometry = bandGeometry(rings, 0.7, this.width, 0.32);
    this.mat.uniforms.uColor.value.set(color);
    this.mesh.visible = true;
    this.t0 = now;
  }

  hide() {
    this.key = null;
    this.mesh.visible = false;
  }

  /** Returns true while the halo is still animating (so the render loop keeps drawing). */
  update(now) {
    if (!this.mesh.visible) return false;
    const t = (now - this.t0) / 1000;
    const u = this.mat.uniforms;
    u.uOpacity.value = this.strength * Math.min(1, t / 0.35);
    const rippleT = this.rippleOn ? 2.4 : 0;
    if (t < rippleT) {
      u.uPhase.value = (t / 1.2) % 1;
      u.uRipple.value = 1 - t / rippleT;
    } else u.uRipple.value = 0;
    return t < Math.max(0.35, rippleT);
  }
}
