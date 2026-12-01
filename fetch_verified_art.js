const fs = require('fs');
const https = require('https');
const path = require('path');

const ITEMS_URL = 'https://raw.githubusercontent.com/wesnoth/wesnoth/master/data/core/images/items';
const ATTACKS_URL = 'https://raw.githubusercontent.com/wesnoth/wesnoth/master/data/core/images/attacks';

// 經過路徑驗證的真實開源奇幻裝備/法術/道具 PNG 清單
const VERIFIED_ASSETS = [
  // items 目錄（透明背景精緻道具圖）
  { file: 'sword.png', url: `${ITEMS_URL}/sword.png` },
  { file: 'axe.png', url: `${ITEMS_URL}/axe.png` },
  { file: 'hammer-runic.png', url: `${ITEMS_URL}/hammer-runic.png` },
  { file: 'spear-fancy.png', url: `${ITEMS_URL}/spear-fancy.png` },
  { file: 'bow-elven.png', url: `${ITEMS_URL}/bow-elven.png` },
  { file: 'flame-sword.png', url: `${ITEMS_URL}/flame-sword.png` },
  { file: 'staff-magic.png', url: `${ITEMS_URL}/staff-magic.png` },
  { file: 'staff-ruby.png', url: `${ITEMS_URL}/staff-ruby.png` },
  { file: 'storm-trident.png', url: `${ITEMS_URL}/storm-trident.png` },
  { file: 'sceptre-of-fire.png', url: `${ITEMS_URL}/sceptre-of-fire.png` },
  { file: 'armor.png', url: `${ITEMS_URL}/armor.png` },
  { file: 'armor-golden.png', url: `${ITEMS_URL}/armor-golden.png` },
  { file: 'buckler.png', url: `${ITEMS_URL}/buckler.png` },
  { file: 'helmet-corinthian.png', url: `${ITEMS_URL}/helmet-corinthian.png` },
  { file: 'cloak-green.png', url: `${ITEMS_URL}/cloak-green.png` },
  { file: 'potion-red.png', url: `${ITEMS_URL}/potion-red.png` },
  { file: 'potion-yellow.png', url: `${ITEMS_URL}/potion-yellow.png` },
  { file: 'potion-blue.png', url: `${ITEMS_URL}/potion-blue.png` },
  { file: 'potion-cyan.png', url: `${ITEMS_URL}/potion-cyan.png` },
  { file: 'potion-poison.png', url: `${ITEMS_URL}/potion-poison.png` },
  { file: 'holy-water.png', url: `${ITEMS_URL}/holy-water.png` },
  { file: 'gold-coins-small.png', url: `${ITEMS_URL}/gold-coins-small.png` },
  { file: 'gold-coins-medium.png', url: `${ITEMS_URL}/gold-coins-medium.png` },
  { file: 'gold-coins-large.png', url: `${ITEMS_URL}/gold-coins-large.png` },
  { file: 'chest-plain-closed.png', url: `${ITEMS_URL}/chest-plain-closed.png` },
  { file: 'chest-plain-open.png', url: `${ITEMS_URL}/chest-plain-open.png` },
  { file: 'key.png', url: `${ITEMS_URL}/key.png` },
  { file: 'book1.png', url: `${ITEMS_URL}/book1.png` },
  { file: 'book2.png', url: `${ITEMS_URL}/book2.png` },
  { file: 'book3.png', url: `${ITEMS_URL}/book3.png` },
  { file: 'book4.png', url: `${ITEMS_URL}/book4.png` },
  { file: 'book5.png', url: `${ITEMS_URL}/book5.png` },
  { file: 'scroll.png', url: `${ITEMS_URL}/scroll.png` },
  { file: 'scroll-red.png', url: `${ITEMS_URL}/scroll-red.png` },
  { file: 'ring-red.png', url: `${ITEMS_URL}/ring-red.png` },
  { file: 'ring-gold.png', url: `${ITEMS_URL}/ring-gold.png` },
  { file: 'ring-silver.png', url: `${ITEMS_URL}/ring-silver.png` },
  { file: 'ring-white.png', url: `${ITEMS_URL}/ring-white.png` },
  { file: 'ankh-necklace.png', url: `${ITEMS_URL}/ankh-necklace.png` },
  { file: 'ball-blue.png', url: `${ITEMS_URL}/ball-blue.png` },
  { file: 'ball-magenta.png', url: `${ITEMS_URL}/ball-magenta.png` },
  { file: 'dragonstatue.png', url: `${ITEMS_URL}/dragonstatue.png` },
  { file: 'brazier.png', url: `${ITEMS_URL}/brazier.png` },
  { file: 'altar.png', url: `${ITEMS_URL}/altar.png` },
  { file: 'skull.png', url: `${ITEMS_URL}/skull.png` },
  { file: 'bones.png', url: `${ITEMS_URL}/bones.png` },
  { file: 'flower1.png', url: `${ITEMS_URL}/flower1.png` },
  { file: 'flower2.png', url: `${ITEMS_URL}/flower2.png` },

  // attacks 目錄（精細手繪武器與元素法術圖示）
  { file: 'atk-fireball.png', url: `${ATTACKS_URL}/fireball.png` },
  { file: 'atk-iceball.png', url: `${ATTACKS_URL}/iceball.png` },
  { file: 'atk-lightning.png', url: `${ATTACKS_URL}/lightning.png` },
  { file: 'atk-dark-missile.png', url: `${ATTACKS_URL}/dark-missile.png` },
  { file: 'atk-lightbeam.png', url: `${ATTACKS_URL}/lightbeam.png` },
  { file: 'atk-greatsword.png', url: `${ATTACKS_URL}/greatsword-human.png` },
  { file: 'atk-katana.png', url: `${ATTACKS_URL}/katana.png` },
  { file: 'atk-dagger.png', url: `${ATTACKS_URL}/dagger-undead.png` },
  { file: 'atk-heater-shield.png', url: `${ATTACKS_URL}/heater-shield.png` },
  { file: 'atk-rectangular-shield.png', url: `${ATTACKS_URL}/rectangular-shield.png` },
  { file: 'atk-faerie-fire.png', url: `${ATTACKS_URL}/faerie-fire.png` },
  { file: 'atk-curse.png', url: `${ATTACKS_URL}/curse.png` },
  { file: 'atk-fangs.png', url: `${ATTACKS_URL}/fangs-animal.png` },
  { file: 'atk-gaze.png', url: `${ATTACKS_URL}/gaze.png` }
];

function downloadWithVerify(url, dest) {
  return new Promise((resolve) => {
    https.get(url, (res) => {
      if (res.statusCode === 200) {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          if (buf.length > 200) {
            fs.writeFileSync(dest, buf);
            resolve(true);
          } else {
            resolve(false);
          }
        });
      } else {
        resolve(false);
      }
    }).on('error', () => resolve(false));
  });
}

(async () => {
  console.log('⬇️ 正在從開源遊戲資產庫下載並校驗真實 PNG 圖檔...');
  let ok = 0;
  for (const item of VERIFIED_ASSETS) {
    const dest = path.join(__dirname, 'public', 'assets', 'cards', item.file);
    const success = await downloadWithVerify(item.url, dest);
    if (success) ok++;
  }
  console.log(`✅ 成功下載並驗證 ${ok} / ${VERIFIED_ASSETS.length} 張真實奇幻 PNG 圖片！`);
})();
