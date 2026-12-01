(function () {
  const FIXED_DISPLAY_MS = 2600;
  const FIXED_CHAIN_MS = 1950;

  function injectCalloutStyles() {
    if (document.getElementById('combat-callout-styles')) return;
    const style = document.createElement('style');
    style.id = 'combat-callout-styles';
    style.textContent = `
      #combat-callout-stage {
        position: fixed;
        top: 12%;
        left: 50%;
        transform: translateX(-50%);
        z-index: 99995;
        pointer-events: none;
        display: flex;
        flex-direction: column;
        align-items: center;
        width: min(94vw, 660px);
        font-family: "Microsoft JhengHei", sans-serif;
      }

      .cc-banner {
        width: 100%;
        background: linear-gradient(180deg, rgba(22, 16, 28, 0.97) 0%, rgba(12, 10, 18, 0.97) 100%);
        border: 2px solid #d4a64a;
        border-radius: 16px;
        padding: 12px 18px 10px;
        text-align: center;
        opacity: 0;
        transform: translateY(-14px) scale(0.96);
        transition: opacity 0.24s ease, transform 0.24s ease;
        will-change: transform, opacity;
      }
      .cc-banner.show {
        opacity: 1;
        transform: translateY(0) scale(1);
      }

      .cc-banner.kind-damage { border-color: #ff5c5c; }
      .cc-banner.kind-magic  { border-color: #b46cff; }
      .cc-banner.kind-shield { border-color: #4cc3ff; }
      .cc-banner.kind-heal   { border-color: #4ee38a; }
      .cc-banner.kind-gold   { border-color: #f6d37f; }
      .cc-banner.kind-debuff { border-color: #ff9f43; }

      .cc-route {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 6px;
      }
      .cc-actor-pill {
        background: rgba(255, 217, 125, 0.14);
        border: 1px solid rgba(255, 217, 125, 0.45);
        color: #ffe08a;
        padding: 2px 10px;
        border-radius: 999px;
        font-size: 15px;
        font-weight: bold;
      }
      .cc-arrow {
        color: #ff6b6b;
        font-size: 16px;
        font-weight: 900;
      }
      .cc-target-pill {
        background: rgba(255, 82, 82, 0.2);
        border: 1.5px solid #ff6b6b;
        color: #ffffff;
        padding: 2px 12px;
        border-radius: 999px;
        font-size: 15px;
        font-weight: 900;
      }
      .cc-target-pill.self {
        background: rgba(107, 212, 255, 0.14);
        border-color: rgba(107, 212, 255, 0.45);
        color: #9be4ff;
      }

      .cc-skill {
        font-size: 24px;
        font-weight: 900;
        color: #ffffff;
        letter-spacing: 1px;
        margin: 2px 0 4px;
      }

      .cc-outcome {
        font-size: 21px;
        font-weight: 900;
        letter-spacing: 0.5px;
      }
      .cc-banner.kind-damage .cc-outcome { color: #ff6b6b; }
      .cc-banner.kind-magic  .cc-outcome { color: #d69eff; }
      .cc-banner.kind-shield .cc-outcome { color: #6bd4ff; }
      .cc-banner.kind-heal   .cc-outcome { color: #63f59b; }
      .cc-banner.kind-gold   .cc-outcome { color: #ffe082; }
      .cc-banner.kind-debuff .cc-outcome { color: #ffb15e; }

      .cc-progress-wrap {
        width: 100%;
        height: 3px;
        background: rgba(255, 255, 255, 0.12);
        border-radius: 3px;
        margin-top: 8px;
        overflow: hidden;
      }
      .cc-progress-bar {
        height: 100%;
        width: 100%;
        background: #f6d37f;
        transform-origin: left center;
      }
    `;
    document.head.appendChild(style);
  }

  let knownPlayerNames = [];

  function refreshKnownPlayers(playersList) {
    if (!Array.isArray(playersList)) return;
    const names = playersList
      .map(p => (p && p.name ? String(p.name).trim() : ''))
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);
    if (names.length > 0) knownPlayerNames = names;
  }

  function parseBattleLogLine(rawLine) {
    const clean = String(rawLine || '').replace(/\s+/g, ' ').trim();
    if (!clean || clean.length < 4) return null;
    if (clean.includes('加入房間') || clean.includes('準備就緒') || clean.includes('連線成功')) return null;

    const cardMatch = clean.match(/《([^》]+)》/);
    const tagMatch = clean.match(/【([^】]+)】/);
    const cardName = cardMatch ? cardMatch[1] : (tagMatch ? tagMatch[1] : '戰術行動');

    let actor = '';
    let target = '';
    let outcome = '';
    let kind = 'damage';

    // 1) 優先使用已知房間玩家名單進行精準定位
    if (knownPlayerNames.length > 0) {
      const mentions = [];
      knownPlayerNames.forEach(name => {
        let idx = clean.indexOf(name);
        while (idx !== -1) {
          const overlaps = mentions.some(m => idx >= m.start && idx < m.end);
          if (!overlaps) mentions.push({ name, start: idx, end: idx + name.length });
          idx = clean.indexOf(name, idx + name.length);
        }
      });
      mentions.sort((a, b) => a.start - b.start);

      if (clean.includes('受到來自') && mentions.length >= 2) {
        target = mentions[0].name;
        actor = mentions[1].name;
      } else if (mentions.length >= 2) {
        actor = mentions[0].name;
        target = mentions[1].name;
      } else if (mentions.length === 1) {
        actor = mentions[0].name;
      }
    }

    // 2) 若尚未抓齊發動者與目標，使用廣義攻勢動詞正則補齊（支援 對/向/朝/攻擊/命中/鎖定/強賣給/➔）
    if (!actor || !target) {
      const broadVs = clean.match(/(?:】\s*)?([^\s【】《》：:]+)\s*(?:使用|施放|打出|發動|將)?\s*(?:《[^》]+》)?\s*(?:對|向|朝|攻擊|命中|鎖定|強賣給|➔|->)\s*([^\s【】《》，,！!（(]+)/);
      if (broadVs) {
        if (!actor) actor = broadVs[1];
        if (!target && !broadVs[2].startsWith('《')) target = broadVs[2];
      }
    }

    if (!actor) {
      const soloM = clean.match(/(?:】\s*)?([^\s【】《》：:]+)\s*(?:使用|施放|打出|發動|飲用|變賣|獲得|格擋|回復|恢復|受到)/);
      if (soloM) actor = soloM[1];
    }

    if (!target) {
      if (clean.includes('全體敵人') || clean.includes('全敵') || clean.includes('所有對手')) target = '全體敵人';
      else if (clean.includes('全隊') || clean.includes('我方全體')) target = '我方全體';
      else target = actor;
    }

    const dmgMatch = clean.match(/(造成\s*\d+\s*點[^\s，,！!]*|直接扣血\s*\d+\s*點?|受到\s*\d+\s*點[^\s，,！!]*|\d+\s*點(?:物理|火|冰|雷|毒|真實)?傷害)/);
    const blockMatch = clean.match(/(格擋\s*\d+\s*點?|反彈\s*\d+\s*點?|完全閃避|免疫異常)/);
    const healMatch = clean.match(/((?:回復|恢復)\s*\d+\s*點?\s*(?:HP|MP|生命|魔力)?)/i);
    const goldMatch = clean.match(/((?:收取|獲得)\s*\d+\s*金幣)/);

    if (clean.includes('財迷發作')) {
      const hpLoss = clean.match(/（(-?\d+\s*HP)）/);
      outcome = hpLoss ? `💸 財迷發作扣除 10% 生命（${hpLoss[1]}）` : '💸 金幣歸零，扣除 10% 最大生命！';
      kind = 'debuff';
    } else if (dmgMatch) {
      outcome = `💥 ${dmgMatch[1]}！`;
      kind = (clean.includes('火') || clean.includes('冰') || clean.includes('雷') || clean.includes('毒') || clean.includes('魔法')) ? 'magic' : 'damage';
    } else if (blockMatch) {
      outcome = `🛡️ ${blockMatch[1]}！`;
      kind = 'shield';
    } else if (healMatch) {
      outcome = `💚 ${healMatch[1]}！`;
      kind = 'heal';
    } else if (goldMatch) {
      outcome = `💰 ${goldMatch[1]}！`;
      kind = 'gold';
    } else if (cardMatch) {
      outcome = clean.replace(/【[^】]+】/g, '').slice(0, 26);
    }

    if (!actor || !outcome) return null;
    return { actor, target, cardName, outcome, kind };
  }

  const calloutQueue = [];
  const recentDedupe = new Map();
  let isPlaying = false;

  function enqueueCallout(item) {
    if (!item || !item.outcome) return;
    const dedupeKey = `${item.actor}|${item.target}|${item.cardName}|${item.outcome}`;
    const now = Date.now();
    if (recentDedupe.has(dedupeKey) && now - recentDedupe.get(dedupeKey) < 1300) {
      return;
    }
    recentDedupe.set(dedupeKey, now);
    if (recentDedupe.size > 40) {
      const firstKey = recentDedupe.keys().next().value;
      recentDedupe.delete(firstKey);
    }

    if (calloutQueue.length >= 6) {
      calloutQueue.shift();
    }
    calloutQueue.push(item);
    if (!isPlaying) {
      playNextCallout();
    }
  }

  function playNextCallout() {
    const stage = document.getElementById('combat-callout-stage');
    if (!stage || calloutQueue.length === 0) {
      isPlaying = false;
      return;
    }
    isPlaying = true;
    const item = calloutQueue.shift();
    const displayMs = calloutQueue.length >= 2 ? FIXED_CHAIN_MS : FIXED_DISPLAY_MS;

    const isSelf = !item.target || item.target === item.actor;
    const isDefensive = item.kind === 'shield';
    let targetLabel = `🎯 目標：${item.target}`;
    if (isSelf) targetLabel = '✨ 自身效果';
    else if (isDefensive) targetLabel = `🛡️ 抵禦對象：${item.target}`;

    const routeHtml = `
      <span class="cc-actor-pill">⚔️ ${item.actor}</span>
      <span class="cc-arrow">➔</span>
      <span class="cc-target-pill ${isSelf ? 'self' : ''}">${targetLabel}</span>
    `;

    stage.innerHTML = `
      <div class="cc-banner kind-${item.kind || 'damage'}">
        <div class="cc-route">${routeHtml}</div>
        <div class="cc-skill">《${item.cardName}》</div>
        <div class="cc-outcome">${item.outcome}</div>
        <div class="cc-progress-wrap"><div class="cc-progress-bar"></div></div>
      </div>
    `;

    const banner = stage.querySelector('.cc-banner');
    const bar = stage.querySelector('.cc-progress-bar');

    requestAnimationFrame(() => {
      if (banner) banner.classList.add('show');
      if (bar) {
        bar.style.transition = `transform ${displayMs}ms linear`;
        bar.style.transform = 'scaleX(0)';
      }
    });

    setTimeout(() => {
      if (banner) banner.classList.remove('show');
      setTimeout(() => {
        if (calloutQueue.length === 0) {
          stage.innerHTML = '';
        }
        playNextCallout();
      }, 240);
    }, displayMs);
  }

  window.showCombatCallout = enqueueCallout;

  const processedLogIds = new Set();

  function ingestLogList(logs) {
    if (!Array.isArray(logs)) return;
    const recent = logs.slice(-5);
    recent.forEach(entry => {
      const text = typeof entry === 'string' ? entry : (entry && (entry.msg || entry.text || entry.message));
      const uid = (entry && entry.id) ? String(entry.id) : text;
      if (!text || processedLogIds.has(uid)) return;
      processedLogIds.add(uid);
      if (processedLogIds.size > 120) {
        const first = processedLogIds.values().next().value;
        processedLogIds.delete(first);
      }
      const parsed = parseBattleLogLine(text);
      if (parsed) enqueueCallout(parsed);
    });
  }

  function bindSocketCalloutHooks() {
    const sock = window.__gameSocket || window.socket;
    if (!sock || sock.__calloutBound) return;
    sock.__calloutBound = true;

    sock.on('phase3:syncState', (state) => {
      if (state && state.players) refreshKnownPlayers(state.players);
    });

    ['roomUpdate', 'gameState', 'battleUpdate', 'syncRoom'].forEach(ev => {
      sock.on(ev, (roomData) => {
        if (!roomData) return;
        const players = roomData.players || (roomData.room && roomData.room.players);
        if (players) refreshKnownPlayers(players);
        const logs = roomData.battleLogs || roomData.logs || (roomData.room && roomData.room.battleLogs);
        if (logs) ingestLogList(logs);
      });
    });

    sock.on('combat:callout', (payload) => {
      if (!payload) return;
      if (payload.rawText) {
        processedLogIds.add(payload.rawText);
      }
      enqueueCallout(payload);
    });
  }

  function bindDomLogObserver() {
    const logBox = document.querySelector('#battleLog, .battle-log, #logList, .log-box');
    if (!logBox || logBox.__calloutObserved) return;
    logBox.__calloutObserved = true;

    const obs = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node.nodeType !== 1) continue;
          const txt = (node.textContent || '').trim();
          if (!txt || processedLogIds.has(txt)) continue;
          processedLogIds.add(txt);
          const parsed = parseBattleLogLine(txt);
          if (parsed) enqueueCallout(parsed);
        }
      }
    });
    obs.observe(logBox, { childList: true });
  }

  function mountCalloutUI() {
    injectCalloutStyles();

    if (!document.getElementById('combat-callout-stage')) {
      const stage = document.createElement('div');
      stage.id = 'combat-callout-stage';
      document.body.appendChild(stage);
    }

    bindSocketCalloutHooks();
    bindDomLogObserver();
  }

  window.addEventListener('DOMContentLoaded', () => {
    mountCalloutUI();
    document.addEventListener('click', () => {
      bindSocketCalloutHooks();
      bindDomLogObserver();
    }, true);
  });
})();
