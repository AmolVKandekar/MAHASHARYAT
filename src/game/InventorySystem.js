/**
 * SHARYAT 3D Proper Inventory, Level-Unlock Gear & Missions System
 *  - 6 Equipable Categories: Bulls, Horses, Chhakda Carts, Accessories, Phetas, Nitro/Jump Kits
 *  - Specific Milestone Unlocks: New Bulls (Lv 10, 25, 45, 70, 90), New Horses (Lv 15, 30, 55, 80, 95),
 *    Carts, Horn/Jhul Accessories & Nitro Kits across Levels 1 -> 100!
 *  - Every equipped item updates BOTH real 3D Blender materials AND live racing performance stats!
 *  - 12 Progressive Sharyat Missions with live progress tracking & coin/gear rewards.
 */

export const INVENTORY_CATEGORIES = [
  { id: 'bull',        label: 'Bulls',       marathi: 'बैल जोडी',       icon: '🐂' },
  { id: 'horse',       label: 'Horses',      marathi: 'शर्यती घोडे',    icon: '🐎' },
  { id: 'cart',        label: 'Chhakda',     marathi: 'छकडा गाडा',      icon: '🛞' },
  { id: 'accessory',   label: 'Accessories', marathi: 'बैल-घोडा सजावट', icon: '🔔' },
  { id: 'pheta',       label: 'Jockey Pheta',marathi: 'फेटा व पोशाख',   icon: '👳' },
  { id: 'nitrokit',    label: 'Nitro & Jump',marathi: 'नायट्रो किट',    icon: '⚡' },
];

