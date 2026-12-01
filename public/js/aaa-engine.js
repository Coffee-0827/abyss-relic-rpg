(function () {
  let isInternalUpdate = false;
  let enhanceScheduled = false;
  let latestPlayers = [];
  let cardCatalog = [];
  let godCatalog = [];
  let sortedCardNames = [];
  let lastComboSig = '';
  let lastLogSig = '';

  const ATTACK_CARD_NAMES = [
    '小破甲劍', '中破甲劍', '大破甲劍', '終極破甲劍',
    '小暴擊斧', '中暴擊斧', '大暴擊斧', '終極暴擊斧',
    '小吸血刃', '中吸血刃', '大吸血刃', '終極吸血刃',
    '小必中槍', '中必中槍', '大必中槍', '終極必中槍',
    '小火球術', '中火球術', '大火球術', '終極火球術',
    '小冰凍術', '中冰凍術', '大冰凍術', '終極冰凍術',
    '小雷擊術', '中雷擊術', '大雷擊術', '終極雷擊術',
    '小劇毒術', '中劇毒術', '大劇毒術', '終極劇毒術'
  ];

  // ==================== 1. Web Audio API 輕量音效合成器 ====================
  class SoundFX {
    constructor() {
      this.muted = false;
      this.ctx = null;
    }
    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    }
    playTone(freq, type, duration, vol = 0.09, slideTo = null) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, this.ctx.currentTime + duration);
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    }
    hover() { this.playTone(540, 'sine', 0.04, 0.02, 700); }
    select() { this.playTone(460, 'triangle', 0.1, 0.07, 860); }
    slash() { this.playTone(210, 'sawtooth', 0.18, 0.12, 55); }
    heal() { this.playTone(523.25, 'sine', 0.2, 0.08, 783.99); }
    levelUp() {
      [523, 659, 784, 1046].forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 'triangle', 0.22, 0.09), idx * 75);
      });
    }
  }
  const sfx = new SoundFX();

  // ==================== 2. 載入卡牌與守護神字典 ====================
  fetch('/api/codex')
    .then(r => r.json())
    .then(data => {
      cardCatalog = data.cards || [];
      godCatalog = data.gods || [];
      sortedCardNames = [...cardCatalog].sort((a, b) => b.name.length - a.name.length);
      scheduleUIEnhance();
    })
    .catch(() => {});

  function identifyCardMeta(cardEl) {
    if (!sortedCardNames.length) return null;
    const text = cardEl.textContent || '';
    for (const meta of sortedCardNames) {
      if (text.includes(meta.name)) return meta;
    }
    return null;
  }

  function getPlayerCurrentMP() {
    if (typeof socket !== 'undefined' && latestPlayers.length) {
      const me = latestPlayers.find(p => p.id === socket.id);
      if (me) return Number(me.mp) || 0;
    }
    const mpEl = document.querySelector('#my-mp, .my-mp-val');
    if (mpEl) {
      const m = mpEl.textContent.match(/\d+/);
      if (m) return parseInt(m[0], 10);
    }
    return 15;
  }

  // ==================== 3. 智能卡牌連攜高亮 ====================
  function updateComboHighlights() {
    const allCards = Array.from(document.querySelectorAll('.relic-card')).filter(
      el => !el.closest('#codex-modal, .codex-grid')
    );
    const selectedEls = allCards.filter(el => el.classList.contains('selected'));
    const sig = selectedEls.map(el => el.textContent.trim().slice(0, 16)).join('|') + `::${allCards.length}::${getPlayerCurrentMP()}`;
    if (sig === lastComboSig) return;
    lastComboSig = sig;

    let banner = document.getElementById('aaa-combo-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'aaa-combo-banner';
      document.body.appendChild(banner);
    }

    if (selectedEls.length === 0 || !sortedCardNames.length) {
      allCards.forEach(c => {
        c.classList.remove('aaa-combo-match', 'aaa-combo-dim');
        const badge = c.querySelector('.aaa-combo-badge');
        if (badge) badge.remove();
      });
      banner.style.display = 'none';
      return;
    }

    const selectedMetas = selectedEls.map(identifyCardMeta).filter(Boolean);
    const hasAttackMain = selectedMetas.some(m => m.type === 'WEAPON' || m.type === 'MAGIC');
    const hasStack = selectedMetas.some(m => m.type === 'STACK');
    const hasStackableArmor = selectedMetas.some(m => m.type === 'ARMOR' && m.stackable);

    const currentMP = getPlayerCurrentMP();
    const usedMP = selectedMetas.reduce((sum, m) => sum + (m.costMP || 0), 0);
    const remainMP = Math.max(0, currentMP - usedMP);
    let matchCount = 0;

    allCards.forEach(cardEl => {
      const oldBadge = cardEl.querySelector('.aaa-combo-badge');
      if (oldBadge) oldBadge.remove();

      if (cardEl.classList.contains('selected')) {
        cardEl.classList.remove('aaa-combo-match', 'aaa-combo-dim');
        return;
      }

      const meta = identifyCardMeta(cardEl);
      let isMatch = false;
      let badgeLabel = '';

      if (meta) {
        if (hasAttackMain && meta.type === 'STACK') {
          isMatch = true;
          badgeLabel = meta.mult > 1 ? `⚡ 連攜 ×${meta.mult}倍` : `⚡ 疊加 +${meta.power}`;
        } else if (!hasAttackMain && hasStack && (meta.type === 'WEAPON' || meta.type === 'MAGIC')) {
          isMatch = true;
          badgeLabel = `⚔️ 主攻連攜`;
        } else if (hasStackableArmor && meta.type === 'ARMOR' && meta.stackable) {
          isMatch = true;
          badgeLabel = `🛡️ 疊加格擋 +${meta.power}`;
        }
      }

      if (isMatch) {
        matchCount++;
        cardEl.classList.add('aaa-combo-match');
        cardEl.classList.remove('aaa-combo-dim');
        const badge = document.createElement('div');
        const affordable = (meta.costMP || 0) <= remainMP;
        badge.className = affordable ? 'aaa-combo-badge' : 'aaa-combo-badge warn-mp';
        badge.textContent = affordable ? badgeLabel : `💧 缺魔 (${meta.costMP}MP)`;
        cardEl.appendChild(badge);
      } else {
        cardEl.classList.remove('aaa-combo-match');
        cardEl.classList.add('aaa-combo-dim');
      }
    });

    banner.style.display = 'block';
    if (hasAttackMain) {
      banner.textContent = matchCount > 0
        ? `⚡ 連攜共鳴：亮起的 ${matchCount} 張【攻擊增幅】可疊加出牌！（剩餘 ${remainMP} MP）`
        : `⚔️ 已選主攻牌（手牌目前無可疊加的增幅牌，可直接點擊目標攻擊）`;
    } else if (hasStack) {
      banner.textContent = matchCount > 0
        ? `🔥 增幅就緒：請加選亮起的 ${matchCount} 張【物理武器 / 元素魔法】作為主攻！`
        : `⚠️ 增幅牌需搭配【物理武器 / 元素魔法】主攻牌才能發動！`;
    } else if (hasStackableArmor) {
      banner.textContent = matchCount > 0
        ? `🛡️ 防禦連攜：亮起的 ${matchCount} 張防具可一起疊加格擋！`
        : `🛡️ 已選防具（可直接點擊確認防禦）`;
    } else {
      banner.textContent = `✨ 獨立技能卡：可直接施放！`;
    }
  }

  // ==================== 4. 冥想按鈕掛載 ====================
  function ensureMeditateButton() {
    const legacyBtn = document.querySelector('#btn-meditate');
    const actionBar = legacyBtn?.parentElement || document.querySelector('#action-controls, .action-bar, .hand-actions, #hand-area');
    if (!actionBar) return;

    if (legacyBtn && legacyBtn.id !== 'aaa-meditate-btn' && legacyBtn.style.display !== 'none') {
      legacyBtn.style.display = 'none';
    }

    let medBtn = document.getElementById('aaa-meditate-btn');
    if (!medBtn) {
      medBtn = document.createElement('button');
      medBtn.id = 'aaa-meditate-btn';
      medBtn.type = 'button';
      medBtn.onclick = () => {
        if (typeof socket !== 'undefined') socket.emit('meditateTurn');
        else if (legacyBtn) legacyBtn.click();
      };
      actionBar.appendChild(medBtn);
    }

    const handCards = Array.from(document.querySelectorAll('.relic-card')).filter(
      el => !el.closest('#codex-modal, .codex-grid')
    );
    const hasAttack = handCards.some(el => ATTACK_CARD_NAMES.some(name => el.textContent.includes(name)));
    const targetText = (handCards.length > 0 && !hasAttack)
      ? '🧘 冥想 (無攻牌！50%機率獲進攻牌)'
      : '🧘 冥想 (+6 MP 並重抽)';

    if (medBtn.textContent !== targetText) {
      medBtn.textContent = targetText;
    }
    if (handCards.length > 0 && !hasAttack) {
      medBtn.classList.add('no-atk-ready');
    } else {
      medBtn.classList.remove('no-atk-ready');
    }
  }

  // ==================== 5. 敵我全場經驗條（EXP Bar）渲染 ====================
  function renderAllPlayersExpBars() {
    if (!latestPlayers.length) return;
    const tracks = Array.from(document.querySelectorAll('.hp-bar-track'));
    const processed = new Set();

    tracks.forEach(track => {
      const box = track.closest('.player-card, .arena-player-box, .opponent-card, [data-player-id]') || track.parentElement?.parentElement;
      if (!box || processed.has(box)) return;
      processed.add(box);

      const boxText = box.textContent || '';
      const playerObj = latestPlayers.find(p => p.name && boxText.includes(p.name));
      if (!playerObj) return;

      const curExp = Number(playerObj.exp) || 0;
      const nextExp = Number(playerObj.nextLevelExp) || 100;
      const pct = Math.min(100, Math.max(0, Math.round((curExp / nextExp) * 100)));
      const labelText = `✨ EXP：${curExp} / ${nextExp}`;
      const pctText = `Lv.${playerObj.level} (${pct}%)`;

      let expWrap = box.querySelector('.aaa-exp-wrapper');
      if (!expWrap) {
        expWrap = document.createElement('div');
        expWrap.className = 'aaa-exp-wrapper';
        expWrap.innerHTML = `
          <div class="aaa-exp-header">
            <span class="aaa-exp-label"></span>
            <span class="aaa-exp-pct"></span>
          </div>
          <div class="aaa-exp-track">
            <div class="aaa-exp-fill"></div>
          </div>
        `;
        box.appendChild(expWrap);
      }

      const lblEl = expWrap.querySelector('.aaa-exp-label');
      const pctEl = expWrap.querySelector('.aaa-exp-pct');
      const fillEl = expWrap.querySelector('.aaa-exp-fill');
      if (lblEl.textContent !== labelText) lblEl.textContent = labelText;
      if (pctEl.textContent !== pctText) pctEl.textContent = pctText;
      if (fillEl.style.width !== `${pct}%`) fillEl.style.width = `${pct}%`;
    });
  }

  // ==================== 6. 守護神頭像與卡牌互動綁定 ====================
  function injectGodPortraits() {
    if (!godCatalog.length) return;
    document.querySelectorAll('.god-card, [data-god-id]').forEach(el => {
      if (el.querySelector('.aaa-god-portrait')) return;
      const gid = el.getAttribute('data-god-id');
      const text = el.textContent || '';
      const god = godCatalog.find(g => g.id === gid || text.includes(g.sin));
      if (god && god.image) {
        const img = document.createElement('img');
        img.src = god.image;
        img.className = 'aaa-god-portrait';
        img.alt = god.sin;
        el.insertBefore(img, el.firstChild);
      }
    });
  }

  function bindCardInteractions() {
    document.querySelectorAll('.relic-card').forEach(card => {
      if (card.dataset.aaaBound) return;
      card.dataset.aaaBound = '1';
      card.addEventListener('mouseenter', () => sfx.hover());
      card.addEventListener('click', () => {
        sfx.select();
        scheduleUIEnhance();
      });
    });
  }

  // ==================== 7. 奇蹟全螢幕橫幅與戰況音效 ====================
  function showMiracleCinematic(title, desc) {
    let overlay = document.getElementById('aaa-miracle-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'aaa-miracle-overlay';
      overlay.innerHTML = `
        <div class="aaa-miracle-banner">
          <div class="aaa-miracle-title" id="aaa-miracle-title"></div>
          <div class="aaa-miracle-desc" id="aaa-miracle-desc"></div>
        </div>
      `;
      document.body.appendChild(overlay);
    }
    document.getElementById('aaa-miracle-title').textContent = title;
    document.getElementById('aaa-miracle-desc').textContent = desc;
    overlay.classList.add('active');
    clearTimeout(overlay._hideTimer);
    overlay._hideTimer = setTimeout(() => overlay.classList.remove('active'), 2300);
  }

  function watchBattleLogs() {
    const firstLog = document.querySelector('#battle-log-list > div, .log-entry');
    if (!firstLog) return;
    const sig = firstLog.textContent.trim();
    if (!sig || sig === lastLogSig) return;
    lastLogSig = sig;

    if (sig.includes('💥') || sig.includes('⚔️')) sfx.slash();
    else if (sig.includes('💚') || sig.includes('💧') || sig.includes('祝福')) sfx.heal();
    else if (sig.includes('⬆️') || sig.includes('升至')) sfx.levelUp();

    if (sig.includes('奇蹟】') || sig.includes('無攻牌冥想頓悟')) {
      showMiracleCinematic(sig.includes('冥想頓悟') ? '🧘✨ 冥想頓悟成功！' : '🔮 奇蹟降臨！', sig);
    }
  }

  // ==================== 8. 單一防抖調度器（絕不卡死瀏覽器） ====================
  function scheduleUIEnhance() {
    if (enhanceScheduled) return;
    enhanceScheduled = true;
    requestAnimationFrame(() => {
      enhanceScheduled = false;
      isInternalUpdate = true;
      try {
        injectGodPortraits();
        bindCardInteractions();
        updateComboHighlights();
        ensureMeditateButton();
        renderAllPlayersExpBars();
        watchBattleLogs();
      } finally {
        isInternalUpdate = false;
      }
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    const btn = document.createElement('button');
    btn.id = 'aaa-sound-btn';
    btn.type = 'button';
    btn.textContent = '🔊 音效：開啟';
    btn.onclick = () => {
      sfx.muted = !sfx.muted;
      btn.textContent = sfx.muted ? '🔇 音效：靜音' : '🔊 音效：開啟';
    };
    document.body.appendChild(btn);

    if (typeof socket !== 'undefined') {
      const syncPlayers = (data) => {
        if (data && data.room && Array.isArray(data.room.players)) {
          latestPlayers = data.room.players;
        }
        scheduleUIEnhance();
      };
      socket.on('gameStarted', syncPlayers);
      socket.on('gameStateUpdated', syncPlayers);
      socket.on('combatResolved', syncPlayers);
      socket.on('attackIncoming', syncPlayers);
      socket.on('gameEnded', syncPlayers);
      socket.on('miracleTriggered', (data) => {
        showMiracleCinematic(`🔮 ${data.cardName} 發動！`, data.summaryText);
      });
    }

    const observer = new MutationObserver(() => {
      if (!isInternalUpdate) scheduleUIEnhance();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    scheduleUIEnhance();
  });
})();

// ==================== 9. 手牌滑鼠滾輪橫移（隱藏滾動條）與即時戰況貼齊右邊緣 ====================
(function () {
  function polishLayoutAndScrollbars() {
    // 1. 隱藏手牌列原生滾動條，並綁定滑鼠滾輪直接左右捲動手牌
    const sampleCard = document.querySelector('#hand-area .relic-card, .hand-area .relic-card, .relic-card');
    if (sampleCard && !sampleCard.closest('#codex-modal, .codex-grid')) {
      const handRow = sampleCard.parentElement;
      if (handRow && !handRow.dataset.aaaWheelBound) {
        handRow.dataset.aaaWheelBound = '1';
        handRow.classList.add('cards-scroll-row');
        handRow.style.scrollbarWidth = 'none';
        handRow.style.msOverflowStyle = 'none';
        handRow.addEventListener('wheel', (e) => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            handRow.scrollLeft += e.deltaY;
            e.preventDefault();
          }
        }, { passive: false });
      }
    }

    // 2. 將右側即時戰況面板加寬至 410px 並去除外層右邊距，使其緊貼螢幕右邊緣
    const logList = document.getElementById('battle-log-list');
    if (logList) {
      const logPanel = logList.closest('.battle-log-panel, .parchment-panel, aside, section, div');
      if (logPanel && !logPanel.dataset.aaaFlushRight) {
        logPanel.dataset.aaaFlushRight = '1';
        logPanel.style.width = '410px';
        logPanel.style.minWidth = '380px';
        logPanel.style.maxWidth = '34vw';
        logPanel.style.marginRight = '0px';
        logPanel.style.borderTopRightRadius = '0px';
        logPanel.style.borderBottomRightRadius = '0px';

        // 消除外層主容器的右側內距與間隙，讓面板真正延伸到螢幕最右邊緣
        const outerArena = logPanel.parentElement;
        if (outerArena) {
          outerArena.style.paddingRight = '0px';
          outerArena.style.marginRight = '0px';
          outerArena.style.maxWidth = '100vw';
          outerArena.style.width = '100%';
        }
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    polishLayoutAndScrollbars();
    setInterval(polishLayoutAndScrollbars, 600);
  });
})();


