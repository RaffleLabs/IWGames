import { expect, test } from '@playwright/test';
import { attr, expectRevealed, GAMES, log, open, ready, waitState } from './helpers';

/**
 * The hands-on controls added to make the games more fun to play (stopping reels, turning the
 * wheel, carrying the ball, stamping the bingo card). Each must leave the result exactly as it was
 * decided: however the player uses them, the game ends on the forced outcome.
 */
for (const force of ['lose', 'win:t1', 'win:t3'] as const) {
  test(`slots, ${force}: stopping every reel early, or never stopping one, ends the same`, async ({
    page,
  }) => {
    await open(page, 'slots', { force, revealAll: 0 });
    await ready(page, 'slots');
    const button = page.locator('[data-iw-action="spin"]');
    await button.click();
    await expect(button).toHaveText('STOP');
    // Pressed through the DOM: on a busy machine a reel may already have stopped by itself, and a
    // real click would then wait for a button that is (correctly) no longer enabled.
    for (let i = 0; i < 3; i++) await button.dispatchEvent('click');
    await expectRevealed(page, force);

    await open(page, 'slots', { force, revealAll: 0 });
    await ready(page, 'slots');
    await page.locator('[data-iw-action="spin"]').click();
    await expect(page.locator('[data-iw-action="spin"]')).toHaveText('STOP');
    await expectRevealed(page, force);
  });

  test(`wheel, ${force}: turning it by hand, either way and any distance, ends the same`, async ({
    page,
  }) => {
    for (const turn of [-1, 1, 3]) {
      await open(page, 'wheel', { force, revealAll: 0 });
      await ready(page, 'wheel');
      const box = (await page.locator('.iw-wheel-grab').boundingBox())!;
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      const r = box.width * 0.36;
      await page.mouse.move(cx + r, cy);
      await page.mouse.down();
      for (let k = 1; k <= 6 * Math.abs(turn); k++) {
        const a = (Math.sign(turn) * k * Math.PI) / 12;
        await page.mouse.move(cx + r * Math.cos(a), cy + r * Math.sin(a));
      }
      await page.mouse.up();
      await expectRevealed(page, force);
    }
  });

  test(`plinko, ${force}: letting the ball go from the far left or far right ends the same`, async ({
    page,
  }) => {
    for (const at of [0.05, 0.95]) {
      await open(page, 'plinko', { force, revealAll: 0 });
      await ready(page, 'plinko');
      const box = (await page.locator('.iw-pixi-canvas').boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + 20);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * at, box.y + 24, { steps: 5 });
      await page.mouse.up();
      await expectRevealed(page, force);
    }
  });
}

test('bingo: stamping squares (or never stamping) does not change which squares are marked', async ({
  page,
}) => {
  const marks = async (stampEverything: boolean) => {
    await open(page, 'bingo', { force: 'win:t2', revealAll: 0 });
    await ready(page, 'bingo');
    for (let i = 0; i < 12; i++) {
      await page.locator('[data-iw-action="call"]').click();
      if (stampEverything)
        for (const cell of await page.locator('[data-cell]').all()) await cell.dispatchEvent('pointerdown');
    }
    await expectRevealed(page, 'win:t2');
    const marked = await page
      .locator('[data-cell][data-marked="1"]')
      .evaluateAll((els) => els.map((e) => e.getAttribute('data-cell')));
    // By the end every marked square has its ink, tapped or not.
    await expect(page.locator('[data-marked="1"][data-daubed="0"]')).toHaveCount(0);
    await expect(page.locator('[data-marked="0"][data-daubed="1"]')).toHaveCount(0);
    return marked.join(',');
  };
  expect(await marks(true)).toBe(await marks(false));
});

test('gems: the tray fills in the order the tiles are opened and ends on the planned gems', async ({
  page,
}) => {
  const tray = async (tiles: number[]) => {
    await open(page, 'gems', { force: 'win:t1', revealAll: 0 });
    await ready(page, 'gems');
    for (const [k, tile] of tiles.entries()) {
      await page.locator(`[data-tile="${tile}"]`).click();
      await expect(page.locator('.iw-gems-tray')).toHaveAttribute('data-iw-picks-left', String(5 - k));
      await expect(page.locator('.iw-gems-slot .iw-sym')).toHaveCount(k + 1);
    }
    await expectRevealed(page, 'win:t1');
    await expect(page.locator('.iw-gems-slot[data-won="1"]')).toHaveCount(3);
    return page.locator('.iw-gems-slot .iw-sym').evaluateAll((els) => els.map((e) => e.getAttribute('src')));
  };
  // Different tiles, same six gems in the same order: the gem belongs to the pick, not the tile.
  expect(await tray([0, 1, 2, 3, 4, 5])).toEqual(await tray([15, 9, 6, 12, 3, 10]));
});

for (const game of GAMES) {
  test(`${game}: auto-play reveals every ticket by itself and ends on the decided results`, async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'iphone', 'one device is enough for this');
    test.setTimeout(90_000);
    await open(page, game, { tickets: 3, force: 'win:t3,lose,win:t1' });
    await ready(page, game);
    await page.locator('[data-iw-auto]').click();
    await expect(page.locator('[data-iw-auto]').first()).toHaveText('Stop');
    await waitState(page, 'summary', 80_000);
    expect(await attr(page, 'data-iw-outcomes')).toBe('win:t3,lose,win:t1');
    const l = await log(page);
    expect(l.completes.map((c) => c.outcome)).toEqual(['win:t3', 'lose', 'win:t1']);
    expect(l.starts).toHaveLength(3);
    expect(l.all).toBe(1);
  });
}