export const INVENTORY_ITEMS = [
  // ===================== 1. BULLS (Unlock at Lv 1, 10, 25, 45, 70, 90) =====================
  {
    id: 'bull_desi', category: 'bull', unlockLevel: 1, rarity: 'common', icon: '🐂',
    name: 'Desi Khillar', marathi: 'देसी खिल्लार',
    desc: 'Classic Maharashtra white Khillar racing pair with steady grit.',
    stats: { speed: 0, torque: 0, grip: 0, stamina: 0 },
    visuals: { bullCoat: '#ede8de', bullCoat2: '#e4ded2' },
  },
  {
    id: 'bull_pandharpuri', category: 'bull', unlockLevel: 10, rarity: 'rare', icon: '🐂',
    name: 'Pandharpuri Khillar', marathi: 'पंढरपुरी खिल्लार',
    desc: 'Unlocked at Level 10! Pearl-ivory agile sprinters built for explosive Phata launches.',
    stats: { speed: 0.04, torque: 0.06, grip: 0.02, stamina: 0.03 },
    visuals: { bullCoat: '#f7f4ec', bullCoat2: '#eee9dd' },
  },
  {
    id: 'bull_bakasur', category: 'bull', unlockLevel: 25, rarity: 'epic', icon: '🐃',
    name: 'Bakasur Champion', marathi: 'बकासूर चॅम्पियन',
    desc: 'Unlocked at Level 25! Legendary silver-ash powerhouse with relentless torque.',
    stats: { speed: 0.08, torque: 0.10, grip: 0.05, stamina: 0.06 },
    visuals: { bullCoat: '#d2cec8', bullCoat2: '#c4bfb8' },
  },
  {
    id: 'bull_mathur', category: 'bull', unlockLevel: 45, rarity: 'epic', icon: '🐂',
    name: 'Mathur Toofan', marathi: 'मथुर तुफान',
    desc: 'Unlocked at Level 45! Golden-cream storm runners famous for blistering straightaways.',
    stats: { speed: 0.12, torque: 0.11, grip: 0.06, stamina: 0.10 },
    visuals: { bullCoat: '#ead8b5', bullCoat2: '#dec9a0' },
  },
  {
    id: 'bull_sundar', category: 'bull', unlockLevel: 70, rarity: 'legendary', icon: '👑',
    name: 'Sundar Kesari', marathi: 'सुंदर केसरी',
    desc: 'Unlocked at Level 70! Radiant snow-white champion bulls dominating District & State cups.',
    stats: { speed: 0.16, torque: 0.15, grip: 0.09, stamina: 0.13 },
    visuals: { bullCoat: '#ffffff', bullCoat2: '#f2f0eb' },
  },
  {
    id: 'bull_samrat', category: 'bull', unlockLevel: 90, rarity: 'legendary', icon: '🏆',
    name: 'Hind Kesari Samrat', marathi: 'हिंद केसरी सम्राट',
    desc: 'Unlocked at Level 90! Supreme royal Khillar legends built to conquer Level 100.',
    stats: { speed: 0.21, torque: 0.20, grip: 0.12, stamina: 0.16 },
    visuals: { bullCoat: '#fff7e0', bullCoat2: '#f5e4bc' },
  },

  // ===================== 2. HORSES (Unlock at Lv 1, 15, 30, 55, 80, 95) =====================
  {
    id: 'horse_marwari', category: 'horse', unlockLevel: 1, rarity: 'common', icon: '🐎',
    name: 'Marwari Bay', marathi: 'मारवाडी तांबडा',
    desc: 'Classic chestnut bay Marwari stallion with lyre ears and balanced stride.',
    stats: { speed: 0, torque: 0, grip: 0, stamina: 0 },
    visuals: { horseCoat: '#7a3415' },
  },
  {
    id: 'horse_sindhi', category: 'horse', unlockLevel: 15, rarity: 'rare', icon: '🖤',
    name: 'Sindhi Black Storm', marathi: 'सिंधी काळा वादळ',
    desc: 'Unlocked at Level 15! Jet-black lightning runner with razor-sharp lane agility.',
    stats: { speed: 0.05, torque: 0.03, grip: 0.05, stamina: 0.04 },
    visuals: { horseCoat: '#1e1817' },
  },
  {
    id: 'horse_nukra', category: 'horse', unlockLevel: 30, rarity: 'epic', icon: '🤍',
    name: 'Nukra Snow Royal', marathi: 'नुक्रा पांढरा शाही',
    desc: 'Unlocked at Level 30! Prized pure-white Nukra stallion built for high-speed Nitro sprints.',
    stats: { speed: 0.09, torque: 0.06, grip: 0.06, stamina: 0.07 },
    visuals: { horseCoat: '#f2efe9' },
  },
  {
    id: 'horse_kathiawari', category: 'horse', unlockLevel: 55, rarity: 'epic', icon: '✨',
    name: 'Kathiawari Golden', marathi: 'काठेवाडी सोनेरी',
    desc: 'Unlocked at Level 55! Shimmering golden Palomino with effortless hurdle leap power.',
    stats: { speed: 0.13, torque: 0.09, grip: 0.08, stamina: 0.10 },
    visuals: { horseCoat: '#c9933a' },
  },
  {
    id: 'horse_chetak', category: 'horse', unlockLevel: 80, rarity: 'legendary', icon: '🔥',
    name: 'Deccan Chetak', marathi: 'दख्खन चेतक',
    desc: 'Unlocked at Level 80! Deep mahogany-copper legend unmatched in curves & monsoon mud.',
    stats: { speed: 0.17, torque: 0.12, grip: 0.12, stamina: 0.13 },
    visuals: { horseCoat: '#5c2110' },
  },
  {
    id: 'horse_maharaja', category: 'horse', unlockLevel: 95, rarity: 'legendary', icon: '👑',
    name: 'Maharaja Ashwa', marathi: 'महाराजा अश्व',
    desc: 'Unlocked at Level 95! Mythic midnight-bronze thoroughbred for the ultimate Level 100 crown.',
    stats: { speed: 0.22, torque: 0.15, grip: 0.14, stamina: 0.16 },
    visuals: { horseCoat: '#2b1b12' },
  },

  // ===================== 3. CHHAKDA CARTS (Lv 1, 5, 12, 22, 38, 60, 85) =====================
  {
    id: 'cart_teak', category: 'cart', unlockLevel: 1, rarity: 'common', icon: '🛞',
    name: 'Classic Teak Chhakda', marathi: 'सागवानी छकडा',
    desc: 'Traditional hand-carved wooden Chhakda with iron-rimmed spoked wheels.',
    stats: { speed: 0, torque: 0, grip: 0, stamina: 0 },
    visuals: { cartWood: '#6b3817', cartRim: '#d41b17', cartHub: '#f0b829' },
  },
  {
    id: 'cart_shirur', category: 'cart', unlockLevel: 5, rarity: 'rare', icon: '🛞',
    name: 'Shirur Light-Spoke', marathi: 'शिरूर हलका छकडा',
    desc: 'Unlocked at Level 5! Weight-trimmed racing axle for quicker acceleration.',
    stats: { speed: 0.03, torque: 0.04, grip: 0.02, stamina: 0 },
    visuals: { cartWood: '#7a451c', cartRim: '#ff5e00', cartHub: '#ffd43b' },
  },
  {
    id: 'cart_jatra', category: 'cart', unlockLevel: 12, rarity: 'rare', icon: '🎪',
    name: 'Kolhapur Jatra Racer', marathi: 'कोल्हापूर जत्रा गाडा',
    desc: 'Unlocked at Level 12! Crimson-and-gold painted festival chassis with wider grip balance.',
    stats: { speed: 0.05, torque: 0.05, grip: 0.05, stamina: 0 },
    visuals: { cartWood: '#592510', cartRim: '#c91229', cartHub: '#ffd747' },
  },
  {
    id: 'cart_sahyadri', category: 'cart', unlockLevel: 22, rarity: 'epic', icon: '⚙️',
    name: 'Sahyadri Steel-Rim Pro', marathi: 'सह्याद्री पोलादी गाडा',
    desc: 'Unlocked at Level 22! Precision ball-bearing hubs built for 4-cart championship heats.',
    stats: { speed: 0.08, torque: 0.06, grip: 0.08, stamina: 0.03 },
    visuals: { cartWood: '#3d281c', cartRim: '#1f70d1', cartHub: '#f5b822' },
  },
  {
    id: 'cart_kesari', category: 'cart', unlockLevel: 38, rarity: 'epic', icon: '🏅',
    name: 'Kesari Featherweight', marathi: 'केसरी वेगवान छकडा',
    desc: 'Unlocked at Level 38! Ultra-light bamboo-and-teak racing deck for high-flying jumps.',
    stats: { speed: 0.11, torque: 0.08, grip: 0.09, stamina: 0.05 },
    visuals: { cartWood: '#8c5320', cartRim: '#169647', cartHub: '#ffd43b' },
  },
  {
    id: 'cart_royal', category: 'cart', unlockLevel: 60, rarity: 'legendary', icon: '👑',
    name: 'Swarajya Gold Chhakda', marathi: 'स्वराज्य सुवर्ण गाडा',
    desc: 'Unlocked at Level 60! Ornamental gold-plated spoked racing wheels & ceremonial Bhagwa trim.',
    stats: { speed: 0.14, torque: 0.11, grip: 0.12, stamina: 0.08 },
    visuals: { cartWood: '#4a210c', cartRim: '#f5b822', cartHub: '#ff4800' },
  },
  {
    id: 'cart_samrat', category: 'cart', unlockLevel: 85, rarity: 'legendary', icon: '🏆',
    name: 'Mahasharyat Emperor Cart', marathi: 'महाशर्यत सम्राट गाडा',
    desc: 'Unlocked at Level 85! Pinnacle obsidian-and-gold engineering for 110+ km/h sprints.',
    stats: { speed: 0.18, torque: 0.14, grip: 0.15, stamina: 0.10 },
    visuals: { cartWood: '#241c18', cartRim: '#ff6600', cartHub: '#ffe052' },
  },

  // ===================== 4. ACCESSORIES (Every few levels: Lv 1, 2, 4, 7, 14, 20, 32, 50, 65, 75) =====================
  {
    id: 'acc_basic', category: 'accessory', unlockLevel: 1, rarity: 'common', icon: '🔔',
    name: 'Cotton Jhul & Red Tips', marathi: 'साधी झूल व शेंदूर',
    desc: 'Traditional vermilion horn tips and saffron festival saddle cloth.',
    stats: { speed: 0, torque: 0, grip: 0, stamina: 0 },
    visuals: { jhulColor: '#f76b0c', hornTip: '#eb3012', brassColor: '#f2bd2e' },
  },
  {
    id: 'acc_shendur', category: 'accessory', unlockLevel: 2, rarity: 'common', icon: '🎨',
    name: 'Shendur & Gonda Tassels', marathi: 'शेंदूर व गोंडे',
    desc: 'Unlocked at Level 2! Festive bright crimson horn paint & silk forehead gonda.',
    stats: { speed: 0.015, torque: 0.02, grip: 0, stamina: 0.02 },
    visuals: { jhulColor: '#d91636', hornTip: '#ff2200', brassColor: '#f5c236' },
  },
  {
    id: 'acc_ghungharmal', category: 'accessory', unlockLevel: 4, rarity: 'rare', icon: '🔔',
    name: 'Brass Ghungharmal Collar', marathi: 'पितळी घुंगरमाळ',
    desc: 'Unlocked at Level 4! Chiming brass neck bells that energize your bulls’ stride cadence.',
    stats: { speed: 0.025, torque: 0.03, grip: 0.01, stamina: 0.04 },
    visuals: { jhulColor: '#ff7700', hornTip: '#ffd026', brassColor: '#ffe052' },
  },
  {
    id: 'acc_velvet_jhul', category: 'accessory', unlockLevel: 7, rarity: 'rare', icon: '🧣',
    name: 'Royal Velvet Jhul', marathi: 'मखमली शाही झूल',
    desc: 'Unlocked at Level 7! Embroidered royal-blue & gold racing saddlecloth.',
    stats: { speed: 0.035, torque: 0.03, grip: 0.02, stamina: 0.06 },
    visuals: { jhulColor: '#1d5cd6', hornTip: '#ffaa00', brassColor: '#ffd43b' },
  },
  {
    id: 'acc_silk_lagam', category: 'accessory', unlockLevel: 14, rarity: 'epic', icon: '🎗️',
    name: 'Marwari Silk Lagam', marathi: 'रेशमी लगाम व साज',
    desc: 'Unlocked at Level 14! Crisp emerald & gold racing harness improving steer grip.',
    stats: { speed: 0.045, torque: 0.04, grip: 0.06, stamina: 0.06 },
    visuals: { jhulColor: '#148f48', hornTip: '#ffd747', brassColor: '#ffe36e' },
  },
  {
    id: 'acc_gold_horns', category: 'accessory', unlockLevel: 20, rarity: 'epic', icon: '🥇',
    name: 'Gold Horn Caps & Bells', marathi: 'सोन्याचे शिंग टोप',
    desc: 'Unlocked at Level 20! Gleaming golden horn tips & ceremonial crimson Jhul.',
    stats: { speed: 0.06, torque: 0.06, grip: 0.05, stamina: 0.08 },
    visuals: { jhulColor: '#b80f28', hornTip: '#ffd83d', brassColor: '#ffdf4d' },
  },
  {
    id: 'acc_gulal_regalia', category: 'accessory', unlockLevel: 32, rarity: 'epic', icon: '🌸',
    name: 'Gulal Victory Regalia', marathi: 'गुलाल विजयी साज',
    desc: 'Unlocked at Level 32! Vibrant Gulal-magenta & gold championship attire.',
    stats: { speed: 0.075, torque: 0.07, grip: 0.06, stamina: 0.10 },
    visuals: { jhulColor: '#e01b78', hornTip: '#ff5e00', brassColor: '#ffe35c' },
  },
  {
    id: 'acc_sahyadri_crown', category: 'accessory', unlockLevel: 50, rarity: 'legendary', icon: '👑',
    name: 'Sahyadri Kesari Ornament', marathi: 'सह्याद्री केसरी साज',
    desc: 'Unlocked at Level 50! Radiant Bhagwa-gold championship armor & shimmering brass bells.',
    stats: { speed: 0.10, torque: 0.10, grip: 0.08, stamina: 0.12 },
    visuals: { jhulColor: '#ff5500', hornTip: '#ffe666', brassColor: '#fff080' },
  },
  {
    id: 'acc_emperor_jewels', category: 'accessory', unlockLevel: 75, rarity: 'legendary', icon: '💎',
    name: 'Hind Kesari Royal Jewels', marathi: 'हिंद केसरी सुवर्ण साज',
    desc: 'Unlocked at Level 75! Legendary solid-gold ornaments revered across all 10 maidans.',
    stats: { speed: 0.13, torque: 0.12, grip: 0.11, stamina: 0.15 },
    visuals: { jhulColor: '#f5b800', hornTip: '#ff1e42', brassColor: '#fff599' },
  },

  // ===================== 5. JOCKEY PHETA & ATTIRE (Lv 1, 3, 8, 18, 35, 62) =====================
  {
    id: 'pheta_bhagwa', category: 'pheta', unlockLevel: 1, rarity: 'common', icon: '👳',
    name: 'Bhagwa Marathi Pheta', marathi: 'भगवा मराठमोळा फेटा',
    desc: 'Classic saffron Pheta with crimson Nehru Bandi.',
    stats: { speed: 0, torque: 0, grip: 0, stamina: 0 },
    visuals: { pheta: '#ff6600', vest: '#b81818', trim: '#d91c1c' },
  },
  {
    id: 'pheta_crimson', category: 'pheta', unlockLevel: 3, rarity: 'common', icon: '👳',
    name: 'Karveer Royal Red Pheta', marathi: 'करवीर लाल फेटा',
    desc: 'Unlocked at Level 3! Traditional Kolhapuri royal crimson turban (+2% Stamina).',
    stats: { speed: 0.01, torque: 0.01, grip: 0.01, stamina: 0.03 },
    visuals: { pheta: '#d91636', vest: '#7a1020', trim: '#f5b822' },
  },
  {
    id: 'pheta_marigold', category: 'pheta', unlockLevel: 8, rarity: 'rare', icon: '🌼',
    name: 'Haldi Marigold Pheta', marathi: 'हळदी पिवळा फेटा',
    desc: 'Unlocked at Level 8! Festive yellow Pheta with vermilion Bandi (+3% Speed & Grip).',
    stats: { speed: 0.025, torque: 0.02, grip: 0.03, stamina: 0.04 },
    visuals: { pheta: '#f5a800', vest: '#9e3808', trim: '#ff5500' },
  },
  {
    id: 'pheta_emerald', category: 'pheta', unlockLevel: 18, rarity: 'epic', icon: '💚',
    name: 'Sahyadri Emerald Pheta', marathi: 'सह्याद्री हिरवा फेटा',
    desc: 'Unlocked at Level 18! Deep forest green turban with gold crest (+4% All Stats).',
    stats: { speed: 0.04, torque: 0.04, grip: 0.04, stamina: 0.05 },
    visuals: { pheta: '#179647', vest: '#0e5c2c', trim: '#ffd43b' },
  },
  {
    id: 'pheta_royal', category: 'pheta', unlockLevel: 35, rarity: 'epic', icon: '💙',
    name: 'Deccan Royal Blue Pheta', marathi: 'शाही निळा फेटा',
    desc: 'Unlocked at Level 35! Championship navy-blue Bandi & vibrant royal Pheta.',
    stats: { speed: 0.055, torque: 0.05, grip: 0.05, stamina: 0.07 },
    visuals: { pheta: '#1d6ce0', vest: '#133d82', trim: '#ff9500' },
  },
  {
    id: 'pheta_gulal', category: 'pheta', unlockLevel: 62, rarity: 'legendary', icon: '👑',
    name: 'Samrat Gulal Pheta', marathi: 'सम्राट गुलाल फेटा',
    desc: 'Unlocked at Level 62! Iconic magenta-gulal champion turban worn by Kesari winners.',
    stats: { speed: 0.08, torque: 0.07, grip: 0.08, stamina: 0.10 },
    visuals: { pheta: '#e02479', vest: '#6e0d3a', trim: '#ffd83d' },
  },

  // ===================== 6. NITRO & JUMP KITS (Lv 1, 6, 16, 28, 42, 68, 88) =====================
  {
    id: 'kit_standard', category: 'nitrokit', unlockLevel: 1, rarity: 'common', icon: '⚡',
    name: 'Standard Haak & Nitro', marathi: 'साधा नायट्रो किट',
    desc: 'Standard 3.5s Timed Nitro surge & standard Jump height.',
    stats: { nitroDur: 3.5, nitroChargeRate: 1.0, jumpPower: 1.0 },
    visuals: {},
  },
  {
    id: 'kit_breeze', category: 'nitrokit', unlockLevel: 6, rarity: 'rare', icon: '💨',
    name: 'Vayu Sprint Pack', marathi: 'वायू झंझावात किट',
    desc: 'Unlocked at Level 6! 4.0s Timed Nitro & +15% faster recharge.',
    stats: { nitroDur: 4.0, nitroChargeRate: 1.15, jumpPower: 1.04 },
    visuals: {},
  },
  {
    id: 'kit_leap', category: 'nitrokit', unlockLevel: 16, rarity: 'rare', icon: '🦘',
    name: 'Wagh Zep Jump Kit', marathi: 'वाघ झेप उडी किट',
    desc: 'Unlocked at Level 16! Higher Jump leaps (+10% jump arc) + 4.3s Nitro.',
    stats: { nitroDur: 4.3, nitroChargeRate: 1.22, jumpPower: 1.10 },
    visuals: {},
  },
  {
    id: 'kit_agni', category: 'nitrokit', unlockLevel: 28, rarity: 'epic', icon: '🔥',
    name: 'Agni Toofan Nitro', marathi: 'अग्नी तुफान नायट्रो',
    desc: 'Unlocked at Level 28! Blazing 4.7s Timed Nitro surge + rapid hurdle charge.',
    stats: { nitroDur: 4.7, nitroChargeRate: 1.32, jumpPower: 1.12 },
    visuals: {},
  },
  {
    id: 'kit_thunder', category: 'nitrokit', unlockLevel: 42, rarity: 'epic', icon: '⚡',
    name: 'Vij Kadak Turbo', marathi: 'वीज कडक टर्बो किट',
    desc: 'Unlocked at Level 42! 5.0s Timed Nitro + elite airborne leap control.',
    stats: { nitroDur: 5.0, nitroChargeRate: 1.42, jumpPower: 1.15 },
    visuals: {},
  },
  {
    id: 'kit_kesari', category: 'nitrokit', unlockLevel: 68, rarity: 'legendary', icon: '☄️',
    name: 'Kesari Comet Overdrive', marathi: 'केसरी महानायट्रो',
    desc: 'Unlocked at Level 68! 5.4s Sustained Nitro Overdrive + super leap.',
    stats: { nitroDur: 5.4, nitroChargeRate: 1.55, jumpPower: 1.18 },
    visuals: {},
  },
  {
    id: 'kit_samrat', category: 'nitrokit', unlockLevel: 88, rarity: 'legendary', icon: '👑',
    name: 'Samrat Supreme Nitro', marathi: 'सम्राट सर्वोत्तम किट',
    desc: 'Unlocked at Level 88! Maximum 5.8s Timed Nitro & unstoppable hurdle mastery.',
    stats: { nitroDur: 5.8, nitroChargeRate: 1.70, jumpPower: 1.22 },
    visuals: {},
  },
];

