// Pickleball Fever 3D — Cyber Robot Neon Edition: 4 Distinct Rigged .GLB Robots, Neon Court & USAP Rules

// Official USAP Pickleball Court Dimensions: 20ft × 44ft (6.10m × 13.42m), 7ft (2.13m) Kitchen, 34"/36" (0.86m/0.91m) Net!
export const COURT = {
  WIDTH: 6.10,
  LENGTH: 13.42,
  HALF_W: 3.05,
  HALF_L: 6.71,
  KITCHEN_DEPTH: 2.13,
  NET_HEIGHT_CENTER: 0.86,
  NET_HEIGHT_SIDE: 0.91,
  APRON_W: 13.8,
  APRON_L: 22.4,
  PLAYABLE_X: 5.2,
  PLAYABLE_Z: 9.2,
};

export const PHYSICS = {
  GRAVITY: 17.5,
  BALL_RADIUS: 0.15,
  BOUNCE_RESTITUTION: 0.72,
  AIR_DRAG: 0.06,
  HIT_REACH_XZ: 1.78,
  HIT_REACH_Y: 2.75,
  LUNGE_MAGNET_XZ: 2.35,
  SWING_ACTIVE_WINDOW: 0.24,
  CHARGE_TIME_MAX: 0.75,
  FEVER_MAX: 100,
  WIN_SCORE: 11,
  WIN_BY: 2,
};

export const COURT_THEMES = [
  {
    id: 'neon',
    icon: '🌃',
    name: { zh: '賽博霓虹夜場', en: 'Cyber Neon Arena' },
    skyTop: '#020617',
    skyMid: '#0b1126',
    skyBottom: '#1e1b4b',
    fogColor: 0x090f24,
    deckColor: '#0f172a',
    waterColor: 0x050a18,
    apronColor: 0x090f1f,
    courtTop: '#0c162d',
    courtMid: '#10203d',
    kitchenColor: '#221034',
    neonLineHex: 0x00d9e8,       // Calm Electric Cyan outer lines
    neonKitchenHex: 0xe8388a,    // Calm Neon Rose-Magenta Kitchen NVZ lines
    neonNetHex: 0x38bdf8,
    sunColor: 0xdbeafe,
    sunIntensity: 1.32,
    hemiSky: 0x818cf8,
    hemiGround: 0x0f172a,
    lampGlow: 0x00f5ff,
    skylineColor: 0x0b1120,
    windowGlow: 0xff2e97,
  },
  {
    id: 'sunset',
    icon: '🌅',
    name: { zh: '日落蒸氣波主場', en: 'Synthwave Sunset' },
    skyTop: '#1e1b4b',
    skyMid: '#831843',
    skyBottom: '#f97316',
    fogColor: 0x4c1d45,
    deckColor: '#1f1635',
    waterColor: 0x2e1065,
    apronColor: 0x1e1338,
    courtTop: '#172554',
    courtMid: '#1e3a8a',
    kitchenColor: '#581c3a',
    neonLineHex: 0xffe600,       // Electric Gold outer lines
    neonKitchenHex: 0xff3b7f,    // Neon Coral-Pink Kitchen lines
    neonNetHex: 0xfacc15,
    sunColor: 0xffb36b,
    sunIntensity: 2.0,
    hemiSky: 0xfde68a,
    hemiGround: 0x2e1065,
    lampGlow: 0xfacc15,
    skylineColor: 0x1e1b4b,
    windowGlow: 0xfbbf24,
  },
  {
    id: 'sunny',
    icon: '⚡',
    name: { zh: '未來競技白晝館', en: 'Future Pro Stadium' },
    skyTop: '#0369a1',
    skyMid: '#0284c7',
    skyBottom: '#bae6fd',
    fogColor: 0x7dd3fc,
    deckColor: '#1e293b',
    waterColor: 0x0369a1,
    apronColor: 0x0f2942,
    courtTop: '#17386b',
    courtMid: '#1d4ed8',
    kitchenColor: '#0f5c6e',
    neonLineHex: 0x38f9ff,       // Bright Cyan Neon lines
    neonKitchenHex: 0x00ffaa,    // Neon Mint Kitchen lines
    neonNetHex: 0x00f5ff,
    sunColor: 0xfff8eb,
    sunIntensity: 2.05,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x1e293b,
    lampGlow: 0x38f9ff,
    skylineColor: 0x334155,
    windowGlow: 0x38bdf8,
  },
];

