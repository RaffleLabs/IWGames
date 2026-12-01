// Takes the review screenshots: every game, win and loss, 3 brand colours, light and dark, mobile and
// desktop. Needs the built playground running on :4173 (`pnpm --filter playground preview`).
//   node scripts/gallery.mjs [outDir]   -> PNGs plus per-game contact sheets via scripts/montage.py
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] ?? 'shots/gallery';
mkdirSync(out, { recursive: true });
const GAMES = [
  'scratch',
  'wheel',
  'gems',
  'slots',
  'plinko',
  'bingo',
  'pinata',
  'whack',
  'claw',
  'duck',
  'balloon',
];
const COLOURS = ['6d28d9', 'e11d48', '0d9488'];
const browser = await chromium.launch({
  executablePath: process.env.PW_CHROME || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

async function play(page, game) {
  const act = (n) => page.locator(`[data-iw-action="${n}"]`);
  if (game === 'scratch') return act('scratch-all').click();
  if (game === 'wheel' || game === 'slots') return act('spin').click();
  if (game === 'plinko') return act('drop').click();
  if (game === 'gems')
    for (const t of [0, 5, 10, 15, 3, 12]) await page.locator(`[data-tile="${t}"]`).click();
  if (game === 'bingo') for (let i = 0; i < 12; i++) await act('call').click();
  if (game === 'pinata')
    for (let i = 0; i < 5; i++) {
      if (await act('hit').isDisabled()) break;
      await act('hit').click();
      await page.waitForTimeout(150);
    }
  if (game === 'whack') await page.locator('[data-hole="4"]').click();
}
const state = (page, s) =>
  page.waitForFunction((x) => document.querySelector('.iw-root')?.getAttribute('data-iw-state') === x, s, {
    timeout: 30000,
  });

for (const game of GAMES) {
  for (const [ci, color] of COLOURS.entries()) {
    for (const dark of [1, 0]) {
      for (const device of ci === 0 ? ['mobile', 'desktop'] : ['mobile']) {
        const page = await browser.newPage({
          viewport: device === 'mobile' ? { width: 390, height: 760 } : { width: 1000, height: 640 },
          deviceScaleFactor: 1,
          hasTouch: device === 'mobile',
        });
        const name = (moment) => `${out}/${game}-${color}-${dark ? 'dark' : 'light'}-${device}-${moment}.png`;
        await page.goto(
          `http://localhost:4173/?bare=1&game=${game}&color=${color}&dark=${dark}&tickets=2&force=win:t1,lose&title=${ci === 0 && dark ? 1 : 0}&seed=gallery`,
        );
        if (ci === 0 && dark) {
          await state(page, 'title');
          await page.waitForTimeout(400);
          await page.screenshot({ path: name('0-title') });
          await page.locator('[data-iw-title]').click();
        }
        await state(page, 'ready');
        await page.waitForTimeout(
          game === 'slots' || game === 'plinko' || game === 'pinata' || game === 'whack' ? 900 : 300,
        );
        await page.screenshot({ path: name('1-start') });
        await play(page, game);
        await page.waitForTimeout(game === 'whack' ? 2200 : 900);
        await page.screenshot({ path: name('2-mid') });
        await state(page, 'revealed');
        await page.waitForTimeout(700);
        await page.screenshot({ path: name('3-win') });
        await page.locator('[data-iw-next]').click();
        await state(page, 'ready');
        await play(page, game);
        await state(page, 'revealed');
        await page.waitForTimeout(500);
        await page.screenshot({ path: name('4-loss') });
        await page.locator('[data-iw-next]').click();
        await state(page, 'summary');
        await page.waitForTimeout(600);
        await page.screenshot({ path: name('5-summary') });
        await page.close();
      }
    }
  }
  console.log('done', game);
}
await browser.close();
