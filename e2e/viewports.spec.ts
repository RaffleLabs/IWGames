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
        // The result card never covers the stage: it sits below it, or beside it on a short wide screen.
        // Measured once the card has finished sliding in.
        await page
          .locator('[data-iw-result]')
          .evaluate((el) => Promise.all(el.getAnimations().map((x) => x.finished)));
        const card = (await page.locator('[data-iw-result]').boundingBox())!;
        const stage = (await page.locator('[data-iw-stage]').boundingBox())!;
        const below = card.y >= stage.y + stage.height - 1;
        const beside = card.x >= stage.x + stage.width - 1;
        expect(below || beside, `card ${JSON.stringify(card)} stage ${JSON.stringify(stage)}`).toBe(true);
        expect(card.x).toBeGreaterThanOrEqual(0);
        expect(card.x + card.width).toBeLessThanOrEqual(w + 0.5);
        expect(card.y + card.height).toBeLessThanOrEqual(h + 0.5);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
          true,
        );
      }
    });

    test('fits common screen sizes, from a small phone to a large monitor', async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'sizes are set by the test; one project is enough');
      for (const [w, h] of [
        [320, 568],
        [360, 640],
        [430, 932],
        [667, 375],
        [932, 430],
        [768, 1024],
        [1024, 768],
        [1920, 1080],
      ] as const) {
        await page.setViewportSize({ width: w, height: h });
        await open(page, game, { tickets: 3 });
        await ready(page, game);
        const at = `${game} at ${w}x${h}`;
        const stage = (await page.locator('[data-iw-stage]').boundingBox())!;
        // The game is given a fair share of the screen, never a postage stamp.
        expect(Math.min(stage.width, stage.height), at).toBeGreaterThanOrEqual(Math.min(w, h) * 0.5);
        for (const part of ['[data-iw-stage]', '.iw-bar', '.iw-foot', '[data-iw-reveal-all]']) {
          const box = (await page.locator(part).first().boundingBox())!;
          expect(box.x, `${part} ${at}`).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width, `${part} ${at}`).toBeLessThanOrEqual(w + 0.5);
          expect(box.y, `${part} ${at}`).toBeGreaterThanOrEqual(0);
          expect(box.y + box.height, `${part} ${at}`).toBeLessThanOrEqual(h + 0.5);
        }
        // On a wide screen everything sits in one centred column (or beside the game when short).
        const bar = (await page.locator('.iw-bar').boundingBox())!;
        expect(bar.width, at).toBeLessThanOrEqual(861);
        expect(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth <= window.innerWidth &&
              document.documentElement.scrollHeight <= window.innerHeight,
          ),
          `no scrolling ${at}`,
        ).toBe(true);
        // Nothing in the game is cut off by its own frame.
        const clipped = await page.evaluate(() => {
          const root = document.querySelector('.iw-root')!.getBoundingClientRect();
          return [...document.querySelectorAll('.iw-root button, .iw-root .iw-pill, .iw-root .iw-hint')]
            .map((el) => el.getBoundingClientRect())
            .filter(
              (r) =>
                r.width > 0 &&
                (r.left < root.left - 0.5 || r.right > root.right + 0.5 || r.bottom > root.bottom + 0.5),
            ).length;
        });
        expect(clipped, `controls cut off ${at}`).toBe(0);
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
