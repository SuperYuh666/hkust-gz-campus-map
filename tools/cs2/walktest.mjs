// Walk test for the CS2 blockout. Along routes a player would take, checks that there is floor at the expected height
// and that a player-sized body (0.6 m wide, 1.37 m tall: 32 x 72 Hammer units) can pass between knee and head height.
// Routes are in the High Bay's frame (teaching.js, hallFrame): a across W1 (north -22 ... south), b along it (0 at the
// hall's back wall, negative toward W1's west end), z the floor level (0 or 4.8 m). Add a route for every new space.
//   npm run walk          (exit code 1 when a route is blocked)
import { openCs2 } from './lib.mjs';

const Z = 4.8;
const ROUTES = {
  'forecourt > entrance > back door 2 > lobby > north corridor': [[-1.5, 30, 0], [-1.5, 17, 0], [-5.5, 16, 0], [-16.5, 16, 0], [-16.5, 4, 0], [-12.5, 2.5, 0], [-12.5, -2, 0], [-12.5, -9, 0], [-12.5, -40, 0]],
  'back door 1 > lobby > north door': [[-19, 3, 0], [-19, -2.5, 0], [-20.5, -3.5, 0], [-20.5, -6, 0], [-25, -6, 0]],
  'lobby > south door': [[-12.5, -5, 0], [3, -5.5, 0], [10, -5.5, 0]],
  'north corridor > west lobby > west door': [[-12.5, -12, 0], [-12.5, -98, 0], [-2, -101, 0], [-2, -108, 0]],
  'south corridor': [[-2.5, -12, 0], [-2.5, -95, 0]],
  'through passage': [[-25, -43, 0], [9, -43, 0]],
  'hall > LW1 > LW1 east door': [[-18, 4.7, 0], [-25, 4.7, 0], [-29, 5.5, 0], [-29, 12, 0]],
  'LW1 > LW1 west door': [[-29, 5, 0], [-33, 4, 0], [-33, -3, 0]],
  'hall north > round the bleachers > south door': [[-1.5, 17, 0], [14, 17, 0], [15, 16.5, 0], [26, 16.5, 0]],
  'arch under the landing': [[5, 3, 0], [15, 3, 0]],
  'stair: hall': [[1.65, 6.1, 0], [9.95, 6.1, Z], [10.6, 6.1, Z]],
  '1F: studio > back door 1 > W1 lobby > admin walkway': [[-19, 1.5, Z], [-19, -3, Z], [-8, -3.5, Z], [3, -5.5, Z], [10, -6.2, Z], [30, -1.8, Z]],
  '1F: studio > LW1 > hub walkway': [[-20.5, 1.5, Z], [-20.5, 4.7, Z], [-24, 4.7, Z], [-28.5, 5, Z], [-28.5, 12, Z], [-27, 30, Z]],
  '1F: gallery loop to the stair top': [[-20.5, 17.5, Z], [-4, 17.6, Z], [12, 17.5, Z], [19.5, 17, Z], [19.5, 3, Z], [11, 2.5, Z], [10.5, 6.1, Z]],
  '1F: W1 north corridor': [[-12.5, -12, Z], [-12.5, -95, Z]],
  '1F: W1 south corridor': [[-2.5, -24.5, Z], [-2.5, -95, Z]],
};

const { page, close } = await openCs2({ viewport: { width: 800, height: 600 } });
let bad = 0;
try {
  // stairs come from the generated layout, so they follow any change to it
  const L = await page.evaluate(() => window.__cs2.layout);
  const stair = (name, s0, s1, w, along = 'b') => {
    const d = Math.sign(s1 - s0), P = (s, z) => (along === 'b' ? [w, s, z] : [s, w, z]);
    ROUTES[`stair: ${name}`] = [P(s0 + d * 0.15, 0), P(s1 - d * 0.05, Z), P(s1 + d * 1.0, Z)];
  };
  stair('W1 S1', ...L.w1Stairs.s1, L.w1Stairs.a);
  stair('W1 S2', ...L.w1Stairs.s2, L.w1Stairs.a);
  stair('W1 west end', L.w1Stairs.sw.bot, L.w1Stairs.sw.top, L.w1Stairs.sw.b, 'a');
  stair('LW1', L.lw1Stair.bot, L.lw1Stair.top, L.lw1Stair.b, 'a');

  const result = await page.evaluate((routes) => {
    const { THREE, meshes, frame: F } = window.__cs2;
    const solid = meshes.children.filter((m) => m.userData.slot !== 'playerclip' && m.userData.part !== 'Canal_water');
    const rc = new THREE.Raycaster();
    const W = (a, b, z) => { const p = F.P(a, b); return new THREE.Vector3(p[0], z, -p[1]); };
    const hit = (o, d, far) => { rc.set(o, d); rc.far = far; return rc.intersectObjects(solid, false)[0] || null; };
    const out = {};
    for (const [name, pts] of Object.entries(routes)) {
      const fails = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [a0, b0, z0] = pts[i], [a1, b1, z1] = pts[i + 1];
        const len = Math.hypot(a1 - a0, b1 - b0), n = Math.max(1, Math.ceil(len / 0.25));
        const la = -(b1 - b0) / len, lb = (a1 - a0) / len; // sideways, in the frame
        for (let k = 0; k < n; k++) {
          const at = (t) => [a0 + (a1 - a0) * t, b0 + (b1 - b0) * t, z0 + (z1 - z0) * t];
          const A = at(k / n), B = at((k + 1) / n);
          const down = hit(W(A[0], A[1], A[2] + 1.2), new THREE.Vector3(0, -1, 0), 3);
          const fz = down ? A[2] + 1.2 - down.distance : null;
          if (fz === null || Math.abs(fz - A[2]) > 0.3) {
            fails.push({ at: A, problem: fz === null ? 'no floor' : `floor at ${fz.toFixed(2)} m`, by: down ? `${down.object.userData.part}/${down.object.userData.slot}` : '' });
            continue;
          }
          body: for (const side of [-0.28, 0, 0.28]) for (const h of [0.45, 0.9, 1.3]) {
            const o = W(A[0] + la * side, A[1] + lb * side, fz + h), e = W(B[0] + la * side, B[1] + lb * side, fz + h + (B[2] - A[2]));
            const d = e.clone().sub(o), L2 = d.length(), x = hit(o, d.normalize(), L2);
            if (x) { fails.push({ at: A, problem: `blocked ${h} m up, ${side} m to the side`, by: `${x.object.userData.part}/${x.object.userData.slot}` }); break body; }
          }
        }
      }
      // one report per blocked stretch
      out[name] = fails.filter((f, i) => i === 0 || Math.hypot(f.at[0] - fails[i - 1].at[0], f.at[1] - fails[i - 1].at[1]) > 0.6).slice(0, 6);
    }
    return out;
  }, ROUTES);
  for (const [name, fails] of Object.entries(result)) {
    console.log(`${fails.length ? 'FAIL' : 'ok  '}  ${name}`);
    for (const f of fails) { console.log(`        at (${f.at.map((v) => v.toFixed(2)).join(', ')}): ${f.problem} ${f.by}`); bad++; }
  }
  console.log(bad ? `${bad} blocked spots` : `all ${Object.keys(result).length} routes walkable`);
} finally {
  await close();
}
process.exit(bad ? 1 : 0);
