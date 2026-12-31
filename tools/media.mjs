// Renders the pictures of README.md into docs/: stills, animated clips and two screenshots of the interface. Everything in them is
// drawn by the map itself; no photographs. Needs Playwright once: npm install and npx playwright install chromium in tools/cs2.
//   node tools/media.mjs               all of them, in about two minutes on a computer with a graphics card
//   node tools/media.mjs garden walk   only these
// A full set adds about 15 MB to the history of the repository, so run it after changes that show, not after every one.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { REPO, serve } from './cs2/lib.mjs';

const { chromium } = createRequire(new URL('./cs2/', import.meta.url))('playwright');
const DAY = [2026, 9, 20], OUT = path.join(REPO, 'docs'), only = process.argv.slice(2);

/** Map coordinates of a point in the frame of W1: s from the garden outwards, t to the north (js/data/wing-plan.js). */
const w1 = (s, t) => [-79.96 - 0.96001 * s + 0.27996 * t, -35.3 + 0.27996 * s + 0.96001 * t];
/** The same in the frame of W2. */
const w2 = (s, t) => [-67.23 - 0.90834 * s + 0.41822 * t, 9.64 + 0.41822 * s + 0.90834 * t];
/** And of a point on the axis of the campus: d along it from the ceremonial plaza to the library, e to its right. */
const axis = (d, e = 0) => [-105 + 0.4947 * d + 0.8691 * e, -164 + 0.8691 * d - 0.4947 * e];

// Stills: the hour, the eye and the point it looks at [x, y, height], the vertical field of view. Inside: seen by somebody walking; cut: with
// the storeys above the rooms of W1 taken away.
const STILLS = {
  garden: { hour: 14.5, eye: [-62, -116, 24], at: [8, 8, 9], fov: 56 },
  library: { hour: 14, eye: [-36, 2, 24], at: [46, 112, 15], fov: 58 },
  sports: { hour: 15.5, eye: [575, -320, 72], at: [372, -185, 4], fov: 42 },
  dorms: { hour: 15, eye: [-40, -470, 75], at: [190, -330, 14], fov: 45 },
  wings: { hour: 15, eye: [-330, 130, 60], at: [-100, 62, 16], fov: 40 },
  night: { hour: 19.3, eye: [-36, 2, 24], at: [46, 112, 15], fov: 58 },
  hall: { hour: 14, eye: [...w1(28.9, 26.7), 1.9], at: [...w1(44, 28.6), 3.3], fov: 72, inside: true },
  corridor: { hour: 14, eye: [...w1(55.2, 20), 1.75], at: [...w1(66, 19.6), 1.72], fov: 76, inside: true },
  link: { hour: 14, eye: [...w2(97, -15.2), 1.65], at: [...w2(101.8, -12.95), 1.4], fov: 80, inside: true },
  yard: { hour: 15, eye: [-199, 37, 1.8], at: [-176, 27, 3], fov: 64 },
  center: { hour: 10, eye: [-203.5, -39, 39], at: [-184.6, -5.6, 1], fov: 32, cut: true },
  workshop: { hour: 14, eye: [...w1(104.4, -0.2), 1.8], at: [...w1(113.6, -7.4), 1.1], fov: 62, inside: true },
  laboratory: { hour: 14, eye: [...w1(118.4, 6.2), 1.75], at: [...w1(121.9, 0.14), 1.05], fov: 62, inside: true },
  office: { hour: 14, eye: [...w1(98.3, 11.35), 1.72], at: [...w1(98.05, 4.6), 1.02], fov: 62, inside: true },
};

/** Smooth curve through values given at certain places: [[place, [numbers]], …]. */
function curve(keys, x) {
  const n = keys.length - 1; let i = 0; while (i < n - 1 && x > keys[i + 1][0]) i++;
  const [t0, a] = keys[i], [t1, b] = keys[i + 1], h = t1 - t0, u = Math.min(1, Math.max(0, (x - t0) / h)), u2 = u * u, u3 = u2 * u;
  const slope = (j, k) => { const p = keys[Math.max(0, j - 1)], q = keys[Math.min(n, j + 1)]; return (q[1][k] - p[1][k]) / (q[0] - p[0]); };
  return a.map((v, k) => (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * slope(i, k) + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * slope(i + 1, k));
}
const frames = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));

