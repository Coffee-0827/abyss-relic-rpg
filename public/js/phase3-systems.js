/**
 * 《深淵界域：聖遺物戰記》第三階段流暢版前端系統
 * - 已移除深淵層數按鈕與彈窗
 * - 零 setInterval 輪詢，採用髒值比對（Dirty-Check）與 requestAnimationFrame，操作絲滑無卡頓
 * - 完整支援《等價轉換》、《強制販賣》挑牌視窗、隨身變賣與黑市重鑄
 */
(function () {
  let latestState = {
    me: null,
    players: []
  };
  let bypassIntercept = false;
  let hudRafPending = false;
  let lastHudHtml = '';

  function getSocket() {
    return window.__gameSocket || window.socket || null;
  }

  function sfx(name) {
    if (window.RPGAudio && typeof window.RPGAudio.playSfx === 'function') {
      window.RPGAudio.playSfx(name);
    }
  }

  function hookSocketInstance() {
    if (typeof window.io === 'function' && !window.io.__phase3Wrapped) {
      const origIo = window.io;
      window.io = function (...args) {
        const sock = origIo.apply(this, args);
        window.__gameSocket = sock;
        bindSocketListeners(sock);
        return sock;
      };
      window.io.__phase3Wrapped = true;
    }
    const existing = getSocket();
    if (existing && !existing.__phase3Bound) {
      bindSocketListeners(existing);
    }
  }

  function bindSocketListeners(sock) {
    if (!sock || sock.__phase3Bound) return;
    sock.__phase3Bound = true;
    window.__gameSocket = sock;

    sock.on('phase3:syncState', (payload) => {
      if (!payload) return;
      latestState = payload;
      if (document.getElementById('p3-market-modal')?.classList.contains('open')) {
        renderBlackMarketContent();
      }
      scheduleHudUpdate();
    });

    const origEmit = sock.emit.bind(sock);
    sock.emit = function (eventName, data, ...rest) {
      if (!bypassIntercept && data && typeof data === 'object' && Array.isArray(data.cardUids || data.cards)) {
        const uids = data.cardUids || data.cards;
        const myHand = (latestState.me && latestState.me.hand) || [];
        const pickedCards = uids.map(u => typeof u === 'string' ? myHand.find(c => c.uid === u) : u).filter(Boolean);

        const convertCard = pickedCards.find(c => c.funcType === 'CONVERT_RES' || (c.name && c.name.includes('等價轉換')));
        if (convertCard && !data.convertMode) {
          openConvertModal((chosenMode) => {
            bypassIntercept = true;
            origEmit(eventName, { ...data, convertMode: chosenMode }, ...rest);
            bypassIntercept = false;
          });
          return sock;
        }

        const forceSellCard = pickedCards.find(c => c.funcType === 'FORCE_SELL' || (c.name && c.name.includes('強制販賣')));
        if (forceSellCard && !data.sellCardUid) {
          openForceSellModal(forceSellCard.uid, (chosenSellUid) => {
            bypassIntercept = true;
            origEmit(eventName, { ...data, sellCardUid: chosenSellUid }, ...rest);
            bypassIntercept = false;
          });
          return sock;
        }
      }
      return origEmit(eventName, data, ...rest);
    };

    setTimeout(() => origEmit('phase3:requestSync'), 400);
  }

  function injectPhase3Styles() {
    if (document.getElementById('phase3-styles')) return;
    const style = document.createElement('style');
    style.id = 'phase3-styles';
    style.textContent = `
      #p3-market-btn {
        position: fixed;
        left: 16px;
        bottom: 16px;
        z-index: 99998;
        background: linear-gradient(135deg, #1b2822 0%, #273d33 100%);
        color: #7ef2b6;
        border: 1.5px solid #3ea875;
        border-radius: 999px;
        padding: 8px 16px;
        font-size: 13px;
        font-weight: bold;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.55);
        font-family: "Microsoft JhengHei", sans-serif;
        transition: transform 0.12s ease;
      }
      #p3-market-btn:hover {
        transform: translateY(-2px);
      }
      #p3-tactical-hud {
        position: fixed;
        left: 50%;
        bottom: 72px;
        transform: translateX(-50%);
        z-index: 99990;
        background: rgba(18, 15, 24, 0.95);
        border: 1.5px solid #d4a64a;
        border-radius: 12px;
        padding: 7px 16px;
        color: #f8e6b8;
        font-size: 13px;
        font-weight: bold;
        box-shadow: 0 4px 14px rgba(0,0,0,0.65);
        display: none;
        white-space: nowrap;
        pointer-events: none;
        font-family: "Microsoft JhengHei", sans-serif;
      }
      .p3-shield-tag {
        position: absolute;
        top: -9px;
        left: 50%;
        transform: translateX(-50%);
        padding: 1px 7px;
        border-radius: 8px;
        font-size: 10px;
        font-weight: bold;
        z-index: 20;
        white-space: nowrap;
        pointer-events: none;
      }
      .p3-shield-tag.match {
        background: #176b3a;
        color: #9dffbe;
        border: 1px solid #4be384;
      }
      .p3-shield-tag.mismatch {
        background: #5e1d1d;
        color: #ffb3b3;
        border: 1px solid #e05252;
      }
      .p3-solo-locked {
        opacity: 0.42 !important;
      }
      .p3-modal-backdrop {
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(8, 7, 12, 0.85);
        z-index: 100000;
        align-items: center;
        justify-content: center;
        font-family: "Microsoft JhengHei", sans-serif;
      }
      .p3-modal-backdrop.open {
        display: flex;
      }
      .p3-modal-box {
        width: 92%;
        max-width: 560px;
        max-height: 86vh;
        overflow-y: auto;
        background: #191522;
        border: 2px solid #c89d47;
        border-radius: 16px;
        padding: 18px 20px;
        color: #f3ede0;
        box-shadow: 0 12px 32px rgba(0,0,0,0.85);
      }
      .p3-modal-title {
        font-size: 17px;
        font-weight: bold;
        color: #f6d37f;
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid rgba(200, 157, 71, 0.35);
        padding-bottom: 10px;
        margin-bottom: 12px;
      }
      .p3-close-x {
        cursor: pointer;
        background: #2f283d;
        border: 1px solid #776033;
        color: #f6d37f;
        border-radius: 8px;
        padding: 2px 9px;
        font-size: 13px;
      }
      .p3-grid-2 {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 10px;
      }
      .p3-action-card {
        background: #252033;
        border: 1.5px solid #6b542b;
        border-radius: 10px;
        padding: 10px 12px;
        cursor: pointer;
        text-align: left;
        color: #f5efe2;
        transition: border-color 0.12s ease, background 0.12s ease;
      }
      .p3-action-card:hover:not(:disabled) {
        border-color: #f6d37f;
        background: #302942;
      }
      .p3-action-card:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .p3-tab-bar {
        display: flex;
        gap: 8px;
        margin-bottom: 12px;
      }
      .p3-tab-btn {
        flex: 1;
        padding: 7px;
        border-radius: 8px;
        border: 1px solid #70582c;
        background: #221d2e;
        color: #cbb994;
        font-weight: bold;
        cursor: pointer;
      }
      .p3-tab-btn.active {
        background: #3c2f1b;
        color: #f6d37f;
        border-color: #f6d37f;
      }
    `;
    document.head.appendChild(style);
  }

  function openConvertModal(onConfirm) {
    sfx('magic');
    const modal = document.getElementById('p3-convert-modal');
    const body = document.getElementById('p3-convert-body');
    const me = latestState.me || { hp: 100, maxHp: 100, mp: 20, maxMp: 20, gold: 20 };

    const options = [
      { mode: 'GOLD_TO_HP', title: '💰 12 金幣 ➔ ❤️ +22 HP', desc: '消耗 12G 緊急回復生命', ok: (me.gold || 0) >= 12 },
      { mode: 'GOLD_TO_MP', title: '💰 12 金幣 ➔ 💧 +14 MP', desc: '消耗 12G 補充施法魔力', ok: (me.gold || 0) >= 12 },
      { mode: 'HP_TO_GOLD', title: '❤️ 12 HP ➔ 💰 +18 金幣', desc: '獻祭生命換取金幣（可解財迷）', ok: (me.hp || 0) > 15 },
      { mode: 'HP_TO_MP',   title: '❤️ 12 HP ➔ 💧 +14 MP', desc: '燃燒生命換取高階魔法魔力', ok: (me.hp || 0) > 15 },
      { mode: 'MP_TO_HP',   title: '💧 8 MP ➔ ❤️ +20 HP', desc: '魔力轉化治療生命傷勢', ok: (me.mp || 0) >= 8 },
      { mode: 'MP_TO_GOLD', title: '💧 8 MP ➔ 💰 +16 金幣', desc: '魔力煉金術凝聚純金幣', ok: (me.mp || 0) >= 8 },
      { mode: 'AUTO',       title: '✨ 自動智慧平衡轉換', desc: '依當前最缺資源自動調配', ok: true }
    ];

    body.innerHTML = `
      <div style="margin-bottom:10px;font-size:13px;color:#cbb994;">
        當前狀態：❤️ <b>${me.hp}/${me.maxHp}</b> ｜ 💧 <b>${me.mp}/${me.maxMp}</b> ｜ 💰 <b>${me.gold} G</b>
      </div>
      <div class="p3-grid-2">
        ${options.map(opt => `
          <button class="p3-action-card" data-mode="${opt.mode}" ${opt.ok ? '' : 'disabled'}>
            <div style="font-weight:bold;color:#f6d37f;font-size:13px;">${opt.title}</div>
            <div style="font-size:11px;color:#bfb6a4;margin-top:4px;">${opt.desc}</div>
          </button>
        `).join('')}
      </div>
    `;

    body.querySelectorAll('button[data-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx('coin');
        modal.classList.remove('open');
        onConfirm(btn.dataset.mode);
      });
    });

    modal.classList.add('open');
  }

  function openForceSellModal(forceSellCardUid, onConfirm) {
    sfx('coin');
    const modal = document.getElementById('p3-forcesell-modal');
    const body = document.getElementById('p3-forcesell-body');
    const me = latestState.me || { hand: [] };
    const candidates = (me.hand || []).filter(c => c.uid !== forceSellCardUid);

    if (candidates.length === 0) {
      body.innerHTML = `<div style="padding:16px;text-align:center;color:#e08a8a;">你手中沒有其他卡牌可供強制販賣！</div>`;
      modal.classList.add('open');
      return;
    }

    body.innerHTML = `
      <div style="margin-bottom:10px;font-size:13px;color:#cbb994;">
        請親自挑選 <b>1 張手牌</b> 強制賣給目標對手（對方必須全額支付該卡售價，金幣不足將以 HP 抵扣）：
      </div>
      <div class="p3-grid-2">
        ${candidates.map(c => `
          <button class="p3-action-card" data-sell-uid="${c.uid}" style="display:flex;align-items:center;gap:10px;">
            <img src="${c.image || '/assets/cards/func-ankh.png'}" style="width:42px;height:42px;object-fit:contain;border-radius:6px;background:#14111c;padding:3px;">
            <div>
              <div style="font-weight:bold;color:#f6d37f;font-size:13px;">${c.name}</div>
              <div style="font-size:12px;color:#7ef2b6;margin-top:3px;">💰 強制售價：<b>${c.sellPrice || 5} 金幣</b></div>
            </div>
          </button>
        `).join('')}
      </div>
    `;

    body.querySelectorAll('button[data-sell-uid]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx('coin');
        modal.classList.remove('open');
        onConfirm(btn.dataset.sellUid);
      });
    });

    modal.classList.add('open');
  }

  let currentMarketTab = 'SELL';

  function renderBlackMarketContent() {
    const body = document.getElementById('p3-market-body');
    if (!body) return;
    const sock = getSocket();
    const me = latestState.me;

    if (!me) {
      body.innerHTML = `<div style="padding:18px;text-align:center;color:#cbb994;">請先進入對戰房間，即可在回合中使用隨身變賣與黑市補給！</div>`;
      return;
    }

    const isCursed = (me.statusEffects || []).includes('財迷');
    const statusBanner = `
      <div style="background:#262033;border:1px solid ${isCursed ? '#e05252' : '#527a66'};border-radius:10px;padding:8px 12px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;font-size:13px;">
        <span>❤️ <b>${me.hp}/${me.maxHp}</b> ｜ 💧 <b>${me.mp}/${me.maxMp}</b> ｜ 💰 <b>${me.gold} G</b></span>
        <span style="color:${isCursed ? '#ff7b7b' : '#7ef2b6'};font-weight:bold;">
          ${isCursed ? '💸 狀態：財迷中（賣牌立即解除！）' : '✨ 財務狀態正常'}
        </span>
      </div>
    `;

    if (currentMarketTab === 'SELL') {
      const hand = me.hand || [];
      body.innerHTML = `
        ${statusBanner}
        <div style="font-size:12px;color:#cbb994;margin-bottom:8px;">點擊手中任意卡牌即可立即變賣換取金幣（金幣大於 0 自動解除【💸 財迷】）：</div>
        <div class="p3-grid-2">
          ${hand.length === 0 ? '<div style="color:#999;">目前手牌為空</div>' : hand.map(c => `
            <button class="p3-action-card" data-quick-sell="${c.uid}" style="display:flex;align-items:center;gap:9px;">
              <img src="${c.image || '/assets/cards/func-ankh.png'}" style="width:40px;height:40px;object-fit:contain;background:#14111c;border-radius:6px;padding:2px;">
              <div>
                <div style="font-weight:bold;font-size:13px;color:#f6d37f;">${c.name}</div>
                <div style="font-size:12px;color:#7ef2b6;">💰 變賣得 <b>+${c.sellPrice || 5} G</b></div>
              </div>
            </button>
          `).join('')}
        </div>
      `;

      body.querySelectorAll('button[data-quick-sell]').forEach(btn => {
        btn.addEventListener('click', () => {
          sfx('coin');
          if (sock) sock.emit('phase3:sellHandCard', { cardUid: btn.dataset.quickSell });
        });
      });
    } else {
      const shields = (me.hand || []).filter(c => c.type === 'ARMOR');
      body.innerHTML = `
        ${statusBanner}
        <div class="p3-grid-2" style="margin-bottom:12px;">
          <button class="p3-action-card" id="p3-buy-draw" ${(me.gold || 0) < 12 ? 'disabled' : ''}>
            <div style="font-weight:bold;color:#f6d37f;">🎴 緊急走私抽牌（12 G）</div>
            <div style="font-size:11px;color:#bfb6a4;margin-top:4px;">立即從深淵卡池抽取 1 張卡牌</div>
          </button>
          <button class="p3-action-card" id="p3-buy-elixir" ${(me.gold || 0) < 10 ? 'disabled' : ''}>
            <div style="font-weight:bold;color:#7ef2b6;">🧪 地下煉金秘藥（10 G）</div>
            <div style="font-size:11px;color:#bfb6a4;margin-top:4px;">立即回復 +18 HP 與 +8 MP</div>
          </button>
        </div>

        <div style="border-top:1px solid rgba(200,157,71,0.3);padding-top:10px;">
          <div style="font-weight:bold;color:#f6d37f;font-size:13px;margin-bottom:6px;">🔮 盾牌五屬性重鑄工坊（每次 8 G）</div>
          ${shields.length === 0
            ? '<div style="font-size:12px;color:#999;">你目前手中沒有防禦盾牌可供重鑄。</div>'
            : shields.map(s => `
              <div style="background:#211c2d;border:1px solid #594624;border-radius:8px;padding:8px 10px;margin-bottom:8px;">
                <div style="font-size:13px;font-weight:bold;color:#f6d37f;margin-bottom:6px;">${s.name}</div>
                <div style="display:flex;gap:5px;flex-wrap:wrap;">
                  ${['FIRE:🔥火', 'ICE:❄️冰', 'THUNDER:⚡雷', 'POISON:☠️毒', 'NONE:⚪無'].map(item => {
                    const [code, lbl] = item.split(':');
                    return `<button class="p3-mini-reforge" data-shield="${s.uid}" data-el="${code}" ${(me.gold || 0) < 8 ? 'disabled' : ''} style="background:#2e2740;color:#fff;border:1px solid #8a6c30;border-radius:6px;padding:3px 8px;font-size:11px;cursor:pointer;">${lbl}</button>`;
                  }).join('')}
                </div>
              </div>
            `).join('')
          }
        </div>
      `;

      body.querySelector('#p3-buy-draw')?.addEventListener('click', () => {
        sfx('draw');
        if (sock) sock.emit('phase3:blackMarketAction', { action: 'DRAW_CARD' });
      });
      body.querySelector('#p3-buy-elixir')?.addEventListener('click', () => {
        sfx('heal');
        if (sock) sock.emit('phase3:blackMarketAction', { action: 'BUY_ELIXIR' });
      });
      body.querySelectorAll('.p3-mini-reforge').forEach(btn => {
        btn.addEventListener('click', () => {
          sfx('magic');
          if (sock) sock.emit('phase3:blackMarketAction', {
            action: 'REFORGE_SHIELD',
            cardUid: btn.dataset.shield,
            targetElement: btn.dataset.el
          });
        });
      });
    }
  }

  function detectIncomingAttackElement() {
    const logContainer = document.querySelector('#battleLog, .battle-log, #logList, .log-box');
    if (!logContainer) return null;
    const text = logContainer.textContent || '';
    const tail = text.slice(-180);
    if (!tail) return null;

    if (tail.includes('火球') || tail.includes('🔥火傷')) return { code: 'FIRE', label: '🔥火屬性魔法' };
    if (tail.includes('冰凍') || tail.includes('❄️冰傷')) return { code: 'ICE', label: '❄️冰屬性魔法' };
    if (tail.includes('雷擊') || tail.includes('⚡雷傷')) return { code: 'THUNDER', label: '⚡雷屬性魔法' };
    if (tail.includes('劇毒') || tail.includes('☠️毒傷')) return { code: 'POISON', label: '☠️毒屬性魔法' };
    if (tail.includes('破甲劍') || tail.includes('暴擊斧') || tail.includes('吸血刃') || tail.includes('必中槍')) {
      return { code: 'NONE', label: '⚪無屬性物理攻擊' };
    }
    return null;
  }

  function updateTacticalCombatHUD() {
    hudRafPending = false;
    const hud = document.getElementById('p3-tactical-hud');
    if (!hud) return;

    const handEls = Array.from(document.querySelectorAll('.hand-card, .relic-card')).filter(el => !el.closest('.codex-grid') && !el.closest('#codexModal'));
    if (handEls.length === 0) {
      if (hud.style.display !== 'none') hud.style.display = 'none';
      return;
    }

    const selectedEls = handEls.filter(el => el.classList.contains('selected') || el.classList.contains('active'));
    const hasSoloGold = selectedEls.some(el => {
      const t = el.textContent || '';
      return t.includes('終極') || t.includes('傳說') || t.includes('👑單卡');
    });

    handEls.forEach(el => {
      const shouldLock = hasSoloGold && !selectedEls.includes(el);
      if (shouldLock !== el.classList.contains('p3-solo-locked')) {
        el.classList.toggle('p3-solo-locked', shouldLock);
      }
    });

    const incoming = detectIncomingAttackElement();
    const incomingKey = incoming ? incoming.code : 'EMPTY';

    handEls.forEach(el => {
      const txt = el.textContent || '';
      const isShield = txt.includes('防禦盾') || txt.includes('反彈盾') || txt.includes('閃避披風') || txt.includes('抗魔護盾');
      const existingTag = el.querySelector('.p3-shield-tag');

      if (!isShield || !incoming) {
        if (existingTag) existingTag.remove();
        return;
      }

      if (el.dataset.lastIncoming === incomingKey && existingTag) return;
      el.dataset.lastIncoming = incomingKey;

      let tagText = '';
      let isMatch = false;
      if (incoming.code === 'NONE') {
        isMatch = true;
        tagText = '🛡️ 可疊加格擋物理';
      } else {
        isMatch =
          (incoming.code === 'FIRE' && txt.includes('🔥火')) ||
          (incoming.code === 'ICE' && txt.includes('❄️冰')) ||
          (incoming.code === 'THUNDER' && txt.includes('⚡雷')) ||
          (incoming.code === 'POISON' && txt.includes('☠️毒'));
        tagText = isMatch ? '✅ 同屬性(100%防異常)' : '❌ 屬性不符';
      }

      const tag = existingTag || document.createElement('div');
      tag.className = 'p3-shield-tag ' + (isMatch ? 'match' : 'mismatch');
      tag.textContent = tagText;
      if (!existingTag) {
        el.style.position = 'relative';
        el.appendChild(tag);
      }
    });

    let nextHtml = '';
    if (hasSoloGold) {
      nextHtml = '👑 已選取傳說金卡（SSR）：力量過於強大，不可與其他牌疊加，只能單獨出牌！';
    } else if (selectedEls.length > 0) {
      let estAtk = 0;
      let estMp = 0;
      let mult = 1;
      selectedEls.forEach(el => {
        const txt = el.textContent || '';
        const mpMatch = txt.match(/耗魔\s*(\d+)/);
        if (mpMatch) estMp += Number(mpMatch[1]);
        const atkMatch = txt.match(/造成\s*(\d+)\s*點/);
        if (atkMatch) estAtk += Number(atkMatch[1]);
        const boostMatch = txt.match(/追加\s*\+(\d+)/);
        if (boostMatch) estAtk += Number(boostMatch[1]);
        if (txt.includes('×1.8')) mult *= 1.8;
        if (txt.includes('×3.0')) mult *= 3.0;
      });
      const finalAtk = Math.round(estAtk * mult);
      nextHtml = `🎯 已選 <b>${selectedEls.length}</b> 張牌 ｜ 💧 預估總耗魔：<b>${estMp} MP</b>${finalAtk > 0 ? ` ｜ ⚔️ 預估基礎攻擊：<b>${finalAtk}</b>` : ''}`;
    } else if (incoming) {
      nextHtml = incoming.code === 'NONE'
        ? '⚔️ 近期攻擊：<b>⚪無屬性物理</b>（任意屬性盾牌皆可多張疊加格擋）'
        : `⚠️ 近期魔法：<b>${incoming.label}</b>（使用相同屬性盾牌擋下可 <b>100% 免疫異常</b>）`;
    }

    if (!nextHtml) {
      if (hud.style.display !== 'none') hud.style.display = 'none';
    } else {
      if (hud.style.display !== 'block') hud.style.display = 'block';
      if (lastHudHtml !== nextHtml) {
        hud.innerHTML = nextHtml;
        lastHudHtml = nextHtml;
      }
    }
  }

  function scheduleHudUpdate() {
    if (hudRafPending) return;
    hudRafPending = true;
    requestAnimationFrame(updateTacticalCombatHUD);
  }

  function buildPhase3UI() {
    if (document.getElementById('p3-market-btn')) return;
    injectPhase3Styles();

    const container = document.createElement('div');
    container.innerHTML = `
      <button id="p3-market-btn">🏪 黑市與變賣</button>
      <div id="p3-tactical-hud"></div>

      <div id="p3-market-modal" class="p3-modal-backdrop">
        <div class="p3-modal-box">
          <div class="p3-modal-title">
            <span>🏪 深淵黑市與隨身典當行</span>
            <button class="p3-close-x" data-close="p3-market-modal">✕ 關閉</button>
          </div>
          <div class="p3-tab-bar">
            <button class="p3-tab-btn active" id="p3-tab-sell">💰 隨身變賣手牌（解財迷）</button>
            <button class="p3-tab-btn" id="p3-tab-shop">🔮 黑市補給與盾牌重鑄</button>
          </div>
          <div id="p3-market-body"></div>
        </div>
      </div>

      <div id="p3-convert-modal" class="p3-modal-backdrop">
        <div class="p3-modal-box">
          <div class="p3-modal-title">
            <span>⚖️ 功能牌：等價轉換調配器</span>
            <button class="p3-close-x" data-close="p3-convert-modal">✕ 取消</button>
          </div>
          <div id="p3-convert-body"></div>
        </div>
      </div>

      <div id="p3-forcesell-modal" class="p3-modal-backdrop">
        <div class="p3-modal-box">
          <div class="p3-modal-title">
            <span>🏷️ 功能牌：強制販賣（選擇 1 張手牌強賣）</span>
            <button class="p3-close-x" data-close="p3-forcesell-modal">✕ 取消</button>
          </div>
          <div id="p3-forcesell-body"></div>
        </div>
      </div>
    `;
    document.body.appendChild(container);

    document.getElementById('p3-market-btn').addEventListener('click', () => {
      sfx('coin');
      const sock = getSocket();
      if (sock) sock.emit('phase3:requestSync');
      renderBlackMarketContent();
      document.getElementById('p3-market-modal').classList.add('open');
    });

    document.getElementById('p3-tab-sell').addEventListener('click', (e) => {
      currentMarketTab = 'SELL';
      e.target.classList.add('active');
      document.getElementById('p3-tab-shop').classList.remove('active');
      renderBlackMarketContent();
    });

    document.getElementById('p3-tab-shop').addEventListener('click', (e) => {
      currentMarketTab = 'SHOP';
      e.target.classList.add('active');
      document.getElementById('p3-tab-sell').classList.remove('active');
      renderBlackMarketContent();
    });

    document.querySelectorAll('.p3-close-x').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.close)?.classList.remove('open');
      });
    });
  }

  hookSocketInstance();
  window.addEventListener('DOMContentLoaded', () => {
    hookSocketInstance();
    buildPhase3UI();
    scheduleHudUpdate();
    document.addEventListener('click', scheduleHudUpdate, true);
  });
})();


