/**
 * 《深淵界域：聖遺物戰記》手機版響應式介面（RWD）與觸控操作優化引擎
 * - 手機版放大出牌、防禦與目標選擇按鈕（最小 48px 觸控熱區，消除 300ms 點擊延遲）
 * - 支援長按手牌 0.42 秒查看完整效果說明（支援左右滑動防誤觸、不干擾選牌狀態）
 */
(function () {
  const CARD_META_DB = {"小破甲劍":{"name":"小破甲劍","baseName":"小破甲劍","rarity":"N","rarityName":"普通","categoryName":"一、物理武器","costMP":4,"sellPrice":4,"desc":"耗魔 4，造成 7 點傷害，無視防具 50% 格擋。（售價 4 金）","image":"/assets/cards/atk-greatsword.png"},"中破甲劍":{"name":"中破甲劍","baseName":"中破甲劍","rarity":"R","rarityName":"稀有","categoryName":"一、物理武器","costMP":7,"sellPrice":9,"desc":"耗魔 7，造成 11 點傷害，無視防具 50% 格擋。（售價 9 金）","image":"/assets/cards/atk-greatsword.png"},"大破甲劍":{"name":"大破甲劍","baseName":"大破甲劍","rarity":"SR","rarityName":"史詩","categoryName":"一、物理武器","costMP":11,"sellPrice":20,"desc":"【史詩】耗魔 11，造成 18 點傷害，無視 75% 格擋；擊破護盾額外 +6 直接扣血！（售價 20 金）","image":"/assets/cards/atk-greatsword.png"},"終極破甲劍":{"name":"終極破甲劍","baseName":"終極破甲劍","rarity":"SSR","rarityName":"傳說","categoryName":"一、物理武器","costMP":16,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 16，造成 34 點無視防禦直接扣血，粉碎目標全部防禦牌，每毀 1 張再 +10 直接扣血！（售價 50 金）","image":"/assets/cards/atk-greatsword.png"},"小暴擊斧":{"name":"小暴擊斧","baseName":"小暴擊斧","rarity":"N","rarityName":"普通","categoryName":"一、物理武器","costMP":4,"sellPrice":4,"desc":"耗魔 4，造成 7 點傷害；35% 機率暴擊 ×1.8 倍。（售價 4 金）","image":"/assets/cards/axe.png"},"中暴擊斧":{"name":"中暴擊斧","baseName":"中暴擊斧","rarity":"R","rarityName":"稀有","categoryName":"一、物理武器","costMP":7,"sellPrice":9,"desc":"耗魔 7，造成 11 點傷害；55% 機率暴擊 ×1.8 倍。（售價 9 金）","image":"/assets/cards/axe.png"},"大暴擊斧":{"name":"大暴擊斧","baseName":"大暴擊斧","rarity":"SR","rarityName":"史詩","categoryName":"一、物理武器","costMP":11,"sellPrice":20,"desc":"【史詩】耗魔 11，造成 18 點傷害；80% 機率暴擊 ×2.0 倍，目標半血以下必暴擊！（售價 20 金）","image":"/assets/cards/axe.png"},"終極暴擊斧":{"name":"終極暴擊斧","baseName":"終極暴擊斧","rarity":"SSR","rarityName":"傳說","categoryName":"一、物理武器","costMP":16,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 16，造成 36 點傷害；85% 機率觸發 ×3.0 倍毀滅暴擊，濺射全敵 15 傷，擊殺補滿 MP 並抽 2 牌！（售價 50 金）","image":"/assets/cards/axe.png"},"小吸血刃":{"name":"小吸血刃","baseName":"小吸血刃","rarity":"N","rarityName":"普通","categoryName":"一、物理武器","costMP":4,"sellPrice":4,"desc":"耗魔 4，造成 7 點傷害，40% 實際傷害轉為自身 HP。（售價 4 金）","image":"/assets/cards/flame-sword.png"},"中吸血刃":{"name":"中吸血刃","baseName":"中吸血刃","rarity":"R","rarityName":"稀有","categoryName":"一、物理武器","costMP":7,"sellPrice":9,"desc":"耗魔 7，造成 11 點傷害，40% 實際傷害轉為自身 HP。（售價 9 金）","image":"/assets/cards/flame-sword.png"},"大吸血刃":{"name":"大吸血刃","baseName":"大吸血刃","rarity":"SR","rarityName":"史詩","categoryName":"一、物理武器","costMP":11,"sellPrice":20,"desc":"【史詩】耗魔 11，造成 17 點傷害並 60% 吸血，溢出治療轉為 MP！（售價 20 金）","image":"/assets/cards/flame-sword.png"},"終極吸血刃":{"name":"終極吸血刃","baseName":"終極吸血刃","rarity":"SSR","rarityName":"傳說","categoryName":"一、物理武器","costMP":16,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 16，造成 38 點傷害並 200% 超額吸血（溢出轉最大HP），強制與目標互換當前 HP 百分比並吸乾 12 MP！（售價 50 金）","image":"/assets/cards/flame-sword.png"},"小必中槍":{"name":"小必中槍","baseName":"小必中槍","rarity":"N","rarityName":"普通","categoryName":"一、物理武器","costMP":4,"sellPrice":4,"desc":"耗魔 4，造成 7 點傷害，無視閃避防具。（售價 4 金）","image":"/assets/cards/spear-fancy.png"},"中必中槍":{"name":"中必中槍","baseName":"中必中槍","rarity":"R","rarityName":"稀有","categoryName":"一、物理武器","costMP":7,"sellPrice":9,"desc":"耗魔 7，造成 11 點傷害，無視閃避防具。（售價 9 金）","image":"/assets/cards/spear-fancy.png"},"大必中槍":{"name":"大必中槍","baseName":"大必中槍","rarity":"SR","rarityName":"史詩","categoryName":"一、物理武器","costMP":11,"sellPrice":20,"desc":"【史詩】耗魔 11，造成 17 點必中傷害並追加 2 段連擊（+6 直接扣血）！（售價 20 金）","image":"/assets/cards/spear-fancy.png"},"終極必中槍":{"name":"終極必中槍","baseName":"終極必中槍","rarity":"SSR","rarityName":"傳說","categoryName":"一、物理武器","costMP":16,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 16，造成 40 點絕對必中傷害（無視閃避反彈護盾），追加目標最大 HP 35% 直接扣血斬殺並封印 2 回合！（售價 50 金）","image":"/assets/cards/spear-fancy.png"},"小火球術":{"name":"小火球術","baseName":"小火球術","rarity":"N","rarityName":"普通","categoryName":"二、元素魔法","costMP":5,"sellPrice":4,"desc":"耗魔 5，造成 6 點🔥火傷，35% 機率附加灼燒（同屬性盾擋下 100% 免疫異常）。（售價 4 金）","image":"/assets/cards/atk-fireball.png"},"中火球術":{"name":"中火球術","baseName":"中火球術","rarity":"R","rarityName":"稀有","categoryName":"二、元素魔法","costMP":8,"sellPrice":9,"desc":"耗魔 8，造成 10 點🔥火傷，55% 機率附加灼燒。（售價 9 金）","image":"/assets/cards/atk-fireball.png"},"大火球術":{"name":"大火球術","baseName":"大火球術","rarity":"SR","rarityName":"史詩","categoryName":"二、元素魔法","costMP":13,"sellPrice":20,"desc":"【史詩】耗魔 13，造成 16 點🔥火傷，80% 機率附加烈焰灼燒並濺射全敵 5 傷！（售價 20 金）","image":"/assets/cards/atk-fireball.png"},"終極火球術":{"name":"終極火球術","baseName":"終極火球術","rarity":"SSR","rarityName":"傳說","categoryName":"二、元素魔法","costMP":18,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 18，造成 34 點🔥火傷，100% 附加業火＋破甲易傷，引爆全異常（每種 +15 傷）並濺射全敵 14 傷！（售價 50 金）","image":"/assets/cards/atk-fireball.png"},"小冰凍術":{"name":"小冰凍術","baseName":"小冰凍術","rarity":"N","rarityName":"普通","categoryName":"二、元素魔法","costMP":5,"sellPrice":4,"desc":"耗魔 5，造成 6 點❄️冰傷，35% 機率凍結目標 1 回合（同屬性盾擋下 100% 免疫異常）。（售價 4 金）","image":"/assets/cards/ball-blue.png"},"中冰凍術":{"name":"中冰凍術","baseName":"中冰凍術","rarity":"R","rarityName":"稀有","categoryName":"二、元素魔法","costMP":8,"sellPrice":9,"desc":"耗魔 8，造成 10 點❄️冰傷，55% 機率凍結目標 1 回合。（售價 9 金）","image":"/assets/cards/ball-blue.png"},"大冰凍術":{"name":"大冰凍術","baseName":"大冰凍術","rarity":"SR","rarityName":"史詩","categoryName":"二、元素魔法","costMP":13,"sellPrice":20,"desc":"【史詩】耗魔 13，造成 16 點❄️冰傷，80% 機率凍結並吸取目標 3 MP！（售價 20 金）","image":"/assets/cards/ball-blue.png"},"終極冰凍術":{"name":"終極冰凍術","baseName":"終極冰凍術","rarity":"SSR","rarityName":"傳說","categoryName":"二、元素魔法","costMP":18,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 18，造成 30 點❄️冰傷，100% 冰封＋寒蝕易傷，並奪走目標最高階的 2 張手牌！（售價 50 金）","image":"/assets/cards/ball-blue.png"},"小雷擊術":{"name":"小雷擊術","baseName":"小雷擊術","rarity":"N","rarityName":"普通","categoryName":"二、元素魔法","costMP":5,"sellPrice":4,"desc":"耗魔 5，造成 6 點⚡雷傷，35% 機率附加感電麻痺（同屬性盾擋下 100% 免疫異常）。（售價 4 金）","image":"/assets/cards/atk-lightning.png"},"中雷擊術":{"name":"中雷擊術","baseName":"中雷擊術","rarity":"R","rarityName":"稀有","categoryName":"二、元素魔法","costMP":8,"sellPrice":9,"desc":"耗魔 8，造成 10 點⚡雷傷，55% 機率附加感電麻痺。（售價 9 金）","image":"/assets/cards/atk-lightning.png"},"大雷擊術":{"name":"大雷擊術","baseName":"大雷擊術","rarity":"SR","rarityName":"史詩","categoryName":"二、元素魔法","costMP":13,"sellPrice":20,"desc":"【史詩】耗魔 13，造成 16 點⚡雷傷，80% 感電麻痺並連鎖轟擊另一名敵人 8 傷！（售價 20 金）","image":"/assets/cards/atk-lightning.png"},"終極雷擊術":{"name":"終極雷擊術","baseName":"終極雷擊術","rarity":"SSR","rarityName":"傳說","categoryName":"二、元素魔法","costMP":18,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 18，造成 32 點⚡雷傷並觸發天劫 ×2.0 倍，100% 感電麻痺＋封印並連鎖全敵 15 傷！（售價 50 金）","image":"/assets/cards/atk-lightning.png"},"小劇毒術":{"name":"小劇毒術","baseName":"小劇毒術","rarity":"N","rarityName":"普通","categoryName":"二、元素魔法","costMP":5,"sellPrice":4,"desc":"耗魔 5，造成 6 點☠️毒傷，35% 機率附加劇毒（同屬性盾擋下 100% 免疫異常）。（售價 4 金）","image":"/assets/cards/potion-poison.png"},"中劇毒術":{"name":"中劇毒術","baseName":"中劇毒術","rarity":"R","rarityName":"稀有","categoryName":"二、元素魔法","costMP":8,"sellPrice":9,"desc":"耗魔 8，造成 10 點☠️毒傷，55% 機率附加劇毒。（售價 9 金）","image":"/assets/cards/potion-poison.png"},"大劇毒術":{"name":"大劇毒術","baseName":"大劇毒術","rarity":"SR","rarityName":"史詩","categoryName":"二、元素魔法","costMP":13,"sellPrice":20,"desc":"【史詩】耗魔 13，造成 15 點☠️毒傷，80% 附加致命劇毒並傳染給另 1 名敵人！（售價 20 金）","image":"/assets/cards/potion-poison.png"},"終極劇毒術":{"name":"終極劇毒術","baseName":"終極劇毒術","rarity":"SSR","rarityName":"傳說","categoryName":"二、元素魔法","costMP":18,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 18，造成 28 點☠️毒傷，立即結算 +20 真實毒傷並將「劇毒＋虛弱＋禁療」傳染全敵！（售價 50 金）","image":"/assets/cards/potion-poison.png"},"小攻擊強化":{"name":"小攻擊強化","baseName":"小攻擊強化","rarity":"N","rarityName":"普通","categoryName":"三、攻擊增幅","costMP":3,"sellPrice":4,"desc":"耗魔 3，搭配攻擊牌打出為本次攻擊追加 +4 點攻擊力。（售價 4 金）","image":"/assets/cards/ring-red.png"},"中攻擊強化":{"name":"中攻擊強化","baseName":"中攻擊強化","rarity":"R","rarityName":"稀有","categoryName":"三、攻擊增幅","costMP":6,"sellPrice":9,"desc":"耗魔 6，搭配攻擊牌打出為本次攻擊追加 +8 點攻擊力。（售價 9 金）","image":"/assets/cards/ring-red.png"},"大攻擊倍增":{"name":"大攻擊倍增","baseName":"大攻擊倍增","rarity":"SR","rarityName":"史詩","categoryName":"三、攻擊增幅","costMP":9,"sellPrice":20,"desc":"【史詩】耗魔 9，搭配攻擊牌打出使本次總攻擊力 ×1.8 倍並無視 50% 格擋！（售價 20 金）","image":"/assets/cards/ring-red.png"},"終極攻擊翻倍":{"name":"終極攻擊翻倍","baseName":"終極攻擊翻倍","rarity":"SSR","rarityName":"傳說","categoryName":"三、攻擊增幅","costMP":14,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 14，使本次總攻擊力 ×3.0 倍、賦予必中與 100% 吸血並全額返還耗魔！（售價 50 金）","image":"/assets/cards/ring-red.png"},"小防禦盾（🔥火）":{"name":"小防禦盾（🔥火）","baseName":"小防禦盾","rarity":"N","rarityName":"普通","categoryName":"四、五屬性防禦盾","costMP":3,"sellPrice":4,"desc":"耗魔 3，格擋 6 點傷害（抽到時隨機賦予火/冰/雷/毒/無屬性各20%；同屬性擋魔法100%免疫異常）。（售價 4 金）","image":"/assets/cards/buckler.png"},"小防禦盾":{"name":"小防禦盾（🔥火）","baseName":"小防禦盾","rarity":"N","rarityName":"普通","categoryName":"四、五屬性防禦盾","costMP":3,"sellPrice":4,"desc":"耗魔 3，格擋 6 點傷害（抽到時隨機賦予火/冰/雷/毒/無屬性各20%；同屬性擋魔法100%免疫異常）。（售價 4 金）","image":"/assets/cards/buckler.png"},"中防禦盾（❄️冰）":{"name":"中防禦盾（❄️冰）","baseName":"中防禦盾","rarity":"R","rarityName":"稀有","categoryName":"四、五屬性防禦盾","costMP":5,"sellPrice":9,"desc":"耗魔 5，格擋 10 點傷害（不同屬性盾牌可疊加擋無屬性物理攻擊）。（售價 9 金）","image":"/assets/cards/buckler.png"},"中防禦盾":{"name":"中防禦盾（❄️冰）","baseName":"中防禦盾","rarity":"R","rarityName":"稀有","categoryName":"四、五屬性防禦盾","costMP":5,"sellPrice":9,"desc":"耗魔 5，格擋 10 點傷害（不同屬性盾牌可疊加擋無屬性物理攻擊）。（售價 9 金）","image":"/assets/cards/buckler.png"},"大防禦盾（⚡雷）":{"name":"大防禦盾（⚡雷）","baseName":"大防禦盾","rarity":"SR","rarityName":"史詩","categoryName":"四、五屬性防禦盾","costMP":8,"sellPrice":20,"desc":"【史詩】耗魔 8，格擋 16 點傷害並反震 5 點傷害給攻擊者！（售價 20 金）","image":"/assets/cards/buckler.png"},"大防禦盾":{"name":"大防禦盾（⚡雷）","baseName":"大防禦盾","rarity":"SR","rarityName":"史詩","categoryName":"四、五屬性防禦盾","costMP":8,"sellPrice":20,"desc":"【史詩】耗魔 8，格擋 16 點傷害並反震 5 點傷害給攻擊者！（售價 20 金）","image":"/assets/cards/buckler.png"},"終極防禦盾（☠️毒）":{"name":"終極防禦盾（☠️毒）","baseName":"終極防禦盾","rarity":"SSR","rarityName":"傳說","categoryName":"四、五屬性防禦盾","costMP":13,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 13，100% 完美免疫對應攻擊，補滿 100% MP、回復 25 HP 並抽 2 牌！（售價 50 金）","image":"/assets/cards/buckler.png"},"終極防禦盾":{"name":"終極防禦盾（☠️毒）","baseName":"終極防禦盾","rarity":"SSR","rarityName":"傳說","categoryName":"四、五屬性防禦盾","costMP":13,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 13，100% 完美免疫對應攻擊，補滿 100% MP、回復 25 HP 並抽 2 牌！（售價 50 金）","image":"/assets/cards/buckler.png"},"小反彈盾（🔥火）":{"name":"小反彈盾（🔥火）","baseName":"小反彈盾","rarity":"N","rarityName":"普通","categoryName":"四、五屬性防禦盾","costMP":3,"sellPrice":4,"desc":"耗魔 3，格擋 5 點傷害並反彈 10% 敵方攻擊傷害。（售價 4 金）","image":"/assets/cards/atk-heater-shield.png"},"小反彈盾":{"name":"小反彈盾（🔥火）","baseName":"小反彈盾","rarity":"N","rarityName":"普通","categoryName":"四、五屬性防禦盾","costMP":3,"sellPrice":4,"desc":"耗魔 3，格擋 5 點傷害並反彈 10% 敵方攻擊傷害。（售價 4 金）","image":"/assets/cards/atk-heater-shield.png"},"中反彈盾（❄️冰）":{"name":"中反彈盾（❄️冰）","baseName":"中反彈盾","rarity":"R","rarityName":"稀有","categoryName":"四、五屬性防禦盾","costMP":5,"sellPrice":9,"desc":"耗魔 5，格擋 9 點傷害並反彈 30% 敵方攻擊傷害。（售價 9 金）","image":"/assets/cards/atk-heater-shield.png"},"中反彈盾":{"name":"中反彈盾（❄️冰）","baseName":"中反彈盾","rarity":"R","rarityName":"稀有","categoryName":"四、五屬性防禦盾","costMP":5,"sellPrice":9,"desc":"耗魔 5，格擋 9 點傷害並反彈 30% 敵方攻擊傷害。（售價 9 金）","image":"/assets/cards/atk-heater-shield.png"},"大反彈盾（⚡雷）":{"name":"大反彈盾（⚡雷）","baseName":"大反彈盾","rarity":"SR","rarityName":"史詩","categoryName":"四、五屬性防禦盾","costMP":8,"sellPrice":20,"desc":"【史詩】耗魔 8，格擋 14 點傷害並反彈 60% 敵方攻擊傷害！（售價 20 金）","image":"/assets/cards/atk-heater-shield.png"},"大反彈盾":{"name":"大反彈盾（⚡雷）","baseName":"大反彈盾","rarity":"SR","rarityName":"史詩","categoryName":"四、五屬性防禦盾","costMP":8,"sellPrice":20,"desc":"【史詩】耗魔 8，格擋 14 點傷害並反彈 60% 敵方攻擊傷害！（售價 20 金）","image":"/assets/cards/atk-heater-shield.png"},"終極反彈盾（☠️毒）":{"name":"終極反彈盾（☠️毒）","baseName":"終極反彈盾","rarity":"SSR","rarityName":"傳說","categoryName":"四、五屬性防禦盾","costMP":13,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 13，100% 免疫對應傷害並將敵方原始攻擊力 200% 雙倍反彈！（售價 50 金）","image":"/assets/cards/atk-heater-shield.png"},"終極反彈盾":{"name":"終極反彈盾（☠️毒）","baseName":"終極反彈盾","rarity":"SSR","rarityName":"傳說","categoryName":"四、五屬性防禦盾","costMP":13,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 13，100% 免疫對應傷害並將敵方原始攻擊力 200% 雙倍反彈！（售價 50 金）","image":"/assets/cards/atk-heater-shield.png"},"小閃避披風（🔥火）":{"name":"小閃避披風（🔥火）","baseName":"小閃避披風","rarity":"N","rarityName":"普通","categoryName":"四、五屬性防禦盾","costMP":3,"sellPrice":4,"desc":"耗魔 3，35% 機率完全閃避對應攻擊。（售價 4 金）","image":"/assets/cards/cloak-green.png"},"小閃避披風":{"name":"小閃避披風（🔥火）","baseName":"小閃避披風","rarity":"N","rarityName":"普通","categoryName":"四、五屬性防禦盾","costMP":3,"sellPrice":4,"desc":"耗魔 3，35% 機率完全閃避對應攻擊。（售價 4 金）","image":"/assets/cards/cloak-green.png"},"中閃避披風（❄️冰）":{"name":"中閃避披風（❄️冰）","baseName":"中閃避披風","rarity":"R","rarityName":"稀有","categoryName":"四、五屬性防禦盾","costMP":5,"sellPrice":9,"desc":"耗魔 5，55% 機率完全閃避對應攻擊。（售價 9 金）","image":"/assets/cards/cloak-green.png"},"中閃避披風":{"name":"中閃避披風（❄️冰）","baseName":"中閃避披風","rarity":"R","rarityName":"稀有","categoryName":"四、五屬性防禦盾","costMP":5,"sellPrice":9,"desc":"耗魔 5，55% 機率完全閃避對應攻擊。（售價 9 金）","image":"/assets/cards/cloak-green.png"},"大閃避披風（⚡雷）":{"name":"大閃避披風（⚡雷）","baseName":"大閃避披風","rarity":"SR","rarityName":"史詩","categoryName":"四、五屬性防禦盾","costMP":8,"sellPrice":20,"desc":"【史詩】耗魔 8，75% 機率完全閃避並偷取攻擊者 1 張手牌！（售價 20 金）","image":"/assets/cards/cloak-green.png"},"大閃避披風":{"name":"大閃避披風（⚡雷）","baseName":"大閃避披風","rarity":"SR","rarityName":"史詩","categoryName":"四、五屬性防禦盾","costMP":8,"sellPrice":20,"desc":"【史詩】耗魔 8，75% 機率完全閃避並偷取攻擊者 1 張手牌！（售價 20 金）","image":"/assets/cards/cloak-green.png"},"終極閃避披風（☠️毒）":{"name":"終極閃避披風（☠️毒）","baseName":"終極閃避披風","rarity":"SSR","rarityName":"傳說","categoryName":"四、五屬性防禦盾","costMP":13,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 13，100% 絕對閃避並反殺 35 點直接扣血，吸取 12 MP 並奪走最高階 2 張手牌！（售價 50 金）","image":"/assets/cards/cloak-green.png"},"終極閃避披風":{"name":"終極閃避披風（☠️毒）","baseName":"終極閃避披風","rarity":"SSR","rarityName":"傳說","categoryName":"四、五屬性防禦盾","costMP":13,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 13，100% 絕對閃避並反殺 35 點直接扣血，吸取 12 MP 並奪走最高階 2 張手牌！（售價 50 金）","image":"/assets/cards/cloak-green.png"},"小抗魔護盾（🔥火）":{"name":"小抗魔護盾（🔥火）","baseName":"小抗魔護盾","rarity":"N","rarityName":"普通","categoryName":"四、五屬性防禦盾","costMP":3,"sellPrice":4,"desc":"耗魔 3，格擋 6 點傷害；同屬性元素魔法 100% 免疫異常。（售價 4 金）","image":"/assets/cards/armor-golden.png"},"小抗魔護盾":{"name":"小抗魔護盾（🔥火）","baseName":"小抗魔護盾","rarity":"N","rarityName":"普通","categoryName":"四、五屬性防禦盾","costMP":3,"sellPrice":4,"desc":"耗魔 3，格擋 6 點傷害；同屬性元素魔法 100% 免疫異常。（售價 4 金）","image":"/assets/cards/armor-golden.png"},"中抗魔護盾（❄️冰）":{"name":"中抗魔護盾（❄️冰）","baseName":"中抗魔護盾","rarity":"R","rarityName":"稀有","categoryName":"四、五屬性防禦盾","costMP":5,"sellPrice":9,"desc":"耗魔 5，格擋 10 點傷害；同屬性元素魔法 100% 免疫異常。（售價 9 金）","image":"/assets/cards/armor-golden.png"},"中抗魔護盾":{"name":"中抗魔護盾（❄️冰）","baseName":"中抗魔護盾","rarity":"R","rarityName":"稀有","categoryName":"四、五屬性防禦盾","costMP":5,"sellPrice":9,"desc":"耗魔 5，格擋 10 點傷害；同屬性元素魔法 100% 免疫異常。（售價 9 金）","image":"/assets/cards/armor-golden.png"},"大抗魔護盾（⚡雷）":{"name":"大抗魔護盾（⚡雷）","baseName":"大抗魔護盾","rarity":"SR","rarityName":"史詩","categoryName":"四、五屬性防禦盾","costMP":8,"sellPrice":20,"desc":"【史詩】耗魔 8，格擋 15 點傷害；擋下元素魔法額外回復 8 HP！（售價 20 金）","image":"/assets/cards/armor-golden.png"},"大抗魔護盾":{"name":"大抗魔護盾（⚡雷）","baseName":"大抗魔護盾","rarity":"SR","rarityName":"史詩","categoryName":"四、五屬性防禦盾","costMP":8,"sellPrice":20,"desc":"【史詩】耗魔 8，格擋 15 點傷害；擋下元素魔法額外回復 8 HP！（售價 20 金）","image":"/assets/cards/armor-golden.png"},"終極抗魔護盾（☠️毒）":{"name":"終極抗魔護盾（☠️毒）","baseName":"終極抗魔護盾","rarity":"SSR","rarityName":"傳說","categoryName":"四、五屬性防禦盾","costMP":13,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 13，100% 吸收對應傷害轉為 150% 自身 HP/MP 並反震 18 傷！（售價 50 金）","image":"/assets/cards/armor-golden.png"},"終極抗魔護盾":{"name":"終極抗魔護盾（☠️毒）","baseName":"終極抗魔護盾","rarity":"SSR","rarityName":"傳說","categoryName":"四、五屬性防禦盾","costMP":13,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 13，100% 吸收對應傷害轉為 150% 自身 HP/MP 並反震 18 傷！（售價 50 金）","image":"/assets/cards/armor-golden.png"},"小回復藥水":{"name":"小回復藥水","baseName":"小回復藥水","rarity":"N","rarityName":"普通","categoryName":"五、生命回復","costMP":5,"sellPrice":4,"desc":"耗魔 5，立即恢復 11 點 HP。（售價 4 金）","image":"/assets/cards/potion-red.png"},"中回復藥水":{"name":"中回復藥水","baseName":"中回復藥水","rarity":"R","rarityName":"稀有","categoryName":"五、生命回復","costMP":8,"sellPrice":9,"desc":"耗魔 8，立即恢復 16 點 HP。（售價 9 金）","image":"/assets/cards/potion-red.png"},"大回復藥水":{"name":"大回復藥水","baseName":"大回復藥水","rarity":"SR","rarityName":"史詩","categoryName":"五、生命回復","costMP":12,"sellPrice":20,"desc":"【史詩】耗魔 12，回復 24 點 HP，溢出治療轉化為 +5 MP 與 +50 經驗！（售價 20 金）","image":"/assets/cards/potion-red.png"},"終極回復藥水":{"name":"終極回復藥水","baseName":"終極回復藥水","rarity":"SSR","rarityName":"傳說","categoryName":"五、生命回復","costMP":17,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 17，回滿 100% HP、最大生命上限永久 +30 並賦予【不死涅槃】免死復活護佑！（售價 50 金）","image":"/assets/cards/potion-red.png"},"小淨化聖水":{"name":"小淨化聖水","baseName":"小淨化聖水","rarity":"N","rarityName":"普通","categoryName":"五、生命回復","costMP":5,"sellPrice":4,"desc":"耗魔 5，恢復 10 點 HP 並清除所有異常狀態（含財迷）。（售價 4 金）","image":"/assets/cards/holy-water.png"},"中淨化聖水":{"name":"中淨化聖水","baseName":"中淨化聖水","rarity":"R","rarityName":"稀有","categoryName":"五、生命回復","costMP":8,"sellPrice":9,"desc":"耗魔 8，恢復 15 點 HP 並清除所有異常狀態。（售價 9 金）","image":"/assets/cards/holy-water.png"},"大淨化聖水":{"name":"大淨化聖水","baseName":"大淨化聖水","rarity":"SR","rarityName":"史詩","categoryName":"五、生命回復","costMP":12,"sellPrice":20,"desc":"【史詩】耗魔 12，回復 22 點 HP、淨化異常並額外回復 4 MP！（售價 20 金）","image":"/assets/cards/holy-water.png"},"終極淨化聖水":{"name":"終極淨化聖水","baseName":"終極淨化聖水","rarity":"SSR","rarityName":"傳說","categoryName":"五、生命回復","costMP":17,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 17，回滿 100% HP＋淨化異常，天罰聖光對全體敵人造成 28 點直接扣血＋灼燒！（售價 50 金）","image":"/assets/cards/holy-water.png"},"小魔力藥水":{"name":"小魔力藥水","baseName":"小魔力藥水","rarity":"N","rarityName":"普通","categoryName":"六、魔力金幣","costMP":0,"sellPrice":4,"desc":"免耗魔（0 MP），立即恢復 6 點 MP。（售價 4 金）","image":"/assets/cards/potion-blue.png"},"中魔力藥水":{"name":"中魔力藥水","baseName":"中魔力藥水","rarity":"R","rarityName":"稀有","categoryName":"六、魔力金幣","costMP":0,"sellPrice":9,"desc":"免耗魔（0 MP），立即恢復 10 點 MP。（售價 9 金）","image":"/assets/cards/potion-blue.png"},"大魔力藥水":{"name":"大魔力藥水","baseName":"大魔力藥水","rarity":"SR","rarityName":"史詩","categoryName":"六、魔力金幣","costMP":0,"sellPrice":20,"desc":"【史詩】免耗魔（0 MP），立即恢復 18 點 MP 並額外抽 1 張牌！（售價 20 金）","image":"/assets/cards/potion-blue.png"},"終極魔力藥水":{"name":"終極魔力藥水","baseName":"終極魔力藥水","rarity":"SSR","rarityName":"傳說","categoryName":"六、魔力金幣","costMP":0,"sellPrice":50,"desc":"【👑傳說單卡】免耗魔（0 MP），補滿 100% MP 且上限 +10，手牌全進化為紫/金卡且下張牌 0 耗魔！（售價 50 金）","image":"/assets/cards/potion-blue.png"},"小金幣寶箱":{"name":"小金幣寶箱","baseName":"小金幣寶箱","rarity":"N","rarityName":"普通","categoryName":"六、魔力金幣","costMP":4,"sellPrice":4,"desc":"耗魔 4，獲得 6 金幣並額外抽 2 張牌。（售價 4 金）","image":"/assets/cards/gold-coins-large.png"},"中金幣寶箱":{"name":"中金幣寶箱","baseName":"中金幣寶箱","rarity":"R","rarityName":"稀有","categoryName":"六、魔力金幣","costMP":6,"sellPrice":9,"desc":"耗魔 6，獲得 10 金幣並額外抽 2 張牌。（售價 9 金）","image":"/assets/cards/gold-coins-large.png"},"大金幣寶箱":{"name":"大金幣寶箱","baseName":"大金幣寶箱","rarity":"SR","rarityName":"史詩","categoryName":"六、魔力金幣","costMP":9,"sellPrice":20,"desc":"【史詩】耗魔 9，獲得 18 金幣並抽 2 張牌（保底至少 1 張紫/金卡）！（售價 20 金）","image":"/assets/cards/gold-coins-large.png"},"終極金幣寶箱":{"name":"終極金幣寶箱","baseName":"終極金幣寶箱","rarity":"SSR","rarityName":"傳說","categoryName":"六、魔力金幣","costMP":14,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 14，獲得 40 金幣、抽 3 張牌（保底 1 張金卡）且高機率獲唯一聖遺物！（售價 50 金）","image":"/assets/cards/gold-coins-large.png"},"重抽奇蹟":{"name":"重抽奇蹟","baseName":"重抽奇蹟","rarity":"R","rarityName":"稀有","categoryName":"七、奇蹟干擾","costMP":7,"sellPrice":12,"desc":"【稀有奇蹟】耗魔 7，棄掉舊牌重抽 8 張全新手牌（保底高階卡）並回復 12 MP！（售價 12 金）","image":"/assets/cards/altar.png"},"掠奪奇蹟":{"name":"掠奪奇蹟","baseName":"掠奪奇蹟","rarity":"SR","rarityName":"史詩","categoryName":"七、奇蹟干擾","costMP":10,"sellPrice":22,"desc":"【史詩奇蹟】耗魔 10，搶走指定敵人最多 30 金幣、吸取 8 MP 並奪走最高階 3 張手牌！（售價 22 金）","image":"/assets/cards/key.png"},"全隊祝福奇蹟":{"name":"全隊祝福奇蹟","baseName":"全隊祝福奇蹟","rarity":"SSR","rarityName":"傳說","categoryName":"七、奇蹟干擾","costMP":15,"sellPrice":55,"desc":"【👑傳說神恩（僅限己方）】耗魔 15，回滿 MP、+40 HP（溢出轉上限）、淨化異常、+200 經驗並獲贈 1 張金卡！（售價 55 金）","image":"/assets/cards/atk-lightbeam.png"},"全體災厄奇蹟":{"name":"全體災厄奇蹟","baseName":"全體災厄奇蹟","rarity":"SR","rarityName":"史詩","categoryName":"七、奇蹟干擾","costMP":12,"sellPrice":25,"desc":"【史詩災厄】耗魔 12，全體敵人承受 28 點直接扣血、陷入「劇毒＋業火＋凍結」三重異常並銷毀半數手牌！（售價 25 金）","image":"/assets/cards/dragonstatue.png"},"小經驗":{"name":"小經驗","baseName":"小經驗","rarity":"N","rarityName":"普通","categoryName":"八、經驗成長","costMP":3,"sellPrice":4,"desc":"耗魔 3，使用後立即獲得 55 點升級經驗值。（售價 4 金）","image":"/assets/cards/book3.png"},"中經驗":{"name":"中經驗","baseName":"中經驗","rarity":"R","rarityName":"稀有","categoryName":"八、經驗成長","costMP":5,"sellPrice":9,"desc":"耗魔 5，立即獲得 100 點經驗值並回復 2 MP。（售價 9 金）","image":"/assets/cards/book3.png"},"大經驗":{"name":"大經驗","baseName":"大經驗","rarity":"SR","rarityName":"史詩","categoryName":"八、經驗成長","costMP":8,"sellPrice":20,"desc":"【史詩】耗魔 8，獲得 180 點經驗值、抽 1 張牌並回復 4 MP！（售價 20 金）","image":"/assets/cards/book3.png"},"終極經驗":{"name":"終極經驗","baseName":"終極經驗","rarity":"SSR","rarityName":"傳說","categoryName":"八、經驗成長","costMP":12,"sellPrice":50,"desc":"【👑傳說單卡】耗魔 12，獲得 350 點經驗值、抽 2 張牌、回復 15 HP 與 8 MP！（售價 50 金）","image":"/assets/cards/book3.png"},"等價轉換":{"name":"等價轉換","baseName":"等價轉換","rarity":"R","rarityName":"稀有","categoryName":"九、交易與功能卡","costMP":4,"sellPrice":12,"desc":"【功能牌】耗魔 4，自由將 HP、MP 或金幣轉換為自己最需要的資源！（售價 12 金）","image":"/assets/cards/func-ankh.png"},"強制販賣":{"name":"強制販賣","baseName":"強制販賣","rarity":"SR","rarityName":"史詩","categoryName":"九、交易與功能卡","costMP":5,"sellPrice":15,"desc":"【功能牌・限1張】耗魔 5，可親自指定手中 1 張牌，強制賣給指定敵人並收取該卡全額售價！（售價 15 金）","image":"/assets/cards/func-ankh.png"},"強制收購":{"name":"強制收購","baseName":"強制收購","rarity":"SR","rarityName":"史詩","categoryName":"九、交易與功能卡","costMP":6,"sellPrice":15,"desc":"【功能牌・限1張】耗魔 6，指定 1 名敵人，隨機強制買走對方手中 1 張牌並支付該卡售價！（售價 15 金）","image":"/assets/cards/func-ankh.png"},"命運交換":{"name":"命運交換","baseName":"命運交換","rarity":"SR","rarityName":"史詩","categoryName":"九、交易與功能卡","costMP":7,"sellPrice":15,"desc":"【功能牌】耗魔 7，指定 1 名敵人，與對方隨機交換 2 張手牌！（售價 15 金）","image":"/assets/cards/func-ankh.png"},"純金幣卡（無作用）":{"name":"純金幣卡（無作用）","baseName":"純金幣卡（無作用）","rarity":"R","rarityName":"稀有","categoryName":"九、交易與功能卡","costMP":0,"sellPrice":18,"desc":"【純金幣卡】無戰鬥作用、無法直接打出；專用來賣給商店或搭配交易卡出售，售價 18 金幣！","image":"/assets/cards/func-ankh.png"},"豪華金磚卡（無作用）":{"name":"豪華金磚卡（無作用）","baseName":"豪華金磚卡（無作用）","rarity":"SR","rarityName":"史詩","categoryName":"九、交易與功能卡","costMP":0,"sellPrice":35,"desc":"【純金幣卡】無戰鬥作用、無法直接打出；專用來賣給商店或搭配交易卡出售，售價 35 金幣！","image":"/assets/cards/func-ankh.png"},"白笛・共鳴石":{"name":"白笛・共鳴石","baseName":"白笛・共鳴石","rarity":"N","rarityName":"普通","categoryName":"核心流派","costMP":8,"sellPrice":35,"desc":"【唯一聖遺物】耗魔 8，所有攻擊傷害永久 +4（死亡後回歸卡池）。","image":"/assets/cards/sceptre-of-fire.png"},"千人楔・結晶":{"name":"千人楔・結晶","baseName":"千人楔・結晶","rarity":"N","rarityName":"普通","categoryName":"核心流派","costMP":8,"sellPrice":35,"desc":"【唯一聖遺物】耗魔 8，最大生命上限 +35 並立即回復 35 HP。","image":"/assets/cards/ring-white.png"},"星羅羅盤":{"name":"星羅羅盤","baseName":"星羅羅盤","rarity":"N","rarityName":"普通","categoryName":"核心流派","costMP":8,"sellPrice":35,"desc":"【唯一聖遺物】耗魔 8，每回合額外恢復 3 點 MP。","image":"/assets/cards/storm-trident.png"},"避邪護符":{"name":"避邪護符","baseName":"避邪護符","rarity":"N","rarityName":"普通","categoryName":"核心流派","costMP":8,"sellPrice":35,"desc":"【唯一聖遺物】耗魔 8，每次受擊固定減傷 4 點。","image":"/assets/cards/func-ankh.png"},"吸血聖杯":{"name":"吸血聖杯","baseName":"吸血聖杯","rarity":"N","rarityName":"普通","categoryName":"核心流派","costMP":8,"sellPrice":35,"desc":"【唯一聖遺物】耗魔 8，每次造成傷害後回復 4 HP。","image":"/assets/cards/potion-red.png"},"雙詠指環":{"name":"雙詠指環","baseName":"雙詠指環","rarity":"N","rarityName":"普通","categoryName":"核心流派","costMP":8,"sellPrice":35,"desc":"【唯一聖遺物】耗魔 8，2 張以上疊加攻擊時攻擊力 +6。","image":"/assets/cards/ring-gold.png"},"精神隸屬機":{"name":"精神隸屬機","baseName":"精神隸屬機","rarity":"N","rarityName":"普通","categoryName":"核心流派","costMP":8,"sellPrice":35,"desc":"【唯一聖遺物】耗魔 8，每次獲得經驗值額外 +35。","image":"/assets/cards/book5.png"},"大地加護盾":{"name":"大地加護盾","baseName":"大地加護盾","rarity":"N","rarityName":"普通","categoryName":"核心流派","costMP":8,"sellPrice":35,"desc":"【唯一聖遺物】耗魔 8，所有防禦卡牌格擋值 +5。","image":"/assets/cards/armor-golden.png"}};

  function injectMobileStyles() {
    if (document.getElementById('mobile-rwd-styles')) return;
    const style = document.createElement('style');
    style.id = 'mobile-rwd-styles';
    style.textContent = `
      /* 觸控加速：消除行動裝置雙擊縮放延遲 */
      button, .hand-card, .relic-card, [role="button"] {
        touch-action: manipulation;
      }

      @media (max-width: 768px) {
        html, body {
          max-width: 100vw !important;
          overflow-x: hidden !important;
          -webkit-text-size-adjust: 100%;
        }

        body {
          padding-bottom: 66px !important;
        }

        #app, main, header, section,
        [class*="container"], [class*="wrapper"], [class*="lobby"],
        [class*="room"], [class*="arena"], [class*="board"], [class*="panel"] {
          max-width: 100% !important;
          min-width: 0 !important;
          box-sizing: border-box !important;
        }

        input[type="text"], input:not([type]), select {
          max-width: 100% !important;
          font-size: 16px !important;
        }

        /* ==================== 1. 放大出牌與主要行動按鈕 ==================== */
        .mobile-touch-action-btn {
          min-height: 48px !important;
          padding: 11px 18px !important;
          font-size: 15px !important;
          font-weight: 800 !important;
          border-radius: 12px !important;
          letter-spacing: 0.5px !important;
          margin: 4px 3px !important;
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 6px !important;
        }

        /* 獨立出牌按鈕在窄螢幕自動加寬，方便單手拇指點擊 */
        .mobile-touch-play-primary {
          min-width: 132px !important;
          flex: 1 1 auto !important;
        }

        /* ==================== 2. 放大目標選擇按鈕與對手卡片 ==================== */
        .mobile-touch-target-btn {
          min-height: 48px !important;
          padding: 10px 14px !important;
          font-size: 14px !important;
          font-weight: bold !important;
          border-radius: 11px !important;
          margin: 4px !important;
        }

        [class*="player-list"], [class*="opponents"], [class*="players"],
        [class*="target-list"], [class*="targets"] {
          display: flex !important;
          flex-wrap: wrap !important;
          gap: 8px !important;
          justify-content: center !important;
        }

        [class*="player-card"], [class*="opponent-card"], [class*="enemy-card"],
        [class*="target-card"], [class*="target-item"] {
          flex: 1 1 calc(50% - 10px) !important;
          min-width: 150px !important;
          min-height: 54px !important;
          max-width: 100% !important;
          padding: 10px 10px !important;
          font-size: 13px !important;
          border-radius: 12px !important;
          cursor: pointer !important;
        }

        /* 底部工具列三等分對齊 */
        #mobile-bottom-dock {
          display: block !important;
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          height: 52px;
          background: rgba(14, 12, 20, 0.96);
          border-top: 1px solid rgba(200, 157, 71, 0.4);
          z-index: 99997;
          pointer-events: none;
        }

        #p3-market-btn {
          left: 6px !important;
          bottom: 7px !important;
          width: calc(33.33% - 8px) !important;
          min-height: 38px !important;
          padding: 8px 4px !important;
          font-size: 11px !important;
          text-align: center !important;
          white-space: nowrap !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
        }

        #fx-mode-btn {
          left: calc(33.33% + 4px) !important;
          bottom: 7px !important;
          width: calc(33.33% - 8px) !important;
          min-height: 38px !important;
          padding: 8px 4px !important;
          font-size: 11px !important;
          text-align: center !important;
          white-space: nowrap !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
        }

        #rpg-audio-widget {
          right: 6px !important;
          bottom: 7px !important;
          width: calc(33.33% - 8px) !important;
        }
        #rpg-audio-toggle-btn {
          width: 100% !important;
          min-height: 38px !important;
          padding: 8px 4px !important;
          font-size: 11px !important;
          text-align: center !important;
          white-space: nowrap !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
        }
        #rpg-audio-toggle-btn span {
          display: none !important;
        }

        #rpg-audio-panel {
          position: fixed !important;
          left: 10px !important;
          right: 10px !important;
          bottom: 58px !important;
          width: auto !important;
          max-width: 360px !important;
          margin: 0 auto !important;
        }

        #p3-tactical-hud {
          bottom: 56px !important;
          width: 94vw !important;
          max-width: 94vw !important;
          white-space: normal !important;
          line-height: 1.35 !important;
          font-size: 12px !important;
          padding: 6px 10px !important;
          text-align: center !important;
        }

        #combat-callout-stage {
          top: 7% !important;
          width: 94vw !important;
        }
        .cc-banner {
          padding: 8px 10px 8px !important;
          border-radius: 12px !important;
        }
        .cc-route { gap: 4px !important; margin-bottom: 4px !important; }
        .cc-actor-pill, .cc-target-pill { font-size: 12px !important; padding: 2px 8px !important; }
        .cc-arrow { font-size: 13px !important; }
        .cc-skill { font-size: 18px !important; }
        .cc-outcome { font-size: 16px !important; }

        .p3-modal-box, [class*="modal-content"], [class*="modal-box"] {
          width: 95vw !important;
          max-width: 95vw !important;
          max-height: 82vh !important;
          padding: 14px 12px !important;
        }
        .p3-modal-title { font-size: 15px !important; }
        .p3-tab-btn { font-size: 12px !important; padding: 8px 4px !important; min-height: 40px !important; }

        .codex-item {
          min-height: 155px !important;
          max-height: 205px !important;
          padding: 8px !important;
          font-size: 12px !important;
        }
        .codex-item .codex-item-art,
        .codex-item img {
          height: 56px !important;
          max-height: 56px !important;
        }

        /* 手牌橫向滑動並禁止瀏覽器長按系統選單 */
        .hand-card, .relic-card:not(.codex-item) {
          flex: 0 0 122px !important;
          width: 122px !important;
          min-width: 122px !important;
          max-width: 122px !important;
          padding: 8px !important;
          font-size: 12px !important;
          touch-action: pan-x !important;
          user-select: none !important;
          -webkit-user-select: none !important;
          -webkit-touch-callout: none !important;
          transition: transform 0.12s ease !important;
        }
        .hand-card.p3-pressing, .relic-card.p3-pressing {
          transform: scale(0.95) !important;
        }
        .hand-card img, .relic-card:not(.codex-item) img {
          max-height: 52px !important;
          pointer-events: none !important;
        }

        #mobile-hand-hint {
          display: block !important;
          text-align: center;
          font-size: 11px;
          color: #cbb994;
          margin: 2px 0 4px;
          opacity: 0.9;
        }
      }

      @media (min-width: 769px) {
        #mobile-hand-hint { display: none !important; }
      }

      @media (max-width: 520px) {
        .p3-grid-2 { grid-template-columns: 1fr !important; }
      }

      /* ==================== 3. 長按手牌完整效果說明彈窗樣式 ==================== */
      #mobile-card-inspector {
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(6, 5, 10, 0.84);
        z-index: 100020;
        align-items: center;
        justify-content: center;
        padding: 16px;
        font-family: "Microsoft JhengHei", sans-serif;
      }
      #mobile-card-inspector.open {
        display: flex;
      }
      .mci-card-box {
        width: 100%;
        max-width: 360px;
        background: linear-gradient(180deg, #211b2e 0%, #13101c 100%);
        border: 2px solid #d4a64a;
        border-radius: 18px;
        padding: 18px;
        color: #f5efe2;
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.9);
        text-align: center;
      }
      .mci-card-box.rarity-SSR { border-color: #ffd54f; }
      .mci-card-box.rarity-SR  { border-color: #c77dff; }
      .mci-card-box.rarity-R   { border-color: #4fc3f7; }
      .mci-card-box.rarity-N   { border-color: #9e9e9e; }

      .mci-badges {
        display: flex;
        justify-content: center;
        gap: 6px;
        flex-wrap: wrap;
        margin-bottom: 10px;
      }
      .mci-badge {
        font-size: 11px;
        font-weight: bold;
        padding: 3px 9px;
        border-radius: 999px;
        background: #2d253d;
        color: #f6d37f;
        border: 1px solid #7d6230;
      }
      .mci-art {
        width: 88px;
        height: 88px;
        object-fit: contain;
        background: #100d17;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 12px;
        padding: 8px;
        margin: 0 auto 10px;
        display: block;
      }
      .mci-title {
        font-size: 19px;
        font-weight: 900;
        color: #ffffff;
        margin-bottom: 8px;
      }
      .mci-stats {
        display: flex;
        justify-content: center;
        gap: 14px;
        font-size: 13px;
        font-weight: bold;
        margin-bottom: 12px;
        padding: 6px 10px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 10px;
      }
      .mci-desc {
        font-size: 14px;
        line-height: 1.6;
        color: #efe7d6;
        text-align: left;
        background: rgba(12, 10, 18, 0.75);
        border: 1px solid rgba(200, 157, 71, 0.28);
        border-radius: 12px;
        padding: 12px;
        margin-bottom: 14px;
      }
      .mci-close-btn {
        width: 100%;
        min-height: 46px;
        background: linear-gradient(135deg, #3c2f1b 0%, #574426 100%);
        color: #ffe08a;
        border: 1.5px solid #d4a64a;
        border-radius: 12px;
        font-size: 15px;
        font-weight: bold;
        cursor: pointer;
      }
    `;
    document.head.appendChild(style);
  }

  // ==================== 標記出牌與目標選擇按鈕（放大觸控熱區） ====================
  function tagMobileTouchTargets() {
    if (window.innerWidth > 768) return;

    const primaryKeywords = ['出牌', '確認出牌', '攻擊', '防禦', '格擋', '結束回合', '跳過', '放棄', '抽牌', '抽卡', '使用'];
    const targetKeywords = ['目標', '鎖定', '選擇', '敵人', '對手', '玩家', '・'];

    document.querySelectorAll('button').forEach(btn => {
      if (btn.closest('#rpg-audio-widget, #p3-market-modal, #p3-convert-modal, #p3-forcesell-modal, #mobile-card-inspector')) return;
      if (btn.id === 'p3-market-btn' || btn.id === 'fx-mode-btn' || btn.id === 'rpg-audio-toggle-btn') return;

      const txt = (btn.textContent || '').trim();
      if (!txt) return;

      if (primaryKeywords.some(k => txt.includes(k))) {
        btn.classList.add('mobile-touch-action-btn');
        if (txt.includes('出牌') || txt.includes('攻擊') || txt.includes('防禦') || txt.includes('結束')) {
          btn.classList.add('mobile-touch-play-primary');
        }
      } else if (
        targetKeywords.some(k => txt.includes(k)) ||
        btn.closest('[class*="target"], [id*="target"], [class*="opponent"]')
      ) {
        btn.classList.add('mobile-touch-target-btn');
      }
    });
  }

  // ==================== 長按手牌完整效果說明彈窗 ====================
  function buildCardInspectorModal() {
    if (document.getElementById('mobile-card-inspector')) return;
    const modal = document.createElement('div');
    modal.id = 'mobile-card-inspector';
    modal.innerHTML = `
      <div class="mci-card-box" id="mci-box">
        <div class="mci-badges" id="mci-badges"></div>
        <img class="mci-art" id="mci-art" src="/assets/cards/sword.png" alt="卡牌圖示">
        <div class="mci-title" id="mci-title">卡牌名稱</div>
        <div class="mci-stats" id="mci-stats"></div>
        <div class="mci-desc" id="mci-desc"></div>
        <button class="mci-close-btn" id="mci-close">✕ 關閉說明</button>
      </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.id === 'mci-close') {
        modal.classList.remove('open');
      }
    });
  }

  function openCardInspectorFromElement(cardEl) {
    buildCardInspectorModal();
    const modal = document.getElementById('mobile-card-inspector');
    const box = document.getElementById('mci-box');
    const badgesEl = document.getElementById('mci-badges');
    const artEl = document.getElementById('mci-art');
    const titleEl = document.getElementById('mci-title');
    const statsEl = document.getElementById('mci-stats');
    const descEl = document.getElementById('mci-desc');

    const nameNode = cardEl.querySelector('.rc-name, .codex-name, .card-title, h4, strong');
    const rawName = (cardEl.dataset.cardName || (nameNode && nameNode.textContent) || '').trim();
    const baseName = rawName.replace(/（.*?）$/, '').trim();
    const meta = CARD_META_DB[rawName] || CARD_META_DB[baseName] || {};

    const imgNode = cardEl.querySelector('img');
    const imgSrc = (imgNode && imgNode.getAttribute('src')) || meta.image || '/assets/cards/sword.png';

    const domDescNode = cardEl.querySelector('.rc-desc, .card-desc, .desc, p');
    const domDesc = domDescNode ? domDescNode.textContent.trim() : '';

    const rarity = cardEl.dataset.rarity || meta.rarity || 'N';
    const rarityLabelMap = { N: '⚪ 普通', R: '🔵 稀有', SR: '🟣 史詩', SSR: '👑 傳說' };
    const rarityLabel = rarityLabelMap[rarity] || meta.rarityName || '普通';

    const fullText = cardEl.textContent || '';
    const mpMatch = fullText.match(/耗魔\s*(\d+)/);
    const sellMatch = fullText.match(/售\s*(\d+)\s*G/);
    const costMP = mpMatch ? Number(mpMatch[1]) : (meta.costMP ?? 0);
    const sellPrice = sellMatch ? Number(sellMatch[1]) : (meta.sellPrice ?? 5);

    box.className = 'mci-card-box rarity-' + rarity;
    badgesEl.innerHTML = `
      <span class="mci-badge">${rarityLabel}</span>
      <span class="mci-badge">${meta.categoryName || '戰鬥卡牌'}</span>
    `;
    artEl.src = imgSrc;
    titleEl.textContent = rawName || meta.name || '未知卡牌';
    statsEl.innerHTML = `
      <span style="color:#6bd4ff;">💧 消耗魔力：${costMP} MP</span>
      <span style="color:#ffe082;">💰 變賣售價：${sellPrice} G</span>
    `;

    let finalDesc = meta.desc || domDesc || fullText.replace(rawName, '').trim();
    const shieldMatch = rawName.match(/（(🔥火|❄️冰|⚡雷|☠️毒|⚪無)）/);
    if (shieldMatch) {
      finalDesc += `\n\n🛡️ 【當前盾牌屬性：${shieldMatch[1]}屬性】可疊加格擋無屬性物理攻擊；若用來抵擋相同屬性的元素魔法，可 100% 免疫異常狀態！`;
    }
    descEl.innerHTML = finalDesc.replace(/\n/g, '<br>');

    if (navigator.vibrate) {
      try { navigator.vibrate(25); } catch (e) {}
    }
    modal.classList.add('open');
  }

  function setupLongPressHandInspector() {
    let pressTimer = null;
    let startX = 0;
    let startY = 0;
    let pressingCard = null;
    let suppressNextClick = false;

    function clearPressState() {
      if (pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
      if (pressingCard) {
        pressingCard.classList.remove('p3-pressing');
        pressingCard = null;
      }
    }

    document.addEventListener('touchstart', (e) => {
      if (!e.touches || e.touches.length !== 1) return;
      const card = e.target && e.target.closest('.hand-card, .relic-card:not(.codex-item)');
      if (!card || card.closest('#codexModal, .codex-grid')) return;

      clearPressState();
      pressingCard = card;
      pressingCard.classList.add('p3-pressing');
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;

      pressTimer = setTimeout(() => {
        const targetCard = pressingCard;
        clearPressState();
        if (targetCard) {
          suppressNextClick = true;
          openCardInspectorFromElement(targetCard);
        }
      }, 420);
    }, { passive: true, capture: true });

    document.addEventListener('touchmove', (e) => {
      if (!pressTimer || !e.touches || !e.touches[0]) return;
      const dx = Math.abs(e.touches[0].clientX - startX);
      const dy = Math.abs(e.touches[0].clientY - startY);
      // 手指左右滑動選牌超過 12px 時立即取消長按，確保滑動順暢不誤觸
      if (dx > 12 || dy > 12) {
        clearPressState();
      }
    }, { passive: true, capture: true });

    document.addEventListener('touchend', clearPressState, { passive: true, capture: true });
    document.addEventListener('touchcancel', clearPressState, { passive: true, capture: true });

    // 攔截長按觸發後的放開點擊，避免誤選或取消該張手牌
    document.addEventListener('click', (e) => {
      if (suppressNextClick) {
        suppressNextClick = false;
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);

    // 阻止手機瀏覽器在手牌上彈出系統右鍵選單
    document.addEventListener('contextmenu', (e) => {
      const card = e.target && e.target.closest('.hand-card, .relic-card:not(.codex-item)');
      if (card && window.innerWidth <= 768) {
        e.preventDefault();
      }
    }, true);
  }

  function applyMobileContainerLayout() {
    const isMobile = window.innerWidth <= 768;

    let dock = document.getElementById('mobile-bottom-dock');
    if (isMobile && !dock && document.body) {
      dock = document.createElement('div');
      dock.id = 'mobile-bottom-dock';
      document.body.appendChild(dock);
    } else if (!isMobile && dock) {
      dock.remove();
    }

    const sampleHandCard = Array.from(document.querySelectorAll('.hand-card, .relic-card'))
      .find(el => !el.classList.contains('codex-item') && !el.closest('#codexModal'));
    if (sampleHandCard && sampleHandCard.parentElement) {
      const handWrap = sampleHandCard.parentElement;
      if (isMobile) {
        handWrap.style.display = 'flex';
        handWrap.style.flexWrap = 'nowrap';
        handWrap.style.overflowX = 'auto';
        handWrap.style.webkitOverflowScrolling = 'touch';
        handWrap.style.justifyContent = 'flex-start';
        handWrap.style.gap = '8px';
        handWrap.style.padding = '12px 8px 8px';
        handWrap.style.width = '100%';

        if (!document.getElementById('mobile-hand-hint') && handWrap.parentElement) {
          const hint = document.createElement('div');
          hint.id = 'mobile-hand-hint';
          hint.textContent = '💡 左右滑動切換手牌，長按任意手牌可查看完整效果說明';
          handWrap.parentElement.insertBefore(hint, handWrap);
        }
      } else {
        handWrap.style.overflowX = '';
        handWrap.style.flexWrap = '';
      }
    }

    const sampleCodex = document.querySelector('.codex-item');
    if (sampleCodex && sampleCodex.parentElement) {
      const codexGrid = sampleCodex.parentElement;
      if (isMobile) {
        codexGrid.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
        codexGrid.style.gap = '8px';
      } else {
        codexGrid.style.gridTemplateColumns = '';
        codexGrid.style.gap = '';
      }
    }

    tagMobileTouchTargets();
  }

  let layoutRaf = false;
  function scheduleMobileSync() {
    if (layoutRaf) return;
    layoutRaf = true;
    requestAnimationFrame(() => {
      layoutRaf = false;
      applyMobileContainerLayout();
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    injectMobileStyles();
    buildCardInspectorModal();
    setupLongPressHandInspector();
    scheduleMobileSync();
    window.addEventListener('resize', scheduleMobileSync);
    document.addEventListener('click', scheduleMobileSync, true);
  });
})();
