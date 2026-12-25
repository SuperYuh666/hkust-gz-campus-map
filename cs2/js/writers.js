// FBX (ASCII 7.4) and OBJ writers for a GameScene. Coordinates go out in Hammer units: Valve's architecture scale,
// 1 foot = 16 units (1 m = 52.49 units), with Y up as Blender's FBX exporter writes it (x = east, y = up, z = south).
export const HU = 16 / 0.3048; // Hammer units per metre

// colours for viewers that show the FBX / OBJ materials (Hammer replaces them with its own materials)
export const SLOT_COLORS = {
  glass: [0.55, 0.72, 0.8], facade: [0.9, 0.9, 0.86], white: [0.95, 0.95, 0.93], roof: [0.78, 0.77, 0.74],
  grass: [0.55, 0.7, 0.42], paving: [0.85, 0.82, 0.76], timber: [0.6, 0.42, 0.3], metal: [0.38, 0.4, 0.42],
  railing: [0.75, 0.85, 0.88], floor: [0.86, 0.86, 0.84], wall: [0.93, 0.92, 0.9], turquoise: [0.24, 0.71, 0.77],
  net: [0.15, 0.16, 0.17], water: [0.2, 0.45, 0.6], ground: [0.78, 0.77, 0.72], furniture: [0.7, 0.6, 0.5],
  door: [0.45, 0.5, 0.55], screen: [0.1, 0.3, 0.5], concrete: [0.72, 0.72, 0.7], canal_bed: [0.45, 0.47, 0.42],
  carpet: [0.25, 0.27, 0.3], playerclip: [0.8, 0.3, 0.8],
};

const f = (v) => { const r = Math.round(v * 1000) / 1000; return Object.is(r, -0) ? '0' : String(r); };

/** Hammer-unit position with Y up: (x, z, -y) of map metres times HU. */
const out3 = ([x, y, z]) => [x * HU, z * HU, -y * HU];

function newell(pts) {
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}

/** Box-projected UVs, one texture repeat per 2 m. */
function uvOf(p, n) {
  const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
  if (az >= ax && az >= ay) return [p[0] / 2, p[1] / 2];
  if (ax >= ay) return [(n[0] > 0 ? p[1] : -p[1]) / 2, p[2] / 2];
  return [(n[1] > 0 ? -p[0] : p[0]) / 2, p[2] / 2];
}

/** Per node: welded vertex list (inside each primitive), polygons as index lists, normals and UVs per corner. */
function nodeArrays(node) {
  const verts = [], index = new Map(), polys = [], normals = [], uvs = [];
  for (const p of node.polys) {
    const n = newell(p.pts);
    const ids = p.pts.map((q) => {
      const k = `${p.pid}|${q[0].toFixed(4)}|${q[1].toFixed(4)}|${q[2].toFixed(4)}`;
      let i = index.get(k);
      if (i === undefined) { i = verts.length; verts.push(q); index.set(k, i); }
      return i;
    });
    polys.push(ids);
    for (const q of p.pts) { normals.push(n); uvs.push(uvOf(q, n)); }
  }
  return { verts, polys, normals, uvs };
}

// ---------------------------------------------------------------- FBX 7.4 ASCII
function fbxArray(lines, tabs, name, values) {
  lines.push(`${tabs}${name}: *${values.length} {`);
  // long arrays continue on unindented lines, each line ending with a comma (as the FBX SDK writes them)
  const chunks = [];
  for (let i = 0; i < values.length; i += 120) chunks.push(values.slice(i, i + 120).join(','));
  lines.push(`${tabs}\ta: ${chunks.join(',\n')}`);
  lines.push(`${tabs}} `);
}

// a fixed creation time (the OSM snapshot the geometry comes from) keeps the exports byte-for-byte reproducible
const STAMP = new Date(Date.UTC(2026, 11, 21, 7, 30, 51));