// ==================== 10. 向上追溯多欄父容器：將即時戰況欄位展開至 560px 並貼齊右邊緣 ====================
(function () {
  function expandRealTimeLogColumn() {
    // 優先找 #battle-log-list，若無則找包含「即時戰況」文字的標題元素
    let anchor = document.getElementById('battle-log-list');
    if (!anchor) {
      const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, div, span'));
      anchor = headings.find(el => el.children.length === 0 && el.textContent.trim().includes('即時戰況'));
    }
    if (!anchor) return;

    // 向上尋找：哪一層祖先元素是「左右並排容器（flex-row 或 grid）」的直接子欄位
    let colEl = anchor;
    let rowContainer = null;
    let curr = anchor.parentElement;

    while (curr && curr !== document.body) {
      const style = window.getComputedStyle(curr);
      const isHorizontalFlex = style.display.includes('flex') && style.flexDirection !== 'column' && curr.children.length >= 2;
      const isMultiColGrid = style.display.includes('grid') && curr.children.length >= 2;

      if (isHorizontalFlex || isMultiColGrid) {
        rowContainer = curr;
        break;
      }
      colEl = curr;
      curr = curr.parentElement;
    }

    if (colEl && rowContainer) {
      colEl.classList.add('aaa-battle-log-col');
      colEl.style.setProperty('width', '560px', 'important');
      colEl.style.setProperty('min-width', '520px', 'important');
      colEl.style.setProperty('max-width', '46vw', 'important');
      colEl.style.setProperty('flex', '0 0 560px', 'important');
      colEl.style.setProperty('margin-right', '0px', 'important');
      colEl.style.setProperty('border-right', 'none', 'important');
      colEl.style.setProperty('border-top-right-radius', '0px', 'important');
      colEl.style.setProperty('border-bottom-right-radius', '0px', 'important');

      const rowStyle = window.getComputedStyle(rowContainer);
      if (rowStyle.display.includes('grid')) {
        rowContainer.style.setProperty('grid-template-columns', 'minmax(0, 1fr) 560px', 'important');
      }

      // 沿路往上解除所有外層容器的 max-width 與右側留白，讓戰況欄真正緊貼瀏覽器最右緣
      let ancestor = rowContainer;
      while (ancestor && ancestor !== document.documentElement) {
        ancestor.style.setProperty('max-width', '100vw', 'important');
        ancestor.style.setProperty('width', '100%', 'important');
        ancestor.style.setProperty('padding-right', '0px', 'important');
        ancestor.style.setProperty('margin-right', '0px', 'important');
        ancestor = ancestor.parentElement;
      }
    }

    // 同步更新能力辭典按鈕數量為 (76)
    document.querySelectorAll('button, span').forEach(el => {
      if (el.childNodes.length === 1 && el.textContent.includes('能力辭典 (128)')) {
        el.textContent = el.textContent.replace('能力辭典 (128)', '能力辭典 (76)');
      }
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    expandRealTimeLogColumn();
    setInterval(expandRealTimeLogColumn, 400);
  });
})();

// ==================== 11. 經驗卡牌星輝昇華特效 & 紫卡(SR)/金卡(SSR)流光邊框標記 ====================
(function () {
  let expCanvas, expCtx, expStars = [], expLoopRunning = false;

  function ensureExpCanvas() {
    if (!expCanvas) {
      expCanvas = document.createElement('canvas');
      expCanvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9993;';
      document.body.appendChild(expCanvas);
      expCtx = expCanvas.getContext('2d');
      const resize = () => { expCanvas.width = window.innerWidth; expCanvas.height = window.innerHeight; };
      resize();
      window.addEventListener('resize', resize);
    }
  }

  function playExpChime(isHighTier) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = isHighTier ? [440, 554.37, 659.25, 880, 1108.73, 1318.5] : [440, 554.37, 659.25, 880];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.065);
        gain.gain.setValueAtTime(0.09, ctx.currentTime + idx * 0.065);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.065 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.065);
        osc.stop(ctx.currentTime + idx * 0.065 + 0.36);
      });
    } catch (e) {}
  }

  function triggerExpAscensionEffect(summaryText, isHighTier = false) {
    ensureExpCanvas();
    playExpChime(isHighTier);

    // 1. 啟動星輝光柱
    let pillar = document.getElementById('aaa-exp-ascension-pillar');
    if (!pillar) {
      pillar = document.createElement('div');
      pillar.id = 'aaa-exp-ascension-pillar';
      document.body.appendChild(pillar);
    }
    pillar.classList.add('active');
    clearTimeout(pillar._timer);
    pillar._timer = setTimeout(() => pillar.classList.remove('active'), 1400);

    // 2. 顯示經驗覺醒橫幅
    let banner = document.getElementById('aaa-exp-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'aaa-exp-banner';
      banner.className = 'aaa-exp-banner';
      banner.innerHTML = `<div class="aaa-exp-banner-title"></div><div class="aaa-exp-banner-sub"></div>`;
      document.body.appendChild(banner);
    }
    banner.querySelector('.aaa-exp-banner-title').textContent = isHighTier ? '🌟 賢者星輝頓悟！' : '📘✨ 智慧經驗灌頂！';
    banner.querySelector('.aaa-exp-banner-sub').textContent = summaryText;
    banner.classList.add('active');
    clearTimeout(banner._timer);
    banner._timer = setTimeout(() => banner.classList.remove('active'), 2100);

    // 3. 產生螺旋上升星辰粒子
    const cx = window.innerWidth * 0.38;
    const baseY = window.innerHeight * 0.68;
    const colors = ['#facc15', '#c084fc', '#38bdf8', '#fef08a'];
    const count = isHighTier ? 75 : 42;
    for (let i = 0; i < count; i++) {
      expStars.push({
        x: cx + (Math.random() - 0.5) * 220,
        y: baseY + (Math.random() - 0.5) * 90,
        vx: (Math.random() - 0.5) * 1.8,
        vy: -(2.5 + Math.random() * 5.5),
        size: 3 + Math.random() * 5.5,
        life: 1,
        decay: 0.015 + Math.random() * 0.015,
        color: colors[i % colors.length]
      });
    }

    if (!expLoopRunning) {
      expLoopRunning = true;
      const tick = () => {
        expCtx.clearRect(0, 0, expCanvas.width, expCanvas.height);
        expStars = expStars.filter(s => s.life > 0);
        expStars.forEach(s => {
          s.x += s.vx;
          s.y += s.vy;
          s.life -= s.decay;
          expCtx.globalAlpha = Math.max(0, s.life);
          expCtx.fillStyle = s.color;
          expCtx.shadowBlur = 10;
          expCtx.shadowColor = s.color;
          expCtx.beginPath();
          expCtx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
          expCtx.fill();
        });
        expCtx.globalAlpha = 1;
        expCtx.shadowBlur = 0;
        if (expStars.length > 0) requestAnimationFrame(tick);
        else expLoopRunning = false;
      };
      requestAnimationFrame(tick);
    }
  }

  function applyRarityBorders() {
    document.querySelectorAll('.relic-card, .codex-item').forEach(el => {
      if (el.dataset.aaaRarityStyled) return;
      const txt = el.textContent || '';
      if (txt.includes('終極') || txt.includes('傳說') || txt.includes('奇蹟')) {
        el.classList.add('aaa-rarity-ssr');
        el.dataset.aaaRarityStyled = '1';
      } else if (txt.includes('大') || txt.includes('史詩')) {
        el.classList.add('aaa-rarity-sr');
        el.dataset.aaaRarityStyled = '1';
      }
    });
  }

  let lastExpSig = '';
  function watchExpLogFallback() {
    const firstLog = document.querySelector('#battle-log-list > div, .log-entry');
    if (!firstLog) return;
    const txt = firstLog.textContent.trim();
    if (!txt || txt === lastExpSig) return;
    if (txt.includes('📘✨') || txt.includes('經驗值')) {
      lastExpSig = txt;
      const isHigh = txt.includes('大經驗') || txt.includes('終極經驗');
      triggerExpAscensionEffect(txt, isHigh);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    if (typeof socket !== 'undefined') {
      socket.on('expTriggered', (data) => {
        const isHigh = data.rarity === 'SR' || data.rarity === 'SSR';
        triggerExpAscensionEffect(data.summaryText, isHigh);
      });
    }
    setInterval(() => {
      applyRarityBorders();
      watchExpLogFallback();
    }, 350);
  });
})();



