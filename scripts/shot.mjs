// Ad-hoc screenshot helper for looking at a game by hand:
//   node scripts/shot.mjs "<query string>" out.png [waitForState] [width] [height] [action]   (action: click=sel;tap=sel;wait=ms;key=K)
import { chromium } from '@playwright/test';
const [query, out, waitState = 'ready', w = '375', h = '667', action = ''] = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: process.env.PW_CHROME || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({
  viewport: { width: +w, height: +h },
  deviceScaleFactor: 2,
  hasTouch: true,
});
page.on(
  'console',
  (m) =>
    (m.type() === 'error' || m.type() === 'warning') &&
    !m.text().includes('GL Driver') &&
    console.log('[console]', m.type(), m.text()),
);
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://localhost:${process.env.PORT || 5173}/?bare=1&${query}`);
const root = page.locator('.iw-root').first();
await root.waitFor();
for (const a of action.split(';').filter(Boolean)) {
  const kind = a.slice(0, a.indexOf('='));
  const arg = a.slice(a.indexOf('=') + 1);
  if (kind === 'click') await page.locator(arg).first().click();
  // For things that never hold still (a real click waits for the target to stop moving).
  if (kind === 'tap') await page.locator(arg).first().dispatchEvent('click');
  if (kind === 'wait') await page.waitForTimeout(+arg);
  if (kind === 'key') await page.keyboard.press(arg);
}
if (waitState !== 'none')
  await page.waitForFunction(
    (s) => document.querySelector('.iw-root')?.getAttribute('data-iw-state') === s,
    waitState,
    { timeout: 30000 },
  );
if (waitState === 'revealed') await page.waitForTimeout(700);
await page.screenshot({ path: out });
console.log(out, await root.getAttribute('data-iw-state'), await root.getAttribute('data-iw-outcome'));
await browser.close();
