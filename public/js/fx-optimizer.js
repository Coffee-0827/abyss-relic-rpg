(function () {
  const FX_STORAGE_KEY = 'abyss_fx_quality_mode_v1';
  let fxMode = 'SMOOTH'; // 'SMOOTH' | 'OFF'
  try {
    const saved = localStorage.getItem(FX_STORAGE_KEY);
    if (saved === 'SMOOTH' || saved === 'OFF') fxMode = saved;
  } catch (e) {}

  try {
    Object.defineProperty(window, 'devicePixelRatio', {
      configurable: true,
      get() { return 1; }
    });
  } catch (e) {}

  // 攔截 Canvas 2D：停用 shadowBlur 與高耗能 lighter 混色，並在 OFF 模式下完全跳過繪製
  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, attrs) {
    const ctx = origGetContext.call(this, type, attrs);
    if (type === '2d' && ctx && !ctx.__fxDeepOptimized) {
      ctx.__fxDeepOptimized = true;
      const canvasEl = this;
      const isOverlayCanvas = () =>
        canvasEl.style.pointerEvents === 'none' ||
        canvasEl.width >= 300 ||
        /fx|vfx|particle|effect|canvas/i.test(canvasEl.id + ' ' + canvasEl.className);

      try {
        Object.defineProperty(ctx, 'shadowBlur', {
          configurable: true,
          get() { return 0; },
          set() {}
        });
        let compOp = 'source-over';
        Object.defineProperty(ctx, 'globalCompositeOperation', {
          configurable: true,
          get() { return compOp; },
          set(val) {
            compOp = (val === 'lighter' || val === 'screen') ? 'source-over' : val;
          }
        });
      } catch (e) {}

      ['arc', 'fillRect', 'drawImage', 'stroke', 'fill'].forEach(fnName => {
        if (typeof ctx[fnName] !== 'function') return;
        const origFn = ctx[fnName].bind(ctx);
        ctx[fnName] = function (...args) {
          if (fxMode === 'OFF' && isOverlayCanvas()) return;
          return origFn(...args);
        };
      });
    }
    return ctx;
  };

  // 攔截 Web Animations API (element.animate)，防止結算煙火或連擊產生大量無法回收的動畫物件
  if (typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function') {
    const origAnimate = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      if (fxMode === 'OFF') {
        return {
          finished: Promise.resolve(),
          cancel() {},
          play() {},
          pause() {},
          finish() {},
          onfinish: null
        };
      }
      if (options && typeof options === 'object' && options.iterations === Infinity) {
        options = { ...options, iterations: 2 };
      }
      return origAnimate.call(this, keyframes, options);
    };
  }

  // 嚴格限制同屏動態 DOM 特效節點（最多 6 個），超出直接從 DOM 移除避免記憶體與重排累積
  const activeFxNodes = [];
  const MAX_FX_NODES = 6;
  const FX_REGEX = /fx|vfx|particle|shake|slash|spark|float|dmg|damage|boom|hit|spell|aura|burst|confetti|firework|flash|ripple/i;

  function purgeAllFloatingFx() {
    while (activeFxNodes.length > 0) {
      const node = activeFxNodes.pop();
      if (node && node.parentNode && node.style && node.style.pointerEvents === 'none') {
        node.remove();
      }
    }
    document.querySelectorAll('canvas').forEach(c => {
      if (c.style.pointerEvents === 'none' || c.width >= 300) {
        const ctx = c.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, c.width, c.height);
      }
    });
  }

  document.addEventListener('animationstart', (e) => {
    const el = e.target;
    if (!el || el.nodeType !== 1) return;
    if (el.closest('#combat-callout-stage, #rpg-audio-widget, #p3-market-modal, #p3-convert-modal, #p3-forcesell-modal')) return;

    const cls = String(el.className || '') + ' ' + String(el.id || '');
    const isFx = FX_REGEX.test(cls) || el.style.pointerEvents === 'none';
    if (!isFx) return;

    if (fxMode === 'OFF') {
      el.style.animation = 'none';
      el.style.transition = 'none';
      if (el.style.pointerEvents === 'none' && el.parentNode) el.remove();
      return;
    }

    if (!activeFxNodes.includes(el)) {
      activeFxNodes.push(el);
      if (activeFxNodes.length > MAX_FX_NODES) {
        const oldest = activeFxNodes.shift();
        if (oldest && oldest !== el && oldest.parentNode && oldest.style.pointerEvents === 'none') {
          oldest.remove();
        }
      }
    }
  }, true);

  document.addEventListener('animationend', (e) => {
    const idx = activeFxNodes.indexOf(e.target);
    if (idx !== -1) activeFxNodes.splice(idx, 1);
  }, true);

  function applyBodyFxClass() {
    if (!document.body) return;
    document.body.classList.toggle('fx-mode-off', fxMode === 'OFF');
    document.body.classList.toggle('fx-mode-smooth', fxMode === 'SMOOTH');
    if (fxMode === 'OFF') purgeAllFloatingFx();
  }

  function mountFxToggleButton() {
    if (document.getElementById('fx-mode-btn')) return;
    applyBodyFxClass();

    const btn = document.createElement('button');
    btn.id = 'fx-mode-btn';
    btn.style.cssText = [
      'position:fixed',
      'left:156px',
      'bottom:16px',
      'z-index:99998',
      'background:linear-gradient(135deg,#1d2233 0%,#2b334d 100%)',
      'color:#9ad1ff',
      'border:1.5px solid #4d79b8',
      'border-radius:999px',
      'padding:8px 14px',
      'font-size:13px',
      'font-weight:bold',
      'cursor:pointer',
      'box-shadow:0 4px 12px rgba(0,0,0,0.55)',
      'font-family:"Microsoft JhengHei",sans-serif'
    ].join(';');

    function syncLabel() {
      btn.textContent = fxMode === 'SMOOTH' ? '✨ 特效：流暢GPU' : '⚡ 特效：極速關閉';
      btn.style.color = fxMode === 'SMOOTH' ? '#9ad1ff' : '#ffd17a';
      btn.style.borderColor = fxMode === 'SMOOTH' ? '#4d79b8' : '#b8863b';
    }
    syncLabel();

    btn.addEventListener('click', () => {
      fxMode = fxMode === 'SMOOTH' ? 'OFF' : 'SMOOTH';
      try { localStorage.setItem(FX_STORAGE_KEY, fxMode); } catch (e) {}
      applyBodyFxClass();
      syncLabel();
    });

    // 點擊結算/返回大廳/再來一局按鈕時立即清空殘留戰鬥特效
    document.addEventListener('click', (e) => {
      const b = e.target && e.target.closest('button');
      if (!b) return;
      const t = b.textContent || '';
      if (t.includes('返回') || t.includes('結算') || t.includes('再來') || t.includes('離開') || t.includes('確認')) {
        purgeAllFloatingFx();
      }
    }, true);

    document.body.appendChild(btn);
  }

  window.addEventListener('DOMContentLoaded', mountFxToggleButton);
})();

