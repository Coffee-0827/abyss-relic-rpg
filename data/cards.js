const fs = require('fs');
const path = require('path');

const cardsDir = path.join(__dirname, '..', 'public', 'assets', 'cards');
const availableFiles = fs.existsSync(cardsDir)
  ? fs.readdirSync(cardsDir).filter(f => /\.(png|svg|jpg|webp)$/i.test(f) && fs.statSync(path.join(cardsDir, f)).size > 100)
  : [];

const usedFiles = new Set();

function pickSmartArt(preferredList, keywords = [], allowReuse = false) {
  for (const fname of preferredList) {
    if (availableFiles.includes(fname) && (allowReuse || !usedFiles.has(fname))) {
      if (!allowReuse) usedFiles.add(fname);
      return `/assets/cards/${fname}`;
    }
  }
  for (const kw of keywords) {
    const matched = availableFiles.find(f =>
      f.toLowerCase().includes(kw.toLowerCase()) &&
      f !== 'func-ankh.png' &&
      (allowReuse || !usedFiles.has(f))
    );
    if (matched) {
      if (!allowReuse) usedFiles.add(matched);
      return `/assets/cards/${matched}`;
    }
  }
  const unused = availableFiles.find(f => !usedFiles.has(f) && f !== 'func-ankh.png' && f !== 'sword.png');
  if (unused) {
    usedFiles.add(unused);
    return `/assets/cards/${unused}`;
  }
  const fallback = availableFiles.find(f => f !== 'func-ankh.png') || availableFiles[0] || 'sword.png';
  return `/assets/cards/${fallback}`;
}

function pickUniqueArt(preferredList, allowReuse = false) {
  for (const fname of preferredList) {
    if (availableFiles.includes(fname) && (allowReuse || !usedFiles.has(fname))) {
      if (!allowReuse) usedFiles.add(fname);
      return `/assets/cards/${fname}`;
    }
  }
  const unused = availableFiles.find(f => !usedFiles.has(f) && f !== 'func-ankh.png');
  if (unused) {
    usedFiles.add(unused);
    return `/assets/cards/${unused}`;
  }
  const fallback = availableFiles.find(f => f !== 'func-ankh.png') || availableFiles[0] || 'sword.png';
  return `/assets/cards/${fallback}`;
}

// 每個系列鎖定唯一一張硬碟真實存在的圖片（小／中／大／終極 100% 共用同一張）
const SERIES_ART = {
  // 一、物理武器
  PIERCE_SWORD:      pickSmartArt(['atk-greatsword.png', 'greatsword.png', 'sword.png'], ['greatsword', 'sword']),
  CRIT_AXE:          pickSmartArt(['axe.png', 'battleaxe.png', 'hammer-runic.png'], ['axe', 'hammer']),
  VAMP_BLADE:        pickSmartArt(['flame-sword.png', 'crimson-sword.png', 'dagger.png'], ['flame', 'dagger', 'blade']),
  SURE_SPEAR:        pickSmartArt(['spear-fancy.png', 'spear.png', 'bow-elven.png'], ['spear', 'lance', 'bow']),

  // 二、元素魔法
  FIRE_BALL:         pickSmartArt(['atk-fireball.png', 'fireball.png', 'brazier.png'], ['fire', 'brazier', 'flame']),
  ICE_BALL:          pickSmartArt(['ball-blue.png', 'ice.png', 'frost.png'], ['blue', 'ice', 'frost', 'snow']),
  THUNDER_STRIKE:    pickSmartArt(['atk-lightning.png', 'lightning.png', 'storm-trident.png'], ['lightning', 'thunder', 'storm', 'trident']),
  POISON_SPELL:      pickSmartArt(['potion-poison.png', 'poison.png', 'venom.png'], ['poison', 'venom', 'green']),

  // 三、攻擊增幅
  ATK_BOOST:         pickSmartArt(['ring-red.png', 'ring-gold.png', 'gem-red.png'], ['ring-red', 'ring', 'gem']),

  // 四、五屬性防禦盾
  BLOCK_SHIELD:      pickSmartArt(['buckler.png', 'shield.png', 'atk-rectangular-shield.png'], ['buckler', 'shield']),
  REFLECT_SHIELD:    pickSmartArt(['atk-heater-shield.png', 'heater-shield.png', 'ring-silver.png'], ['heater', 'mirror', 'silver']),
  DODGE_CLOAK:       pickSmartArt(['cloak-green.png', 'cloak.png', 'hood.png'], ['cloak', 'cape', 'hood', 'magenta']),
  ANTI_MAGIC_SHIELD: pickSmartArt(['armor-golden.png', 'armor.png', 'plate.png'], ['armor', 'plate', 'golden']),

  // 五、生命回復
  HP_POTION:         pickSmartArt(['potion-red.png', 'heart.png', 'flower1.png'], ['potion-red', 'red', 'heart', 'flower1']),
  CLEANSE_WATER:     pickSmartArt(['holy-water.png', 'potion-cyan.png', 'chalice.png'], ['holy', 'water', 'cyan', 'flower2']),

  // 六、魔力金幣
  MP_POTION:         pickSmartArt(['potion-blue.png', 'mana.png'], ['potion-blue', 'mana', 'crystal']),
  GOLD_CHEST:        pickSmartArt(['gold-coins-large.png', 'gold-coins-medium.png', 'chest.png'], ['gold', 'coin', 'chest']),

  // 七、奇蹟干擾
  MIRACLE_REROLL:    pickSmartArt(['scroll.png', 'scroll-red.png'], ['scroll']),
  MIRACLE_STEAL:     pickSmartArt(['key.png', 'chest-plain-open.png'], ['key', 'thief']),
  MIRACLE_BLESS:     pickSmartArt(['altar.png', 'atk-lightbeam.png'], ['altar', 'light', 'angel']),
  MIRACLE_CURSE:     pickSmartArt(['skull.png', 'dragonstatue.png'], ['skull', 'curse', 'dragon']),

  // 八、經驗成長
  EXP_BOOK:          pickSmartArt(['book3.png', 'book5.png', 'book1.png'], ['book', 'tome']),

  // 九、交易與功能卡（統一使用上傳的 func-ankh.png）
  FUNC_ANKH:         availableFiles.includes('func-ankh.png') ? '/assets/cards/func-ankh.png' : pickSmartArt(['ankh-necklace.png', 'ankh.png'], ['ankh'], true)
};

