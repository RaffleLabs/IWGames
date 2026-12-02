import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { attr, expectRevealed, GAMES, log, open, OUTCOMES, play, ready, root, waitState } from './helpers';

for (const game of GAMES) {
  test.describe(game, () => {
    /* ---- Player input can't change the outcome ---- */
    for (const forced of ['win:t2', 'lose']) {
      test(`no taps: the idle auto-reveal finishes on ${forced}`, async ({ page }) => {
        await open(page, game, { force: forced });
        await ready(page, game);
        await expectRevealed(page, forced);
        expect(await attr(page, 'data-iw-state')).toBe('revealed');
      });

      test(`fast random taps cannot change ${forced}`, async ({ page }) => {
        await open(page, game, { force: forced, revealAll: 0 });
        await ready(page, game);
        const box = (await page.locator('[data-iw-stage]').boundingBox())!;
        let seed = 12345;
        const rnd = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
        for (let i = 0; i < 70; i++)
          await page.touchscreen.tap(box.x + rnd() * box.width, box.y + rnd() * box.height);
        await waitState(page, ['revealed', 'summary']);
        const l = await log(page);
        expect(l.completes).toEqual([{ id: 'demo-1000', outcome: forced }]);
        expect(l.starts).toEqual(['demo-1000']);
      });

      test(`tapping every tile, mole and button cannot change ${forced}`, async ({ page }) => {
        await open(page, game, { force: forced, revealAll: 0 });
        await ready(page, game);
        const buttons = page.locator('[data-iw-stage] button');
        const count = await buttons.count();
        expect(count).toBeGreaterThan(0);
        for (let pass = 0; pass < 2; pass++) {
          for (let i = 0; i < count; i++) {
            const b = buttons.nth(i);
            if (await b.isEnabled()) await b.click({ force: true, timeout: 2000 }).catch(() => undefined);
          }
        }
        await expectRevealed(page, forced);
      });
    }

    test('playing with different choices gives the same result as doing nothing', async ({ page }) => {
      const seen: string[] = [];
      for (const how of ['play', 'idle'] as const) {
        await open(page, game, { force: 'random', seed: 'same-ticket', revealAll: 0 });
        await ready(page, game);
        if (how === 'play') await play(page, game);
        await waitState(page, 'revealed');
        seen.push((await attr(page, 'data-iw-outcome'))!);
      }
      expect(seen[0]).toBe(seen[1]);
    });

    /* ---- The picture on the stage agrees with the result (not just the reported outcome) ---- */
    for (const forced of ['win:t2', 'lose']) {
      test(`the stage itself shows ${forced}`, async ({ page }) => {
        const won = forced !== 'lose';
        await open(page, game, { force: forced, seed: 'picture' });
        await ready(page, game);
        await play(page, game);
        await waitState(page, 'revealed');
        const stage = page.locator('[data-iw-stage]');
        const spoken = (await stage.locator('.iw-sr').allTextContents()).join(' ');
        if (game === 'scratch' || game === 'gems') {
          await expect(stage.locator('[data-match="1"]')).toHaveCount(won ? 3 : 0);
          const labels = await stage.locator('button[data-open="1"]').evaluateAll((els) =>
            els.map((el) =>
              el
                .getAttribute('aria-label')!
                .replace(/^.*?: /, '')
                .replace(', match', ''),
            ),
          );
          const counts = Object.values(
            labels.reduce<Record<string, number>>((m, l) => ((m[l] = (m[l] ?? 0) + 1), m), {}),
          );
          expect(Math.max(...counts)).toBe(won ? 3 : Math.min(2, Math.max(...counts)));
        } else if (game === 'bingo') {
          await expect(stage.locator('[data-line="1"]')).toHaveCount(won ? 5 : 0);
          if (won) await expect(stage.locator('[data-line="1"][data-marked="0"]')).toHaveCount(0);
        } else if (game === 'wheel') {
          await expect(stage.locator('.iw-wheel-hit')).toHaveCount(1);
          // The outlined segment is the one under the pointer: its label is the prize, or "No win".
          const label = await stage
            .locator('.iw-wheel-hit')
            .evaluate((el) => el.parentElement!.querySelector('text')!.textContent);
          expect(label).toBe(won ? '£50' : 'No win');
        } else if (game === 'slots') {
          const shown = spoken.replace('The reels show: ', '').split(', ');
          expect(shown).toHaveLength(3);
          expect(new Set(shown).size).toBe(won ? 1 : 3);
        } else if (game === 'plinko') {
          expect(spoken).toContain(won ? 'landed in £50 Site Credit' : 'landed in an empty slot');
        } else if (game === 'pinata') {
          expect(spoken).toContain(won ? 'A prize fell out: £50 Site Credit' : 'Only sweets fell out');
        } else if (game === 'whack') {
          expect(spoken).toContain(
            won ? 'holds up a prize: £50 Site Credit' : 'holds up a sign with a cross: no prize',
          );
        } else if (game === 'claw') {
          expect(spoken).toContain(
            won ? 'The capsule held a prize: £50 Site Credit' : 'The capsule was empty',
          );
          await expect(stage.locator('.iw-claw-prize')).toHaveAttribute('data-prize', won ? '1' : '0');
        } else if (game === 'duck') {
          expect(spoken).toContain(
            won ? 'Under the duck is a prize: £50 Site Credit' : 'no prize under the duck',
          );
          await expect(stage.locator('.iw-duck-belly')).toHaveAttribute('data-prize', won ? '1' : '0');
        } else {
          expect(spoken).toContain(
            won ? 'A balloon held a prize: £50 Site Credit' : 'The balloons were empty',
          );
          await expect(stage.locator('.iw-balloon-in[data-prize="1"]')).toHaveCount(won ? 1 : 0);
          // A loss is exactly three empty balloons; a win ends on its prize.
          if (!won) await expect(stage.locator('.iw-balloon-in[data-prize="0"]')).toHaveCount(3);
        }
      });
    }

    /* ---- Result accuracy, in the browser ---- */
    test('shows exactly the forced result for every tier and a loss', async ({ page }) => {
      await open(page, game, { tickets: 10, force: OUTCOMES.join(','), mode: 'revealAll' });
      await waitState(page, 'summary');
      const expected = Array.from({ length: 10 }, (_, i) => OUTCOMES[i % OUTCOMES.length]);
      expect((await attr(page, 'data-iw-outcomes'))!.split(',')).toEqual(expected);
      const l = await log(page);
      expect(l.completes.map((c) => c.outcome)).toEqual(expected);
      expect(new Set(l.completes.map((c) => c.id)).size).toBe(10);
      expect(l.all).toBe(1);
      await expect(page.locator('.iw-list li')).toHaveCount(10);
      await expect(page.locator('.iw-list li[data-win="1"]')).toHaveCount(8);
    });

    test('play mode: three tickets, each revealed once, with progress, total and summary', async ({
      page,
    }) => {
      await open(page, game, { tickets: 3, force: 'win:t3,lose,win:t2' });
      for (const [i, expected] of ['win:t3', 'lose', 'win:t2'].entries()) {
        await ready(page, game);
        await expect(page.locator('[data-iw-progress]')).toHaveText(new RegExp(`Ticket\\s*${i + 1}\\s*/ 3`));
        await play(page, game);
        await waitState(page, 'revealed');
        expect(await attr(page, 'data-iw-outcome')).toBe(expected);
        await expect(page.locator('[data-iw-result]')).toContainText(
          expected === 'lose' ? 'No win this time' : 'You won!',
        );
        await expect(page.locator('[data-iw-live]')).toContainText(
          expected === 'lose' ? 'No win this time' : 'You won!',
        );
        await page.locator('[data-iw-next]').click();
      }
      await waitState(page, 'summary');
      await expect(page.locator('[data-iw-total]')).toContainText('£55');
      const l = await log(page);
      expect(l.completes.map((c) => c.outcome)).toEqual(['win:t3', 'lose', 'win:t2']);
      expect(l.starts).toHaveLength(3);
      expect(l.all).toBe(1);
    });

    /* ---- Modes ---- */
    test('replay plays by itself, identically each time, and never marks a ticket revealed', async ({
      page,
    }) => {
      const finals: string[] = [];
      for (let run = 0; run < 2; run++) {
        await open(page, game, { mode: 'replay', seed: 'replay-me', force: 'win:t2', adapter: 1 });
        await waitState(page, 'revealed', 30_000);
        expect(await attr(page, 'data-iw-outcome')).toBe('win:t2');
        finals.push(
          await page
            .locator('[data-iw-stage]')
            .evaluate((el) => el.innerHTML.replace(/<canvas[^>]*>.*?<\/canvas>/g, '')),
        );
        expect((await log(page)).revealed).toEqual([]);
      }
      expect(finals[0]).toBe(finals[1]);
    });

    test('play through the engine adapter marks the ticket revealed once', async ({ page }) => {
      await open(page, game, { adapter: 1, force: 'lose' });
      expect(await attr(page, 'data-iw-state')).toBe('loading');
      await ready(page, game);
      await play(page, game);
      await waitState(page, 'revealed');
      await expect.poll(async () => (await log(page)).revealed).toEqual(['demo-1000']);
    });

    test('title screen shows, and can be skipped', async ({ page }) => {
      await open(page, game, { title: 1 });
      await waitState(page, 'title');
      await expect(page.locator('[data-iw-title]')).toContainText('Tap to skip');
      await page.locator('[data-iw-title]').click();
      await waitState(page, 'ready', 3000);
    });

    test('operator preview plays a sample win and loss, with a mobile/desktop toggle', async ({ page }) => {
      await page.setViewportSize({ width: 1100, height: 900 });
      await page.goto(`/?bare=1&game=${game}&customise=1&title=0`);
      await expect(page.locator('[data-iw-preview="mobile"]')).toBeVisible();
      await expect(root(page)).toHaveAttribute('data-iw-mode', 'preview');
      await expect(root(page)).toHaveAttribute('data-iw-outcome', 'win:t1', { timeout: 30_000 });
      await expect(root(page)).toHaveAttribute('data-iw-outcomes', 'win:t1,lose', { timeout: 30_000 });
      await page.getByRole('button', { name: 'Desktop' }).click();
      await expect(page.locator('[data-iw-preview="desktop"]')).toBeVisible();
      expect((await page.locator('.iw-preview-frame').boundingBox())!.width).toBeGreaterThan(800);
    });

    /* ---- Accessibility ---- */
    test('keyboard only: can be played without a pointer', async ({ page }) => {
      await open(page, game, { force: 'win:t1', revealAll: 0 });
      await ready(page, game);
      const started = Date.now();
      for (let i = 0; i < 40 && (await attr(page, 'data-iw-state')) !== 'revealed'; i++) {
        // Nothing left to press (the wheel is spinning, the ball is falling): just wait.
        if ((await page.locator('[data-iw-stage] button:enabled').count()) === 0) break;
        // Tab until focus is on an enabled control inside the stage, then press it.
        // Stop the moment the result is showing: focus then belongs to the result card, and a
        // stray key press here would press its button.
        let where: 'stage' | 'elsewhere' | 'over' = 'elsewhere';
        for (let t = 0; t < 30 && where === 'elsewhere'; t++) {
          where = await page.evaluate(() => {
            const state = document.querySelector('.iw-root')?.getAttribute('data-iw-state');
            if (state === 'revealed' || state === 'summary') return 'over';
            const el = document.activeElement as HTMLButtonElement | null;
            return el?.closest('[data-iw-stage]') && !el.disabled ? 'stage' : 'elsewhere';
          });
          if (where === 'elsewhere') await page.keyboard.press('Tab');
        }
        if (where !== 'stage') break;
        await page.keyboard.press(i % 2 ? 'Space' : 'Enter');
        if (i === 0) {
          await waitState(page, ['revealing', 'revealed'], 1500);
          expect(Date.now() - started).toBeLessThan(3400); // started by the keyboard, not by the idle timer
        }
        await page.keyboard.press('Tab');
        await page.waitForTimeout(60);
      }
      await waitState(page, 'revealed');
      // The result card's button takes focus when the card appears (the loop above may have tabbed
      // past it), and Enter on it moves on. This has to happen within the card's 6-second
      // auto-advance, so focus is found with as few round trips as possible.
      const onNext = () => page.evaluate(() => document.activeElement?.hasAttribute('data-iw-next') ?? false);
      for (let t = 0; t < 20 && !(await onNext()); t++) await page.keyboard.press('Tab');
      expect(await onNext()).toBe(true);
      // For its first half second the card ignores Enter and Space (a key still held from playing).
      await page.waitForTimeout(600);
      await page.keyboard.press('Enter');
      await waitState(page, 'summary', 3000); // by the key, well before the 6-second auto-advance
      const l = await log(page);
      expect(l.completes).toEqual([{ id: 'demo-1000', outcome: 'win:t1' }]);
      expect(l.starts).toHaveLength(1);
    });

    test('reduced motion: a short calm reveal with no confetti', async ({ browser }) => {
      const context = await browser.newContext({
        reducedMotion: 'reduce',
        viewport: { width: 390, height: 844 },
        hasTouch: true,
      });
      const page = await context.newPage();
      await open(page, game, { force: 'win:t1' });
      await ready(page, game);
      expect(await attr(page, 'data-iw-pace')).toBe('calm');
      const t0 = Date.now();
      await play(page, game);
      await waitState(page, 'revealed', 6000);
      expect(Date.now() - t0).toBeLessThan(game === 'pinata' ? 3500 : 3000);
      expect(await attr(page, 'data-iw-outcome')).toBe('win:t1');
      await expect(page.locator('[data-iw-celebration]')).toHaveCount(0);
      await context.close();
    });

    test('axe: no serious violations on any screen, light and dark', async ({ page }) => {
      const check = async (label: string) => {
        const results = await new AxeBuilder({ page }).include('.iw-root').analyze();
        const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
        expect(
          bad.map((v) => `${label}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.html.slice(0, 120)}`),
        ).toEqual([]);
      };
      for (const dark of [1, 0]) {
        await open(page, game, {
          title: 1,
          tickets: 2,
          force: 'win:t1,lose',
          dark,
          color: dark ? '6d28d9' : 'e11d48',
        });
        await waitState(page, 'title');
        await check('title');
        // The title screen skips itself after a moment, and the accessibility check above takes a while:
        // by now it may already have gone, which is fine.
        await page
          .locator('[data-iw-title]')
          .click({ timeout: 2000 })
          .catch(() => undefined);
        await ready(page, game);
        await check('ready');
        await play(page, game);
        await waitState(page, 'revealed');
        await page.waitForTimeout(600);
        await check('win');
        await page.locator('[data-iw-next]').click();
        await ready(page, game);
        await play(page, game);
        await waitState(page, 'revealed');
        await page.waitForTimeout(600);
        await check('lose');
        await page.locator('[data-iw-next]').click();
        await waitState(page, 'summary');
        await page.waitForTimeout(600);
        await check('summary');
      }
    });

    /* ---- Robustness ---- */
    test('copes with the page being frozen mid-reveal and with rotation', async ({ page }) => {
      await open(page, game, { force: 'win:t3' });
      await ready(page, game);
      await play(page, game);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Page.setWebLifecycleState', { state: 'frozen' });
      await page.waitForTimeout(1500);
      await cdp.send('Page.setWebLifecycleState', { state: 'active' });
      await page.setViewportSize({ width: 844, height: 390 });
      await expectRevealed(page, 'win:t3');
      const stage = (await page.locator('[data-iw-stage]').boundingBox())!;
      expect(stage.x).toBeGreaterThanOrEqual(0);
      expect(stage.y).toBeGreaterThanOrEqual(0);
      expect(stage.x + stage.width).toBeLessThanOrEqual(844.5);
      expect(stage.y + stage.height).toBeLessThanOrEqual(390.5);
    });

    test('losing the network before results load shows a retry, and no game until it works', async ({
      page,
    }) => {
      await open(page, game, { adapter: 1, fail: 1, force: 'win:t4' });
      await waitState(page, 'error');
      await expect(page.locator('[data-iw-stage]')).toHaveCount(0);
      await expect(page.getByRole('alert')).toContainText('couldn’t load');
      await page.getByRole('button', { name: 'Try again' }).click();
      await ready(page, game);
      await play(page, game);
      await expectRevealed(page, 'win:t4');
    });

    test('fits a 320px-wide screen with 44px touch targets', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await open(page, game, { tickets: 2 });
      await ready(page, game);
      const boxes = await page.locator('.iw-root button:visible').evaluateAll((els) =>
        els.map((el) => ({
          r: el.getBoundingClientRect().toJSON(),
          label: el.getAttribute('aria-label') ?? el.textContent,
        })),
      );
      expect(boxes.length).toBeGreaterThan(1);
      for (const { r, label } of boxes) {
        expect(Math.min(r.width, r.height), `${label} is ${r.width}x${r.height}`).toBeGreaterThanOrEqual(
          43.5,
        );
        expect(r.left, String(label)).toBeGreaterThanOrEqual(-0.5);
        expect(r.right, String(label)).toBeLessThanOrEqual(320.5);
        expect(r.bottom, String(label)).toBeLessThanOrEqual(568.5);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    });

    test('sound toggle remembers the choice', async ({ page }) => {
      await open(page, game);
      await page.locator('[data-iw-sound]').click();
      await expect(page.locator('[data-iw-sound]')).toHaveAttribute('data-iw-sound', 'off');
      await page.reload();
      await expect(page.locator('[data-iw-sound]')).toHaveAttribute('data-iw-sound', 'off');
    });
  });
}
