import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { symbolSvg } from '../art/symbols';

export type Pixi = typeof import('pixi.js');
export type PixiApp = import('pixi.js').Application;

/** A scene built by a game. `frame` is called every tick with wall-clock milliseconds. */
export type Scene = { frame: (now: number) => void; destroy?: () => void };

let pixiPromise: Promise<Pixi> | null = null;
/** PixiJS is only ever loaded here, on demand, in the browser. It becomes its own shared chunk. */
export function loadPixi(): Promise<Pixi> {
  pixiPromise ??= import('pixi.js');
  return pixiPromise;
}

/**
 * Mounts a Pixi canvas of a fixed logical size into `hostRef` and hands the app to `build`.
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
  useEffect(() => {
    let cancelled = false;
    let app: PixiApp | null = null;
    let made: S | null = null;
    void (async () => {
      try {
        const PIXI = await loadPixi();
        if (cancelled) return;
        const a = new PIXI.Application();
        await a.init({
          width,
          height,
          backgroundAlpha: 0,
          antialias: true,
          resolution: Math.min(window.devicePixelRatio || 1, 2),
          autoDensity: false,
          preference: 'webgl',
        });
        if (cancelled || !hostRef.current) {
          a.destroy(true, { children: true });
          return;
        }
        app = a;
        a.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
        a.canvas.setAttribute('aria-hidden', 'true');
        hostRef.current.prepend(a.canvas);
        made = build(PIXI, a);
        scene.current = made;
        const s = made;
        a.ticker.add(() => s.frame(performance.now()));
        setStatus('ready');
      } catch {
        if (!cancelled) setStatus('failed');
      }
    })();
    return () => {
      cancelled = true;
      scene.current = null;
      made?.destroy?.();
      app?.destroy(true, { children: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { scene, status };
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
.iw-pixi-canvas{position:relative;justify-self:center;height:100%;max-width:100%}
.iw-pixi-actions{display:flex;justify-content:center;min-height:48px}
.iw-pixi-actions .iw-btn{min-width:150px;font-size:18px}
.iw-pixi-fallback{position:absolute;inset:0;display:grid;place-items:center;text-align:center;color:var(--iw-muted);font-weight:700;padding:16px}
.iw-pixi-tap{position:absolute;inset:0;width:100%;height:100%;appearance:none;border:0;background:transparent;cursor:pointer;border-radius:16px;padding:0}
`;
