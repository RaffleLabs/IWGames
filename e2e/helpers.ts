import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export const GAMES = [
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
] as const;
export type Game = (typeof GAMES)[number];
export const PIXI_GAMES: readonly Game[] = ['slots', 'plinko', 'pinata', 'whack'];
export const OUTCOMES = ['lose', 'win:t1', 'win:t2', 'win:t3', 'win:t4'] as const;

export type Params = Record<string, string | number>;

export async function open(page: Page, game: Game, params: Params = {}) {
  const q = new URLSearchParams({
    bare: '1',
    game,
    tickets: '1',
    title: '0',
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
  });
  await page.goto('/?' + q.toString());
  await page.locator('.iw-root').first().waitFor();
}

export const root = (page: Page) => page.locator('.iw-root').first();
export const attr = (page: Page, name: string) => root(page).getAttribute(name);

export async function waitState(page: Page, states: string | string[], timeout = 25_000) {
  const list = Array.isArray(states) ? states : [states];
  await page.waitForFunction(
    (l) => l.includes(document.querySelector('.iw-root')?.getAttribute('data-iw-state') ?? ''),
    list,
    { timeout },
  );
}

/** Waits until the game can be played (and, for Pixi games, until the canvas is drawn). */
export async function ready(page: Page, game: Game) {
  await waitState(page, 'ready');
  if (PIXI_GAMES.includes(game)) await page.locator('[data-pixi="ready"]').waitFor({ timeout: 20_000 });
}

/** Plays the current ticket the way a player would. */
export async function play(page: Page, game: Game) {
  const act = (name: string) => page.locator(`[data-iw-action="${name}"]`);
  switch (game) {
    case 'scratch':
      return act('scratch-all').click();
    case 'wheel':
    case 'slots':
      return act('spin').click();
    case 'plinko':
      return act('drop').click();
    case 'gems':
      for (const tile of [0, 5, 10, 15, 3, 12]) await page.locator(`[data-tile="${tile}"]`).click();
      return;
    case 'bingo':
      for (let i = 0; i < 12; i++) await act('call').click();
      return;
    case 'pinata':
      for (let i = 0; i < 5; i++) {
        if (await act('hit').isDisabled()) break;
        await act('hit').click();
        await page.waitForTimeout(120);
      }
      return;
    case 'whack':
      return page.locator('[data-hole="4"]').click();
    case 'claw':
      return act('grab').click();
    case 'duck':
      // The ducks never stop moving, so the click is sent straight to one (a real click would wait
      // for it to hold still).
      return page.locator('[data-duck="2"]').dispatchEvent('click');
    case 'balloon':
      for (const b of [0, 5, 10]) {
        const balloon = page.locator(`[data-balloon="${b}"]`);
        if (await balloon.isDisabled()) break;
        await balloon.dispatchEvent('click');
        await page.waitForTimeout(150);
      }
      return;
  }
}

export type Log = {
  starts: string[];
  completes: { id: string; outcome: string }[];
  all: number;
  revealed: string[];
};
export const log = (page: Page) => page.evaluate(() => (window as unknown as { __iw: Log }).__iw);

/** The reveal finished on `expected`, was reported once, and the page says so in words. */
export async function expectRevealed(page: Page, expected: string) {
  await waitState(page, ['revealed', 'summary']);
  expect(await attr(page, 'data-iw-outcomes')).toBe(expected);
  const l = await log(page);
  expect(l.completes.map((c) => c.outcome)).toEqual([expected]);
  expect(l.starts).toHaveLength(1);
}