/** A walk along points [s, t, height looked at] in W1, at an even pace, the eyes on what comes in the next metres. */
function stroll(points, n, ahead) {
  const keys = points.map((q, k) => [k, q]), way = [], fine = 20000; let length = 0;
  for (let i = 0; i <= fine; i++) { const p = curve(keys, i / fine * (points.length - 1)), o = way.at(-1)?.[1]; if (o) length += Math.hypot(p[0] - o[0], p[1] - o[1]); way.push([length, p]); }
  const [[l0, a], [l1, b]] = [way.at(-300), way.at(-1)], out = b.map((v, k) => (k < 2 ? (v - a[k]) / (l1 - l0) : 0)); // straight on beyond the end
  const at = (d) => { if (d >= length) return b.map((v, k) => v + out[k] * (d - length)); let i = 0, j = fine; while (j - i > 1) { const m = (i + j) >> 1; if (way[m][0] > d) j = m; else i = m; } return way[i][1]; };
  return frames(n, (x) => {
    const p = at(x * length), look = [0, 0, 0]; for (let j = 0; j < 9; j++) at(x * length + ahead * (0.5 + j / 8)).forEach((v, k) => { look[k] += v / 9; });
    return { eye: [...w1(p[0], p[1]), 1.75], at: [...w1(look[0], look[1]), look[2]], fov: 70, hour: 14 };
  });
}

// Clips: `ms` a frame; the last `blend` frames dissolve into the first ones, so that the clip runs round without a jump.
const FLIGHT = [ // place on the axis and height of the eye and of the point it looks at, field of view
  [0, [-205, 30, 30, 12, 48]], [0.3, [-110, 40, 62, 14, 50]], [0.55, [-10, 64, 150, 8, 52]], [0.75, [70, 66, 240, 8, 53]], [1, [150, 50, 300, 12, 55]]];
const HOURS = [[0, [5.55]], [0.2, [6.9]], [0.36, [9]], [0.55, [13.5]], [0.72, [16.9]], [0.88, [18.25]], [1, [19.6]]]; // slower at dawn and at dusk
const WAY = [ // from the main entrance through the lobby and the High Bay into the corridor
  [11.6, 28, 2.1], [14.5, 26.7, 2.2], [18.4, 23.6, 2.3], [22.3, 23, 2.3], [26.6, 25.6, 2.4], [30, 26, 2.6], [35, 25.2, 2.8], [40, 25, 2.8], [43.4, 23.7, 2.4],
  [46.2, 21, 2], [49.4, 20.15, 1.8], [53, 20.15, 1.8], [60, 20.2, 1.8], [70, 20.2, 1.8], [80, 20.25, 1.8], [86.65, 20.42, 1.8], [92, 20.4, 1.8], [97.2, 20.6, 1.8]];
const ROOMS = [ // from the corridor through office, laboratory and workshop of the Intelligent Autonomous Driving Center to the lane
  [90, 20.4, 1.8], [94, 20.35, 1.7], [96.3, 20, 1.6], [97.2, 18.9, 1.5], [97.3, 17.5, 1.45], [98, 16.1, 1.45], [100, 15.15, 1.45], [102.3, 14.75, 1.45], [105.2, 14.1, 1.45], [108.8, 13.85, 1.5], [113.6, 13.85, 1.5], [116.2, 13.4, 1.5], [116.3, 11.6, 1.45], [116.5, 9.4, 1.4],
  [117, 7.4, 1.35], [117.15, 5.6, 1.35], [117.5, 3.2, 1.3], [118.2, 1.3, 1.3], [119.8, 0.58, 1.3], [121.3, 1.1, 1.35], [122.9, 1, 1.4], [124.3, 1.2, 1.4], [125.1, 0.3, 1.4], [125.05, -0.8, 1.4], [123.6, -1.9, 1.4], [120.6, -2.1, 1.45],
  [116.6, -2.15, 1.5], [112.6, -2.05, 1.5], [109, -1.95, 1.5], [106.3, -2.4, 1.5], [104.75, -4, 1.45], [104.1, -6.4, 1.45], [103.7, -8.6, 1.45], [103.3, -10.4, 1.5], [103.2, -12.6, 1.55], [102.2, -15, 1.65], [99.4, -16.9, 1.8], [94.6, -17.4, 1.9], [88.6, -17.5, 2]];
