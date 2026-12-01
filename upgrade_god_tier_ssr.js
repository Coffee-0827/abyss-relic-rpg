const fs = require('fs');
const path = require('path');

function replaceIfBlock(src, signature, replacement) {
  const idx = src.indexOf(signature);
  if (idx === -1) return { code: src, replaced: false };
  const openBrace = src.indexOf('{', idx);
  if (openBrace === -1) return { code: src, replaced: false };
  let depth = 0;
  let endIdx = -1;
  for (let i = openBrace; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') {
      depth--;
      if (depth === 0) {
        endIdx = i;
        break;
      }
    }
  }
  if (endIdx === -1) return { code: src, replaced: false };
  return {
    code: src.slice(0, idx) + replacement + src.slice(endIdx + 1),
    replaced: true
  };
}

const serverPath = path.join(__dirname, 'server.js');
let serverCode = fs.readFileSync(serverPath, 'utf8');

// A. 升級 HEAL 區塊（支援終極回復藥水：不死涅槃免死護盾、終極淨化聖水：全體28真傷、終極魔力藥水：手牌全進化為紫/金卡+下張免費）
const newHealBlock = `if (mainCard.type === 'HEAL') {
    if (mainCard.healType === 'MP') {
      if (mainCard.rarity === 'SSR') {
        player.maxMp += 10;
        player.mp = player.maxMp;
        player.freeNextCast = true;
        const highPool = CARDS_DB.filter(c => c.rarity === 'SR' || c.rarity === 'SSR');
        player.hand = player.hand.map(c => {
          if (c.rarity === 'N' || c.rarity === 'R') {
            const upg = highPool[Math.floor(Math.random() * highPool.length)];
            return { ...upg, uid: \`\${upg.id}_\${Date.now()}_evo\${Math.random().toString(36).slice(2,5)}\` };
          }
          return c;
        });
        addBattleLog(room, \`💎✨ \${player.name} 發動《\${mainCard.name}》！MP上限+10並補滿、所有低階手牌進化為紫/金卡、下張牌 0 耗魔！\`, 'combo');
      } else if (mainCard.rarity === 'SR') {
        player.mp = Math.min(player.maxMp, player.mp + mainCard.power);
        player.hand.push(...drawCardsForRoom(room, 1, Boolean(player.pveEncounter)));
        addBattleLog(room, \`💧 \${player.name} 使用《\${mainCard.name}》恢復 +\${mainCard.power} MP 並抽 1 張牌！\`, 'heal');
      } else {
        player.mp = Math.min(player.maxMp, player.mp + mainCard.power);
        addBattleLog(room, \`💧 \${player.name} 使用《\${mainCard.name}》恢復 +\${mainCard.power} MP\`, 'heal');
      }
    } else if (mainCard.healType === 'GP_DRAW') {
      player.gold += mainCard.power;
      const drawCnt = mainCard.rarity === 'SSR' ? 3 : 2;
      const newCards = drawCardsForRoom(room, drawCnt, mainCard.rarity === 'SSR' ? true : Boolean(player.pveEncounter));
      if (mainCard.rarity === 'SSR' && !newCards.some(c => c.rarity === 'SSR')) {
        const ssrPool = CARDS_DB.filter(c => c.rarity === 'SSR');
        const pick = ssrPool[Math.floor(Math.random() * ssrPool.length)];
        newCards[0] = { ...pick, uid: \`\${pick.id}_\${Date.now()}_ssr\` };
      } else if (mainCard.rarity === 'SR' && !newCards.some(c => c.rarity === 'SR' || c.rarity === 'SSR')) {
        const highPool = CARDS_DB.filter(c => c.rarity === 'SR' || c.rarity === 'SSR');
        const pick = highPool[Math.floor(Math.random() * highPool.length)];
        newCards[0] = { ...pick, uid: \`\${pick.id}_\${Date.now()}_sr\` };
      }
      player.hand.push(...newCards);
      addBattleLog(room, \`👑 \${player.name} 開啟《\${mainCard.name}》獲得 +\${mainCard.power} 金幣並抽 \${drawCnt} 張高階牌！\`, 'heal');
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
        addBattleLog(room, \`✝️🔥 \${player.name} 發動《\${mainCard.name}》回滿 100% HP 並淨化，天罰聖光對全體敵人造成 28 點真傷＋灼燒！\`, 'damage');
      } else if (mainCard.rarity === 'SR') {
        player.hp = Math.min(player.maxHp, player.hp + mainCard.power);
        player.mp = Math.min(player.maxMp, player.mp + 4);
        addBattleLog(room, \`✨ \${player.name} 使用《\${mainCard.name}》回 +\${mainCard.power} HP、淨化異常並 +4 MP！\`, 'heal');
      } else {
        player.hp = Math.min(player.maxHp, player.hp + mainCard.power);
        addBattleLog(room, \`✨ \${player.name} 使用《\${mainCard.name}》回 +\${mainCard.power} HP 並清除異常狀態\`, 'heal');
      }
    } else {
      if (mainCard.rarity === 'SSR') {
        player.maxHp += 30;
        player.hp = player.maxHp;
        if (!player.statusEffects.includes('PHOENIX_REVIVE')) player.statusEffects.push('PHOENIX_REVIVE');
        addBattleLog(room, \`💖🔥 \${player.name} 發動《\${mainCard.name}》神格重鑄！最大HP+30、回滿 100% 生命並獲得【不死涅槃】免死復活護佑！\`, 'heal');
      } else if (mainCard.rarity === 'SR') {
        const before = player.hp;
        player.hp = Math.min(player.maxHp, player.hp + mainCard.power);
        const overflow = Math.max(0, (before + mainCard.power) - player.maxHp);
        if (overflow > 0) {
          player.mp = Math.min(player.maxMp, player.mp + 5);
          player.exp += 50;
          addBattleLog(room, \`💚 \${player.name} 使用《\${mainCard.name}》回滿 HP，溢出治療轉為 +5 MP 與 +50 經驗！\`, 'heal');
        } else {
          addBattleLog(room, \`💚 \${player.name} 使用《\${mainCard.name}》恢復 +\${mainCard.power} HP\`, 'heal');
        }
      } else {
        player.hp = Math.min(player.maxHp, player.hp + mainCard.power);
        addBattleLog(room, \`💚 \${player.name} 使用《\${mainCard.name}》恢復 +\${mainCard.power} HP\`, 'heal');
      }
    }
    return advanceTurn(room);
  }`;

