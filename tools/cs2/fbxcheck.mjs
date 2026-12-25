// Reads every cs2/export/*.fbx with three.js's own FBXLoader (a reader independent of our writer) and compares it with
// the OBJ written alongside: meshes, triangles, bounding box (Hammer units, Y up as written).   npm run fbx
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { REPO } from './lib.mjs';

const dir = path.join(REPO, 'cs2', 'export');
const names = (await readdir(dir)).filter((f) => f.endsWith('.fbx')).map((f) => f.slice(0, -4));
let bad = 0;
for (const name of names) {
  const buf = await readFile(path.join(dir, `${name}.fbx`));
  let group;
  try { group = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), ''); } catch (e) { console.log(`FAIL  ${name}.fbx does not parse: ${e.message}`); bad++; continue; }
  let meshes = 0, tris = 0;
  const box = new THREE.Box3();
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    box.union(new THREE.Box3().setFromObject(o));
  });
  let oTris = 0, oObjs = 0;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const l of (await readFile(path.join(dir, `${name}.obj`), 'utf8')).split('\n')) {
    if (l.startsWith('f ')) oTris += l.trim().split(/\s+/).length - 3;
    else if (l.startsWith('o ')) oObjs++;
    else if (l.startsWith('v ')) l.trim().split(/\s+/).slice(1).map(Number).forEach((v, k) => { min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v); });
  }
  const same = meshes === oObjs && tris === oTris && box.min.toArray().every((v, k) => Math.abs(v - min[k]) < 0.01) && box.max.toArray().every((v, k) => Math.abs(v - max[k]) < 0.01);
  if (!same) bad++;
  const r = (a) => a.map((v) => Math.round(v)).join(', ');
  console.log(`${same ? 'ok  ' : 'FAIL'}  ${name}.fbx: ${meshes} meshes, ${tris} triangles, box ${r(box.min.toArray())} .. ${r(box.max.toArray())}` +
    (same ? '' : `  (OBJ: ${oObjs} objects, ${oTris} triangles, box ${r(min)} .. ${r(max)})`));
}
process.exit(bad ? 1 : 0);
