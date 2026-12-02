import { expect, test } from '@playwright/test';
import { GAMES, open, play, ready, PIXI_GAMES } from './helpers';

// Speed budgets. Run alone (`pnpm perf`, one worker) so other tests do not steal the CPU.

for (const game of GAMES) {
  test(`${game}: at least 45fps with the CPU throttled 4x`, async ({ page }) => {
    // The phone is slow from the moment the page opens, not from the moment the player taps, so the
    // throttle goes on first. The Pixi games use the idle second before the tap to settle their
    // render quality, exactly as they would on a slow device.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await open(page, game, { force: 'win:t1', seed: 'perf' });
    await ready(page, game);
    await page.waitForTimeout(1500);
    await play(page, game);
    const fps = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let frames = 0;
          const start = performance.now();
          const tick = (now: number) => {
            frames++;
            if (now - start >= 2000) resolve((frames * 1000) / (now - start));
            else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
    );
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    test.info().annotations.push({ type: 'fps', description: fps.toFixed(1) });
    console.log(`fps ${game}: ${fps.toFixed(1)}`);
    expect(fps).toBeGreaterThanOrEqual(45);
  });

  test(`${game}: playable within 1.5s of its chunk starting to load on Fast 3G`, async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __readyAt?: number };
      const check = () => {
        const root = document.querySelector('.iw-root');
        const pixi = document.querySelector('[data-pixi]');
        if (
          !w.__readyAt &&
          root?.getAttribute('data-iw-state') === 'ready' &&
          (!pixi || pixi.getAttribute('data-pixi') === 'ready')
        )
          w.__readyAt = performance.now();
      };
      new MutationObserver(check).observe(document, { subtree: true, childList: true, attributes: true });
    });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    // Chrome DevTools' "Fast 3G" preset.
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 562.5,
      downloadThroughput: (1.6 * 1024 * 1024 * 0.9) / 8,
      uploadThroughput: (750 * 1024 * 0.9) / 8,
    });
    await page.goto(`/?bare=1&title=0&tickets=1&game=${game}`);
    await page.waitForFunction(
      () => (window as unknown as { __readyAt?: number }).__readyAt !== undefined,
      undefined,
      { timeout: 30_000 },
    );
    const timing = await page.evaluate((g) => {
      const chunk = performance
        .getEntriesByType('resource')
        .find((e) => new RegExp(`/${g}-[^/]+\\.js`).test(e.name));
      return {
        chunkStart: chunk?.startTime ?? -1,
        readyAt: (window as unknown as { __readyAt: number }).__readyAt,
      };
    }, game);
    expect(timing.chunkStart).toBeGreaterThan(0);
    const ms = timing.readyAt - timing.chunkStart;
    console.log(`load ${game}${PIXI_GAMES.includes(game) ? ' (with Pixi)' : ''}: ${ms.toFixed(0)}ms`);
    expect(ms).toBeLessThanOrEqual(1500);
  });
}
