// Shared by the CS2 tools: a static server for the repository and a headless Chromium on cs2/index.html.
// Works on Windows, macOS and Linux. Set CHROMIUM_PATH to use a Chromium other than Playwright's own.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

export const REPO = path.resolve(fileURLToPath(new URL('../../', import.meta.url)));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
};

/** Serves the repository on an unused local port. */
export function serve(root = REPO) {
  const server = http.createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(root, p);
      if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' });
      res.end(body);
    } catch { res.writeHead(404).end(); }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((r) => server.close(r)),
  })));
}

/** Opens cs2/index.html headlessly and waits until the blockout is built. Returns { page, messages, close }. */
export async function openCs2({ viewport = { width: 1400, height: 900 } } = {}) {
  const srv = await serve();
  // WebGL: Metal on macOS; elsewhere the GPU if Chromium finds one, else its software renderer
  const args = process.platform === 'darwin' ? ['--use-angle=metal', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({ args, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  const page = await browser.newPage({ viewport });
  const messages = [];
  page.on('pageerror', (e) => messages.push(`[pageerror] ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') messages.push(`[${m.type()}] ${m.text()}`); });
  const close = async () => { await browser.close(); await srv.close(); };
  await page.goto(`${srv.url}/cs2/index.html`);
  try {
    await page.waitForFunction(() => window.__cs2Ready === true, null, { timeout: 180000 });
  } catch {
    await close();
    throw new Error(`cs2/index.html did not finish building:\n${messages.join('\n')}`);
  }
  return { page, messages, close };
}