export const SKILLS = [
  {
    id: 'inferno_smash',
    icon: '🔥',
    name: { zh: '火焰爆殺球', en: 'Inferno Smash' },
    desc: {
      zh: '超高速烈焰火球＋衝擊波，逼出對手失衡高球！',
      en: 'Blazing fireball with shockwave that forces weak Pop-Ups!',
    },
    color: '#ff4d2e',
    hex: 0xff4d2e,
  },
  {
    id: 'phantom_curve',
    icon: '🌀',
    name: { zh: '幻影分身球', en: 'Phantom Mirage' },
    desc: {
      zh: '一次射出 3 粒全息幻影球！過網假球爆散、真球空間躍遷瞬移直插空檔！',
      en: 'Fires 3 holographic mirage balls! Decoys shatter at the net while the real ball warps into open court!',
    },
    color: '#d946ef',
    hex: 0xd946ef,
  },
  {
    id: 'cryo_freeze',
    icon: '❄️',
    name: { zh: '冰凍領域', en: 'Cryo Freeze' },
    desc: {
      zh: '落點展開 2.45m 極寒冰陣，大幅減速對手 5.5 秒！',
      en: 'Spawns a 2.45m frost zone slowing opponents for 5.5s!',
    },
    color: '#00f5ff',
    hex: 0x00f5ff,
  },
  {
    id: 'volt_zone',
    icon: '⚡',
    name: { zh: '雷電超載', en: 'Volt Overdrive' },
    desc: {
      zh: '天雷加身 7.5 秒！移速・力量・旋轉・控球・範圍全屬性大幅 UP，免疫冰凍硬直！',
      en: '7.5s Electric Overdrive! Massive ALL-STATS UP (Speed, Power, Spin, Reach) + Freeze/Stun Immunity!',
    },
    color: '#facc15',
    hex: 0xfacc15,
  },
];