const SHIELD_ELEMENTS = [
  { code: 'FIRE',    label: '🔥火屬性', short: '🔥火' },
  { code: 'ICE',     label: '❄️冰屬性', short: '❄️冰' },
  { code: 'THUNDER', label: '⚡雷屬性', short: '⚡雷' },
  { code: 'POISON',  label: '☠️毒屬性', short: '☠️毒' },
  { code: 'NONE',    label: '⚪無屬性', short: '⚪無' }
];

function rollShieldElement() {
  return SHIELD_ELEMENTS[Math.floor(Math.random() * SHIELD_ELEMENTS.length)];
}

const GUARDIAN_GODS = [
  { id: 'GLUTTONY', sin: '暴食之神', title: '別西卜・深淵吞噬者', chance: 0.18, triggerType: 'ON_DAMAGE_DEALT', desc: '造成傷害時 18% 機率回復造成傷害 15% 的 HP（上限 3 點）。', shortDesc: '18% 微量吸血(上限3)', image: pickUniqueArt(['dragonstatue.png'], true) },
  { id: 'PRIDE', sin: '傲慢之神', title: '路西法・晨星支配者', chance: 0.15, triggerType: 'ON_ATTACK_CALC', desc: 'HP 高於 75% 時，15% 機率使本次攻擊力 +2 點。', shortDesc: '高血量 15% 攻擊+2', image: pickUniqueArt(['sceptre-of-fire.png'], true) },
  { id: 'ENVY', sin: '嫉妒之神', title: '利維坦・深海窺視者', chance: 0.16, triggerType: 'ON_ATTACK_CALC', desc: '攻擊等級或 HP 高於自己的對手時，16% 機率偷 1 MP 並 +1 傷。', shortDesc: '對強敵 16% 偷1魔+1傷', image: pickUniqueArt(['storm-trident.png'], true) },
  { id: 'WRATH', sin: '憤怒之神', title: '薩麥爾・紅蓮毀滅者', chance: 0.18, triggerType: 'ON_ATTACK_CALC', desc: 'HP 低於 45% 時，18% 機率使本次攻擊力 +2 點。', shortDesc: '低血量 18% 攻擊+2', image: pickUniqueArt(['atk-fireball.png'], true) },
  { id: 'GREED', sin: '貪婪之神', title: '瑪門・黃金秘寶王', chance: 0.18, triggerType: 'ON_TURN_START', desc: '回合開始 18% 機率獲得 2 金幣與 8 經驗值。', shortDesc: '回合初 18% +2金幣/經驗', image: pickUniqueArt(['gold-coins-large.png'], true) },
  { id: 'LUST', sin: '色慾之神', title: '阿斯莫德・幻夢魅惑者', chance: 0.16, triggerType: 'ON_DEFEND', desc: '受擊時 16% 機率減少 2 點承受傷害。', shortDesc: '受擊 16% 減傷 2 點', image: pickUniqueArt(['ball-magenta.png'], true) },
  { id: 'SLOTH', sin: '怠惰之神', title: '貝爾芬格・永眠守護者', chance: 0.20, triggerType: 'ON_TURN_START', desc: '回合開始 20% 機率恢復 2 HP 與 1 MP。', shortDesc: '回合初 20% 回2HP/1MP', image: pickUniqueArt(['ring-white.png'], true) }
];

const RELIC_CARDS_DB = [
  { id: 'REL01', name: '白笛・共鳴石', icon: '🔔', effectType: 'ATK_FLAT', value: 4, atk: 0, costMP: 8, sellPrice: 35, image: pickUniqueArt(['sceptre-of-fire.png'], true), desc: '【唯一聖遺物】耗魔 8，所有攻擊傷害永久 +4（死亡後回歸卡池）。' },
  { id: 'REL02', name: '千人楔・結晶', icon: '💎', effectType: 'MAX_HP', value: 35, atk: 0, costMP: 8, sellPrice: 35, image: pickUniqueArt(['ring-white.png'], true), desc: '【唯一聖遺物】耗魔 8，最大生命上限 +35 並立即回復 35 HP。' },
  { id: 'REL03', name: '星羅羅盤', icon: '🧭', effectType: 'MP_REGEN', value: 3, atk: 0, costMP: 8, sellPrice: 35, image: pickUniqueArt(['storm-trident.png'], true), desc: '【唯一聖遺物】耗魔 8，每回合額外恢復 3 點 MP。' },
  { id: 'REL04', name: '避邪護符', icon: '🧿', effectType: 'DMG_REDUCE', value: 4, atk: 0, costMP: 8, sellPrice: 35, image: SERIES_ART.FUNC_ANKH, desc: '【唯一聖遺物】耗魔 8，每次受擊固定減傷 4 點。' },
  { id: 'REL05', name: '吸血聖杯', icon: '🍷', effectType: 'VAMP_FLAT', value: 4, atk: 0, costMP: 8, sellPrice: 35, image: pickUniqueArt(['potion-red.png'], true), desc: '【唯一聖遺物】耗魔 8，每次造成傷害後回復 4 HP。' },
  { id: 'REL06', name: '雙詠指環', icon: '💍', effectType: 'STACK_BONUS', value: 6, atk: 0, costMP: 8, sellPrice: 35, image: pickUniqueArt(['ring-gold.png'], true), desc: '【唯一聖遺物】耗魔 8，2 張以上疊加攻擊時攻擊力 +6。' },
  { id: 'REL07', name: '精神隸屬機', icon: '🎭', effectType: 'EXP_BONUS', value: 35, atk: 0, costMP: 8, sellPrice: 35, image: pickUniqueArt(['book5.png'], true), desc: '【唯一聖遺物】耗魔 8，每次獲得經驗值額外 +35。' },
  { id: 'REL08', name: '大地加護盾', icon: '🛡️', effectType: 'ARMOR_BONUS', value: 5, atk: 0, costMP: 8, sellPrice: 35, image: pickUniqueArt(['armor-golden.png'], true), desc: '【唯一聖遺物】耗魔 8，所有防禦卡牌格擋值 +5。' }
];

