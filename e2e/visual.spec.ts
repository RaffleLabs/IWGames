import { expect, test } from '@playwright/test';
import { GAMES, open, play, ready, waitState } from './helpers';

// Visual regression baseline. Reduced motion makes every screen still, so the shots are stable.
// Baselines live in e2e/__screenshots__ and are specific to the machine's fonts and GL; regenerate
// with `pnpm e2e --update-snapshots` after an intended visual change.
test.use({ reducedMotion: 'reduce' });

for (const game of GAMES) {
  test(`${game} looks as expected at the start and on a win`, async ({ page }) => {
    await open(page, game, { force: 'win:t1', seed: 'visual', color: '6d28d9' });
    await ready(page, game);
    await page.waitForTimeout(300);
    await expect(page).toHaveScreenshot(`${game}-start.png`);
    await play(page, game);
    await waitState(page, 'revealed');
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot(`${game}-win.png`);
  });
}
