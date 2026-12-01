// Plays one ticket of a game and saves a frame at set moments, to review how a reveal reads.
//   node scripts/filmstrip.mjs <game> <force> <outPrefix> [ms,ms,...]
import { chromium } from '@playwright/test';
const [game, force, out, times = '300,1100,2100,3300'] = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: process.env.PW_CHROME || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  hasTouch: true,
});
await page.goto(
  `http://localhost:${process.env.PORT || 4173}/?bare=1&frame=full&dark=1&tickets=1&title=0&seed=rv&game=${game}&force=${force}`,
);
const state = (s) =>
  page.waitForFunction(
    (l) => l.includes(document.querySelector('.iw-root')?.getAttribute('data-iw-state')),
    s,
    { timeout: 40000 },
  );
await state(['ready']);
if (['slots', 'plinko', 'pinata', 'whack'].includes(game))
  await page.locator('[data-pixi="ready"]').waitFor();
await page.waitForTimeout(900);
let n = 0;
const shot = () => page.screenshot({ path: `${out}-${n++}.png` });
await shot();
const act = (name) => page.locator(`[data-iw-action="${name}"]`);
const tap = (sel) => page.locator(sel).first().dispatchEvent('click');
const t0 = Date.now();
const frames = times.split(',').map(Number);
const due = async () => {
  while (frames.length && Date.now() - t0 >= frames[0]) {
    frames.shift();
    await shot();
  }
};
const steps = {
  scratch: async () => {
    const box = await page.locator('[data-iw-stage]').boundingBox();
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.3);
    await page.mouse.down();
    for (let i = 0; i <= 60; i++) {
      await page.mouse.move(
        box.x + box.width * (0.2 + 0.6 * ((i % 20) / 20)),
        box.y + box.height * (0.25 + 0.5 * (i / 60)),
      );
      await page.waitForTimeout(40);
      await due();
    }
    await page.mouse.up();
    if (
      await act('scratch-all')
        .isVisible()
        .catch(() => false)
    )
      await act('scratch-all')
        .click()
        .catch(() => {});
  },
  wheel: () => act('spin').click(),
  slots: () => act('spin').click(),
  plinko: () => act('drop').click(),
  gems: async () => {
    for (const t of [0, 5, 10, 15, 3, 12, 7, 9]) {
      await page
        .locator(`[data-tile="${t}"]`)
        .click({ timeout: 1500 })
        .catch(() => {});
      await page.waitForTimeout(380);
      await due();
    }
  },
  bingo: async () => {
    for (let i = 0; i < 14; i++) {
      await act('call')
        .click({ timeout: 1500 })
        .catch(() => {});
      await page.waitForTimeout(300);
      await due();
    }
  },
  pinata: async () => {
    for (let i = 0; i < 6; i++) {
      await act('hit')
        .click({ timeout: 1200 })
        .catch(() => {});
      await page.waitForTimeout(450);
      await due();
    }
  },
  whack: async () => {
    for (const h of [4, 1, 7, 3, 5, 0, 8]) {
      await page
        .locator(`[data-hole="${h}"]`)
        .click({ timeout: 1200 })
        .catch(() => {});
      await page.waitForTimeout(420);
      await due();
    }
  },
  claw: () => act('grab').click(),
  duck: () => tap('[data-duck="2"]'),
  balloon: async () => {
    for (const b of [0, 5, 10]) {
      await tap(`[data-balloon="${b}"]`).catch(() => {});
      await page.waitForTimeout(650);
      await due();
    }
  },
};
await steps[game]();
while (frames.length) {
  await page.waitForTimeout(60);
  await due();
}
await state(['revealed', 'summary']);
await page.waitForTimeout(350);
await shot();
await page.waitForTimeout(1400);
await shot();
console.log(game, force, n, 'frames');
await browser.close();
