// Screenshots of the preview's views into tools/cs2/shots/ (not committed), to look at changes without a browser.
//   npm run shots                     every view listed in cs2/js/app.js (VIEWS)
//   npm run shots -- hall lobby       only these
//   npm run shots -- --look=-18,18.5,1.6:8,6,2.6[:cut]   a free camera: eye a,b,z : target a,b,z [: section height]
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openCs2 } from './lib.mjs';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'shots');
await mkdir(dir, { recursive: true });
const args = process.argv.slice(2);
const { page, close } = await openCs2();
try {
  if (!(await page.evaluate(() => window.__cs2.view))) throw new Error('no WebGL in this browser, so no screenshots (the export and the walk test still work)');
  await page.addStyleTag({ content: '#panel { display: none !important; }' });
  const looks = args.filter((a) => a.startsWith('--look='));
  if (looks.length) {
    for (const [i, a] of looks.entries()) {
      const [eye, tgt, cut] = a.slice(7).split(':');
      await page.evaluate(([e, t, c]) => window.__cs2.look(e, t, c, 70), [eye.split(',').map(Number), tgt.split(',').map(Number), cut ? Number(cut) : null]);
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(dir, `look${i + 1}.png`) });
    }
  } else {
    const all = ['overview', 'w1area', 'cut1', 'cut2', 'plan1', 'plan2', 'planW1', 'hall', 'hallUp', 'entrance', 'lobby', 'corridor', 'lw1', 'walkway', 'admin'];
    for (const v of args.length ? args : all) {
      await page.evaluate((name) => window.__cs2.setView(name), v);
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(dir, `${v}.png`) });
    }
  }
  console.log(`screenshots in ${dir}`);
} finally {
  await close();
}
