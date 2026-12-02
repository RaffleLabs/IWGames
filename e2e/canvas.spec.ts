import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { open, play, ready, waitState } from './helpers';

// The Pixi games draw on a canvas, so the DOM cannot tell us what the player sees. These tests look
// at the pixels: the reels, the ball, what fell out of the piñata and the sign the last mole holds.
// Reduced motion gives a still final frame.
test.use({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });

type Box = { x: number; y: number; w: number; h: number };
/** Decodes PNG screenshots in the page and runs `fn` over their pixels. */
async function pixels<T>(page: Page, shots: Buffer[], fn: string, arg?: unknown): Promise<T> {
  return page.evaluate(
    async ({ urls, fn, arg }) => {
      const datas = await Promise.all(
        urls.map(async (u) => {
          const img = new Image();
          img.src = u;
          await img.decode();
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          const ctx = c.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          return ctx.getImageData(0, 0, c.width, c.height);
        }),
      );
      return new Function('datas', 'arg', fn)(datas, arg);
    },
    { urls: shots.map((b) => 'data:image/png;base64,' + b.toString('base64')), fn, arg },
  );
}
const canvasBox = async (page: Page) => (await page.locator('[data-iw-stage] canvas').boundingBox())!;
const clip = async (page: Page, b: Box) =>
  page.screenshot({ clip: { x: b.x, y: b.y, width: b.w, height: b.h } });
// Compares two crops block by block (12px blocks), so a half-pixel shift between reels does not count.
const MEAN_DIFF = `const [a,b]=datas; const B=12; let s=0,n=0; for(let by=0;by+B<=a.height;by+=B)for(let bx=0;bx+B<=a.width;bx+=B){const m=[0,0,0,0,0,0]; for(let y=by;y<by+B;y++)for(let x=bx;x<bx+B;x++){const i=(y*a.width+x)*4; for(let k=0;k<3;k++){m[k]+=a.data[i+k]; m[k+3]+=b.data[i+k];}} for(let k=0;k<3;k++){s+=Math.abs(m[k]-m[k+3])/(B*B); n++;}} return s/n;`;

const VARIANCE = `const d=datas[0].data; let m=0,n=d.length/4; for(let i=0;i<d.length;i+=4)m+=d[i]+d[i+1]+d[i+2]; m/=n; let v=0; for(let i=0;i<d.length;i+=4)v+=(d[i]+d[i+1]+d[i+2]-m)**2; return v/n;`;

async function finish(
  page: Page,
  game: 'slots' | 'plinko' | 'pinata' | 'whack',
  force: string,
  extra: Record<string, string | number> = {},
) {
  await open(page, game, { force, seed: 'pixels', ...extra });
  await ready(page, game);
  await page.waitForTimeout(250);
  const before = await page.screenshot();
  await play(page, game);
  await waitState(page, 'revealed');
  // The win / no-win stamp crosses the game for a moment; the picture is judged once it has gone.
  await expect(page.locator('.iw-stamp')).toHaveCount(0);
  await page.waitForTimeout(500);
  return before;
}

for (const reels of [3, 5]) {
  for (const force of ['win:t2', 'lose']) {
    test(`slots, ${reels} reels: the payline drawn on the canvas ${force === 'lose' ? 'shows no match' : 'shows a full line of one symbol'}`, async ({
      page,
    }) => {
      await finish(page, 'slots', force, { reels });
      const c = await canvasBox(page);
      const sx = c.width / 600;
      // The reel window starts 46px in and is 508 wide; it is three 150px rows from 156 down, and the
      // payline is its middle row.
      const reelW = 508 / reels;
      // The middle 60px square of each payline cell.
      const cells = await Promise.all(
        Array.from({ length: reels }, (_, i) =>
          clip(page, {
            x: Math.round(c.x + (46 + (i + 0.5) * reelW - 30) * sx),
            y: Math.round(c.y + (156 + 225 - 30) * sx),
            w: Math.round(60 * sx),
            h: Math.round(60 * sx),
          }),
        ),
      );
      const diffs: number[] = [];
      for (let i = 1; i < reels; i++)
        diffs.push(await pixels<number>(page, [cells[0]!, cells[i]!], MEAN_DIFF));
      const variance = await pixels<number>(page, [cells[0]!], VARIANCE);
      console.log(`slots ${reels} ${force} diffs ${diffs.map((d) => d.toFixed(1))}`);
      expect(variance, 'a symbol is actually drawn on the payline').toBeGreaterThan(300);
      if (force === 'lose') expect(Math.max(...diffs), `cell differences ${diffs}`).toBeGreaterThan(12);
      else expect(Math.max(...diffs), `cell differences ${diffs}`).toBeLessThan(8);
      if (force === 'lose' && reels === 3) expect(Math.min(...diffs)).toBeGreaterThan(12);
    });
  }
}