const PVE_BOSSES = [
  { id: 'BOSS_1', name: '深界穿彈獸', baseHp: 28, baseAtk: 6, baseExp: 110, timeLimitTurns: 3, image: pickUniqueArt(['dragonstatue.png'], true), desc: '野怪關卡！抽牌聖遺物刷新率提升至 25%！' },
  { id: 'BOSS_2', name: '前線祈手精銳', baseHp: 35, baseAtk: 7, baseExp: 140, timeLimitTurns: 3, image: pickUniqueArt(['skull.png'], true), desc: '野怪關卡！限時 3 回合擊殺獲海量經驗與 25% 聖遺物率！' },
  { id: 'BOSS_3', name: '原生巨神兵', baseHp: 42, baseAtk: 8, baseExp: 180, timeLimitTurns: 3, image: pickUniqueArt(['altar.png'], true), desc: '高階野怪首領！擊殺獲巨額經驗，聖遺物刷新率 25%！' }
];

const GLOSSARY_TERMS = {
  BURN: { tag: '🔥 灼燒', desc: '每回合初損失 3～10 HP。' },
  POISON: { tag: '☠️ 劇毒', desc: '每回合初損失 4～10 HP。' },
  FREEZE: { tag: '❄️ 凍結', desc: '凍結目標跳過 1 回合行動。' },
  SHOCK: { tag: '⚡ 感電麻痺', desc: '每回合初損失 6 HP 並流失 3 MP。' },
  WEALTH_CURSE: { tag: '💸 財迷（金幣為 0 負面狀態）', desc: '當金幣歸 0 時自動陷入「財迷」：每回合初扣除 10% 最大生命，且攻擊時造成傷害減少 10%。' },
  SHIELD_ELEM: { tag: '🛡️ 五屬性盾規則', desc: '盾牌隨機帶火/冰/雷/毒/無屬性（各20%）。任意盾牌可疊加擋無屬性物理攻擊；元素魔法必須同屬性盾牌才能擋住，擋住即 100% 免疫異常！' },
  TRADE_CARDS: { tag: '⚖️ 買賣與金幣卡', desc: '每張卡皆有售價。強制販賣可指定手中任意 1 張牌賣給對手收錢；純金幣卡無戰鬥效果，可售於商店或用於交易。' }
};

const ABILITY_CATEGORIES = [
  { id: 'CAT01', name: '一、物理武器', type: 'WEAPON' },
  { id: 'CAT02', name: '二、元素魔法', type: 'MAGIC' },
  { id: 'CAT03', name: '三、攻擊增幅', type: 'STACK' },
  { id: 'CAT04', name: '四、五屬性防禦盾', type: 'ARMOR' },
  { id: 'CAT05', name: '五、生命回復', type: 'HEAL' },
  { id: 'CAT06', name: '六、魔力金幣', type: 'HEAL' },
  { id: 'CAT07', name: '七、奇蹟干擾', type: 'MIRACLE' },
  { id: 'CAT08', name: '八、經驗成長', type: 'EXP' },
  { id: 'CAT09', name: '九、交易與功能卡', type: 'FUNCTION' }
];

