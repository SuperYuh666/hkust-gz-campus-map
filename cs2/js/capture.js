// Takes buildings that the campus map models in detail (hub, library, administration building) out of a built
// CampusBuilder and files their triangles into a GameScene by material slot. Runs in the browser, after
// prepareBuilder() and the builder's own build. Façade fins are left out: the blockout keeps volumes, slab bands and
// roofs, which is what matters for play.
import * as THREE from 'three';

/** Tags the builder's base materials (clones keep the tag) and marks the meshes made by buildBridges. Call before building. */
export function prepareBuilder(B) {
  for (const [k, m] of Object.entries(B.M)) m.userData.base = k;
  const build = B.buildBridges.bind(B);
  B.buildBridges = () => {
    const before = new Set(B.groups.buildings.children);
    build();
    for (const c of B.groups.buildings.children) if (!before.has(c)) c.userData.bridge = true;
  };
}

const BASE_SLOT = {
  white: 'white', roof: 'roof', labRoof: 'roof', greenRoof: 'grass', timber: 'timber', soffit: 'timber', mech: 'metal',
  ahu: 'metal', membrane: 'white', skylight: 'glass', arch: 'white', ceil: 'white', rail: 'railing', roofPath: 'paving',
  concrete: 'concrete', stone: 'paving',
};
const FACADE_SLOT = { hubglass: 'glass', labglass: 'glass', lantern: 'glass', admin: 'facade', libfin: 'facade', pent: 'facade', uac: 'facade' };

function slotOf(mat, B) {
  if (mat.userData.base) return BASE_SLOT[mat.userData.base] || 'white';
  if (mat.map) for (const [k, F] of Object.entries(B.F)) if (F.map === mat.map) return FACADE_SLOT[k] || 'facade';
  return mat.map ? 'grass' : 'white'; // the hub's painted roof garden
}

const toMap = (v) => [v.x, -v.z, v.y]; // three.js (x, up, south) -> map (east, north, up)

/** Drops instanced boxes that are façade fins: thin, and taller than a slab band. */
function isFin(m) {
  const s = new THREE.Vector3();
  m.decompose(new THREE.Vector3(), new THREE.Quaternion(), s);
  return Math.min(s.x, s.z) < 0.4 && s.y > 1.3;
}

export function captureFeature(S, B, key, part = key) {
  const objs = B.featureObjects.get(key) || [];
  const v = new THREE.Vector3();
  let kept = 0, skipped = 0;
  for (const obj of objs) {
    if (obj.userData.bridge) { skipped++; continue; }
    obj.updateMatrixWorld(true);
    const geo = obj.geometry, pos = geo.attributes.position, idx = geo.index;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const tri = (i) => (idx ? idx.getX(i) : i);
    const count = idx ? idx.count : pos.count;
    const groups = geo.groups.length ? geo.groups : [{ start: 0, count, materialIndex: 0 }];
    const emit = (matrix) => {
      const pid = S.next();
      for (const g of groups) {
        const mat = mats[g.materialIndex ?? 0] || mats[0];
        if (!mat || mat.visible === false) continue;
        const slot = slotOf(mat, B);
        for (let i = g.start; i < Math.min(g.start + g.count, count); i += 3) {
          const pts = [0, 1, 2].map((k) => toMap(v.fromBufferAttribute(pos, tri(i + k)).applyMatrix4(matrix)));
          S.poly(part, slot, pts, pid);
        }
      }
    };
    if (obj.isInstancedMesh) {
      const im = new THREE.Matrix4(), w = new THREE.Matrix4();
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, im);
        if (isFin(im)) { skipped++; continue; }
        emit(w.multiplyMatrices(obj.matrixWorld, im));
        kept++;
      }
    } else { emit(obj.matrixWorld); kept++; }
  }
  return { kept, skipped };
}
