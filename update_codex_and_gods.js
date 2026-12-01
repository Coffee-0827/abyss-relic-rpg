const fs = require('fs');
const path = require('path');

const cardsDir = path.join(__dirname, 'public', 'assets', 'cards');
const realFiles = fs.readdirSync(cardsDir).filter(f => /\.(png|svg|jpg|webp)$/i.test(f) && fs.statSync(path.join(cardsDir, f)).size > 100);

// A. 為 7 位守護神指定 7 張互不重複且存在於硬碟的專屬圖片
const preferredGodImages = {
  GLUTTONY: 'dragonstatue.png',     // 暴食之神（深淵巨龍像）
  PRIDE: 'sceptre-of-fire.png',     // 傲慢之神（晨星權杖）
  ENVY: 'storm-trident.png',        // 嫉妒之神（深海三叉戟）
  WRATH: 'atk-fireball.png',        // 憤怒之神（紅蓮業火）
  GREED: 'gold-coins-large.png',    // 貪婪之神（黃金秘寶）
  LUST: 'ball-magenta.png',         // 色慾之神（幻夢紫晶）
  SLOTH: 'ring-white.png'           // 怠惰之神（永眠白戒）
};

const usedGodImages = new Set();
const resolvedGodImages = {};

Object.entries(preferredGodImages).forEach(([godId, fname]) => {
  let chosen = fname;
  const full = path.join(cardsDir, chosen);
  if (!fs.existsSync(full) || fs.statSync(full).size <= 100 || usedGodImages.has(chosen)) {
    chosen = realFiles.find(f => !usedGodImages.has(f)) || realFiles[0];
  }
  usedGodImages.add(chosen);
  resolvedGodImages[godId] = `/assets/cards/${chosen}`;
});

const cardsJsPath = path.join(__dirname, 'data', 'cards.js');
let cardsCode = fs.readFileSync(cardsJsPath, 'utf8');

Object.entries(resolvedGodImages).forEach(([godId, imgUrl]) => {
  const regex = new RegExp(`(id:\\s*'${godId}'[\\s\\S]*?image:\\s*')[^']+(')`);
  cardsCode = cardsCode.replace(regex, `$1${imgUrl}$2`);
});

fs.writeFileSync(cardsJsPath, cardsCode, 'utf8');
console.log('✅ 7 位守護神圖片已獨立分配（零重複）：', resolvedGodImages);

// B. 更新 server.js：讓 /api/codex 回傳「去重後的唯一卡牌清單」，能力辭典不再顯示重複卡牌
const serverPath = path.join(__dirname, 'server.js');
let serverCode = fs.readFileSync(serverPath, 'utf8');

const dedupHelper = `
function getUniqueCodexCards(cards) {
  const seen = new Set();
  return cards.filter(c => {
    const key = \`\${c.categoryId}_\${c.name}_\${c.rarity}_\${c.costMP}_\${c.power}_\${c.mult}\`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
`;

if (!serverCode.includes('getUniqueCodexCards')) {
  serverCode = serverCode.replace("app.get('/api/codex'", dedupHelper + "\napp.get('/api/codex'");
  serverCode = serverCode.replace('cards: CARDS_DB,', 'cards: getUniqueCodexCards(CARDS_DB),');
  fs.writeFileSync(serverPath, serverCode, 'utf8');
  console.log('✅ 已更新 /api/codex 自動過濾重複卡牌！');
}

// C. 更新 public\index.html：將預設 (128) 字樣更新為 (76)
const htmlPath = path.join(__dirname, 'public', 'index.html');
let htmlCode = fs.readFileSync(htmlPath, 'utf8');
htmlCode = htmlCode.replace(/能力辭典\s*\(128\)/g, '能力辭典 (76)');
fs.writeFileSync(htmlPath, htmlCode, 'utf8');