const SERIES_BLUEPRINTS = [
  // === 一、物理武器（耗魔提升為 4 / 7 / 11 / 16）===
  { catId: 'CAT01', catName: '一、物理武器', type: 'WEAPON', element: 'NONE', effect: 'PIERCE', art: SERIES_ART.PIERCE_SWORD,
    tiers: [
      { rarity: 'N',   name: '小破甲劍',   power: 7,  mp: 4,  sell: 4,  desc: '耗魔 4，造成 7 點傷害，無視防具 50% 格擋。（售價 4 金）' },
      { rarity: 'R',   name: '中破甲劍',   power: 11, mp: 7,  sell: 9,  desc: '耗魔 7，造成 11 點傷害，無視防具 50% 格擋。（售價 9 金）' },
      { rarity: 'SR',  name: '大破甲劍',   power: 18, mp: 11, sell: 20, desc: '【史詩】耗魔 11，造成 18 點傷害，無視 75% 格擋；擊破護盾額外 +6 直接扣血！（售價 20 金）' },
      { rarity: 'SSR', name: '終極破甲劍', power: 34, mp: 16, sell: 50, desc: '【👑傳說單卡】耗魔 16，造成 34 點無視防禦直接扣血，粉碎目標全部防禦牌，每毀 1 張再 +10 直接扣血！（售價 50 金）' }
    ]
  },
  { catId: 'CAT01', catName: '一、物理武器', type: 'WEAPON', element: 'NONE', effect: 'GAMBLE_CRIT', art: SERIES_ART.CRIT_AXE,
    tiers: [
      { rarity: 'N',   name: '小暴擊斧',   power: 7,  mp: 4,  sell: 4,  desc: '耗魔 4，造成 7 點傷害；35% 機率暴擊 ×1.8 倍。（售價 4 金）' },
      { rarity: 'R',   name: '中暴擊斧',   power: 11, mp: 7,  sell: 9,  desc: '耗魔 7，造成 11 點傷害；55% 機率暴擊 ×1.8 倍。（售價 9 金）' },
      { rarity: 'SR',  name: '大暴擊斧',   power: 18, mp: 11, sell: 20, desc: '【史詩】耗魔 11，造成 18 點傷害；80% 機率暴擊 ×2.0 倍，目標半血以下必暴擊！（售價 20 金）' },
      { rarity: 'SSR', name: '終極暴擊斧', power: 36, mp: 16, sell: 50, desc: '【👑傳說單卡】耗魔 16，造成 36 點傷害；85% 機率觸發 ×3.0 倍毀滅暴擊，濺射全敵 15 傷，擊殺補滿 MP 並抽 2 牌！（售價 50 金）' }
    ]
  },
  { catId: 'CAT01', catName: '一、物理武器', type: 'WEAPON', element: 'NONE', effect: 'LIFESTEAL', art: SERIES_ART.VAMP_BLADE,
    tiers: [
      { rarity: 'N',   name: '小吸血刃',   power: 7,  mp: 4,  sell: 4,  desc: '耗魔 4，造成 7 點傷害，40% 實際傷害轉為自身 HP。（售價 4 金）' },
      { rarity: 'R',   name: '中吸血刃',   power: 11, mp: 7,  sell: 9,  desc: '耗魔 7，造成 11 點傷害，40% 實際傷害轉為自身 HP。（售價 9 金）' },
      { rarity: 'SR',  name: '大吸血刃',   power: 17, mp: 11, sell: 20, desc: '【史詩】耗魔 11，造成 17 點傷害並 60% 吸血，溢出治療轉為 MP！（售價 20 金）' },
      { rarity: 'SSR', name: '終極吸血刃', power: 38, mp: 16, sell: 50, desc: '【👑傳說單卡】耗魔 16，造成 38 點傷害並 200% 超額吸血（溢出轉最大HP），強制與目標互換當前 HP 百分比並吸乾 12 MP！（售價 50 金）' }
    ]
  },
  { catId: 'CAT01', catName: '一、物理武器', type: 'WEAPON', element: 'NONE', effect: 'UNBLOCKABLE', art: SERIES_ART.SURE_SPEAR,
    tiers: [
      { rarity: 'N',   name: '小必中槍',   power: 7,  mp: 4,  sell: 4,  desc: '耗魔 4，造成 7 點傷害，無視閃避防具。（售價 4 金）' },
      { rarity: 'R',   name: '中必中槍',   power: 11, mp: 7,  sell: 9,  desc: '耗魔 7，造成 11 點傷害，無視閃避防具。（售價 9 金）' },
      { rarity: 'SR',  name: '大必中槍',   power: 17, mp: 11, sell: 20, desc: '【史詩】耗魔 11，造成 17 點必中傷害並追加 2 段連擊（+6 直接扣血）！（售價 20 金）' },
      { rarity: 'SSR', name: '終極必中槍', power: 40, mp: 16, sell: 50, desc: '【👑傳說單卡】耗魔 16，造成 40 點絕對必中傷害（無視閃避反彈護盾），追加目標最大 HP 35% 直接扣血斬殺並封印 2 回合！（售價 50 金）' }
    ]
  },

  // === 二、元素魔法（耗魔提升為 5 / 8 / 13 / 18）===
  { catId: 'CAT02', catName: '二、元素魔法', type: 'MAGIC', element: 'FIRE', effect: 'BURN', art: SERIES_ART.FIRE_BALL,
    tiers: [
      { rarity: 'N',   name: '小火球術',   power: 6,  mp: 5,  sell: 4,  proc: 0.35, desc: '耗魔 5，造成 6 點🔥火傷，35% 機率附加灼燒（同屬性盾擋下 100% 免疫異常）。（售價 4 金）' },
      { rarity: 'R',   name: '中火球術',   power: 10, mp: 8,  sell: 9,  proc: 0.55, desc: '耗魔 8，造成 10 點🔥火傷，55% 機率附加灼燒。（售價 9 金）' },
      { rarity: 'SR',  name: '大火球術',   power: 16, mp: 13, sell: 20, proc: 0.80, desc: '【史詩】耗魔 13，造成 16 點🔥火傷，80% 機率附加烈焰灼燒並濺射全敵 5 傷！（售價 20 金）' },
      { rarity: 'SSR', name: '終極火球術', power: 34, mp: 18, sell: 50, proc: 1.0, desc: '【👑傳說單卡】耗魔 18，造成 34 點🔥火傷，100% 附加業火＋破甲易傷，引爆全異常（每種 +15 傷）並濺射全敵 14 傷！（售價 50 金）' }
    ]
  },
  { catId: 'CAT02', catName: '二、元素魔法', type: 'MAGIC', element: 'ICE', effect: 'FREEZE', art: SERIES_ART.ICE_BALL,
    tiers: [
      { rarity: 'N',   name: '小冰凍術',   power: 6,  mp: 5,  sell: 4,  proc: 0.35, desc: '耗魔 5，造成 6 點❄️冰傷，35% 機率凍結目標 1 回合（同屬性盾擋下 100% 免疫異常）。（售價 4 金）' },
      { rarity: 'R',   name: '中冰凍術',   power: 10, mp: 8,  sell: 9,  proc: 0.55, desc: '耗魔 8，造成 10 點❄️冰傷，55% 機率凍結目標 1 回合。（售價 9 金）' },
      { rarity: 'SR',  name: '大冰凍術',   power: 16, mp: 13, sell: 20, proc: 0.80, desc: '【史詩】耗魔 13，造成 16 點❄️冰傷，80% 機率凍結並吸取目標 3 MP！（售價 20 金）' },
      { rarity: 'SSR', name: '終極冰凍術', power: 30, mp: 18, sell: 50, proc: 1.0, desc: '【👑傳說單卡】耗魔 18，造成 30 點❄️冰傷，100% 冰封＋寒蝕易傷，並奪走目標最高階的 2 張手牌！（售價 50 金）' }
    ]
  },
  { catId: 'CAT02', catName: '二、元素魔法', type: 'MAGIC', element: 'THUNDER', effect: 'PIERCE', art: SERIES_ART.THUNDER_STRIKE,
    tiers: [
      { rarity: 'N',   name: '小雷擊術',   power: 6,  mp: 5,  sell: 4,  proc: 0.35, desc: '耗魔 5，造成 6 點⚡雷傷，35% 機率附加感電麻痺（同屬性盾擋下 100% 免疫異常）。（售價 4 金）' },
      { rarity: 'R',   name: '中雷擊術',   power: 10, mp: 8,  sell: 9,  proc: 0.55, desc: '耗魔 8，造成 10 點⚡雷傷，55% 機率附加感電麻痺。（售價 9 金）' },
      { rarity: 'SR',  name: '大雷擊術',   power: 16, mp: 13, sell: 20, proc: 0.80, desc: '【史詩】耗魔 13，造成 16 點⚡雷傷，80% 感電麻痺並連鎖轟擊另一名敵人 8 傷！（售價 20 金）' },
      { rarity: 'SSR', name: '終極雷擊術', power: 32, mp: 18, sell: 50, proc: 1.0, desc: '【👑傳說單卡】耗魔 18，造成 32 點⚡雷傷並觸發天劫 ×2.0 倍，100% 感電麻痺＋封印並連鎖全敵 15 傷！（售價 50 金）' }
    ]
  },
  { catId: 'CAT02', catName: '二、元素魔法', type: 'MAGIC', element: 'POISON', effect: 'POISON', art: SERIES_ART.POISON_SPELL,
    tiers: [
      { rarity: 'N',   name: '小劇毒術',   power: 6,  mp: 5,  sell: 4,  proc: 0.35, desc: '耗魔 5，造成 6 點☠️毒傷，35% 機率附加劇毒（同屬性盾擋下 100% 免疫異常）。（售價 4 金）' },
      { rarity: 'R',   name: '中劇毒術',   power: 10, mp: 8,  sell: 9,  proc: 0.55, desc: '耗魔 8，造成 10 點☠️毒傷，55% 機率附加劇毒。（售價 9 金）' },
      { rarity: 'SR',  name: '大劇毒術',   power: 15, mp: 13, sell: 20, proc: 0.80, desc: '【史詩】耗魔 13，造成 15 點☠️毒傷，80% 附加致命劇毒並傳染給另 1 名敵人！（售價 20 金）' },
      { rarity: 'SSR', name: '終極劇毒術', power: 28, mp: 18, sell: 50, proc: 1.0, desc: '【👑傳說單卡】耗魔 18，造成 28 點☠️毒傷，立即結算 +20 真實毒傷並將「劇毒＋虛弱＋禁療」傳染全敵！（售價 50 金）' }
    ]
  },

  // === 三、攻擊增幅（耗魔提升為 3 / 6 / 9 / 14）===
  { catId: 'CAT03', catName: '三、攻擊增幅', type: 'STACK', element: 'NONE', effect: 'ATK_BOOST', art: SERIES_ART.ATK_BOOST,
    tiers: [
      { rarity: 'N',   name: '小攻擊強化',   power: 4, mult: 1,   mp: 3,  sell: 4,  desc: '耗魔 3，搭配攻擊牌打出為本次攻擊追加 +4 點攻擊力。（售價 4 金）' },
      { rarity: 'R',   name: '中攻擊強化',   power: 8, mult: 1,   mp: 6,  sell: 9,  desc: '耗魔 6，搭配攻擊牌打出為本次攻擊追加 +8 點攻擊力。（售價 9 金）' },
      { rarity: 'SR',  name: '大攻擊倍增',   power: 0, mult: 1.8, mp: 9,  sell: 20, desc: '【史詩】耗魔 9，搭配攻擊牌打出使本次總攻擊力 ×1.8 倍並無視 50% 格擋！（售價 20 金）' },
      { rarity: 'SSR', name: '終極攻擊翻倍', power: 0, mult: 3.0, mp: 14, sell: 50, desc: '【👑傳說單卡】耗魔 14，使本次總攻擊力 ×3.0 倍、賦予必中與 100% 吸血並全額返還耗魔！（售價 50 金）' }
    ]
  },

  // === 四、五屬性防禦盾（耗魔提升為 3 / 5 / 8 / 13）===
  { catId: 'CAT04', catName: '四、五屬性防禦盾', type: 'ARMOR', element: 'NONE', effect: 'BLOCK', art: SERIES_ART.BLOCK_SHIELD,
    tiers: [
      { rarity: 'N',   name: '小防禦盾',   power: 6,   mp: 3,  sell: 4,  desc: '耗魔 3，格擋 6 點傷害（抽到時隨機賦予火/冰/雷/毒/無屬性各20%；同屬性擋魔法100%免疫異常）。（售價 4 金）' },
      { rarity: 'R',   name: '中防禦盾',   power: 10,  mp: 5,  sell: 9,  desc: '耗魔 5，格擋 10 點傷害（不同屬性盾牌可疊加擋無屬性物理攻擊）。（售價 9 金）' },
      { rarity: 'SR',  name: '大防禦盾',   power: 16,  mp: 8,  sell: 20, desc: '【史詩】耗魔 8，格擋 16 點傷害並反震 5 點傷害給攻擊者！（售價 20 金）' },
      { rarity: 'SSR', name: '終極防禦盾', power: 999, mp: 13, sell: 50, desc: '【👑傳說單卡】耗魔 13，100% 完美免疫對應攻擊，補滿 100% MP、回復 25 HP 並抽 2 牌！（售價 50 金）' }
    ]
  },
  { catId: 'CAT04', catName: '四、五屬性防禦盾', type: 'ARMOR', element: 'NONE', effect: 'REFLECT', art: SERIES_ART.REFLECT_SHIELD,
    tiers: [
      { rarity: 'N',   name: '小反彈盾',   power: 5,   mp: 3,  sell: 4,  reflect: 0.10, desc: '耗魔 3，格擋 5 點傷害並反彈 10% 敵方攻擊傷害。（售價 4 金）' },
      { rarity: 'R',   name: '中反彈盾',   power: 9,   mp: 5,  sell: 9,  reflect: 0.30, desc: '耗魔 5，格擋 9 點傷害並反彈 30% 敵方攻擊傷害。（售價 9 金）' },
      { rarity: 'SR',  name: '大反彈盾',   power: 14,  mp: 8,  sell: 20, desc: '【史詩】耗魔 8，格擋 14 點傷害並反彈 60% 敵方攻擊傷害！（售價 20 金）' },
      { rarity: 'SSR', name: '終極反彈盾', power: 999, mp: 13, sell: 50, desc: '【👑傳說單卡】耗魔 13，100% 免疫對應傷害並將敵方原始攻擊力 200% 雙倍反彈！（售價 50 金）' }
    ]
  },
  { catId: 'CAT04', catName: '四、五屬性防禦盾', type: 'ARMOR', element: 'NONE', effect: 'DODGE', art: SERIES_ART.DODGE_CLOAK,
    tiers: [
      { rarity: 'N',   name: '小閃避披風',   power: 0,   mp: 3,  sell: 4,  proc: 0.35, desc: '耗魔 3，35% 機率完全閃避對應攻擊。（售價 4 金）' },
      { rarity: 'R',   name: '中閃避披風',   power: 0,   mp: 5,  sell: 9,  proc: 0.55, desc: '耗魔 5，55% 機率完全閃避對應攻擊。（售價 9 金）' },
      { rarity: 'SR',  name: '大閃避披風',   power: 0,   mp: 8,  sell: 20, proc: 0.75, desc: '【史詩】耗魔 8，75% 機率完全閃避並偷取攻擊者 1 張手牌！（售價 20 金）' },
      { rarity: 'SSR', name: '終極閃避披風', power: 999, mp: 13, sell: 50, proc: 1.0,  desc: '【👑傳說單卡】耗魔 13，100% 絕對閃避並反殺 35 點直接扣血，吸取 12 MP 並奪走最高階 2 張手牌！（售價 50 金）' }
    ]
  },
  { catId: 'CAT04', catName: '四、五屬性防禦盾', type: 'ARMOR', element: 'NONE', effect: 'IMMUNE_FIRE', art: SERIES_ART.ANTI_MAGIC_SHIELD,
    tiers: [
      { rarity: 'N',   name: '小抗魔護盾',   power: 6,   mp: 3,  sell: 4,  desc: '耗魔 3，格擋 6 點傷害；同屬性元素魔法 100% 免疫異常。（售價 4 金）' },
      { rarity: 'R',   name: '中抗魔護盾',   power: 10,  mp: 5,  sell: 9,  desc: '耗魔 5，格擋 10 點傷害；同屬性元素魔法 100% 免疫異常。（售價 9 金）' },
      { rarity: 'SR',  name: '大抗魔護盾',   power: 15,  mp: 8,  sell: 20, desc: '【史詩】耗魔 8，格擋 15 點傷害；擋下元素魔法額外回復 8 HP！（售價 20 金）' },
      { rarity: 'SSR', name: '終極抗魔護盾', power: 999, mp: 13, sell: 50, desc: '【👑傳說單卡】耗魔 13，100% 吸收對應傷害轉為 150% 自身 HP/MP 並反震 18 傷！（售價 50 金）' }
    ]
  },

  // === 五、生命回復（耗魔提升為 5 / 8 / 12 / 17）===
  { catId: 'CAT05', catName: '五、生命回復', type: 'HEAL', element: 'LIGHT', effect: 'HP', art: SERIES_ART.HP_POTION,
    tiers: [
      { rarity: 'N',   name: '小回復藥水',   power: 11,  mp: 5,  sell: 4,  desc: '耗魔 5，立即恢復 11 點 HP。（售價 4 金）' },
      { rarity: 'R',   name: '中回復藥水',   power: 16,  mp: 8,  sell: 9,  desc: '耗魔 8，立即恢復 16 點 HP。（售價 9 金）' },
      { rarity: 'SR',  name: '大回復藥水',   power: 24,  mp: 12, sell: 20, desc: '【史詩】耗魔 12，回復 24 點 HP，溢出治療轉化為 +5 MP 與 +50 經驗！（售價 20 金）' },
      { rarity: 'SSR', name: '終極回復藥水', power: 999, mp: 17, sell: 50, desc: '【👑傳說單卡】耗魔 17，回滿 100% HP、最大生命上限永久 +30 並賦予【不死涅槃】免死復活護佑！（售價 50 金）' }
    ]
  },
  { catId: 'CAT05', catName: '五、生命回復', type: 'HEAL', element: 'LIGHT', effect: 'HP_CLEANSE', art: SERIES_ART.CLEANSE_WATER,
    tiers: [
      { rarity: 'N',   name: '小淨化聖水',   power: 10,  mp: 5,  sell: 4,  desc: '耗魔 5，恢復 10 點 HP 並清除所有異常狀態（含財迷）。（售價 4 金）' },
      { rarity: 'R',   name: '中淨化聖水',   power: 15,  mp: 8,  sell: 9,  desc: '耗魔 8，恢復 15 點 HP 並清除所有異常狀態。（售價 9 金）' },
      { rarity: 'SR',  name: '大淨化聖水',   power: 22,  mp: 12, sell: 20, desc: '【史詩】耗魔 12，回復 22 點 HP、淨化異常並額外回復 4 MP！（售價 20 金）' },
      { rarity: 'SSR', name: '終極淨化聖水', power: 999, mp: 17, sell: 50, desc: '【👑傳說單卡】耗魔 17，回滿 100% HP＋淨化異常，天罰聖光對全體敵人造成 28 點直接扣血＋灼燒！（售價 50 金）' }
    ]
  },

  // === 六、魔力金幣（魔力藥水 0 MP；金幣寶箱耗魔提升為 4 / 6 / 9 / 14）===
  { catId: 'CAT06', catName: '六、魔力金幣', type: 'HEAL', element: 'NONE', effect: 'MP', art: SERIES_ART.MP_POTION,
    tiers: [
      { rarity: 'N',   name: '小魔力藥水',   power: 6,   mp: 0,  sell: 4,  desc: '免耗魔（0 MP），立即恢復 6 點 MP。（售價 4 金）' },
      { rarity: 'R',   name: '中魔力藥水',   power: 10,  mp: 0,  sell: 9,  desc: '免耗魔（0 MP），立即恢復 10 點 MP。（售價 9 金）' },
      { rarity: 'SR',  name: '大魔力藥水',   power: 18,  mp: 0,  sell: 20, desc: '【史詩】免耗魔（0 MP），立即恢復 18 點 MP 並額外抽 1 張牌！（售價 20 金）' },
      { rarity: 'SSR', name: '終極魔力藥水', power: 999, mp: 0,  sell: 50, desc: '【👑傳說單卡】免耗魔（0 MP），補滿 100% MP 且上限 +10，手牌全進化為紫/金卡且下張牌 0 耗魔！（售價 50 金）' }
    ]
  },
  { catId: 'CAT06', catName: '六、魔力金幣', type: 'HEAL', element: 'NONE', effect: 'GP_DRAW', art: SERIES_ART.GOLD_CHEST,
    tiers: [
      { rarity: 'N',   name: '小金幣寶箱',   power: 6,  mp: 4,  sell: 4,  desc: '耗魔 4，獲得 6 金幣並額外抽 2 張牌。（售價 4 金）' },
      { rarity: 'R',   name: '中金幣寶箱',   power: 10, mp: 6,  sell: 9,  desc: '耗魔 6，獲得 10 金幣並額外抽 2 張牌。（售價 9 金）' },
      { rarity: 'SR',  name: '大金幣寶箱',   power: 18, mp: 9,  sell: 20, desc: '【史詩】耗魔 9，獲得 18 金幣並抽 2 張牌（保底至少 1 張紫/金卡）！（售價 20 金）' },
      { rarity: 'SSR', name: '終極金幣寶箱', power: 40, mp: 14, sell: 50, desc: '【👑傳說單卡】耗魔 14，獲得 40 金幣、抽 3 張牌（保底 1 張金卡）且高機率獲唯一聖遺物！（售價 50 金）' }
    ]
  },

  // === 七、奇蹟干擾（依實際階級顯示對應邊框：R藍框 / SR紫框 / SSR金框，耗魔提升為 7 / 10 / 15）===
  { catId: 'CAT07', catName: '七、奇蹟干擾', type: 'MIRACLE', element: 'DARK', effect: 'REROLL_HAND', art: SERIES_ART.MIRACLE_REROLL,
    tiers: [
      { rarity: 'R',   name: '重抽奇蹟',     power: 8,  mp: 7,  sell: 12, desc: '【稀有奇蹟】耗魔 7，棄掉舊牌重抽 8 張全新手牌（保底高階卡）並回復 12 MP！（售價 12 金）' }
    ]
  },
  { catId: 'CAT07', catName: '七、奇蹟干擾', type: 'MIRACLE', element: 'DARK', effect: 'STEAL_GP_CARD', art: SERIES_ART.MIRACLE_STEAL,
    tiers: [
      { rarity: 'SR',  name: '掠奪奇蹟',     power: 30, mp: 10, sell: 22, desc: '【史詩奇蹟】耗魔 10，搶走指定敵人最多 30 金幣、吸取 8 MP 並奪走最高階 3 張手牌！（售價 22 金）' }
    ]
  },
  { catId: 'CAT07', catName: '七、奇蹟干擾', type: 'MIRACLE', element: 'LIGHT', effect: 'BLESS_TEAM', art: SERIES_ART.MIRACLE_BLESS,
    tiers: [
      { rarity: 'SSR', name: '全隊祝福奇蹟', power: 40, mp: 15, sell: 55, desc: '【👑傳說神恩（僅限己方）】耗魔 15，回滿 MP、+40 HP（溢出轉上限）、淨化異常、+200 經驗並獲贈 1 張金卡！（售價 55 金）' }
    ]
  },
  { catId: 'CAT07', catName: '七、奇蹟干擾', type: 'MIRACLE', element: 'DARK', effect: 'CURSE_ALL', art: SERIES_ART.MIRACLE_CURSE,
    tiers: [
      { rarity: 'SR',  name: '全體災厄奇蹟', power: 28, mp: 12, sell: 25, desc: '【史詩災厄】耗魔 12，全體敵人承受 28 點直接扣血、陷入「劇毒＋業火＋凍結」三重異常並銷毀半數手牌！（售價 25 金）' }
    ]
  },

  // === 八、經驗成長（耗魔提升為 3 / 5 / 8 / 12）===
  { catId: 'CAT08', catName: '八、經驗成長', type: 'EXP', element: 'LIGHT', effect: 'EXP_GAIN', art: SERIES_ART.EXP_BOOK,
    tiers: [
      { rarity: 'N',   name: '小經驗',   power: 55,  mp: 3,  sell: 4,  desc: '耗魔 3，使用後立即獲得 55 點升級經驗值。（售價 4 金）' },
      { rarity: 'R',   name: '中經驗',   power: 100, mp: 5,  sell: 9,  desc: '耗魔 5，立即獲得 100 點經驗值並回復 2 MP。（售價 9 金）' },
      { rarity: 'SR',  name: '大經驗',   power: 180, mp: 8,  sell: 20, desc: '【史詩】耗魔 8，獲得 180 點經驗值、抽 1 張牌並回復 4 MP！（售價 20 金）' },
      { rarity: 'SSR', name: '終極經驗', power: 350, mp: 12, sell: 50, desc: '【👑傳說單卡】耗魔 12，獲得 350 點經驗值、抽 2 張牌、回復 15 HP 與 8 MP！（售價 50 金）' }
    ]
  },

  // === 九、交易與功能卡（耗魔提升為 4 ~ 7 MP；強制販賣不顯示無作用金幣字樣）===
  { catId: 'CAT09', catName: '九、交易與功能卡', type: 'FUNCTION', element: 'NONE', effect: 'CONVERT_RES', art: SERIES_ART.FUNC_ANKH,
    tiers: [
      { rarity: 'R',   name: '等價轉換', power: 20, mp: 4,  sell: 12, desc: '【功能牌】耗魔 4，自由將 HP、MP 或金幣轉換為自己最需要的資源！（售價 12 金）' }
    ]
  },
  { catId: 'CAT09', catName: '九、交易與功能卡', type: 'FUNCTION', element: 'NONE', effect: 'FORCE_SELL', art: SERIES_ART.FUNC_ANKH,
    tiers: [
      { rarity: 'SR',  name: '強制販賣', power: 1,  mp: 5,  sell: 15, desc: '【功能牌・限1張】耗魔 5，可親自指定手中 1 張牌，強制賣給指定敵人並收取該卡全額售價！（售價 15 金）' }
    ]
  },
  { catId: 'CAT09', catName: '九、交易與功能卡', type: 'FUNCTION', element: 'NONE', effect: 'FORCE_BUY', art: SERIES_ART.FUNC_ANKH,
    tiers: [
      { rarity: 'SR',  name: '強制收購', power: 1,  mp: 6,  sell: 15, desc: '【功能牌・限1張】耗魔 6，指定 1 名敵人，隨機強制買走對方手中 1 張牌並支付該卡售價！（售價 15 金）' }
    ]
  },
  { catId: 'CAT09', catName: '九、交易與功能卡', type: 'FUNCTION', element: 'NONE', effect: 'SWAP_HAND', art: SERIES_ART.FUNC_ANKH,
    tiers: [
      { rarity: 'SR',  name: '命運交換', power: 2,  mp: 7,  sell: 15, desc: '【功能牌】耗魔 7，指定 1 名敵人，與對方隨機交換 2 張手牌！（售價 15 金）' }
    ]
  },
  { catId: 'CAT09', catName: '九、交易與功能卡', type: 'FUNCTION', element: 'NONE', effect: 'JUNK_COIN', art: SERIES_ART.FUNC_ANKH,
    tiers: [
      { rarity: 'R',   name: '純金幣卡（無作用）',   power: 0, mp: 0, sell: 18, desc: '【純金幣卡】無戰鬥作用、無法直接打出；專用來賣給商店或搭配交易卡出售，售價 18 金幣！' },
      { rarity: 'SR',  name: '豪華金磚卡（無作用）', power: 0, mp: 0, sell: 35, desc: '【純金幣卡】無戰鬥作用、無法直接打出；專用來賣給商店或搭配交易卡出售，售價 35 金幣！' }
    ]
  }
];

