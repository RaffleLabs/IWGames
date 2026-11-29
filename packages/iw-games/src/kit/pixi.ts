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
        // Adaptive quality: if frames run slower than about 45fps, render at a lower internal
        // resolution (the canvas is stretched by CSS, so layout never changes). It never goes back up,
        // which avoids flicker. Cheap phones get a slightly softer picture and a smooth one.
        let last = 0;
        let slow = 0;
        let level = renderer.resolution;
        const tick = (now: number) => {
          made.frame(now);
          renderer.render(stage);
          const dt = now - last;
          last = now;
          if (dt > 22 && dt < 250) slow++;
          else slow = Math.max(0, slow - 1);
          if (slow >= 6 && level > 0.5) {
            level = Math.max(0.5, level > 1 ? 1 : level - 0.25);
            renderer.resolution = level;
            renderer.resize(width, height);
            canvas.setAttribute('data-pixi-res', String(level));
            slow = 0;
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
