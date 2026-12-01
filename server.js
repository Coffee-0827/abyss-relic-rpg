const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { CARDS_DB,
  ABILITY_CATEGORIES,
  GLOSSARY_TERMS,
  GUARDIAN_GODS,
  RELIC_CARDS_DB,
  PVE_BOSSES,
  drawCardsForRoom, SHIELD_ELEMENTS } = require('./data/cards.js');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

// ==================== 塔羅秘儀 × 厚塗色塊抽象藝術引擎（高對比鮮明視覺） ====================
app.get('/api/art/:cat/:idx/:rarity', (req, res) => {
  const { cat, idx, rarity } = req.params;
  const i = parseInt(idx, 10) || 0;
  const catNum = parseInt(cat.replace(/\D/g, ''), 10) || 1;
  const seed = catNum * 47 + i * 23;

  // 為每張卡建立強烈對比的雙色撞色（主色 vs 互補亮色）
  const baseHues = {
    CAT01: 35,  // 琥珀赤金
    CAT02: 350, // 猩紅業火
    CAT03: 52,  // 日冕亮黃
    CAT04: 200, // 冰川蔚藍
    CAT05: 152, // 翡翠碧綠
    CAT06: 185, // 秘銀青碧
    CAT07: 275, // 幻夢紫晶
    CAT08: 228, // 深海靛藍
    RELIC: 45,  // 聖遺物純金
    BOSS:  0,   // 深淵血紅
    GOD:   310  // 神性洋紅
  };

  const h1 = ((baseHues[cat] ?? 40) + i * 19) % 360;
  const h2 = (h1 + 145 + (i % 4) * 20) % 360; // 高反差互補色
  const h3 = (h1 + 45) % 360;

  const rimColor = { N: '#e2e8f0', R: '#38bdf8', SR: '#e879f9', SSR: '#facc15' }[rarity] || '#f8fafc';

  // 生成大面積抽象波浪與色塊剪影（縮圖下依然極度清晰鮮明）
  const waveY1 = 115 + Math.sin(seed) * 22;
  const waveY2 = 140 + Math.cos(seed) * 18;
  const sunX = 65 + (i % 5) * 18;
  const sunY = 62 + ((i * 3) % 4) * 14;
  const sunR = 26 + (i % 4) * 6;

  // 抽象幾何切割面（Abstract Facets）
  const angle = (i * 33) % 360;
  const facet1 = `${sunX},${sunY - sunR - 18} ${sunX + 48},${sunY + 36} ${sunX - 44},${sunY + 28}`;
  const facet2 = `${200 - sunX},${170} ${100 + (i%3)*20},${45} ${30 + (i%4)*15},${155}`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
    <defs>
      <linearGradient id="sky_${cat}_${i}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="hsl(${h1}, 82%, 46%)"/>
        <stop offset="55%" stop-color="hsl(${h3}, 75%, 24%)"/>
        <stop offset="100%" stop-color="hsl(${h2}, 65%, 14%)"/>
      </linearGradient>
      <radialGradient id="orb_${cat}_${i}" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="45%" stop-color="hsl(${h3}, 95%, 68%)"/>
        <stop offset="100%" stop-color="hsl(${h1}, 90%, 50%)" stop-opacity="0"/>
      </radialGradient>
    </defs>

    <!-- 1. 高飽和漸層天幕底色 -->
    <rect width="200" height="200" rx="12" fill="url(#sky_${cat}_${i})"/>

    <!-- 2. 抽象日蝕光輪與星軌 -->
    <circle cx="${sunX}" cy="${sunY}" r="${sunR + 14}" fill="url(#orb_${cat}_${i})"/>
    <circle cx="${sunX}" cy="${sunY}" r="${sunR * 0.65}" fill="hsl(${h2}, 70%, 16%)" stroke="${rimColor}" stroke-width="2.5"/>

    <!-- 3. 浮世繪撞色幾何切割面 -->
    <polygon points="${facet1}" fill="hsl(${h2}, 85%, 56%)" opacity="0.55"/>
    <polygon points="${facet2}" fill="hsl(${h1}, 90%, 64%)" opacity="0.35"/>

    <!-- 4. 前景抽象深淵山巒／能量海浪色塊 -->
    <path d="M0,${waveY1} Q65,${waveY1 - 38} 125,${waveY1 + 12} T200,${waveY1 - 15} L200,200 L0,200 Z" fill="hsl(${h2}, 68%, 22%)" opacity="0.92"/>
    <path d="M0,${waveY2} Q85,${waveY2 + 28} 145,${waveY2 - 18} T200,${waveY2 + 10} L200,200 L0,200 Z" fill="#0d0a12" opacity="0.88"/>

    <!-- 5. 塔羅秘儀邊框與星芒點綴 -->
    <rect x="8" y="8" width="184" height="184" rx="8" fill="none" stroke="${rimColor}" stroke-width="2" opacity="0.7"/>
    <g transform="rotate(${angle} ${sunX} ${sunY})">
      <line x1="${sunX - 45}" y1="${sunY}" x2="${sunX + 45}" y2="${sunY}" stroke="#ffffff" stroke-width="1.5" opacity="0.8"/>
      <line x1="${sunX}" y1="${sunY - 45}" x2="${sunX}" y2="${sunY + 45}" stroke="#ffffff" stroke-width="1.5" opacity="0.8"/>
    </g>
  </svg>`;

  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.send(svg);
});

function getUniqueCodexCards(cards) {
  const seen = new Set();
  return cards.filter(c => {
    const key = `${c.categoryId}_${c.name}_${c.rarity}_${c.costMP}_${c.power}_${c.mult}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

app.get('/api/codex', (req, res) => {
  res.json({
    categories: ABILITY_CATEGORIES,
    glossary: GLOSSARY_TERMS,
    cards: getUniqueCodexCards(CARDS_DB),
    gods: GUARDIAN_GODS,
    relics: RELIC_CARDS_DB
  });
});

const rooms = new Map();

const CHARACTER_AVATARS = [
  { id: 'gojo', name: '五條悟', url: '/assets/gojo.jpg' },
  { id: 'toji', name: '伏黑甚爾', url: '/assets/toji.png' },
  { id: 'yuta', name: '乙骨憂太', url: '/assets/yuta.jpg' },
  { id: 'nanami', name: '七海建人', url: '/assets/nanami.png' },
  { id: 'yuji', name: '虎杖悠仁', url: '/assets/yuji.png' },
  { id: 'sukuna', name: '兩面宿儺', url: '/assets/sukuna.png' }
];

const AI_NAMES = [
  '五條悟 [AI]',
  '伏黑甚爾 [AI]',
  '乙骨憂太 [AI]',
  '七海建人 [AI]',
  '兩面宿儺 [AI]'
];

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function createParticipant({ id, name, avatar, guardianId = 'GLUTTONY', isAI = false, aiDifficulty = 'normal', team = 'NONE', settings = {} }) {
  const god = GUARDIAN_GODS.find(g => g.id === guardianId) || GUARDIAN_GODS[0];
  const initHp = Number(settings.initHp) || 100;
  const initMp = Number(settings.initMp) || 15;
  const initGold = Number(settings.initGold) || 20;

  return {
    id,
    name,
    avatar: avatar || CHARACTER_AVATARS[0].url,
    guardian: god,
    isAI,
    aiDifficulty,
    team,
    level: 0,
    exp: 0,
    nextLevelExp: 100,
    hp: initHp,
    maxHp: initHp,
    mp: initMp,
    maxMp: initMp,
    gold: initGold,
    statusEffects: [],
    relics: [],
    pveEncounter: null,
    hand: [],
    handCount: 0,
    isAlive: true
  };
}

function assignTeams(room) {
  if (room.settings.mode === 'FFA') {
    room.players.forEach(p => { p.team = 'NONE'; });
    return;
  }
  const teams = room.settings.maxPlayers === 6 ? ['RED', 'BLUE', 'GREEN'] : ['RED', 'BLUE'];
  room.players.forEach((p, idx) => {
    p.team = teams[idx % teams.length];
  });
}

function getRelicBonus(player, effectType) {
  return (player.relics || [])
    .filter(r => r.effectType === effectType)
    .reduce((sum, r) => sum + r.value, 0);
}

function releasePlayerRelicsToPool(room, player) {
  const returnedNames = [];
  (player.relics || []).forEach(r => {
    if (!room.availableRelicIds.includes(r.id)) {
      room.availableRelicIds.push(r.id);
      returnedNames.push(r.name);
    }
  });
  (player.hand || []).forEach(c => {
    if (c.isRelicCard && !room.availableRelicIds.includes(c.id)) {
      room.availableRelicIds.push(c.id);
      returnedNames.push(c.name);
    }
  });
  player.relics = [];
  if (returnedNames.length > 0) {
    addBattleLog(room, `♻️ ${player.name} 陣亡，聖遺物（${returnedNames.join('、')}）重返卡池`, 'relic');
  }
}

function grantExp(room, player, rawAmount, reason = '') {
  if (!player || !player.isAlive || rawAmount <= 0) return;
  const bonusExp = getRelicBonus(player, 'EXP_BONUS');
  const totalGain = Math.round(rawAmount + bonusExp);
  player.exp += totalGain;

  let leveledUp = false;
  const lvHpGain = Number(room.settings.lvHpGain) || 20;
  const lvMpGain = Number(room.settings.lvMpGain) || 5;

  while (player.exp >= player.nextLevelExp) {
    player.exp -= player.nextLevelExp;
    player.level += 1;
    player.nextLevelExp = 100 + player.level * 35;
    player.maxHp += lvHpGain;
    player.hp = Math.min(player.maxHp, player.hp + lvHpGain);
    player.maxMp += lvMpGain;
    player.mp = Math.min(player.maxMp, player.mp + lvMpGain);
    leveledUp = true;
  }

  if (leveledUp) {
    addBattleLog(room, `⬆️ ${player.name} 升至 Lv.${player.level} (HP+${lvHpGain}/MP+${lvMpGain})`, 'level');
  } else if (reason) {
    addBattleLog(room, `📘 ${player.name} +${totalGain} EXP`, 'level');
  }
}

function calculateAttackCombo(attacker, target, cards, room) {
  if (!cards || cards.length === 0) return null;
  const mainCard = cards[0];
  let totalPower = mainCard.power || 0;
  let totalMP = mainCard.costMP || 0;
  let element = mainCard.element || 'NONE';
  const effects = new Set();
  if (mainCard.effect && mainCard.effect !== 'NONE') effects.add(mainCard.effect);

  if (mainCard.effect === 'GAMBLE_CRIT') {
    if (Math.random() < (mainCard.procChance || 0.35)) {
      totalPower = Math.round(totalPower * (mainCard.critMult || 1.8));
      addBattleLog(room, `🎲 ${attacker.name} 觸發暴擊！(威力 ${totalPower})`, 'combo');
    }
  }

  for (let i = 1; i < cards.length; i++) {
    const stackCard = cards[i];
    totalMP += stackCard.costMP || 0;
    let addPow = stackCard.power || 0;
    if (stackCard.effect === 'GAMBLE_CRIT' && Math.random() < (stackCard.procChance || 0.35)) {
      addPow = Math.round(addPow * (mainCard.critMult || 1.8));
    }
    totalPower += addPow;
    if (stackCard.mult && stackCard.mult > 1) {
      totalPower = Math.round(totalPower * stackCard.mult);
    }
    if (stackCard.element && stackCard.element !== 'NONE') element = stackCard.element;
    if (stackCard.addEffect && stackCard.addEffect !== 'NONE') effects.add(stackCard.addEffect);
  }

  totalPower += getRelicBonus(attacker, 'ATK_FLAT');
  if (cards.length >= 2) {
    totalPower += getRelicBonus(attacker, 'STACK_BONUS');
  }

  const god = attacker.guardian;
  if (god && god.triggerType === 'ON_ATTACK_CALC') {
    if (god.id === 'PRIDE' && attacker.hp > attacker.maxHp * 0.75 && Math.random() < god.chance) {
      totalPower += 2;
      addBattleLog(room, `✨ 傲慢之神庇佑：${attacker.name} 威力 +2`, 'god');
    } else if (god.id === 'WRATH' && attacker.hp < attacker.maxHp * 0.45 && Math.random() < god.chance) {
      totalPower += 2;
      addBattleLog(room, `🔥 憤怒之神庇佑：${attacker.name} 威力 +2`, 'god');
    } else if (god.id === 'ENVY' && target && (target.level > attacker.level || target.hp > attacker.hp) && Math.random() < god.chance) {
      totalPower += 1;
      const stolen = Math.min(target.mp, 1);
      target.mp -= stolen;
      attacker.mp = Math.min(attacker.maxMp, attacker.mp + stolen);
      addBattleLog(room, `👁️ 嫉妒之神庇佑：${attacker.name} 偷1魔 +1傷`, 'god');
    }
  }

  return {
    mainCard,
    cards,
    totalPower: Math.round(totalPower),
    totalMP,
    element,
    effects: Array.from(effects)
  };
}

function sanitizeRoomForPlayer(room, viewerId) {
  return {
    ...room,
    players: room.players.map(p => ({
      ...p,
      handCount: p.hand.length,
      hand: p.id === viewerId ? p.hand : []
    }))
  };
}

function broadcastGameState(room, eventName = 'gameStateUpdated', extraData = {}) {
  room.players.forEach(p => {
    if (!p.isAI) {
      io.to(p.id).emit(eventName, {
        room: sanitizeRoomForPlayer(room, p.id),
        ...extraData
      });
    }
  });
}


// ==================== 五屬性盾牌、金卡單出限制、功能牌（轉換/強制買賣）核心處理 ====================
function validateCardComboRules(selectedCards) {
  if (!Array.isArray(selectedCards) || selectedCards.length === 0) return { ok: false, msg: '請選擇要打出的卡牌' };
  const hasGoldSolo = selectedCards.some(c => c.rarity === 'SSR' || c.isGoldSolo);
  if (hasGoldSolo && selectedCards.length > 1) {
    return { ok: false, msg: '👑 傳說金卡（SSR）力量過於強大，不能與其他任何卡牌疊加，只能單獨使用！' };
  }
  const hasJunkCoin = selectedCards.some(c => c.funcType === 'JUNK_COIN' || c.funcType === 'JUNK_COIN_HIGH');
  if (hasJunkCoin) {
    return { ok: false, msg: '🪙 純金幣卡沒有任何戰鬥效果，無法直接打出！請使用《強制販賣》硬塞給對手或賣給商店！' };
  }
  if (selectedCards.some(c => c.funcType === 'FORCE_SELL' || c.funcType === 'FORCE_BUY') && selectedCards.length > 1) {
    return { ok: false, msg: '🏷️《強制販賣》與《強制收購》每回合限制只能單獨使用 1 張！' };
  }
  return { ok: true };
}

function resolveFunctionCard(room, player, mainCard, targetObj, extraPayload) {
  const fType = mainCard.funcType;
  if (fType === 'CONVERT_RES') {
    // 等價轉換：支援前端指定 convertMode（HP_TO_MP / HP_TO_GOLD / MP_TO_HP / MP_TO_GOLD / GOLD_TO_HP / GOLD_TO_MP），預設智慧轉換最高資源給最低資源
    const mode = (extraPayload && extraPayload.convertMode) || 'AUTO';
    let detail = '';
    if (mode === 'GOLD_TO_HP' && player.gold >= 12) {
      player.gold -= 12;
      player.hp = Math.min(player.maxHp, player.hp + 22);
      detail = '消耗 12 金幣 ➔ 轉換為 +22 HP';
    } else if (mode === 'GOLD_TO_MP' && player.gold >= 12) {
      player.gold -= 12;
      player.mp = Math.min(player.maxMp, player.mp + 14);
      detail = '消耗 12 金幣 ➔ 轉換為 +14 MP';
    } else if (mode === 'HP_TO_GOLD' && player.hp > 15) {
      player.hp -= 12;
      player.gold += 18;
      detail = '消耗 12 HP ➔ 轉換為 +18 金幣';
    } else if (mode === 'HP_TO_MP' && player.hp > 15) {
      player.hp -= 12;
      player.mp = Math.min(player.maxMp, player.mp + 14);
      detail = '消耗 12 HP ➔ 轉換為 +14 MP';
    } else if (mode === 'MP_TO_HP' && player.mp >= 8) {
      player.mp -= 8;
      player.hp = Math.min(player.maxHp, player.hp + 20);
      detail = '消耗 8 MP ➔ 轉換為 +20 HP';
    } else if (mode === 'MP_TO_GOLD' && player.mp >= 8) {
      player.mp -= 8;
      player.gold += 16;
      detail = '消耗 8 MP ➔ 轉換為 +16 金幣';
    } else {
      // 智慧平衡轉換：將較充裕的資源轉換為當前最缺的資源
      if (player.hp <= player.maxHp * 0.45 && player.gold >= 10) {
        player.gold -= 10;
        player.hp = Math.min(player.maxHp, player.hp + 22);
        detail = '消耗 10 金幣 ➔ 緊急轉換為 +22 HP';
      } else if (player.mp <= 4 && player.gold >= 10) {
        player.gold -= 10;
        player.mp = Math.min(player.maxMp, player.mp + 14);
        detail = '消耗 10 金幣 ➔ 緊急轉換為 +14 MP';
      } else if (player.hp > 18) {
        player.hp -= 10;
        player.mp = Math.min(player.maxMp, player.mp + 8);
        player.gold += 12;
        detail = '消耗 10 HP ➔ 轉換為 +8 MP 與 +12 金幣';
      } else {
        player.gold += 15;
        player.mp = Math.min(player.maxMp, player.mp + 6);
        detail = '煉金增幅 ➔ 獲得 +15 金幣與 +6 MP';
      }
    }
    addBattleLog(room, `⚖️ ${player.name} 發動功能牌《等價轉換》：${detail}！`, 'combo');
    return true;
  }

  if (fType === 'FORCE_SELL') {
    if (!targetObj || targetObj.id === player.id) {
      targetObj = room.players.find(p => p.isAlive && p.id !== player.id);
    }
    if (!targetObj) {
      addBattleLog(room, `🏷️ ${player.name} 使用《強制販賣》，但場上沒有其他可交易的對象。`, 'info');
      return true;
    }
    if (player.hand.length === 0) {
      addBattleLog(room, `🏷️ ${player.name} 手中已無其他卡牌可進行強制販賣！`, 'info');
      return true;
    }
    // 出牌者可指定 sellCardUid，若未指定則優先挑出「純金幣卡」或售價最高的牌賣給對方
    let sellIdx = -1;
    if (extraPayload && extraPayload.sellCardUid) {
      sellIdx = player.hand.findIndex(c => c.uid === extraPayload.sellCardUid);
    }
    if (sellIdx === -1) {
      sellIdx = player.hand.findIndex(c => c.funcType === 'JUNK_COIN' || c.funcType === 'JUNK_COIN_HIGH');
    }
    if (sellIdx === -1) sellIdx = 0;

    const [soldCard] = player.hand.splice(sellIdx, 1);
    const price = soldCard.sellPrice || 10;
    const paidGold = Math.min(targetObj.gold, price);
    const shortFall = price - paidGold;
    targetObj.gold -= paidGold;
    player.gold += price;
    if (shortFall > 0) {
      targetObj.hp = Math.max(1, targetObj.hp - shortFall);
    }
    targetObj.hand.push(soldCard);
    const penaltyNote = shortFall > 0 ? `（對方金幣不足，以 ${shortFall} HP 抵扣！）` : '';
    addBattleLog(room, `🏷️💰 【強制販賣】${player.name} 將《${soldCard.name}》強賣給 ${targetObj.name}，強制收取 ${price} 金幣${penaltyNote}！`, 'miracle');
    return true;
  }

  if (fType === 'FORCE_BUY') {
    if (!targetObj || targetObj.id === player.id) {
      targetObj = room.players.find(p => p.isAlive && p.id !== player.id && p.hand.length > 0);
    }
    if (!targetObj || targetObj.hand.length === 0) {
      addBattleLog(room, `🛒 ${player.name} 使用《強制收購》，但目標手中沒有任何卡牌可買！`, 'info');
      return true;
    }
    // 隨機挑選目標手中 1 張牌強制買下（限制 1 張）
    const randIdx = Math.floor(Math.random() * targetObj.hand.length);
    const [boughtCard] = targetObj.hand.splice(randIdx, 1);
    const price = boughtCard.sellPrice || 8;
    const actualPay = Math.min(player.gold, price);
    player.gold -= actualPay;
    targetObj.gold += actualPay;
    player.hand.push(boughtCard);
    addBattleLog(room, `🛒💎 【強制收購】${player.name} 支付 ${actualPay} 金幣，從 ${targetObj.name} 手中隨機強買了《${boughtCard.name}》！`, 'miracle');
    return true;
  }

  if (fType === 'SWAP_HAND') {
    if (!targetObj || targetObj.id === player.id) {
      targetObj = room.players.find(p => p.isAlive && p.id !== player.id);
    }
    if (targetObj) {
      const pTake = player.hand.splice(0, Math.min(2, player.hand.length));
      const tTake = targetObj.hand.splice(0, Math.min(2, targetObj.hand.length));
      player.hand.push(...tTake);
      targetObj.hand.push(...pTake);
      addBattleLog(room, `🎲 【命運交換】${player.name} 與 ${targetObj.name} 隨機交換了 ${tTake.length} 張手牌！`, 'miracle');
    }
    return true;
  }
  return false;
}


// ==================== 金幣歸零負面狀態【財迷】判定與結算 ====================
function syncWealthCurseStatus(player) {
  if (!player) return;
  if (!Array.isArray(player.statusEffects)) player.statusEffects = [];
  const hasCurse = player.statusEffects.includes('財迷');
  if ((player.gold || 0) <= 0) {
    if (!hasCurse) {
      player.statusEffects.push('財迷');
    }
  } else if (hasCurse) {
    player.statusEffects = player.statusEffects.filter(s => s !== '財迷');
  }
}

function applyWealthCurseTurnDamage(room, player) {
  if (!player || !player.isAlive) return;
  syncWealthCurseStatus(player);
  if (player.statusEffects.includes('財迷')) {
    const loss = Math.max(1, Math.round((player.maxHp || 100) * 0.10));
    player.hp = Math.max(0, player.hp - loss);
    addBattleLog(room, `💸 【財迷發作】${player.name} 身無分文（金幣 0），每回合扣除 10% 最大生命（-${loss} HP）！`, 'damage');
    if (player.hp <= 0) {
      player.isAlive = false;
      if (typeof releasePlayerRelicsToPool === 'function') {
        releasePlayerRelicsToPool(room, player);
      }
    }
  }
}


// ==================== 第三階段（Phase 3）：黑市經濟、智能AI決策、Roguelike層數獎勵 ====================
function emitPhase3Sync(io, room) {
  if (!room || !Array.isArray(room.players)) return;
  if (!room.roguelikeWave) room.roguelikeWave = 1;
  room.players.forEach(p => {
    if (typeof syncWealthCurseStatus === 'function') syncWealthCurseStatus(p);
    if (p.socketId) {
      io.to(p.socketId).emit('phase3:syncState', {
        wave: room.roguelikeWave,
        me: {
          id: p.id,
          name: p.name,
          hp: p.hp,
          maxHp: p.maxHp,
          mp: p.mp,
          maxMp: p.maxMp,
          gold: p.gold,
          exp: p.exp,
          level: p.level,
          statusEffects: p.statusEffects || [],
          hand: p.hand || [],
          relics: p.relics || []
        },
        players: room.players.map(pl => ({
          id: pl.id,
          name: pl.name,
          hp: pl.hp,
          maxHp: pl.maxHp,
          mp: pl.mp,
          maxMp: pl.maxMp,
          gold: pl.gold,
          isAlive: pl.isAlive,
          isBot: !!pl.isBot,
          handCount: (pl.hand || []).length,
          statusEffects: pl.statusEffects || []
        }))
      });
    }
  });
  if (typeof broadcastRoom === 'function') {
    broadcastRoom(room);
  } else if (typeof emitRoomUpdate === 'function') {
    emitRoomUpdate(room);
  }
}

function runSmartBotEconomyAndPrep(room, bot) {
  if (!room || !bot || !bot.isAlive) return;
  if (typeof syncWealthCurseStatus === 'function') syncWealthCurseStatus(bot);

  // 1. 若 AI 金幣為 0 陷入【財迷】，優先變賣純金幣卡或最低階手牌解除財迷
  if ((bot.gold || 0) <= 0 && Array.isArray(bot.hand) && bot.hand.length > 1) {
    let sellIdx = bot.hand.findIndex(c => c.funcType === 'JUNK_COIN' || c.funcType === 'JUNK_COIN_HIGH');
    if (sellIdx === -1) {
      sellIdx = bot.hand.findIndex(c => c.rarity === 'N');
    }
    if (sellIdx !== -1) {
      const [sold] = bot.hand.splice(sellIdx, 1);
      const gain = sold.sellPrice || 5;
      bot.gold = (bot.gold || 0) + gain;
      syncWealthCurseStatus(bot);
      addBattleLog(room, `🤖💰 【AI 經濟決策】${bot.name} 變賣了《${sold.name}》獲得 ${gain} 金幣，成功解除【財迷】狀態！`, 'info');
    }
  }

  // 2. 若 AI 手握《強制販賣》且有純金幣卡，優先把純金幣卡強賣給金幣最多的對手
  const forceSellIdx = (bot.hand || []).findIndex(c => c.funcType === 'FORCE_SELL');
  const junkIdx = (bot.hand || []).findIndex(c => c.funcType === 'JUNK_COIN' || c.funcType === 'JUNK_COIN_HIGH');
  if (forceSellIdx !== -1 && junkIdx !== -1 && (bot.mp || 0) >= 5) {
    const target = room.players
      .filter(p => p.isAlive && p.id !== bot.id)
      .sort((a, b) => (b.gold || 0) - (a.gold || 0))[0];
    if (target) {
      const [fsCard] = bot.hand.splice(forceSellIdx, 1);
      bot.mp -= (fsCard.costMP || 5);
      const updatedJunkIdx = bot.hand.findIndex(c => c.funcType === 'JUNK_COIN' || c.funcType === 'JUNK_COIN_HIGH');
      if (updatedJunkIdx !== -1) {
        const [junkCard] = bot.hand.splice(updatedJunkIdx, 1);
        const price = junkCard.sellPrice || 18;
        const paid = Math.min(target.gold || 0, price);
        const shortFall = price - paid;
        target.gold = Math.max(0, (target.gold || 0) - paid);
        bot.gold = (bot.gold || 0) + price;
        if (shortFall > 0) target.hp = Math.max(1, target.hp - shortFall);
        target.hand.push(junkCard);
        syncWealthCurseStatus(bot);
        syncWealthCurseStatus(target);
        addBattleLog(room, `🤖🏷️ 【AI 強制販賣】${bot.name} 將《${junkCard.name}》強賣給 ${target.name}，收取 ${price} 金幣！`, 'miracle');
      }
    }
  }
}

function attachPhase3SocketHandlers(io, socket) {
  function findPlayerAndRoom() {
    if (typeof rooms === 'undefined') return {};
    const roomList = rooms instanceof Map ? Array.from(rooms.values()) : Object.values(rooms);
    for (const r of roomList) {
      if (!r || !Array.isArray(r.players)) continue;
      const p = r.players.find(pl => pl.socketId === socket.id || pl.id === socket.id);
      if (p) return { room: r, player: p };
    }
    return {};
  }

  // 請求最新玩家與層數狀態
  socket.on('phase3:requestSync', () => {
    const { room } = findPlayerAndRoom();
    if (room) emitPhase3Sync(io, room);
  });

  // 隨身變賣手牌換金（主動解除財迷）
  socket.on('phase3:sellHandCard', ({ cardUid }) => {
    const { room, player } = findPlayerAndRoom();
    if (!room || !player || !player.isAlive) return;
    const idx = (player.hand || []).findIndex(c => c.uid === cardUid);
    if (idx === -1) {
      socket.emit('errorMsg', '找不到指定的卡牌或該卡已不在手中');
      return;
    }
    const [soldCard] = player.hand.splice(idx, 1);
    const gain = soldCard.sellPrice || 5;
    const wasCursed = (player.statusEffects || []).includes('財迷');
    player.gold = (player.gold || 0) + gain;
    if (typeof syncWealthCurseStatus === 'function') syncWealthCurseStatus(player);
    const cureMsg = (wasCursed && !(player.statusEffects || []).includes('財迷')) ? '，並成功解除【💸 財迷】！' : '！';
    addBattleLog(room, `🏪💰 【隨身變賣】${player.name} 變賣了《${soldCard.name}》，獲得 ${gain} 金幣${cureMsg}`, 'heal');
    emitPhase3Sync(io, room);
  });

  // 黑市戰術補給（抽牌 / 秘藥 / 盾牌五屬性重鑄）
  socket.on('phase3:blackMarketAction', ({ action, cardUid, targetElement }) => {
    const { room, player } = findPlayerAndRoom();
    if (!room || !player || !player.isAlive) return;

    if (action === 'DRAW_CARD') {
      const cost = 12;
      if ((player.gold || 0) < cost) {
        socket.emit('errorMsg', '金幣不足 12G，無法進行黑市走私抽牌！');
        return;
      }
      player.gold -= cost;
      const newCards = drawCardsForRoom(room, 1, false);
      player.hand.push(...newCards);
      addBattleLog(room, `🏪🎴 【黑市抽牌】${player.name} 花費 12 金幣走私獲得《${newCards[0]?.name || '新卡牌'}》！`, 'info');
    } else if (action === 'BUY_ELIXIR') {
      const cost = 10;
      if ((player.gold || 0) < cost) {
        socket.emit('errorMsg', '金幣不足 10G，無法購買地下煉金秘藥！');
        return;
      }
      player.gold -= cost;
      player.hp = Math.min(player.maxHp, player.hp + 18);
      player.mp = Math.min(player.maxMp, player.mp + 8);
      addBattleLog(room, `🏪🧪 【黑市秘藥】${player.name} 花費 10 金幣飲用秘藥，恢復 +18 HP 與 +8 MP！`, 'heal');
    } else if (action === 'REFORGE_SHIELD') {
      const cost = 8;
      if ((player.gold || 0) < cost) {
        socket.emit('errorMsg', '金幣不足 8G，無法重鑄盾牌元素屬性！');
        return;
      }
      const shield = (player.hand || []).find(c => c.uid === cardUid && c.type === 'ARMOR');
      if (!shield) {
        socket.emit('errorMsg', '請選擇手中一張防禦盾牌進行重鑄！');
        return;
      }
      const elMap = {
        FIRE:    { code: 'FIRE',    label: '🔥火屬性', short: '🔥火' },
        ICE:     { code: 'ICE',     label: '❄️冰屬性', short: '❄️冰' },
        THUNDER: { code: 'THUNDER', label: '⚡雷屬性', short: '⚡雷' },
        POISON:  { code: 'POISON',  label: '☠️毒屬性', short: '☠️毒' },
        NONE:    { code: 'NONE',    label: '⚪無屬性', short: '⚪無' }
      };
      const picked = elMap[targetElement] || elMap.FIRE;
      player.gold -= cost;
      shield.element = picked.code;
      shield.shieldElementLabel = picked.label;
      const baseTitle = shield.baseName || shield.name.replace(/（.*?）$/, '');
      shield.name = `${baseTitle}（${picked.short}）`;
      addBattleLog(room, `🏪🔮 【元素重鑄】${player.name} 花費 8 金幣將防禦盾重鑄為《${shield.name}》！`, 'combo');
    }

    emitPhase3Sync(io, room);
  });

  // Roguelike 層數三選一獎勵並推進至下一層
  socket.on('phase3:claimWaveReward', ({ rewardType }) => {
    const { room, player } = findPlayerAndRoom();
    if (!room || !player || !player.isAlive) return;
    room.roguelikeWave = (room.roguelikeWave || 1) + 1;

    if (rewardType === 'MAX_HP') {
      player.maxHp += 30;
      player.hp = Math.min(player.maxHp, player.hp + 30);
      addBattleLog(room, `🏰❤️ 【深淵第 ${room.roguelikeWave} 層祝福】${player.name} 最大生命永久 +30 並回復 30 HP！`, 'heal');
    } else if (rewardType === 'MAX_MP_FULL') {
      player.maxMp += 12;
      player.mp = player.maxMp;
      addBattleLog(room, `🏰💧 【深淵第 ${room.roguelikeWave} 層祝福】${player.name} 最大魔力永久 +12 並回滿 100% MP！`, 'heal');
    } else if (rewardType === 'GOLD_AND_CARD') {
      player.gold = (player.gold || 0) + 25;
      const bonusCards = drawCardsForRoom(room, 2, true);
      player.hand.push(...bonusCards);
      addBattleLog(room, `🏰💰 【深淵第 ${room.roguelikeWave} 層戰利品】${player.name} 獲得 +25 金幣與 2 張高階補給卡！`, 'miracle');
    }

    // 強化場上存活的 AI / 野怪數值以匹配新層數
    const scaleMult = 1 + (room.roguelikeWave - 1) * 0.18;
    room.players.forEach(p => {
      if (p.isBot && p.isAlive) {
        p.maxHp = Math.round(p.maxHp * 1.18);
        p.hp = p.maxHp;
        p.mp = p.maxMp;
      }
    });
    if (room.pveBoss && room.pveBoss.hp > 0) {
      room.pveBoss.maxHp = Math.round(room.pveBoss.maxHp * scaleMult);
      room.pveBoss.hp = room.pveBoss.maxHp;
    }

    emitPhase3Sync(io, room);
  });
}




// ==================== AI 隨機不重複命名系統（全格式相容＋同房絕不重複） ====================
const UNIQUE_BOT_NAME_POOL = [
  '影刃・亞連', '星詠・莉雅', '赤焰・雷歐', '霜華・雪乃', '蒼穹・凱因', '秘法・艾琳',
  '銀狼・格雷', '聖盾・奧丁', '緋紅・克蕾兒', '雷鳴・索爾', '幽冥・卡爾', '晨曦・菲歐娜',
  '破曉・里昂', '翡翠・薇薇安', '黑曜・席爾瓦', '嵐風・洛基', '煉金・梅林', '星辰・露娜',
  '鐵壁・巴哈姆特', '疾風・隼人', '幻夢・愛麗絲', '熾天使・米迦勒', '深淵・阿撒茲勒', '龍騎士・齊格飛',
  '月影・夜斗', '炎帝・伊格尼斯', '冰霜・艾莎', '雷光・賽特', '劇毒・美杜莎', '聖光・貞德',
  '狂戰・貝奧武夫', '神射手・羅賓', '魔導・摩根', '暗殺者・哈桑', '劍聖・武藏', '賢者・所羅門',
  '蒼藍・蘭斯洛特', '赤紅・高文', '銀翼・特里斯坦', '紫電・莫德雷德', '黃金・吉爾伽美什', '星靈・阿斯特拉',
  '冥王・哈迪斯', '海皇・波塞頓', '戰神・阿瑞斯', '智慧・雅典娜', '太陽・阿波羅', '月神・阿耳忒彌斯',
  '蒼炎・里克', '銀月・賽琳娜', '風語者・希爾瓦', '星輝・諾亞', '暗影・澤拉斯', '圣裁・加百列'
];
const UNIQUE_BOT_NAME_SET = new Set(UNIQUE_BOT_NAME_POOL);

function isBotEntity(p) {
  if (!p || typeof p !== 'object') return false;
  // 若該 ID 為目前線上連線的真人 Socket，絕對不是 AI
  try {
    if (typeof io !== 'undefined' && io.sockets && io.sockets.sockets && io.sockets.sockets.has(p.id)) {
      return false;
    }
  } catch (e) {}
  if (p.isBot === true || p.isAI === true || p.bot === true) return true;
  const role = String(p.type || p.role || '').toUpperCase();
  if (role === 'AI' || role === 'BOT' || role === 'CPU' || role === 'NPC') return true;
  const idStr = String(p.id || p.playerId || '');
  if (/^(bot|ai|cpu|npc)[-_]/i.test(idStr)) return true;
  return false;
}

function generateUniqueBotName(room) {
  const usedNames = new Set(
    (room && Array.isArray(room.players))
      ? room.players.map(p => (p && p.name ? String(p.name).trim() : ''))
      : []
  );
  const candidates = UNIQUE_BOT_NAME_POOL.filter(n => !usedNames.has(n));
  if (candidates.length > 0) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  let suffix = 1;
  while (true) {
    const base = UNIQUE_BOT_NAME_POOL[Math.floor(Math.random() * UNIQUE_BOT_NAME_POOL.length)];
    const candidate = `${base}#${suffix}`;
    if (!usedNames.has(candidate)) return candidate;
    suffix++;
  }
}

function ensureRoomBotNamesUnique(room) {
  if (!room || !Array.isArray(room.players)) return;
  const used = new Set();

  // 第一輪：優先鎖定所有真人玩家的名稱，絕不修改
  room.players.forEach(p => {
    if (p && !isBotEntity(p) && p.name) {
      used.add(String(p.name).trim());
    }
  });

  // 第二輪：僅針對明確標記為 AI 的角色分配不重複奇幻名稱
  room.players.forEach(p => {
    if (!p || !isBotEntity(p)) return;
    const curName = String(p.name || '').trim();
    const basePart = curName.replace(/#\d+$/, '');
    const alreadyValidAndUnique = curName && UNIQUE_BOT_NAME_SET.has(basePart) && !used.has(curName);
    if (!alreadyValidAndUnique) {
      const tempRoom = { players: Array.from(used).map(name => ({ name })) };
      p.name = generateUniqueBotName(tempRoom);
    }
    used.add(p.name);
  });
}


// ==================== 戰鬥與結算節奏控制器（放緩過快結算） ====================
const FIXED_COMBAT_PACE_MULT = 1.65;
function getCombatPaceDelay(baseMs) {
  const num = Number(baseMs) || 850;
  return Math.max(1400, Math.round(num * FIXED_COMBAT_PACE_MULT));
}


// ==================== 結構化戰況對象解析器 ====================
function buildStructuredCallout(room, rawMsg) {
  const clean = String(rawMsg || '').replace(/\s+/g, ' ').trim();
  if (!clean || clean.length < 4) return null;
  if (clean.includes('加入房間') || clean.includes('準備就緒') || clean.includes('連線成功')) return null;

  const players = (room && Array.isArray(room.players)) ? room.players : [];
  // 依名稱長度由長到短排序，避免短名字誤匹配長名字的子字串
  const sortedNames = players
    .map(p => (p && p.name ? String(p.name).trim() : ''))
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  // 找出訊息中出現的所有玩家名稱與位置
  const mentions = [];
  sortedNames.forEach(name => {
    let idx = clean.indexOf(name);
    while (idx !== -1) {
      const overlaps = mentions.some(m => idx >= m.start && idx < m.end);
      if (!overlaps) {
        mentions.push({ name, start: idx, end: idx + name.length });
      }
      idx = clean.indexOf(name, idx + name.length);
    }
  });
  mentions.sort((a, b) => a.start - b.start);

  const cardMatch = clean.match(/《([^》]+)》/);
  const tagMatch = clean.match(/【([^】]+)】/);
  const cardName = cardMatch ? cardMatch[1] : (tagMatch ? tagMatch[1] : '戰術行動');

  let actor = mentions[0] ? mentions[0].name : '';
  let target = '';
  let outcome = '';
  let kind = 'damage';

  // 處理反向句型：「A 受到來自 B 的攻擊 / 傷害」
  if (clean.includes('受到來自') && mentions.length >= 2) {
    target = mentions[0].name;
    actor = mentions[1].name;
  } else if (mentions.length >= 2) {
    actor = mentions[0].name;
    target = mentions[1].name;
  } else if (mentions.length === 1) {
    actor = mentions[0].name;
    if (clean.includes('全體敵人') || clean.includes('全敵') || clean.includes('所有對手')) {
      target = '全體敵人';
    } else if (clean.includes('全隊') || clean.includes('我方全體')) {
      target = '我方全體';
    } else {
      // 若只有一位玩家名稱但語句含攻擊動詞，嘗試抓取動詞後的目標詞
      const afterAct = clean.slice(mentions[0].end);
      const tMatch = afterAct.match(/(?:對|向|朝|攻擊|命中|鎖定|強賣給|➔|->)\s*([^\s，,！!（(《》]+)/);
      if (tMatch && tMatch[1] && !tMatch[1].startsWith('《')) {
        target = tMatch[1];
      } else {
        target = actor;
      }
    }
  }

  // 解析結果數值與類型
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
  } else {
    outcome = clean.replace(/【[^】]+】/g, '').slice(0, 28);
  }

  if (!actor || !outcome) return null;
  return { actor, target: target || actor, cardName, outcome, kind, rawText: clean };
}

function emitStructuredBattleCallout(io, room, rawMsg) {
  if (!io || !room || !Array.isArray(room.players)) return;
  const payload = buildStructuredCallout(room, rawMsg);
  if (!payload) return;
  room.players.forEach(p => {
    const sid = p.socketId || p.id;
    if (sid && io.sockets && io.sockets.sockets && io.sockets.sockets.has(sid)) {
      io.to(sid).emit('combat:callout', payload);
    }
  });
}

function addBattleLog(room, message, category = 'info') {
  try { if (typeof io !== 'undefined') emitStructuredBattleCallout(io, room, message); } catch (e) {}
  room.battleLogs.unshift({
    id: Date.now() + Math.random(),
    round: room.round || 1,
    time: new Date().toLocaleTimeString('zh-TW', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    message,
    category
  });
  if (room.battleLogs.length > 150) room.battleLogs.pop();
}

function checkVictory(room) {
  const alivePlayers = room.players.filter(p => p.isAlive);
  if (alivePlayers.length <= 1) {
    room.status = 'ENDED';
    const winner = alivePlayers[0];
    addBattleLog(room, `🏆 勝利者：${winner ? winner.name : '平手'}`, 'victory');
    broadcastGameState(room, 'gameEnded', { winnerName: winner ? winner.name : '平手' });
    return true;
  }

  if (room.settings.mode === 'TEAM') {
    const aliveTeams = new Set(alivePlayers.map(p => p.team));
    if (aliveTeams.size <= 1) {
      room.status = 'ENDED';
      const winTeam = Array.from(aliveTeams)[0];
      const teamLabel = winTeam === 'RED' ? '🔴 赤紅隊' : winTeam === 'BLUE' ? '🔵 蒼藍隊' : '🟢 翡翠隊';
      addBattleLog(room, `🏆 ${teamLabel} 獲勝！`, 'victory');
      broadcastGameState(room, 'gameEnded', { winnerName: teamLabel });
      return true;
    }
  }
  return false;
}

function triggerPveRewardRound(room) {
  const wave = Math.max(1, Math.floor(room.round / (Number(room.settings.pveInterval) || 10)));
  const scaleFactor = 1 + (wave - 1) * 0.45 + (room.round * 0.02);

  addBattleLog(room, `👹 第 ${wave} 波野怪關卡降臨！(聖遺物刷新率 25%)`, 'pve');

  room.players.forEach(p => {
    if (p.isAlive && !p.pveEncounter) {
      const tpl = PVE_BOSSES[Math.floor(Math.random() * PVE_BOSSES.length)];
      const scaledHp = Math.round(tpl.baseHp * scaleFactor);
      const scaledAtk = Math.round(tpl.baseAtk * (1 + (wave - 1) * 0.25));
      const scaledExp = Math.round(tpl.baseExp * (1 + (wave - 1) * 0.35));

      p.pveEncounter = {
        boss: { ...tpl, hp: scaledHp, atk: scaledAtk, expReward: scaledExp },
        currentHp: scaledHp,
        maxHp: scaledHp,
        turnsLeft: tpl.timeLimitTurns
      };
    }
  });
}

function advanceTurn(room) {
  if (checkVictory(room)) return;

  room.pendingAttack = null;
  room.phase = 'ACTION';

  let nextIdx = room.turnIndex;
  let loops = 0;
  let roundIncremented = false;
  do {
    nextIdx = (nextIdx + 1) % room.players.length;
    if (nextIdx === 0) {
      room.round += 1;
      roundIncremented = true;
    }
    loops++;
  } while (!room.players[nextIdx].isAlive && loops <= room.players.length);

  room.turnIndex = nextIdx;
  const activePlayer = room.players[room.turnIndex];

  const pveInterval = Number(room.settings.pveInterval) || 10;
  if (roundIncremented && room.round > 1 && (room.round - 1) % pveInterval === 0) {
    triggerPveRewardRound(room);
  }

  const mpRegen = 3 + getRelicBonus(activePlayer, 'MP_REGEN');
  activePlayer.mp = Math.min(activePlayer.maxMp, activePlayer.mp + mpRegen);

  if (activePlayer.hand.length < 9) {
    activePlayer.hand.push(...drawCardsForRoom(room, 1, Boolean(activePlayer.pveEncounter)));
  }

  const god = activePlayer.guardian;
  if (god && god.triggerType === 'ON_TURN_START' && Math.random() < god.chance) {
    if (god.id === 'GREED') {
      activePlayer.gold += 2;
      grantExp(room, activePlayer, 8);
      addBattleLog(room, `🪙 貪婪之神：${activePlayer.name} +2金幣/+8EXP`, 'god');
    } else if (god.id === 'SLOTH') {
      activePlayer.hp = Math.min(activePlayer.maxHp, activePlayer.hp + 2);
      activePlayer.mp = Math.min(activePlayer.maxMp, activePlayer.mp + 1);
      addBattleLog(room, `💤 怠惰之神：${activePlayer.name} +2HP/+1MP`, 'god');
    }
  }

  if (activePlayer.statusEffects.includes('BURN')) {
    activePlayer.hp = Math.max(0, activePlayer.hp - 3);
    addBattleLog(room, `🔥 ${activePlayer.name} 灼燒 -3 HP`, 'damage');
  }
  if (activePlayer.statusEffects.includes('POISON')) {
    activePlayer.hp = Math.max(0, activePlayer.hp - 4);
    addBattleLog(room, `☠️ ${activePlayer.name} 劇毒 -4 HP`, 'damage');
  }

  if (activePlayer.hp <= 0) {
    activePlayer.isAlive = false;
    addBattleLog(room, `💀 ${activePlayer.name} 陣亡！`, 'kill');
    releasePlayerRelicsToPool(room, activePlayer);
    return advanceTurn(room);
  }

  const freezeIdx = activePlayer.statusEffects.indexOf('FREEZE');
  if (freezeIdx !== -1) {
    activePlayer.statusEffects.splice(freezeIdx, 1);
    addBattleLog(room, `❄️ ${activePlayer.name} 凍結跳過回合`, 'status');
    broadcastGameState(room);
    setTimeout(() => advanceTurn(room), getCombatPaceDelay(1300));
    return;
  }

  addBattleLog(room, `▶ 輪到 ${activePlayer.name} (Lv.${activePlayer.level})`, 'turn');
  broadcastGameState(room);

  if (activePlayer.isAI) {
    setTimeout(() => executeAITurn(room, activePlayer), 1300);
  }
}

function handlePveAttack(room, player, combo) {
  const pve = player.pveEncounter;
  if (!pve) return;

  pve.currentHp = Math.max(0, pve.currentHp - combo.totalPower);
  pve.turnsLeft -= 1;

  if (pve.currentHp <= 0) {
    player.pveEncounter = null;
    player.hp = Math.min(player.maxHp, player.hp + 15);
    player.gold += 10;
    player.hand.push(...drawCardsForRoom(room, 1, true));
    addBattleLog(room, `🎉 ${player.name} 擊殺野怪《${pve.boss.name}》(+${pve.boss.expReward} EXP)`, 'pve');
    grantExp(room, player, pve.boss.expReward);
  } else if (pve.turnsLeft <= 0) {
    player.pveEncounter = null;
    addBattleLog(room, `⏳ ${player.name} 野怪挑戰超時撤離`, 'pve');
  } else {
    const bossDmg = Math.max(1, pve.boss.atk - getRelicBonus(player, 'DMG_REDUCE'));
    player.hp = Math.max(0, player.hp - bossDmg);
    grantExp(room, player, Math.round(combo.totalPower * 1.2), '攻擊野怪');
    addBattleLog(room, `👹 ${player.name} 傷野怪 -${combo.totalPower} (被反擊 -${bossDmg})`, 'pve');
    if (player.hp <= 0) {
      player.isAlive = false;
      addBattleLog(room, `💀 ${player.name} 死於野怪反擊！`, 'kill');
      releasePlayerRelicsToPool(room, player);
    }
  }

  advanceTurn(room);
}

function resolveCombat(room, defenseCards = []) {
  const pending = room.pendingAttack;
  if (!pending) return;

  const attacker = room.players.find(p => p.id === pending.attackerId);
  const defender = room.players.find(p => p.id === pending.targetId);
  const combo = pending.combo;

  if (!attacker || !defender) return advanceTurn(room);

  let incomingDmg = combo.totalPower;
  let blockedDmg = 0;
  let reflectedDmg = 0;
  let dodged = false;
  let immune = false;

  const isUnblockable = combo.effects.includes('UNBLOCKABLE');
  const isPierce = combo.effects.includes('PIERCE');
  const armorRelicBonus = getRelicBonus(defender, 'ARMOR_BONUS');

  defenseCards.forEach(card => {
    if (card.costMP) defender.mp = Math.max(0, defender.mp - card.costMP);

    if (card.defEffect === 'DODGE' && !isUnblockable) {
      if (Math.random() < (card.procChance || 0.5)) dodged = true;
    } else if (card.defEffect === 'IMMUNE_FIRE' && combo.element === 'FIRE') {
      immune = true;
    } else if (card.defEffect === 'IMMUNE_ICE' && combo.element === 'ICE') {
      immune = true;
    } else if (card.defEffect === 'REFLECT') {
      blockedDmg += (card.power + armorRelicBonus);
      const remain = Math.max(0, incomingDmg - blockedDmg);
      reflectedDmg += remain;
      incomingDmg = 0;
    } else {
      let blockVal = (card.power || 0) + armorRelicBonus;
      if (isPierce) blockVal = Math.floor(blockVal * (1 - (mainCard.pierceRatio || 0.5)));
      blockedDmg += blockVal;
    }
  });

  if (defender.guardian?.id === 'LUST' && Math.random() < defender.guardian.chance) {
    blockedDmg += 2;
    addBattleLog(room, `💜 色慾之神：${defender.name} 減傷 2 點`, 'god');
  }

  blockedDmg += getRelicBonus(defender, 'DMG_REDUCE');

  const defUids = new Set(defenseCards.map(c => c.uid));
  defender.hand = defender.hand.filter(c => !defUids.has(c.uid));

  let finalDamage = 0;
  if (dodged) {
    addBattleLog(room, `💨 ${defender.name} 完全閃避了 ${attacker.name} 的攻擊！`, 'defense');
  } else if (immune) {
    addBattleLog(room, `🛡️ ${defender.name} 屬性免疫完全吸收傷害！`, 'defense');
  } else if (reflectedDmg > 0) {
    attacker.hp = Math.max(0, attacker.hp - reflectedDmg);
    addBattleLog(room, `🪞 ${defender.name} 反彈 -${reflectedDmg} HP 給 ${attacker.name}`, 'reflect');
  } else {
    finalDamage = Math.max(0, incomingDmg - blockedDmg);
    if (combo.effects.includes('BLEED')) finalDamage += 3;
    defender.hp = Math.max(0, defender.hp - finalDamage);

    if (finalDamage > 0) {
      grantExp(room, attacker, Math.max(8, Math.round(finalDamage * 1.4)), '命中');
    }

    const vampFlat = getRelicBonus(attacker, 'VAMP_FLAT');
    if (vampFlat > 0 && finalDamage > 0) {
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + vampFlat);
    }

    if (attacker.guardian?.id === 'GLUTTONY' && finalDamage > 0 && Math.random() < attacker.guardian.chance) {
      const gluttonyHeal = Math.min(3, Math.max(1, Math.ceil(finalDamage * 0.15)));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + gluttonyHeal);
      addBattleLog(room, `🍖 暴食之神：${attacker.name} 吸血 +${gluttonyHeal} HP`, 'god');
    }

    if (combo.effects.includes('LIFESTEAL') && finalDamage > 0) {
      const healAmt = Math.ceil(finalDamage * 0.4);
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + healAmt);
    }

    if (finalDamage > 0) {
      if (combo.effects.includes('BURN') && !defender.statusEffects.includes('BURN')) defender.statusEffects.push('BURN');
      if (combo.effects.includes('POISON') && !defender.statusEffects.includes('POISON')) defender.statusEffects.push('POISON');
      if (combo.effects.includes('FREEZE') && Math.random() < 0.4 && !defender.statusEffects.includes('FREEZE')) defender.statusEffects.push('FREEZE');
    }

    addBattleLog(room, `${attacker.name} 💥 ${defender.name} (-${finalDamage} HP)`, finalDamage > 0 ? 'damage' : 'defense');
  }

  [attacker, defender].forEach(p => {
    if (p.hp <= 0 && p.isAlive) {
      p.isAlive = false;
      addBattleLog(room, `💀 ${p.name} 陣亡！`, 'kill');
      releasePlayerRelicsToPool(room, p);
      if (p.id === defender.id && attacker.isAlive) {
        grantExp(room, attacker, 60, '擊殺');
      }
    }
  });

  broadcastGameState(room, 'combatResolved', {
    attackerId: attacker.id,
    targetId: defender.id,
    finalDamage,
    reflectedDmg,
    dodged
  });

  setTimeout(() => advanceTurn(room), getCombatPaceDelay(1500));
}

function executeAITurn(room, aiPlayer) {
  if (room.status !== 'PLAYING' || !aiPlayer.isAlive) return;

  const relicCard = aiPlayer.hand.find(c => c.isRelicCard && c.costMP <= aiPlayer.mp);
  if (relicCard) {
    return handlePlayCards(room, aiPlayer, [relicCard.uid], aiPlayer.id);
  }

  const expCard = aiPlayer.hand.find(c => c.type === 'EXP' && c.costMP <= aiPlayer.mp);
  if (expCard) {
    return handlePlayCards(room, aiPlayer, [expCard.uid], aiPlayer.id);
  }

  const targetId = aiPlayer.pveEncounter ? 'PVE_BOSS' : null;
  const enemies = room.players.filter(p =>
    p.isAlive && p.id !== aiPlayer.id && (room.settings.mode === 'FFA' || p.team !== aiPlayer.team)
  );
  if (!targetId && enemies.length === 0) return advanceTurn(room);

  const chosenTargetId = targetId || (aiPlayer.aiDifficulty === 'hard'
    ? enemies.sort((a, b) => a.hp - b.hp)[0].id
    : enemies[Math.floor(Math.random() * enemies.length)].id);

  const mainAttacks = aiPlayer.hand
    .filter(c => (c.type === 'WEAPON' || c.type === 'MAGIC') && c.costMP <= aiPlayer.mp)
    .sort((a, b) => b.power - a.power);

  if (mainAttacks.length > 0) {
    const chosenMain = mainAttacks[0];
    let remainMP = aiPlayer.mp - chosenMain.costMP;
    const comboUids = [chosenMain.uid];

    const stackCards = aiPlayer.hand
      .filter(c => c.type === 'STACK' && c.uid !== chosenMain.uid)
      .sort((a, b) => (b.mult || 1) - (a.mult || 1));

    for (const sc of stackCards) {
      if (sc.costMP <= remainMP && comboUids.length < 3) {
        comboUids.push(sc.uid);
        remainMP -= sc.costMP;
      }
    }
    return handlePlayCards(room, aiPlayer, comboUids, chosenTargetId);
  }

  aiPlayer.mp = Math.min(aiPlayer.maxMp, aiPlayer.mp + 6);
  aiPlayer.hand = drawCardsForRoom(room, 7, Boolean(aiPlayer.pveEncounter));
  addBattleLog(room, `🧘 ${aiPlayer.name} 冥想 (+6 MP 並重抽)`, 'info');
  advanceTurn(room);
}

function executeAIDefense(room, aiDefender) {
  const armors = aiDefender.hand.filter(c => c.type === 'ARMOR' && c.costMP <= aiDefender.mp);
  const chosenDef = [];
  let remainMP = aiDefender.mp;

  const specialDef = armors.find(c => c.defEffect === 'REFLECT' || c.defEffect === 'DODGE');
  if (specialDef) {
    chosenDef.push(specialDef);
  } else {
    for (const a of armors) {
      if (a.costMP <= remainMP && chosenDef.length < 2) {
        chosenDef.push(a);
        remainMP -= a.costMP;
      }
    }
  }
  resolveCombat(room, chosenDef);
}

function handlePlayCards(room, player, cardUids, targetId) {
  const selectedCards = cardUids.map(uid => player.hand.find(c => c.uid === uid)).filter(Boolean);
  if (selectedCards.length === 0) return;

  const mainCard = selectedCards[0];
  const targetObj = targetId === 'PVE_BOSS' ? null : room.players.find(p => p.id === targetId);
  const combo = calculateAttackCombo(player, targetObj, selectedCards, room);

  if (combo.totalMP > player.mp) {
    if (!player.isAI) io.to(player.id).emit('errorMsg', `魔力不足！需要 ${combo.totalMP} MP，目前僅有 ${player.mp} MP。`);
    return;
  }

  player.mp -= combo.totalMP;
  const usedSet = new Set(cardUids);
  player.hand = player.hand.filter(c => !usedSet.has(c.uid));

  const refillCount = Math.min(selectedCards.length, 7 - player.hand.length);
  if (refillCount > 0) {
    player.hand.push(...drawCardsForRoom(room, refillCount, Boolean(player.pveEncounter)));
  }

  if (mainCard.isRelicCard || mainCard.type === 'RELIC') {
    player.relics.push(mainCard);
    if (mainCard.effectType === 'MAX_HP') {
      player.maxHp += mainCard.value;
      player.hp = Math.min(player.maxHp, player.hp + mainCard.value);
    }
    addBattleLog(room, `🏺 ${player.name} 裝備唯一聖遺物《${mainCard.name}》`, 'relic');
    return advanceTurn(room);
  }

  if (mainCard.type === 'EXP') {
    const relicBonus = (player.relics || []).filter(r => r.effectType === 'EXP_BONUS').reduce((s, r) => s + r.value, 0);
    const totalExp = (mainCard.power || 50) + relicBonus;
    player.exp += totalExp;
    let levelUps = 0;
    while (player.exp >= player.nextLevelExp) {
      player.exp -= player.nextLevelExp;
      player.level += 1;
      player.maxHp += 5;
      player.hp = Math.min(player.maxHp, player.hp + 8);
      player.maxMp += 2;
      player.mp = Math.min(player.maxMp, player.mp + 4);
      player.nextLevelExp = Math.round(player.nextLevelExp * 1.25);
      levelUps++;
    }

    let extraNotes = [];
    if (mainCard.rarity === 'R') {
      player.mp = Math.min(player.maxMp, player.mp + 1);
      extraNotes.push('+1 MP');
    } else if (mainCard.rarity === 'SR') {
      player.mp = Math.min(player.maxMp, player.mp + 3);
      player.hand.push(...drawCardsForRoom(room, 1, Boolean(player.pveEncounter)));
      extraNotes.push('【知識共鳴】抽1牌 +3 MP');
    } else if (mainCard.rarity === 'SSR') {
      player.hp = Math.min(player.maxHp, player.hp + 10);
      player.mp = Math.min(player.maxMp, player.mp + 5);
      player.hand.push(...drawCardsForRoom(room, 2, Boolean(player.pveEncounter)));
      extraNotes.push('【賢者頓悟】抽2牌 +10 HP +5 MP');
    }

    const lvMsg = levelUps > 0 ? `（⬆️ 連升 ${levelUps} 級至 Lv.${player.level}！）` : '';
    const extraMsg = extraNotes.length > 0 ? `｜${extraNotes.join('、')}` : '';
    const logMsg = `📘✨ ${player.name} 使用《${mainCard.name}》獲得 +${totalExp} 經驗值${lvMsg}${extraMsg}`;
    addBattleLog(room, logMsg, 'combo');
    io.to(room.code).emit('expTriggered', {
      casterName: player.name,
      cardName: mainCard.name,
      rarity: mainCard.rarity,
      expGained: totalExp,
      levelUps,
      summaryText: logMsg
    });
    return advanceTurn(room);
  }

  if (player.pveEncounter && (targetId === 'PVE_BOSS' || mainCard.type === 'WEAPON' || mainCard.type === 'MAGIC')) {
    return handlePveAttack(room, player, combo);
  }

  if (mainCard.type === 'HEAL') {
    if (mainCard.healType === 'MP') {
      if (mainCard.rarity === 'SSR') {
        player.maxMp += 10;
        player.mp = player.maxMp;
        player.freeNextCast = true;
        const highPool = CARDS_DB.filter(c => c.rarity === 'SR' || c.rarity === 'SSR');
        player.hand = player.hand.map(c => {
          if (c.rarity === 'N' || c.rarity === 'R') {
            const upg = highPool[Math.floor(Math.random() * highPool.length)];
            return { ...upg, uid: `${upg.id}_${Date.now()}_evo${Math.random().toString(36).slice(2,5)}` };
          }
          return c;
        });
        addBattleLog(room, `💎✨ ${player.name} 發動《${mainCard.name}》！MP上限+10並補滿、所有低階手牌進化為紫/金卡、下張牌 0 耗魔！`, 'combo');
      } else if (mainCard.rarity === 'SR') {
        player.mp = Math.min(player.maxMp, player.mp + mainCard.power);
        player.hand.push(...drawCardsForRoom(room, 1, Boolean(player.pveEncounter)));
        addBattleLog(room, `💧 ${player.name} 使用《${mainCard.name}》恢復 +${mainCard.power} MP 並抽 1 張牌！`, 'heal');
      } else {
        player.mp = Math.min(player.maxMp, player.mp + mainCard.power);
        addBattleLog(room, `💧 ${player.name} 使用《${mainCard.name}》恢復 +${mainCard.power} MP`, 'heal');
      }
    } else if (mainCard.healType === 'GP_DRAW') {
      player.gold += mainCard.power;
      const drawCnt = mainCard.rarity === 'SSR' ? 3 : 2;
      const newCards = drawCardsForRoom(room, drawCnt, mainCard.rarity === 'SSR' ? true : Boolean(player.pveEncounter));
      if (mainCard.rarity === 'SSR' && !newCards.some(c => c.rarity === 'SSR')) {
        const ssrPool = CARDS_DB.filter(c => c.rarity === 'SSR');
        const pick = ssrPool[Math.floor(Math.random() * ssrPool.length)];
        newCards[0] = { ...pick, uid: `${pick.id}_${Date.now()}_ssr` };
      } else if (mainCard.rarity === 'SR' && !newCards.some(c => c.rarity === 'SR' || c.rarity === 'SSR')) {
        const highPool = CARDS_DB.filter(c => c.rarity === 'SR' || c.rarity === 'SSR');
        const pick = highPool[Math.floor(Math.random() * highPool.length)];
        newCards[0] = { ...pick, uid: `${pick.id}_${Date.now()}_sr` };
      }
      player.hand.push(...newCards);
      addBattleLog(room, `👑 ${player.name} 開啟《${mainCard.name}》獲得 +${mainCard.power} 金幣並抽 ${drawCnt} 張高階牌！`, 'heal');
    } else if (mainCard.healType === 'HP_CLEANSE') {
      player.statusEffects = [];
      if (mainCard.rarity === 'SSR') {
        player.hp = player.maxHp;
        room.players.forEach(p => {
          if (p.isAlive && p.id !== player.id && (room.settings.mode === 'FFA' || p.team !== player.team)) {
            p.hp = Math.max(0, p.hp - 28);
            if (!p.statusEffects.includes('BURN')) p.statusEffects.push('BURN');
            if (p.hp <= 0) { p.isAlive = false; releasePlayerRelicsToPool(room, p); }
          }
        });
        addBattleLog(room, `✝️🔥 ${player.name} 發動《${mainCard.name}》回滿 100% HP 並淨化，天罰聖光對全體敵人造成 28 點真傷＋灼燒！`, 'damage');
      } else if (mainCard.rarity === 'SR') {
        player.hp = Math.min(player.maxHp, player.hp + mainCard.power);
        player.mp = Math.min(player.maxMp, player.mp + 4);
        addBattleLog(room, `✨ ${player.name} 使用《${mainCard.name}》回 +${mainCard.power} HP、淨化異常並 +4 MP！`, 'heal');
      } else {
        player.hp = Math.min(player.maxHp, player.hp + mainCard.power);
        addBattleLog(room, `✨ ${player.name} 使用《${mainCard.name}》回 +${mainCard.power} HP 並清除異常狀態`, 'heal');
      }
    } else {
      if (mainCard.rarity === 'SSR') {
        player.maxHp += 30;
        player.hp = player.maxHp;
        if (!player.statusEffects.includes('PHOENIX_REVIVE')) player.statusEffects.push('PHOENIX_REVIVE');
        addBattleLog(room, `💖🔥 ${player.name} 發動《${mainCard.name}》神格重鑄！最大HP+30、回滿 100% 生命並獲得【不死涅槃】免死復活護佑！`, 'heal');
      } else if (mainCard.rarity === 'SR') {
        const before = player.hp;
        player.hp = Math.min(player.maxHp, player.hp + mainCard.power);
        const overflow = Math.max(0, (before + mainCard.power) - player.maxHp);
        if (overflow > 0) {
          player.mp = Math.min(player.maxMp, player.mp + 5);
          player.exp += 50;
          addBattleLog(room, `💚 ${player.name} 使用《${mainCard.name}》回滿 HP，溢出治療轉為 +5 MP 與 +50 經驗！`, 'heal');
        } else {
          addBattleLog(room, `💚 ${player.name} 使用《${mainCard.name}》恢復 +${mainCard.power} HP`, 'heal');
        }
      } else {
        player.hp = Math.min(player.maxHp, player.hp + mainCard.power);
        addBattleLog(room, `💚 ${player.name} 使用《${mainCard.name}》恢復 +${mainCard.power} HP`, 'heal');
      }
    }
    return advanceTurn(room);
  }

  if (mainCard.type === 'MIRACLE') {
    let summaryText = '';
    if (mainCard.miracleType === 'REROLL_HAND') {
      const freshCards = drawCardsForRoom(room, 8, Boolean(player.pveEncounter));
      const ssrPool = CARDS_DB.filter(c => c.rarity === 'SSR');
      for (let k = 0; k < 3 && k < freshCards.length; k++) {
        if (freshCards[k].rarity !== 'SSR') {
          const pick = ssrPool[Math.floor(Math.random() * ssrPool.length)];
          freshCards[k] = { ...pick, uid: `${pick.id}_${Date.now()}_m${k}` };
        }
      }
      player.hand = freshCards;
      player.mp = Math.min(player.maxMp, player.mp + 12);
      summaryText = `🔮 ${player.name} 發動【神級重抽奇蹟】：重抽 8 張手牌（保底 3 張金卡 SSR）並回復 +12 MP！`;
      addBattleLog(room, summaryText, 'miracle');
    } else if (mainCard.miracleType === 'STEAL_GP_CARD') {
      if (targetObj) {
        const stolenGold = Math.min(targetObj.gold, 30);
        targetObj.gold -= stolenGold;
        player.gold += stolenGold;
        const stolenMp = Math.min(targetObj.mp, 8);
        targetObj.mp -= stolenMp;
        player.mp = Math.min(player.maxMp, player.mp + stolenMp);
        const rankMap = { SSR: 4, SR: 3, R: 2, N: 1 };
        targetObj.hand.sort((a, b) => (rankMap[b.rarity] || 1) - (rankMap[a.rarity] || 1));
        const stolenCards = targetObj.hand.splice(0, 3);
        player.hand.push(...stolenCards);
        const stolenNames = stolenCards.map(c => `《${c.name}》`);
        summaryText = `🎩 ${player.name} 發動【神級掠奪奇蹟】：奪走 ${targetObj.name} ${stolenGold} 金幣、${stolenMp} MP 與最高階手牌 ${stolenNames.join('、') || '無'}！`;
        addBattleLog(room, summaryText, 'miracle');
      }
    } else if (mainCard.miracleType === 'CURSE_ALL') {
      room.players.forEach(p => {
        if (p.isAlive && p.id !== player.id && (room.settings.mode === 'FFA' || p.team !== player.team)) {
          p.hp = Math.max(0, p.hp - 28);
          ['POISON', 'BURN', 'FREEZE'].forEach(st => {
            if (!p.statusEffects.includes(st)) p.statusEffects.push(st);
          });
          const destroyCnt = Math.max(3, Math.ceil(p.hand.length / 2));
          for (let d = 0; d < destroyCnt && p.hand.length > 0; d++) {
            p.hand.splice(Math.floor(Math.random() * p.hand.length), 1);
          }
          if (p.hp <= 0) {
            p.isAlive = false;
            releasePlayerRelicsToPool(room, p);
          }
        }
      });
      summaryText = `🌋💀 ${player.name} 發動【末日天災奇蹟】：全體敵方 -28 真傷、陷入「劇毒＋業火＋凍結」三重異常並銷毀半數手牌！`;
      addBattleLog(room, summaryText, 'damage');
    } else {
      const ssrPool = CARDS_DB.filter(c => c.rarity === 'SSR');
      room.players.forEach(p => {
        if (p.isAlive && (p.id === player.id || (room.settings.mode === 'TEAM' && p.team === player.team))) {
          const overflow = Math.max(0, (p.hp + 40) - p.maxHp);
          if (overflow > 0) p.maxHp += overflow;
          p.hp = Math.min(p.maxHp, p.hp + 40);
          p.mp = p.maxMp;
          p.statusEffects = [];
          p.exp += 200;
          const gift = ssrPool[Math.floor(Math.random() * ssrPool.length)];
          p.hand.push({ ...gift, uid: `${gift.id}_${Date.now()}_bless` });
        }
      });
      const scopeLabel = room.settings.mode === 'TEAM' ? '全隊友共享' : '單人獨享（絕不增益敵方）';
      summaryText = `🌟 ${player.name} 發動【神恩奇蹟（${scopeLabel}）】：回滿 100% MP、+40 HP（溢出轉上限）、淨化異常、+200 經驗並獲贈 1 張金卡！`;
      addBattleLog(room, summaryText, 'heal');
    }
    io.to(room.code).emit('miracleTriggered', {
      casterName: player.name,
      cardName: mainCard.name,
      miracleType: mainCard.miracleType,
      summaryText
    });
    return advanceTurn(room);
  }

  if (!targetObj || !targetObj.isAlive) return;

  const stackNames = selectedCards.map(c => `《${c.name}》`).join('+');
  addBattleLog(room, `${player.name} ⚔️ ${targetObj.name}：${stackNames} (威力 ${combo.totalPower})`, 'combo');

  room.phase = 'DEFENSE';
  room.pendingAttack = {
    attackerId: player.id,
    attackerName: player.name,
    targetId: targetObj.id,
    targetName: targetObj.name,
    combo
  };

  broadcastGameState(room, 'attackIncoming', { pendingAttack: room.pendingAttack });

  if (targetObj.isAI) {
    setTimeout(() => executeAIDefense(room, targetObj), 1200);
  }
}

io.on('connection', (socket) => {
  socket.on('createRoom', ({ playerName, avatar, guardianId }) => {
    const roomCode = generateRoomCode();
    const defaultSettings = {
      mode: 'FFA',
      maxPlayers: 4,
      pveInterval: 10,
      aiDifficulty: 'normal',
      initHp: 100,
      initMp: 15,
      initGold: 20,
      lvHpGain: 20,
      lvMpGain: 5
    };
    const hostPlayer = createParticipant({
      id: socket.id,
      name: playerName?.trim() || '探窟者',
      avatar,
      guardianId,
      settings: defaultSettings
    });
    const room = {
      code: roomCode,
      hostId: socket.id,
      status: 'LOBBY',
      phase: 'ACTION',
      settings: defaultSettings,
      availableRelicIds: RELIC_CARDS_DB.map(r => r.id),
      players: [hostPlayer],
      turnIndex: 0,
      round: 1,
      pendingAttack: null,
      battleLogs: []
    };
    rooms.set(roomCode, room);
    socket.join(roomCode);
    socket.data.roomCode = roomCode;
    socket.emit('roomJoined', { room, playerId: socket.id });
  });

  socket.on('joinRoom', ({ roomCode, playerName, avatar, guardianId }) => {
    const code = roomCode?.trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) return socket.emit('errorMsg', '找不到該房間代碼！');
    if (room.status !== 'LOBBY') return socket.emit('errorMsg', '該房間已經開戰！');
    if (room.players.length >= room.settings.maxPlayers) return socket.emit('errorMsg', '房間已滿！');

    const newPlayer = createParticipant({
      id: socket.id,
      name: playerName?.trim() || `探窟者#${room.players.length + 1}`,
      avatar,
      guardianId,
      settings: room.settings
    });
    room.players.push(newPlayer);
      try { if (typeof room !== "undefined") ensureRoomBotNamesUnique(room); } catch(e) {}
    assignTeams(room);
    socket.join(code);
    socket.data.roomCode = code;
    socket.emit('roomJoined', { room, playerId: socket.id });
    io.to(code).emit('roomUpdated', room);
  });

  socket.on('updateSettings', (newSettings) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id || room.status !== 'LOBBY') return;
    room.settings = { ...room.settings, ...newSettings };
    while (room.players.length > room.settings.maxPlayers) {
      const aiIndex = room.players.findLastIndex(p => p.isAI);
      if (aiIndex !== -1) room.players.splice(aiIndex, 1);
      else room.players.pop();
    }
    assignTeams(room);
    io.to(room.code).emit('roomUpdated', room);
  });

  socket.on('addAI', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id || room.status !== 'LOBBY') return;
    if (room.players.length >= room.settings.maxPlayers) return socket.emit('errorMsg', '房間人數已滿！');

    const usedNames = new Set(room.players.map(p => p.name));
    const availableName = AI_NAMES.find(n => !usedNames.has(n)) || `深淵人偶 #${room.players.length}`;
    const charObj = CHARACTER_AVATARS[room.players.length % CHARACTER_AVATARS.length];
    const randGod = GUARDIAN_GODS[Math.floor(Math.random() * GUARDIAN_GODS.length)];
    room.players.push(createParticipant({
      id: `AI_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: availableName,
      avatar: charObj.url,
      guardianId: randGod.id,
      isAI: true,
      aiDifficulty: room.settings.aiDifficulty,
      settings: room.settings
    }));
      try { if (typeof room !== "undefined") ensureRoomBotNamesUnique(room); } catch(e) {}
    assignTeams(room);
    io.to(room.code).emit('roomUpdated', room);
  });

  socket.on('removeParticipant', (targetId) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id || room.status !== 'LOBBY') return;
    const idx = room.players.findIndex(p => p.id === targetId);
    if (idx !== -1 && targetId !== socket.id) {
      const [removed] = room.players.splice(idx, 1);
      if (!removed.isAI) io.to(removed.id).emit('kickedFromRoom', '你已被房主請出房間。');
      assignTeams(room);
      io.to(room.code).emit('roomUpdated', room);
    }
  });

  socket.on('switchTeam', ({ targetId, team }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.status !== 'LOBBY' || room.settings.mode !== 'TEAM') return;
    if (targetId !== socket.id && room.hostId !== socket.id) return;
    const player = room.players.find(p => p.id === targetId);
    if (player && ['RED', 'BLUE', 'GREEN'].includes(team)) {
      player.team = team;
      io.to(room.code).emit('roomUpdated', room);
    }
  });

  socket.on('startGame', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id || room.status !== 'LOBBY') return;
    if (room.players.length < 2) return socket.emit('errorMsg', '至少需要 2 名參戰者！');
    if (room.settings.mode === 'TEAM' && new Set(room.players.map(p => p.team)).size < 2) {
      return socket.emit('errorMsg', '團隊戰至少需要 2 個不同陣營！');
    }

    room.status = 'PLAYING';
    room.phase = 'ACTION';
    room.round = 1;
    room.turnIndex = 0;
    room.battleLogs = [];
    room.availableRelicIds = RELIC_CARDS_DB.map(r => r.id);

    const initHp = Number(room.settings.initHp) || 100;
    const initMp = Number(room.settings.initMp) || 15;
    const initGold = Number(room.settings.initGold) || 20;

    room.players.forEach(p => {
      p.level = 0;
      p.exp = 0;
      p.nextLevelExp = 100;
      p.hp = initHp;
      p.maxHp = initHp;
      p.mp = initMp;
      p.maxMp = initMp;
      p.gold = initGold;
      p.statusEffects = [];
      p.relics = [];
      p.pveEncounter = null;
      p.hand = drawCardsForRoom(room, 7, false);
      p.isAlive = true;
    });

    const firstPlayer = room.players[0];
    addBattleLog(room, `🔥 對戰開始！全員 Lv.0 (HP:${initHp}/MP:${initMp})`, 'turn');
    broadcastGameState(room, 'gameStarted');

    if (firstPlayer.isAI) {
      setTimeout(() => executeAITurn(room, firstPlayer), 1300);
    }
  });

  socket.on('playCombo', ({ cardUids, targetId }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.status !== 'PLAYING' || room.phase !== 'ACTION') return;
    const activePlayer = room.players[room.turnIndex];
    if (activePlayer.id !== socket.id) return socket.emit('errorMsg', '現在還不是你的回合！');
    handlePlayCards(room, activePlayer, cardUids, targetId);
  });

  socket.on('meditateTurn', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.status !== 'PLAYING' || room.phase !== 'ACTION') return;
    const activePlayer = room.players[room.turnIndex];
    if (activePlayer.id !== socket.id) return;

    activePlayer.hand.forEach(c => {
      if (c.isRelicCard && !room.availableRelicIds.includes(c.id)) {
        room.availableRelicIds.push(c.id);
      }
    });

    const hasAttackInHand = activePlayer.hand.some(c => c.type === 'WEAPON' || c.type === 'MAGIC');
    activePlayer.mp = Math.min(activePlayer.maxMp, activePlayer.mp + 6);

    if (!hasAttackInHand) {
      if (Math.random() < 0.5) {
        const attackPool = CARDS_DB.filter(c => c.type === 'WEAPON' || c.type === 'MAGIC');
        const chosenTpl = attackPool[Math.floor(Math.random() * attackPool.length)];
        const bonusAttackCard = {
          ...chosenTpl,
          uid: `${chosenTpl.id}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
        };
        activePlayer.hand = [bonusAttackCard, ...drawCardsForRoom(room, 6, Boolean(activePlayer.pveEncounter))];
        addBattleLog(room, `🧘✨ ${activePlayer.name} 無攻牌冥想頓悟（50%成功）：獲得進攻牌《${bonusAttackCard.name}》(+6 MP)！`, 'combo');
      } else {
        activePlayer.hand = drawCardsForRoom(room, 7, Boolean(activePlayer.pveEncounter));
        addBattleLog(room, `🧘💨 ${activePlayer.name} 無攻牌冥想（50%未中）：恢復 +5 MP 並重整手牌`, 'info');
      }
    } else {
      activePlayer.hand = drawCardsForRoom(room, 7, Boolean(activePlayer.pveEncounter));
      addBattleLog(room, `🧘 ${activePlayer.name} 冥想 (+6 MP 並重抽)`, 'info');
    }
    if (activePlayer.pveEncounter) {
      activePlayer.pveEncounter.turnsLeft -= 1;
      if (activePlayer.pveEncounter.turnsLeft <= 0) activePlayer.pveEncounter = null;
    }
    advanceTurn(room);
  });

  socket.on('submitDefense', ({ cardUids }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.status !== 'PLAYING' || room.phase !== 'DEFENSE') return;
    if (!room.pendingAttack || room.pendingAttack.targetId !== socket.id) return;

    const defender = room.players.find(p => p.id === socket.id);
    const defenseCards = (cardUids || [])
      .map(uid => defender.hand.find(c => c.uid === uid))
      .filter(c => c && c.type === 'ARMOR');

    const totalCost = defenseCards.reduce((sum, c) => sum + (c.costMP || 0), 0);
    if (totalCost > defender.mp) return socket.emit('errorMsg', '魔力不足以使用選取的防具！');

    resolveCombat(room, defenseCards);
  });

  socket.on('disconnect', () => {
    const code = socket.data.roomCode;
    if (!code || !rooms.has(code)) return;
    const room = rooms.get(code);
    const idx = room.players.findIndex(p => p.id === socket.id);
    if (idx !== -1) {
      if (room.status === 'LOBBY') {
        room.players.splice(idx, 1);
      } else {
        room.players[idx].isAlive = false;
        releasePlayerRelicsToPool(room, room.players[idx]);
      }
    }
    const remainingHumans = room.players.filter(p => !p.isAI && p.isAlive);
    if (remainingHumans.length === 0) {
      rooms.delete(code);
      return;
    }
    if (room.hostId === socket.id) room.hostId = remainingHumans[0].id;
    if (room.status === 'LOBBY') {
      assignTeams(room);
      io.to(code).emit('roomUpdated', room);
    } else {
      checkVictory(room);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`⚔️  深淵界域伺服器已啟動: http://localhost:${PORT}`);
});




