import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { symbolSvg } from '../art/symbols';

export type Pixi = typeof import('./pixi-lib');
/** What a scene is handed: a root container to add things to. */
export type PixiApp = { stage: import('pixi.js').Container };

/** A scene built by a game. `frame` is called every tick with wall-clock milliseconds. */
export type Scene = { frame: (now: number) => void; destroy?: () => void };

let pixiPromise: Promise<Pixi> | null = null;
/** PixiJS is only ever loaded here, on demand, in the browser. It becomes its own shared chunk. */
export function loadPixi(): Promise<Pixi> {
  // A failed download is not remembered, so the next game opened tries again.
  pixiPromise ??= import('./pixi-lib').catch((e: unknown) => {
    pixiPromise = null;
    throw e;
  });
  return pixiPromise;
}

/**
 * Mounts a Pixi canvas of a fixed logical size into `hostRef` and hands a stage to `build`.
 * The reveal never depends on this succeeding: step logic and the result card live outside Pixi,
 * so if WebGL is missing the player still gets their result (`failed` lets the stage say so).
 */
export function usePixiScene<S extends Scene>(
  hostRef: RefObject<HTMLElement | null>,
  width: number,
  height: number,
  build: (PIXI: Pixi, app: PixiApp) => S,
  deps: readonly unknown[],
) {
  const scene = useRef<S | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  // Counts scene builds. Stages list it as an effect dependency so that a rebuilt scene (new theme,
  // new skin) is handed the current state again instead of starting from the resting picture.
  const [built, setBuilt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    let raf = 0;
    let cleanup = () => {};
    void (async () => {
      try {
        const PIXI = await loadPixi();
        if (cancelled) return;
        const renderer = new PIXI.WebGLRenderer();
        await renderer.init({
          width,
          height,
          backgroundAlpha: 0,
          // Multisampling is costly on weak GPUs and adds little on a high-density screen.
          antialias: (window.devicePixelRatio || 1) < 2,
          resolution: Math.min(window.devicePixelRatio || 1, 2),
          autoDensity: false,
          // Only the pieces imported in pixi-lib.ts are used; do not fetch Pixi's optional extension bundles.
          skipExtensionImports: true,
        });
        const stage = new PIXI.Container();
        cleanup = () => {
          cancelAnimationFrame(raf);
          scene.current?.destroy?.();
          scene.current = null;
          renderer.canvas.remove();
          stage.destroy({ children: true });
          renderer.destroy();
        };
        if (cancelled || !hostRef.current) return cleanup();
        const canvas = renderer.canvas as HTMLCanvasElement;
        canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
        canvas.setAttribute('aria-hidden', 'true');
        hostRef.current.prepend(canvas);
        const made = build(PIXI, { stage });
        scene.current = made;
        // Adaptive quality: while frames run slower than about 45fps, step the internal resolution
        // down (the canvas is stretched by CSS, so layout never changes). If it reaches the floor
        // and frames are no faster than at the start, the slowness was not ours to fix (a 30fps cap
        // in a phone's low-power mode, a busy page), so the sharp picture is restored.
        let last = 0;
        const quality = createQuality(renderer.resolution);
        const tick = (now: number) => {
          made.frame(now);
          renderer.render(stage);
          const level = quality.frame(now - last);
          last = now;
          if (level !== renderer.resolution) {
            renderer.resolution = level;
            renderer.resize(width, height);
            // Resizing clears the canvas. Draw again now, in the same frame, or the player would see
            // one blank frame every time the quality changes.
            renderer.render(stage);
            canvas.setAttribute('data-pixi-res', String(level));
          }
          raf = requestAnimationFrame(tick);
        };
        tick(performance.now());
        setStatus('ready');
        setBuilt((n) => n + 1);
      } catch {
        if (!cancelled) setStatus('failed');
      }
    })();
    return () => {
      cancelled = true;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { scene, status, built };
}

/**
 * The adaptive-quality rule, as a pure state machine so it can be tested without a GPU.
 * Feed it each frame's duration in milliseconds; it returns the resolution to render at.
 */
export function createQuality(start: number, floor = 0.5) {
  let level = start;
  let slow = 0;
  let locked = false;
  const recent: number[] = [];
  /** Typical frame time when the first step down was triggered. */
  let origin: number | null = null;
  /** Frames seen since reaching the floor, for the one-off "did any of this help?" check. */
  let verdict: number[] | null = null;
  const median = (a: number[]) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)]!;
  return {
    get level() {
      return level;
    },
    frame(dt: number): number {
      if (locked || dt <= 0 || dt > 1000) return level;
      if (verdict) {
        verdict.push(dt);
        // The first frames after a resize pay for the resize itself; judge the ones after.
        if (verdict.length >= 4 + 10) {
          const after = median(verdict.slice(4));
          // All the way down and frames are neither fast nor clearly faster than at the start:
          // resolution was never the problem. Put the sharp picture back.
          if (after > 22 && origin !== null && after > origin * 0.88) level = start;
          locked = true;
          verdict = null;
        }
        return level;
      }
      recent.push(dt);
      if (recent.length > 6) recent.shift();
      slow = dt > 22 ? slow + 1 : Math.max(0, slow - 1);
      if (slow >= 6 && level > floor) {
        origin ??= median(recent);
        level = Math.max(floor, level > 1 ? 1 : level - 0.25);
        slow = 0;
        if (level === floor) verdict = [];
      }
      return level;
    },
  };
}

/** Symbol art as shared Pixi geometry: one parsed context per symbol per Pixi instance. */
export function symbolFactory(PIXI: Pixi) {
  const cache = new Map<string, import('pixi.js').GraphicsContext>();
  return (id: string, size: number) => {
    let ctx = cache.get(id);
    if (!ctx) {
      ctx = new PIXI.GraphicsContext().svg(symbolSvg(id));
      cache.set(id, ctx);
    }
    const g = new PIXI.Graphics(ctx);
    g.scale.set(size / 100);
    g.pivot.set(50, 50);
    return g;
  };
}

/* ---- tiny easing kit (pure functions of progress 0..1) ---- */
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
export const easeOutBack = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
export const easeInQuad = (t: number) => t * t;

/** Layout shared by the Pixi stages: a canvas box, an action row, a fallback and a tap layer. */
export const pixiCss = /* css */ `
.iw-pixi{position:absolute;inset:0;display:grid;grid-template-rows:minmax(0,1fr) auto;gap:3%}
.iw-pixi-canvas{position:relative;justify-self:center;height:100%;max-width:100%;container-type:inline-size}
.iw-pixi-actions{display:flex;justify-content:center;min-height:48px}
.iw-pixi-actions .iw-btn{min-width:150px;font-size:18px}
.iw-pixi-fallback{position:absolute;inset:0;display:grid;place-items:center;text-align:center;color:var(--iw-muted);font-weight:700;padding:16px}
.iw-pixi-tap{position:absolute;inset:0;width:100%;height:100%;appearance:none;border:0;background:transparent;cursor:pointer;border-radius:16px;padding:0}
`;