// ==================== 12. 輕量級事件驅動同步（零輪詢、60FPS 流暢版） ====================
(function () {
  const CARD_ART_LOOKUP = {"小破甲劍":"/assets/cards/atk-greatsword.png","中破甲劍":"/assets/cards/atk-greatsword.png","大破甲劍":"/assets/cards/atk-greatsword.png","終極破甲劍":"/assets/cards/atk-greatsword.png","小暴擊斧":"/assets/cards/axe.png","中暴擊斧":"/assets/cards/axe.png","大暴擊斧":"/assets/cards/axe.png","終極暴擊斧":"/assets/cards/axe.png","小吸血刃":"/assets/cards/flame-sword.png","中吸血刃":"/assets/cards/flame-sword.png","大吸血刃":"/assets/cards/flame-sword.png","終極吸血刃":"/assets/cards/flame-sword.png","小必中槍":"/assets/cards/spear-fancy.png","中必中槍":"/assets/cards/spear-fancy.png","大必中槍":"/assets/cards/spear-fancy.png","終極必中槍":"/assets/cards/spear-fancy.png","小火球術":"/assets/cards/atk-fireball.png","中火球術":"/assets/cards/atk-fireball.png","大火球術":"/assets/cards/atk-fireball.png","終極火球術":"/assets/cards/atk-fireball.png","小冰凍術":"/assets/cards/ball-blue.png","中冰凍術":"/assets/cards/ball-blue.png","大冰凍術":"/assets/cards/ball-blue.png","終極冰凍術":"/assets/cards/ball-blue.png","小雷擊術":"/assets/cards/atk-lightning.png","中雷擊術":"/assets/cards/atk-lightning.png","大雷擊術":"/assets/cards/atk-lightning.png","終極雷擊術":"/assets/cards/atk-lightning.png","小劇毒術":"/assets/cards/potion-poison.png","中劇毒術":"/assets/cards/potion-poison.png","大劇毒術":"/assets/cards/potion-poison.png","終極劇毒術":"/assets/cards/potion-poison.png","小攻擊強化":"/assets/cards/ring-red.png","中攻擊強化":"/assets/cards/ring-red.png","大攻擊倍增":"/assets/cards/ring-red.png","終極攻擊翻倍":"/assets/cards/ring-red.png","小防禦盾":"/assets/cards/buckler.png","小防禦盾（🔥火）":"/assets/cards/buckler.png","中防禦盾":"/assets/cards/buckler.png","中防禦盾（❄️冰）":"/assets/cards/buckler.png","大防禦盾":"/assets/cards/buckler.png","大防禦盾（⚡雷）":"/assets/cards/buckler.png","終極防禦盾":"/assets/cards/buckler.png","終極防禦盾（☠️毒）":"/assets/cards/buckler.png","小反彈盾":"/assets/cards/atk-heater-shield.png","小反彈盾（🔥火）":"/assets/cards/atk-heater-shield.png","中反彈盾":"/assets/cards/atk-heater-shield.png","中反彈盾（❄️冰）":"/assets/cards/atk-heater-shield.png","大反彈盾":"/assets/cards/atk-heater-shield.png","大反彈盾（⚡雷）":"/assets/cards/atk-heater-shield.png","終極反彈盾":"/assets/cards/atk-heater-shield.png","終極反彈盾（☠️毒）":"/assets/cards/atk-heater-shield.png","小閃避披風":"/assets/cards/cloak-green.png","小閃避披風（🔥火）":"/assets/cards/cloak-green.png","中閃避披風":"/assets/cards/cloak-green.png","中閃避披風（❄️冰）":"/assets/cards/cloak-green.png","大閃避披風":"/assets/cards/cloak-green.png","大閃避披風（⚡雷）":"/assets/cards/cloak-green.png","終極閃避披風":"/assets/cards/cloak-green.png","終極閃避披風（☠️毒）":"/assets/cards/cloak-green.png","小抗魔護盾":"/assets/cards/armor-golden.png","小抗魔護盾（🔥火）":"/assets/cards/armor-golden.png","中抗魔護盾":"/assets/cards/armor-golden.png","中抗魔護盾（❄️冰）":"/assets/cards/armor-golden.png","大抗魔護盾":"/assets/cards/armor-golden.png","大抗魔護盾（⚡雷）":"/assets/cards/armor-golden.png","終極抗魔護盾":"/assets/cards/armor-golden.png","終極抗魔護盾（☠️毒）":"/assets/cards/armor-golden.png","小回復藥水":"/assets/cards/potion-red.png","中回復藥水":"/assets/cards/potion-red.png","大回復藥水":"/assets/cards/potion-red.png","終極回復藥水":"/assets/cards/potion-red.png","小淨化聖水":"/assets/cards/holy-water.png","中淨化聖水":"/assets/cards/holy-water.png","大淨化聖水":"/assets/cards/holy-water.png","終極淨化聖水":"/assets/cards/holy-water.png","小魔力藥水":"/assets/cards/potion-blue.png","中魔力藥水":"/assets/cards/potion-blue.png","大魔力藥水":"/assets/cards/potion-blue.png","終極魔力藥水":"/assets/cards/potion-blue.png","小金幣寶箱":"/assets/cards/gold-coins-large.png","中金幣寶箱":"/assets/cards/gold-coins-large.png","大金幣寶箱":"/assets/cards/gold-coins-large.png","終極金幣寶箱":"/assets/cards/gold-coins-large.png","重抽奇蹟":"/assets/cards/altar.png","掠奪奇蹟":"/assets/cards/key.png","全隊祝福奇蹟":"/assets/cards/atk-lightbeam.png","全體災厄奇蹟":"/assets/cards/dragonstatue.png","小經驗":"/assets/cards/book3.png","中經驗":"/assets/cards/book3.png","大經驗":"/assets/cards/book3.png","終極經驗":"/assets/cards/book3.png","等價轉換":"/assets/cards/func-ankh.png","強制販賣":"/assets/cards/func-ankh.png","強制收購":"/assets/cards/func-ankh.png","命運交換":"/assets/cards/func-ankh.png","純金幣卡（無作用）":"/assets/cards/func-ankh.png","豪華金磚卡（無作用）":"/assets/cards/func-ankh.png","白笛・共鳴石":"/assets/cards/sceptre-of-fire.png","千人楔・結晶":"/assets/cards/ring-white.png","星羅羅盤":"/assets/cards/storm-trident.png","避邪護符":"/assets/cards/func-ankh.png","吸血聖杯":"/assets/cards/potion-red.png","雙詠指環":"/assets/cards/ring-gold.png","精神隸屬機":"/assets/cards/book5.png","大地加護盾":"/assets/cards/armor-golden.png"};
  const CARD_RARITY_LOOKUP = {"小破甲劍":"N","中破甲劍":"R","大破甲劍":"SR","終極破甲劍":"SSR","小暴擊斧":"N","中暴擊斧":"R","大暴擊斧":"SR","終極暴擊斧":"SSR","小吸血刃":"N","中吸血刃":"R","大吸血刃":"SR","終極吸血刃":"SSR","小必中槍":"N","中必中槍":"R","大必中槍":"SR","終極必中槍":"SSR","小火球術":"N","中火球術":"R","大火球術":"SR","終極火球術":"SSR","小冰凍術":"N","中冰凍術":"R","大冰凍術":"SR","終極冰凍術":"SSR","小雷擊術":"N","中雷擊術":"R","大雷擊術":"SR","終極雷擊術":"SSR","小劇毒術":"N","中劇毒術":"R","大劇毒術":"SR","終極劇毒術":"SSR","小攻擊強化":"N","中攻擊強化":"R","大攻擊倍增":"SR","終極攻擊翻倍":"SSR","小防禦盾":"N","小防禦盾（🔥火）":"N","中防禦盾":"R","中防禦盾（❄️冰）":"R","大防禦盾":"SR","大防禦盾（⚡雷）":"SR","終極防禦盾":"SSR","終極防禦盾（☠️毒）":"SSR","小反彈盾":"N","小反彈盾（🔥火）":"N","中反彈盾":"R","中反彈盾（❄️冰）":"R","大反彈盾":"SR","大反彈盾（⚡雷）":"SR","終極反彈盾":"SSR","終極反彈盾（☠️毒）":"SSR","小閃避披風":"N","小閃避披風（🔥火）":"N","中閃避披風":"R","中閃避披風（❄️冰）":"R","大閃避披風":"SR","大閃避披風（⚡雷）":"SR","終極閃避披風":"SSR","終極閃避披風（☠️毒）":"SSR","小抗魔護盾":"N","小抗魔護盾（🔥火）":"N","中抗魔護盾":"R","中抗魔護盾（❄️冰）":"R","大抗魔護盾":"SR","大抗魔護盾（⚡雷）":"SR","終極抗魔護盾":"SSR","終極抗魔護盾（☠️毒）":"SSR","小回復藥水":"N","中回復藥水":"R","大回復藥水":"SR","終極回復藥水":"SSR","小淨化聖水":"N","中淨化聖水":"R","大淨化聖水":"SR","終極淨化聖水":"SSR","小魔力藥水":"N","中魔力藥水":"R","大魔力藥水":"SR","終極魔力藥水":"SSR","小金幣寶箱":"N","中金幣寶箱":"R","大金幣寶箱":"SR","終極金幣寶箱":"SSR","重抽奇蹟":"R","掠奪奇蹟":"SR","全隊祝福奇蹟":"SSR","全體災厄奇蹟":"SR","小經驗":"N","中經驗":"R","大經驗":"SR","終極經驗":"SSR","等價轉換":"R","強制販賣":"SR","強制收購":"SR","命運交換":"SR","純金幣卡（無作用）":"R","豪華金磚卡（無作用）":"SR"};
  const CAT_COUNTS = {"CAT01":16,"CAT02":16,"CAT03":4,"CAT04":16,"CAT05":8,"CAT06":8,"CAT07":4,"CAT08":4,"CAT09":6};
  const CAT_LIST = [{"id":"CAT01","name":"一、物理武器","type":"WEAPON"},{"id":"CAT02","name":"二、元素魔法","type":"MAGIC"},{"id":"CAT03","name":"三、攻擊增幅","type":"STACK"},{"id":"CAT04","name":"四、五屬性防禦盾","type":"ARMOR"},{"id":"CAT05","name":"五、生命回復","type":"HEAL"},{"id":"CAT06","name":"六、魔力金幣","type":"HEAL"},{"id":"CAT07","name":"七、奇蹟干擾","type":"MIRACLE"},{"id":"CAT08","name":"八、經驗成長","type":"EXP"},{"id":"CAT09","name":"九、交易與功能卡","type":"FUNCTION"}];
  const CORE_TOTAL = 82;
  const RELIC_TOTAL = 8;

  let rafScheduled = false;

  function applyVisualSyncOnce() {
    rafScheduled = false;

    // 1. 同步卡牌圖片與奇蹟真實稀有度邊框（僅在路徑不同時才寫入 DOM）
    document.querySelectorAll('.relic-card, .codex-item, .hand-card, [data-card-name]').forEach(el => {
      const titleEl = el.querySelector('.rc-name, .codex-name, .card-title, h4, strong');
      const rawTitle = (el.dataset.cardName || (titleEl && titleEl.textContent) || '').trim();
      if (!rawTitle) return;
      const baseTitle = rawTitle.replace(/（.*?）$/, '').trim();
      const targetArt = CARD_ART_LOOKUP[rawTitle] || CARD_ART_LOOKUP[baseTitle];
      const trueRarity = CARD_RARITY_LOOKUP[rawTitle] || CARD_RARITY_LOOKUP[baseTitle];

      if (targetArt) {
        const imgEl = el.querySelector('img');
        if (imgEl && imgEl.getAttribute('src') !== targetArt) {
          imgEl.setAttribute('src', targetArt);
        }
        const artBox = el.querySelector('.rc-art, .codex-item-art, .card-art, .mini-art');
        if (artBox && artBox.dataset.syncedArt !== targetArt) {
          artBox.style.backgroundImage = 'url("' + targetArt + '")';
          artBox.dataset.syncedArt = targetArt;
        }
      }

      if (trueRarity && el.dataset.rarity !== trueRarity) {
        ['N', 'R', 'SR', 'SSR'].forEach(r => {
          if (r !== trueRarity) el.classList.remove('rarity-' + r, 'tier-' + r, 'card-' + r);
        });
        el.classList.add('rarity-' + trueRarity);
        el.dataset.rarity = trueRarity;
      }
    });

    // 2. 辭典下拉選單張數與網格高度鎖定（僅在打開辭典時執行一次）
    const sampleItem = document.querySelector('.codex-item');
    if (sampleItem && sampleItem.parentElement && !sampleItem.parentElement.dataset.gridLocked) {
      const grid = sampleItem.parentElement;
      grid.style.alignContent = 'start';
      grid.style.alignItems = 'start';
      grid.style.gridAutoRows = 'max-content';
      grid.dataset.gridLocked = '1';
    }

    document.querySelectorAll('select').forEach(sel => {
      if (sel.dataset.countsSynced) return;
      const opts = Array.from(sel.options);
      if (!opts.some(o => o.value === 'CAT01' || (o.textContent && o.textContent.includes('物理武器')))) return;

      if (!opts.some(o => o.value === 'CAT09')) {
        const opt9 = document.createElement('option');
        opt9.value = 'CAT09';
        opt9.textContent = `九、交易與功能卡 (${CAT_COUNTS.CAT09 || 6} 張)`;
        const relicOpt = opts.find(o => o.value === 'RELIC');
        if (relicOpt) sel.insertBefore(opt9, relicOpt);
        else sel.appendChild(opt9);
      }

      Array.from(sel.options).forEach(opt => {
        const val = opt.value;
        if (val === 'ALL' || val === '' || (opt.textContent && opt.textContent.includes('全部') && opt.textContent.includes('流派'))) {
          opt.textContent = `全部 9 大核心流派 (${CORE_TOTAL} 張)`;
        } else if (CAT_COUNTS[val] !== undefined) {
          const catMeta = CAT_LIST.find(c => c.id === val);
          const baseLabel = catMeta ? catMeta.name : opt.textContent.replace(/\s*\(\d+\s*張\)/, '').trim();
          opt.textContent = `${baseLabel} (${CAT_COUNTS[val]} 張)`;
        } else if (val === 'RELIC' || (opt.textContent && opt.textContent.includes('聖遺物'))) {
          opt.textContent = `唯一聖遺物 (${RELIC_TOTAL} 張)`;
        }
      });
      sel.dataset.countsSynced = '1';
    });
  }

  function scheduleSync() {
    if (rafScheduled) return;
    rafScheduled = true;
    requestAnimationFrame(applyVisualSyncOnce);
  }

  window.addEventListener('DOMContentLoaded', () => {
    scheduleSync();
    document.addEventListener('click', scheduleSync, true);
    document.addEventListener('change', scheduleSync, true);
    // 已移除全頁 MutationObserver，改為事件驅動零卡頓同步
  });
})();