// ==================== 玩家名稱防刷掉保護 ====================
(function () {
  const NAME_KEY = 'abyss_player_custom_name_v1';
  let cachedName = '';
  try { cachedName = localStorage.getItem(NAME_KEY) || ''; } catch (e) {}

  function findNameInputs() {
    return Array.from(document.querySelectorAll('input[type="text"], input:not([type])')).filter(inp => {
      const hint = (inp.id + ' ' + inp.name + ' ' + (inp.placeholder || '')).toLowerCase();
      return hint.includes('name') || hint.includes('名') || hint.includes('暱稱');
    });
  }

  function syncNameToServer(val) {
    const clean = String(val || '').trim();
    if (!clean) return;
    cachedName = clean;
    try { localStorage.setItem(NAME_KEY, clean); } catch (e) {}
    const sock = window.__gameSocket || window.socket;
    if (sock && typeof sock.emit === 'function') {
      sock.emit('phase3:syncPlayerName', { name: clean });
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    const inputs = findNameInputs();
    inputs.forEach(inp => {
      if (cachedName && (!inp.value || /^玩家d*$/.test(inp.value.trim()))) {
        inp.value = cachedName;
      }
      inp.addEventListener('input', () => syncNameToServer(inp.value));
      inp.addEventListener('change', () => syncNameToServer(inp.value));
    });

    // 點擊「新增 AI / 電腦」前先鎖定當前輸入框名稱，並於重繪後還原
    document.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest('button');
      if (!btn) return;
      const txt = btn.textContent || '';
      if (txt.includes('AI') || txt.includes('電腦') || txt.includes('新增')) {
        const activeInput = findNameInputs()[0];
        if (activeInput && activeInput.value.trim()) {
          syncNameToServer(activeInput.value);
          const kept = activeInput.value;
          setTimeout(() => {
            const curInput = findNameInputs()[0];
            if (curInput && curInput.value !== kept) curInput.value = kept;
          }, 80);
        }
      }
    }, true);
  });
})();