// 4 Distinct Custom Cyber Robots (All Real 19k-Tri Rigged .GLB Robot Models with Unique Metallic & Neon Paint!)
export const PLAYSTYLES = [
  {
    id: 'power',
    modelUrl: './assets/models/humanoid-robot.glb',
    modelScale: 1.08,
    armorTint: 0xdc2626,      // Metallic Crimson-Red Heavy Armor
    emissiveHex: 0xff3b00,    // Glowing Lava Orange-Red Core
    emissiveIntensity: 0.22,
    metalnessAdd: 0.25,
    badge: { zh: '🔥 力量型', en: '🔥 POWER' },
    name: { zh: '紅蓮 · TITAN-01', en: 'TITAN-01' },
    tagline: {
      zh: '重砲壓制機甲！平抽同扣殺球速最猛，易逼出失衡高球！',
      en: 'Heavy crimson mech! Fastest drives & crushing smashes.',
    },
    paddleLabel: { zh: '加長重砲碳纖拍', en: 'Elongated Power' },
    defaultSkill: 'inferno_smash',
    themeColor: '#ff4d2e',
    themeSecondary: '#fbbf24',
    color: 0xdc2626,
    accent: 0xff5500,
    bodyType: 'power',
    paddleShape: 'elongated',
    stats: { power: 96, spin: 52, speed: 74, control: 72 },
    speed: 5.5,
    power: 1.18,
    spinCurve: 2.4,
    reach: 0.96,
    control: 0.92,
    chargeSpeed: 1.25,
    skill: SKILLS[0],
  },
  {
    id: 'technique',
    modelUrl: './assets/models/glossy-white-android-robot.glb',
    modelScale: 1.03,
    armorTint: 0xa855f7,      // Metallic Cyber-Violet Gloss Armor
    emissiveHex: 0xd946ef,    // Neon Magenta Glow
    emissiveIntensity: 0.20,
    metalnessAdd: 0.20,
    badge: { zh: '🌀 技術型', en: '🌀 TECHNIQUE' },
    name: { zh: '紫電 · PHANTOM-X', en: 'PHANTOM-X' },
    tagline: {
      zh: '魔球旋風機體！按左右揮拍自帶香蕉側旋，吊球極貼網！',
      en: 'Sleek violet android! Wicked banana curves & tight dinks.',
    },
    paddleLabel: { zh: '咬球磨砂旋球拍', en: 'Raw Carbon Spin' },
    defaultSkill: 'phantom_curve',
    themeColor: '#d946ef',
    themeSecondary: '#00f5ff',
    color: 0x9333ea,
    accent: 0xe879f9,
    bodyType: 'technique',
    paddleShape: 'teardrop',
    stats: { power: 72, spin: 98, speed: 84, control: 95 },
    speed: 6.0,
    power: 0.98,
    spinCurve: 9.2,
    reach: 0.98,
    control: 1.25,
    chargeSpeed: 1.05,
    skill: SKILLS[1],
  },
  {
    id: 'allround',
    modelUrl: './assets/models/humanoid-robot.glb',
    modelScale: 1.01,
    armorTint: 0xfacc15,      // Brushed Cyber-Gold & Titanium Striker
    emissiveHex: 0xf59e0b,    // Electric Amber Glow
    emissiveIntensity: 0.16,
    metalnessAdd: 0.28,
    badge: { zh: '⚡ 平均型', en: '⚡ ALL-ROUND' },
    name: { zh: '金鋒 · NOVA-7', en: 'NOVA-7' },
    tagline: {
      zh: '全能黃金先鋒！跑速最快、反應靈活，力量與微旋兼備！',
      en: 'Gold cyber striker! Highest speed & balanced all-court play.',
    },
    paddleLabel: { zh: '寬甜區全能拍', en: 'Widebody Hybrid' },
    defaultSkill: 'volt_zone',
    themeColor: '#facc15',
    themeSecondary: '#38bdf8',
    color: 0xeab308,
    accent: 0xffe600,
    bodyType: 'allround',
    paddleShape: 'widebody',
    stats: { power: 84, spin: 80, speed: 94, control: 88 },
    speed: 6.35,
    power: 1.06,
    spinCurve: 4.8,
    reach: 1.02,
    control: 1.10,
    chargeSpeed: 1.1,
    skill: SKILLS[3],
  },
  {
    id: 'defense',
    modelUrl: './assets/models/glossy-white-android-robot.glb',
    modelScale: 1.08,
    armorTint: 0x38bdf8,      // Glacier Ice-Blue Cryo Android (crisp metallic contrast, zero white bloom blowout)
    emissiveHex: 0x0ea5e9,    // Cool Ice-Cyan Core
    emissiveIntensity: 0.08,
    metalnessAdd: 0.25,
    badge: { zh: '❄️ 防守控場', en: '❄️ DEFENSE' },
    name: { zh: '極寒 · ZERO-ICE', en: 'ZERO-ICE' },
    tagline: {
      zh: '鐵壁防線機體！最大救球範圍＋最強精準卸力，廚房之王！',
      en: 'Pearl cryo android! Max reach, pinpoint resets & ice zone.',
    },
    paddleLabel: { zh: '長柄精準控球拍', en: 'Long-Reach Control' },
    defaultSkill: 'cryo_freeze',
    themeColor: '#00f5ff',
    themeSecondary: '#e0f2fe',
    color: 0x0284c7,
    accent: 0x00f5ff,
    bodyType: 'defense',
    paddleShape: 'control',
    stats: { power: 76, spin: 84, speed: 82, control: 99 },
    speed: 5.75,
    power: 1.0,
    spinCurve: 5.8,
    reach: 1.08,
    control: 1.35,
    chargeSpeed: 1.0,
    skill: SKILLS[2],
  },
];

export const CHARACTERS = PLAYSTYLES;