const RARITY_LABEL = { N: '普通', R: '稀有', SR: '史詩', SSR: '傳說' };

function buildAllCards() {
  const allCards = [];
  let globalId = 1;

  SERIES_BLUEPRINTS.forEach((series) => {
    series.tiers.forEach((tier, idx) => {
      const cardId = `C${String(globalId).padStart(3, '0')}`;
      const isGoldSolo = tier.rarity === 'SSR';
      const defaultShield = series.type === 'ARMOR' ? SHIELD_ELEMENTS[idx % SHIELD_ELEMENTS.length] : null;
      const displayName = defaultShield ? `${tier.name}（${defaultShield.short}）` : tier.name;

      allCards.push({
        id: cardId,
        categoryId: series.catId,
        categoryName: series.catName,
        rarity: tier.rarity,
        rarityName: RARITY_LABEL[tier.rarity] || '普通',
        isGoldSolo,
        sellPrice: tier.sell,
        isRelicCard: false,
        procChance: tier.proc || (tier.rarity === 'SSR' ? 1.0 : tier.rarity === 'SR' ? 0.8 : tier.rarity === 'R' ? 0.55 : 0.35),
        reflectRatio: tier.reflect || 0,
        critMult: tier.rarity === 'SSR' ? 3.0 : (tier.rarity === 'SR' ? 2.0 : 1.8),
        pierceRatio: tier.rarity === 'SSR' ? 1.0 : (tier.rarity === 'SR' ? 0.75 : 0.5),
        lifestealRatio: tier.rarity === 'SSR' ? 2.0 : (tier.rarity === 'SR' ? 0.6 : 0.4),
        dodgeChance: tier.proc || 0.35,
        baseName: tier.name,
        name: displayName,
        type: series.type,
        element: defaultShield ? defaultShield.code : series.element,
        shieldElementLabel: defaultShield ? defaultShield.label : '',
        costMP: tier.mp,
        atk: (series.type === 'WEAPON' || series.type === 'MAGIC') ? tier.power : 0,
        power: tier.power,
        mult: tier.mult || 1,
        stackable: !isGoldSolo && (series.type === 'STACK' || series.type === 'ARMOR'),
        effect: series.effect,
        addEffect: series.type === 'STACK' ? series.effect : 'NONE',
        defEffect: series.type === 'ARMOR' ? series.effect : 'NONE',
        healType: series.type === 'HEAL' ? series.effect : 'NONE',
        miracleType: series.type === 'MIRACLE' ? series.effect : 'NONE',
        funcType: series.type === 'FUNCTION' ? series.effect : 'NONE',
        shortTag: `${isGoldSolo ? '👑單卡｜' : ''}💧耗魔${tier.mp}｜💰售${tier.sell}G`,
        desc: tier.desc,
        image: series.art
      });
      globalId++;
    });
  });

  return allCards;
}