export function writeFBX(scene, { creator = 'HKUST(GZ) campus map, CS2 export', date = STAMP } = {}) {
  const nodes = [...scene.nodes.values()].filter((n) => n.polys.length);
  const slots = [...new Set(nodes.map((n) => n.slot))];
  const L = [];
  L.push('; FBX 7.4.0 project file', '; ' + creator, '; ----------------------------------------------------', '');
  L.push('FBXHeaderExtension:  {', '\tFBXHeaderVersion: 1003', '\tFBXVersion: 7400', '\tCreationTimeStamp:  {', '\t\tVersion: 1000',
    `\t\tYear: ${date.getUTCFullYear()}`, `\t\tMonth: ${date.getUTCMonth() + 1}`, `\t\tDay: ${date.getUTCDate()}`, `\t\tHour: ${date.getUTCHours()}`,
    `\t\tMinute: ${date.getUTCMinutes()}`, `\t\tSecond: ${date.getUTCSeconds()}`, '\t\tMillisecond: 0', '\t}', `\tCreator: "${creator}"`, '}');
  // Y up, Z front (toward the viewer), X right: the axes Blender writes by default. Units: inches (2.54 cm).
  L.push('GlobalSettings:  {', '\tVersion: 1000', '\tProperties70:  {',
    '\t\tP: "UpAxis", "int", "Integer", "",1', '\t\tP: "UpAxisSign", "int", "Integer", "",1',
    '\t\tP: "FrontAxis", "int", "Integer", "",2', '\t\tP: "FrontAxisSign", "int", "Integer", "",1',
    '\t\tP: "CoordAxis", "int", "Integer", "",0', '\t\tP: "CoordAxisSign", "int", "Integer", "",1',
    '\t\tP: "OriginalUpAxis", "int", "Integer", "",1', '\t\tP: "OriginalUpAxisSign", "int", "Integer", "",1',
    '\t\tP: "UnitScaleFactor", "double", "Number", "",2.54', '\t\tP: "OriginalUnitScaleFactor", "double", "Number", "",2.54',
    '\t}', '}');
  L.push('Documents:  {', '\tCount: 1', '\tDocument: 1000000000, "", "Scene" {', '\t\tProperties70:  {',
    '\t\t\tP: "SourceObject", "object", "", ""', '\t\t\tP: "ActiveAnimStackName", "KString", "", "", ""', '\t\t}', '\t\tRootNode: 0', '\t}', '}');
  L.push('References:  {', '}');
  L.push('Definitions:  {', '\tVersion: 100', `\tCount: ${1 + nodes.length * 2 + slots.length}`,
    '\tObjectType: "GlobalSettings" {', '\t\tCount: 1', '\t}',
    '\tObjectType: "Model" {', `\t\tCount: ${nodes.length}`, '\t}',
    '\tObjectType: "Geometry" {', `\t\tCount: ${nodes.length}`, '\t}',
    '\tObjectType: "Material" {', `\t\tCount: ${slots.length}`, '\t}', '}');
  L.push('Objects:  {');
  const conns = [];
  const matId = new Map(slots.map((s, i) => [s, 3000000001 + i]));
  nodes.forEach((node, i) => {
    const gid = 1000000001 + i, mid = 2000000001 + i;
    const { verts, polys, normals, uvs } = nodeArrays(node);
    L.push(`\tGeometry: ${gid}, "Geometry::${node.name}", "Mesh" {`);
    fbxArray(L, '\t\t', 'Vertices', verts.flatMap((v) => out3(v).map(f)));
    fbxArray(L, '\t\t', 'PolygonVertexIndex', polys.flatMap((ids) => ids.map((id, k) => (k === ids.length - 1 ? -id - 1 : id))));
    L.push('\t\tGeometryVersion: 124');
    L.push('\t\tLayerElementNormal: 0 {', '\t\t\tVersion: 101', '\t\t\tName: ""', '\t\t\tMappingInformationType: "ByPolygonVertex"', '\t\t\tReferenceInformationType: "Direct"');
    fbxArray(L, '\t\t\t', 'Normals', normals.flatMap(([x, y, z]) => [x, z, -y].map(f)));
    L.push('\t\t}');
    L.push('\t\tLayerElementUV: 0 {', '\t\t\tVersion: 101', '\t\t\tName: "UVMap"', '\t\t\tMappingInformationType: "ByPolygonVertex"', '\t\t\tReferenceInformationType: "IndexToDirect"');
    fbxArray(L, '\t\t\t', 'UV', uvs.flatMap((uv) => uv.map(f)));
    fbxArray(L, '\t\t\t', 'UVIndex', uvs.map((_, k) => k));
    L.push('\t\t}');
    L.push('\t\tLayerElementMaterial: 0 {', '\t\t\tVersion: 101', '\t\t\tName: ""', '\t\t\tMappingInformationType: "AllSame"', '\t\t\tReferenceInformationType: "IndexToDirect"');
    fbxArray(L, '\t\t\t', 'Materials', [0]);
    L.push('\t\t}');
    L.push('\t\tLayer: 0 {', '\t\t\tVersion: 100',
      '\t\t\tLayerElement:  {', '\t\t\t\tType: "LayerElementNormal"', '\t\t\t\tTypedIndex: 0', '\t\t\t}',
      '\t\t\tLayerElement:  {', '\t\t\t\tType: "LayerElementMaterial"', '\t\t\t\tTypedIndex: 0', '\t\t\t}',
      '\t\t\tLayerElement:  {', '\t\t\t\tType: "LayerElementUV"', '\t\t\t\tTypedIndex: 0', '\t\t\t}', '\t\t}');
    L.push('\t}');
    L.push(`\tModel: ${mid}, "Model::${node.name}", "Mesh" {`, '\t\tVersion: 232', '\t\tProperties70:  {',
      '\t\t\tP: "DefaultAttributeIndex", "int", "Integer", "",0', '\t\t}', '\t\tShading: T', '\t\tCulling: "CullingOff"', '\t}');
    conns.push(`\tC: "OO",${mid},0`, `\tC: "OO",${gid},${mid}`, `\tC: "OO",${matId.get(node.slot)},${mid}`);
  });
  for (const s of slots) {
    const c = SLOT_COLORS[s] || [0.8, 0.8, 0.8];
    L.push(`\tMaterial: ${matId.get(s)}, "Material::${s}", "" {`, '\t\tVersion: 102', '\t\tShadingModel: "phong"', '\t\tMultiLayer: 0',
      '\t\tProperties70:  {', `\t\t\tP: "DiffuseColor", "Color", "", "A",${c.map(f).join(',')}`, '\t\t}', '\t}');
  }
  L.push('}');
  L.push('Connections:  {', ...conns, '}');
  return L.join('\n') + '\n';
}

