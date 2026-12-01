import { expect, test } from '@playwright/test';
import { attr, GAMES, open, play, ready, root, waitState } from './helpers';

// Audit additions: failures of the network and of the device, checked in a real browser.

for (const game of ['scratch', 'plinko'] as const) {
  test(`${game}: a game chunk that fails to download shows a retry instead of breaking the page`, async ({
    page,
  }) => {
    let block = true;
    await page.route(new RegExp(`/assets/(${game}|index2?|Stage)-[^/]*\\.js`), (route) =>
      block && route.request().url().includes(`/${game}-`) ? route.abort() : route.continue(),
    );
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await open(page, game, { force: 'win:t2' });
    await expect(root(page)).toHaveAttribute('data-iw-state', 'error', { timeout: 15_000 });
    await expect(page.getByRole('alert')).toContainText('couldn’t load the game');
    block = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    await ready(page, game);
    await play(page, game);
    await waitState(page, 'revealed');
    expect(await attr(page, 'data-iw-outcome')).toBe('win:t2');
  });
}

test('sound: silent until the first tap, plays after it, and mute really stops it', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as {
      __audio: { contexts: number; voices: number };
      AudioContext: typeof AudioContext;
    };
    w.__audio = { contexts: 0, voices: 0 };
    const Real = w.AudioContext;
    w.AudioContext = class extends Real {
      constructor() {
        super();
        w.__audio.contexts++;
      }
      override createOscillator() {
        w.__audio.voices++;
        return super.createOscillator();
      }
      override createBufferSource() {
        w.__audio.voices++;
        return super.createBufferSource();
      }
    };
  });
  const audio = () =>
    page.evaluate(() => (window as unknown as { __audio: { contexts: number; voices: number } }).__audio);
  await open(page, 'gems', { tickets: 2, force: 'win:t1,lose' });
  await ready(page, 'gems');
  expect(await audio()).toEqual({ contexts: 0, voices: 0 });
  await play(page, 'gems');
  await waitState(page, 'revealed');
  const first = await audio();
  expect(first.contexts).toBe(1);
  expect(first.voices).toBeGreaterThanOrEqual(6); // six tile pops, then the win chime
  await page.locator('[data-iw-sound]').click();
  const atMute = (await audio()).voices;
  await page.locator('[data-iw-next]').click();
  await ready(page, 'gems');
  await play(page, 'gems');
  await waitState(page, 'revealed');
  expect((await audio()).voices).toBe(atMute);
  expect((await audio()).contexts).toBe(1);
});

test('every game shows the sound toggle with its state exposed to assistive technology', async ({ page }) => {
  for (const game of GAMES) {
    await open(page, game);
    await expect(page.locator('[data-iw-sound]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-iw-sound]')).toHaveAttribute('aria-label', /Sound on/);
  }
});

test('long prize names and small screens: nothing overlaps the stage or leaves the screen', async ({
  page,
}) => {
  // One test plays every game in turn; with eleven games that needs the same budget as the loops below.
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 320, height: 568 });
  for (const game of GAMES) {
    await page.goto(`/?bare=1&game=${game}&tickets=2&title=0&long=1&force=win:t1,win:t2`);
    await ready(page, game);
    await play(page, game);
    await waitState(page, 'revealed');
    const card = (await page.locator('[data-iw-result]').boundingBox())!;
    const stage = (await page.locator('[data-iw-stage]').boundingBox())!;
    expect(card.y, `${game}: result card overlaps the stage`).toBeGreaterThanOrEqual(
      stage.y + stage.height - 1,
    );
    expect(card.height, `${game}: result card height`).toBeLessThanOrEqual(96);
    expect(card.x + card.width).toBeLessThanOrEqual(320.5);
    await expect(page.locator('[data-iw-next]')).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    // The full prize name is always available in the announcement.
    await expect(page.locator('[data-iw-live]')).toContainText('Apple iPhone 17 Pro Max 1TB Desert Titanium');
  }
});

for (const tiers of [1, 10]) {
  test(`every game plays correctly with ${tiers} prize tier${tiers > 1 ? 's' : ''}`, async ({ page }) => {
    test.setTimeout(120_000);
    const top = `win:t${tiers}`;
    for (const game of GAMES) {
      await page.goto(
        `/?bare=1&game=${game}&tickets=6&title=0&tiers=${tiers}&mode=revealAll&force=${top},lose,win:t1`,
      );
      await waitState(page, 'summary');
      expect(await attr(page, 'data-iw-outcomes'), game).toBe(
        [top, 'lose', 'win:t1', top, 'lose', 'win:t1'].join(','),
      );
      await page.goto(`/?bare=1&game=${game}&tickets=1&title=0&tiers=${tiers}&force=${top}`);
      await ready(page, game);
      await play(page, game);
      await waitState(page, 'revealed');
      expect(await attr(page, 'data-iw-outcome'), game).toBe(top);
    }
  });
}