const CARDS_DB = buildAllCards();
const POOL_N = CARDS_DB.filter(c => c.rarity === 'N');
const POOL_R = CARDS_DB.filter(c => c.rarity === 'R');
const POOL_SR = CARDS_DB.filter(c => c.rarity === 'SR');
const POOL_SSR = CARDS_DB.filter(c => c.rarity === 'SSR');

function instantiateDrawnCard(template) {
  const card = {
    ...template,
    uid: `${template.id}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
  };
  if (card.type === 'ARMOR') {
    const pickedEl = rollShieldElement();
    card.element = pickedEl.code;
    card.shieldElementLabel = pickedEl.label;
    const baseTitle = card.baseName || card.name.replace(/（.*?）$/, '');
    card.name = `${baseTitle}（${pickedEl.short}）`;
  }
  return card;
}

function drawCardsForRoom(room, count = 1, inPveReward = false) {
  const drawn = [];
  const relicChance = inPveReward ? 0.25 : 0.015;

  for (let i = 0; i < count; i++) {
    if (room && room.availableRelicIds && room.availableRelicIds.length > 0 && Math.random() < relicChance) {
      const randIdx = Math.floor(Math.random() * room.availableRelicIds.length);
      const [relicId] = room.availableRelicIds.splice(randIdx, 1);
      const relicTpl = RELIC_CARDS_DB.find(r => r.id === relicId);
      if (relicTpl) {
        drawn.push({
          ...relicTpl,
          uid: `RELIC_${relicTpl.id}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          categoryId: 'RELIC',
          categoryName: '唯一聖遺物',
          rarity: 'SSR',
          rarityName: '唯一聖遺物',
          isGoldSolo: true,
          isRelicCard: true,
          type: 'RELIC',
          atk: 0,
          power: relicTpl.value,
          mult: 1,
          stackable: false,
          shortTag: `${relicTpl.icon} 唯一常駐｜💧耗魔${relicTpl.costMP}｜💰售${relicTpl.sellPrice}G`
        });
        continue;
      }
    }

    const roll = Math.random() * 100;
    let pool = POOL_N;
    if (roll < 1.0 && POOL_SSR.length > 0) pool = POOL_SSR;
    else if (roll < 6.0 && POOL_SR.length > 0) pool = POOL_SR;
    else if (roll < 40.0 && POOL_R.length > 0) pool = POOL_R;
    else pool = POOL_N;

    const template = pool[Math.floor(Math.random() * pool.length)];
    drawn.push(instantiateDrawnCard(template));
  }
  return drawn;
}

module.exports = {
  CARDS_DB,
  ABILITY_CATEGORIES,
  GLOSSARY_TERMS,
  GUARDIAN_GODS,
  RELIC_CARDS_DB,
  PVE_BOSSES,
  SHIELD_ELEMENTS,
  drawCardsForRoom
};
