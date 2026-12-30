// Joins the two unmodified files of three.js (vendor/three/build/three.module.js, three.core.js) into the one the page loads:
// nothing left out, only without comments and with short names. 193 instead of 431 kB travel to the visitor.
// Run after changing the version of three.js (esbuild is fetched by npx, or name the program: ESBUILD=/path/to/esbuild):
//   node tools/vendor.mjs          write vendor/three/build/three.min.js
//   node tools/vendor.mjs --check  only tell whether it is up to date
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), build = path.join(root, 'vendor/three/build'), file = path.join(build, 'three.min.js');
const args = ['three.module.js', '--bundle', '--minify', '--format=esm', '--target=es2022', '--legal-comments=inline', '--charset=utf8'];
const made = execFileSync(...(process.env.ESBUILD ? [process.env.ESBUILD, args] : ['npx', ['--yes', 'esbuild@0.28.2', ...args]]), { cwd: build, maxBuffer: 1 << 26 });
if (fs.existsSync(file) && fs.readFileSync(file).equals(made)) console.log('three.min.js is up to date');
else if (process.argv.includes('--check')) { console.log('three.min.js is out of date: run node tools/vendor.mjs'); process.exitCode = 1; } else { fs.writeFileSync(file, made); console.log(`three.min.js written: ${made.length} bytes`); }
