import { expect, test } from '@playwright/test';
import { attr, GAMES, log, open, play, ready, waitState } from './helpers';

// Runs on every project: iPhone-sized, Android-sized and desktop. Every game, every mode.
for (const game of GAMES) {
  test.describe(`${game} at this viewport`, () => {
    test('play: the stage fits, the result is right, in portrait and landscape', async ({ page }) => {
      const size = page.viewportSize()!;
      for (const [w, h] of [
        [size.width, size.height],
        [Math.max(size.width, size.height), Math.min(size.width, size.height, 500)],
      ] as const) {
        await page.setViewportSize({ width: w, height: h });
        await open(page, game, { force: 'win:t2' });
        await ready(page, game);
        const box = (await page.locator('[data-iw-stage]').boundingBox())!;
        expect(box.width).toBeGreaterThan(150);
        expect(box.height).toBeGreaterThan(150);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(w + 0.5);
        expect(box.y + box.height).toBeLessThanOrEqual(h + 0.5);
        await play(page, game);
        await waitState(page, 'revealed');
        expect(await attr(page, 'data-iw-outcome')).toBe('win:t2');
        // The result card never covers the stage.
        const card = (await page.locator('[data-iw-result]').boundingBox())!;
        const stage = (await page.locator('[data-iw-stage]').boundingBox())!;
        expect(card.y).toBeGreaterThanOrEqual(stage.y + stage.height - 1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
          true,
        );
      }
    });

    test('revealAll, replay and preview all finish on the right results', async ({ page }) => {
      await open(page, game, { mode: 'revealAll', tickets: 4, force: 'lose,win:t1' });
      await waitState(page, 'summary');
      expect(await attr(page, 'data-iw-outcomes')).toBe('lose,win:t1,lose,win:t1');

      await open(page, game, { mode: 'replay', tickets: 2, force: 'win:t4,lose' });
      await waitState(page, 'summary', 45_000);
      expect(await attr(page, 'data-iw-outcomes')).toBe('win:t4,lose');
      expect((await log(page)).all).toBe(1);

      await open(page, game, { mode: 'preview', tickets: 2, force: 'win:t3,lose' });
      await waitState(page, 'summary', 45_000);
      expect(await attr(page, 'data-iw-outcomes')).toBe('win:t3,lose');
      // The preview loops.
      await waitState(page, ['ready', 'revealing'], 10_000);
    });
  });
}
