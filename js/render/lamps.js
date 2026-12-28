// Light of the street lamps on the ground, baked once into a map of the campus: every lamp adds its pool of light.
// Stored as a square root, so that eight bits are enough; chunks.js reads it back.
import * as THREE from 'three';
import { SHARED } from './chunks.js';
import { drawPass } from './bake.js';

let passes = null;
/** The two materials of the map: the pools of light, and their sum as a square root. */
export function lampPasses() {
  if (passes) return passes;
  const mat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
    uniforms: { rect: { value: new THREE.Vector4() } },
    vertexShader: 'in vec3 position; in vec4 spot; in vec3 light; uniform vec4 rect; out vec2 vP; out vec3 vL; out vec2 vR; void main() { vP = position.xy * spot.z; vL = light; vR = spot.zw; vec2 q = (spot.xy + vP - rect.xy) / rect.zw; gl_Position = vec4(q * 2.0 - 1.0, 0.0, 1.0); }',
    fragmentShader: 'precision highp float; in vec2 vP; in vec3 vL; in vec2 vR; out vec4 o; void main() { float d = length(vP), h = vR.y, e = pow(h * h / (h * h + d * d), 1.5) * smoothstep(vR.x, vR.x * 0.45, d); o = vec4(vL * e * 0.16, 1.0); }',
  });
  const enc = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { t: { value: null } }, vertexShader: 'in vec3 position; out vec2 v; void main() { v = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'precision highp float; in vec2 v; uniform sampler2D t; out vec4 o; void main() { o = vec4(sqrt(min(texture(t, v).rgb, vec3(1.0))), 1.0); }' });
  return (passes = [mat, enc]);
}

export function bakeLamps(renderer, spots, { cell = 1.1, pad = 30, max = 2048 } = {}) {
  if (!spots.length) return null;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const s of spots) { x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); z0 = Math.min(z0, -s.y); z1 = Math.max(z1, -s.y); }
  x0 -= pad; z0 -= pad; x1 += pad; z1 += pad;
  const w = x1 - x0, h = z1 - z0, W = Math.min(max, Math.ceil(w / cell)), Hh = Math.min(max, Math.ceil(h / cell));
  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new Float32Array(spots.length * 4), b = new Float32Array(spots.length * 3), c = new THREE.Color();
  spots.forEach((s, i) => { a.set([s.x, -s.y, s.r, Math.max(1.2, s.h)], i * 4); c.set(s.color || '#ffd9a8').multiplyScalar(s.power ?? 1); b.set([c.r, c.g, c.b], i * 3); });
  quad.setAttribute('spot', new THREE.InstancedBufferAttribute(a, 4)); quad.setAttribute('light', new THREE.InstancedBufferAttribute(b, 3)); quad.instanceCount = spots.length;
  const [mat, enc] = lampPasses(); mat.uniforms.rect.value.set(x0, z0, w, h);
  const sum = new THREE.WebGLRenderTarget(W, Hh, { type: THREE.HalfFloatType, depthBuffer: false }), out = new THREE.WebGLRenderTarget(W, Hh, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mesh = new THREE.Mesh(quad, mat); mesh.frustumCulled = false; scene.add(mesh);
  enc.uniforms.t.value = sum.texture;
  const old = renderer.getRenderTarget(), auto = renderer.autoClear, col = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(), sm = renderer.shadowMap.needsUpdate;
  renderer.autoClear = true; renderer.setClearColor(0, 1); renderer.shadowMap.needsUpdate = false;
  renderer.setRenderTarget(sum); renderer.render(scene, cam);
  drawPass(renderer, enc, out);
  renderer.setRenderTarget(old); renderer.autoClear = auto; renderer.setClearColor(col, al); renderer.shadowMap.needsUpdate = sm;
  sum.dispose(); quad.dispose(); mat.dispose(); enc.dispose(); passes = null;
  SHARED.uLampMap.value = out.texture; SHARED.uLampRect.value.set(x0, z0, 1 / w, 1 / h);
  return out;
}