// Progressive Sharyat Missions with live progress & reward claims!
export const SHARYAT_MISSIONS = [
  { id: 'm_first_win',     icon: '🏆', title: 'Win Your First Sharyat',           marathi: 'पहिला गुलाल उधळा',             target: 1,   rewardCoins: 300,  rewardTag: '300 Coins + Lv 2 Horn Paint',    progress: (p, c) => p.stats.wins },
  { id: 'm_jump_3',        icon: '🦘', title: 'Leap 3 Times Over Track Hazards',  marathi: '३ उड्या मारा (Jump / Caps)',   target: 3,   rewardCoins: 250,  rewardTag: '250 Coins',                      progress: (p) => p.stats.totalJumps },
  { id: 'm_hurdle_3',      icon: '⚡', title: 'Clear 3 Track Hurdles Cleanly',    marathi: '३ अडथळे पार करा',              target: 3,   rewardCoins: 400,  rewardTag: '400 Coins + Nitro Mastery',      progress: (p) => p.stats.cleanHurdles },
  { id: 'm_nitro_3',       icon: '🔥', title: 'Ignite Timed Nitro 3 Times',       marathi: '३ वेळा झंझावात नायट्रो वापरा', target: 3,   rewardCoins: 350,  rewardTag: '350 Coins',                      progress: (p) => p.stats.totalNitros },
  { id: 'm_rainy_win',     icon: '🌧️', title: 'Win a Rainy Monsoon Race',         marathi: 'पावसाळी शर्यत जिंका',          target: 1,   rewardCoins: 500,  rewardTag: '500 Coins + Mud Mastery',        progress: (p) => p.stats.rainyWins || 0 },
  { id: 'm_lv10_bull',     icon: '🐂', title: 'Reach Level 10 (Pandharpuri Bull)',marathi: 'लेव्हल १० — पंढरपुरी खिल्लार', target: 10,  rewardCoins: 800,  rewardTag: 'Unlocks Pandharpuri Khillar!',   progress: (p, c) => c.highestUnlocked },
  { id: 'm_lv15_horse',    icon: '🐎', title: 'Reach Level 15 (Sindhi Horse)',    marathi: 'लेव्हल १५ — सिंधी काळा घोडा',  target: 15,  rewardCoins: 1000, rewardTag: 'Unlocks Sindhi Black Horse!',    progress: (p, c) => c.highestUnlocked },
  { id: 'm_lv25_bakasur',  icon: '🐃', title: 'Reach Level 25 (Bakasur Bull)',    marathi: 'लेव्हल २५ — बकासूर चॅम्पियन',   target: 25,  rewardCoins: 1500, rewardTag: 'Unlocks Bakasur Champion!',      progress: (p, c) => c.highestUnlocked },
  { id: 'm_lv30_nukra',    icon: '🤍', title: 'Reach Level 30 (Nukra Horse)',     marathi: 'लेव्हल ३० — नुक्रा शाही घोडा', target: 30,  rewardCoins: 1800, rewardTag: 'Unlocks Nukra Snow Horse!',      progress: (p, c) => c.highestUnlocked },
  { id: 'm_speed_110',     icon: '💨', title: 'Break 110 KM/H with Nitro',        marathi: '११०+ वेगाचा विक्रम',           target: 110, rewardCoins: 1200, rewardTag: '1200 Coins',                     progress: (p) => p.stats.topSpeedKmh },
  { id: 'm_lv50_sahyadri', icon: '🛡️', title: 'Reach Level 50 (Sahyadri Veer)',   marathi: 'लेव्हल ५० पार करा',            target: 50,  rewardCoins: 3000, rewardTag: 'Unlocks Sahyadri Regalia!',      progress: (p, c) => c.highestUnlocked },
  { id: 'm_lv100_emperor', icon: '👑', title: 'Conquer Level 100 Grand Finale',   marathi: 'लेव्हल १०० — महाशर्यत सम्राट', target: 100, rewardCoins: 9999, rewardTag: 'Ultimate Hind Kesari Crown!',    progress: (p, c) => (c.records[100] && c.records[100].bestRank === 1 ? 100 : c.highestUnlocked - 1) },
];