export const ARMOR_COLORS = [
  { id: 'crimson', name: { zh: '紅蓮', en: 'Crimson' }, swatch: '#dc2626', armorTint: 0xdc2626, color: 0xdc2626, emissiveHex: 0xff3b00, accent: 0xff5500, themeColor: '#ff4d2e', themeSecondary: '#fbbf24' },
  { id: 'violet', name: { zh: '紫電', en: 'Violet' }, swatch: '#a855f7', armorTint: 0xa855f7, color: 0x9333ea, emissiveHex: 0xd946ef, accent: 0xe879f9, themeColor: '#d946ef', themeSecondary: '#00f5ff' },
  { id: 'gold', name: { zh: '金鋒', en: 'Gold' }, swatch: '#facc15', armorTint: 0xfacc15, color: 0xeab308, emissiveHex: 0xf59e0b, accent: 0xffe600, themeColor: '#facc15', themeSecondary: '#38bdf8' },
  { id: 'glacier', name: { zh: '冰藍', en: 'Glacier' }, swatch: '#38bdf8', armorTint: 0x38bdf8, color: 0x0284c7, emissiveHex: 0x0ea5e9, accent: 0x00f5ff, themeColor: '#00f5ff', themeSecondary: '#e0f2fe' },
  { id: 'emerald', name: { zh: '翡翠', en: 'Emerald' }, swatch: '#10b981', armorTint: 0x10b981, color: 0x059669, emissiveHex: 0x00ffaa, accent: 0x34d399, themeColor: '#10b981', themeSecondary: '#6ee7b7' },
  { id: 'cyan', name: { zh: '電青', en: 'Cyan' }, swatch: '#06b6d4', armorTint: 0x06b6d4, color: 0x0891b2, emissiveHex: 0x00f5ff, accent: 0x22d3ee, themeColor: '#06b6d4', themeSecondary: '#67e8f9' },
  { id: 'obsidian', name: { zh: '曜石', en: 'Obsidian' }, swatch: '#334155', armorTint: 0x334155, color: 0x1e293b, emissiveHex: 0x38bdf8, accent: 0x60a5fa, themeColor: '#60a5fa', themeSecondary: '#94a3b8' },
  { id: 'pearl', name: { zh: '極白', en: 'Pearl' }, swatch: '#e2e8f0', armorTint: 0xcbd5e1, color: 0x94a3b8, emissiveHex: 0x38bdf8, accent: 0xf8fafc, themeColor: '#e2e8f0', themeSecondary: '#38bdf8' },
];

export const PADDLE_COLORS = [
  { id: 'lava', name: { zh: '烈焰橙', en: 'Lava' }, swatch: '#ff5500', hex: 0xff5500, primary: 0xdc2626 },
  { id: 'magenta', name: { zh: '洋紅', en: 'Magenta' }, swatch: '#e879f9', hex: 0xe879f9, primary: 0x9333ea },
  { id: 'gold', name: { zh: '電光黃', en: 'Gold' }, swatch: '#ffe600', hex: 0xffe600, primary: 0xca8a04 },
  { id: 'cyan', name: { zh: '冰青', en: 'Cyan' }, swatch: '#00f5ff', hex: 0x00f5ff, primary: 0x0284c7 },
  { id: 'lime', name: { zh: '毒液綠', en: 'Lime' }, swatch: '#a3e635', hex: 0xa3e635, primary: 0x15803d },
  { id: 'cobalt', name: { zh: '寶藍', en: 'Cobalt' }, swatch: '#3b82f6', hex: 0x3b82f6, primary: 0x1d4ed8 },
  { id: 'rose', name: { zh: '霓虹粉', en: 'Rose' }, swatch: '#fb7185', hex: 0xfb7185, primary: 0xbe123c },
  { id: 'white', name: { zh: '純白', en: 'White' }, swatch: '#f8fafc', hex: 0xf8fafc, primary: 0x475569 },
];

export const DEFAULT_KEYBINDS = {
  moveUp: 'KeyW',
  moveDown: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  drive: 'Space',
  smash: 'KeyF',
  spin: 'KeyC',
  dink: 'KeyJ',
  lob: 'KeyK',
  skill: 'KeyE',
};

export function loadKeybinds() {
  try {
    const raw = localStorage.getItem('pf3d_keybinds_v1');
    if (!raw) return { ...DEFAULT_KEYBINDS };
    return { ...DEFAULT_KEYBINDS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_KEYBINDS };
  }
}

export function saveKeybinds(kb) {
  try {
    localStorage.setItem('pf3d_keybinds_v1', JSON.stringify(kb));
  } catch {
    // ignore storage errors
  }
}

export function formatKeyCode(code) {
  if (!code) return '?';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const map = {
    Space: 'Space',
    ShiftLeft: 'L-Shift',
    ShiftRight: 'R-Shift',
    ControlLeft: 'L-Ctrl',
    ControlRight: 'R-Ctrl',
    AltLeft: 'L-Alt',
    AltRight: 'R-Alt',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Enter: 'Enter',
    Tab: 'Tab',
    Backspace: 'Bksp',
    Comma: ',',
    Period: '.',
    Slash: '/',
    Semicolon: ';',
    Quote: "'",
    BracketLeft: '[',
    BracketRight: ']',
  };
  return map[code] || code;
}