for (const [force, slots] of [
  ['win:t1', [1]],
  ['win:t3', [5]],
  ['lose', [4, 6, 8]],
] as const) {
  test(`plinko: the ball drawn on the canvas rests in ${force === 'lose' ? 'an empty slot away from the top prize' : 'the slot for ' + force}`, async ({
    page,
  }) => {
    const before = await finish(page, 'plinko', force);
    const after = await page.screenshot();
    const c = await canvasBox(page);
    // Which slot changed most? (The ball arriving and the slot's outline.) Counting per slot, rather
    // than averaging positions, is not thrown by a change of render quality softening every edge.
    const band = {
      x0: c.x + (c.width * 20) / 600,
      w: (c.width * 560) / 600 / 9,
      y0: c.y + (c.height * 629) / 760,
      y1: c.y + (c.height * 735) / 760,
    };
    const counts = await pixels<number[]>(
      page,
      [before, after],
      `const [a,b]=datas; const n=new Array(9).fill(0); for(let y=Math.round(arg.y0);y<arg.y1;y++)for(let s=0;s<9;s++)for(let x=Math.round(arg.x0+s*arg.w);x<arg.x0+(s+1)*arg.w;x++){const i=(y*a.width+x)*4; if(Math.abs(a.data[i]-b.data[i])+Math.abs(a.data[i+1]-b.data[i+1])+Math.abs(a.data[i+2]-b.data[i+2])>60)n[s]++;} return n;`,
      band,
    );
    const most = Math.max(...counts);
    expect(most, 'something landed in the slot row').toBeGreaterThan(40);
    const slot = counts.indexOf(most);
    expect(
      counts.filter((n) => n > most * 0.6),
      `changed pixels per slot: ${counts}`,
    ).toHaveLength(1);
    expect([...slots], `changed pixels per slot: ${counts}`).toContain(slot);
  });
}

test('piñata: a prize is drawn in the middle on a win, and nothing but the floor scatter on a loss', async ({
  page,
}) => {
  const centreVariance = async () => {
    const c = await canvasBox(page);
    const shot = await clip(page, {
      x: Math.round(c.x + c.width * 0.36),
      y: Math.round(c.y + c.height * 0.34),
      w: Math.round(c.width * 0.28),
      h: Math.round(c.height * 0.28),
    });
    return pixels<number>(page, [shot], VARIANCE);
  };
  await finish(page, 'pinata', 'win:t2');
  const won = await centreVariance();
  await finish(page, 'pinata', 'lose');
  const lost = await centreVariance();
  expect(won).toBeGreaterThan(1500);
  expect(lost).toBeLessThan(200);
});

test('whack-a-mole: the sign the last mole holds up shows a prize on a win and is blank on a loss', async ({
  page,
}) => {
  const canvasShot = async () => {
    const c = await canvasBox(page);
    // Just inside the edge: the canvas has rounded corners, and the gold or red outline the page
    // puts round a finished game shows through them.
    const m = Math.round(c.width * 0.06);
    return clip(page, {
      x: Math.round(c.x) + m,
      y: Math.round(c.y) + m,
      w: Math.round(c.width) - m * 2,
      h: Math.round(c.height) - m * 2,
    });
  };
  // Same seed, so the same mole comes up in the same hole each time. Only what is on the sign may differ.
  // Compared in 8px blocks by average colour, so a softer picture (the adaptive quality stepping in on a
  // busy machine) does not count as a difference. Returns how many blocks differ and the box they sit
  // in, as fractions of the canvas.
  const DIFF = `const [a,b]=datas; const B=8; let n=0,x0=1e9,y0=1e9,x1=-1,y1=-1; for(let by=0;by+B<=a.height;by+=B)for(let bx=0;bx+B<=a.width;bx+=B){const m=[0,0,0,0,0,0]; for(let y=by;y<by+B;y++)for(let x=bx;x<bx+B;x++){const i=(y*a.width+x)*4; for(let k=0;k<3;k++){m[k]+=a.data[i+k]; m[k+3]+=b.data[i+k];}} if((Math.abs(m[0]-m[3])+Math.abs(m[1]-m[4])+Math.abs(m[2]-m[5]))/(B*B)>45){n++; x0=Math.min(x0,bx); y0=Math.min(y0,by); x1=Math.max(x1,bx+B); y1=Math.max(y1,by+B);}} return {n, w:n?(x1-x0)/a.width:0, h:n?(y1-y0)/a.height:0};`;
  type Diff = { n: number; w: number; h: number };
  await finish(page, 'whack', 'win:t3');
  const won = await canvasShot();
  await finish(page, 'whack', 'lose');
  const lost = await canvasShot();
  await finish(page, 'whack', 'lose');
  const lostAgain = await canvasShot();
  await finish(page, 'whack', 'win:t1');
  const wonTop = await canvasShot();

  // A replay of the same ticket draws the same picture.
  expect((await pixels<Diff>(page, [lost, lostAgain], DIFF)).n).toBeLessThan(2);
  // A win puts a prize picture on the sign: a clear patch of different blocks, no bigger than the sign.
  const prize = await pixels<Diff>(page, [won, lost], DIFF);
  expect(prize.n).toBeGreaterThan(8);
  expect(prize.w).toBeLessThan(0.3);
  expect(prize.h).toBeLessThan(0.3);
  // Different prizes put different pictures on it.
  expect((await pixels<Diff>(page, [won, wonTop], DIFF)).n).toBeGreaterThan(5);
});
