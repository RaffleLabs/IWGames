/** The kit stylesheet. Rendered by GameHost through React's <style precedence>, so it is
 *  de-duplicated, works with server rendering and needs no CSS pipeline in the host app. */
export const kitCss = /* css */ `
.iw-root{--iw-ar:1;--iw-glow:color-mix(in oklab,var(--iw-highlight) 65%,transparent);container:iwroot/size;position:relative;display:grid;grid-template-rows:auto auto minmax(0,1fr) auto;width:100%;height:100%;min-height:min(440px,100dvh);box-sizing:border-box;overflow:hidden;isolation:isolate;border-radius:20px;color:var(--iw-text);background:var(--iw-base);font-family:ui-rounded,"SF Pro Rounded","Nunito","Segoe UI",system-ui,sans-serif;font-size:16px;line-height:1.3;-webkit-tap-highlight-color:transparent;touch-action:manipulation;user-select:none;-webkit-user-select:none;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
.iw-root *,.iw-root *::before,.iw-root *::after{box-sizing:border-box}
.iw-root::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(70% 46% at 50% 44%,color-mix(in oklab,var(--iw-highlight) 30%,transparent),transparent 72%),conic-gradient(from 200deg at 50% 46%,transparent 0 8deg,color-mix(in oklab,var(--iw-highlight) 9%,transparent) 8deg 14deg,transparent 14deg 150deg,color-mix(in oklab,var(--iw-highlight) 9%,transparent) 150deg 158deg,transparent 158deg)}
.iw-bar{display:flex;align-items:center;gap:8px;min-height:48px}
.iw-pill{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:40px;padding:0 clamp(8px,3.4cqw,16px);min-width:0;overflow:hidden;text-overflow:ellipsis;border-radius:999px;background:var(--iw-base);border:2px solid var(--iw-highlight);box-shadow:0 0 14px -3px var(--iw-glow);font-weight:800;font-size:clamp(11.5px,3.7cqw,14px);letter-spacing:.03em;text-transform:uppercase;white-space:nowrap}
.iw-pill[data-iw-total]{flex:1 1 0;max-width:230px;color:var(--iw-on-highlight);background:var(--iw-highlight);background:linear-gradient(180deg,color-mix(in oklab,var(--iw-highlight) 78%,white),var(--iw-highlight) 55%)}
.iw-pill svg{width:18px;height:18px}
.iw-pill b{font-weight:900}
.iw-pill[data-bump="1"]{animation:iw-bump .5s cubic-bezier(.3,1.6,.5,1)}
.iw-spacer{flex:1}
.iw-icon-btn{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;border:2px solid color-mix(in oklab,var(--iw-text) 45%,transparent);background:var(--iw-surface);color:var(--iw-text);cursor:pointer;padding:0}
.iw-icon-btn svg{width:22px;height:22px}
.iw-stagewrap{position:relative;container-type:size;display:grid;place-items:center;min-height:0;min-width:0;margin:6px 0}
.iw-fit:focus{outline:none}.iw-summary h2:focus{outline:none}
.iw-fit{position:relative;width:min(100cqw,calc(100cqh * var(--iw-ar)));aspect-ratio:var(--iw-ar);max-width:560px}
.iw-fit{animation:iw-enter .32s cubic-bezier(.2,1.2,.4,1) both}.iw-fit[data-odd="1"]{animation-name:iw-enter2}
.iw-foot{display:grid;justify-items:center;align-content:center;gap:8px;min-height:104px;text-align:center}
.iw-powered{font-size:11px;color:var(--iw-muted);font-weight:600}.iw-powered b{color:var(--iw-text)}
.iw-heading{height:0;overflow:hidden;visibility:hidden;margin:0;text-align:center;font-family:"Arial Black","Segoe UI Black","Helvetica Neue",Impact,sans-serif;font-style:italic;font-weight:900;line-height:.88;letter-spacing:-.02em;text-transform:uppercase;font-size:clamp(30px,12cqw,60px);transform:rotate(-4deg);filter:drop-shadow(0 4px 0 rgba(0,0,0,.4))}
.iw-heading span{display:block}.iw-heading span+span{color:var(--iw-highlight);text-shadow:0 0 26px var(--iw-glow)}
.iw-heading::after{content:"";display:block;width:46%;height:5px;margin:8px auto 0;border-radius:999px;background:var(--iw-highlight);transform:skewX(-30deg)}
@container iwroot (min-height:720px){.iw-heading{height:auto;overflow:visible;visibility:visible;margin:8px 0 0}}
@container iwroot (max-height:719px){.iw-powered{display:none}.iw-foot{min-height:76px;gap:4px}}
@container iwroot (max-height:520px){.iw-foot{display:flex;justify-content:space-between;min-height:68px}}
.iw-hint{color:var(--iw-text);font-size:15px;font-weight:600;min-width:0}
.iw-btn{appearance:none;white-space:nowrap;flex:none;border:0;cursor:pointer;min-height:48px;min-width:44px;padding:0 26px;border-radius:999px;font:inherit;font-weight:900;font-style:italic;letter-spacing:.01em;color:var(--iw-on-highlight);background:var(--iw-highlight);background:linear-gradient(180deg,color-mix(in oklab,var(--iw-highlight) 74%,white) 0%,var(--iw-highlight) 52%);box-shadow:inset 0 2px 0 rgba(255,255,255,.45),0 4px 0 var(--iw-highlight-deep),0 0 24px -4px var(--iw-glow);transition:transform .08s,box-shadow .08s}
.iw-btn-xl{min-height:58px;min-width:min(78%,300px);font-size:clamp(18px,6cqw,26px)}
.iw-panel{border-radius:26px;border:3px solid var(--iw-highlight);background:color-mix(in oklab,var(--iw-surface) 55%,var(--iw-base));box-shadow:0 0 30px -2px var(--iw-glow),inset 0 0 34px -12px var(--iw-glow)}
.iw-btn:active{transform:translateY(3px);box-shadow:inset 0 2px 0 rgba(255,255,255,.45),0 1px 0 var(--iw-highlight-deep)}
.iw-btn[data-kind="ghost"]{background:transparent;color:var(--iw-text);border:2px solid color-mix(in oklab,var(--iw-text) 55%,transparent);box-shadow:none;font-style:normal;font-weight:800;min-width:min(60%,210px)}
.iw-btn:disabled{opacity:.55;cursor:default}
.iw-root :focus-visible{outline:3px solid var(--iw-text);outline-offset:2px;box-shadow:0 0 0 6px var(--iw-base)}
.iw-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.iw-overlay{position:absolute;inset:0;z-index:5;display:grid;place-items:center;text-align:center;padding:24px;background:radial-gradient(70% 46% at 50% 36%,color-mix(in oklab,var(--iw-highlight) 26%,transparent),transparent 70%),radial-gradient(90% 70% at 50% 40%,var(--iw-surface2),var(--iw-base));border:0;color:inherit;font:inherit;width:100%;cursor:pointer;animation:iw-fade .3s both}
.iw-title-mascot{width:min(42cqmin,200px);width:min(42vmin,200px);aspect-ratio:1;margin:0 auto 16px;filter:drop-shadow(0 14px 18px rgba(0,0,0,.45)) drop-shadow(0 0 26px var(--iw-glow));animation:iw-pop .5s cubic-bezier(.3,1.5,.5,1) both,iw-bob 1.6s .5s ease-in-out infinite}
.iw-title-name{display:block;margin:0;font-family:"Arial Black","Segoe UI Black","Helvetica Neue",Impact,sans-serif;font-style:italic;font-weight:900;text-transform:uppercase;letter-spacing:-.02em;line-height:.9;font-size:clamp(30px,9vmin,56px);transform:rotate(-4deg);filter:drop-shadow(0 4px 0 rgba(0,0,0,.4));animation:iw-rise .45s .12s both}.iw-title-name span{display:block}.iw-title-name span+span{color:var(--iw-highlight);text-shadow:0 0 26px var(--iw-glow)}
.iw-title-hint{display:block;margin:18px 0 18px;color:var(--iw-muted);font-weight:600;animation:iw-rise .45s .22s both}
.iw-skip{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:999px;border:2px solid var(--iw-highlight);font-size:13px;font-weight:900;font-style:italic;letter-spacing:.08em;text-transform:uppercase;color:var(--iw-text);box-shadow:0 0 16px -4px var(--iw-glow);animation:iw-rise .45s .32s both,iw-pulse 1.4s .8s ease-in-out infinite}
.iw-result{position:absolute;left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));bottom:max(8px,env(safe-area-inset-bottom));min-height:68px;z-index:4;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:20px;background:var(--iw-surface);border:2px solid var(--iw-line);box-shadow:0 -10px 40px -10px rgba(0,0,0,.6);animation:iw-rise .42s cubic-bezier(.2,1.3,.4,1) both;overflow:hidden}
.iw-result[data-win="1"]{border-color:var(--iw-gold);background:linear-gradient(100deg,color-mix(in oklab,var(--iw-gold) 22%,var(--iw-surface)),var(--iw-surface) 55%);box-shadow:0 -10px 40px -10px rgba(0,0,0,.6),0 0 26px -6px var(--iw-gold)}
.iw-result[data-win="1"]::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.28) 50%,transparent 60%);transform:translateX(-100%);animation:iw-shine 1.4s .3s ease-out both}
.iw-badge{flex:none;display:grid;place-items:center;width:50px;height:50px;border-radius:16px;background:var(--iw-surface2);color:var(--iw-muted);overflow:hidden}
.iw-result[data-win="1"] .iw-badge{background:none;overflow:visible;filter:drop-shadow(0 3px 6px rgba(0,0,0,.45));animation:iw-pop .5s .15s cubic-bezier(.3,1.5,.5,1) both}
.iw-badge svg{width:30px;height:30px}.iw-badge img{width:100%;height:100%;object-fit:cover}
.iw-result-text{flex:1;min-width:0;text-align:left}
.iw-result-text strong{display:block;font-size:17px;font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:.01em;line-height:1.15}.iw-result[data-win="1"] strong{color:var(--iw-gold)}[data-iw-theme="light"] .iw-result[data-win="1"] strong{color:inherit}
.iw-result .iw-btn{padding:0 16px;min-width:0;min-height:44px}
@container iwroot (max-width:420px){.iw-result .iw-badge{width:38px;height:38px;border-radius:12px}.iw-result-text span{font-size:13px}.iw-result .iw-btn{padding:0 12px}}
.iw-result-text span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;color:var(--iw-muted);font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis}
.iw-confetti{position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none}
.iw-summary{position:absolute;inset:0;z-index:6;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:12px;padding:max(16px,env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom));background:radial-gradient(80% 40% at 50% 0%,color-mix(in oklab,var(--iw-highlight) 22%,transparent),transparent 70%),radial-gradient(90% 70% at 50% 0%,var(--iw-surface2),var(--iw-base));animation:iw-fade .25s both}.iw-summary>.iw-btn{justify-self:center;min-width:160px}
.iw-summary h2{margin:0;font-size:clamp(20px,6.4cqw,28px);font-family:"Arial Black","Segoe UI Black","Helvetica Neue",Impact,sans-serif;font-style:italic;font-weight:900;text-transform:uppercase;letter-spacing:-.02em;text-align:center;line-height:1}.iw-summary[data-done="1"] h2{animation:iw-pop .45s cubic-bezier(.3,1.5,.5,1) both}
.iw-sum-head p{margin:8px 0 0;text-align:center;color:var(--iw-muted);font-weight:700;font-size:13px;letter-spacing:.04em;text-transform:uppercase}
.iw-sum-total{display:grid;justify-items:center;gap:2px;margin:12px auto 10px;padding:10px 22px;width:fit-content;min-width:60%;border-radius:20px;border:2px solid var(--iw-line);background:color-mix(in oklab,var(--iw-surface) 70%,transparent);transition:border-color .3s,box-shadow .3s}.iw-sum-total[data-win="1"]{border-color:var(--iw-gold);box-shadow:0 0 26px -6px var(--iw-gold)}.iw-sum-total small{font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--iw-muted)}.iw-sum-total b{display:block;font-size:clamp(26px,9cqw,40px);font-weight:900;font-style:italic;line-height:1.05;font-variant-numeric:tabular-nums;color:var(--iw-text);animation:iw-bump .4s cubic-bezier(.3,1.5,.5,1)}.iw-sum-total[data-win="1"] b{color:var(--iw-gold)}[data-iw-theme="light"] .iw-sum-total[data-win="1"] b{color:var(--iw-text)}
.iw-sum-bar{height:6px;border-radius:999px;background:var(--iw-surface2);overflow:hidden}.iw-sum-bar i{display:block;height:100%;border-radius:inherit;background:var(--iw-highlight);box-shadow:0 0 10px var(--iw-glow);transition:width .25s ease-out}
.iw-list{position:relative;list-style:none;margin:0;padding:2px;overflow:auto;display:grid;gap:8px;align-content:start;overscroll-behavior:contain}
.iw-list li{display:flex;align-items:center;gap:10px;min-height:52px;padding:6px 12px;border-radius:14px;background:var(--iw-surface);border:2px solid var(--iw-line);animation:iw-rise .35s both;font-weight:700}.iw-list li[data-open="0"]{animation:none;opacity:.7}.iw-list li[data-fresh="1"]{animation:iw-flip .38s cubic-bezier(.3,1.4,.5,1) both}
.iw-list li[data-win="1"]{border-color:var(--iw-gold);background:linear-gradient(100deg,color-mix(in oklab,var(--iw-gold) 20%,var(--iw-surface)),var(--iw-surface) 60%)}.iw-list li[data-win="1"][data-fresh="1"]{position:relative;overflow:hidden}.iw-list li[data-win="1"][data-fresh="1"]::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.3) 50%,transparent 60%);transform:translateX(-100%);animation:iw-shine .8s .1s ease-out both}.iw-list li[data-win="0"] .iw-what{color:var(--iw-muted)}
.iw-list .iw-no{color:var(--iw-muted);font-variant-numeric:tabular-nums;min-width:56px;font-size:13px}
.iw-list .iw-what{flex:1;min-width:0}.iw-list svg{width:20px;height:20px;flex:none}
.iw-row-sym{flex:none;width:36px;height:36px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))}.iw-list li[data-fresh="1"] .iw-row-sym{animation:iw-pop .45s .08s cubic-bezier(.3,1.5,.5,1) both}.iw-chip{flex:none;padding:3px 10px;border-radius:999px;background:var(--iw-gold);color:var(--iw-on-gold);font-size:11px;font-weight:900;font-style:italic;letter-spacing:.08em;text-transform:uppercase}.iw-list li svg{color:var(--iw-muted)}.iw-cover{flex:1;height:14px;border-radius:999px;background:linear-gradient(90deg,var(--iw-surface2) 25%,color-mix(in oklab,var(--iw-highlight) 35%,var(--iw-surface2)) 50%,var(--iw-surface2) 75%);background-size:200% 100%;animation:iw-shimmer 1.1s linear infinite}
.iw-state{display:grid;gap:12px;place-items:center;text-align:center;color:var(--iw-muted);font-weight:700}
.iw-spinner{width:44px;height:44px;border-radius:50%;border:4px solid var(--iw-line);border-top-color:var(--iw-highlight);animation:iw-spin .8s linear infinite}
.iw-sym{display:block;width:100%;height:100%;overflow:visible;object-fit:contain;-webkit-user-drag:none;pointer-events:none}.iw-sym[data-own]{object-fit:cover;border-radius:14%}
@keyframes iw-bump{0%{transform:scale(1)}40%{transform:scale(1.18)}100%{transform:scale(1)}}
@keyframes iw-bob{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-10px) rotate(3deg)}}
@keyframes iw-rise{from{opacity:0;transform:translateY(24px) scale(.96)}to{opacity:1;transform:none}}
@keyframes iw-shine{to{transform:translateX(100%)}}
@keyframes iw-spin{to{transform:rotate(360deg)}}
@keyframes iw-pop{0%{transform:scale(.4);opacity:0}60%{transform:scale(1.15);opacity:1}100%{transform:scale(1)}}
@keyframes iw-squash{0%{transform:scale(1)}35%{transform:scale(1.12,.86)}70%{transform:scale(.95,1.06)}100%{transform:scale(1)}}
@keyframes iw-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
@keyframes iw-fade{from{opacity:0}to{opacity:1}}
@keyframes iw-enter{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}@keyframes iw-enter2{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}@keyframes iw-flip{0%{transform:perspective(600px) rotateX(-80deg);opacity:.3}100%{transform:none;opacity:1}}@keyframes iw-shimmer{to{background-position:-200% 0}}
.iw-root[data-iw-pace="calm"] *,.iw-root[data-iw-pace="calm"] *::after{animation-duration:.01s!important;animation-iteration-count:1!important;transition-duration:.2s!important}
@media (max-height:430px){.iw-bar{min-height:36px}.iw-foot{min-height:56px}.iw-result{min-height:52px;padding:4px 8px}.iw-result-text span{white-space:nowrap}}
`;