const CLIPS = {
  fly: { ms: 71, blend: 8, list: () => frames(120, (x) => { const [d, h, D, H, fov] = curve(FLIGHT, x); return { eye: [...axis(d), h], at: [...axis(D), H], fov, hour: 16.2 }; }) },
  day: { ms: 83, blend: 8, list: () => frames(98, (x) => ({ eye: [-176, -300, 48], at: [-62, -98, 13], fov: 45, hour: curve(HOURS, x)[0] })) },
  walk: { ms: 71, blend: 8, inside: true, list: () => stroll(WAY, 168, 14) },
  rooms: { ms: 71, blend: 8, inside: true, list: () => stroll(ROOMS, 160, 7) },
};
const SCREENS = { ui: 'LIB', cutaway: 'HIGHBAY' }; // the page itself with this place selected

const srv = await serve(), done = [];
const browser = await chromium.launch({ args: process.platform === 'darwin' ? ['--use-angle=metal', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist'], ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
const want = (list) => Object.keys(list).filter((k) => !only.length || only.includes(k));
const save = (name, data) => { fs.writeFileSync(path.join(OUT, `${name}.webp`), data); done.push(`${name}.webp ${(data.length / 1048576).toFixed(2)} MB`); console.log(done.at(-1)); };

/** The map in a page of its own, once it is built. */
async function open(width, height, deviceScaleFactor = 1) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor });
  page.on('pageerror', (e) => { console.log(`[pageerror] ${e.message}`); process.exitCode = 1; });
  await page.goto(`${srv.url}/index.html?q=high`);
  await page.waitForFunction(() => window.__campusReady === true, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  return page;
}

/** Runs in the page: takes the frame loop out of the map's hands and adds window.__draw, which renders one finished view. */
async function prepare() {
  const app = window.campusApp, { SHARED } = await import('./js/render/chunks.js'), pause = () => new Promise((r) => { setTimeout(r, 1); });
  app.frame = () => {}; app.refine = () => {}; app.governScale = () => {}; app.scale = 1;
  const sheet = document.createElement('canvas'), ctx = sheet.getContext('2d', { alpha: false }), heads = []; let hour = null, clock = performance.now(), used = null; // `clock`: only ever runs forward
  async function light(day, h) { // sun, sky, mirror images and the bounced light of this hour, all of it before the first frame
    if (hour === h) return;
    hour = h; app.lighting.setDate(...day); app.lighting.setTime(h); for (let i = 0; i < 4; i++) app.lighting.update(performance.now() + i * 2000);
    app.lastRelief = -1e9; app.reliefDirty = true; app.bakeRelief(performance.now());
    for (let i = 0; app.bounce?.busy && i < 4000; i++) { app.bounce.step(); if (i % 12 === 11) await pause(); }
    if (app.bounce) SHARED.uBounceOn.value = 1;
  }
  /** view: { hour, eye, at, fov, inside, cut }, samples averaged; keep: number under which to remember it; mix: [such a number, its share]; ms: since the last frame of a clip. */
  window.__draw = async ({ view, day, samples, quality, keep, mix, ms }) => {
    await light(day, view.hour);
    const { camera, walk, controls, renderer, lighting } = app, [x, y, h] = view.eye;
    walk.enabled = !!view.inside; if (view.inside) { walk.pos = { x, y }; walk.eye = 1.7; }
    app.builder.setCutaway(!!view.cut);
    camera.fov = view.fov; camera.updateProjectionMatrix(); camera.position.set(x, h, -y); controls.target.set(view.at[0], view.at[2], -view.at[1]); camera.up.set(0, 1, 0); camera.lookAt(controls.target); camera.updateMatrixWorld();
    for (let i = 0, idle = 0; i < 3000 && idle < 3; i++) { app.showRooms(); idle = app.lightRooms(clock += 1000) ? 0 : idle + 1; if (i % 10 === 9) await pause(); }
    if (view.inside) { // who steps out of a room or into one takes half a second to get used to its light
      const goal = app.roomHere ? 1 : 0; used = used === null || !ms ? goal : used + Math.min(ms / 500, Math.max(-ms / 500, goal - used)); app.among = used; app.amongAt = clock; app.roomDirty = true; app.lightRooms(clock);
    }
    app.shadowDirty = true; app.fine = 0; app.prepareView(); app.pipe.restart({ cut: true });
    for (let i = 0; i < samples; i++) {
      if (i % 6 === 5) await pause();
      app.pipe.render(app.scene, camera, { still: true, beforeSample: (j) => { const a = j * 2.399963, r = Math.sqrt((j + 0.5) / samples) * 0.006; lighting.sun.shadow.disc.set(Math.cos(a) * r, Math.sin(a) * r); app.drawShadows(camera, true); } });
    }
    sheet.width = renderer.domElement.width; sheet.height = renderer.domElement.height; ctx.drawImage(renderer.domElement, 0, 0);
    if (keep !== undefined) { heads[keep] = await createImageBitmap(sheet); return null; }
    if (mix) { ctx.globalAlpha = mix[1]; ctx.drawImage(heads[mix[0]], 0, 0); ctx.globalAlpha = 1; }
    const blob = await new Promise((r) => { sheet.toBlob(r, 'image/webp', quality); }), url = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
    return url.slice(url.indexOf(',') + 1);
  };
}
const draw = async (page, job) => { const data = await page.evaluate((j) => window.__draw(j), { day: DAY, ...job }); return data && Buffer.from(data, 'base64'); };

/** Animated WebP of single pictures, each of them whole: differences between frames leave blocks in still areas. */
function animate(pictures, width, height, ms) {
  const chunk = (id, body) => { const head = Buffer.alloc(8); head.write(id, 'latin1'); head.writeUInt32LE(body.length, 4); return Buffer.concat([head, body, Buffer.alloc(body.length & 1)]); };
  const u24 = (b, v, at) => b.writeUIntLE(v, at, 3), size = Buffer.alloc(10), loop = Buffer.alloc(6); size[0] = 2; u24(size, width - 1, 4); u24(size, height - 1, 7);
  const list = pictures.map((file) => {
    let at = 12; while (file.toString('latin1', at, at + 4) !== 'VP8 ') at += 8 + file.readUInt32LE(at + 4) + (file.readUInt32LE(at + 4) & 1);
    const head = Buffer.alloc(16); u24(head, width - 1, 6); u24(head, height - 1, 9); u24(head, ms, 12); head[15] = 2;
    return chunk('ANMF', Buffer.concat([head, chunk('VP8 ', file.subarray(at + 8, at + 8 + file.readUInt32LE(at + 4)))]));
  });
  return chunk('RIFF', Buffer.concat([Buffer.from('WEBP'), chunk('VP8X', size), chunk('ANIM', loop), ...list]));
}

fs.mkdirSync(OUT, { recursive: true });
try {
  if (want(STILLS).length) {
    const page = await open(1600, 900); await page.evaluate(prepare);
    for (const name of want(STILLS)) save(name, await draw(page, { view: STILLS[name], samples: 32, quality: 0.9 }));
    await page.close();
  }
  if (want(CLIPS).length) {
    const [width, height] = [880, 495], page = await open(width, height); await page.evaluate(prepare);
    for (const name of want(CLIPS)) {
      const { ms, blend, inside, list } = CLIPS[name], views = list(), n = views.length, pictures = [];
      for (const [i, view] of views.entries()) {
        const back = i - (n - blend), data = await draw(page, { view: { ...view, inside }, samples: 16, quality: 0.62, ms, ...(i < blend ? { keep: i } : back >= 0 ? { mix: [back, (back + 1) / (blend + 1)] } : {}) });
        if (data) pictures.push(data);
      }
      save(name, animate(pictures, width, height, ms));
    }
    await page.close();
  }
  if (want(SCREENS).length) {
    const page = await open(1360, 800, 1.25), cdp = await page.context().newCDPSession(page);
    await page.evaluate((day) => { const app = window.campusApp; app.lighting.setDate(...day); app.lighting.setTime(15); app.invalidate(900); }, DAY); await page.waitForTimeout(3000);
    for (const name of want(SCREENS)) {
      await page.evaluate((key) => { const app = window.campusApp; app.select(key, { fly: true }); app.invalidate(900); }, SCREENS[name]); await page.waitForTimeout(6500);
      save(name, Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'webp', quality: 90 })).data, 'base64'));
    }
  }
} finally { await browser.close(); await srv.close(); }
console.log(`${done.length} pictures in ${OUT}`);
