// Writes the files Hammer imports (cs2/export/*.fbx, .obj, .mtl) from cs2/index.html.   npm run export
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { REPO, openCs2 } from './lib.mjs';

const { page, messages, close } = await openCs2();
try {
  const rep = await page.evaluate(() => window.__cs2.report);
  console.log(`${rep.nodes} meshes, ${rep.polys} faces (${rep.tris} triangles)`);
  console.log(`Hammer bounds: min ${rep.boundsHammer.min.join(', ')}  max ${rep.boundsHammer.max.join(', ')}`);
  const files = await page.evaluate(() => window.__cs2.files());
  const dir = path.join(REPO, 'cs2', 'export');
  await mkdir(dir, { recursive: true });
  for (const [name, text] of Object.entries(files)) {
    await writeFile(path.join(dir, name), text);
    console.log(`  ${name.padEnd(30)} ${(text.length / 1e6).toFixed(2)} MB`);
  }
  if (messages.length) console.log(messages.join('\n'));
} finally {
  await close();
}
