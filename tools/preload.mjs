// Names every module of the map in index.html, so that the browser fetches all of them at once
// instead of discovering one import after another (each step costs a round trip to the server).
// Run after adding, moving or removing a module:
//   node tools/preload.mjs          rewrite the list
//   node tools/preload.mjs --check  only tell whether it is up to date
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), page = path.join(root, 'index.html');
const html = fs.readFileSync(page, 'utf8'), names = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
const IMPORT = /^\s*(?:import|export)\s*(?:[^'"`;=]*?\sfrom\s*)?['"]([^'"]+)['"]/gm;

/** File of an import, relative to the repository. */
function resolve(spec, from) {
  if (spec.startsWith('.')) return path.posix.join(path.posix.dirname(from), spec);
  const key = Object.keys(names).filter((k) => k === spec || (k.endsWith('/') && spec.startsWith(k))).sort((a, b) => b.length - a.length)[0];
  if (!key) throw new Error(`${from}: cannot resolve '${spec}'`);
  return path.posix.normalize(names[key] + spec.slice(key.length));
}

const list = ['js/main.js'], later = []; // later: what is asked for by import('…'), the builders of the campus; the renderer, which starts its work without them, goes before
const follow = (all) => { for (const file of all) for (const [, spec] of fs.readFileSync(path.join(root, file), 'utf8').matchAll(IMPORT)) { const f = resolve(spec, file); if (!list.includes(f) && !later.includes(f)) all.push(f); } };
follow(list);
for (const file of list) for (const [, spec] of fs.readFileSync(path.join(root, file), 'utf8').matchAll(/\bimport\('([^']+)'\)/g)) later.push(resolve(spec, file));
follow(later);

const link = (more) => (f) => `  <link rel="modulepreload" href="${f}"${more}>\n`;
const block = `<!-- every module of the map, written by tools/preload.mjs -->\n${list.map(link('')).join('')}${later.map(link(' fetchpriority="low"')).join('')}  <!-- /modules -->`;
const next = html.replace(/<!-- every module of the map[\s\S]*?<!-- \/modules -->/, () => block);
if (next === html) console.log(html.includes(block) ? `index.html is up to date (${list.length + later.length} modules)` : 'index.html has no place for the list');
else if (process.argv.includes('--check')) { console.log('index.html is out of date: run node tools/preload.mjs'); process.exitCode = 1; } else { fs.writeFileSync(page, next); console.log(`index.html now names ${list.length + later.length} modules`); }
