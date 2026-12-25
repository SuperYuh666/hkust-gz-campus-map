// CS2 blockout of the teaching area: builds it, shows it, and writes the files Hammer imports (FBX, OBJ + MTL).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GEO } from '../../js/data/campus-geo.js';
import { FEATURES, CATEGORIES } from '../../js/data/campus-info.js';
import { CampusBuilder } from '../../js/builders.js';
import { GameScene, prism, triangulate } from './mesh.js';
import { writeFBX, writeOBJ, writeMTL, HU, SLOT_COLORS } from './writers.js';
import { prepareBuilder, captureFeature } from './capture.js';
import { buildTeaching, CAPTURED, hallFrame } from './teaching.js';

const params = new URLSearchParams(location.search);
const status = (t) => { const el = document.getElementById('status'); if (el) el.textContent = t; };

// ---------------------------------------------------------------- build
function buildAll() {
  status('正在生成网页地图里的中枢、图书馆和行政楼…');
  const B = new CampusBuilder(new THREE.Scene(), GEO, FEATURES, CATEGORIES);
  prepareBuilder(B);
  B.buildAll();
  status('正在生成教学区…');
  const S = new GameScene();
  const captured = {};
  const { F, ground } = buildTeaching(S, {
    hubCentre: B.hubCentre, hubRoof: B.hubRoof,
    captureSpecial: (scene) => { for (const k of CAPTURED) captured[k] = captureFeature(scene, B, k); },
  });
  return { S, F, ground, captured };
}

/** The part of the map around W1: W1, LW1, the High Bay, their two walkways and a patch of ground. */
function subsetW1(S, F) {
  const T = new GameScene();
  const keep = (part) => /^(W1_|LW1_|HighBay)/.test(part) || /^Link_(ADMIN|HUB)_(0|5)$/.test(part);
  for (const n of S.nodes.values()) if (keep(n.part)) T.nodes.set(n.name, n);
  T.pid = S.pid;
  const c = F.P(-40, -30), r = 110;
  prism(T, 'Ground', [[c[0] - r, c[1] - r], [c[0] + r, c[1] - r], [c[0] + r, c[1] + r], [c[0] - r, c[1] + r]], -0.4, 0, { top: 'ground', side: 'ground', bottom: null });
  T.markers = S.markers;
  return T;
}

/** Scale and axis test: a 64-unit cube, a 72-unit pillar (player height) to the east, an arrow to the north, a 256-unit bar along +X. */
function scaleTest() {
  const T = new GameScene(), u = (v) => v / HU;
  const box = (part, slot, x0, y0, x1, y1, z0, z1) => prism(T, part, [[u(x0), u(y0)], [u(x1), u(y0)], [u(x1), u(y1)], [u(x0), u(y1)]], u(z0), u(z1), { side: slot, top: slot, bottom: slot });
  box('cube_64u', 'concrete', -32, -32, 32, 32, 0, 64);
  box('pillar_72u_east', 'turquoise', 120, -8, 136, 8, 0, 72);
  box('bar_256u_east', 'metal', 0, -136, 256, -128, 0, 8);
  prism(T, 'arrow_north', [[u(-24), u(96)], [u(24), u(96)], [u(0), u(160)]], 0, u(16), { side: 'water', top: 'water', bottom: 'water' });
  return T;
}

