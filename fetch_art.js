const fs = require('fs');
const https = require('https');
const path = require('path');

const BASE = 'https://raw.githubusercontent.com/wesnoth/wesnoth/master/data/core/images/items';

// 8 大流派對應的真實奇幻裝備 PNG 清單
const ITEM_MAP = {
  CAT01: ['sword.png', 'axe.png', 'hammer-runic.png', 'spear-fancy.png', 'bow-elven.png', 'halberd.png', 'mace.png', 'dagger.png'],
  CAT02: ['staff-magic.png', 'staff-ruby.png', 'flame-sword.png', 'ice-crystal.png', 'storm-trident.png', 'ankh-necklace.png', 'ball-magenta.png', 'ball-blue.png'],
  CAT03: ['ring-red.png', 'ring-gold.png', 'gauntlets.png', 'dragonstatue.png', 'brazier.png', 'ornate1.png', 'ornate2.png', 'altar.png'],
  CAT04: ['armor.png', 'armor-golden.png', 'buckler.png', 'helmet-corinthian.png', 'cloak-green.png', 'holy-water.png', 'shield-polished.png', 'boots.png'],
  CAT05: ['potion-red.png', 'potion-yellow.png', 'flower1.png', 'flower2.png', 'flower3.png', 'flower4.png', 'straw-bale1.png', 'well.png'],
  CAT06: ['potion-blue.png', 'potion-cyan.png', 'gold-coins-small.png', 'gold-coins-medium.png', 'gold-coins-large.png', 'chest-plain-closed.png', 'chest-plain-open.png', 'key.png'],
  CAT07: ['bones.png', 'skull.png', 'scarecrow.png', 'monolith1.png', 'monolith2.png', 'monolith3.png', 'monolith4.png', 'pentacle.png'],
  CAT08: ['book1.png', 'book2.png', 'book3.png', 'book4.png', 'book5.png', 'scroll.png', 'scroll-red.png', 'box.png'],
  RELIC: ['sceptre-of-fire.png', 'ring-white.png', 'storm-trident.png', 'armor-golden.png', 'potion-poison.png', 'ring-silver.png', 'book5.png', 'dragonstatue.png']
};

function downloadFile(url, dest) {
  return new Promise((resolve) => {
    https.get(url, (res) => {
      if (res.statusCode === 200) {
        const file = fs.createWriteStream(dest);
        res.pipe(file);
        file.on('finish', () => { file.close(); resolve(true); });
      } else {
        resolve(false);
      }
    }).on('error', () => resolve(false));
  });
}

(async () => {
  console.log('⬇️ 正在下載開源奇幻 RPG 裝備 PNG 圖庫到本地...');
  const allFiles = new Set(Object.values(ITEM_MAP).flat());
  let okCount = 0;
  for (const filename of allFiles) {
    const dest = path.join(__dirname, 'public', 'assets', 'cards', filename);
    const ok = await downloadFile(`${BASE}/${filename}`, dest);
    if (ok) okCount++;
  }
  console.log(`✅ 成功下載 ${okCount} 張真實奇幻裝備 PNG 圖檔至 public/assets/cards/！`);

  // 更新 data/cards.js，讓所有卡牌指向本地真實 PNG 圖片
  const cardsPath = path.join(__dirname, 'data', 'cards.js');
  let cardsCode = fs.readFileSync(cardsPath, 'utf8');

  const injectHelper = `
const LOCAL_PNG_MAP = ${JSON.stringify(ITEM_MAP, null, 2)};
function getPngArt(cat, idx) {
  const list = LOCAL_PNG_MAP[cat] || LOCAL_PNG_MAP.CAT01;
  return '/assets/cards/' + list[idx % list.length];
}
`;

  cardsCode = cardsCode.replace('function buildAll128Cards() {', injectHelper + '\nfunction buildAll128Cards() {');
  cardsCode = cardsCode.replace('image: `/api/art/${cat.id}/${i}/${rarity}?v=3`', 'image: getPngArt(cat.id, i)');
  cardsCode = cardsCode.replace(/\/api\/art\/RELIC\/(\d+)\/SSR\?v=3/g, (_, n) => `/assets/cards/${ITEM_MAP.RELIC[Number(n) % ITEM_MAP.RELIC.length]}`);

  fs.writeFileSync(cardsPath, cardsCode, 'utf8');
  console.log('✅ 已將全部卡牌綁定為真實奇幻 PNG 圖片！');
})();
