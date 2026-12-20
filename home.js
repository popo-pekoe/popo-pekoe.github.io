/* home.js  Version 1.00
   各アプリの隅に「🏠」を出して、トップページへ戻れるようにする共通スクリプト。
   <script src="https://popo-pekoe.github.io/home.js" defer></script>
   data-pos="tl|tr|bl|br"  置く隅（省略時 tl=左上）
   data-tap                ながおしではなく、1回のタップで戻る（大人向け） */
(() => {
  const me = document.currentScript;
  const HOME = 'https://popo-pekoe.github.io/';
  const HOLD = 1000;
  if (window.top !== window || document.getElementById('popo-home')) return;

  const pos = (me && me.dataset.pos) || 'tl';
  const tap = !!me && me.hasAttribute('data-tap');
  const v = pos[0] === 'b' ? 'bottom' : 'top';
  const h = pos[1] === 'r' ? 'right' : 'left';

  const host = document.createElement('div');
  host.id = 'popo-home';
  host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;' +
    v + ':calc(6px + env(safe-area-inset-' + v + ', 0px));' +
    h + ':calc(6px + env(safe-area-inset-' + h + ', 0px))';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML =
    '<style>' +
    'button{all:unset;box-sizing:border-box;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;' +
    'cursor:pointer;font:22px/1 sans-serif;opacity:.75;box-shadow:0 2px 6px rgba(0,0,0,.3);' +
    'background:conic-gradient(#f2a93b var(--p,0%),#fff 0);touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}' +
    'button span{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#fff}' +
    'button:hover,button:focus-visible,button.on{opacity:1}' +
    'button:focus-visible{outline:3px solid #f2b84b;outline-offset:2px}' +
    'i{position:absolute;' + h + ':0;' + (v === 'top' ? 'top:50px' : 'bottom:50px') + ';white-space:nowrap;' +
    'font:700 13px/1 sans-serif;font-style:normal;color:#fff;background:rgba(0,0,0,.75);padding:7px 10px;border-radius:999px;pointer-events:none}' +
    'i[hidden]{display:none}' +
    '@media print{button,i{display:none}}' +
    '</style>' +
    '<button type="button" aria-label="トップページへもどる"><span aria-hidden="true">🏠</span></button>' +
    '<i hidden>ながおしで もどる</i>';

  const btn = root.querySelector('button');
  const hint = root.querySelector('i');
  let raf = 0, hintTimer = 0, holding = false, pid = null;
  const go = () => { location.href = HOME; };
  const reset = () => {
    cancelAnimationFrame(raf);
    holding = false;
    btn.classList.remove('on');
    btn.style.removeProperty('--p');
  };

  if (!tap) {
    btn.addEventListener('pointerdown', e => {
      if (e.button > 0 || holding) return; /* 2本目の指は無視する */
      pid = e.pointerId;
      try { btn.setPointerCapture(pid); } catch (_) {} /* 指が少しずれても続ける */
      holding = true;
      btn.classList.add('on');
      hint.hidden = false;
      clearTimeout(hintTimer);
      const t0 = performance.now();
      const step = now => {
        const p = Math.min(1, (now - t0) / HOLD);
        btn.style.setProperty('--p', p * 100 + '%');
        if (p >= 1) { reset(); go(); } else raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    const end = e => {
      if (!holding || e.pointerId !== pid) return;
      reset();
      hintTimer = setTimeout(() => { hint.hidden = true; }, 1500);
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => btn.addEventListener(n, end));
  }
  /* タップ指定のとき、またはキーボード操作（detail===0）はすぐ戻る */
  btn.addEventListener('click', e => { if (tap || e.detail === 0) go(); });
  btn.addEventListener('contextmenu', e => e.preventDefault());
  /* ボタンの操作がゲーム側のタップ判定に伝わらないようにする */
  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'keydown', 'keyup']
    .forEach(n => host.addEventListener(n, e => e.stopPropagation()));

  const mount = () => document.body.appendChild(host);
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);
})();