export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    label: { zh: '新手休閒', en: 'Rookie' },
    speedMult: 0.62,
    reactionDelay: 0.30,
    errorMargin: 0.82,
    skillChance: 0.35,
  },
  normal: {
    id: 'normal',
    label: { zh: '進階競技', en: 'Pro' },
    speedMult: 0.76,
    reactionDelay: 0.20,
    errorMargin: 0.48,
    skillChance: 0.65,
  },
  hard: {
    id: 'hard',
    label: { zh: '霓虹大師', en: 'Neon Master' },
    speedMult: 0.90,
    reactionDelay: 0.11,
    errorMargin: 0.24,
    skillChance: 0.92,
  },
};

export const I18N = {
  zh: {
    title: 'NEON PICKLEBALL 3D',
    subtitle: '4 大賽博機械人 × 霓虹發光球場 × 真實碳纖匹克球拍 × 正統 USAP 規則',
    modeClassic: '經典模式',
    modeClassicDesc: '發球方得分・真 2v2 換位・雙彈・廚房與動量規則',
    modeFever: '技能對決模式',
    modeFeverDesc: '官方規則 ＋ SKILL POWER 必殺技 ＋ 精準卸力反制',
    format1v1: '1v1 單打',
    format2v2: '2v2 雙打',
    playAI: '即刻開波（對 AI）',
    playOnline: '網上連線開房',
    selectChar: '選擇你的賽博機械人（力量／技術／平均／防守・專屬霓虹碳纖拍）',
    selectSkill: '搭配 SKILL POWER 必殺技',
    selectCourt: '霓虹球場主題',
    statPower: '力量',
    statSpin: '旋轉',
    statSpeed: '速度',
    statControl: '控球',
    difficulty: 'AI 難度',
    winTarget: '決勝分',
    startMatch: '即刻開波！',
    controlsTitle: '操作',
    ctrlMove: '移動＋落點瞄準',
    ctrlDrive: '平抽／蓄力／發球',
    ctrlSmash: '直接扣殺',
    ctrlSpin: '旋轉球（側／上／下旋）',
    ctrlDink: '輕吊／卸力',
    ctrlLob: '挑高 Lob',
    ctrlSkill: '大招／瞬步',
    serveHintRight: '🎾 你發球（右區偶數分）！按 [空白鍵] 斜對角發球',
    serveHintLeft: '🎾 你發球（左區奇數分）！按 [空白鍵] 斜對角發球',
    waitingServe: '對手／隊友發球中...',
    kitchenWarn: '⚠ 身處廚房區（NVZ）：必須等波彈地先可擊球，凌空截擊即判 FOUL！',
    twoBounce1: '雙彈規則 (1/2)：接發球必須先彈地！',
    twoBounce2: '雙彈規則 (2/2)：發球方回擊亦必須先彈地！',
    feverReady: '⚡ SKILL POWER 滿氣！按 [E] 放大招！',
    feverCharge: 'SKILL POWER',
    blueTeam: '藍隊（你）',
    redTeam: '紅隊（對手）',
    kitchenFault: '🚨 廚房區截擊違規 (KITCHEN VOLLEY FOUL)！',
    kitchenUnlocked: '🔓 波已彈入廚房區！可入內擊球！',
    thunderStrike: '⚡ 雷電超載！全屬性大幅 UP！',
    phantomWarp: '🌀 幻影分身！空間躍遷！',
    overdriveActive: '⚡ 全屬性大幅 UP',
    voltCounter: '⚡ 電光卸力反制！',
    momentumFault: '🚨 廚房動量違規 (NVZ MOMENTUM FOUL)！',
    netTouchFault: '🚨 觸網犯規 (NET TOUCH FOUL)！',
    reachOverFault: '🚨 越網擊球犯規 (OVER-THE-NET FOUL)！',
    dropServeCall: '🎾 拋球彈地發球 (DROP SERVE)！',
    doubleBounce: '二次彈地！',
    outOfBounds: '出界！',
    netFault: '下網失誤！',
    letPlayOn: '🎾 擦網落入有效區！繼續打！',
    serviceFault: '發球失誤（未入斜對角區／壓廚房線）！',
    twoBounceFault: '🚨 違反雙彈規則 (TWO-BOUNCE FOUL)！',
    perfect: 'PERFECT 精準擊球！',
    smash: 'POWER SMASH！',
    overheadSmash: '💥 絕殺扣殺 OVERHEAD SMASH！',
    feverReset: '🛡️ PERFECT RESET 完美卸力！',
    thirdShotDrop: '🎯 第三球神吊 3RD SHOT DROP！',
    spinShot: '🌀 魔球側旋 SPIN！',
    spinCurve: '🌀 香蕉側旋 CURVE SPIN！',
    topspinShot: '🌀 上旋急墜 TOPSPIN！',
    sliceShot: '🌀 下旋切削 LOW SLICE！',
    heavyShot: '🔥 重砲強抽 HEAVY DRIVE！',
    popUp: '⚠ 失衡高球 POP-UP！（扣殺機會！）',
    dink: 'NICE DINK！',
    lob: 'HIGH LOB！',
    rallyLabel: '連擊 RALLY',
    pointBlue: '藍隊發球得分！',
    pointRed: '紅隊發球得分！',
    sideOutBlue: '換發球權 (SIDE OUT) → 藍隊發球！',
    sideOutRed: '換發球權 (SIDE OUT) → 紅隊發球！',
    secondServer: '換第二發球員 (SECOND SERVER #2)！',
    servingNow: '發球權',
    victory: '比賽勝利！',
    defeat: '惜敗對手！',
    playAgain: '再打一場',
    backMenu: '返回主選單',
    onlineTitle: '網上連線對戰（P2P 免費房間）',
    createRoom: '建立房間（做房主）',
    joinRoom: '輸入房號加入',
    roomCodePlaceholder: '輸入 4 位房號',
    joinBtn: '加入房間',
    copyLink: '複製邀請連結',
    copied: '已複製！',
    startOnline: '開始連線比賽（空位由 AI 補齊）',
    leaveRoom: '離開房間',
    hostBadge: '房主',
    youBadge: '你',
    aiFill: 'AI 自動補位',
    waitingPlayers: '分享房號或邀請連結畀朋友，最多支援 2v2（4 人）連線！',
    pause: '暫停',
    resume: '繼續比賽',
    settingsBtn: '⚙️ 設定 ▾',
    rulesBtn: '📖 官方規則',
    rulesTitle: '📖 官方匹克球（Pickleball）完整規則',
    soundOn: '🔊 音效：開',
    soundOff: '🔇 音效：關',
    hintsOn: '💡 提示：開',
    hintsOff: '💡 提示：關',
    keybindsBtn: '⌨️ 按鍵設定',
    keybindsTitle: '⌨️ 自訂遊戲按鍵',
    keybindsDesc: '點擊任何動作按鈕，再按鍵盤上想綁定嘅按鍵即可修改（自動儲存）',
    pressAnyKey: '請按任意鍵...',
    resetKeys: '恢復預設按鍵',
    closeBtn: '完成關閉',
    kbMoveUp: '向上移動 / 推深落點',
    kbMoveDown: '向下移動 / 拉短落點',
    kbMoveLeft: '向左移動 / 左線瞄準',
    kbMoveRight: '向右移動 / 右線瞄準',
    kbDrive: '平抽 / 長按蓄力 / 發球',
    kbSmash: '直接扣殺 (Smash)',
    kbSpin: '旋轉球 (側旋/上旋/下旋)',
    kbDink: '輕吊廚房球 / 完美卸力',
    kbLob: '挑高球 (High Lob)',
    kbSkill: 'SKILL POWER 大招 / 瞬步',
    customPlaystyle: '玩法類型',
    customArmorColor: '機體塗裝色',
    customPaddleColor: '球拍霓虹色',
  },
  en: {
    title: 'NEON PICKLEBALL 3D',
    subtitle: '4 Cyber Robots × Neon Glow Arena × Authentic Pro Paddles × Official USAP Rules',
    modeClassic: 'Classic',
    modeClassicDesc: 'Side-out · True 2v2 switching · 2-Bounce · NVZ Momentum',
    modeFever: 'Skill Mode',
    modeFeverDesc: 'Official rules + Skill Power Ultimates + Perfect Reset',
    format1v1: '1v1 Singles',
    format2v2: '2v2 Doubles',
    playAI: 'PLAY vs AI',
    playOnline: 'Online Room',
    selectChar: 'Choose Cyber Robot (Power / Technique / All-Round / Defense)',
    selectSkill: 'Equip SKILL POWER Ultimate',
    selectCourt: 'Neon Arena',
    statPower: 'Power',
    statSpin: 'Spin',
    statSpeed: 'Speed',
    statControl: 'Ctrl',
    difficulty: 'AI Level',
    winTarget: 'Points',
    startMatch: 'PLAY MATCH!',
    controlsTitle: 'Controls',
    ctrlMove: 'Move + Aim',
    ctrlDrive: 'Drive / Charge / Serve',
    ctrlSmash: 'Direct Smash',
    ctrlSpin: 'Spin (Curve/Top/Slice)',
    ctrlDink: 'Dink / Reset',
    ctrlLob: 'High Lob',
    ctrlSkill: 'Skill Power / Dash',
    serveHintRight: '🎾 Your Serve (Right / Even)! Press [SPACE] diagonal',
    serveHintLeft: '🎾 Your Serve (Left / Odd)! Press [SPACE] diagonal',
    waitingServe: 'Waiting for serve...',
    kitchenWarn: '⚠ IN KITCHEN (NVZ): Must let ball bounce — volleying = FOUL!',
    twoBounce1: '2-Bounce Rule (1/2): Return must bounce!',
    twoBounce2: '2-Bounce Rule (2/2): 3rd shot must bounce!',
    feverReady: '⚡ SKILL POWER READY! Press [E]!',
    feverCharge: 'SKILL POWER',
    blueTeam: 'BLUE (YOU)',
    redTeam: 'RED (RIVAL)',
    kitchenFault: '🚨 KITCHEN VOLLEY FOUL (NVZ)!',
    kitchenUnlocked: '🔓 Ball bounced in Kitchen — legal to hit!',
    thunderStrike: '⚡ VOLT OVERDRIVE! ALL STATS UP!',
    phantomWarp: '🌀 PHANTOM MIRAGE! WARP!',
    overdriveActive: '⚡ ALL STATS UP',
    voltCounter: '⚡ VOLT COUNTER!',
    momentumFault: '🚨 NVZ MOMENTUM FOUL!',
    netTouchFault: '🚨 NET TOUCH FOUL!',
    reachOverFault: '🚨 OVER-THE-NET FOUL!',
    dropServeCall: '🎾 DROP SERVE!',
    doubleBounce: 'DOUBLE BOUNCE!',
    outOfBounds: 'OUT OF BOUNDS!',
    netFault: 'NET FAULT!',
    letPlayOn: '🎾 NET CORD IN — PLAY ON!',
    serviceFault: 'SERVICE FAULT (Wrong box / Kitchen line)!',
    twoBounceFault: '🚨 2-BOUNCE VIOLATION!',
    perfect: 'PERFECT HIT!',
    smash: 'POWER SMASH!',
    overheadSmash: '💥 OVERHEAD SMASH WINNER!',
    feverReset: '🛡️ PERFECT RESET COUNTER!',
    thirdShotDrop: '🎯 3RD SHOT DROP!',
    spinShot: '🌀 CURVE SPIN!',
    spinCurve: '🌀 BANANA CURVE SPIN!',
    topspinShot: '🌀 HEAVY TOPSPIN!',
    sliceShot: '🌀 LOW BACKSPIN SLICE!',
    heavyShot: '🔥 HEAVY POWER DRIVE!',
    popUp: '⚠ POP-UP! (SMASH CHANCE!)',
    dink: 'NICE DINK!',
    lob: 'HIGH LOB!',
    rallyLabel: 'RALLY',
    pointBlue: 'BLUE SCORES!',
    pointRed: 'RED SCORES!',
    sideOutBlue: 'SIDE OUT → BLUE SERVES!',
    sideOutRed: 'SIDE OUT → RED SERVES!',
    secondServer: 'SECOND SERVER (#2)!',
    servingNow: 'SERVING',
    victory: 'VICTORY!',
    defeat: 'DEFEAT!',
    playAgain: 'Play Again',
    backMenu: 'Main Menu',
    onlineTitle: 'Online Multiplayer Room (Free P2P)',
    createRoom: 'Create Room (Host)',
    joinRoom: 'Join by Room Code',
    roomCodePlaceholder: '4-letter code',
    joinBtn: 'Join Room',
    copyLink: 'Copy Invite Link',
    copied: 'Copied!',
    startOnline: 'Start Online Match (AI fills empty slots)',
    leaveRoom: 'Leave Room',
    hostBadge: 'HOST',
    youBadge: 'YOU',
    aiFill: 'AI Bot Fill',
    waitingPlayers: 'Share the code or invite link with friends (up to 2v2)!',
    pause: 'Paused',
    resume: 'Resume',
    settingsBtn: '⚙️ Menu ▾',
    rulesBtn: '📖 Rules',
    rulesTitle: '📖 Official Pickleball Rules',
    soundOn: '🔊 SFX: ON',
    soundOff: '🔇 SFX: OFF',
    hintsOn: '💡 Hints: ON',
    hintsOff: '💡 Hints: OFF',
    keybindsBtn: '⌨️ Keybinds',
    keybindsTitle: '⌨️ Custom Keybindings',
    keybindsDesc: 'Click any action below, then press the key you want to bind (auto-saved)',
    pressAnyKey: 'Press any key...',
    resetKeys: 'Reset Defaults',
    closeBtn: 'Done',
    kbMoveUp: 'Move Up / Aim Deep',
    kbMoveDown: 'Move Down / Aim Short',
    kbMoveLeft: 'Move Left / Aim Left',
    kbMoveRight: 'Move Right / Aim Right',
    kbDrive: 'Drive / Hold Charge / Serve',
    kbSmash: 'Direct Smash',
    kbSpin: 'Spin Shot (Curve/Top/Slice)',
    kbDink: 'Soft Dink / Perfect Reset',
    kbLob: 'High Lob',
    kbSkill: 'SKILL POWER / Dash',
    customPlaystyle: 'Playstyle',
    customArmorColor: 'Robot Color',
    customPaddleColor: 'Paddle Color',
  },
};

