/**
 * 《深淵界域：聖遺物戰記》手機版響應式介面（RWD）適配引擎
 * - 僅在手機/窄螢幕（<= 768px）生效，完整保留電腦版原有版面
 * - 底部懸浮按鈕三等分不重疊、手牌區支援拇指橫向滑動、彈窗與辭典自動單/雙欄排版
 */
(function () {
  function injectMobileStyles() {
    if (document.getElementById('mobile-rwd-styles')) return;
    const style = document.createElement('style');
    style.id = 'mobile-rwd-styles';
    style.textContent = `
      @media (max-width: 768px) {
        html, body {
          max-width: 100vw !important;
          overflow-x: hidden !important;
          -webkit-text-size-adjust: 100%;
        }

        body {
          padding-bottom: 64px !important;
        }

        /* 防止任何外層容器寫死桌機寬度導致左右溢出 */
        #app, main, header, section,
        [class*="container"], [class*="wrapper"], [class*="lobby"],
        [class*="room"], [class*="arena"], [class*="board"], [class*="panel"] {
          max-width: 100% !important;
          min-width: 0 !important;
          box-sizing: border-box !important;
        }

        /* 大廳輸入框與按鈕自動換行對齊 */
        input[type="text"], input:not([type]), select {
          max-width: 100% !important;
          font-size: 16px !important; /* 防止 iOS Safari 點擊輸入框自動放大畫面 */
        }

        /* 對手狀態卡片自動並排換行，不擠壓數值 */
        [class*="player-list"], [class*="opponents"], [class*="players"] {
          display: flex !important;
          flex-wrap: wrap !important;
          gap: 6px !important;
          justify-content: center !important;
        }
        [class*="player-card"], [class*="opponent-card"], [class*="enemy-card"] {
          flex: 1 1 calc(50% - 8px) !important;
          min-width: 145px !important;
          max-width: 100% !important;
          padding: 8px !important;
          font-size: 12px !important;
        }

        /* 底部工具列背景條與三個功能按鈕三等分排列（零重疊） */
        #mobile-bottom-dock {
          display: block !important;
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          height: 50px;
          background: rgba(14, 12, 20, 0.96);
          border-top: 1px solid rgba(200, 157, 71, 0.4);
          z-index: 99997;
          pointer-events: none;
        }

        #p3-market-btn {
          left: 6px !important;
          bottom: 7px !important;
          width: calc(33.33% - 8px) !important;
          padding: 8px 4px !important;
          font-size: 11px !important;
          text-align: center !important;
          white-space: nowrap !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
        }

        #fx-mode-btn {
          left: calc(33.33% + 4px) !important;
          bottom: 7px !important;
          width: calc(33.33% - 8px) !important;
          padding: 8px 4px !important;
          font-size: 11px !important;
          text-align: center !important;
          white-space: nowrap !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
        }

        #rpg-audio-widget {
          right: 6px !important;
          bottom: 7px !important;
          width: calc(33.33% - 8px) !important;
        }
        #rpg-audio-toggle-btn {
          width: 100% !important;
          padding: 8px 4px !important;
          font-size: 11px !important;
          text-align: center !important;
          white-space: nowrap !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
        }
        /* 手機版隱藏音效按鈕內的曲風括號副標，保持文字清晰 */
        #rpg-audio-toggle-btn span {
          display: none !important;
        }

        /* 音效混音面板在手機置中顯示 */
        #rpg-audio-panel {
          position: fixed !important;
          left: 10px !important;
          right: 10px !important;
          bottom: 56px !important;
          width: auto !important;
          max-width: 360px !important;
          margin: 0 auto !important;
        }

        /* 戰鬥戰術提示條允許自動換行，不超出螢幕左右邊界 */
        #p3-tactical-hud {
          bottom: 54px !important;
          width: 94vw !important;
          max-width: 94vw !important;
          white-space: normal !important;
          line-height: 1.35 !important;
          font-size: 12px !important;
          padding: 6px 10px !important;
          text-align: center !important;
        }

        /* 特寫大字橫幅在手機縮放為精巧尺寸，避免遮擋戰場 */
        #combat-callout-stage {
          top: 7% !important;
          width: 94vw !important;
        }
        .cc-banner {
          padding: 8px 10px 8px !important;
          border-radius: 12px !important;
        }
        .cc-route {
          gap: 4px !important;
          margin-bottom: 4px !important;
        }
        .cc-actor-pill, .cc-target-pill {
          font-size: 12px !important;
          padding: 2px 8px !important;
        }
        .cc-arrow {
          font-size: 13px !important;
        }
        .cc-skill {
          font-size: 18px !important;
        }
        .cc-outcome {
          font-size: 16px !important;
        }

        /* 互動彈窗與能力辭典手機版適配 */
        .p3-modal-box, [class*="modal-content"], [class*="modal-box"] {
          width: 95vw !important;
          max-width: 95vw !important;
          max-height: 82vh !important;
          padding: 14px 12px !important;
        }
        .p3-modal-title {
          font-size: 15px !important;
        }
        .p3-tab-btn {
          font-size: 12px !important;
          padding: 6px 4px !important;
        }

        /* 能力辭典卡片改為手機雙欄緊湊網格 */
        .codex-item {
          min-height: 155px !important;
          max-height: 205px !important;
          padding: 8px !important;
          font-size: 12px !important;
        }
        .codex-item .codex-item-art,
        .codex-item img {
          height: 56px !important;
          max-height: 56px !important;
        }

        /* 手牌單張固定寬度，搭配容器橫向滑動 */
        .hand-card, .relic-card:not(.codex-item) {
          flex: 0 0 118px !important;
          width: 118px !important;
          min-width: 118px !important;
          max-width: 118px !important;
          padding: 7px !important;
          font-size: 11px !important;
        }
        .hand-card img, .relic-card:not(.codex-item) img {
          max-height: 52px !important;
        }
      }

      @media (max-width: 520px) {
        .p3-grid-2 {
          grid-template-columns: 1fr !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function applyMobileContainerLayout() {
    const isMobile = window.innerWidth <= 768;

    let dock = document.getElementById('mobile-bottom-dock');
    if (isMobile && !dock && document.body) {
      dock = document.createElement('div');
      dock.id = 'mobile-bottom-dock';
      document.body.appendChild(dock);
    } else if (!isMobile && dock) {
      dock.remove();
    }

    // 讓手牌容器在手機版自動啟用橫向滑動，避免卡片重疊壓扁
    const sampleHandCard = Array.from(document.querySelectorAll('.hand-card, .relic-card'))
      .find(el => !el.classList.contains('codex-item') && !el.closest('#codexModal'));
    if (sampleHandCard && sampleHandCard.parentElement) {
      const handWrap = sampleHandCard.parentElement;
      if (isMobile) {
        handWrap.style.display = 'flex';
        handWrap.style.flexWrap = 'nowrap';
        handWrap.style.overflowX = 'auto';
        handWrap.style.webkitOverflowScrolling = 'touch';
        handWrap.style.justifyContent = 'flex-start';
        handWrap.style.gap = '8px';
        handWrap.style.padding = '12px 8px 8px';
        handWrap.style.width = '100%';
      } else {
        handWrap.style.overflowX = '';
        handWrap.style.flexWrap = '';
      }
    }

    // 讓能力辭典網格在手機版固定為 2 欄
    const sampleCodex = document.querySelector('.codex-item');
    if (sampleCodex && sampleCodex.parentElement) {
      const codexGrid = sampleCodex.parentElement;
      if (isMobile) {
        codexGrid.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
        codexGrid.style.gap = '8px';
      } else {
        codexGrid.style.gridTemplateColumns = '';
        codexGrid.style.gap = '';
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    injectMobileStyles();
    applyMobileContainerLayout();
    window.addEventListener('resize', applyMobileContainerLayout);
    document.addEventListener('click', () => {
      if (window.innerWidth <= 768) {
        requestAnimationFrame(applyMobileContainerLayout);
      }
    }, true);
  });
})();
