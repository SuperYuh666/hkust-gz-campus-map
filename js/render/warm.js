// Compiling while building.
//
// The first picture needs some forty shader programs. Ordered when the campus is finished, they keep the page waiting for the
// graphics driver, which had nothing to do until then. So they are ordered before the first stage of the building, for stand-ins:
// a tiny card of every material, written by the same mesh writer as the real thing. As soon as they are compiled (the driver does
// that beside the page: KHR_parallel_shader_compile, asked for with WebGLProgram.isReady of three.js) the stand-ins are drawn once
// through the whole pipeline, because a program is only finished for the layout of vertices and the kind of target it first meets.
import * as THREE from 'three';
import { Mesher } from '../build/mesher.js';
import { bakeWaiting, waitingMaterials } from './bake.js';
import { CASTERS } from './sun.js';
import { foliageMaterial, foliageDepthMaterial } from '../materials/foliage.js';
import { clearMaterial } from '../materials/glass.js';
import { Shine, shineMaterial } from '../materials/shine.js';
import { surfaceMaterial } from '../materials/surfaces.js';
import { waterMaterial } from '../materials/water.js';

const EPS = 0.001; // size of a stand-in, metres

function card({ rooms = false } = {}) {
  return new Mesher({ rooms, cap: 8 }).use(0).quad([0, 0, 0], [EPS, 0, 0], [EPS, EPS, 0], [0, EPS, 0]).geometry();
}
/** The same with the attributes of a plant (build/tree.js). */
function leaf() {
  const g = card(); g.deleteAttribute('aSurf');
  return g.setAttribute('aLeaf', new THREE.BufferAttribute(new Uint8Array(16), 4, true)).setAttribute('aOff', new THREE.BufferAttribute(new Int8Array(16), 4, true));
}

export class WarmUp {
  /** @param o mats: the materials the whole campus shares · sun, sky: the light and what hangs in the sky · passes: materials that fill a target */
  constructor(renderer, scene, camera, pipe, { mats, sun, sky, envSize, passes = [] }) {
    Object.assign(this, { renderer, scene, camera, pipe, sun });
    this.stage = 'ordered';
    const set = (this.set = new THREE.Scene()), own = [mats.surface, surfaceMaterial({ interior: true }), clearMaterial({ interior: true }), clearMaterial({ coated: true }), waterMaterial(), shineMaterial()];
    const plain = card(), pane = card({ rooms: true }), plant = leaf(), put = (o) => { o.frustumCulled = false; o.receiveShadow = true; set.add(o); return o; };
    // as far as the programs are concerned this is the picture of the sky that will light the campus
    const env = new THREE.CubeTexture(); env.isPMREMTexture = true;
    for (let lod = 0; envSize >> lod >= 8; lod++) env.mipmaps.push({ width: envSize >> lod, height: envSize >> lod });
    set.environment = env; set.fog = scene.fog;
    for (const m of [...own.slice(0, 5), mats.clear]) put(new THREE.Mesh(plain, m)).castShadow = m === mats.surface;
    put(new THREE.Mesh(pane, mats.glass)).castShadow = true;
    put(new Shine({ cap: 8 }).pool([0, 0, 0], EPS, '#ffffff', 1).mesh(own[5], { cast: false }));
    put(new THREE.InstancedMesh(plant, foliageMaterial(), 1)); const bare = put(new THREE.InstancedMesh(plant, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 1));
    bare.customDepthMaterial = foliageDepthMaterial(); bare.castShadow = true; bare.layers.set(CASTERS);
    for (const o of sky) put(o.clone());

    // what the shadow maps are drawn with: three.js shows them the back of everything, and no haze
    const casts = new THREE.Scene().add(new THREE.Mesh(plain, new THREE.MeshDepthMaterial({ side: THREE.BackSide })), new THREE.InstancedMesh(plant, bare.customDepthMaterial, 1));
    const fills = new THREE.Scene(); for (const m of [...passes, ...waitingMaterials()]) fills.add(new THREE.Mesh(plain, m));

    const old = renderer.getRenderTarget();
    renderer.setRenderTarget(pipe.full.main);
    for (const s of [set, casts]) { s.add(sun); renderer.compile(s, camera); }
    scene.add(sun);
    renderer.compile(fills, camera);
    renderer.setRenderTarget(old);
  }

  /** Between two stages of the building. True once everything is done. `light`: takes the picture of the sky, `draw`: draws a frame of a scene. */
  tick(light, draw) {
    if (this.stage !== 'ordered') return true;
    const programs = this.renderer.info.programs;
    if (!programs.every((p) => p.isReady())) return false;
    this.stage = 'drawn';
    for (const p of programs) { p.getUniforms(); p.getAttributes(); } // the answers come at once now; after the first drawing they would have to wait for it
    light();
    bakeWaiting(this.renderer);
    const { set, sun, scene } = this;
    set.environment = scene.environment;
    set.add(sun); draw(set); scene.add(sun);
    const gl = this.renderer.getContext(); this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    return true;
  }

  /** While the driver finishes the programs for that first drawing (half a second), it does nothing else: a page that wanted to be painted now would have to wait for it. */
  get busy() {
    if (!this.fence) return false;
    const gl = this.renderer.getContext(); if (gl.getSyncParameter(this.fence, gl.SYNC_STATUS) !== gl.SIGNALED && !gl.isContextLost()) return true;
    gl.deleteSync(this.fence); this.fence = null; return false;
  }
}