// ---------------------------------------------------------------- view
function sceneMeshes(S) {
  const group = new THREE.Group();
  const mats = {};
  for (const node of S.nodes.values()) {
    if (!node.polys.length) continue;
    const pos = [];
    for (const p of node.polys) for (let i = 1; i < p.pts.length - 1; i++) for (const q of [p.pts[0], p.pts[i], p.pts[i + 1]]) pos.push(q[0], q[2], -q[1]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const c = SLOT_COLORS[node.slot] || [0.8, 0.8, 0.8];
    const see = ['glass', 'railing', 'net', 'water', 'playerclip'].includes(node.slot);
    mats[node.slot] ??= new THREE.MeshStandardMaterial({
      color: new THREE.Color(...c), roughness: 0.8, metalness: 0, flatShading: true, side: THREE.DoubleSide,
      transparent: see, opacity: node.slot === 'playerclip' ? 0.08 : see ? 0.35 : 1, depthWrite: !see,
    });
    const m = new THREE.Mesh(g, mats[node.slot]);
    m.userData = { part: node.part, slot: node.slot };
    m.castShadow = !see; m.receiveShadow = true;
    if (node.slot === 'playerclip') m.visible = false;
    group.add(m);
  }
  return group;
}

const VIEWS = (F) => {
  const top = (a, b, h) => { const c = F.P(a, b), up = F.P(a - 0.001, b); return { pos: [c[0], h, -c[1]], tgt: [c[0], 0, -c[1]], up: [up[0] - c[0], 0, -(up[1] - c[1])] }; };
  const eye = (a, b, z, la, lb, lz) => { const p = F.P(a, b), t = F.P(la, lb); return { pos: [p[0], z, -p[1]], tgt: [t[0], lz, -t[1]] }; };
  return {
    overview: { pos: [-320, 360, 420], tgt: [-20, 0, 0], cut: null },
    w1area: { pos: [...(() => { const p = F.P(55, 70); return [p[0], 120, -p[1]]; })()], tgt: (() => { const p = F.P(-10, -20); return [p[0], 0, -p[1]]; })(), cut: null },
    cut1: { pos: (() => { const p = F.P(48, 30); return [p[0], 85, -p[1]]; })(), tgt: (() => { const p = F.P(-12, -15); return [p[0], 0, -p[1]]; })(), cut: 4.2 },
    cut2: { pos: (() => { const p = F.P(48, 30); return [p[0], 85, -p[1]]; })(), tgt: (() => { const p = F.P(-12, -15); return [p[0], 4.8, -p[1]]; })(), cut: 9.0 },
    plan1: { ...top(-10, -8, 75), cut: 4.2 }, // the High Bay, W1's lobby and LW1 from above, ground floor
    plan2: { ...top(-10, -8, 75), cut: 9.0 }, // the same, first floor
    planW1: { ...top(-8, -55, 150), cut: 4.2 }, // the whole of W1, ground floor
    hall: { ...eye(-18, 18.5, 1.6, 8, 6, 2.6), cut: null }, // from the north-east corner of the hall toward the stair
    hallUp: { ...eye(-19, 3, 4.8 + 1.6, 6, 12, 4.5), cut: null }, // from the north studio over the void
    entrance: { ...eye(-1.5, 34, 1.6, -1.5, 15, 2.2), cut: null }, // forecourt, facing the hall's entrance
    lobby: { ...eye(-18, -1.5, 1.6, -5, -12, 1.6), cut: null },
    corridor: { ...eye(-12.5, -12, 1.6, -12.5, -80, 1.6), cut: null },
    lw1: { ...eye(-23, 5.5, 4.8 + 1.6, -30, 12, 5.5), cut: null },
    walkway: { ...eye(-27, 33, 4.8 + 1.6, -28, 8, 6), cut: null },
    admin: { ...eye(45, 2, 4.8 + 1.6, 7, -7, 6), cut: null },
  };
};

function startView(built, meshes) {
  const host = document.getElementById('viewport');
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.localClippingEnabled = false;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#cfdde6');
  const camera = new THREE.PerspectiveCamera(60, host.clientWidth / host.clientHeight, 0.1, 5000);
  const controls = new OrbitControls(camera, renderer.domElement);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a8a80', 1.3), new THREE.AmbientLight('#ffffff', 0.7));
  const sun = new THREE.DirectionalLight('#fff6e8', 2.0);
  sun.position.set(-200, 300, 150); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -350, right: 350, top: 350, bottom: -350, near: 10, far: 1200 });
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.3;
  scene.add(sun);
  scene.add(meshes);
  const views = VIEWS(built.F);
  const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6);
  const setCut = (h) => { renderer.clippingPlanes = h == null ? [] : [plane.set(new THREE.Vector3(0, -1, 0), h)]; sun.castShadow = h == null; };
  const setView = (name) => {
    const v = views[name];
    camera.up.set(...(v.up ? new THREE.Vector3(...v.up).normalize().toArray() : [0, 1, 0]));
    camera.position.set(...v.pos); controls.target.set(...v.tgt); controls.update();
    if (v.up) camera.lookAt(...v.tgt);
    setCut(v.cut);
    camera.fov = v.cut == null && v.pos[1] < 20 ? 75 : 45; camera.updateProjectionMatrix();
  };
  setView(params.get('view') || 'w1area');
  const loop = () => { renderer.render(scene, camera); requestAnimationFrame(loop); };
  loop();
  addEventListener('resize', () => { renderer.setSize(host.clientWidth, host.clientHeight); camera.aspect = host.clientWidth / host.clientHeight; camera.updateProjectionMatrix(); });
  // free camera for checking a spot: eye and target in the hall frame (a, b, z), optional section height
  const look = (eye, tgt, cut = null, fov = 70) => {
    const p = built.F.P(eye[0], eye[1]), t = built.F.P(tgt[0], tgt[1]);
    camera.up.set(0, 1, 0);
    if (Math.abs(eye[0] - tgt[0]) < 1e-3 && Math.abs(eye[1] - tgt[1]) < 1e-3) { const u = built.F.P(eye[0] - 1, eye[1]); camera.up.set(u[0] - p[0], 0, -(u[1] - p[1])).normalize(); }
    camera.position.set(p[0], eye[2], -p[1]); controls.target.set(t[0], tgt[2], -t[1]); controls.update(); camera.lookAt(t[0], tgt[2], -t[1]);
    camera.fov = fov; camera.updateProjectionMatrix(); setCut(cut);
  };
  return { setView, setCut, look, views, render: () => renderer.render(scene, camera) };
}