const resHeal = replaceIfBlock(serverCode, "if (mainCard.type === 'HEAL')", newHealBlock);
serverCode = resHeal.code;
console.log('HEAL 神級機制升級:', resHeal.replaced ? '成功' : '略過');

// B. 升級 MIRACLE 區塊（神恩奇蹟單人獨享/組隊共享絕不增益敵方、末日天災 28 真傷+三重異常+毀半數手牌）
const newMiracleBlock = `if (mainCard.type === 'MIRACLE') {
    let summaryText = '';
    if (mainCard.miracleType === 'REROLL_HAND') {
      const freshCards = drawCardsForRoom(room, 8, Boolean(player.pveEncounter));
      const ssrPool = CARDS_DB.filter(c => c.rarity === 'SSR');
      for (let k = 0; k < 3 && k < freshCards.length; k++) {
        if (freshCards[k].rarity !== 'SSR') {
          const pick = ssrPool[Math.floor(Math.random() * ssrPool.length)];
          freshCards[k] = { ...pick, uid: \`\${pick.id}_\${Date.now()}_m\${k}\` };
        }
      }
      player.hand = freshCards;
      player.mp = Math.min(player.maxMp, player.mp + 12);
      summaryText = \`🔮 \${player.name} 發動【神級重抽奇蹟】：重抽 8 張手牌（保底 3 張金卡 SSR）並回復 +12 MP！\`;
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
        const stolenNames = stolenCards.map(c => \`《\${c.name}》\`);
        summaryText = \`🎩 \${player.name} 發動【神級掠奪奇蹟】：奪走 \${targetObj.name} \${stolenGold} 金幣、\${stolenMp} MP 與最高階手牌 \${stolenNames.join('、') || '無'}！\`;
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
      summaryText = \`🌋💀 \${player.name} 發動【末日天災奇蹟】：全體敵方 -28 真傷、陷入「劇毒＋業火＋凍結」三重異常並銷毀半數手牌！\`;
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
          p.hand.push({ ...gift, uid: \`\${gift.id}_\${Date.now()}_bless\` });
        }
      });
      const scopeLabel = room.settings.mode === 'TEAM' ? '全隊友共享' : '單人獨享（絕不增益敵方）';
      summaryText = \`🌟 \${player.name} 發動【神恩奇蹟（\${scopeLabel}）】：回滿 100% MP、+40 HP（溢出轉上限）、淨化異常、+200 經驗並獲贈 1 張金卡！\`;
      addBattleLog(room, summaryText, 'heal');
    }
    io.to(room.code).emit('miracleTriggered', {
      casterName: player.name,
      cardName: mainCard.name,
      miracleType: mainCard.miracleType,
      summaryText
    });
    return advanceTurn(room);
  }`;

