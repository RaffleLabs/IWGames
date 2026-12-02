// Bundle budgets (gzip), enforced in CI. Run after `pnpm --filter @rafflelabs/iw-games build`.
//   each game's chunk      <= 60 KB   (not counting the shared kit and Pixi)
//   the shared kit          <= 40 KB   (index.js plus every shared chunk)
//   Pixi                    never bundled: it must stay an external, dynamic import
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const dist = new URL('../packages/iw-games/dist/', import.meta.url).pathname;
const gz = (file) => gzipSync(readFileSync(file), { level: 9 }).length;
const kb = (n) => (n / 1024).toFixed(1).padStart(6) + ' KB';
const js = (dir) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith('.js'))
        .map((f) => join(dir, f))
    : [];

let failed = false;
const row = (name, size, limit) => {
  const ok = size <= limit * 1024;
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(22)} ${kb(size)}  (limit ${limit} KB)`);
};

const kitFiles = [join(dist, 'index.js'), ...js(join(dist, 'shared'))];
row(
  'shared kit',
  kitFiles.reduce((n, f) => n + gz(f), 0),
  40,
);
for (const file of js(join(dist, 'games')))
  row('game: ' + file.split('/').pop().replace('.js', ''), gz(file), 60);

// Pixi may only be reached through the pixi-lib chunk, and that chunk only through import().
for (const file of [...kitFiles, ...js(join(dist, 'games'))]) {
  const code = readFileSync(file, 'utf8');
  const name = file.replace(dist, '');
  const isPixiLib = /pixi-lib/.test(name);
  if (!isPixiLib && /from\s*["']pixi\.js/.test(code)) {
    failed = true;
    console.log(`FAIL ${name} imports pixi.js statically`);
  }
  if (/from\s*["'][^"']*pixi-lib[^"']*["']/.test(code)) {
    failed = true;
    console.log(`FAIL ${name} imports the Pixi chunk statically (it must be import()ed on demand)`);
  }
  if (/class WebGLRenderer|class GraphicsContext/.test(code)) {
    failed = true;
    console.log(`FAIL ${name} has Pixi bundled into it`);
  }
  if (/import\(["'][^"']*pixi-lib/.test(code)) console.log(`     ${name} loads Pixi on demand`);
}
if (failed) process.exit(1);
console.log('All bundle budgets met.');