export function getSkill(skillId) {
  return SKILLS.find((s) => s.id === skillId) || SKILLS[0];
}

export function getCourtTheme(id) {
  return COURT_THEMES.find((c) => c.id === id) || COURT_THEMES[0];
}

export function getCharacter(id, skillOverride = null, customOpts = null) {
  const base = PLAYSTYLES.find((c) => c.id === id) || PLAYSTYLES[0];
  const skill = skillOverride ? getSkill(skillOverride) : base.skill;
  let result = { ...base, skill };

  if (customOpts) {
    // Allow freely mixing ANY Playstyle (Power / Technique / All-Round / Defense) onto ANY Robot chassis!
    if (customOpts.playstyleId && customOpts.playstyleId !== base.id) {
      const ps = PLAYSTYLES.find((p) => p.id === customOpts.playstyleId);
      if (ps) {
        result = {
          ...result,
          bodyType: ps.bodyType,
          badge: ps.badge,
          paddleShape: ps.paddleShape,
          paddleLabel: ps.paddleLabel,
          stats: ps.stats,
          speed: ps.speed,
          power: ps.power,
          spinCurve: ps.spinCurve,
          reach: ps.reach,
          control: ps.control,
          chargeSpeed: ps.chargeSpeed,
        };
      }
    }
    // Custom Robot Armor Paint Color!
    if (customOpts.armorColorId) {
      const ac = ARMOR_COLORS.find((a) => a.id === customOpts.armorColorId);
      if (ac) {
        result = {
          ...result,
          armorTint: ac.armorTint,
          color: ac.color,
          emissiveHex: ac.emissiveHex,
          accent: ac.accent,
          themeColor: ac.themeColor,
          themeSecondary: ac.themeSecondary,
        };
      }
    }
    // Custom Pickleball Paddle Neon Edge & Face Color!
    if (customOpts.paddleColorId) {
      const pc = PADDLE_COLORS.find((p) => p.id === customOpts.paddleColorId);
      if (pc) {
        result = {
          ...result,
          paddleAccentHex: pc.hex,
          paddlePrimaryHex: pc.primary,
        };
      }
    }
  }

  return result;
}