const resMiracle = replaceIfBlock(serverCode, "if (mainCard.type === 'MIRACLE')", newMiracleBlock);
serverCode = resMiracle.code;
console.log('MIRACLE 神級機制升級:', resMiracle.replaced ? '成功' : '略過');

// C. 注入終極武器、多重異常元素魔法、終極防禦盾（絕對免疫+補滿MP）與不死涅槃免死機制
const ssrCombatHook = `
  // === 終極金卡攻擊前與異常狀態結算（神兵碎界、開天滅世、血魔吞天、貫星三連擊、三重異常元素魔法） ===
  if (attacker && defender && mainCard) {
    // 1. 若目標身上有「破甲易傷 (VULNERABLE)」，本次傷害額外 +50%
    if (defender.statusEffects && defender.statusEffects.includes('VULNERABLE')) {
      rawDmg = Math.round(rawDmg * 1.5);
    }

    // 2. 終極物理武器專屬神技
    if (mainCard.type === 'WEAPON' && mainCard.rarity === 'SSR') {
      if (mainCard.effect === 'PIERCE') {
        const beforeLen = defender.hand.length;
        defender.hand = defender.hand.filter(c => c.type !== 'ARMOR');
        const destroyed = beforeLen - defender.hand.length;
        const bonusTrueDmg = destroyed * 10;
        rawDmg += bonusTrueDmg;
        addBattleLog(room, \`⚔️💥 【神兵碎界】粉碎 \${defender.name} \${destroyed} 張防禦牌並追加 +\${bonusTrueDmg} 真實傷害！\`, 'combo');
      } else if (mainCard.effect === 'GAMBLE_CRIT') {
        room.players.forEach(p => {
          if (p.isAlive && p.id !== attacker.id && p.id !== defender.id && (room.settings.mode === 'FFA' || p.team !== attacker.team)) {
            p.hp = Math.max(0, p.hp - 15);
            if (p.hp <= 0) { p.isAlive = false; releasePlayerRelicsToPool(room, p); }
          }
        });
        attacker.mp = attacker.maxMp;
        attacker.hand.push(...drawCardsForRoom(room, 2, false));
        addBattleLog(room, \`🪓🔥 【開天滅世】濺射全敵 15 真傷，並補滿 100% MP 且抽 2 張牌！\`, 'combo');
      } else if (mainCard.effect === 'LIFESTEAL') {
        const stolenMp = Math.min(defender.mp, 15);
        defender.mp -= stolenMp;
        attacker.mp = Math.min(attacker.maxMp, attacker.mp + stolenMp);
        const healAmt = Math.round(rawDmg * 1.5);
        const overHeal = Math.max(0, (attacker.hp + healAmt) - attacker.maxHp);
        if (overHeal > 0) attacker.maxHp += overHeal;
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + healAmt);
        addBattleLog(room, \`🩸🦇 【血魔吞天】超額吸血 +\${healAmt} HP（最大HP+\${overHeal}）並吸乾 \${stolenMp} MP！\`, 'combo');
      } else if (mainCard.effect === 'UNBLOCKABLE') {
        rawDmg += 18;
        if (!defender.statusEffects.includes('SILENCE')) defender.statusEffects.push('SILENCE');
        addBattleLog(room, \`🔱⚡ 【貫星三連擊】追加 +18 貫穿真傷並封印 \${defender.name} 技能！\`, 'combo');
      }
    }

    // 3. 終極元素魔法三重異常爆發
    if (mainCard.type === 'MAGIC' && mainCard.rarity === 'SSR') {
      if (mainCard.effect === 'BURN') {
        const statusCnt = defender.statusEffects.length;
        rawDmg += statusCnt * 15;
        ['BURN', 'VULNERABLE'].forEach(st => { if (!defender.statusEffects.includes(st)) defender.statusEffects.push(st); });
        room.players.forEach(p => {
          if (p.isAlive && p.id !== attacker.id && p.id !== defender.id && (room.settings.mode === 'FFA' || p.team !== attacker.team)) {
            p.hp = Math.max(0, p.hp - 14);
            if (p.hp <= 0) { p.isAlive = false; releasePlayerRelicsToPool(room, p); }
          }
        });
        addBattleLog(room, \`☄️🔥 【紅蓮滅世】附加業火＋易傷，引爆 \${statusCnt} 種異常（+\${statusCnt * 15}傷）並濺射全敵 14 傷！\`, 'combo');
      } else if (mainCard.effect === 'FREEZE') {
        ['FREEZE', 'VULNERABLE', 'SHOCK'].forEach(st => { if (!defender.statusEffects.includes(st)) defender.statusEffects.push(st); });
        const rankMap = { SSR: 4, SR: 3, R: 2, N: 1 };
        defender.hand.sort((a, b) => (rankMap[b.rarity] || 1) - (rankMap[a.rarity] || 1));
        const taken = defender.hand.splice(0, 2);
        attacker.hand.push(...taken);
        addBattleLog(room, \`❄️👑 【絕對零度】冰封目標、附加寒蝕易傷並奪取 \${taken.length} 張最高階手牌！\`, 'combo');
      } else if (mainCard.effect === 'PIERCE') {
        rawDmg = Math.round(rawDmg * 2.0);
        ['SHOCK', 'SILENCE'].forEach(st => { if (!defender.statusEffects.includes(st)) defender.statusEffects.push(st); });
        room.players.forEach(p => {
          if (p.isAlive && p.id !== attacker.id && p.id !== defender.id && (room.settings.mode === 'FFA' || p.team !== attacker.team)) {
            p.hp = Math.max(0, p.hp - 15);
            if (p.hp <= 0) { p.isAlive = false; releasePlayerRelicsToPool(room, p); }
          }
        });
        addBattleLog(room, \`⚡🌩️ 【九天雷劫】總傷害 ×2.0 倍！附加高壓感電與麻痺並連鎖轟擊全敵 15 傷！\`, 'combo');
      } else if (mainCard.effect === 'POISON') {
        rawDmg += 20;
        room.players.forEach(p => {
          if (p.isAlive && p.id !== attacker.id && (room.settings.mode === 'FFA' || p.team !== attacker.team)) {
            ['POISON', 'WEAK', 'ANTI_HEAL'].forEach(st => { if (!p.statusEffects.includes(st)) p.statusEffects.push(st); });
          }
        });
        addBattleLog(room, \`☠️🧪 【萬毒蝕骨】立即結算 +20 真實毒傷，並將「劇毒＋虛弱＋禁療」傳染給全體敵人！\`, 'combo');
      }
    }

    // 4. 終極防禦金卡（絕對神域、因果鏡界、虛空幻影、元素吞噬）
    const ssrArmor = (defendCards || []).find(c => c.type === 'ARMOR' && c.rarity === 'SSR');
    if (ssrArmor) {
      if (ssrArmor.defEffect === 'BLOCK') {
        rawDmg = 0;
        defender.mp = defender.maxMp;
        defender.hp = Math.min(defender.maxHp, defender.hp + 25);
        defender.hand.push(...drawCardsForRoom(room, 2, false));
        addBattleLog(room, \`🛡️✨ 【絕對神域】100% 完美免疫所有傷害！\${defender.name} 補滿 100% MP、回 25 HP 並抽 2 牌！\`, 'combo');
      } else if (ssrArmor.defEffect === 'REFLECT') {
        const refl = Math.round(rawDmg * 2.0);
        rawDmg = 0;
        attacker.hp = Math.max(0, attacker.hp - refl);
        if (attacker.hp <= 0) { attacker.isAlive = false; releasePlayerRelicsToPool(room, attacker); }
        addBattleLog(room, \`🪞💥 【因果鏡界】100% 免疫傷害並將 ×2.0 倍（\${refl} 點真實傷害）雙倍奉還給 \${attacker.name}！\`, 'damage');
      } else if (ssrArmor.defEffect === 'DODGE') {
        rawDmg = 0;
        attacker.hp = Math.max(0, attacker.hp - 25);
        const stolenMp = Math.min(attacker.mp, 8);
        attacker.mp -= stolenMp;
        defender.mp = Math.min(defender.maxMp, defender.mp + stolenMp);
        const rankMap = { SSR: 4, SR: 3, R: 2, N: 1 };
        attacker.hand.sort((a, b) => (rankMap[b.rarity] || 1) - (rankMap[a.rarity] || 1));
        const stolen = attacker.hand.splice(0, 2);
        defender.hand.push(...stolen);
        if (attacker.hp <= 0) { attacker.isAlive = false; releasePlayerRelicsToPool(room, attacker); }
        addBattleLog(room, \`💨🗡️ 【虛空幻影】100% 閃避並瞬殺反擊 25 真傷，奪走 \${stolen.length} 張高階手牌＋\${stolenMp} MP！\`, 'combo');
      } else if (ssrArmor.defEffect === 'IMMUNE_FIRE') {
        const absorb = Math.round(rawDmg * 1.5);
        rawDmg = 0;
        defender.hp = Math.min(defender.maxHp, defender.hp + absorb);
        defender.mp = Math.min(defender.maxMp, defender.mp + absorb);
        attacker.hp = Math.max(0, attacker.hp - 18);
        if (attacker.hp <= 0) { attacker.isAlive = false; releasePlayerRelicsToPool(room, attacker); }
        addBattleLog(room, \`🔰⚡ 【元素吞噬】吸收敵方能量回復 +\${absorb} HP/MP 並反震 18 真傷！\`, 'combo');
      }
    }
  }
`;