// ---------------------------------------------------------------- OBJ + MTL
export function writeOBJ(scene, mtlName, { creator = 'HKUST(GZ) campus map, CS2 export' } = {}) {
  const nodes = [...scene.nodes.values()].filter((n) => n.polys.length);
  const L = [`# ${creator}`, '# Hammer units (1 m = 52.49), Y up: x = east, y = up, z = south', `mtllib ${mtlName}`];
  let vBase = 1, nBase = 1;
  for (const node of nodes) {
    const { verts, polys, normals, uvs } = nodeArrays(node);
    L.push(`o ${node.name}`, `usemtl ${node.slot}`);
    for (const v of verts) L.push('v ' + out3(v).map(f).join(' '));
    for (const uv of uvs) L.push('vt ' + uv.map(f).join(' '));
    for (const [x, y, z] of normals) L.push('vn ' + [x, z, -y].map(f).join(' '));
    let corner = 0;
    for (const ids of polys) {
      L.push('f ' + ids.map((id) => { const c = nBase + corner++; return `${vBase + id}/${c}/${c}`; }).join(' '));
    }
    vBase += verts.length; nBase += normals.length;
  }
  return L.join('\n') + '\n';
}

export function writeMTL(scene) {
  const slots = [...new Set([...scene.nodes.values()].filter((n) => n.polys.length).map((n) => n.slot))];
  return slots.map((s) => { const c = SLOT_COLORS[s] || [0.8, 0.8, 0.8]; return `newmtl ${s}\nKd ${c.map(f).join(' ')}\n`; }).join('\n');
}
