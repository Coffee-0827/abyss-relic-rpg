const fs = require('fs');
const path = require('path');

const cardsDir = path.join(__dirname, 'public', 'assets', 'cards');
const realFiles = fs.readdirSync(cardsDir).filter(f => /\.(png|svg|jpg|webp)$/i.test(f) && fs.statSync(path.join(cardsDir, f)).size > 100);

const UNIFIED_SERIES_MAP = {
  // 物理武器（同系列共用一圖）
  '小破甲劍': '/assets/cards/atk-greatsword.png',
  '中破甲劍': '/assets/cards/atk-greatsword.png',
  '大破甲劍': '/assets/cards/atk-greatsword.png',
  '終極破甲劍': '/assets/cards/atk-greatsword.png',

  '小暴擊斧': '/assets/cards/axe.png',
  '中暴擊斧': '/assets/cards/axe.png',
  '大暴擊斧': '/assets/cards/axe.png',
  '終極暴擊斧': '/assets/cards/axe.png',

  '小吸血刃': '/assets/cards/flame-sword.png',
  '中吸血刃': '/assets/cards/flame-sword.png',
  '大吸血刃': '/assets/cards/flame-sword.png',
  '終極吸血刃': '/assets/cards/flame-sword.png',

  '小必中槍': '/assets/cards/spear-fancy.png',
  '中必中槍': '/assets/cards/spear-fancy.png',
  '大必中槍': '/assets/cards/spear-fancy.png',
  '終極必中槍': '/assets/cards/spear-fancy.png',

  // 元素魔法（同系列共用一圖）
  '小火球術': '/assets/cards/atk-fireball.png',
  '中火球術': '/assets/cards/atk-fireball.png',
  '大火球術': '/assets/cards/atk-fireball.png',
  '終極火球術': '/assets/cards/atk-fireball.png',

  '小冰凍術': '/assets/cards/ball-blue.png',
  '中冰凍術': '/assets/cards/ball-blue.png',
  '大冰凍術': '/assets/cards/ball-blue.png',
  '終極冰凍術': '/assets/cards/ball-blue.png',

  '小雷擊術': '/assets/cards/atk-lightning.png',
  '中雷擊術': '/assets/cards/atk-lightning.png',
  '大雷擊術': '/assets/cards/atk-lightning.png',
  '終極雷擊術': '/assets/cards/atk-lightning.png',

  '小劇毒術': '/assets/cards/potion-poison.png',
  '中劇毒術': '/assets/cards/potion-poison.png',
  '大劇毒術': '/assets/cards/potion-poison.png',
  '終極劇毒術': '/assets/cards/potion-poison.png',

  // 攻擊增幅（全系列共用一圖）
  '小攻擊強化': '/assets/cards/ring-red.png',
  '中攻擊強化': '/assets/cards/ring-red.png',
  '大攻擊倍增': '/assets/cards/ring-red.png',
  '終極攻擊翻倍': '/assets/cards/ring-red.png',

  // 防禦護盾（同系列共用一圖）
  '小防禦盾': '/assets/cards/buckler.png',
  '中防禦盾': '/assets/cards/buckler.png',
  '大防禦盾': '/assets/cards/buckler.png',
  '終極防禦盾': '/assets/cards/buckler.png',

  '小反彈盾': '/assets/cards/atk-heater-shield.png',
  '中反彈盾': '/assets/cards/atk-heater-shield.png',
  '大反彈盾': '/assets/cards/atk-heater-shield.png',
  '終極反彈盾': '/assets/cards/atk-heater-shield.png',

  '小閃避披風': '/assets/cards/cloak-green.png',
  '中閃避披風': '/assets/cards/cloak-green.png',
  '大閃避披風': '/assets/cards/cloak-green.png',
  '終極閃避披風': '/assets/cards/cloak-green.png',

  '小抗火護盾': '/assets/cards/armor-golden.png',
  '中抗火護盾': '/assets/cards/armor-golden.png',
  '大抗火護盾': '/assets/cards/armor-golden.png',
  '終極抗火護盾': '/assets/cards/armor-golden.png',

  // 生命回復（同系列共用一圖）
  '小回復藥水': '/assets/cards/potion-red.png',
  '中回復藥水': '/assets/cards/potion-red.png',
  '大回復藥水': '/assets/cards/potion-red.png',
  '終極回復藥水': '/assets/cards/potion-red.png',

  '小淨化聖水': '/assets/cards/holy-water.png',
  '中淨化聖水': '/assets/cards/holy-water.png',
  '大淨化聖水': '/assets/cards/holy-water.png',
  '終極淨化聖水': '/assets/cards/holy-water.png',

  // 魔力金幣（同系列共用一圖）
  '小魔力藥水': '/assets/cards/potion-blue.png',
  '中魔力藥水': '/assets/cards/potion-blue.png',
  '大魔力藥水': '/assets/cards/potion-blue.png',
  '終極魔力藥水': '/assets/cards/potion-blue.png',

  '小金幣寶箱': '/assets/cards/gold-coins-large.png',
  '中金幣寶箱': '/assets/cards/gold-coins-large.png',
  '大金幣寶箱': '/assets/cards/gold-coins-large.png',
  '終極金幣寶箱': '/assets/cards/gold-coins-large.png',

  // 奇蹟干擾
  '掠奪奇蹟': '/assets/cards/key.png',
  '重抽奇蹟': '/assets/cards/scroll.png',
  '全體災厄奇蹟': '/assets/cards/skull.png',
  '全隊祝福奇蹟': '/assets/cards/altar.png',

  // 經驗成長（全系列共用一圖）
  '小經驗': '/assets/cards/book3.png',
  '中經驗': '/assets/cards/book3.png',
  '大經驗': '/assets/cards/book3.png',
  '終極經驗': '/assets/cards/book3.png'
};

// 確保每張系列圖在硬碟上皆真實存在，若缺檔自動替換為可用的本地圖檔
let fallbackIdx = 0;
const seriesAssigned = {};
Object.keys(UNIFIED_SERIES_MAP).forEach(name => {
  const seriesKey = name.replace(/^(小|中|大|終極)/, '');
  if (!seriesAssigned[seriesKey]) {
    const rawRel = UNIFIED_SERIES_MAP[name];
    const fileName = path.basename(rawRel);
    const exists = fs.existsSync(path.join(cardsDir, fileName)) && fs.statSync(path.join(cardsDir, fileName)).size > 100;
    seriesAssigned[seriesKey] = exists ? rawRel : `/assets/cards/${realFiles[(fallbackIdx++) % realFiles.length]}`;
  }
  UNIFIED_SERIES_MAP[name] = seriesAssigned[seriesKey];
});

const cardsJsPath = path.join(__dirname, 'data', 'cards.js');
let code = fs.readFileSync(cardsJsPath, 'utf8');
code = code.replace(
  /const EXACT_CARD_ART_MAP = \{[\s\S]*?\n\};/,
  `const EXACT_CARD_ART_MAP = ${JSON.stringify(UNIFIED_SERIES_MAP, null, 2)};`
);
fs.writeFileSync(cardsJsPath, code, 'utf8');
console.log('✅ 已完成同系列卡牌圖片統一綁定（小/中/大/終極共用同系列代表圖）！');