// ---------------------------------------------------------------- files
function files(built) {
  const out = {};
  const put = (name, S) => { out[`${name}.fbx`] = writeFBX(S); out[`${name}.obj`] = writeOBJ(S, `${name}.mtl`); out[`${name}.mtl`] = writeMTL(S); };
  put('hkust_gz_teaching_area', built.S);
  put('w1_highbay_area', subsetW1(built.S, built.F));
  put('scale_test', scaleTest());
  return out;
}

function report(built) {
  const st = built.S.stats(), b = built.S.bounds();
  const hu = (v) => Math.round(v * HU);
  const spawns = built.S.markers.filter((m) => m.kind === 'spawn').map((m) => ({ name: m.name, zh: m.zh, hammer: [hu(m.at[0]), hu(m.at[1]), hu(m.z) + 16] }));
  const slots = {};
  for (const n of built.S.nodes.values()) slots[n.slot] = (slots[n.slot] || 0) + n.polys.length;
  return { ...st, slots, captured: built.captured, boundsHammer: { min: b.min.map(hu), max: b.max.map(hu) }, spawns };
}

// ---------------------------------------------------------------- page
const built = buildAll();
const rep = report(built);
const meshes = sceneMeshes(built.S); // also used without a view, by the walk test in tools/cs2
meshes.updateMatrixWorld(true);
let view = null;
try { view = startView(built, meshes); } catch (e) { console.warn('no 3D view:', e.message); }
status(`${rep.nodes} 个网格 · ${rep.polys.toLocaleString()} 个面${view ? '' : ' · 浏览器不支持 WebGL，无法预览，仍可下载'}`);
const download = (name, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' })); a.download = name; a.click(); };
let cache = null;
const getFiles = () => (cache ??= files(built));
document.querySelectorAll('[data-file]').forEach((el) => el.addEventListener('click', () => { const f = getFiles(); for (const n of el.dataset.file.split(' ')) download(n, f[n]); }));
document.querySelectorAll('[data-view]').forEach((el) => el.addEventListener('click', () => view?.setView(el.dataset.view)));
// hooks for the headless tools in tools/cs2 (export, walk test, screenshots)
window.__cs2 = { report: rep, files: getFiles, frame: built.F, meshes, layout: built.S.layout, THREE, view: !!view,
  setView: (v) => view?.setView(v), setCut: (h) => view?.setCut(h), look: (...a) => view?.look(...a), render: () => view?.render() };
window.__cs2Ready = true;