if (!serverCode.includes('【神兵碎界】')) {
  // 插入到防禦結算前
  const targetAnchor = 'let totalBlock =';
  if (serverCode.includes(targetAnchor)) {
    serverCode = serverCode.replace(targetAnchor, ssrCombatHook + '\n  ' + targetAnchor);
    console.log('✅ 已成功注入終極金卡戰鬥神技結算引擎！');
  }
}

// D. 升級致命傷判定：支援【不死涅槃 (PHOENIX_REVIVE)】免死復活回滿 50% HP
if (!serverCode.includes('PHOENIX_REVIVE')) {
  serverCode = serverCode.replace(
    /if\s*\(defender\.hp\s*<=\s*0\)\s*\{/g,
    `if (defender.hp <= 0 && defender.statusEffects && defender.statusEffects.includes('PHOENIX_REVIVE')) {
      defender.statusEffects = defender.statusEffects.filter(s => s !== 'PHOENIX_REVIVE');
      defender.hp = Math.ceil(defender.maxHp * 0.5);
      addBattleLog(room, \`🔥🦅 【不死涅槃】\${defender.name} 觸發鳳凰重鑄免死護佑，浴火重生恢復 50% HP！\`, 'heal');
    } else if (defender.hp <= 0) {`
  );
}

fs.writeFileSync(serverPath, serverCode, 'utf8');
console.log('✅ server.js 全部更新完成！');