const INV_STORAGE_KEY = 'sharyat3d_inventory_v3';

export class InventoryManager {
  constructor() {
    this.coins = 500;
    this.unlockAllGear = false;
    this.equipped = {
      bull: 'bull_desi',
      horse: 'horse_marwari',
      cart: 'cart_teak',
      accessory: 'acc_basic',
      pheta: 'pheta_bhagwa',
      nitrokit: 'kit_standard',
    };
    this.claimedMissions = {};
    this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(INV_STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.coins === 'number') this.coins = d.coins;
      if (typeof d.unlockAllGear === 'boolean') this.unlockAllGear = d.unlockAllGear;
      if (d.equipped && typeof d.equipped === 'object') {
        this.equipped = { ...this.equipped, ...d.equipped };
      }
      if (d.claimedMissions && typeof d.claimedMissions === 'object') {
        this.claimedMissions = d.claimedMissions;
      }
    } catch {
      // Ignore storage errors
    }
  }

  save() {
    try {
      localStorage.setItem(
        INV_STORAGE_KEY,
        JSON.stringify({
          coins: this.coins,
          unlockAllGear: this.unlockAllGear,
          equipped: this.equipped,
          claimedMissions: this.claimedMissions,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }

  isItemUnlocked(item, highestLevelUnlocked) {
    return this.unlockAllGear || highestLevelUnlocked >= item.unlockLevel;
  }

  validateLoadout(highestLevelUnlocked) {
    let changed = false;
    for (const [category, id] of Object.entries(this.equipped)) {
      const item = INVENTORY_ITEMS.find(it => it.category === category && it.id === id);
      if (item && this.isItemUnlocked(item, highestLevelUnlocked)) continue;
      const base = INVENTORY_ITEMS.find(it => it.category === category && it.unlockLevel === 1);
      if (base) this.equipped[category] = base.id;
      else delete this.equipped[category];
      changed = true;
    }
    if (changed) this.save();
  }

  getEquippedItem(category) {
    const id = this.equipped[category];
    return INVENTORY_ITEMS.find((it) => it.id === id) || INVENTORY_ITEMS.find((it) => it.category === category);
  }

  equip(itemId, highestLevelUnlocked) {
    const item = INVENTORY_ITEMS.find((it) => it.id === itemId);
    if (!item || !this.isItemUnlocked(item, highestLevelUnlocked)) return false;
    this.equipped[item.category] = item.id;
    this.save();
    return true;
  }

  setUnlockAllGear(enabled) {
    this.unlockAllGear = Boolean(enabled);
    this.save();
  }

  addCoins(amount) {
    this.coins += Math.round(amount);
    this.save();
  }

  claimMission(missionId, profile, career) {
    const m = SHARYAT_MISSIONS.find((x) => x.id === missionId);
    if (!m || this.claimedMissions[missionId]) return false;
    if (m.progress(profile, career) < m.target) return false;
    this.claimedMissions[missionId] = true;
    this.coins += m.rewardCoins;
    this.save();
    return true;
  }

  getNewlyUnlockedItemsAtLevel(level) {
    return INVENTORY_ITEMS.filter((it) => it.unlockLevel === level);
  }

  getNextMilestoneReward(currentLevel) {
    return INVENTORY_ITEMS.find((it) => it.unlockLevel > currentLevel) || null;
  }

  /**
   * Aggregates all equipped Bull, Horse, Chhakda, Accessory, Pheta & Nitro Kit bonuses + 3D visuals!
   */
  getLoadoutBonuses(raceMode) {
    const bull = this.getEquippedItem('bull');
    const horse = this.getEquippedItem('horse');
    const cart = this.getEquippedItem('cart');
    const acc = this.getEquippedItem('accessory');
    const pheta = this.getEquippedItem('pheta');
    const kit = this.getEquippedItem('nitrokit');

    const animalSources = raceMode === 'ghodabail' ? [bull, horse] : [bull];
    const allStatItems = [...animalSources, cart, acc, pheta];

    let speedBonus = 0;
    let torqueBonus = 0;
    let gripBonus = 0;
    let staminaBonus = 0;

    for (const item of allStatItems) {
      if (!item || !item.stats) continue;
      speedBonus += item.stats.speed || 0;
      torqueBonus += item.stats.torque || 0;
      gripBonus += item.stats.grip || 0;
      staminaBonus += item.stats.stamina || 0;
    }

    // Average animal bonus in ghoda-bail so neither mode is overpowered
    if (raceMode === 'ghodabail') {
      speedBonus -= (bull.stats.speed || 0) * 0.45;
      torqueBonus -= (horse.stats.torque || 0) * 0.45;
    }

    return {
      speedMult: 1 + speedBonus,
      torqueMult: 1 + torqueBonus,
      gripMult: 1 + gripBonus,
      staminaMult: 1 + staminaBonus,
      nitroDuration: kit?.stats?.nitroDur ?? 3.5,
      nitroChargeRate: kit?.stats?.nitroChargeRate ?? 1.0,
      jumpPower: kit?.stats?.jumpPower ?? 1.0,
      visuals: {
        bullCoat: bull.visuals.bullCoat,
        bullCoat2: bull.visuals.bullCoat2,
        horseCoat: horse.visuals.horseCoat,
        cartWood: cart.visuals.cartWood,
        cartRim: cart.visuals.cartRim,
        cartHub: cart.visuals.cartHub,
        jhulColor: acc.visuals.jhulColor,
        hornTip: acc.visuals.hornTip,
        brassColor: acc.visuals.brassColor,
        pheta: pheta.visuals.pheta,
        vest: pheta.visuals.vest,
        trim: pheta.visuals.trim,
      },
      items: { bull, horse, cart, acc, pheta, kit },
    };
  }
}
